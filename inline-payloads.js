
(function () {
  "use strict";
  var originalFetch = window.fetch.bind(window);
  var cachedWasm = null;
  var cachedMeshWasm = null;
  var cachedServerWasm = null;
  var inlinePayloadCache = Object.create(null);
  var inlinePayloadCacheBytes = 0;
  var inlinePayloadPrefix = "eagler-inline-payload://";
  var payloadIds = {
    "assets.epk": "eag-inline-assets",
    "sounds.epk": "eag-inline-sounds"
  };

  // Base64 payload decoding. Uint8Array.prototype.setFromBase64 (current Chrome/Firefox/Safari)
  // decodes straight into the output buffer; older browsers fall back to atob + a copy loop.
  var hasSetFromBase64 = typeof Uint8Array.prototype.setFromBase64 === "function";

  function decodeLine(out, offset, text) {
    if (hasSetFromBase64) {
      var r = out.subarray(offset).setFromBase64(text);
      if (r.read !== text.length) throw new Error("inline payload overflow");
      return r.written;
    }
    var binary = atob(text);
    for (var i = 0; i < binary.length; ++i) out[offset + i] = binary.charCodeAt(i);
    return binary.length;
  }

  function newDecoder(id) {
    var node = document.getElementById(id);
    if (!node) throw new Error("single-file payload already released or missing: " + id);
    var size = Number(node.getAttribute("data-size")) || 0;
    return { id: id, node: node, size: size, encoded: node.textContent, out: new Uint8Array(size), offset: 0, start: 0 };
  }

  // Decode lines until done (returns true) or the time budget is spent (returns false).
  function pump(d, budgetMs) {
    var encoded = d.encoded;
    var limit = performance.now() + budgetMs;
    for (;;) {
      while (d.start < encoded.length && encoded.charCodeAt(d.start) <= 32) ++d.start;
      if (d.start >= encoded.length) return true;
      var end = encoded.indexOf("\n", d.start);
      if (end < 0) end = encoded.length;
      while (end > d.start && encoded.charCodeAt(end - 1) <= 32) --end;
      d.offset += decodeLine(d.out, d.offset, encoded.slice(d.start, end));
      d.start = end + 1;
      if (performance.now() > limit) return false;
    }
  }

  function finishDecoder(d) {
    d.encoded = "";
    d.node.textContent = "";
    d.node.remove();
    if (d.offset !== d.out.length) throw new Error("inline payload size mismatch: " + d.id);
  }

  function decodePayload(id) {
    var d = newDecoder(id);
    pump(d, Infinity);
    finishDecoder(d);
    return d.out;
  }

  // Async variant: decodes in ~8 ms slices so the loading screen keeps painting.
  function decodePayloadAsync(id) {
    if (inlinePayloadCache[id]) return inlinePayloadCache[id];
    var d = newDecoder(id);
    var size = d.size;
    function release() {
      delete inlinePayloadCache[id];
      inlinePayloadCacheBytes -= size;
      window.__eaglerInlinePayloadCacheBytes = inlinePayloadCacheBytes;
    }
    inlinePayloadCacheBytes += size;
    window.__eaglerInlinePayloadCacheBytes = inlinePayloadCacheBytes;
    inlinePayloadCache[id] = new Promise(function (resolve, reject) {
      function step() {
        try {
          if (pump(d, 8)) {
            finishDecoder(d);
            resolve(d.out.buffer);
          } else {
            setTimeout(step, 0);
          }
        } catch (ex) {
          reject(ex);
        }
      }
      setTimeout(step, 0);
    }).then(function (buffer) {
      release();
      d = null;
      return buffer;
    }, function (error) {
      release();
      d = null;
      throw error;
    });
    return inlinePayloadCache[id];
  }

  var decoderBytes = decodePayload("eag-inline-decoder");
  window.__eagBrotli.initSync({ module: decoderBytes });
  decoderBytes = null;

  window.__eagPrepareInlineAssets = function () {
    var entries = window.eaglercraftXOpts && window.eaglercraftXOpts.assetsURI;
    if (!Array.isArray(entries)) return;
    for (var i = 0; i < entries.length; ++i) {
      var name = String(entries[i].url || "").split("/").pop().split(/[?#]/)[0];
      var id = payloadIds[name];
      if (!id) continue;
      entries[i].url = inlinePayloadPrefix + name;
    }
  };

  window.__eaglerInlinePayloadCacheBytes = 0;

  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || String(input);
    if (url.indexOf(inlinePayloadPrefix) === 0) {
      var name = url.slice(inlinePayloadPrefix.length).split(/[?#]/)[0];
      var id = payloadIds[name];
      if (!id) return Promise.reject(new Error("unknown inline payload: " + name));
      return decodePayloadAsync(id).then(function (raw) {
        return new Response(raw, { status: 200, headers: { "Content-Type": "application/octet-stream" } });
      });
    }
    var clean = url.split("?")[0].split("#")[0].split("/").pop();
    if (clean === "mesh-worker.wasm") {
      if (!cachedMeshWasm) {
        cachedMeshWasm = Promise.resolve().then(function () {
          var compressed = decodePayload("eag-inline-mesh-wasm-br");
          var raw = window.__eagBrotli.decompress(compressed);
          compressed = null;
          return raw;
        });
      }
      return cachedMeshWasm.then(function (raw) {
        return new Response(raw, { status: 200, headers: { "Content-Type": "application/wasm" } });
      });
    }
    if (clean === "server-worker.wasm") {
      if (!cachedServerWasm) {
        cachedServerWasm = Promise.resolve().then(function () {
          var compressed = decodePayload("eag-inline-server-wasm-br");
          var raw = window.__eagBrotli.decompress(compressed);
          compressed = null;
          return raw;
        });
      }
      return cachedServerWasm.then(function (raw) {
        return new Response(raw, { status: 200, headers: { "Content-Type": "application/wasm" } });
      });
    }
    if (clean !== "classes.wasm") return originalFetch(input, init);
    if (!cachedWasm) {
      cachedWasm = Promise.resolve().then(function () {
        var compressed = decodePayload("eag-inline-wasm-br");
        var raw = window.__eagBrotli.decompress(compressed);
        compressed = null;
        return raw;
      });
    }
    return cachedWasm.then(function (raw) {
      return new Response(raw, { status: 200, headers: { "Content-Type": "application/wasm" } });
    });
  };

  window.__eagReleaseInlineWasm = function () { cachedWasm = null; cachedMeshWasm = null; cachedServerWasm = null; };
  // Keep the worker self-contained. A file:// document has an opaque origin, so a worker
  // created from one blob:null URL cannot importScripts() a second blob:null runtime URL.
  // TeaVM runtime + shared bootstrap, taken from the page's own <script> elements.
  var workerRuntimeSource = document.getElementById("eag-teavm-runtime").textContent
    + "\n" + document.getElementById("eag-worker-bootstrap").textContent;
  window.__eaglerInlineWorkerBlobURL = URL.createObjectURL(new Blob([
    workerRuntimeSource
  ], { type: "text/javascript" }));
  var serverAssetNode = document.getElementById("eag-inline-assets");
  window.__eaglerWasmServerWorkerBootstrapURL = URL.createObjectURL(new Blob([
    "(function () {\n  \"use strict\";\n  var originalFetch = self.fetch.bind(self);\n  var OriginalXHR = self.XMLHttpRequest;\n  var encoded = `",
    serverAssetNode ? serverAssetNode.textContent : "",
    "`;\n  var assetBuffer = null;\n  function decodeAsset() {\n    if (assetBuffer) return assetBuffer;\n    var size = 6611946;\n    var out = new Uint8Array(size);\n    var offset = 0;\n    var start = 0;\n    while (start < encoded.length) {\n      while (start < encoded.length && encoded.charCodeAt(start) <= 32) ++start;\n      if (start >= encoded.length) break;\n      var end = encoded.indexOf(\"\\n\", start);\n      if (end < 0) end = encoded.length;\n      while (end > start && encoded.charCodeAt(end - 1) <= 32) --end;\n      var binary = atob(encoded.slice(start, end));\n      for (var i = 0; i < binary.length; ++i) out[offset + i] = binary.charCodeAt(i);\n      offset += binary.length;\n      start = end + 1;\n    }\n    encoded = \"\";\n    if (offset !== size) throw new Error(\"inline server asset size mismatch\");\n    assetBuffer = out.buffer;\n    return assetBuffer;\n  }\n  self.fetch = function (input, init) {\n    var url = typeof input === \"string\" ? input : (input && input.url) || String(input);\n    if (url.indexOf(\"eagler-inline-payload://assets.epk\") !== 0) {\n      return originalFetch(input, init);\n    }\n    return Promise.resolve(new Response(decodeAsset(), {\n      status: 200,\n      headers: { \"Content-Type\": \"application/octet-stream\" }\n    }));\n  };\n  self.XMLHttpRequest = function () {\n    var delegate = null;\n    var listeners = Object.create(null);\n    var inline = false;\n    var url = \"\";\n    this.status = 0;\n    this.response = null;\n    this.responseType = \"\";\n    this.addEventListener = function (type, listener) {\n      listeners[type] = listener;\n      if (delegate) delegate.addEventListener(type, listener);\n    };\n    this.open = function (method, nextURL, async) {\n      url = String(nextURL);\n      inline = url.indexOf(\"eagler-inline-payload://assets.epk\") === 0;\n      if (!inline) {\n        delegate = new OriginalXHR();\n        delegate.responseType = this.responseType;\n        for (var type in listeners) delegate.addEventListener(type, listeners[type]);\n        delegate.open(method, nextURL, async);\n      }\n    };\n    this.send = function (body) {\n      if (!inline) {\n        delegate.responseType = this.responseType;\n        delegate.send(body);\n        return;\n      }\n      var selfXHR = this;\n      setTimeout(function () {\n        try {\n          selfXHR.status = 200;\n          selfXHR.response = decodeAsset();\n          if (listeners.load) listeners.load.call(selfXHR, { target: selfXHR });\n        } catch (ex) {\n          if (listeners.error) listeners.error.call(selfXHR, { target: selfXHR, error: ex });\n        }\n      }, 0);\n    };\n  };\n})();\n",
    workerRuntimeSource
  ], { type: "text/javascript" }));
})();

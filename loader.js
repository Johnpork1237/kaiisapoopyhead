/*
 * Eaglercraft loader.
 *
 * The original page shipped as one HTML file with the game's data embedded as base64 inside
 * <script type="application/octet-stream"> tags, and the game code read those tags straight
 * from the DOM. This loader downloads the same data from the *.b64 files in parallel, recreates
 * those tags with identical ids and attributes, and only then runs the game scripts in their
 * original order. None of the game code was modified.
 */
(function () {
  "use strict";

  var PAYLOADS = [
    {
      "id": "eag-inline-decoder",
      "attrs": {
        "data-size": "208439"
      },
      "parts": [
        {
          "url": "decoder.wasm.b64",
          "bytes": 277923
        }
      ]
    },
    {
      "id": "eag-inline-wasm-br",
      "attrs": {
        "data-size": "13881653"
      },
      "parts": [
        {
          "url": "classes.wasm.br.b64",
          "bytes": 18508944
        }
      ]
    },
    {
      "id": "eag-inline-mesh-wasm-br",
      "attrs": {
        "data-size": "2244283"
      },
      "parts": [
        {
          "url": "mesh-worker.wasm.br.b64",
          "bytes": 2992393
        }
      ]
    },
    {
      "id": "eag-inline-server-wasm-br",
      "attrs": {
        "data-size": "7684828"
      },
      "parts": [
        {
          "url": "server-worker.wasm.br.b64",
          "bytes": 10246481
        }
      ]
    },
    {
      "id": "eag-inline-assets",
      "attrs": {
        "data-size": "6611946"
      },
      "parts": [
        {
          "url": "assets.epk.b64",
          "bytes": 8815963
        }
      ]
    },
    {
      "id": "eag-inline-sounds",
      "attrs": {
        "data-size": "25921893"
      },
      "parts": [
        {
          "url": "sounds.epk.b64.part1",
          "bytes": 17301571
        },
        {
          "url": "sounds.epk.b64.part2",
          "bytes": 17261086
        }
      ]
    }
  ];

  var SCRIPTS = [
    {
      "src": "brotli-decoder.js",
      "module": false
    },
    {
      "src": "teavm-runtime.js",
      "module": false,
      "id": "eag-teavm-runtime",
      "inline": true
    },
    {
      "src": "worker-bootstrap.js",
      "module": false,
      "id": "eag-worker-bootstrap",
      "inline": true
    },
    {
      "src": "inline-payloads.js",
      "module": false
    },
    {
      "src": "diagnostics.js",
      "module": false
    },
    {
      "src": "main.js",
      "module": true
    }
  ];

  var totalBytes = 0, loadedBytes = 0;
  PAYLOADS.forEach(function (p) { p.parts.forEach(function (q) { totalBytes += q.bytes; }); });

  function setStatus(text) {
    var el = document.getElementById("boot_status");
    if (el) el.textContent = text;
  }

  function reportProgress() {
    var pct = Math.min(99, Math.floor(loadedBytes * 100 / totalBytes));
    setStatus("Downloading game files\u2026 " + pct + "%");
  }

  function fail(message) {
    setStatus(message);
    var el = document.getElementById("boot_status");
    if (el) el.style.color = "#c00";
    try { console.error("[loader] " + message); } catch (e) {}
  }

  // Download one payload as text, counting bytes as they arrive.
  function fetchPart(p) {
    return fetch(p.url).then(function (res) {
      if (!res.ok) throw new Error(p.url + " returned HTTP " + res.status);
      if (!res.body || !res.body.getReader) {
        return res.text().then(function (t) { loadedBytes += p.bytes; reportProgress(); return t; });
      }
      var reader = res.body.getReader();
      var decoder = new TextDecoder("utf-8");
      var parts = [];
      return (function pump() {
        return reader.read().then(function (r) {
          if (r.done) {
            parts.push(decoder.decode());
            return parts.join("");
          }
          loadedBytes += r.value.length;
          parts.push(decoder.decode(r.value, { stream: true }));
          reportProgress();
          return pump();
        });
      })();
    });
  }

  // A payload may be stored as several files (GitHub's browser uploader caps files at 25 MiB).
  function fetchText(payload) {
    return Promise.all(payload.parts.map(fetchPart)).then(function (texts) { return texts.join(""); });
  }

  function addPayloadNode(p, text) {
    var node = document.createElement("script");
    node.type = "application/octet-stream";
    node.id = p.id;
    for (var k in p.attrs) node.setAttribute(k, p.attrs[k]);
    node.textContent = text;
    document.head.appendChild(node);
  }

  function loadScript(def) {
    if (def.inline) {
      // The game builds its worker source from this script element's own text, so it is
      // fetched and inserted as an inline script instead of being loaded through src.
      return fetch(def.src).then(function (res) {
        if (!res.ok) throw new Error(def.src + " returned HTTP " + res.status);
        return res.text();
      }).then(function (text) {
        var s = document.createElement("script");
        if (def.id) s.id = def.id;
        s.textContent = text;
        document.head.appendChild(s);
      });
    }
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      if (def.module) s.type = "module";
      if (def.id) s.id = def.id;
      s.src = def.src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error("could not load " + def.src)); };
      document.head.appendChild(s);
    });
  }

  function domReady() {
    return new Promise(function (resolve) {
      if (document.readyState !== "loading") resolve();
      else document.addEventListener("DOMContentLoaded", resolve, { once: true });
    });
  }

  // Start downloads right away; run the game scripts once the page body exists.
  var downloads = PAYLOADS.map(function (p) { return fetchText(p); });

  domReady().then(function () {
    reportProgress();
    return Promise.all(downloads);
  }).then(function (texts) {
    // Same order as the original page: every payload node first, then the scripts.
    PAYLOADS.forEach(function (p, i) { addPayloadNode(p, texts[i]); texts[i] = null; });
    texts = null;
    setStatus("Loading Eaglercraft 26.2 runtime\u2026");
    return SCRIPTS.reduce(function (chain, def) {
      return chain.then(function () { return loadScript(def); });
    }, Promise.resolve());
  }).catch(function (err) {
    var local = location.protocol === "file:";
    fail(local
      ? "This page must be served from a web server (http/https). Opening index.html directly from disk will not work."
      : "Could not load the game files: " + (err && err.message ? err.message : err));
  });
})();

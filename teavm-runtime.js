
var TeaVM = TeaVM || {};
TeaVM.wasmGC = TeaVM.wasmGC || /* @__PURE__ */ (() => {
  let n = /* @__PURE__ */ new Map();
  let e = null;
  let i = /.+:wasm-function\[[0-9]+]:0x([0-9a-f]+).*/;
  let k = function(e2) {
    let t2 = n.get(e2);
    if (typeof t2 === "undefined") {
      t2 = new Function("return " + e2 + ";");
      n.set(e2, t2);
    }
    return t2();
  };
  let D = function(e2, t2) {
    new Function("value", e2 + " = value;")(t2);
  };
  function d(e2, t2, n2, r2) {
    let o2 = { exports: null, userExports: t2, stackDeobfuscator: null };
    if (!E()) {
      a(e2);
    }
    l(e2);
    u(e2, o2);
    s(e2, o2, n2, r2);
    c(e2, o2);
    m(e2, o2);
    e2.teavmMath = Math;
    return { supplyExports(e3) {
      o2.exports = e3;
    }, supplyStackDeobfuscator(e3) {
      o2.stackDeobfuscator = e3;
    } };
  }
  let W = /* @__PURE__ */ Symbol("javaException");
  class M extends Error {
    #context;
    constructor(e2, t2) {
      super();
      this.#context = e2;
      this[W] = t2;
      e2.exports["teavm.setJsException"](t2, this);
    }
    get message() {
      let t2 = this.#context.exports["teavm.exceptionMessage"];
      let n2 = this.#context.exports["teavm.stringToJs"];
      if (typeof t2 === "function" && typeof n2 === "function") {
        let e2 = t2(this[W]);
        if (e2 != null) {
          return n2(e2);
        }
      }
      return "(could not fetch message)";
    }
  }
  function a(e2) {
    e2["wasm:js-string"] = { fromCharCode: (e3) => String.fromCharCode(e3), fromCharCodeArray: () => {
      throw new Error("Not supported");
    }, intoCharCodeArray: () => {
      throw new Error("Not supported");
    }, concat: (e3, t2) => e3 + t2, charCodeAt: (e3, t2) => e3.charCodeAt(t2), length: (e3) => e3.length, substring: (e3, t2, n2) => e3.substring(t2, n2) };
  }
  function l(e2) {
    e2.teavmDate = { currentTimeMillis: () => (/* @__PURE__ */ new Date()).getTime(), dateToString: (e3) => new Date(e3).toString(), getYear: (e3) => new Date(e3).getFullYear(), setYear(e3, t2) {
      let n2 = new Date(e3);
      n2.setFullYear(t2);
      return n2.getTime();
    }, getMonth: (e3) => new Date(e3).getMonth(), setMonth(e3, t2) {
      let n2 = new Date(e3);
      n2.setMonth(t2);
      return n2.getTime();
    }, getDate: (e3) => new Date(e3).getDate(), setDate(e3, t2) {
      let n2 = new Date(e3);
      n2.setDate(t2);
      return n2.getTime();
    }, create: (e3, t2, n2, r2, o2, a2) => new Date(e3, t2, n2, r2, o2, a2).getTime(), createFromUTC: (e3, t2, n2, r2, o2, a2) => Date.UTC(e3, t2, n2, r2, o2, a2) };
  }
  function u(e2) {
    let t2 = "";
    let n2 = "";
    e2.teavmConsole = { putcharStderr(e3) {
      if (e3 === 10) {
        console.error(t2);
        t2 = "";
      } else {
        t2 += String.fromCharCode(e3);
      }
    }, putcharStdout(e3) {
      if (e3 === 10) {
        console.log(n2);
        n2 = "";
      } else {
        n2 += String.fromCharCode(e3);
      }
    } };
  }
  function s(e2, r2, t2, o2) {
    let a2 = t2.memory || {};
    let l2 = new FinalizationRegistry((e3) => {
      let t3 = r2.exports["teavm.reportGarbageCollectedValue"];
      if (typeof t3 !== "undefined") {
        t3(e3.queue, e3.ref);
      }
    });
    let n2 = new FinalizationRegistry((e3) => {
      let t3 = r2.exports["teavm.reportGarbageCollectedString"];
      if (typeof t3 === "function") {
        t3(e3);
      }
    });
    e2.teavm = { createWeakRef(e3, t3, n3) {
      if (n3 !== null) {
        l2.register(e3, { ref: t3, queue: n3 });
      }
      return new WeakRef(e3);
    }, deref: (e3) => {
      let t3 = e3.deref();
      return t3 !== void 0 ? t3 : null;
    }, createStringWeakRef(e3, t3) {
      n2.register(e3, t3);
      return new WeakRef(e3);
    }, stringDeref: (e3) => e3.deref(), takeStackTrace() {
      let t3 = new Error().stack;
      let n3 = [];
      for (let e3 of t3.split("\n")) {
        let t4 = i.exec(e3);
        if (t4 !== null && t4.length >= 2) {
          let e4 = parseInt(t4[1], 16);
          n3.push(e4);
        }
      }
      return { getStack() {
        let e3;
        if (r2.stackDeobfuscator) {
          try {
            e3 = r2.stackDeobfuscator(n3);
          } catch (e4) {
            console.warn("Could not deobfuscate stack", e4);
          }
        }
        if (!e3) {
          e3 = n3.map((e4) => {
            return { className: "java.lang.Throwable$FakeClass", method: "fakeMethod", file: "Throwable.java", line: e4 };
          });
        }
        return e3;
      } };
    }, decorateException(e3) {
      new M(r2, e3);
    }, linearMemory() {
      return r2.exports["teavm.memory"].buffer;
    }, notifyHeapResized: a2.onResize || function() {
    } };
    if (o2 && f(o2)) {
      let r3 = a2["external"];
      if (!r3) {
        let e3 = p(o2);
        let t3 = a2.minSize || e3.min || 0;
        let n3 = a2.maxSize || e3.max;
        r3 = new WebAssembly.Memory({ shared: a2.shared === true, initial: t3, maximum: n3 });
      }
      e2.teavm.memory = r3;
    }
  }
  function c(e2) {
    e2.teavmAsync = { offer(e3, t2, n2) {
      let r2 = Math.max(0, n2 - Date.now());
      return setTimeout(() => {
        t2(e3);
      }, r2);
    }, kill(e3) {
      clearTimeout(e3);
    } };
  }
  function f(e2) {
    return WebAssembly.Module.imports(e2).findIndex(({ module: e3, name: t2, kind: n2 }) => e3 === "teavm" && t2 === "memory" && n2 === "memory") >= 0;
  }
  function p(e2) {
    let t2 = WebAssembly.Module.customSections(e2, "teavm.memoryRequirements");
    if (t2.length !== 1) {
      return {};
    }
    return JSON.parse(new TextDecoder().decode(t2[0]));
  }
  function m(o2, l2) {
    let i2 = /* @__PURE__ */ Symbol("javaObject");
    let u2 = /* @__PURE__ */ Symbol("functions");
    let a2 = /* @__PURE__ */ Symbol("functionOrigin");
    let s2 = /* @__PURE__ */ Symbol("wrapperCallMarker");
    let c2 = /* @__PURE__ */ new WeakMap();
    let n2 = /* @__PURE__ */ new WeakMap();
    let r2 = /* @__PURE__ */ new Map();
    let f2 = new FinalizationRegistry((e3) => r2.delete(e3));
    let p2 = /* @__PURE__ */ new WeakMap();
    let t2 = 2463534242;
    let m2 = () => {
      let e3 = t2;
      e3 ^= e3 << 13;
      e3 ^= e3 >>> 17;
      e3 ^= e3 << 5;
      t2 = e3;
      return e3;
    };
    function d2(e3) {
      return e3;
    }
    function y2(n3) {
      let r3 = "";
      let e3 = n3.charAt(0);
      r3 += w2(e3) ? e3 : "_";
      for (let t3 = 1; t3 < n3.length; ++t3) {
        let e4 = n3.charAt(t3);
        r3 += h2(e4) ? e4 : "_";
      }
      return r3;
    }
    function w2(e3) {
      return e3 >= "A" && e3 <= "Z" || e3 >= "a" && e3 <= "z" || e3 === "_" || e3 === "$";
    }
    function h2(e3) {
      return w2(e3) || e3 >= "0" && e3 <= "9";
    }
    function e2(e3, t3, n3) {
      if (e3 === null) {
        D(t3, n3);
      } else {
        e3[t3] = n3;
      }
    }
    function b2(a3) {
      if (a3 instanceof WebAssembly.Exception) {
        let r3 = l2.exports["teavm.javaException"];
        let o3 = l2.exports["teavm.getJsException"];
        if (a3.is(r3)) {
          let e3 = a3.getArg(r3, 0);
          let t3 = x2(e3);
          if (t3 !== null) {
            return t3;
          }
          let n3 = o3(e3);
          if (typeof n3 === "undefined") {
            n3 = new M(l2, e3);
          }
          return n3;
        }
      }
      return a3;
    }
    function g2(e3) {
      if (W in e3) {
        return e3[W];
      } else {
        return l2.exports["teavm.js.wrapException"](e3);
      }
    }
    function v2(e3) {
      l2.exports["teavm.js.throwException"](g2(e3));
    }
    function x2(e3) {
      return l2.exports["teavm.js.extractException"](e3);
    }
    function j2(e3) {
      throw b2(e3);
    }
    function J2(e3, t3) {
      try {
        return e3 !== null ? e3[t3] : k(t3);
      } catch (e4) {
        v2(e4);
      }
    }
    function A2(e3, t3) {
      let n3 = [];
      let r3 = [];
      for (let t4 = 0; t4 < e3.length; ++t4) {
        let e4 = "p" + t4;
        n3.push(e4);
        r3.push(e4);
      }
      if (t3) {
        let e4 = r3.length - 1;
        r3[e4] = "..." + r3[e4];
      }
      let o3 = r3.join(", ");
      return new Function("rethrowJavaAsJs", "fn", `return function(${o3}) {
    try {
        return fn(${n3.join(", ")});
    } catch (e) {
        rethrowJavaAsJs(e);
    }
};`)(j2, e3);
    }
    function C(e3, t3) {
      return new Function("constructor", `return function ${e3}(marker, javaObject) {
    return constructor.call(this, marker, javaObject);
}
`)(t3);
    }
    o2.teavmJso = { stringBuiltinsSupported: () => E(), isUndefined: (e3) => typeof e3 === "undefined", emptyArray: () => [], appendToArray: (e3, t3) => e3.push(t3), unwrapBoolean: (e3) => e3 ? 1 : 0, wrapBoolean: (e3) => !!e3, getProperty: J2, setProperty: e2, setPropertyPure: e2, global(e3) {
      try {
        return k(e3);
      } catch (e4) {
        v2(e4);
      }
    }, createClass(e3, t3, n3) {
      e3 = y2(e3 || "JavaObject");
      let r3;
      let o3 = C(e3, function(e4, t4) {
        if (e4 === s2) {
          r3.call(this, t4);
        } else if (n3 === null) {
          throw new Error("This class can't be instantiated directly");
        } else {
          try {
            return n3.apply(null, arguments);
          } catch (e5) {
            j2(e5);
          }
        }
      });
      if (t3 === null) {
        r3 = function(e4) {
          this[i2] = e4;
          this[u2] = null;
        };
      } else {
        r3 = function(e4) {
          t3.call(this, e4);
        };
      }
      o3.prototype = Object.create(t3 ? t3.prototype : Object.prototype);
      o3.prototype.constructor = o3;
      let a3 = C(e3, function(e4) {
        return o3.call(this, s2, e4);
      });
      a3[s2] = o3;
      a3.prototype = o3.prototype;
      return a3;
    }, exportClass(e3) {
      return e3[s2];
    }, defineMethod(e3, t3, n3, r3) {
      let o3 = [];
      let a3 = [];
      for (let t4 = 1; t4 < n3.length; ++t4) {
        let e4 = "p" + t4;
        o3.push(e4);
        a3.push(e4);
      }
      if (r3) {
        let e4 = a3.length - 1;
        a3[e4] = "..." + a3[e4];
      }
      let l3 = a3.join(", ");
      e3.prototype[t3] = new Function("rethrowJavaAsJs", "fn", `return function(${l3}) {
    try {
        return fn(${["this", o3].join(", ")});
    } catch (e) {
        rethrowJavaAsJs(e);
    }
};`)(j2, n3);
    }, defineStaticMethod(e3, t3, n3, r3) {
      e3[t3] = A2(n3, r3);
    }, defineFunction: A2, defineProperty(e3, t3, n3, r3) {
      let o3 = { get() {
        try {
          return n3(this);
        } catch (e4) {
          j2(e4);
        }
      } };
      if (r3 !== null) {
        o3.set = function(e4) {
          try {
            r3(this, e4);
          } catch (e5) {
            j2(e5);
          }
        };
      }
      Object.defineProperty(e3.prototype, t3, o3);
    }, defineStaticProperty(e3, t3, n3, r3) {
      let o3 = { get() {
        try {
          return n3();
        } catch (e4) {
          j2(e4);
        }
      } };
      if (r3 !== null) {
        o3.set = function(e4) {
          try {
            r3(e4);
          } catch (e5) {
            j2(e5);
          }
        };
      }
      Object.defineProperty(e3, t3, o3);
    }, javaObjectToJS(e3, t3) {
      if (e3 === null) {
        return null;
      }
      let n3 = c2.get(e3);
      if (typeof n3 != "undefined") {
        let e4 = n3.deref();
        if (typeof e4 !== "undefined") {
          return e4;
        }
      }
      let r3 = new t3(e3);
      c2.set(e3, new WeakRef(r3));
      return r3;
    }, unwrapJavaObject(e3) {
      return e3[i2];
    }, asFunction(e3, t3) {
      if (e3 === null || e3 === void 0) {
        return null;
      }
      let n3 = e3[u2];
      if (n3 === null) {
        n3 = /* @__PURE__ */ Object.create(null);
        e3[u2] = n3;
      }
      let r3 = n3[t3];
      if (typeof r3 !== "function") {
        r3 = function() {
          return e3[t3].apply(e3, arguments);
        };
        r3[a2] = e3;
        n3[t3] = r3;
      }
      return r3;
    }, functionAsObject(t3, n3) {
      if (t3 === null || t3 === void 0) {
        return null;
      }
      let r3 = t3[a2];
      if (typeof r3 !== "undefined") {
        let e3 = r3[u2];
        if (e3 !== void 0 && e3[n3] === t3) {
          return r3;
        }
      }
      return { [n3]: function(...e3) {
        try {
          return t3(...e3);
        } catch (e4) {
          j2(e4);
        }
      } };
    }, wrapObject(t3) {
      if (t3 === null) {
        return null;
      }
      if (typeof t3 === "object" || typeof t3 === "function" || false) {
        let e3 = t3[i2];
        if (typeof e3 === "object") {
          return e3;
        }
        e3 = n2.get(t3);
        if (e3 !== void 0) {
          e3 = e3.deref();
          if (e3 !== void 0) {
            return e3;
          }
        }
        e3 = l2.exports["teavm.jso.createWrapper"](t3);
        n2.set(t3, new WeakRef(e3));
        return e3;
      } else {
        let e3 = r2.get(t3);
        if (e3 !== void 0) {
          e3 = e3.deref();
          if (e3 !== void 0) {
            return e3;
          }
        }
        e3 = l2.exports["teavm.jso.createWrapper"](t3);
        r2.set(t3, new WeakRef(e3));
        f2.register(e3, t3);
        return e3;
      }
    }, isPrimitive: (e3, t3) => typeof e3 === t3 || e3 === null, instanceOf: (e3, t3) => e3 instanceof t3, instanceOfOrNull: (e3, t3) => e3 === null || e3 instanceof t3, sameRef: (e3, t3) => e3 === t3, hashCode: (t3) => {
      if (typeof t3 === "object" || typeof t3 === "function" || typeof t3 === "symbol") {
        let e3 = p2.get(t3);
        if (typeof e3 === "number") {
          return e3;
        }
        e3 = m2();
        p2.set(t3, e3);
        return e3;
      } else if (typeof t3 === "number") {
        return t3 | 0;
      } else if (typeof t3 === "bigint") {
        return BigInt.asIntN(t3, 32);
      } else if (typeof t3 === "boolean") {
        return t3 ? 1 : 0;
      } else {
        return 0;
      }
    }, apply: (e3, t3, n3) => {
      try {
        if (e3 === null) {
          let e4 = k(t3);
          return e4(...n3);
        } else {
          return e3[t3](...n3);
        }
      } catch (e4) {
        v2(e4);
      }
    }, concatArray: (e3, t3) => [...e3, ...t3], getJavaException: (e3) => e3[W], getJSException: (e3) => {
      let t3 = l2.exports["teavm.getJsException"];
      return t3(e3);
    }, jsExports: () => l2.userExports };
    for (let e3 of ["wrapByte", "wrapShort", "wrapChar", "wrapInt", "wrapLong", "wrapFloat", "wrapDouble", "unwrapByte", "unwrapShort", "unwrapChar", "unwrapInt", "unwrapLong", "unwrapFloat", "unwrapDouble"]) {
      o2.teavmJso[e3] = d2;
    }
    function S(e3) {
      try {
        return e3();
      } catch (e4) {
        v2(e4);
      }
    }
    let F = [];
    for (let r3 = 0; r3 < 32; ++r3) {
      let e3 = F.length === 0 ? "" : F.join(", ");
      let t3 = [...F, "body"].join(", ");
      o2.teavmJso["createFunction" + r3] = new Function("wrapCallFromJavaToJs", ...F, "body", `return new Function('wrapCallFromJavaToJs', ${t3}).bind(this, wrapCallFromJavaToJs);`).bind(null, S);
      o2.teavmJso["bindFunction" + r3] = (e4, ...t4) => e4.bind(null, ...t4);
      o2.teavmJso["callFunction" + r3] = new Function("rethrowJsAsJava", "fn", ...F, `try {
    return fn(${e3});
} catch (e) {
    rethrowJsAsJava(e);
}`).bind(null, v2);
      o2.teavmJso["callMethod" + r3] = new Function("rethrowJsAsJava", "getGlobalName", "instance", "method", ...F, `try {
    return instance !== null
        ? instance[method](${e3})
        : getGlobalName(method)(${e3});
} catch (e) {
    rethrowJsAsJava(e);
}`).bind(null, v2, k);
      o2.teavmJso["construct" + r3] = new Function("rethrowJsAsJava", "constructor", ...F, `try {
    return new constructor(${e3});
} catch (e) {
    rethrowJsAsJava(e);
}`).bind(null, v2);
      o2.teavmJso["arrayOf" + r3] = new Function(...F, "return [" + e3 + "]");
      let n3 = "p" + (r3 + 1);
      F.push(n3);
    }
  }
  function t(e2) {
    return new Proxy(e2, { get(e3, t2) {
      let n2 = e3[t2];
      return new WebAssembly.Global({ value: "externref", mutable: false }, n2);
    } });
  }
  async function y(t2, a2) {
    let n2 = [];
    let r2 = {};
    for (let { module: o2, name: e2 } of w(t2)) {
      if (o2 in a2) {
        continue;
      }
      let t3 = r2[o2];
      if (t3 === void 0) {
        let e3 = [];
        t3 = e3;
        r2[o2] = t3;
        n2.push((async () => {
          let n3 = await import(o2);
          let r3 = {};
          for (let t4 of e3) {
            let e4 = t4 === "__self__" ? n3 : n3[t4];
            r3[t4] = new WebAssembly.Global({ value: "externref", mutable: false }, e4);
          }
          a2[o2] = r3;
        })());
      }
      t3.push(e2);
    }
    if (n2.length === 0) {
      return;
    }
    await Promise.all(n2);
  }
  function w(e2) {
    let t2 = WebAssembly.Module.customSections(e2, "teavm.imports");
    if (t2.length !== 1) {
      return WebAssembly.Module.imports(e2).filter((e3) => e3.kind === "global");
    }
    return JSON.parse(new TextDecoder().decode(t2[0]));
  }
  async function r(e2, t2) {
    if (!t2) {
      t2 = {};
    }
    let n2 = t2.nodejs || typeof process !== "undefined";
    let r2 = t2.stackDeobfuscator || {};
    let o2 = r2.infoLocation || "auto";
    let a2 = h(e2, n2);
    let [l2, i2, u2] = await Promise.all([r2.enabled ? b(e2, r2, n2) : Promise.resolve(null), a2, A(e2, o2, r2, n2)]);
    const s2 = {};
    let c2 = {};
    const f2 = d(s2, c2, t2, i2);
    if (typeof t2.installImports !== "undefined") {
      t2.installImports(s2);
    }
    if (!t2.noAutoImports) {
      await y(i2, s2);
    }
    let p2 = await WebAssembly.instantiate(i2, s2);
    f2.supplyExports(p2.exports);
    if (l2) {
      let e3 = o2 === "auto" || o2 === "embedded" ? i2 : null;
      let t3 = J(e3, u2, l2);
      if (t3 !== null) {
        f2.supplyStackDeobfuscator(t3);
      }
    }
    let m2 = { exports: c2, instance: p2, module: p2.module };
    for (let t3 in p2.exports) {
      let e3 = p2.exports[t3];
      if (e3 instanceof WebAssembly.Global) {
        Object.defineProperty(c2, t3, { get: () => e3.value });
      }
    }
    return m2;
  }
  async function h(e2, t2) {
    if (typeof e2 !== "string") {
      return await WebAssembly.compile(e2, { builtins: ["js-string"] });
    }
    let [n2, r2] = await v(e2, t2);
    let o2 = await WebAssembly.compileStreaming(n2, { builtins: ["js-string"] });
    r2();
    return o2;
  }
  function E() {
    if (j === null) {
      let e2 = new Int8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 2, 23, 1, 14, 119, 97, 115, 109, 58, 106, 115, 45, 115, 116, 114, 105, 110, 103, 4, 99, 97, 115, 116, 0, 0, 3, 1, 0, 5, 4, 1, 1, 0, 0, 10, -127, -128, -128, 0, 0]);
      j = !WebAssembly.validate(e2, { builtins: ["js-string"] });
    }
    return j;
  }
  async function b(e2, t2, n2) {
    if (typeof e2 !== "string" && !t2.path) {
      return null;
    }
    try {
      const r2 = {};
      const o2 = d(r2, {}, {});
      const a2 = await g(t2.path, e2, n2, r2);
      o2.supplyExports(a2.exports);
      return a2;
    } catch (e3) {
      console.warn("Could not load deobfuscator", e3);
      return null;
    }
  }
  async function g(e2, t2, n2, r2) {
    if (typeof e2 === "object") {
      return await WebAssembly.instantiate(e2, r2, { builtins: ["js-string"] });
    }
    const o2 = e2 || t2 + "-deobfuscator.wasm";
    let [a2, l2] = await v(o2, n2);
    const { instance: i2 } = await WebAssembly.instantiateStreaming(a2, r2, { builtins: ["js-string"] });
    l2();
    return i2;
  }
  async function v(r2, e2) {
    let o2;
    let a2;
    if (!e2) {
      o2 = await fetch(r2);
      a2 = () => {
      };
    } else {
      let e3 = await x();
      let t2 = await e3.open(r2, "r");
      let n2 = await t2.readableWebStream();
      o2 = new Response(n2, { headers: { "Content-Type": "application/wasm" } });
      a2 = () => t2.close();
    }
    return [o2, a2];
  }
  let o;
  async function x() {
    if (!o) {
      o = import("node:fs/promises");
    }
    return await o;
  }
  let j = null;
  function J(e2, t2, n2) {
    let r2 = null;
    let o2 = false;
    function a2() {
      if (!o2) {
        o2 = true;
        if (t2 !== null) {
          try {
            r2 = n2.exports.createFromExternalFile.value(t2);
          } catch (e3) {
            console.warn("Could not load create deobfuscator", e3);
          }
        }
        if (r2 == null && e2 !== null) {
          try {
            r2 = n2.exports.createForModule.value(e2);
          } catch (e3) {
            console.warn("Could not create deobfuscator from module data", e3);
          }
        }
      }
    }
    return (e3) => {
      a2();
      return r2 !== null ? r2.deobfuscate(e3) : [];
    };
  }
  async function A(e2, t2, n2, r2) {
    if (!n2.enabled) {
      return null;
    }
    if (typeof e2 !== "string" && !n2.externalInfoPath) {
      return null;
    }
    if (t2 !== "auto" && t2 !== "external") {
      return null;
    }
    if (typeof n2.externalInfoPath === "object") {
      return n2.externalInfoPath;
    }
    let o2 = n2.externalInfoPath || e2 + ".teadbg";
    let a2;
    if (!r2) {
      let e3 = await fetch(o2);
      if (!e3.ok) {
        return null;
      }
      a2 = await e3.arrayBuffer();
    } else {
      let e3 = await x();
      a2 = (await e3.readFile(o2)).buffer;
    }
    return new Int8Array(a2);
  }
  return { load: r, defaults: d, wrapImport: t };
})();

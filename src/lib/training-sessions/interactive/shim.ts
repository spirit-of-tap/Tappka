import { PREPARATION_STATE_LIMITS } from "./state"
import { ARTIFACT_MESSAGE } from "./protocol"

export const BOOT_ELEMENT_ID = "__tappka_boot"

/**
 * Runs inside the sandboxed page before any of its own scripts. Replaces
 * localStorage (unavailable in an opaque origin) with an in-memory store
 * seeded from the person's saved answers; every change is posted to Tappka,
 * which saves it to the database. Also applies theme updates and reports the
 * page height. Plain ES2020 in a string so no bundler or coverage tooling
 * rewrites it.
 */
export const ARTIFACT_SHIM = `(function () {
  "use strict";
  var M = ${JSON.stringify(ARTIFACT_MESSAGE)};
  var LIMITS = ${JSON.stringify(PREPARATION_STATE_LIMITS)};
  var bootEl = document.getElementById(${JSON.stringify(BOOT_ELEMENT_ID)});
  var boot = bootEl ? JSON.parse(bootEl.textContent || "{}") : {};
  if (bootEl) bootEl.remove();
  var data = new Map(Object.entries(boot.state || {}));
  var pending = false;
  function post(message) { window.parent.postMessage(message, "*"); }
  function snapshot() { var out = {}; data.forEach(function (v, k) { out[k] = v; }); return out; }
  function bytes(value) { return new TextEncoder().encode(JSON.stringify(value)).length; }
  function changed() {
    if (pending) return;
    pending = true;
    queueMicrotask(function () { pending = false; post({ type: M.storage, data: snapshot() }); });
  }
  function quota() { return new DOMException("Tappka: překročen limit úložiště", "QuotaExceededError"); }
  var store = {
    getItem: function (key) { key = String(key); return data.has(key) ? data.get(key) : null; },
    setItem: function (key, value) {
      key = String(key); value = String(value);
      if (key.length > LIMITS.maxKeyLength) throw quota();
      var had = data.has(key), previous = data.get(key);
      data.set(key, value);
      if (data.size > LIMITS.maxKeys || bytes(snapshot()) > LIMITS.maxBytes) {
        if (had) data.set(key, previous); else data.delete(key);
        throw quota();
      }
      changed();
    },
    removeItem: function (key) { if (data.delete(String(key))) changed(); },
    clear: function () { if (data.size > 0) { data.clear(); changed(); } },
    key: function (index) { var keys = Array.from(data.keys()); return index < keys.length ? keys[index] : null; },
    get length() { return data.size; }
  };
  try { Object.defineProperty(window, "localStorage", { value: store, configurable: true, enumerable: true }); } catch (e) {}
  function applyTheme(theme) {
    if (!theme || !theme.tokens) return;
    var root = document.documentElement;
    Object.keys(theme.tokens).forEach(function (name) { root.style.setProperty("--tappka-" + name, String(theme.tokens[name])); });
    root.setAttribute("data-tappka-mode", theme.mode === "dark" ? "dark" : "light");
    root.style.colorScheme = theme.mode === "dark" ? "dark" : "light";
    window.tappka.theme = theme;
    window.dispatchEvent(new CustomEvent("tappka:theme", { detail: theme }));
  }
  window.tappka = {
    version: 2,
    storage: store,
    theme: boot.theme || null,
    viewer: boot.viewer || null,
    people: Array.isArray(boot.people) ? boot.people : [],
    perspective: boot.perspective || null,
    personalize: function () { post({ type: M.personalized }); }
  };
  applyTheme(boot.theme);
  window.addEventListener("message", function (event) {
    if (event.source !== window.parent) return;
    var message = event.data;
    if (message && message.type === M.theme) applyTheme(message.theme);
    if (message && message.type === M.perspective && typeof message.key === "string") {
      window.tappka.perspective = message.key;
      window.dispatchEvent(new CustomEvent("tappka:perspective", { detail: message.key }));
    }
  });
  // A file dropped onto the frame would otherwise replace the page; Tappka handles uploads outside it.
  function swallowFileDrop(event) {
    if (event.dataTransfer && Array.prototype.indexOf.call(event.dataTransfer.types || [], "Files") >= 0) event.preventDefault();
  }
  window.addEventListener("dragover", swallowFileDrop);
  window.addEventListener("drop", swallowFileDrop);
  var lastHeight = 0, lastOverflow = null;
  function report() {
    var root = document.documentElement;
    var height = Math.ceil(Math.max(root.scrollHeight, document.body ? document.body.scrollHeight : 0));
    if (height !== lastHeight) { lastHeight = height; post({ type: M.resize, height: height }); }
    var overflow = root.scrollWidth > root.clientWidth + 1;
    if (overflow !== lastOverflow) { lastOverflow = overflow; post({ type: M.overflow, overflow: overflow }); }
  }
  var observer = new ResizeObserver(report);
  observer.observe(document.documentElement);
  document.addEventListener("DOMContentLoaded", function () { if (document.body) observer.observe(document.body); report(); });
  window.addEventListener("load", report);
  post({ type: M.ready, protocol: 1 });
})();`

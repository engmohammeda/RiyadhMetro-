/* ═══════════════════════════════════════════════════════════════════════════
   Display preferences — loaded in <head> so the choices apply before paint.
   Zero dependencies, works on every page, persists in localStorage and keeps
   multiple tabs in sync. An in-memory mirror keeps the switches usable even
   when storage is blocked (private mode / file:// in tests).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var root = document.documentElement;
  var KEYS = { text: 'rm.textsize', contrast: 'rm.contrast', motion: 'rm.motion' };
  var ATTRS = { text: 'data-textsize', contrast: 'data-contrast', motion: 'data-motion' };
  var ON = { text: 'large', contrast: 'high', motion: 'reduced' };
  var memory = {};

  try {
    Object.keys(KEYS).forEach(function (k) { memory[KEYS[k]] = localStorage.getItem(KEYS[k]); });
  } catch (e) { /* storage unavailable — memory stays empty */ }

  function read(key) { return memory[key] || null; }
  function write(key, value) {
    memory[key] = value;
    try { value ? localStorage.setItem(key, value) : localStorage.removeItem(key); } catch (e) { /* ignore */ }
  }

  function apply() {
    Object.keys(KEYS).forEach(function (name) {
      if (read(KEYS[name]) === ON[name]) root.setAttribute(ATTRS[name], ON[name]);
      else root.removeAttribute(ATTRS[name]);
    });
    syncButtons();
  }

  function syncButtons() {
    var buttons = document.querySelectorAll('[data-pref]');
    Array.prototype.forEach.call(buttons, function (btn) {
      var name = btn.getAttribute('data-pref');
      if (name === 'reset') return;
      var active = root.getAttribute(ATTRS[name]) === ON[name];
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.classList.toggle('is-active', active);
    });
  }

  function toggle(name) {
    if (name === 'reset') {
      Object.keys(KEYS).forEach(function (k) { write(KEYS[k], null); });
    } else {
      var active = root.getAttribute(ATTRS[name]) === ON[name];
      write(KEYS[name], active ? null : ON[name]);
    }
    apply();
    try { window.dispatchEvent(new CustomEvent('rm:prefchange')); } catch (e) { /* older browsers */ }
  }

  // Apply immediately (script is in <head>), then wire the UI once parsed.
  apply();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();

  function bind() {
    syncButtons();
    document.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-pref]') : null;
      if (!btn) return;
      e.preventDefault();
      toggle(btn.getAttribute('data-pref'));
    });
    window.addEventListener('storage', function (e) {
      if (e.key && Object.keys(KEYS).some(function (k) { return KEYS[k] === e.key; })) {
        memory[e.key] = e.newValue;
        apply();
      }
    });
  }
})();

'use strict';
/* ═══════════════════════════════════════════════════════════════════════════
   «City Line 2» refresh: structural contract + live display preferences.
   ═══════════════════════════════════════════════════════════════════════════ */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const { bootPage, skip } = require('./dom-helpers');

const PAGES = ['web/index.html', 'web/transport.html', 'web/destinations.html', 'web/google-maps.html'];

test('every front-end shell loads the clean design layer and the preferences bootstrap', () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.ok(html.includes('href="refresh.css"'), `${page} loads refresh.css`);
    assert.ok(html.includes('src="prefs.js"'), `${page} loads prefs.js`);
    assert.ok(html.indexOf('href="styles.css"') < html.indexOf('href="refresh.css"'), `${page} keeps the cascade order`);
    assert.ok(html.includes('class="pref-menu"'), `${page} exposes display settings`);
    for (const pref of ['text', 'contrast', 'motion', 'reset']) {
      assert.ok(html.includes(`data-pref="${pref}"`), `${page} has the ${pref} switch`);
    }
  }
});

test('the landing page adds quick shortcuts, a compact menu and a mobile dock', () => {
  const page = read('web/index.html');
  assert.equal((page.match(/class="quick-access"/g) || []).length, 1, 'one quick-access section');
  assert.equal((page.match(/class="quick-card"/g) || []).length, 4, 'four shortcut cards');
  for (const href of ['#network-workspace', '#lines', 'transport.html', 'destinations.html']) {
    assert.ok(page.includes(`href="${href}"`), `shortcut to ${href}`);
  }
  assert.ok(page.includes('class="nav-more"'), 'overflow navigation is a native details menu');
  assert.ok(page.includes('class="mobile-dock"'), 'mobile dock present');
  assert.equal((page.match(/class="mobile-dock"/g) || []).length, 1, 'one dock');
  assert.ok(read('web/transport.html').includes('class="mobile-dock"'), 'transport page has the dock');
  assert.ok(read('web/destinations.html').includes('class="mobile-dock"'), 'destinations page has the dock');
  // Existing planner ids and the single h1 must survive the redesign.
  for (const id of ['hero-title', 'hero-trip-builder', 'from', 'to', 'network-workspace', 'main-content']) {
    assert.equal((page.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${id} is still unique`);
  }
});

test('the new copy is translated in all eight interface languages', () => {
  const { I18N, LANGS } = require('../web/i18n.js');
  const keys = ['nav.more', 'quick.eyebrow', 'quick.title', 'quick.desc', 'quick.planDesc',
    'quick.linesDesc', 'quick.busDesc', 'quick.freeDesc', 'quick.dockAria'];
  Object.keys(LANGS).forEach(lang => {
    const missing = keys.filter(k => !I18N[lang][k]);
    assert.deepEqual(missing, [], `${lang} is missing: ${missing.join(', ')}`);
  });
  const markupKeys = [...read('web/index.html').matchAll(/data-i18n(?:-[a-z-]+)?="([^"]+)"/g)].map(m => m[1]);
  const missingAr = [...new Set(markupKeys)].filter(k => !I18N.ar[k]);
  assert.deepEqual(missingAr, [], `Arabic dictionary covers the redesigned markup: ${missingAr.join(', ')}`);
});

test('the refresh stylesheet stays RTL-first, accessible and print friendly', () => {
  const css = read('web/refresh.css');
  assert.ok(css.includes('inset-inline-end') && css.includes('inset-block-end'), 'logical properties');
  assert.ok(!/[^-]\bpadding-left\b|\bpadding-right\b|\bmargin-left\b|\bmargin-right\b/.test(css), 'no physical spacing');
  assert.ok(!/float:\s*(left|right)/.test(css), 'no physical floats');
  assert.ok(css.includes('min-height: 44px'), 'comfortable touch targets');
  for (const sel of ['[data-textsize="large"]', '[data-contrast="high"]', '[data-motion="reduced"]',
    'prefers-reduced-motion', 'prefers-contrast', 'forced-colors', '@media print', '.mobile-dock', '.quick-card']) {
    assert.ok(css.includes(sel), `${sel} covered`);
  }
  const worker = read('web/sw.js');
  assert.match(worker, /var VERSION = 'rm-v9'/);
  assert.ok(worker.includes("'./refresh.css'") && worker.includes("'./prefs.js'"), 'new assets cached offline');
});

test('display preferences work in the live page and persist as attributes', { skip, timeout: 30000 }, async () => {
  const ctx = await bootPage();
  try {
    assert.deepEqual(ctx.errors, [], 'no uncaught errors: ' + ctx.errors.join(' | '));
    const root = ctx.document.documentElement;
    const text = ctx.$('[data-pref="text"]');
    const contrast = ctx.$('[data-pref="contrast"]');
    const motion = ctx.$('[data-pref="motion"]');
    const reset = ctx.$('[data-pref="reset"]');
    assert.ok(text && contrast && motion && reset, 'all four switches are in the DOM');

    text.click();
    assert.equal(root.getAttribute('data-textsize'), 'large', 'larger text applied');
    assert.equal(text.getAttribute('aria-pressed'), 'true', 'pressed state exposed');
    contrast.click();
    motion.click();
    assert.equal(root.getAttribute('data-contrast'), 'high', 'high contrast applied');
    assert.equal(root.getAttribute('data-motion'), 'reduced', 'reduced motion applied');
    reset.click();
    assert.equal(root.getAttribute('data-textsize'), null, 'reset clears larger text');
    assert.equal(root.getAttribute('data-contrast'), null, 'reset clears contrast');
    assert.equal(root.getAttribute('data-motion'), null, 'reset clears motion');
    assert.equal(text.getAttribute('aria-pressed'), 'false', 'pressed state cleared');
  } finally { ctx.close(); }
});

test('the refreshed landing page still passes the WCAG 2.1 AA axe audit', { skip, timeout: 60000 }, async () => {
  let axe = null;
  try { axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch (e) { /* optional */ }
  if (!axe) return;
  const ctx = await bootPage();
  try {
    assert.deepEqual(ctx.errors, [], 'no uncaught errors: ' + ctx.errors.join(' | '));
    ctx.window.eval(axe);
    const res = await ctx.window.axe.run(ctx.document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }
    });
    const violations = [...res.violations].map(v => ({
      id: v.id, impact: v.impact,
      nodes: [...v.nodes].slice(0, 3).map(n => (n.html || '').slice(0, 160))
    }));
    assert.deepEqual(violations, [], JSON.stringify(violations, null, 2));
  } finally { ctx.close(); }
});

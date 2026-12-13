'use strict';
/* ═══════════════════════════════════════════════════════════════════════════
   Free & budget destinations: editorial data, generated catalogue, exports,
   the home teaser, the offline shell and the live catalogue UI.
   ═══════════════════════════════════════════════════════════════════════════ */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const json = f => JSON.parse(read(f));

const raw = json('data/free-destinations.json');
const catalogue = json('dist/riyadh-free-destinations.json');

test('the editorial dataset is complete, bilingual and fully sourced', () => {
  const ids = raw.destinations.map(d => d.id);
  assert.equal(new Set(ids).size, ids.length, 'destination ids are unique');
  assert.ok(ids.length >= 60, 'the catalogue covers the researched destinations');
  const sourceIds = new Set(raw.sources.map(s => s.id));
  assert.equal(sourceIds.size, raw.sources.length, 'source ids are unique');
  for (const d of raw.destinations) {
    assert.match(d.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, `${d.id} is a slug`);
    assert.ok(raw.categories[d.category], `${d.id} has a known category`);
    assert.ok(raw.costLevels[d.cost], `${d.id} has a known cost level`);
    assert.ok(d.name.ar && d.name.en, `${d.id} has bilingual names`);
    assert.ok(d.summary.ar && d.summary.en, `${d.id} has a bilingual summary`);
    assert.ok(d.lat > 24.3 && d.lat < 25.2 && d.lng > 46.4 && d.lng < 47.1, `${d.id} is in Riyadh`);
    assert.ok(d.sources.length, `${d.id} cites sources`);
    for (const s of d.sources) assert.ok(sourceIds.has(s), `${d.id} cites the registered source ${s}`);
    if (d.station) assert.ok(json('data/stations.json').stations.some(s => s.id === d.station), `${d.station} is a real station`);
  }
  for (const s of raw.sources) {
    assert.match(s.url, /^https:\/\//, `${s.id} has an https URL`);
    assert.ok(s.title.ar && s.title.en, `${s.id} has a bilingual title`);
  }
  assert.ok(raw.categories.library && raw.categories.park && raw.categories.waterfront,
    'libraries, parks and waterfronts are all covered');
});

test('every researched waterfront is listed, including paid and upcoming ones', () => {
  const wf = raw.waterfrontIndex;
  assert.ok(wf.length >= 25, 'the waterfront index is exhaustive');
  const names = new Set(wf.map(w => w.id));
  assert.equal(names.size, wf.length, 'waterfront ids are unique');
  const destIds = new Set(raw.destinations.map(d => d.id));
  const sourceIds = new Set(raw.sources.map(s => s.id));
  for (const w of wf) {
    assert.ok(w.name.ar && w.name.en, `${w.id} has bilingual names`);
    assert.ok(['free', 'low', 'conditional', 'paid', 'seasonal', 'upcoming'].includes(w.kind), `${w.id} has a known status`);
    assert.ok(w.note.ar && w.note.en, `${w.id} explains its status and access`);
    if (w.destinationId) assert.ok(destIds.has(w.destinationId), `${w.id} links to a real destination`);
    for (const s of w.sources) assert.ok(sourceIds.has(s), `${w.id} cites the registered source ${s}`);
  }
  for (const must of ['roshn-front', 'u-walk', 'the-zone', 'kafd-walk', 'sports-boulevard',
    'the-grove', 'bujairi-terrace', 'laysen-valley', 'via-riyadh', 'the-groves', 'boulevard-world']) {
    assert.ok(names.has(must), `${must} is in the complete waterfront index`);
  }
  assert.ok(wf.some(w => w.kind === 'upcoming'), 'under-construction frontages are disclosed');
  assert.ok(wf.some(w => w.kind === 'paid'), 'ticketed frontages are disclosed, not passed off as free');
});

test('the build resolves every destination to a station, walk and bus routes', () => {
  assert.equal(catalogue.items.length, raw.destinations.length);
  assert.equal(catalogue.waterfrontIndex.length, raw.waterfrontIndex.length);
  assert.equal(catalogue.stats.total, raw.destinations.length);
  assert.equal(catalogue.stats.waterfronts, raw.waterfrontIndex.length);
  assert.ok(catalogue.stats.free >= 50, 'most destinations are free');
  assert.ok(catalogue.stats.walkable >= 35, 'many are a short walk from a station');
  assert.ok(catalogue.stats.busConnected >= 40, 'bus routes are resolved where available');
  const stations = json('data/stations.json').stations.map(s => s.id);
  for (const i of catalogue.items) {
    assert.ok(stations.includes(i.station), `${i.id} resolved to a real station`);
    assert.ok(i.walkM >= 0 && i.walkMinutes >= 1, `${i.id} has a walk estimate`);
    assert.ok(['walk', 'bus'].includes(i.access), `${i.id} has an access class`);
    assert.equal(i.nearest[0].station, i.station, `${i.id} leads with its pinned station`);
    assert.ok(i.stationLines.length, `${i.id} has metro lines`);
    assert.match(i.mapsUrl, /^https:\/\/www\.google\.com\/maps/, `${i.id} has a map link`);
    if (i.access !== 'walk') assert.ok(i.busNote || i.busRoutes.length, `${i.id} explains the bus/car leg`);
  }
  assert.ok(catalogue.items.find(i => i.id === 'wadi-hanifa-south').busRoutes.includes('660'), 'bus 660 is kept from the source hint');
  assert.ok(catalogue.items.find(i => i.id === 'riyadh-zoo').busRoutes.includes('922'), 'bus 922 is kept from the source hint');
});

test('open-data exports include the full catalogue and the fare discounts', () => {
  const csv = read('dist/riyadh-free-destinations.csv');
  assert.match(csv, /^﻿?id,name_ar,name_en/);
  for (const col of ['cost', 'walk_m', 'access', 'bus_routes', 'sources', 'walking_directions']) {
    assert.ok(csv.includes(col), `CSV has ${col}`);
  }
  const geo = json('dist/riyadh-free-destinations.geojson');
  assert.equal(geo.type, 'FeatureCollection');
  assert.equal(geo.features.length, catalogue.items.length);
  for (const f of geo.features) {
    assert.equal(f.geometry.type, 'Point');
    assert.ok(f.properties.name_ar && f.properties.name_en);
    assert.ok(['#22c07a', '#f0b429', '#00ADE5'].includes(f.properties['marker-color']));
  }
  assert.ok(catalogue.transitNotes.ar.join(' ').includes('50'), 'the 50% Darb discount is published');
  assert.ok(catalogue.transitNotes.sources.includes('rpt-faq'), 'the fare note is sourced');
});

test('the home page links and advertises the new catalogue', () => {
  const home = read('web/index.html');
  assert.ok(home.includes('href="destinations.html"'), 'home links to the catalogue');
  assert.match(home, /class="free-teaser"/, 'the catalogue has a teaser');
  assert.ok(home.includes('data-i18n="freeTeaser.desc"'), 'the teaser is translated');
  const { I18N, LANGS } = require('../web/i18n.js');
  const keys = [...home.matchAll(/data-i18n(?:-[a-z-]+)?="([^"]+)"/g)].map(m => m[1]);
  for (const key of keys) assert.ok(I18N.ar[key], `Arabic dictionary covers ${key}`);
  for (const lang of Object.keys(LANGS)) {
    for (const key of ['nav.free', 'freeTeaser.title1', 'freeTeaser.desc', 'freeTeaser.cta', 'freeTeaser.sources']) {
      assert.ok(I18N[lang][key], `${lang} covers ${key}`);
    }
  }
  const worker = read('web/sw.js');
  for (const asset of ["'./destinations.html'", "'./destinations.css'", "'./destinations.js'", "'./data/destinations-data.js'"]) {
    assert.ok(worker.includes(asset), `offline shell caches ${asset}`);
  }
});

test('the catalogue page exposes the directory, the waterfront index and downloads', () => {
  const page = read('web/destinations.html');
  for (const marker of ['id="dest-stats"', 'id="dest-transit-notes"', 'id="dest-waterfront-list"',
    'id="dest-search"', 'id="dest-cats"', 'id="dest-cards"', 'id="dest-map"',
    'id="dest-index-table"', 'id="dest-source-list"', 'data/destinations-data.js', 'destinations.js']) {
    assert.ok(page.includes(marker), `missing ${marker}`);
  }
  assert.match(page, /<html lang="ar" dir="rtl" data-design="modern">/, 'Arabic-first document');
  for (const f of ['riyadh-free-destinations.csv', 'riyadh-free-destinations.geojson', 'riyadh-free-destinations.json']) {
    assert.ok(page.includes(f), `${f} is downloadable`);
  }
  const css = read('web/destinations.css');
  assert.match(css, /prefers-reduced-motion/, 'reduced motion is respected');
  assert.ok(!/[^-]\bpadding-left\b|\bpadding-right\b|\bmargin-left\b|\bmargin-right\b/.test(css), 'logical properties only');
});

const { bootDestinations, skip } = require('./destinations-dom');
let AXE_SOURCE = null;
try { AXE_SOURCE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch (e) { /* not installed */ }
const axeSkip = skip || (AXE_SOURCE ? false : 'axe-core is not installed — run `npm ci` to enable the audit');

test('the live page renders every card, the waterfront index and working filters', { skip, timeout: 30000 }, async () => {
  const ctx = await bootDestinations();
  try {
    assert.deepEqual(ctx.errors, [], 'no uncaught errors: ' + ctx.errors.join(' | '));
    const cards = ctx.$$('.fd-card');
    assert.equal(cards.length, catalogue.items.length, 'every destination has a card');
    assert.equal(ctx.$$('.fd-wf-item').length, catalogue.waterfrontIndex.length, 'every waterfront is listed');
    assert.ok(ctx.$('#dest-waterfront-note').textContent.length > 50, 'the completeness note is visible');
    assert.ok(ctx.$('#dest-stats').textContent.includes(String(catalogue.stats.total)), 'stats show the total');
    assert.equal(ctx.$$('#dest-index-table tbody tr').length, catalogue.items.length, 'the quick index covers all destinations');
    assert.equal(ctx.$$('#dest-source-list li').length, catalogue.sources.length, 'all sources are listed');

    // Category chips filter the catalogue.
    const waterfrontChip = ctx.$('#dest-cats [data-cat="waterfront"]');
    waterfrontChip.click();
    const waterfrontCount = catalogue.items.filter(i => i.category === 'waterfront').length;
    assert.equal(ctx.$$('.fd-card').length, waterfrontCount, 'category filter works');

    // Search is bilingual and the cost filter composes with it.
    ctx.$('#dest-cats [data-cat="all"]').click();
    const search = ctx.$('#dest-search');
    search.value = 'المتحف الوطني';
    search.dispatchEvent(new ctx.window.Event('input', { bubbles: true }));
    assert.ok(ctx.$$('.fd-card').length >= 1, 'Arabic search finds the National Museum');
    assert.ok(ctx.$$('.fd-card').length < catalogue.items.length, 'search narrows the list');
    search.value = '';
    search.dispatchEvent(new ctx.window.Event('input', { bubbles: true }));
    ctx.$('#dest-walk').checked = true;
    ctx.$('#dest-walk').dispatchEvent(new ctx.window.Event('change', { bubbles: true }));
    assert.equal(ctx.$$('.fd-card').length, catalogue.stats.walkable, 'the short-walk filter is exact');
    ctx.$('#dest-reset').click();
    assert.equal(ctx.$$('.fd-card').length, catalogue.items.length, 'reset restores all cards');
  } finally { ctx.close(); }
});

test('the catalogue switches to English and back without losing data', { skip, timeout: 30000 }, async () => {
  const ctx = await bootDestinations();
  try {
    assert.deepEqual(ctx.errors, [], 'no uncaught errors: ' + ctx.errors.join(' | '));
    const select = ctx.$('#lang-select');
    select.value = 'en';
    select.dispatchEvent(new ctx.window.Event('change', { bubbles: true }));
    assert.equal(ctx.document.documentElement.dir, 'ltr', 'English switches direction');
    assert.ok(ctx.$('#fd-title').textContent.includes('Free Riyadh'), 'the headline is translated');
    assert.equal(ctx.$$('.fd-card').length, catalogue.items.length, 'cards survive the language switch');
    assert.ok(ctx.$('#dest-waterfront-list').textContent.includes('Roshn Front'), 'waterfront names are translated');
    select.value = 'ar';
    select.dispatchEvent(new ctx.window.Event('change', { bubbles: true }));
    assert.equal(ctx.document.documentElement.dir, 'rtl', 'Arabic restores direction');
    assert.ok(ctx.$('#dest-waterfront-list').textContent.includes('واجهة روشن'), 'Arabic names are restored');
  } finally { ctx.close(); }
});

test('the live catalogue passes the WCAG 2.1 AA axe audit', { skip: axeSkip, timeout: 60000 }, async () => {
  const ctx = await bootDestinations();
  try {
    assert.deepEqual(ctx.errors, [], 'no uncaught errors: ' + ctx.errors.join(' | '));
    ctx.window.eval(AXE_SOURCE);
    const res = await ctx.window.axe.run(ctx.document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }
    });
    const violations = [...res.violations].map(v => ({
      id: v.id, impact: v.impact,
      nodes: [...v.nodes].slice(0, 3).map(n => (n.html || '').slice(0, 160))
    }));
    assert.deepEqual(violations, [], JSON.stringify(violations, null, 2));
    assert.ok(res.passes.length >= 40, 'axe actually ran: ' + res.passes.length + ' passing rules');
  } finally { ctx.close(); }
});

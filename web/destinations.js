/* ═══════════════════════════════════════════════════════════════════════════
   «الرياض المجانية» — free & budget destinations catalogue
   ---------------------------------------------------------------------------
   Reads the build-generated `window.RIYADH_DESTINATIONS` bundle (data/destinations-data.js),
   which already contains each destination resolved to its nearest metro station,
   walking distance/time and Riyadh Bus routes. No network calls, no API keys.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var CAT = window.RIYADH_DESTINATIONS;
  var $ = s => document.querySelector(s);
  var $$ = s => Array.prototype.slice.call(document.querySelectorAll(s));
  var esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
  var num = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  var UI = {
    ar: {
      'skip': 'تخطَّ إلى الدليل', 'lang.label': 'لغة الواجهة',
      'nav.home': 'الرئيسية', 'nav.plan': 'خطّط رحلتك', 'nav.transport': 'الحافلات والمناطق',
      'nav.free': 'الوجهات المجانية', 'nav.waterfronts': 'كل الواجهات', 'nav.cta': 'خطّط رحلتك',
      'dock.aria': 'التنقل السريع', 'dock.plan': 'خطّط رحلتك', 'dock.lines': 'المسارات', 'dock.bus': 'الحافلات', 'dock.free': 'الوجهات',
      'hero.waterfronts': '🌊 كل الواجهات', 'wf.eyebrow': 'فهرس الواجهات · لا يُغفل أحدها', 'wf.title1': 'كل الواجهات والمماشي', 'wf.title2': 'بحكمها وطريقة الوصول.',
      'wf.desc': 'فهرس شامل لكل واجهة وكورنيش وممشى مائي ورد في البحث، مع المجاني والرمزي والمشروط والمدفوع والموسمي وقيد الإنشاء. الوجهات التي تنطبق عليها شروط الدليل لها بطاقة كاملة في الفهرس أدناه.',
      'wf.kind.free': 'مجاني', 'wf.kind.low': 'رسوم رمزية', 'wf.kind.conditional': 'مجاني مشروط', 'wf.kind.paid': 'مدفوع', 'wf.kind.seasonal': 'موسمي مدفوع', 'wf.kind.upcoming': 'قيد الإنشاء',
      'wf.card': 'افتح البطاقة', 'wf.sources': 'مصادر', 'dir.eyebrowDynamic': '{n} وجهة · بيانات مفتوحة',
      'hero.eyebrow': 'دليل الوجهات · مفتوح وموثّق', 'hero.title1': 'الرياض المجانية،', 'hero.title2': 'على بُعد محطة.',
      'hero.lead': 'كل الوجهات المجانية والاقتصادية التي تصلها بمترو الرياض أو حافلاتها أو بمشية قصيرة: مكتبات، حدائق، متاحف وتراث، واجهات ومماشٍ، وجهات علمية، أسواق شعبية وصالات التخفيضات. لكل وجهة أقرب محطة، زمن المشي، خطوط الحافلات، السعر، أوقات العمل، ومصادر المعلومة.',
      'hero.browse': 'تصفّح كل الوجهات', 'hero.discount': 'تخفيضات التذاكر',
      'stat.total': 'وجهة موثّقة', 'stat.free': 'مجانية تماماً', 'stat.walk': 'ضمن مشية قصيرة',
      'stat.cats': 'تصنيفات', 'stat.stations': 'محطة مترو تخدمها', 'stat.sources': 'مصدراً موثّقاً',
      'transit.eyebrow': 'قبل أن تتحرّك', 'transit.title1': 'التذكرة نفسها،', 'transit.title2': 'وخصم يصل إلى النصف.',
      'transit.from': 'مصدر معلومات التذاكر:',
      'dir.eyebrow': 'دليل الوجهات · بيانات مفتوحة', 'dir.title1': 'كل الوجهات', 'dir.title2': 'في مكان واحد.',
      'dir.desc': 'ابحث بالاسم أو الحي أو المحطة، وصفِّ حسب النوع والتكلفة والمسار، أو اعرض فقط ما يمكن الوصول إليه مشياً. كل بطاقة تذكر مصدر معلوماتها.',
      'ctrl.searchAria': 'ابحث عن وجهة', 'ctrl.searchPh': 'ابحث: المتحف الوطني، حديقة، مكتبة، كيو، الدرعية…',
      'ctrl.cost': 'التكلفة', 'ctrl.line': 'مسار المترو', 'ctrl.sort': 'الترتيب',
      'ctrl.all': 'الكل', 'ctrl.free': 'مجاني تماماً', 'ctrl.low': 'رسوم رمزية', 'ctrl.discount': 'تخفيض / مجاني مشروط',
      'ctrl.sortWalk': 'أقرب مشياً', 'ctrl.sortName': 'الاسم', 'ctrl.sortCost': 'التكلفة',
      'ctrl.walkOnly': 'مشي قصير فقط (≤ 16 دقيقة)', 'ctrl.reset': 'مسح الفلاتر',
      'ctrl.allCats': 'كل الأنواع', 'count': 'عرض <b>{n}</b> من أصل {total} وجهة',
      'card.station': 'أقرب محطة', 'card.walk': 'المشي', 'card.exit': 'المخرج', 'card.hours': 'الأوقات',
      'card.price': 'السعر', 'card.bus': 'حافلات', 'card.busNote': 'الوصول', 'card.sources': 'المصادر ({n})',
      'card.map': '📍 على الخريطة', 'card.plan': '🚇 خطّط للمحطة', 'card.directions': '🚶 اتجاهات المشي',
      'card.gmaps': '🗺️ خرائط Google', 'card.far': 'بعيد عن المترو — حافلة/سيارة',
      'card.upcoming': 'قيد الإنشاء', 'card.free': 'مجاني', 'card.low': 'رسوم رمزية', 'card.discount': 'تخفيض',
      'card.min': 'دقيقة', 'card.km': 'كم', 'card.m': 'م',
      'empty': 'لا توجد وجهات مطابقة. جرّب كلمة أخرى أو امسح الفلاتر.',
      'index.title': 'فهرس سريع بكل الوجهات (الاسم · المحطة · المشي)',
      'index.name': 'الوجهة', 'index.category': 'النوع', 'index.station': 'أقرب محطة', 'index.walk': 'المشي', 'index.cost': 'التكلفة',
      'src.eyebrow': 'شفافية البيانات', 'src.title1': 'من أين جاءت', 'src.title2': 'كل معلومة؟',
      'src.desc': 'بُني الدليل من بحث على الإنترنت والخرائط المفتوحة (OpenStreetMap / Nominatim) وأدلة ميدانية لمحطات المترو، مع مصادر الأسعار الرسمية والصحفية. الأسعار والأوقات إرشادية وقد تتغير — تحقق قبل الزيارة.',
      'src.downloads': 'حمّل البيانات كاملة', 'src.sourceFile': 'ملف المصدر',
      'footer.note': 'مشروع مجتمعي مستقل وغير رسمي، غير تابع للهيئة الملكية لمدينة الرياض أو مشغّل النقل العام. الأسعار والأوقات إرشادية.',
      'legend.free': 'مجاني', 'legend.low': 'رسوم رمزية', 'legend.discount': 'تخفيض', 'legend.station': 'محطة مترو',
      'map.unavailable': 'الخريطة غير متاحة حالياً — كل البيانات معروضة في البطاقات والفهرس.'
    },
    en: {
      'skip': 'Skip to the directory', 'lang.label': 'Interface language',
      'nav.home': 'Home', 'nav.plan': 'Plan a trip', 'nav.transport': 'Bus & districts',
      'nav.free': 'Free destinations', 'nav.waterfronts': 'All waterfronts', 'nav.cta': 'Plan a trip',
      'dock.aria': 'Quick navigation', 'dock.plan': 'Plan a trip', 'dock.lines': 'Lines', 'dock.bus': 'Buses', 'dock.free': 'Destinations',
      'hero.waterfronts': '🌊 All waterfronts', 'wf.eyebrow': 'Waterfront index · none omitted', 'wf.title1': 'Every waterfront & promenade', 'wf.title2': 'with its status and access.',
      'wf.desc': 'A complete index of every waterfront, corniche and waterside promenade found in the research — free, low-cost, conditional, paid, seasonal and under construction. Qualifying destinations also have a full card in the directory below.',
      'wf.kind.free': 'Free', 'wf.kind.low': 'Low cost', 'wf.kind.conditional': 'Conditionally free', 'wf.kind.paid': 'Paid', 'wf.kind.seasonal': 'Ticketed seasonal', 'wf.kind.upcoming': 'Under construction',
      'wf.card': 'Open the card', 'wf.sources': 'sources', 'dir.eyebrowDynamic': '{n} destinations · open data',
      'hero.eyebrow': 'Destination guide · open & sourced', 'hero.title1': 'Free Riyadh,', 'hero.title2': 'one station away.',
      'hero.lead': 'Every free and budget-friendly destination you can reach on Riyadh Metro, Riyadh Bus or a short walk: libraries, parks, museums and heritage, waterfronts and promenades, science centres, traditional souqs and discount halls. Each entry lists its nearest station, walk time, bus routes, price, hours and sources.',
      'hero.browse': 'Browse all destinations', 'hero.discount': 'Fare discounts',
      'stat.total': 'documented destinations', 'stat.free': 'completely free', 'stat.walk': 'a short walk away',
      'stat.cats': 'categories', 'stat.stations': 'metro stations serving them', 'stat.sources': 'documented sources',
      'transit.eyebrow': 'Before you go', 'transit.title1': 'One ticket,', 'transit.title2': 'and up to half off.',
      'transit.from': 'Fare source:',
      'dir.eyebrow': 'Destination directory · open data', 'dir.title1': 'Every destination', 'dir.title2': 'in one place.',
      'dir.desc': 'Search by name, district or station, filter by type, cost and line, or show only what is within a short walk. Every card cites its sources.',
      'ctrl.searchAria': 'Search destinations', 'ctrl.searchPh': 'Search: National Museum, park, library, Q Market, Diriyah…',
      'ctrl.cost': 'Cost', 'ctrl.line': 'Metro line', 'ctrl.sort': 'Sort by',
      'ctrl.all': 'All', 'ctrl.free': 'Completely free', 'ctrl.low': 'Low cost', 'ctrl.discount': 'Discount / conditional free',
      'ctrl.sortWalk': 'Shortest walk', 'ctrl.sortName': 'Name', 'ctrl.sortCost': 'Cost',
      'ctrl.walkOnly': 'Short walk only (≤ 16 min)', 'ctrl.reset': 'Clear filters',
      'ctrl.allCats': 'All types', 'count': 'Showing <b>{n}</b> of {total} destinations',
      'card.station': 'Nearest station', 'card.walk': 'Walk', 'card.exit': 'Exit', 'card.hours': 'Hours',
      'card.price': 'Price', 'card.bus': 'Bus routes', 'card.busNote': 'Getting there', 'card.sources': 'Sources ({n})',
      'card.map': '📍 Show on map', 'card.plan': '🚇 Plan to station', 'card.directions': '🚶 Walking directions',
      'card.gmaps': '🗺️ Google Maps', 'card.far': 'Far from metro — bus/car needed',
      'card.upcoming': 'Under construction', 'card.free': 'Free', 'card.low': 'Low cost', 'card.discount': 'Discount',
      'card.min': 'min', 'card.km': 'km', 'card.m': 'm',
      'empty': 'No matching destinations. Try another term or clear the filters.',
      'index.title': 'Quick index of every destination (name · station · walk)',
      'index.name': 'Destination', 'index.category': 'Type', 'index.station': 'Nearest station', 'index.walk': 'Walk', 'index.cost': 'Cost',
      'src.eyebrow': 'Data transparency', 'src.title1': 'Where did', 'src.title2': 'every fact come from?',
      'src.desc': 'Compiled from web research, OpenStreetMap / Nominatim and field-checked metro station guides, plus official and press pricing sources. Prices and hours are indicative and may change — verify before visiting.',
      'src.downloads': 'Download the full dataset', 'src.sourceFile': 'Source file',
      'footer.note': 'An independent, unofficial community project, not affiliated with RCRC or the public transport operator. Prices and hours are indicative.',
      'legend.free': 'Free', 'legend.low': 'Low cost', 'legend.discount': 'Discount', 'legend.station': 'Metro station',
      'map.unavailable': 'Map unavailable right now — all data is listed in the cards and the index.'
    }
  };

  var state = { lang: 'ar', q: '', cat: 'all', cost: 'all', line: 'all', sort: 'walk', walkOnly: false };
  var sourceMap = {};
  var markerLayer = null, stationLayer = null, walkLayer = null, map = null, baseLayers = {}, baseIdx = 0;
  var COST_COLOUR = { free: '#22c07a', low: '#f0b429', discount: '#00ADE5' };

  function t(key, vars) {
    var s = (UI[state.lang] || UI.ar)[key] || UI.en[key] || key;
    if (vars) Object.keys(vars).forEach(k => { s = s.replace('{' + k + '}', vars[k]); });
    return s;
  }
  function loc(obj) { return obj ? (obj[state.lang] || obj.ar || obj.en || '') : ''; }
  function catOf(i) { return CAT.categories[i.category] || {}; }
  function costOf(i) { return CAT.costLevels[i.cost] || {}; }
  function lineBadges(i) {
    return i.stationLines.map(function (lid) {
      var l = CAT.lines[lid]; if (!l) return '';
      return '<span class="badge' + (lid === '4' ? ' dark' : '') + ' solo" style="background:' + esc(l.color) + '" title="' + esc(loc(l.name)) + '"><span class="num">' + esc(l.number) + '</span></span>';
    }).join('');
  }
  function shortCost(i) { return t('card.' + i.cost); }
  function distText(i) {
    return i.walkM >= 1000 ? (i.walkM / 1000).toFixed(1) + ' ' + t('card.km') : i.walkM + ' ' + t('card.m');
  }

  /* ───────────────────────────────────────────────────────────── 1. chrome */
  function applyLang() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    document.title = state.lang === 'ar'
      ? 'الوجهات المجانية والاقتصادية على مترو الرياض | Riyadh Metro'
      : 'Free & budget destinations on Riyadh Metro | مترو الرياض';
    var vars = { n: CAT.items.length, wf: (CAT.waterfrontIndex || []).length };
    $$('[data-d18n]').forEach(el => {
      var key = el.dataset.d18n;
      if (key === 'dir.eyebrow') key = 'dir.eyebrowDynamic';
      el.textContent = t(key, vars);
    });
    $$('[data-d18n-aria-label]').forEach(el => el.setAttribute('aria-label', t(el.dataset.d18nAriaLabel)));
    var search = $('#dest-search');
    if (search) { search.placeholder = t('ctrl.searchPh'); search.setAttribute('aria-label', t('ctrl.searchAria')); }
    $('#lang-select').value = state.lang;
    renderAll();
  }

  function applyTheme() {
    var stored;
    try { stored = localStorage.getItem('rm.theme'); } catch (e) { /* private mode */ }
    var theme = stored || document.documentElement.getAttribute('data-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    var btn = $('#btn-theme');
    if (btn) { btn.innerHTML = '<span aria-hidden="true">' + (theme === 'dark' ? '☀️' : '🌙') + '</span>'; }
    if (map && baseLayers.dark && baseLayers.light) {
      var wanted = theme === 'dark' ? 'dark' : 'light';
      if (wanted !== ['light', 'map', 'dark', 'sat'][baseIdx]) {
        map.removeLayer(baseLayers[['light', 'map', 'dark', 'sat'][baseIdx]]);
        baseIdx = ['light', 'map', 'dark', 'sat'].indexOf(wanted);
        baseLayers[wanted].addTo(map).bringToBack();
      }
    }
  }

  /* ───────────────────────────────────────────────────────── 2. renderers */
  function renderStats() {
    var s = CAT.stats;
    var cells = [
      [s.total, 'stat.total'], [s.free, 'stat.free'], [s.walkable, 'stat.walk'],
      [Object.keys(CAT.categories).length, 'stat.cats'], [s.stations, 'stat.stations'], [s.sources, 'stat.sources']
    ];
    $('#dest-stats').innerHTML = cells.map(c => '<div class="fd-stat"><b class="num">' + num(c[0]) + '</b><span>' + esc(t(c[1])) + '</span></div>').join('');
  }

  function renderTransitNotes() {
    var notes = CAT.transitNotes || {};
    $('#dest-transit-notes').innerHTML = (notes[state.lang] || notes.ar || []).map(n => '<li>' + esc(n) + '</li>').join('');
    var srcs = (notes.sources || []).map(id => sourceMap[id]).filter(Boolean);
    $('#dest-transit-src').innerHTML = esc(t('transit.from')) + ' ' + srcs.map(s =>
      '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(loc(s.title)) + '</a>').join(' · ');
  }

  function renderControls() {
    var counts = CAT.stats.byCategory || {};
    var chips = ['<button class="fd-chip" type="button" data-cat="all" aria-pressed="' + (state.cat === 'all') + '">' +
      esc(t('ctrl.allCats')) + ' <span class="fd-chip-n num">' + CAT.items.length + '</span></button>'];
    Object.keys(CAT.categories).forEach(function (key) {
      var c = CAT.categories[key];
      chips.push('<button class="fd-chip" type="button" data-cat="' + esc(key) + '" aria-pressed="' + (state.cat === key) + '">' +
        esc(c.icon || '📍') + ' ' + esc(loc(c)) + ' <span class="fd-chip-n num">' + (counts[key] || 0) + '</span></button>');
    });
    $('#dest-cats').innerHTML = chips.join('');
    $$('#dest-cats .fd-chip').forEach(b => b.addEventListener('click', function () {
      state.cat = b.dataset.cat; renderControls(); renderResults();
    }));

    var lineSel = $('#dest-line');
    var prev = state.line;
    lineSel.innerHTML = '<option value="all">' + esc(t('ctrl.all')) + '</option>' +
      Object.keys(CAT.lines).map(lid => {
        var l = CAT.lines[lid];
        return '<option value="' + esc(lid) + '">' + esc(l.number + ' · ' + loc(l.name)) + '</option>';
      }).join('');
    lineSel.value = prev;
    $('#dest-cost').value = state.cost;
    $('#dest-sort').value = state.sort;
    $('#dest-walk').checked = state.walkOnly;
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var out = CAT.items.filter(function (i) {
      if (state.cat !== 'all' && i.category !== state.cat) return false;
      if (state.cost !== 'all' && i.cost !== state.cost) return false;
      if (state.line !== 'all' && i.stationLines.indexOf(state.line) < 0) return false;
      if (state.walkOnly && i.access !== 'walk') return false;
      if (!q) return true;
      var hay = [i.name.ar, i.name.en, i.stationName.ar, i.stationName.en, loc(i.district),
        loc(i.summary), loc(i.hours), loc(i.price), loc(i.offer), i.id,
        (i.aliases ? (i.aliases.ar || []).concat(i.aliases.en || []).join(' ') : ''),
        i.busRoutes.join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
    var costOrder = { free: 0, discount: 1, low: 2 };
    out.sort(function (a, b) {
      if (state.sort === 'name') return loc(a.name).localeCompare(loc(b.name), state.lang);
      if (state.sort === 'cost') return (costOrder[a.cost] - costOrder[b.cost]) || (a.walkM - b.walkM);
      return a.walkM - b.walkM;
    });
    return out;
  }

  function sourceLinks(i) {
    return (i.sources || []).map(id => sourceMap[id]).filter(Boolean).map(s =>
      '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(loc(s.title)) + '</a>').join('');
  }

  function cardHtml(i) {
    var cat = catOf(i), cost = costOf(i);
    var tags = '<span class="fd-tag ' + esc(i.cost) + '">' + esc(cost.icon || '') + ' ' + esc(loc(cost)) + '</span>' +
      '<span class="fd-tag">' + esc(cat.icon || '📍') + ' ' + esc(loc(cat)) + '</span>' +
      (i.status === 'upcoming' ? '<span class="fd-tag upcoming">🚧 ' + esc(t('card.upcoming')) + '</span>' : '');
    var facts = '';
    facts += '<div class="fd-fact"><span>🚇</span><div><b>' + esc(t('card.station')) + ':</b> ' + esc(loc(i.stationName)) +
      ' ' + lineBadges(i) + '</div></div>';
    facts += '<div class="fd-fact"><span>🚶</span><div><b>' + esc(t('card.walk')) + ':</b> <span class="num">' + esc(distText(i)) + '</span>' +
      (i.access === 'walk' ? ' · <span class="num">' + i.walkMinutes + '</span> ' + esc(t('card.min')) : ' · ' + esc(t('card.far'))) + '</div></div>';
    if (i.exit) facts += '<div class="fd-fact"><span>🚪</span><div><b>' + esc(t('card.exit')) + ':</b> <span class="num">' + esc(i.exit) + '</span></div></div>';
    if (i.hours && (i.hours.ar || i.hours.en)) facts += '<div class="fd-fact"><span>🕒</span><div><b>' + esc(t('card.hours')) + ':</b> ' + esc(loc(i.hours)) + '</div></div>';
    if (i.price && (i.price.ar || i.price.en) && i.cost !== 'free') facts += '<div class="fd-fact"><span>💰</span><div><b>' + esc(t('card.price')) + ':</b> ' + esc(loc(i.price)) + '</div></div>';
    if (i.busRoutes && i.busRoutes.length) facts += '<div class="fd-fact"><span>🚌</span><div><b>' + esc(t('card.bus')) + ':</b><div class="fd-bus-routes">' +
      i.busRoutes.map(r => '<i class="num">' + esc(r) + '</i>').join('') + '</div></div></div>';
    if (i.busNote && loc(i.busNote)) facts += '<div class="fd-fact"><span>🧭</span><div><b>' + esc(t('card.busNote')) + ':</b> ' + esc(loc(i.busNote)) + '</div></div>';
    if (i.walkNote && loc(i.walkNote)) facts += '<div class="fd-fact"><span>📍</span><div>' + esc(loc(i.walkNote)) + '</div></div>';

    var actions = '<div class="fd-card-actions">' +
      '<button type="button" data-map="' + esc(i.id) + '">' + esc(t('card.map')) + '</button>' +
      '<a href="index.html#~' + esc(i.station) + '~' + esc(state.lang) + '">' + esc(t('card.plan')) + '</a>' +
      '<a href="' + esc(i.mapsUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(t('card.gmaps')) + '</a>' +
      (i.access === 'walk' ? '<a href="' + esc(i.walkUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(t('card.directions')) + '</a>' : '') +
      '</div>';

    return '<article class="fd-card" id="fd-' + esc(i.id) + '" data-id="' + esc(i.id) + '">' +
      '<div class="fd-card-top"><h3>' + esc(loc(i.name)) + '<span class="fd-en">' + esc(i.name.en) + '</span></h3></div>' +
      '<div class="fd-tags">' + tags + '</div>' +
      '<p class="fd-summary">' + esc(loc(i.summary)) + '</p>' +
      '<div class="fd-facts">' + facts + '</div>' +
      (i.offer && loc(i.offer) ? '<div class="fd-offer">🏷️ ' + esc(loc(i.offer)) + '</div>' : '') +
      (i.tip && loc(i.tip) ? '<p class="fd-tip">💡 ' + esc(loc(i.tip)) + '</p>' : '') +
      actions +
      '<details><summary>' + esc(t('card.sources', { n: (i.sources || []).length })) + '</summary>' + sourceLinks(i) + '</details>' +
      '</article>';
  }

  function renderResults() {
    var list = filtered();
    $('#dest-count').innerHTML = t('count', { n: list.length, total: CAT.items.length });
    $('#dest-cards').innerHTML = list.length ? list.map(cardHtml).join('') : '<div class="fd-empty">' + esc(t('empty')) + '</div>';
    $$('#dest-cards [data-map]').forEach(b => b.addEventListener('click', function () { focusOnMap(b.dataset.map); }));
    renderMarkers(list);
  }

  function renderIndex() {
    var head = '<thead><tr><th>' + esc(t('index.name')) + '</th><th>' + esc(t('index.category')) + '</th><th>' +
      esc(t('index.station')) + '</th><th>' + esc(t('index.walk')) + '</th><th>' + esc(t('index.cost')) + '</th></tr></thead>';
    var rows = CAT.items.slice().sort((a, b) => a.walkM - b.walkM).map(function (i) {
      return '<tr><td><a href="#fd-' + esc(i.id) + '">' + esc(loc(i.name)) + '</a></td>' +
        '<td>' + esc((catOf(i).icon || '') + ' ' + loc(catOf(i))) + '</td>' +
        '<td>' + esc(loc(i.stationName)) + '</td>' +
        '<td class="num">' + esc(distText(i)) + '</td>' +
        '<td>' + esc(shortCost(i)) + '</td></tr>';
    }).join('');
    $('#dest-index-table').innerHTML = head + '<tbody>' + rows + '</tbody>';
  }

  function renderSources() {
    $('#dest-source-list').innerHTML = CAT.sources.map(function (s) {
      return '<li><div><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(loc(s.title)) + '</a>' +
        '<small>' + esc(s.kind || '') + ' · ' + esc(s.checked || '') + '</small></div></li>';
    }).join('');
  }

  function renderLegend() {
    $('#dest-map-legend').innerHTML = ['free', 'low', 'discount'].map(function (k) {
      return '<span><i style="background:' + COST_COLOUR[k] + '"></i>' + esc(t('legend.' + k)) + '</span>';
    }).join('') + '<span><i style="background:#8ba396"></i>' + esc(t('legend.station')) + '</span>';
  }

  function renderWaterfronts() {
    var list = CAT.waterfrontIndex || [];
    var icon = { free: '🟢', low: '🟡', conditional: '🔵', paid: '🔴', seasonal: '🎟️', upcoming: '🚧' };
    $('#dest-waterfront-list').innerHTML = list.map(function (w) {
      var links = (w.sources || []).map(function (id) { return sourceMap[id]; }).filter(Boolean).map(function (src) {
        return '<a href="' + esc(src.url) + '" target="_blank" rel="noopener noreferrer">' + esc(loc(src.title)) + '</a>';
      }).join('');
      return '<article class="fd-wf-item" id="wf-' + esc(w.id) + '">' +
        '<h3>' + esc(icon[w.kind] || '📍') + ' ' + esc(loc(w.name)) + '<span class="fd-en">' + esc(w.name.en) + '</span></h3>' +
        '<div class="fd-wf-meta"><span class="fd-wf-kind ' + esc(w.kind) + '">' + esc(t('wf.kind.' + w.kind)) + '</span>' +
        (w.destinationId ? '<a href="#fd-' + esc(w.destinationId) + '">' + esc(t('wf.card')) + ' ↗</a>' : '') + '</div>' +
        '<p>' + esc(loc(w.note)) + '</p>' +
        (links ? '<details><summary>' + esc(t('wf.sources')) + ' (' + (w.sources || []).length + ')</summary>' + links + '</details>' : '') +
        '</article>';
    }).join('');
    $('#dest-waterfront-note').textContent = loc(CAT.waterfrontIndexNote);
  }

  function renderAll() {
    renderStats(); renderTransitNotes(); renderWaterfronts(); renderControls(); renderResults();
    renderIndex(); renderSources(); renderLegend();
  }

  /* ─────────────────────────────────────────────────────────────── 3. map */
  function initMap() {
    if (typeof window.L === 'undefined') return;
    try {
      map = L.map('dest-map', { zoomControl: true, scrollWheelZoom: false }).setView([24.71, 46.70], 10);
      baseLayers = {
        light: L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', { maxZoom: 19, subdomains: 'abcd', attribution: '&copy; OpenStreetMap &copy; CARTO' }),
        map: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }),
        dark: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { maxZoom: 19, subdomains: 'abcd', attribution: '&copy; OpenStreetMap &copy; CARTO' }),
        sat: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Tiles &copy; Esri' })
      };
      var dark = document.documentElement.getAttribute('data-theme') === 'dark';
      baseIdx = dark ? 2 : 0;
      baseLayers[['light', 'map', 'dark', 'sat'][baseIdx]].addTo(map);
      markerLayer = L.layerGroup().addTo(map);
      stationLayer = L.layerGroup().addTo(map);
      walkLayer = L.layerGroup().addTo(map);
    } catch (e) { map = null; }
    if (!map) $('#dest-map').innerHTML = '<p style="padding:20px">' + esc(t('map.unavailable')) + '</p>';
  }

  function renderMarkers(list) {
    if (!map || !markerLayer) return;
    markerLayer.clearLayers(); stationLayer.clearLayers(); walkLayer.clearLayers();
    var stations = {};
    list.forEach(function (i) {
      var m = L.circleMarker([i.lat, i.lng], {
        radius: 7, color: '#ffffff', weight: 1.5,
        fillColor: COST_COLOUR[i.cost] || '#22c07a', fillOpacity: .95
      }).addTo(markerLayer);
      m.bindPopup('<div class="fd-leaflet-popup"><b>' + esc(loc(i.name)) + '</b>' +
        esc(loc(catOf(i))) + ' · ' + esc(shortCost(i)) + '<br>' +
        '🚇 ' + esc(loc(i.stationName)) + ' · ' + esc(distText(i)) + '<br>' +
        '<a href="' + esc(i.mapsUrl) + '" target="_blank" rel="noopener noreferrer">Google Maps ↗</a></div>');
      m.on('click', function () { highlightCard(i.id); });
      var st = CAT.stations[i.station];
      if (st) stations[st.id] = st;
    });
    Object.keys(stations).forEach(function (id) {
      var st = stations[id];
      L.circleMarker([st.lat, st.lng], { radius: 4, color: '#8ba396', weight: 1.5, fillColor: '#0f1f18', fillOpacity: 1 })
        .bindPopup('<div class="fd-leaflet-popup"><b>🚇 ' + esc(loc(st.name)) + '</b>' + esc(st.lines.join(' · ')) + '</div>')
        .addTo(stationLayer);
    });
    if (list.length) {
      var bounds = L.latLngBounds(list.map(i => [i.lat, i.lng]));
      map.fitBounds(bounds.pad(0.18), { animate: false, maxZoom: 13 });
    }
  }

  function highlightCard(id) {
    $$('.fd-card').forEach(c => c.style.borderColor = '');
    var card = document.getElementById('fd-' + id);
    if (card) card.style.borderColor = 'var(--accent)';
  }

  function focusOnMap(id) {
    var i = CAT.items.filter(x => x.id === id)[0];
    if (!i) return;
    if (!map) { var card = document.getElementById('fd-' + id); if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    walkLayer.clearLayers();
    L.polyline([[i.stationLat, i.stationLng], [i.lat, i.lng]], { color: '#d3f17b', weight: 2, dashArray: '5 6', opacity: .8 }).addTo(walkLayer);
    map.flyTo([i.lat, i.lng], 15, { duration: .7 });
    markerLayer.eachLayer(function (m) {
      var ll = m.getLatLng();
      if (Math.abs(ll.lat - i.lat) < 1e-6 && Math.abs(ll.lng - i.lng) < 1e-6) m.openPopup();
    });
    highlightCard(id);
    $('#dest-map').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* ───────────────────────────────────────────────────────────── 4. wiring */
  function init() {
    if (!CAT || !CAT.items) {
      $('#dest-cards').innerHTML = '<div class="fd-empty">تعذّر تحميل بيانات الوجهات — شغّل <code>npm run build</code> ثم حدّث الصفحة.</div>';
      return;
    }
    (CAT.sources || []).forEach(s => { sourceMap[s.id] = s; });
    var navLang;
    try { navLang = (navigator.language || 'ar').slice(0, 2).toLowerCase(); } catch (e) { navLang = 'ar'; }
    var saved = null;
    try { saved = localStorage.getItem('rm.lang'); } catch (e) { /* private mode */ }
    state.lang = saved === 'en' || saved === 'ar' ? saved : (navLang === 'ar' ? 'ar' : 'en');
    applyTheme();
    initMap();
    applyLang();

    $('#lang-select').addEventListener('change', function () {
      state.lang = this.value === 'en' ? 'en' : 'ar';
      try { localStorage.setItem('rm.lang', state.lang); } catch (e) { /* ignore */ }
      applyLang();
    });
    $('#btn-theme').addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('rm.theme', next); } catch (e) { /* ignore */ }
      applyTheme();
    });
    $('#dest-search').addEventListener('input', function () { state.q = this.value; renderResults(); });
    $('#dest-cost').addEventListener('change', function () { state.cost = this.value; renderResults(); });
    $('#dest-line').addEventListener('change', function () { state.line = this.value; renderResults(); });
    $('#dest-sort').addEventListener('change', function () { state.sort = this.value; renderResults(); });
    $('#dest-walk').addEventListener('change', function () { state.walkOnly = this.checked; renderResults(); });
    $('#dest-reset').addEventListener('click', function () {
      state.q = ''; state.cat = 'all'; state.cost = 'all'; state.line = 'all'; state.sort = 'walk'; state.walkOnly = false;
      $('#dest-search').value = '';
      renderControls(); renderResults();
    });

    // Deep link: #id=<destination> focuses a card and its map marker.
    var m = /^#id=([a-z0-9-]+)$/.exec(location.hash || '');
    if (m && CAT.items.some(x => x.id === m[1])) {
      state.q = ''; state.cat = 'all'; state.cost = 'all'; state.line = 'all'; state.walkOnly = false;
      renderControls(); renderResults();
      setTimeout(function () { focusOnMap(m[1]); }, 250);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

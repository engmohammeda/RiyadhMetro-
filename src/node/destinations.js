'use strict';
/*
 * Free & budget destinations (data/free-destinations.json)
 * ---------------------------------------------------------------------------
 * The editorial dataset is deliberately kept separate from places.json: it
 * carries cost, opening hours, offers, source URLs and access notes that the
 * journey-planner's place index does not need. At build time we resolve each
 * destination against the canonical network and the Riyadh Bus register:
 *
 *   · nearest metro station (pinned with `station` when a source names one),
 *     straight-line distance and estimated walking minutes at walkingKmh;
 *   · nearest operating bus stops within BUS_RADIUS_M, with the route numbers
 *     that serve them — this is what "على مسار النقل العام" means for places
 *     that are not within a short walk of a station;
 *   · an `access` class: 'walk' (≤ WALK_RADIUS_M) or 'bus'.
 *
 * Everything is exported as JSON/CSV/GeoJSON and as a browser bundle so the
 * catalogue page and the open-data downloads stay in sync.
 */
const geo = require('../geo');
const links = require('../links');
const RMNetwork = require('../network');

const WALK_RADIUS_M = 1200;   // ~16 min at 4.5 km/h — "مسافة مشي بسيطة"
const BUS_RADIUS_M = 900;     // operating stops worth listing for a transfer
const MAX_BUS_STOPS = 3;
const MAX_ROUTES = 12;

function csvCell(value) {
  const s = String(value == null ? '' : value);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

/** Validate the editorial dataset before it reaches any export. */
function validateDestinations(raw, network) {
  const errors = [], warnings = [];
  if (!raw || !Array.isArray(raw.destinations)) return { errors: ['missing destinations[]'], warnings, stats: {} };
  const seen = new Set(), sourceIds = new Set((raw.sources || []).map(s => s.id));
  const cats = raw.categories || {}, costs = raw.costLevels || {};
  raw.destinations.forEach(d => {
    if (seen.has(d.id)) errors.push(`duplicate destination id "${d.id}"`);
    seen.add(d.id);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.id || '')) errors.push(`destination "${d.id}" is not a lowercase slug`);
    if (!d.name || !d.name.ar || !d.name.en) errors.push(`destination "${d.id}" needs ar/en names`);
    if (!cats[d.category]) errors.push(`destination "${d.id}" has unknown category "${d.category}"`);
    if (!costs[d.cost]) errors.push(`destination "${d.id}" has unknown cost level "${d.cost}"`);
    if (typeof d.lat !== 'number' || typeof d.lng !== 'number' || !(d.lat > 24.3 && d.lat < 25.2 && d.lng > 46.4 && d.lng < 47.1)) {
      errors.push(`destination "${d.id}" has invalid coordinates`);
    }
    if (d.station && (!network.stations || !network.stations[d.station])) errors.push(`destination "${d.id}" references unknown station "${d.station}"`);
    if (!d.sources || !d.sources.length) errors.push(`destination "${d.id}" has no sources`);
    (d.sources || []).forEach(s => { if (!sourceIds.has(s)) errors.push(`destination "${d.id}" cites unknown source "${s}"`); });
    if (!d.summary || !d.summary.ar || !d.summary.en) warnings.push(`destination "${d.id}" is missing a bilingual summary`);
  });
  (raw.sources || []).forEach(s => {
    if (!s.id || !s.url || !/^https:\/\//.test(s.url)) errors.push(`source "${s.id}" needs an https URL`);
  });
  const waterfronts = raw.waterfrontIndex || [];
  const wfSeen = new Set();
  waterfronts.forEach(w => {
    if (!w.id || wfSeen.has(w.id)) errors.push(`duplicate or missing waterfrontIndex id "${w.id}"`);
    wfSeen.add(w.id);
    if (!w.name || !w.name.ar || !w.name.en) errors.push(`waterfront "${w.id}" needs ar/en names`);
    if (!['free', 'low', 'conditional', 'paid', 'seasonal', 'upcoming'].includes(w.kind)) errors.push(`waterfront "${w.id}" has unknown kind "${w.kind}"`);
    if (w.destinationId && !seen.has(w.destinationId)) errors.push(`waterfront "${w.id}" links to unknown destination "${w.destinationId}"`);
    (w.sources || []).forEach(s => { if (!sourceIds.has(s)) errors.push(`waterfront "${w.id}" cites unknown source "${s}"`); });
  });
  const stats = {
    destinations: raw.destinations.length,
    free: raw.destinations.filter(d => d.cost === 'free').length,
    categories: Object.keys(cats).length,
    sources: (raw.sources || []).length,
    waterfronts: waterfronts.length
  };
  return { errors, warnings, stats };
}

/** stopId → sorted list of bus route numbers serving it. */
function busRouteIndex(bus) {
  const index = Object.create(null);
  ((bus && bus.routes && bus.routes.routes) || []).forEach(r => {
    (r.stops || []).forEach(sid => {
      if (!index[sid]) index[sid] = new Set();
      index[sid].add(String(r.number != null ? r.number : r.id));
    });
  });
  const byNumber = (a, b) => (Number(a) - Number(b)) || String(a).localeCompare(String(b));
  const out = Object.create(null);
  Object.keys(index).forEach(sid => { out[sid] = [...index[sid]].sort(byNumber); });
  return out;
}

/**
 * Resolve raw destinations against the built metro network and bus register.
 * @returns {object} catalogue: { updated, categories, costLevels, transitNotes,
 *   sources, items, stats, stations, lines, built }
 */
function resolveDestinations(data) {
  const raw = data.destinations;
  const network = data.network;
  const walkKmh = (network.params && network.params.walkingKmh) || 4.5;
  const metresPerMinute = walkKmh * 1000 / 60;
  const routesAt = busRouteIndex(data.bus);
  const stops = ((data.bus && data.bus.stops && data.bus.stops.stops) || []).filter(s => s.operating !== false);

  const items = raw.destinations.map(d => {
    const near = RMNetwork.nearestStations(network, d.lat, d.lng, 3).map(n => ({
      station: n.station.id,
      distanceM: n.distanceM,
      walkMinutes: Math.max(1, Math.round(n.distanceM / metresPerMinute))
    }));
    let nearest = near;
    if (d.station && network.stations[d.station]) {
      const st = network.stations[d.station];
      const distanceM = Math.round(geo.haversine([d.lat, d.lng], [st.lat, st.lng]));
      nearest = [{ station: d.station, distanceM, walkMinutes: Math.max(1, Math.round(distanceM / metresPerMinute)) }]
        .concat(near.filter(n => n.station !== d.station)).slice(0, 3);
    }
    const primary = nearest[0];
    const station = network.stations[primary.station];

    // Operating bus stops within BUS_RADIUS_M, closest first.
    const busStops = stops.map(s => ({ stop: s, distanceM: Math.round(geo.haversine([d.lat, d.lng], [s.lat, s.lng])) }))
      .filter(x => x.distanceM <= BUS_RADIUS_M)
      .sort((a, b) => a.distanceM - b.distanceM)
      .slice(0, MAX_BUS_STOPS)
      .map(x => ({
        id: x.stop.id,
        code: x.stop.code || '',
        name: x.stop.name || {},
        distanceM: x.distanceM,
        routes: (routesAt[x.stop.id] || []).slice(0, 8)
      }));
    // A source may name a connecting bus that is not within BUS_RADIUS_M of the
    // approximate pin (e.g. 922 to the zoo, 660 to Wadi Hanifah) — keep it.
    const hinted = (d.busRoutesHint || []).map(String);
    const allRoutes = [...new Set(hinted.concat(busStops.reduce((acc, s) => acc.concat(s.routes), [])))]
      .sort((a, b) => (Number(a) - Number(b)) || String(a).localeCompare(String(b)))
      .slice(0, MAX_ROUTES);

    const item = Object.assign({}, d, {
      station: primary.station,
      stationName: station.name,
      stationLines: station.lines.slice(),
      stationLat: station.lat,
      stationLng: station.lng,
      nearest: nearest,
      walkM: primary.distanceM,
      walkMinutes: primary.walkMinutes,
      access: primary.distanceM <= WALK_RADIUS_M ? 'walk' : 'bus',
      busStops: busStops,
      busRoutes: allRoutes,
      mapsUrl: links.googleMapsPlace(d.lat, d.lng),
      walkUrl: 'https://www.google.com/maps/dir/?api=1&origin=' + station.lat + ',' + station.lng +
        '&destination=' + d.lat + ',' + d.lng + '&travelmode=walking'
    });
    return item;
  });

  // Only stations referenced by the catalogue are needed by the web map.
  const stations = {};
  items.forEach(i => {
    const s = network.stations[i.station];
    stations[s.id] = { id: s.id, name: s.name, lat: s.lat, lng: s.lng, lines: s.lines.slice() };
  });
  const lines = {};
  network.lineOrder.forEach(lid => {
    const l = network.lines[lid];
    lines[lid] = { id: lid, number: l.number, color: l.color, name: l.name };
  });

  const counts = {};
  items.forEach(i => { counts[i.category] = (counts[i.category] || 0) + 1; });
  const stats = {
    total: items.length,
    free: items.filter(i => i.cost === 'free').length,
    lowCost: items.filter(i => i.cost === 'low').length,
    discount: items.filter(i => i.cost === 'discount').length,
    walkable: items.filter(i => i.access === 'walk').length,
    busConnected: items.filter(i => i.busRoutes.length > 0).length,
    waterfronts: (raw.waterfrontIndex || []).length,
    stations: Object.keys(stations).length,
    sources: (raw.sources || []).length,
    byCategory: counts
  };

  return {
    _comment: 'Generated by scripts/build.js — do not edit. Source: data/free-destinations.json',
    updated: raw.updated,
    built: data.buildTime || null,
    categories: raw.categories,
    costLevels: raw.costLevels,
    transitNotes: raw.transitNotes,
    sources: raw.sources,
    waterfrontIndex: raw.waterfrontIndex || [],
    waterfrontIndexNote: raw.waterfrontIndexNote || null,
    stats: stats,
    stations: stations,
    lines: lines,
    items: items
  };
}

function destinationsCsv(catalogue) {
  const header = ['id', 'name_ar', 'name_en', 'category', 'category_ar', 'cost', 'price_ar', 'price_en',
    'hours_ar', 'hours_en', 'district_ar', 'latitude', 'longitude', 'coordinate_source', 'status',
    'nearest_station_id', 'nearest_station_ar', 'nearest_station_en', 'station_lines', 'exit',
    'walk_m', 'walk_min', 'access', 'bus_routes', 'bus_stop_codes', 'summary_ar', 'offer_ar', 'tip_ar',
    'sources', 'google_maps', 'walking_directions'];
  const rows = [header.join(',')];
  catalogue.items.forEach(i => {
    const cat = catalogue.categories[i.category] || {};
    rows.push([
      i.id, i.name.ar, i.name.en, i.category, cat.ar || '', i.cost,
      (i.price || {}).ar || '', (i.price || {}).en || '',
      (i.hours || {}).ar || '', (i.hours || {}).en || '', (i.district || {}).ar || '',
      i.lat.toFixed(6), i.lng.toFixed(6), i.coordinateSource || 'approx', i.status || '',
      i.station, i.stationName.ar, i.stationName.en, i.stationLines.join(';'), i.exit || '',
      i.walkM, i.walkMinutes, i.access, i.busRoutes.join(';'), i.busStops.map(s => s.code).join(';'),
      (i.summary || {}).ar || '', (i.offer || {}).ar || '', (i.tip || {}).ar || '',
      i.sources.join(';'), i.mapsUrl, i.walkUrl
    ].map(csvCell).join(','));
  });
  return '\uFEFF' + rows.join('\r\n') + '\r\n';
}

function destinationsGeoJson(catalogue) {
  const colours = { free: '#22c07a', low: '#f0b429', discount: '#00ADE5' };
  return {
    type: 'FeatureCollection',
    name: 'riyadh-free-destinations',
    metadata: { updated: catalogue.updated, count: catalogue.items.length, source: 'data/free-destinations.json' },
    features: catalogue.items.map(i => ({
      type: 'Feature',
      id: i.id,
      geometry: { type: 'Point', coordinates: [i.lng, i.lat] },
      properties: {
        'marker-color': colours[i.cost] || '#22c07a',
        'marker-size': 'medium',
        id: i.id,
        name_ar: i.name.ar, name_en: i.name.en,
        category: i.category, category_ar: (catalogue.categories[i.category] || {}).ar || '',
        cost: i.cost, cost_ar: (catalogue.costLevels[i.cost] || {}).ar || '',
        price_ar: (i.price || {}).ar || '', hours_ar: (i.hours || {}).ar || '',
        district_ar: (i.district || {}).ar || '', summary_ar: (i.summary || {}).ar || '',
        status: i.status || '',
        station: i.station, station_ar: i.stationName.ar, station_en: i.stationName.en,
        station_lines: i.stationLines.join(';'), exit: i.exit || '',
        walk_m: i.walkM, walk_min: i.walkMinutes, access: i.access,
        bus_routes: i.busRoutes.join(';'), coordinate_source: i.coordinateSource || 'approx',
        sources: i.sources.join(';'), google_maps: i.mapsUrl, walking_directions: i.walkUrl
      }
    }))
  };
}

module.exports = { validateDestinations, resolveDestinations, destinationsCsv, destinationsGeoJson, WALK_RADIUS_M, BUS_RADIUS_M };

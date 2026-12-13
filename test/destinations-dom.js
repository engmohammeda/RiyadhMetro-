'use strict';
/* jsdom harness for web/destinations.html.
   The real data bundle and catalogue UI run; Leaflet is replaced with a tiny
   stand-in because jsdom has no layout engine or tile canvas. */
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '..');
let JSDOM;
try { JSDOM = require('jsdom').JSDOM; } catch (e) { JSDOM = null; }
const skip = JSDOM ? false : 'jsdom is not installed — run `npm ci` to enable the browser suite';

const LEAFLET_STUB = `
(function () {
  function layer() {
    var o = {
      addTo: function () { return o; }, bindPopup: function () { return o; },
      openPopup: function () { return o; }, on: function () { return o; },
      clearLayers: function () { return o; }, eachLayer: function () { return o; },
      getLatLng: function () { return { lat: 0, lng: 0 }; },
      bringToBack: function () { return o; }
    };
    return o;
  }
  window.L = {
    map: function () {
      var m = {
        setView: function () { return m; }, fitBounds: function () { return m; },
        flyTo: function () { return m; }, removeLayer: function () { return m; }
      };
      return m;
    },
    tileLayer: layer, layerGroup: layer, circleMarker: layer, polyline: layer,
    latLngBounds: function () { return { pad: function () { return this; } }; }
  };
})();
`;

async function bootDestinations(hash) {
  const errors = [];
  const { VirtualConsole } = require('jsdom');
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(String(e && e.message || e)));
  vc.on('error', (...a) => errors.push(a.join(' ')));

  const file = path.join(ROOT, 'web', 'destinations.html');
  let html = fs.readFileSync(file, 'utf8');
  // Drop the real Leaflet tag; the stub above supplies exactly what the page uses.
  html = html.replace(/<script src="vendor\/leaflet\/leaflet\.js"><\/script>/, '');
  const url = pathToFileURL(file).href + (hash || '');
  const dom = new JSDOM(html, {
    url, runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(window) {
      window.Element.prototype.scrollIntoView = function () {};
      window.scrollTo = function () {};
      window.eval(LEAFLET_STUB);
    }
  });
  const { window } = dom;
  await new Promise(res => {
    if (window.document.readyState === 'complete') return res();
    window.addEventListener('load', res);
    setTimeout(res, 4000);
  });
  await new Promise(res => setTimeout(res, 150));
  return {
    window, document: window.document, errors,
    $: s => window.document.querySelector(s),
    $$: s => [...window.document.querySelectorAll(s)],
    close: () => { try { window.close(); } catch (e) { /* already closed */ } }
  };
}

module.exports = { ROOT, bootDestinations, skip };

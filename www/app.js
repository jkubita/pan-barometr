// Pan Barometr – aplikace pro Android (Capacitor). Převzato z rozšíření Pocasi-postavicka.
import { REGIONS, getStations, getObservation, getForecast, distanceKm } from './chmi.js';
import { figureState, figureSVG } from './figure.js';
import { chooseQuote, windLevel, precipKind } from './hlasky.js';
import { skyState, skySVG, SKY_CSS, isDarkSky } from './sky.js';

document.head.insertAdjacentHTML('beforeend', `<style>${SKY_CSS}</style>`);

const app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (v, d = 1) => (v === null || v === undefined ? '–' : v.toFixed(d).replace('.', ','));
const hm = (t) => new Date(t).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
const deg = (v) => (v === null || v === undefined ? '–' : String(Math.round(v)).replace('-', '−'));
const VERSION = '2.1.0';
const REFRESH_MS = 15 * 60000;

// ---------- Úložiště (místo chrome.storage) ----------
const load = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let settings = load('settings', { region: 'CR' });
let cache = load('cache', null);
let view = settings.station ? 'main' : 'settings';

// Hlášky jsou přibalené v aplikaci (www/hlasky.json, vzniká z tabulky hlasky/hlasky.xlsx)
let HLASKY = [];
const hlStore = { get: () => load('hlaska', null), set: (v) => save('hlaska', v) };
fetch('hlasky.json').then((r) => r.json()).then((d) => { HLASKY = d; if (view === 'main') render(); }).catch(() => {});

// Kraj pro předpověď: odhad podle polohy stanice (střed Prahy, jinak nejbližší těžiště kraje)
const REGION_CENTERS = {
  RPSC: [49.95, 14.55], RPCB: [49.05, 14.45], RPPL: [49.55, 13.25], RPKV: [50.2, 12.75], RPUL: [50.5, 13.9],
  RPLB: [50.75, 15.0], RPHK: [50.35, 15.9], RPPU: [49.9, 16.1], RPVY: [49.4, 15.6], RPJM: [49.0, 16.6],
  RPOL: [49.75, 17.15], RPZL: [49.15, 17.75], RPMS: [49.8, 18.2]
};
function regionFor(st) {
  if (distanceKm(st, { lat: 50.08, lon: 14.44 }) < 14) return 'RPPH';
  return Object.entries(REGION_CENTERS)
    .map(([c, [lat, lon]]) => [c, distanceKm(st, { lat, lon })]).sort((a, b) => a[1] - b[1])[0][0];
}
let busy = false;

// ---------- Načtení dat ----------
// Měření z vybrané stanice; když déle nehlásí, vezme nejbližší stanici s čerstvými daty (do 40 km)
const FRESH_MS = 2 * 3600 * 1000;
async function observe(st) {
  let stale = null, err = null;
  try {
    const o = await getObservation(st.wsi);
    if (Date.now() - o.time < FRESH_MS) return { o, st };
    stale = { o, st };
  } catch (e) { err = e; }
  try {
    if (Number.isFinite(st.lat)) {
      const near = (await getStations())
        .filter((s) => s.wsi !== st.wsi)
        .map((s) => ({ ...s, d: distanceKm(st, s) }))
        .filter((s) => s.d <= 40)
        .sort((a, b) => a.d - b.d)
        .slice(0, 12);
      for (let i = 0; i < near.length; i += 4) {
        const batch = near.slice(i, i + 4);
        const res = await Promise.allSettled(batch.map((s) => getObservation(s.wsi)));
        for (let k = 0; k < batch.length; k++) {
          const r = res[k];
          if (r.status === 'fulfilled' && Date.now() - r.value.time < FRESH_MS) {
            const b = batch[k];
            return { o: r.value, st: { wsi: b.wsi, name: b.name, lat: b.lat, lon: b.lon, elev: b.elev }, substitute: Math.round(b.d) };
          }
        }
      }
    }
  } catch (e) { /* bez náhrady */ }
  if (stale) return stale;
  throw err || new Error('Stanice nemá dostupná data');
}

async function refresh() {
  if (!settings.station || busy) return;
  busy = true; if (view === 'main') render();
  const old = cache && cache.station?.wsi === settings.station.wsi ? cache : {};
  const [obs, fc] = await Promise.allSettled([
    observe(settings.station),
    getForecast(settings.region || 'CR')
  ]);
  const ok = obs.status === 'fulfilled';
  cache = {
    updated: Date.now(),
    station: settings.station,
    obs: ok ? obs.value.o : old.obs ?? null,
    obsStation: ok ? obs.value.st : old.obsStation ?? settings.station,
    substitute: ok ? obs.value.substitute ?? null : old.substitute ?? null,
    obsError: ok ? null : String(obs.reason?.message || obs.reason),
    forecast: fc.status === 'fulfilled' ? fc.value : (old.forecast?.region === (settings.region || 'CR') || old.forecast?.fallback ? old.forecast : null),
    forecastError: fc.status === 'rejected' ? String(fc.reason?.message || fc.reason) : null
  };
  save('cache', cache);
  busy = false; if (view === 'main') render();
}

function maybeRefresh() {
  if (settings.station && (!cache?.updated || Date.now() - cache.updated > 10 * 60000 || cache.station?.wsi !== settings.station.wsi)) refresh();
}

// ---------- Hlavní obrazovka ----------
const WIND_WORDS = { klid: ['Skoro nefouká', '🍃'], 'mírný': ['Mírný vítr', '🍃'], 'silný': ['Silný vítr', '💨'], 'vichřice': ['Vichřice!', '💨'] };
const RAIN_WORDS = { 'žádné': ['Neprší', '🌂'], 'déšť': ['Prší', '☔'], 'sníh': ['Sněží', '❄️'] };

function tile(k, main, sub = '', big = false) {
  return `<div class="tile"><div class="k">${k}</div><div class="${big ? 'big' : 'v'}">${main}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>`;
}

// Jedna krátká věta o zítřku ze slovní předpovědi ČHMÚ
function firstSentence(t) {
  const m = String(t || '').trim().match(/^.*?[.!?](?=\s|$)/);
  return (m ? m[0] : String(t || '').trim());
}
function tomorrowSentence(f) {
  if (!f) return '';
  const by = (n) => f.blocks.find((b) => b.name === n)?.text;
  let s = firstSentence(by('textWeather') || by('textIntro') || f.headline);
  const max = firstSentence(by('textMaximumTemperature')).replace(/\.$/, '');
  if (max) s += ` Odpoledne ${max.replace(/^(nejvyšší )?(denní )?teploty?\s*/i, '')}.`;
  return s.replace(/\s+/g, ' ').trim();
}

function quoteFor(o, force) {
  return HLASKY.length ? chooseQuote(HLASKY, o, hlStore, { force }) : '';
}

function renderMain() {
  const ok = cache && cache.station?.wsi === settings.station.wsi;
  const o = ok ? cache.obs : null;
  const fc = ok ? cache.forecast : null;
  const stale = o && Date.now() - o.time > 3 * 3600000;
  const regionName = fc ? (fc.fallback ? 'Česká republika' : REGIONS[fc.region]) : '';

  let body;
  if (o) {
    const wl = windLevel(o.F, o.Fmax), pk = precipKind(o);
    const [ww, wi] = WIND_WORDS[wl] || ['–', '🍃'];
    const [rw, ri] = RAIN_WORDS[pk] || ['–', '🌂'];
    const windSub = o.F != null ? `${num(o.F)} m/s${o.Fmax != null ? ` · nárazy ${num(o.Fmax)}` : ''}` : '';
    const rainSub = o.rainToday != null ? (o.rainToday > 0 ? `dnes ${num(o.rainToday)} mm` : 'dnes zatím sucho') : '';
    const tmr = fc ? tomorrowSentence(fc.tomorrow) : '';
    const sky = skyState(o, cache.obsStation || settings.station);
    const sub = cache.substitute != null && cache.obsStation
      ? `<p class="subst">${esc(settings.station.name)} teď nehlásí, ukazuji nejbližší stanici ${esc(cache.obsStation.name)} (${cache.substitute} km).</p>` : '';
    body = `${sub}
      <div class="hero sky-${sky.key} ${isDarkSky(sky.key) ? 'dark-sky' : 'light-sky'}">${skySVG(sky)}
        <div class="bubble" id="bubble">${esc(quoteFor(o)) || '…'}</div>
        <div class="figure" id="fig" role="button" aria-label="Pan Barometr – klepni pro další hlášku">${figureSVG(figureState(o))}</div>
      </div>
      <div class="tiles">
        ${tile('🌡️ Teď', `${deg(o.T)}&thinsp;°C`, '', true)}
        ${tile('↕️ Dnes', `${deg(o.Tmin)}° až ${deg(o.Tmax)}°`, 'nejméně a nejvíc')}
        ${tile(`${wi} Vítr`, ww, windSub)}
        ${tile(`${ri} Srážky`, rw, rainSub)}
      </div>
      <div class="tomorrow"><div class="k"><span>🗓️ Zítra</span><span>${esc(regionName)}</span></div>
        <p>${tmr ? esc(tmr) : `<span class="${busy ? 'muted' : 'warn'}">${busy ? 'Načítám…' : esc(cache?.forecastError || 'Předpověď zatím není k dispozici.')}</span>`}</p></div>`;
  } else {
    body = `<p class="empty ${busy ? 'muted' : 'warn'}">${busy ? 'Načítám…' : esc(cache?.obsError || 'Načítám…')}</p>`;
  }

  app.innerHTML = `
    <header><h1>${esc(settings.station.name)}</h1>
      <span class="muted ${stale ? 'warn' : ''}">${o ? 'měřeno ' + hm(o.time) : ''}</span></header>
    ${body}
    ${stale ? '<p class="warn" style="padding:0 16px">Poslední měření je starší než 3 hodiny.</p>' : ''}
    <footer>
      <span class="muted">Zdroj: ČHMÚ${cache?.updated ? ' · aktualizováno ' + hm(cache.updated) : ''}</span>
      <span class="actions"><button class="btn" id="ref" title="Obnovit" ${busy ? 'disabled' : ''}>${busy ? '…' : '↻'}</button><button class="btn" id="opt" title="Nastavení">⚙</button></span>
    </footer>`;

  const fig = document.getElementById('fig');
  if (fig) fig.onclick = () => {
    const bub = document.getElementById('bubble');
    bub.textContent = quoteFor(o, true) || bub.textContent;
    for (const el of [fig, bub]) { el.classList.remove('jump', 'pop'); void el.offsetWidth; }
    fig.classList.add('jump'); bub.classList.add('pop');
  };
  document.getElementById('opt').onclick = () => { history.pushState({ v: 'settings' }, ''); view = 'settings'; render(); };
  document.getElementById('ref').onclick = refresh;
}

// ---------- Nastavení ----------
let stations = [];

function renderSettings() {
  const s = settings;
  app.innerHTML = `<div class="settings">
    <div class="top">${s.station ? '<button class="btn" id="back">←</button>' : ''}<h1>Nastavení</h1></div>
    <h2>Meteostanice</h2>
    <div class="current">${s.station ? `<b>${esc(s.station.name)}</b> <span class="muted">· ${Math.round(s.station.elev)} m n. m.</span>` : 'Žádná stanice není vybraná.'}</div>
    <div class="row" style="margin-top:10px"><button class="btn primary wide" id="locate">Najít nejbližší stanici podle přibližné polohy</button></div>
    <div class="row" style="margin-top:10px"><input type="search" id="q" placeholder="…nebo hledejte podle názvu"></div>
    <div id="list"></div>
    <div id="status" class="muted"></div>
    <h2>Předpověď na zítřek pro kraj</h2>
    <select id="region">${Object.entries(REGIONS).map(([c, n]) => `<option value="${c}" ${c === (s.region || 'CR') ? 'selected' : ''}>${n}</option>`).join('')}</select>
    <h2>O aplikaci</h2>
    <p class="muted">Pan Barometr ${VERSION} · Jan Kubita<br>
      Aplikace nesbírá žádné údaje. Přibližnou polohu použije jen jednou k nalezení nejbližší stanice a nikam ji neposílá.<br>
      Zobrazuje otevřená data Českého hydrometeorologického ústavu (opendata.chmi.cz).
      Jde o neoficiální aplikaci, kterou ČHMÚ nevydává ani nepodporuje. Data jsou poskytována bez záruky
      podle <a href="https://www.chmi.cz/files/portal/docs/hydro/denni_data/Podminky_uziti.pdf">podmínek použití ČHMÚ</a>.<br>
      <a href="https://jkubita.github.io/pan-barometr/">Zásady ochrany soukromí</a></p>
  </div>`;

  const $ = (id) => document.getElementById(id);
  const status = (t, warn) => { $('status').textContent = t; $('status').className = warn ? 'warn' : 'muted'; };
  const back = $('back'); if (back) back.onclick = () => history.back();

  const set = (patch) => { settings = { ...settings, ...patch }; save('settings', settings); };
  $('region').onchange = () => { set({ region: $('region').value }); if (cache) cache.updated = 0; };

  async function ensureStations() {
    if (stations.length) return stations;
    status('Načítám seznam stanic ČHMÚ…');
    stations = (await getStations()).sort((a, b) => a.name.localeCompare(b.name, 'cs'));
    status(`Načteno ${stations.length} stanic.`);
    return stations;
  }

  function renderList(items, withDist) {
    $('list').innerHTML = '';
    for (const st of items.slice(0, 60)) {
      const b = document.createElement('button');
      b.innerHTML = `<span>${esc(st.name)}</span><span class="muted">${withDist ? st.dist.toFixed(1).replace('.', ',') + ' km' : Math.round(st.elev) + ' m'}</span>`;
      b.onclick = () => choose([st]);
      $('list').append(b);
    }
  }

  // Vybere první stanici ze seznamu, která skutečně měří teplotu
  async function choose(candidates) {
    for (const st of candidates) {
      status(`Ověřuji stanici ${st.name}…`);
      try {
        await getObservation(st.wsi);
        set({ station: { wsi: st.wsi, name: st.name, lat: st.lat, lon: st.lon, elev: st.elev }, region: regionFor(st) });
        if (history.state?.v === 'settings') history.back(); else { view = 'main'; render(); }
        refresh();
        return;
      } catch (e) {
        if (candidates.length === 1) return status(`${st.name}: ${e.message}. Zkuste jinou stanici.`, true);
      }
    }
    status('V okolí se nepodařilo najít stanici s měřením teploty.', true);
  }

  $('locate').onclick = async () => {
    try {
      await ensureStations();
      status('Zjišťuji polohu…');
      const pos = await new Promise((res, rej) =>
        navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy: false, timeout: 20000, maximumAge: 600000 }));
      const me = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      const near = stations.map((st) => ({ ...st, dist: distanceKm(me, st) })).sort((a, b) => a.dist - b.dist);
      renderList(near.slice(0, 15), true);
      await choose(near.slice(0, 10));
    } catch (e) {
      status(e.code ? 'Polohu se nepodařilo zjistit – povolte přístup k poloze, nebo hledejte stanici podle názvu.' : e.message, true);
    }
  };

  const norm = (x) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  $('q').oninput = async () => {
    const q = norm($('q').value.trim());
    if (q.length < 2) { $('list').innerHTML = ''; return; }
    try { await ensureStations(); } catch (e) { return status(e.message, true); }
    renderList(stations.filter((st) => norm(st.name).includes(q)), false);
  };
}

let lastView = null;
function render() {
  const v = view === 'settings' || !settings.station ? 'settings' : 'main';
  if (v === 'settings') renderSettings(); else renderMain();
  if (v !== lastView) { window.scrollTo(0, 0); lastView = v; }
}

// Systémové tlačítko Zpět v Androidu vrací z nastavení na hlavní obrazovku
window.addEventListener('popstate', () => { if (settings.station) { view = 'main'; render(); maybeRefresh(); } });

// ---------- Start ----------
render();
maybeRefresh();
setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, REFRESH_MS);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && view === 'main') maybeRefresh(); });

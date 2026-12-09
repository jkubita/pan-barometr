// Přístup k otevřeným datům ČHMÚ (opendata.chmi.cz)
const BASE = 'https://opendata.chmi.cz/meteorology/';
const OBS_META = BASE + 'climate/now/metadata/';
const OBS_DATA = BASE + 'climate/now/data/';
const FC_DIR = BASE + 'weather/forecast/now/';

export const REGIONS = {
  CR: 'Celá Česká republika',
  RPPH: 'Praha',
  RPSC: 'Středočeský kraj',
  RPCB: 'Jihočeský kraj',
  RPPL: 'Plzeňský kraj',
  RPKV: 'Karlovarský kraj',
  RPUL: 'Ústecký kraj',
  RPLB: 'Liberecký kraj',
  RPHK: 'Královéhradecký kraj',
  RPPU: 'Pardubický kraj',
  RPVY: 'Kraj Vysočina',
  RPJM: 'Jihomoravský kraj',
  RPOL: 'Olomoucký kraj',
  RPZL: 'Zlínský kraj',
  RPMS: 'Moravskoslezský kraj'
};

const DAY = 86400000;
const ymd = (d) => d.toISOString().slice(0, 10).replace(/-/g, '');

async function getJSON(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${url}`);
  return r.json();
}

// Datové soubory ČHMÚ mají tvar {data: {data: {header: "A,B,C", values: [[...], ...]}}}
function table(json) {
  const t = json?.data?.data ?? json?.data;
  if (!t?.header || !Array.isArray(t.values)) throw new Error('Neočekávaný formát dat ČHMÚ');
  return { cols: t.header.split(','), rows: t.values };
}

// ---------- Stanice ----------
// Seznam stanic (meta1): nejdřív aktuální složka, pak archiv „recent“, nakonec kopie přibalená v aplikaci.
const OBS_META_RECENT = BASE + 'climate/recent/metadata/';

function parseStations(json) {
  const { cols, rows } = table(json);
  const ix = (n) => cols.indexOf(n);
  return rows.map((r) => ({
    wsi: r[ix('WSI')],
    name: r[ix('FULL_NAME')],
    lon: Number(r[ix('GEOGR1')]),
    lat: Number(r[ix('GEOGR2')]),
    elev: Number(r[ix('ELEVATION')])
  })).filter((s) => s.wsi && Number.isFinite(s.lat) && Number.isFinite(s.lon));
}

async function bundledStations() {
  const r = await fetch('stanice.json');
  if (!r.ok) throw new Error('Seznam stanic není k dispozici');
  const j = await r.json();
  return j.stanice.map(([wsi, name, lat, lon, elev]) => ({ wsi, name, lat, lon, elev }));
}

let stationsMemo = null;
export async function getStations() {
  if (stationsMemo) return stationsMemo;
  const now = Date.now();
  const tries = [];
  for (let i = 0; i < 3; i++) tries.push(`${OBS_META}meta1-${ymd(new Date(now - i * DAY))}.json`);
  for (let i = 1; i < 10; i++) tries.push(`${OBS_META_RECENT}meta1-${ymd(new Date(now - i * DAY))}.json`);
  for (const url of tries) {
    try {
      const list = parseStations(await getJSON(url));
      if (list.length) return (stationsMemo = list);
    } catch (e) { /* zkus další */ }
  }
  return (stationsMemo = await bundledStations());
}

export function distanceKm(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// ---------- Aktuální měření ----------
// Stáhne denní soubory (dnes + včera, UTC) a vrátí poslední hodnoty prvků.
export async function getObservation(wsi) {
  const now = Date.now();
  const files = await Promise.allSettled(
    [0, 1].map((i) => getJSON(`${OBS_DATA}10m-${wsi}-${ymd(new Date(now - i * DAY))}.json`))
  );
  const rows = [];
  for (const f of files) {
    if (f.status !== 'fulfilled') continue;
    const { cols, rows: rs } = table(f.value);
    const iE = cols.indexOf('ELEMENT'), iT = cols.indexOf('DT'), iV = cols.indexOf('VAL'), iQ = cols.indexOf('QUALITY');
    for (const r of rs) {
      const val = r[iV];
      if (val === null || val === '' || Number(r[iQ]) === 4) continue;
      rows.push({ el: r[iE], t: Date.parse(r[iT]), v: Number(val) });
    }
  }
  if (!rows.length) throw new Error('Stanice nemá dostupná data');

  const latest = {};
  for (const r of rows) if (!latest[r.el] || r.t > latest[r.el].t) latest[r.el] = r;
  if (!latest.T) throw new Error('Stanice neměří teplotu vzduchu');

  const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
  const tToday = rows.filter((r) => r.el === 'T' && r.t >= midnight.getTime()).map((r) => r.v);
  const lastT = latest.T.t;
  const rain1h = rows.filter((r) => r.el === 'SRA10M' && r.t > lastT - 3600000 && r.t <= lastT)
    .reduce((s, r) => s + r.v, 0);
  const rainToday = rows.filter((r) => r.el === 'SRA10M' && r.t >= midnight.getTime())
    .reduce((s, r) => s + r.v, 0);
  const v = (el) => latest[el]?.v ?? null;
  // Sluneční svit za poslední hodinu v sekundách (0–3600); jen stanice, které ho měří
  const sunRows = rows.filter((r) => r.el === 'SSV10M' && r.t > lastT - 3600000 && r.t <= lastT);

  return {
    time: lastT,
    T: v('T'),
    H: v('H'),
    F: v('F'),
    Fmax: v('Fmax'),
    D: v('D'),
    P: v('P'),
    rain1h: latest.SRA10M ? rain1h : null,
    rainToday: latest.SRA10M ? rainToday : null,
    sun1h: sunRows.length >= 3 ? sunRows.reduce((a, r) => a + r.v, 0) * 6 / sunRows.length : null,
    Tmin: tToday.length ? Math.min(...tToday) : null,
    Tmax: tToday.length ? Math.max(...tToday) : null
  };
}

// ---------- Slovní předpověď ----------
// Název souboru: web_pCR<n>tx_DDHHMM.json / web_pCK<n>tx_RPxx_DDHHMM.json
function fileTime(ddhhmm) {
  const now = new Date();
  const dd = +ddhhmm.slice(0, 2), hh = +ddhhmm.slice(2, 4), mm = +ddhhmm.slice(4, 6);
  let d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), dd, hh, mm));
  if (d.getTime() > now.getTime() + 2 * DAY) d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, dd, hh, mm));
  return d.getTime();
}

function parseForecast(json) {
  if (!String(json?.datovyTokID || '').includes('.text.')) return null;
  const feats = json?.data?.features || [];
  const p = feats.map((f) => f.properties).find((pr) => pr && Array.isArray(pr.data));
  if (!p) return null;
  const head = p['headline-main'] || {};
  return {
    headline: head.headline || '',
    start: Date.parse(head.startTime),
    end: Date.parse(head.endTime),
    sent: Date.parse(p.sent) || 0,
    place: p.place?.name || '',
    blocks: p.data
      .filter((b) => b.displayText)
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
      .map((b) => ({ name: b.name, headline: b.headline || '', text: b.displayText }))
  };
}

const localDate = (t) => new Date(t).toDateString();

async function forecastFor(region, listing) {
  const re = /web_p(CR|CK)(\d+)tx(?:_(RP[A-Z]{2}))?_(\d{6})\.json/g;
  const newest = {}; // nejnovější soubor pro každou variantu <n>
  for (const m of listing.matchAll(re)) {
    const [file, kind, n, reg, stamp] = m;
    if (region === 'CR' ? kind !== 'CR' : kind !== 'CK' || reg !== region) continue;
    const t = fileTime(stamp);
    if (!newest[n] || t > newest[n].t) newest[n] = { file, t };
  }
  const picks = Object.values(newest).sort((a, b) => b.t - a.t).slice(0, 8);
  const parsed = (await Promise.allSettled(picks.map((p) => getJSON(FC_DIR + p.file))))
    .filter((r) => r.status === 'fulfilled').map((r) => parseForecast(r.value)).filter(Boolean);
  if (!parsed.length) return null;

  const now = Date.now();
  const best = (pred) => parsed.filter(pred).sort((a, b) => b.sent - a.sent)[0] || null;
  const today = best((f) => f.start <= now && f.end >= now) ||
                best((f) => localDate(f.start) === localDate(now) && f.end >= now);
  const tomorrow = best((f) => localDate(f.start) === localDate(now + DAY) && f !== today);
  if (!today && !tomorrow) return null;
  return { region, today, tomorrow };
}

export async function getForecast(region = 'CR') {
  const r = await fetch(FC_DIR, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${FC_DIR}`);
  const listing = await r.text();
  let fc = region !== 'CR' ? await forecastFor(region, listing) : null;
  if (!fc) {
    fc = await forecastFor('CR', listing);
    if (fc && region !== 'CR') fc.fallback = true;
  }
  if (!fc) throw new Error('Předpověď se nepodařilo načíst');
  return fc;
}

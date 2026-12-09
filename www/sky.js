// Obloha za Panem Barometrem: podle srážek, slunečního svitu a výšky slunce nad obzorem.
// Výška slunce se počítá jen v telefonu ze souřadnic stanice a času.

const rad = Math.PI / 180;

// Výška slunce nad obzorem ve stupních (zjednodušený výpočet NOAA, přesnost ~1°)
export function sunAltitude(lat, lon, date = new Date()) {
  const d = date.getTime() / 86400000 - 10957.5; // dny od J2000.0
  const g = (357.529 + 0.98560028 * d) * rad;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const e = (23.439 - 0.00000036 * d) * rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
  const ha = ((gmst * 15 + lon) * rad) - ra;
  const alt = Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(ha));
  return alt / rad;
}

// Stav oblohy: noc | soumrak | jasno | polojasno | zatazeno | dest | snih (+ příznak noci a srážek)
export function skyState(o, station, now = new Date()) {
  const alt = station && Number.isFinite(station.lat) ? sunAltitude(station.lat, station.lon, now) : 30;
  const wet = o.rain1h > 0;
  const precip = wet ? (o.T <= 1 ? 'snih' : 'dest') : null;
  const night = alt < -4;
  if (night) return { key: precip ? `noc-${precip}` : 'noc', night: true, precip };
  if (precip) return { key: precip, night: false, precip };
  if (alt < 4) return { key: 'soumrak', night: false, precip: null };
  if (o.sun1h == null || alt < 10) return { key: o.sun1h == null ? 'polojasno' : (o.sun1h > 600 ? 'jasno' : 'zatazeno'), night: false, precip: null };
  if (o.sun1h >= 2400) return { key: 'jasno', night: false, precip: null };
  if (o.sun1h >= 600) return { key: 'polojasno', night: false, precip: null };
  return { key: 'zatazeno', night: false, precip: null };
}

export const SKY_LABEL = {
  jasno: 'Jasno', polojasno: 'Polojasno', zatazeno: 'Zataženo', dest: 'Prší', snih: 'Sněží',
  soumrak: 'Soumrak', noc: 'Noc', 'noc-dest': 'V noci prší', 'noc-snih': 'V noci sněží'
};

// Tmavá obloha → světlé obrysy postavičky
export const isDarkSky = (key) => key.startsWith('noc') || key === 'dest';

// Deterministická „náhoda“, aby se hvězdy a vločky při každém překreslení nepřeskupovaly
function rnd(seed) { let x = seed; return () => ((x = (x * 9301 + 49297) % 233280) / 233280); }

const cloud = (x, y, s, cls, dur) =>
  `<g class="sk-cloud ${cls}" style="animation-duration:${dur}s"><g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="0" cy="0" rx="26" ry="13"/><ellipse cx="-16" cy="4" rx="16" ry="10"/><ellipse cx="18" cy="5" rx="18" ry="10"/><ellipse cx="4" cy="-9" rx="16" ry="12"/>
  </g></g>`;

function sun(x, y) {
  let rays = '';
  for (let i = 0; i < 12; i++) rays += `<rect x="-1.6" y="-31" width="3.2" height="9" rx="1.6" transform="rotate(${i * 30})"/>`;
  return `<g transform="translate(${x} ${y})"><circle r="34" class="sk-glow"/><g class="sk-rays">${rays}</g><circle r="17" class="sk-sun"/></g>`;
}

function stars(n, r) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = (r() * 300).toFixed(1), y = (95 + r() * 205).toFixed(1), sz = (0.6 + r() * 1.3).toFixed(2);
    s += `<circle cx="${x}" cy="${y}" r="${sz}" class="sk-star" style="animation-delay:${(r() * 4).toFixed(2)}s"/>`;
  }
  return s;
}

function moon(x, y) {
  return `<g transform="translate(${x} ${y})"><circle r="26" class="sk-moonglow"/><circle r="15" class="sk-moon"/><circle cx="7" cy="-5" r="13" class="sk-moonbite"/></g>`;
}

function fall(kind, n, r) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = (r() * 300).toFixed(1), d = (r() * 3).toFixed(2), dur = kind === 'snih' ? (5 + r() * 4).toFixed(2) : (0.7 + r() * 0.5).toFixed(2);
    s += kind === 'snih'
      ? `<circle cx="${x}" cy="-6" r="${(1.2 + r() * 1.6).toFixed(2)}" class="sk-flake" style="animation-delay:-${d}s;animation-duration:${dur}s"/>`
      : `<line x1="${x}" y1="-12" x2="${(+x - 3).toFixed(1)}" y2="0" class="sk-drop" style="animation-delay:-${d}s;animation-duration:${dur}s"/>`;
  }
  return s;
}

export function skySVG(st) {
  const r = rnd(7);
  let body = '';
  switch (st.key) {
    case 'jasno': body = sun(258, 140); break;
    case 'polojasno': body = sun(258, 135) + cloud(42, 150, 1, 'c1', 70) + cloud(250, 200, 0.85, 'c2', 90); break;
    case 'zatazeno': body = cloud(40, 140, 1.2, 'c1 gray', 80) + cloud(262, 128, 1.3, 'c2 gray', 100) + cloud(40, 235, 1, 'c3 gray', 120) + cloud(265, 250, 1.1, 'c1 gray', 110); break;
    case 'soumrak': body = `<circle cx="255" cy="300" r="60" class="sk-dusk"/>` + cloud(42, 145, 0.9, 'c1 dusk', 90) + cloud(262, 175, 0.8, 'c2 dusk', 110); break;
    case 'dest': body = cloud(40, 130, 1.3, 'c1 dark', 70) + cloud(262, 120, 1.4, 'c2 dark', 90) + fall('dest', 30, r); break;
    case 'snih': body = cloud(40, 130, 1.3, 'c1 gray', 90) + cloud(262, 120, 1.4, 'c2 gray', 110) + fall('snih', 34, r); break;
    case 'noc': body = stars(45, r) + moon(258, 138); break;
    case 'noc-dest': body = cloud(40, 130, 1.3, 'c1 night', 80) + cloud(262, 120, 1.4, 'c2 night', 100) + fall('dest', 28, r); break;
    case 'noc-snih': body = cloud(40, 130, 1.3, 'c1 night', 80) + cloud(262, 120, 1.4, 'c2 night', 100) + fall('snih', 30, r); break;
  }
  return `<svg class="sky sky-${st.key}" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
}

export const SKY_CSS = `
.hero{position:relative;transition:background .8s}
.hero>.bubble,.hero>.figure{position:relative;z-index:1}
.hero .sky{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}
.hero.sky-jasno{background:linear-gradient(180deg,#5fb2f2 0%,#bfe2ff 100%)}
.hero.sky-polojasno{background:linear-gradient(180deg,#7fb9e6 0%,#d4e9f8 100%)}
.hero.sky-zatazeno{background:linear-gradient(180deg,#9fadbc 0%,#d9e0e7 100%)}
.hero.sky-soumrak{background:linear-gradient(180deg,#4d6aa3 0%,#c98fa0 55%,#f6c08a 100%)}
.hero.sky-dest{background:linear-gradient(180deg,#5d6c7d 0%,#9aa7b5 100%)}
.hero.sky-snih{background:linear-gradient(180deg,#b4c0cd 0%,#eef2f6 100%)}
.hero.sky-noc{background:linear-gradient(180deg,#0c1631 0%,#24375f 100%)}
.hero.sky-noc-dest,.hero.sky-noc-snih{background:linear-gradient(180deg,#151c2a 0%,#323d50 100%)}
.sky .sk-sun{fill:#ffd54a}.sky .sk-rays{fill:#ffe17a;animation:sk-spin 40s linear infinite}
.sky .sk-glow{fill:#fff3b0;opacity:.45}
.sky .sk-dusk{fill:#ffb36b;opacity:.7}
.sky .sk-cloud{fill:#fff;opacity:.92;animation:sk-drift linear infinite alternate}
.sky .sk-cloud.gray{fill:#eef1f4;opacity:.85}.sky .sk-cloud.dark{fill:#7b8796;opacity:.9}
.sky .sk-cloud.dusk{fill:#ffe0d0;opacity:.7}.sky .sk-cloud.night{fill:#3b475c;opacity:.95}
.sky .sk-cloud.c2{animation-direction:alternate-reverse}
.sky .sk-star{fill:#fff;animation:sk-twinkle 3.2s ease-in-out infinite}
.sky .sk-moon{fill:#fdf3c4}.sky .sk-moonbite{fill:#14214a}.sky .sk-moonglow{fill:#fdf3c4;opacity:.12}
.sky .sk-drop{stroke:rgba(225,235,248,.55);stroke-width:1.2;stroke-linecap:round;animation:sk-rain linear infinite}
.sky .sk-flake{fill:rgba(255,255,255,.9);animation:sk-snow linear infinite}
.sky-noc-snih .sk-flake{fill:rgba(220,230,245,.75)}
@keyframes sk-spin{to{transform:rotate(360deg)}}
@keyframes sk-drift{from{transform:translateX(-18px)}to{transform:translateX(18px)}}
@keyframes sk-twinkle{0%,100%{opacity:.9}50%{opacity:.25}}
@keyframes sk-rain{from{transform:translateY(0)}to{transform:translateY(315px)}}
@keyframes sk-snow{0%{transform:translate(0,0)}50%{transform:translate(8px,155px)}100%{transform:translate(-4px,312px)}}
@media (prefers-reduced-motion: reduce){.sky *{animation:none!important}}
`;

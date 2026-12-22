// Animovaná postavička oblečená podle počasí (SVG + CSS animace, bez knihoven)

// Základní barvy; oblečení se střídá podle palety
const BASE = { skin: '#f6c63b', white: '#ffffff', eye: '#1b1b1b', boots: '#3a3a3a', zip: '#9aa3b2', scarfStripe: '#ffffff' };

// Barevné sady oblečení – mění se každé dvě hodiny, aby postavička nevypadala pořád stejně
const PALETTES = [
  { shirt: '#e2453c', pants: '#4caf50', cap: '#2f7fd6', jacket: '#3b4250', scarf: '#e2453c', coat: '#f3c614', coatDark: '#c99a00' },
  { shirt: '#2e8b57', pants: '#3d6fb6', cap: '#e67e22', jacket: '#7a2e3a', scarf: '#f1c40f', scarfStripe: '#2c3e50', coat: '#e74c3c', coatDark: '#a93226' },
  { shirt: '#16a085', pants: '#8d6e63', cap: '#c0392b', jacket: '#1e5f74', scarf: '#f39c12', coat: '#27ae60', coatDark: '#1e8449' },
  { shirt: '#ff7f50', pants: '#2e86c1', cap: '#27ae60', jacket: '#6d4c41', scarf: '#3498db', coat: '#e67e22', coatDark: '#b9661b' },
  { shirt: '#2e86de', pants: '#c9a26b', cap: '#e84393', jacket: '#2d6a4f', scarf: '#ff7675', coat: '#fd79a8', coatDark: '#c2185b' },
  { shirt: '#e84393', pants: '#2c5f8a', cap: '#00b894', jacket: '#8b1e3f', scarf: '#00cec9', coat: '#00b894', coatDark: '#00876c' }
];
const SWAP_MS = 2 * 3600 * 1000;
export const paletteIndex = (t = Date.now()) => Math.floor(t / SWAP_MS) % PALETTES.length;
let C = { ...BASE, ...PALETTES[0] };

// Vítr: od 6 m/s průměru nebo 10 m/s v nárazech
const WINDY_F = 6, WINDY_GUST = 10;

// Vybere stav postavičky podle měření
export function figureState(o) {
  if (!o || o.T === null || o.T === undefined) return null;
  const T = o.T;
  const wet = (o.rain1h ?? 0) > 0;
  const windy = (o.F ?? 0) >= WINDY_F || (o.Fmax ?? 0) >= WINDY_GUST;
  // Meteorologický směr = odkud fouká. Vítr od západu (180–360°) žene věci doprava.
  const dir = o.D === null || o.D === undefined ? 1 : (o.D > 180 && o.D <= 360 ? 1 : -1);
  let s;
  if (T <= -10) s = { key: 'ice', label: 'Tuhý mráz – zamrzl v kostce ledu', snowing: wet };
  else if (wet && T <= 1) s = { key: 'snow', label: 'Sněží – zimní bunda, kulich a šála' };
  else if (wet) s = { key: 'rain', label: 'Prší – pláštěnka' };
  else if (T < 0) s = { key: 'frost', label: 'Mrzne – brrr!' };
  else if (T < 10) s = { key: 'cold', label: 'Zima – bunda, kulich a šála' };
  else if (T < 20) s = { key: 'mild', label: 'Příjemně – dlouhý rukáv' };
  else if (T < 30) s = { key: 'warm', label: 'Teplo – tričko a kšiltovka' };
  else s = { key: 'hot', label: 'Vedro – uf!' };
  if (windy) s.label += ' (fouká)';
  return { ...s, windy, dir };
}

const r = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
// tvar s obrysem (aby se oblečení neztrácelo v pozadí)
const o = (x, y, w, h, fill) => r(x, y, w, h, fill, 'class="o"');

function face(open) {
  return `<g class="fg-eyes">${r(44, 31, 3, 4, C.eye)}${r(53, 31, 3, 4, C.eye)}</g>` +
    (open ? `<ellipse cx="50" cy="41" rx="2.6" ry="2.2" fill="${C.eye}"/>`
          : `<path d="M45 40 Q50 44 55 40" stroke="${C.eye}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
}

function cap() {
  return `<g class="fg-hat"><path class="o" d="M37 24 V19 Q37 13 50 13 Q63 13 63 19 V24 Z" fill="${C.cap}"/>` +
    r(58, 21, 15, 4, C.cap, 'rx="2" class="o"') + '</g>';
}

function beanie(snowy) {
  return `<g class="fg-hat"><path class="o" d="M37 25 V19 Q37 11 50 11 Q63 11 63 19 V25 Z" fill="${C.cap}"/>` +
    r(36, 22, 28, 5, C.white, 'rx="1.5" class="o"') +
    `<circle class="o" cx="50" cy="9" r="4.2" fill="${C.white}"/>` +
    (snowy ? `<path d="M39 17 Q44 12 50 13 Q57 12 61 17 Q56 15.5 50 16 Q44 15.5 39 17Z" fill="#fff"/>` : '') + '</g>';
}

// Šála: kolem krku a cíp, který při větru vlaje po větru
function scarf(windy, dir) {
  const neck = r(36, 44, 28, 6, C.scarf, 'rx="2" class="o"') +
    r(40, 44, 3, 6, C.scarfStripe) + r(48, 44, 3, 6, C.scarfStripe) + r(56, 44, 3, 6, C.scarfStripe);
  if (!windy) return neck + `<g>${r(54, 48, 7, 20, C.scarf, 'class="o"')}${r(54, 58, 7, 3, C.scarfStripe)}${r(54, 64, 7, 3, C.scarfStripe)}</g>`;
  const tail = `<g class="fg-scarf-tail"><path class="o" d="M60 45 C70 40 78 50 88 44 C93 41 97 45 101 42 L103 49 C98 52 94 48 89 51 C79 57 71 47 61 52 Z" fill="${C.scarf}"/>` +
    `<path d="M70 44.4 L71 50.6 M80 47.2 L81 53 M91 44 L92 50" stroke="${C.scarfStripe}" stroke-width="2.4"/>` +
    `<path d="M103 49 l3 1.5 M102.5 46 l3.5 .5 M101.6 43 l3 -1" stroke="${C.scarf}" stroke-width="1.2" stroke-linecap="round"/></g>`;
  return neck + (dir < 0 ? `<g transform="matrix(-1 0 0 1 100 0)">${tail}</g>` : tail);
}

// Tělo: sleeves 'long' | 'short'
function body({ torso, sleeves, sleeveColor, zip }) {
  const arm = (x) => sleeves === 'long'
    ? o(x, 48, 11, 32, sleeveColor)
    : o(x, 48, 11, 32, C.skin) + o(x, 48, 11, 11, sleeveColor);
  return `<g class="fg-legs">${o(34, 83, 15, 35, C.pants)}${o(51, 83, 15, 35, C.pants)}</g>` +
    `<g class="fg-arm-l">${arm(20)}</g><g class="fg-arm-r">${arm(69)}</g>` +
    o(32, 48, 36, 35, torso) +
    (zip ? `<line x1="50" y1="50" x2="50" y2="82" stroke="${C.zip}" stroke-width="1.4"/>` +
      r(36, 66, 8, 6, 'none', `stroke="${C.zip}" stroke-width=".9"`) + r(56, 66, 8, 6, 'none', `stroke="${C.zip}" stroke-width=".9"`) : '');
}

function head(open) { return o(38, 22, 24, 24, C.skin) + face(open); }

function bubble(text) {
  return `<g class="fg-bubble"><ellipse cx="96" cy="16" rx="22" ry="11" fill="${C.white}" stroke="#999" stroke-width="1"/>` +
    `<path d="M80 22 L70 30 L84 25 Z" fill="${C.white}" stroke="#999" stroke-width="1"/>` +
    `<text x="96" y="20" text-anchor="middle" font-size="11" font-weight="700" fill="#333" font-family="system-ui,sans-serif">${text}</text></g>`;
}

function drops(n, cls, draw) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = 2 + ((i * 41) % 116), delay = ((i * 0.29) % 1.3).toFixed(2), dur = (0.9 + (i % 4) * 0.18).toFixed(2);
    s += `<g class="${cls}" style="animation-delay:-${delay}s;animation-duration:${dur}s">${draw(x, i)}</g>`;
  }
  return s;
}

// Déšť: hustší kapky přes postavičku a cákance na zemi
function rain() {
  const d = drops(22, 'fg-drop', (x) => `<line x1="${x}" y1="0" x2="${x - 2}" y2="10" stroke="#3f86d6" stroke-width="1.8" stroke-linecap="round"/>`);
  let splash = '';
  [22, 42, 60, 78, 96].forEach((x, i) => {
    splash += `<g class="fg-splash" style="animation-delay:-${(i * 0.23).toFixed(2)}s"><path d="M${x - 5} 121 Q${x} 113 ${x + 5} 121" stroke="#3f86d6" stroke-width="1.3" fill="none" stroke-linecap="round"/></g>`;
  });
  const puddle = `<ellipse cx="50" cy="121" rx="30" ry="2.6" fill="#3f86d6" opacity=".35"/>`;
  return { back: puddle, front: `<g class="fg-weather">${d}</g>${splash}` };
}

// Sníh: víc vloček, sníh na čepici
function snow() {
  return `<g class="fg-weather">${drops(20, 'fg-flake', (x, i) => {
    const rr = 1.6 + (i % 3) * 0.6;
    return `<circle cx="${x}" cy="0" r="${rr}" fill="#ffffff" stroke="#6f93c4" stroke-width=".9"/>`;
  })}</g>`;
}

// Čáry větru letící přes obrázek
function windLines(dir) {
  const line = (y, len, delay) => `<g class="fg-gust" style="animation-delay:-${delay}s"><path d="M0 ${y} q${len / 3} -3 ${len / 1.5} 0 t${len / 1.5} 0" stroke="#7a95b8" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".8"/></g>`;
  const g = line(30, 24, 0) + line(62, 30, 0.5) + line(92, 22, 1.0);
  return dir < 0 ? `<g transform="matrix(-1 0 0 1 120 0)">${g}</g>` : g;
}

function shiverMarks() {
  const z = (x) => `<path d="M${x} 56 l3 3 l-3 3 l3 3" stroke="#6a8fbf" stroke-width="1.4" fill="none"/>`;
  return `<g class="fg-marks">${z(13)}${z(84)}</g>`;
}

function sweat() {
  return `<g class="fg-sweat"><path d="M35 26 q-2 4 0 6 q2 -2 0 -6z" fill="#7fc4ff"/></g>` +
    `<g class="fg-sweat fg-sweat2"><path d="M65 28 q-2 4 0 6 q2 -2 0 -6z" fill="#7fc4ff"/></g>`;
}

function sun() {
  let rays = '';
  for (let a = 0; a < 360; a += 45) rays += `<line x1="0" y1="-11" x2="0" y2="-15" stroke="#f5a623" stroke-width="2" stroke-linecap="round" transform="rotate(${a})"/>`;
  return `<g transform="translate(14 16)"><g class="fg-sun"><circle r="8" fill="#ffcc33"/>${rays}</g></g>`;
}

function raincoat() {
  // kapuce kolem hlavy, dlouhý kabát, gumáky
  return `<g class="fg-legs">${o(34, 83, 15, 35, C.pants)}${o(51, 83, 15, 35, C.pants)}${o(33, 108, 16, 11, C.boots)}${o(51, 108, 16, 11, C.boots)}</g>` +
    `<g class="fg-arm-l">${o(19, 48, 12, 32, C.coat)}</g><g class="fg-arm-r">${o(69, 48, 12, 32, C.coat)}</g>` +
    o(30, 47, 40, 52, C.coat) + `<line x1="50" y1="50" x2="50" y2="98" stroke="${C.coatDark}" stroke-width="1.2"/>` +
    `<circle cx="47" cy="60" r="1.3" fill="${C.coatDark}"/><circle cx="47" cy="72" r="1.3" fill="${C.coatDark}"/><circle cx="47" cy="84" r="1.3" fill="${C.coatDark}"/>` +
    `<path class="o" d="M34 48 V22 Q34 13 50 13 Q66 13 66 22 V48 Z" fill="${C.coat}"/>` +
    r(38, 22, 24, 24, C.skin) + face(false) +
    `<path d="M34 48 V22 Q34 13 50 13 Q66 13 66 22 V48" fill="none" stroke="${C.coatDark}" stroke-width="1"/>`;
}

function winter(st, snowy) {
  return body({ torso: C.jacket, sleeves: 'long', sleeveColor: C.jacket, zip: true }) +
    (snowy ? `<path d="M32 48 h9 v2.5 q-4.5 2 -9 0z M59 48 h9 v2.5 q-4.5 2 -9 0z" fill="#fff"/>` +
      `<path d="M20 48 h11 v2.5 q-5.5 2 -11 0z M69 48 h11 v2.5 q-5.5 2 -11 0z" fill="#fff"/>` : '') +
    head(false) + scarf(st.windy, st.dir) + beanie(snowy);
}

// Průhledná kostka ledu kolem postavičky
function iceCube() {
  const back = `<g class="fg-ice-back"><polygon points="12,3 23,-5 98,-5 87,3" fill="#d9f1ff" fill-opacity=".55" class="ie" stroke-width="1.2"/>` +
    `<polygon points="87,3 98,-5 98,113 87,122" fill="#a9d8f5" fill-opacity=".45" class="ie" stroke-width="1.2"/></g>`;
  const sparkle = (x, y, d) => `<g class="fg-sparkle" style="animation-delay:-${d}s" transform="translate(${x} ${y})"><path d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1Z" fill="#fff"/></g>`;
  const front = `<g class="fg-ice"><rect x="12" y="3" width="75" height="119" rx="3" fill="#bfe6ff" fill-opacity=".38" class="ie" stroke-width="1.6"/>` +
    `<path d="M18 12 L18 52 M22 10 L22 30 M80 90 L80 114" stroke="#ffffff" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M30 22 l6 8 l-3 9 M66 70 l-5 7 l4 6 l-6 9" stroke="#ffffff" stroke-opacity=".55" stroke-width=".9" fill="none"/>` +
    `<path d="M24 122 l2 5 l2 -5 M44 122 l1.5 4 l1.5 -4 M70 122 l2 6 l2 -6" fill="#d9f1ff" stroke="#ffffff" stroke-opacity=".8" stroke-width=".8"/>` +
    sparkle(20, 8, 0) + sparkle(84, 44, 0.7) + sparkle(30, 100, 1.4) + '</g>';
  return { back, front };
}

const STYLE = `
.fg{overflow:visible}
.fg .o{stroke:rgba(20,30,48,.55);stroke-width:1.1;paint-order:stroke}
@media (prefers-color-scheme: dark){.fg .o{stroke:rgba(235,242,250,.7)}}
.fg-body{animation:fg-bob 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:bottom}
.fg-eyes{animation:fg-blink 4.2s infinite;transform-box:fill-box;transform-origin:center}
.fg-drop,.fg-flake{animation-name:fg-fall;animation-timing-function:linear;animation-iteration-count:infinite}
.fg-flake{animation-name:fg-snow;animation-duration:3s!important}
.fg-splash{animation:fg-splash .9s ease-out infinite;transform-box:fill-box;transform-origin:bottom center}
.frost .fg-body{animation:fg-shiver .18s linear infinite}
.frost .fg-marks{animation:fg-fade 1s ease-in-out infinite alternate}
.fg-bubble{animation:fg-pop 2.6s ease-in-out infinite;transform-box:fill-box;transform-origin:left bottom}
.fg-sweat{animation:fg-sweat 1.6s ease-in infinite}
.fg-sweat2{animation-delay:-.8s}
.fg-sun{animation:fg-spin 12s linear infinite}
.warm:not(.windy) .fg-arm-r{animation:fg-wave 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:top center}
.windy .fg-hat{transform-box:fill-box;transform-origin:bottom center;animation:fg-flutter-r .5s ease-in-out infinite alternate}
.windy.wl .fg-hat{animation-name:fg-flutter-l}
.fg-scarf-tail{transform-box:fill-box;transform-origin:left center;animation:fg-flap .35s ease-in-out infinite alternate}
.fg-gust{animation:fg-gust 1.6s linear infinite}
.windy.wr .fg-weather{transform:skewX(-18deg)}
.windy.wl .fg-weather{transform:skewX(18deg)}
.windy .fg-body{animation:fg-lean-r 1.8s ease-in-out infinite}
.windy.wl .fg-body{animation-name:fg-lean-l}
.windy.frost .fg-body{animation:fg-shiver .18s linear infinite}
.ice .fg-body,.ice .fg-hat,.ice .fg-scarf-tail{animation:none!important}
.ice .fg-body{filter:saturate(.75) brightness(1.05)}
.fg .ie{stroke:#6fa8d6}
@media (prefers-color-scheme: dark){.fg .ie{stroke:#ffffff}}
.fg-sparkle{animation:fg-twinkle 2.1s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes fg-twinkle{0%,100%{opacity:0;transform:scale(.3)}50%{opacity:1;transform:scale(1)}}
@keyframes fg-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.5px)}}
@keyframes fg-blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
@keyframes fg-fall{from{transform:translateY(-12px);opacity:0}8%{opacity:1}to{transform:translateY(128px);opacity:.7}}
@keyframes fg-snow{from{transform:translate(0,-10px)}25%{transform:translate(4px,25px)}50%{transform:translate(-3px,60px)}75%{transform:translate(3px,95px)}to{transform:translate(-2px,128px)}}
@keyframes fg-splash{0%{transform:scale(.2);opacity:0}30%{opacity:1}100%{transform:scale(1.1);opacity:0}}
@keyframes fg-shiver{0%,100%{transform:translateX(0)}25%{transform:translateX(-1px)}75%{transform:translateX(1px)}}
@keyframes fg-fade{from{opacity:.2}to{opacity:1}}
@keyframes fg-pop{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
@keyframes fg-sweat{0%{transform:translateY(0);opacity:0}20%{opacity:1}100%{transform:translateY(12px);opacity:0}}
@keyframes fg-spin{to{transform:rotate(360deg)}}
@keyframes fg-wave{0%,70%,100%{transform:rotate(0)}80%{transform:rotate(-150deg)}90%{transform:rotate(-120deg)}}
@keyframes fg-flutter-r{from{transform:rotate(1deg) translateX(0)}to{transform:rotate(7deg) translateX(1.5px)}}
@keyframes fg-flutter-l{from{transform:rotate(-1deg) translateX(0)}to{transform:rotate(-7deg) translateX(-1.5px)}}
@keyframes fg-flap{from{transform:skewY(-6deg) scaleX(.92)}to{transform:skewY(8deg) scaleX(1.05)}}
@keyframes fg-gust{from{transform:translateX(-40px);opacity:0}15%{opacity:.9}85%{opacity:.9}to{transform:translateX(130px);opacity:0}}
@keyframes fg-lean-r{0%,100%{transform:rotate(1deg)}50%{transform:rotate(2.5deg)}}
@keyframes fg-lean-l{0%,100%{transform:rotate(-1deg)}50%{transform:rotate(-2.5deg)}}
@media (prefers-reduced-motion: reduce){.fg *{animation:none!important}}
`;

export function figureSVG(state, palette = paletteIndex()) {
  if (!state) return '';
  C = { ...BASE, ...PALETTES[palette % PALETTES.length] };
  const k = state.key;
  let figure = '', back = '', front = '';
  switch (k) {
    case 'rain': { figure = raincoat(); const rn = rain(); back = rn.back; front = rn.front; break; }
    case 'snow': figure = winter(state, true); front = snow(); break;
    case 'ice': { figure = winter({ ...state, windy: false }, !!state.snowing); const ic = iceCube(); back = ic.back; front = ic.front + (state.snowing ? snow() : ''); break; }
    case 'frost': figure = winter(state, false); back = shiverMarks(); front = bubble('BRRR'); break;
    case 'cold': figure = winter(state, false); break;
    case 'mild': figure = body({ torso: C.shirt, sleeves: 'long', sleeveColor: C.shirt }) + head(false) + cap(); break;
    case 'warm': figure = body({ torso: C.shirt, sleeves: 'short', sleeveColor: C.shirt }) + head(false) + cap(); break;
    case 'hot': figure = body({ torso: C.shirt, sleeves: 'short', sleeveColor: C.shirt }) + head(true) + cap() + sweat();
      back = sun(); front = bubble('UF!'); break;
  }
  if (state.windy) front = windLines(state.dir) + front;
  const cls = `fg ${k}${state.windy ? ' windy ' + (state.dir < 0 ? 'wl' : 'wr') : ''}`;
  return `<svg class="${cls}" viewBox="0 0 120 124" width="108" height="112" role="img" aria-label="${state.label}">
<title>${state.label}</title><style>${STYLE}</style>${back}<g class="fg-body">${figure}</g>${front}</svg>`;
}

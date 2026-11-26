// Animovaná postavička oblečená podle počasí (SVG + CSS animace, bez knihoven)

const C = {
  skin: '#f6c63b', pants: '#4caf50', shirt: '#e2453c', cap: '#2f7fd6', jacket: '#24272c',
  coat: '#f3c614', coatDark: '#c99a00', white: '#ffffff', eye: '#1b1b1b', boots: '#3a3a3a'
};

// Vybere stav postavičky podle měření
export function figureState(o) {
  if (!o || o.T === null || o.T === undefined) return null;
  const T = o.T;
  const wet = (o.rain1h ?? 0) > 0;
  if (wet && T <= 1) return { key: 'snow', label: 'Sněží – zimní bunda a kulich' };
  if (wet) return { key: 'rain', label: 'Prší – pláštěnka' };
  if (T < 0) return { key: 'frost', label: 'Mrzne – brrr!' };
  if (T < 10) return { key: 'cold', label: 'Zima – bunda a kulich' };
  if (T < 20) return { key: 'mild', label: 'Příjemně – dlouhý rukáv' };
  if (T < 30) return { key: 'warm', label: 'Teplo – tričko a kšiltovka' };
  return { key: 'hot', label: 'Vedro – uf!' };
}

const r = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;

function face(open) {
  return `<g class="fg-eyes">${r(44, 31, 3, 4, C.eye)}${r(53, 31, 3, 4, C.eye)}</g>` +
    (open ? `<ellipse cx="50" cy="41" rx="2.6" ry="2.2" fill="${C.eye}"/>`
          : `<path d="M45 40 Q50 44 55 40" stroke="${C.eye}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
}

function cap() {
  return `<path d="M37 24 V19 Q37 13 50 13 Q63 13 63 19 V24 Z" fill="${C.cap}"/>` + r(58, 21, 15, 4, C.cap, 'rx="2"');
}

function beanie() {
  return `<path d="M37 25 V19 Q37 11 50 11 Q63 11 63 19 V25 Z" fill="${C.cap}"/>` +
    r(36, 22, 28, 5, C.white, 'rx="1.5" stroke="#9fb3c8" stroke-width=".8"') +
    `<circle cx="50" cy="9" r="4.2" fill="${C.white}" stroke="#9fb3c8" stroke-width=".8"/>`;
}

// Tělo: arms = barva rukávů ('long' | 'short'), torso = barva trupu
function body({ torso, sleeves, sleeveColor }) {
  const arm = (x) => sleeves === 'long'
    ? r(x, 48, 11, 32, sleeveColor)
    : r(x, 48, 11, 32, C.skin) + r(x, 48, 11, 11, sleeveColor);
  return `<g class="fg-legs">${r(34, 83, 15, 35, C.pants)}${r(51, 83, 15, 35, C.pants)}</g>` +
    `<g class="fg-arm-l">${arm(20)}</g><g class="fg-arm-r">${arm(69)}</g>` +
    r(32, 48, 36, 35, torso);
}

function head(open) { return r(38, 22, 24, 24, C.skin) + face(open); }

function bubble(text) {
  return `<g class="fg-bubble"><ellipse cx="96" cy="16" rx="22" ry="11" fill="${C.white}" stroke="#999" stroke-width="1"/>` +
    `<path d="M80 22 L70 30 L84 25 Z" fill="${C.white}" stroke="#999" stroke-width="1"/>` +
    `<text x="96" y="20" text-anchor="middle" font-size="11" font-weight="700" fill="#333" font-family="system-ui,sans-serif">${text}</text></g>`;
}

function drops(n, cls, draw) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = 6 + ((i * 37) % 108), delay = ((i * 0.37) % 1.4).toFixed(2), dur = (1.1 + (i % 3) * 0.25).toFixed(2);
    s += `<g class="${cls}" style="animation-delay:-${delay}s;animation-duration:${dur}s">${draw(x)}</g>`;
  }
  return `<g class="fg-weather">${s}</g>`;
}

const rain = () => drops(12, 'fg-drop', (x) => `<line x1="${x}" y1="0" x2="${x - 2}" y2="8" stroke="#4a90d9" stroke-width="1.6" stroke-linecap="round"/>`);
const snow = () => drops(12, 'fg-flake', (x) => `<circle cx="${x}" cy="0" r="2" fill="#cfe3ff" stroke="#8fb3e0" stroke-width=".6"/>`);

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
  return `<g class="fg-legs">${r(34, 83, 15, 35, C.pants)}${r(51, 83, 15, 35, C.pants)}${r(33, 108, 16, 11, C.boots)}${r(51, 108, 16, 11, C.boots)}</g>` +
    `<g class="fg-arm-l">${r(19, 48, 12, 32, C.coat)}</g><g class="fg-arm-r">${r(69, 48, 12, 32, C.coat)}</g>` +
    r(30, 47, 40, 52, C.coat) + `<line x1="50" y1="50" x2="50" y2="98" stroke="${C.coatDark}" stroke-width="1.2"/>` +
    `<circle cx="47" cy="60" r="1.3" fill="${C.coatDark}"/><circle cx="47" cy="72" r="1.3" fill="${C.coatDark}"/><circle cx="47" cy="84" r="1.3" fill="${C.coatDark}"/>` +
    `<path d="M34 48 V22 Q34 13 50 13 Q66 13 66 22 V48 Z" fill="${C.coat}"/>` +
    r(38, 22, 24, 24, C.skin) + face(false) +
    `<path d="M34 48 V22 Q34 13 50 13 Q66 13 66 22 V48" fill="none" stroke="${C.coatDark}" stroke-width="1"/>`;
}

function winter() {
  return body({ torso: C.jacket, sleeves: 'long', sleeveColor: C.jacket }) +
    `<line x1="50" y1="50" x2="50" y2="82" stroke="#5a5f66" stroke-width="1.2"/>` + head(false) + beanie();
}

const STYLE = `
.fg{overflow:visible}
.fg-body{animation:fg-bob 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:bottom}
.fg-eyes{animation:fg-blink 4.2s infinite;transform-box:fill-box;transform-origin:center}
.fg-drop,.fg-flake{animation-name:fg-fall;animation-timing-function:linear;animation-iteration-count:infinite}
.fg-flake{animation-name:fg-snow}
.frost .fg-body{animation:fg-shiver .18s linear infinite}
.frost .fg-marks{animation:fg-fade 1s ease-in-out infinite alternate}
.fg-bubble{animation:fg-pop 2.6s ease-in-out infinite;transform-box:fill-box;transform-origin:left bottom}
.fg-sweat{animation:fg-sweat 1.6s ease-in infinite}
.fg-sweat2{animation-delay:-.8s}
.fg-sun{animation:fg-spin 12s linear infinite}
.warm .fg-arm-r{animation:fg-wave 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:top center}
@keyframes fg-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.5px)}}
@keyframes fg-blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
@keyframes fg-fall{from{transform:translateY(-10px);opacity:0}10%{opacity:1}to{transform:translateY(135px);opacity:.6}}
@keyframes fg-snow{from{transform:translate(0,-10px)}50%{transform:translate(4px,60px)}to{transform:translate(-2px,135px)}}
@keyframes fg-shiver{0%,100%{transform:translateX(0)}25%{transform:translateX(-1px)}75%{transform:translateX(1px)}}
@keyframes fg-fade{from{opacity:.2}to{opacity:1}}
@keyframes fg-pop{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
@keyframes fg-sweat{0%{transform:translateY(0);opacity:0}20%{opacity:1}100%{transform:translateY(12px);opacity:0}}
@keyframes fg-spin{to{transform:rotate(360deg)}}
@keyframes fg-wave{0%,70%,100%{transform:rotate(0)}80%{transform:rotate(-150deg)}90%{transform:rotate(-120deg)}}
@media (prefers-reduced-motion: reduce){.fg *{animation:none!important}}
`;

export function figureSVG(state) {
  if (!state) return '';
  const k = state.key;
  let figure = '', back = '', front = '';
  switch (k) {
    case 'rain': figure = raincoat(); front = rain(); break;
    case 'snow': figure = winter(); front = snow(); break;
    case 'frost': figure = winter(); back = shiverMarks(); front = bubble('BRRR'); break;
    case 'cold': figure = winter(); break;
    case 'mild': figure = body({ torso: C.shirt, sleeves: 'long', sleeveColor: C.shirt }) + head(false) + cap(); break;
    case 'warm': figure = body({ torso: C.shirt, sleeves: 'short', sleeveColor: C.shirt }) + head(false) + cap(); break;
    case 'hot': figure = body({ torso: C.shirt, sleeves: 'short', sleeveColor: C.shirt }) + head(true) + cap() + sweat();
      back = sun(); front = bubble('UF!'); break;
  }
  return `<svg class="fg ${k}" viewBox="0 0 120 124" width="108" height="112" role="img" aria-label="${state.label}">
<title>${state.label}</title><style>${STYLE}</style>${back}<g class="fg-body">${figure}</g>${front}</svg>`;
}

// Hlášky Pana Barometra: z měření a kalendáře sestaví „situaci“ a vybere k ní hlášku.
// Vše běží jen v telefonu, nic se nikam neposílá.

const pad = (n) => String(n).padStart(2, '0');

// ---------- Kalendář ----------
function easterSunday(y) { // Meeus/Jones/Butcher
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}
const md = (d) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
const FIXED_HOLIDAYS = new Set(['01.01', '01.05', '08.05', '05.07', '06.07', '28.09', '28.10', '17.11', '24.12', '25.12', '26.12']);
function isHoliday(d) {
  if (FIXED_HOLIDAYS.has(md(d))) return true;
  const e = easterSunday(d.getFullYear());
  const fri = new Date(e); fri.setDate(e.getDate() - 2);
  const mon = new Date(e); mon.setDate(e.getDate() + 1);
  return md(d) === md(fri) || md(d) === md(mon);
}
const SPECIAL = {
  '05.12': ['mikuláš'], '21.12': ['slunovrat zimní'], '24.12': ['štědrý den', 'vánoce'], '25.12': ['vánoce'],
  '26.12': ['vánoce'], '31.12': ['silvestr'], '01.01': ['nový rok'], '20.03': ['rovnodennost jarní'],
  '22.04': ['den země'], '01.06': ['den dětí'], '21.06': ['slunovrat letní'], '01.07': ['začátek prázdnin'],
  '01.09': ['první září'], '31.10': ['halloween']
};
const SEASONS = ['zima', 'zima', 'jaro', 'jaro', 'jaro', 'léto', 'léto', 'léto', 'podzim', 'podzim', 'podzim', 'zima'];

// ---------- Situace ----------
export function windLevel(F, Fmax) {
  if (F == null && Fmax == null) return null;
  const f = F ?? 0, g = Fmax ?? 0;
  if (f >= 12 || g >= 20) return 'vichřice';
  if (f >= 6 || g >= 10) return 'silný';
  if (f >= 2) return 'mírný';
  return 'klid';
}

export function precipKind(o) {
  if (o.rain1h == null) return null;
  if (!(o.rain1h > 0)) return 'žádné';
  return o.T <= 1 ? 'sníh' : 'déšť';
}

export function situation(o, now = new Date()) {
  const h = now.getHours(), wd = now.getDay();
  return {
    t: Math.round(o.T),
    ob: SEASONS[now.getMonth()],
    sr: precipKind(o),
    vi: windLevel(o.F, o.Fmax),
    doba: h >= 5 && h < 9 ? 'ráno' : h >= 9 && h < 17 ? 'den' : h >= 17 && h < 22 ? 'večer' : 'noc',
    den: wd === 0 || wd === 6 || isHoliday(now) ? 'víkend' : 'všední',
    zv: SPECIAL[md(now)] || []
  };
}

// ---------- Výběr ----------
const LIST_KEYS = ['ob', 'sr', 'vi', 'doba', 'den'];

export function matches(h, s) {
  if (h.od != null && s.t < h.od) return false;
  if (h.do != null && s.t > h.do) return false;
  for (const k of LIST_KEYS) if (h[k] && !h[k].includes(s[k])) return false; // neznámá hodnota (null) nesplní podmínku
  if (h.zv && !h.zv.some((z) => s.zv.includes(z))) return false;
  return true;
}

// Konkrétnost: počet vyplněných podmínek, zvláštní den se počítá dvakrát
export function specificity(h) {
  let n = (h.od != null || h.do != null ? 1 : 0) + (h.zv ? 2 : 0);
  for (const k of LIST_KEYS) if (h[k]) n++;
  return n;
}

// Varování mají přednost; po klepnutí (warnFirst = false) přijdou na řadu i ostatní hlášky
export function candidates(all, s, warnFirst = true) {
  const ok = all.filter((h) => matches(h, s));
  const warn = ok.filter((h) => h.pr >= 3);
  return warnFirst && warn.length ? warn : ok;
}

// Vážený náhodný výběr: konkrétnější hlášky mají výrazně větší šanci, nedávno ukázané se vynechají
export function pick(all, s, { recent = [], exclude = null, rng = Math.random, warnFirst = true } = {}) {
  let pool = candidates(all, s, warnFirst).filter((h) => h.id !== exclude);
  if (!pool.length) pool = candidates(all, s, false).filter((h) => h.id !== exclude);
  if (!pool.length) pool = candidates(all, s, false);
  if (!pool.length) return null;
  const fresh = pool.filter((h) => !recent.includes(h.id));
  if (fresh.length) pool = fresh;
  else { // všechny nedávno – vezmi tu, která byla ukázaná nejdřív
    pool = [pool.reduce((a, b) => (recent.indexOf(a.id) >= recent.indexOf(b.id) ? a : b))];
  }
  const w = pool.map((h) => 3 ** specificity(h) * (h.pr === 2 ? 2 : 1));
  let r = rng() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) if ((r -= w[i]) < 0) return pool[i];
  return pool[pool.length - 1];
}

export function render(h, o) {
  return h.text.replace(/\{teplota\}/g, String(Math.round(o.T)).replace('-', '−'));
}

// ---------- Stav v telefonu (co se ukazuje a co už se ukázalo) ----------
const HOLD_MS = 2 * 3600 * 1000;
const RECENT_MAX = 40;

export function chooseQuote(all, o, store, { force = false, now = new Date(), rng } = {}) {
  const s = situation(o, now);
  const st = store.get() || { current: null, until: 0, recent: [] };
  const cur = st.current && all.find((h) => h.id === st.current);
  // Ponech současnou hlášku, dokud neuplynou 2 hodiny a dokud k počasí pořád sedí (varování vždy přebíjí)
  const warnings = candidates(all, s).some((h) => h.pr >= 3);
  if (!force && cur && now.getTime() < st.until && matches(cur, s) && (!warnings || cur.pr >= 3)) {
    return render(cur, o);
  }
  const h = pick(all, s, { recent: st.recent, exclude: force ? st.current : null, rng, warnFirst: !force });
  if (!h) return '';
  const recent = [h.id, ...st.recent.filter((id) => id !== h.id)].slice(0, RECENT_MAX);
  store.set({ current: h.id, until: now.getTime() + HOLD_MS, recent });
  return render(h, o);
}

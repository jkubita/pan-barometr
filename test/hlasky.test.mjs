// Spuštění: node --test test/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { situation, candidates, pick, chooseQuote, windLevel, precipKind } from '../www/hlasky.js';

const ALL = JSON.parse(fs.readFileSync(new URL('../www/hlasky.json', import.meta.url)));
const at = (s) => new Date(s);
const obs = (o) => ({ T: 5, F: 1, Fmax: 2, rain1h: 0, ...o });
const memStore = () => { let v = null; return { get: () => v, set: (x) => { v = x; } }; };
const texts = (s) => candidates(ALL, s).map((h) => h.text);

test('situace z měření a kalendáře', () => {
  const s = situation(obs({ T: -0.6, rain1h: 0.2 }), at('2026-12-24T07:30:00'));
  assert.equal(s.t, -1); assert.equal(s.ob, 'zima'); assert.equal(s.sr, 'sníh');
  assert.equal(s.doba, 'ráno'); assert.equal(s.den, 'víkend'); // Štědrý den je svátek
  assert.deepEqual(s.zv, ['štědrý den', 'vánoce']);
  assert.equal(situation(obs({}), at('2026-04-06T12:00:00')).den, 'víkend'); // Velikonoční pondělí 2026
  assert.equal(situation(obs({}), at('2026-12-08T12:00:00')).den, 'všední');
});

test('vítr a srážky', () => {
  assert.equal(windLevel(1, 3), 'klid'); assert.equal(windLevel(3, 5), 'mírný');
  assert.equal(windLevel(4, 11), 'silný'); assert.equal(windLevel(5, 21), 'vichřice');
  assert.equal(windLevel(null, null), null);
  assert.equal(precipKind({ T: 3, rain1h: 0.1 }), 'déšť');
  assert.equal(precipKind({ T: 1, rain1h: 0.1 }), 'sníh');
  assert.equal(precipKind({ T: 1, rain1h: null }), null);
});

test('podzim, vítr, všední den → drak po škole', () => {
  const s = situation(obs({ T: 10, F: 5, Fmax: 11 }), at('2026-10-14T14:00:00'));
  assert.ok(texts(s).some((t) => t.includes('pouštět draka')));
});

test('vichřice → jen varování', () => {
  const s = situation(obs({ T: 8, F: 14, Fmax: 25 }), at('2026-11-10T10:00:00'));
  const c = candidates(ALL, s);
  assert.ok(c.length >= 2 && c.every((h) => h.pr >= 3));
});

test('bez dat o srážkách a větru se ukáže jen hláška bez těchto podmínek', () => {
  const s = situation(obs({ T: 12, F: null, Fmax: null, rain1h: null }), at('2026-05-05T12:00:00'));
  assert.ok(candidates(ALL, s).every((h) => !h.sr && !h.vi));
});

test('každá kombinace má aspoň jednu hlášku', () => {
  for (let T = -25; T <= 40; T++) for (const rain1h of [0, 0.5, null]) for (const F of [0, 3, 7, 15]) for (const hour of [3, 7, 12, 19])
    for (const m of [1, 4, 7, 10]) {
      const s = situation(obs({ T, rain1h, F, Fmax: F }), new Date(2026, m - 1, 10, hour));
      assert.ok(pick(ALL, s), `nic pro ${JSON.stringify(s)}`);
    }
});

test('hláška drží 2 hodiny, klepnutí ukáže jinou, nové se neopakují', () => {
  const store = memStore(), o = obs({ T: 7 }), t0 = at('2026-11-11T12:00:00');
  const a = chooseQuote(ALL, o, store, { now: t0 });
  assert.equal(chooseQuote(ALL, o, store, { now: new Date(t0.getTime() + 3600e3) }), a);
  const b = chooseQuote(ALL, o, store, { now: t0, force: true });
  assert.notEqual(b, a);
  const seen = new Set();
  for (let i = 0; i < 8; i++) seen.add(chooseQuote(ALL, o, store, { now: t0, force: true }));
  assert.ok(seen.size >= 6, 'opakuje se příliš brzy');
});

test('varování přijde první, klepnutí ukáže i jiné hlášky', () => {
  const store = memStore(), o = obs({ T: -3, rain1h: 0.4 }), t0 = at('2026-12-12T10:00:00');
  const a = chooseQuote(ALL, o, store, { now: t0 });
  assert.equal(a, 'Sněží a mrzne. Chodníky kloužou, choď opatrně.');
  assert.notEqual(chooseQuote(ALL, o, store, { now: t0, force: true }), a);
});

test('{teplota} se nahradí', () => {
  const store = memStore();
  const h = ALL.find((x) => x.text.includes('{teplota}') && !x.od && !x.do);
  const only = [h];
  assert.equal(chooseQuote(only, obs({ T: -3.4 }), store), h.text.replace('{teplota}', '−3'));
});

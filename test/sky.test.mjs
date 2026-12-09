import test from 'node:test';
import assert from 'node:assert/strict';
import { sunAltitude, skyState, skySVG } from '../www/sky.js';

const PRAHA = { lat: 50.07, lon: 14.43 };
const o = (x) => ({ T: 10, rain1h: 0, sun1h: null, ...x });

test('výška slunce v Praze', () => {
  const summerNoon = sunAltitude(PRAHA.lat, PRAHA.lon, new Date('2026-06-21T11:05:00Z'));
  assert.ok(summerNoon > 61 && summerNoon < 65, String(summerNoon));
  const winterNoon = sunAltitude(PRAHA.lat, PRAHA.lon, new Date('2026-12-21T11:05:00Z'));
  assert.ok(winterNoon > 14 && winterNoon < 18, String(winterNoon));
  assert.ok(sunAltitude(PRAHA.lat, PRAHA.lon, new Date('2026-12-09T23:00:00Z')) < -30);
});

test('stavy oblohy', () => {
  const noon = new Date('2026-06-21T11:00:00Z'), night = new Date('2026-12-09T22:00:00Z');
  assert.equal(skyState(o({ sun1h: 3500 }), PRAHA, noon).key, 'jasno');
  assert.equal(skyState(o({ sun1h: 1200 }), PRAHA, noon).key, 'polojasno');
  assert.equal(skyState(o({ sun1h: 0 }), PRAHA, noon).key, 'zatazeno');
  assert.equal(skyState(o({ sun1h: null }), PRAHA, noon).key, 'polojasno');
  assert.equal(skyState(o({ rain1h: 0.4 }), PRAHA, noon).key, 'dest');
  assert.equal(skyState(o({ rain1h: 0.4, T: -1 }), PRAHA, noon).key, 'snih');
  assert.equal(skyState(o({}), PRAHA, night).key, 'noc');
  assert.equal(skyState(o({ rain1h: 0.2, T: 0 }), PRAHA, night).key, 'noc-snih');
  assert.equal(skyState(o({}), PRAHA, new Date('2026-12-09T15:05:00Z')).key, 'soumrak');
});

test('SVG se vykreslí pro každý stav', () => {
  for (const key of ['jasno', 'polojasno', 'zatazeno', 'soumrak', 'dest', 'snih', 'noc', 'noc-dest', 'noc-snih'])
    assert.match(skySVG({ key }), new RegExp(`sky-${key}`));
});

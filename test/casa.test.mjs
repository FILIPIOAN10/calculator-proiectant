import test from 'node:test';
import assert from 'node:assert/strict';
import Calc from '../calc.js';
import Catalog from '../catalog.js';

const INV = Catalog.INVERTOARE.filter(i => i.tip === 'rezidential')
  .map(i => ({ id: i.id, ...Catalog.invertorInputs(i) }));
const casa = (consumLuna, panou = 'trina-450neg9r28', oras = 'bucuresti', orientare = 'sud') => Calc.casa({
  consumLuna, kwhKwp: Catalog.loc(oras).kwhKwp, factor: Catalog.orientare(orientare).factor,
  panou: Catalog.panouInputs(Catalog.panou(panou)), invertoare: INV,
  tmin: Catalog.loc(oras).tmin, tmax: 70, pretMin: 3500, pretMax: 5000
});

test('300 kWh/lună în București, Trina 450 W: 7 panouri pe un string, invertor 5 kW', () => {
  const x = casa(300);
  // 3600 kWh ÷ 1298 kWh/kWp = 2,77 kWp → 2773 W ÷ 450 W = 6,2 → 7 panouri
  assert.ok(Math.abs(x.kwpNecesar - 3600 / 1298) < 1e-9);
  assert.equal(x.panouriNecesare, 7);
  assert.equal(x.alegere.inv.id, 'huawei-5ktl-m1');
  assert.deepEqual([x.alegere.s, x.alegere.n, x.alegere.total], [1, 7, 7]);
  assert.ok(Math.abs(x.pretMin - 3.15 * 3500) < 1e-6);   // 3,15 kWp × 3500 lei
  assert.ok(Math.abs(x.pretMax - 3.15 * 5000) < 1e-6);
  assert.ok(x.acoperire >= 1);
});

test('1200 kWh/lună: 25 panouri → 2 stringuri × 13 = 26, invertor 10 kW, DC/AC ≤ 1,3', () => {
  const x = casa(1200);
  assert.equal(x.panouriNecesare, 25);
  assert.equal(x.alegere.inv.pac, 10000);
  assert.deepEqual([x.alegere.s, x.alegere.n], [2, 13]);
  assert.ok(x.alegere.ratio <= Calc.DCAC_MAX);
  assert.ok(x.alegere.r.okImp);
});

test('consum mic: urcă la minimul de panouri pe string (4)', () => {
  const x = casa(100);
  assert.equal(x.alegere.n, x.alegere.r.nMin);
  assert.equal(x.alegere.total, 4);
});

test('consum foarte mare: invertoarele de casă nu ajung → marcat', () => {
  const x = casa(3000);
  assert.ok(x.alegere.mic || x.alegere.peste);
});

test('acoperiș spre est produce mai puțin → mai multe panouri', () => {
  assert.ok(casa(500, undefined, 'bucuresti', 'est').panouriNecesare > casa(500).panouriNecesare);
});

test('fiecare oraș și orientare au valori, iar prețul are sursă https', () => {
  for (const l of Catalog.LOCURI) assert.ok(l.kwhKwp > 1000 && l.kwhKwp < 1500 && l.tmin < 0, l.id);
  for (const o of Catalog.ORIENTARI) assert.ok(o.factor > 0.5 && o.factor <= 1, o.id);
  assert.match(Catalog.PRET.sursa, /https:\/\//);
  assert.ok(Catalog.PRET.min < Catalog.PRET.max);
});

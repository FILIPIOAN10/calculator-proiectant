import test from 'node:test';
import assert from 'node:assert/strict';
import Calc from '../calc.js';
import Catalog from '../catalog.js';

const near = (a, e, tol, msg) => assert.ok(Math.abs(a - e) <= tol, `${msg}: ${a} ≠ ${e} (±${tol})`);
const DEMO = { pv: 6.5, atr: 5, bessMw: 5, bessMwh: 10.032, pretAmiaza: 250, pretSeara: 700, zile: 150 };

test('exemplul: 6,5 MW PV, ATR 5 MW, BESS 5 MW / 10,032 MWh', () => {
  const r = Calc.pvBess(DEMO);
  near(r.prod, 49.66, 0.01, 'producție');
  near(r.taiat, 5.25, 0.01, 'tăiat');
  near(r.vandut, 4.57, 0.01, 'vândut');
  near(r.leiAn, 479789, 50, 'lei/an');
});

test('fără BESS: nimic recuperat, nimic negativ', () => {
  const r = Calc.pvBess({ ...DEMO, bessMw: 0, bessMwh: 0 });
  assert.equal(r.stocat, 0);
  assert.equal(r.vandut, 0);
  assert.equal(r.leiAn, 0);
  assert.equal(Calc.bess({ mw: 0, mwh: 0, soc: 95, eff: 0.97, auxKw: 75, cicluri: 1, cerutMwh: 9 }).faraBess, true);
});

test('fără surplus: nimic tăiat, nimic recuperat', () => {
  const r = Calc.pvBess({ ...DEMO, pv: 4 });
  near(r.taiat, 0, 1e-9, 'tăiat');
  assert.equal(r.vandut, 0);
});

test('SoC și randamentul vin din date; implicit 95 % și 0,87', () => {
  const mic = Calc.pvBess({ ...DEMO, bessMwh: 2 });
  near(mic.stocat, 1.9, 1e-9, '2 MWh × 95 %');
  near(mic.vandut, 1.653, 1e-9, '1,9 × 0,87');
  const altfel = Calc.pvBess({ ...DEMO, bessMwh: 2, soc: 80, rte: 0.9 });
  near(altfel.stocat, 1.6, 1e-9, '2 MWh × 80 %');
  near(altfel.vandut, 1.44, 1e-9, '1,6 × 0,9');
});

test('rezultatele nu conțin NaN sau Infinity pe exemplul fără baterie', () => {
  const r = Calc.bess({ mw: 0, mwh: 0, soc: 95, eff: 0.97, auxKw: 75, cicluri: 1, cerutMwh: 9 });
  for (const k of Object.keys(r)) if (typeof r[k] === 'number') assert.ok(Number.isFinite(r[k]), k);
});

test('parcul de 6,5 MW cu Huawei 300 kW: 22 invertoare, 576 panouri pe invertor', () => {
  const inv = Catalog.invertorInputs(Catalog.invertor('huawei-330ktl-h1'));
  assert.equal(Calc.nrInvertoare(6.5, inv.pac), 22);
  const r = Calc.stringPV({ tmin: -20, tmax: 70, n: 24,
    ...Catalog.panouInputs(Catalog.panou('jinko-610n-78hl4-bdv')), ...inv });
  assert.deepEqual([r.nMin, r.nHi, r.stringsPerMppt, r.totalStrings], [13, 24, 4, 24]);
  assert.equal(r.layout.best.panouri, 576);
});

test('circuitul din exemplu: 300 kW, 800 V, 150 m, Al-XLPE 185 mm²', () => {
  const r = Calc.cable({ sursa: 'P', pKw: 300, u: 800, cos: 1, sistem: 'AC3', l: 150,
    material: 'Al', izolatie: 'XLPE', s: 185, iscKa: 30, t: 0.2, duMaxPct: 1.5 });
  near(r.i, 216.5, 0.1, 'curent');
  near(r.duPct, 1.12, 0.01, 'ΔU %');
  assert.equal(r.recomandat, 150);
  assert.ok(r.okDu && r.okTermic);
});

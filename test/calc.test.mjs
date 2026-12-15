// Rulează cu:  node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import Calc from '../calc.js';

const near = (actual, expected, tol, msg) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${msg}: ${actual} ≠ ${expected} (±${tol})`);

test('String PV: Voc 51 V, −0,25 %/°C, −20 °C, invertor 1500 V', () => {
  const r = Calc.stringPV({
    voc: 51.0, vmp: 43.0, isc: 14.2, imp: 13.3, betaVoc: -0.25, betaVmp: -0.35,
    tmin: -20, tmax: 70, umax: 1500, mpptMin: 500, mpptMax: 1500, imaxMppt: 40, n: 26
  });
  near(r.vocMax, 56.7, 0.05, 'Voc,max');
  assert.equal(r.nMax, 26);
  near(r.uStringCold, 1475, 0.5, '26 × Voc,max');
  near(r.iCalc, 17.75, 1e-9, 'curent de calcul');
  assert.equal(r.stringsPerMppt, 2);
  assert.ok(r.okUmax && r.okMpptMin && r.okMpptMax);
});

test('Cablu: 100 kW, 400 V, cos φ 1, 100 m, Cu 95 mm²', () => {
  const r = Calc.cable({
    sursa: 'P', pKw: 100, u: 400, cos: 1, sistem: 'AC3', l: 100,
    material: 'Cu', izolatie: 'XLPE', s: 95, iscKa: 10, t: 0.5, duMaxPct: 1.5
  });
  near(r.i, 144, 0.5, 'curent');
  near(r.du, 4.7, 0.05, 'ΔU V');
  near(r.duPct, 1.2, 0.05, 'ΔU %');
  assert.ok(r.okDu);
});

test('Cablu termic: 10 kA, 0,5 s, Al-XLPE → 75 mm² → 95 mm²', () => {
  const r = Calc.cable({
    sursa: 'I', i: 100, u: 400, cos: 1, sistem: 'AC3', l: 10,
    material: 'Al', izolatie: 'XLPE', s: 70, iscKa: 10, t: 0.5, duMaxPct: 1.5
  });
  near(r.sTermic, 75, 0.5, 'S termic');
  assert.equal(r.sTermicStd, 95);
  assert.equal(r.okTermic, false);
  assert.equal(r.recomandat, 95);
});

test('Cablu DC: ΔU = 2·L·I/(γ·S)', () => {
  const r = Calc.cable({
    sursa: 'I', i: 13.3, u: 1118, cos: 1, sistem: 'DC', l: 50,
    material: 'Cu', izolatie: 'XLPE', s: 6, iscKa: 0, t: 0.1, duMaxPct: 1.5
  });
  near(r.du, 2 * 50 * 13.3 / (56 * 6), 1e-9, 'ΔU DC');
});

test('Post trafo 1000 kVA 20/0,4 kV, uk 6 %', () => {
  const r = Calc.trafo({ kva: 1000, uMt: 20, uJt: 0.4, uk: 6 });
  near(r.inMt, 28.9, 0.05, 'In MT');
  near(r.inJt, 1443, 1, 'In JT');
  near(r.iscKa, 24, 0.1, 'Isc');
  assert.equal(r.acb, 1600);
  assert.equal(r.icu, 25);
  near(r.iscPeMt, 480, 2, 'defect JT văzut pe MT');
});

test('Post trafo 2500 kVA 20/0,8 kV, uk 6 %', () => {
  const r = Calc.trafo({ kva: 2500, uMt: 20, uJt: 0.8, uk: 6 });
  near(r.inJt, 1804, 1, 'In JT');
  near(r.inMt, 72.2, 0.05, 'In MT');
  near(r.iscKa, 30, 0.1, 'Isc');
  assert.equal(r.acb, 2000);
  assert.equal(r.icu, 36);
});

test('BESS 5 MW / 10,032 MWh', () => {
  const r = Calc.bess({ mw: 5, mwh: 10.032, soc: 95, eff: 0.97, auxKw: 75, cicluri: 1, cerutMwh: 9 });
  near(r.ore, 2, 0.01, 'ore');
  near(r.cRate, 0.5, 0.005, 'C-rate');
  near(r.ePcc, 9.1, 0.05, 'energie la PCC');
  near(r.pct, 91, 0.5, '%');
});

test('PV + BESS: fără exces nu se taie nimic; cu exces BESS recuperă × 0,87', () => {
  const none = Calc.pvBess({ pv: 5, atr: 5, bessMw: 5, bessMwh: 10, pretAmiaza: 200, pretSeara: 700, zile: 150 });
  near(none.taiat, 0, 1e-6, 'tăiat');
  near(none.prod, 5 * 24 / Math.PI, 0.01, 'energie zi = P·24/π');

  const r = Calc.pvBess({ pv: 6, atr: 5, bessMw: 5, bessMwh: 10.032, pretAmiaza: 200, pretSeara: 700, zile: 150 });
  near(r.taiat, 2.97, 0.02, 'tăiat');
  near(r.vandut, r.taiat * 0.87, 1e-9, 'vândut seara');
  near(r.leiAn, r.leiZi * 150, 1e-6, 'lei/an');

  // BESS mic: limitat de MWh utilizabili (0,5 × 0,95)
  const small = Calc.pvBess({ pv: 6, atr: 5, bessMw: 5, bessMwh: 0.5, pretAmiaza: 200, pretSeara: 700, zile: 150 });
  near(small.stocat, 0.475, 1e-9, 'stocat limitat de MWh');
  // BESS cu putere mică: limitat de MW
  const weak = Calc.pvBess({ pv: 6, atr: 5, bessMw: 0.5, bessMwh: 10, pretAmiaza: 200, pretSeara: 700, zile: 150 });
  assert.ok(weak.stocat < r.stocat);
});

// Rulează cu:  node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import Calc from '../calc.js';
import Catalog from '../catalog.js';

const LOC = { tmin: -20, tmax: 70 };

test('fiecare panou din catalog are toate câmpurile și o sursă', () => {
  assert.ok(Catalog.PANOURI.length >= 4);
  for (const p of Catalog.PANOURI) {
    for (const k of ['id', 'nume', 'tip', 'sursa', ...Catalog.CAMPURI_PANOU]) {
      assert.ok(p[k] !== undefined && p[k] !== '', `${p.id}: lipsește ${k}`);
    }
    for (const k of Catalog.CAMPURI_PANOU) assert.equal(typeof p[k], 'number', `${p.id}.${k}`);
    assert.match(p.sursa, /https:\/\//, `${p.id}: sursa fără link`);
    assert.ok(p.voc > p.vmp, `${p.id}: Voc > Vmp`);
    assert.ok(p.isc > p.imp, `${p.id}: Isc > Imp`);
    assert.ok(Math.abs(p.vmp * p.imp - p.pmax) / p.pmax < 0.01, `${p.id}: Vmp·Imp ≈ Pmax`);
    assert.ok(p.betaVoc < 0 && p.betaVmp < 0, `${p.id}: coeficienți negativi`);
  }
});

test('fiecare invertor din catalog are toate câmpurile și o sursă', () => {
  assert.ok(Catalog.INVERTOARE.length >= 4);
  for (const inv of Catalog.INVERTOARE) {
    for (const k of ['id', 'nume', 'tip', 'sursa', ...Catalog.CAMPURI_INVERTOR]) {
      assert.ok(inv[k] !== undefined && inv[k] !== '', `${inv.id}: lipsește ${k}`);
    }
    for (const k of Catalog.CAMPURI_INVERTOR) assert.equal(typeof inv[k], 'number', `${inv.id}.${k}`);
    assert.match(inv.sursa, /https:\/\//, `${inv.id}: sursa fără link`);
    assert.ok(inv.mpptMin < inv.mpptMax && inv.mpptMax <= inv.umax, `${inv.id}: MPPT în Umax`);
    assert.ok(inv.iscMaxMppt >= inv.imaxMppt, `${inv.id}: Isc max ≥ I max`);
  }
});

test('id-urile din catalog sunt unice', () => {
  const ids = [...Catalog.PANOURI, ...Catalog.INVERTOARE].map(x => x.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('un model ales din catalog dă același rezultat ca valorile scrise de mână', () => {
  for (const p of Catalog.PANOURI) {
    for (const inv of Catalog.INVERTOARE) {
      const dinCatalog = { ...LOC, n: 20, ...Catalog.panouInputs(p), ...Catalog.invertorInputs(inv) };
      const deMana = {
        ...LOC, n: 20,
        pmod: p.pmax, voc: p.voc, vmp: p.vmp, isc: p.isc, imp: p.imp, betaVoc: p.betaVoc, betaVmp: p.betaVmp,
        umax: inv.umax, mpptMin: inv.mpptMin, mpptMax: inv.mpptMax, nMppt: inv.nMppt,
        imaxMppt: inv.imaxMppt, iscMaxMppt: inv.iscMaxMppt, intrariMppt: inv.intrariMppt, pac: inv.pac
      };
      assert.deepEqual(Calc.stringPV(dinCatalog), Calc.stringPV(deMana), `${p.id} + ${inv.id}`);
    }
  }
});

test('Trina 450 W + Huawei 10KTL-M1: 4…18 panouri, 1 string pe MPPT, 2 × 14 panouri (DC/AC 1,26)', () => {
  const r = Calc.stringPV({ ...LOC, n: 14, ...Catalog.panouInputs(Catalog.panou('trina-450neg9r28')),
    ...Catalog.invertorInputs(Catalog.invertor('huawei-10ktl-m1')) });
  // Voc,max = 52,9 · (1 + 0,0024 · 45) = 58,61 V → 1100 / 58,61 = 18,77 → 18
  assert.equal(r.nMax, 18);
  // Vmp vara = 44,6 · (1 − 0,0029 · 45) = 38,78 V → 140 / 38,78 = 3,6 → 4
  assert.equal(r.nMin, 4);
  assert.equal(r.nHi, 18);
  assert.equal(r.stringsPerMppt, 1);          // o singură intrare pe MPPT
  assert.equal(r.limitatDe, 'intrari');
  assert.equal(r.totalStrings, 2);
  assert.deepEqual([r.layout.best.strings, r.layout.best.n], [2, 14]);
  assert.ok(Math.abs(r.layout.best.ratio - 1.26) < 1e-9);
  assert.ok(r.layout.ok);
});

test('Jinko 610 W + Sungrow SG350HX: max 24 panouri/string, 2 stringuri/MPPT, 24 × 24 panouri', () => {
  const r = Calc.stringPV({ ...LOC, n: 24, ...Catalog.panouInputs(Catalog.panou('jinko-610n-78hl4-bdv')),
    ...Catalog.invertorInputs(Catalog.invertor('sungrow-sg350hx')) });
  // Voc,max = 55,31 · 1,1125 = 61,53 V → 1500 / 61,53 = 24,4 → 24
  assert.equal(r.nMax, 24);
  assert.equal(r.stringsPerMppt, 2);          // 60 A / 14,03 A = 4, dar doar 2 intrări
  assert.equal(r.totalStrings, 24);
  assert.equal(r.layout.best.panouri, 576);   // 24 stringuri × 24 = 351,4 kWp → DC/AC 1,10
  assert.ok(r.layout.ok);
});

test('Canadian 460 W + Huawei 5KTL-M1: Imp 13,78 A > 11 A → invertorul limitează curentul', () => {
  const r = Calc.stringPV({ ...LOC, n: 10, ...Catalog.panouInputs(Catalog.panou('cs-cs61-54td-460')),
    ...Catalog.invertorInputs(Catalog.invertor('huawei-5ktl-m1')) });
  assert.equal(r.stringsPerMppt, 1);          // Isc 14,69 A ≤ 15 A
  assert.equal(r.okImp, false);
});

test('JA Solar 605 W + Huawei 330KTL-H1: max 25 panouri/string, 4 stringuri/MPPT, 24 × 25 = 600 panouri', () => {
  const r = Calc.stringPV({ ...LOC, n: 25, ...Catalog.panouInputs(Catalog.panou('ja-jam72d40-605mb')),
    ...Catalog.invertorInputs(Catalog.invertor('huawei-330ktl-h1')) });
  // Voc,max = 53,00 · (1 + 0,0025 · 45) = 58,96 V → 1500 / 58,96 = 25,4 → 25
  assert.equal(r.nMax, 25);
  assert.equal(r.stringsPerMppt, 4);          // 115 A / 14,09 A = 8, dar doar 4 intrări
  assert.equal(r.okImp, true);                // 4 × 13,43 = 53,7 A ≤ 65 A
  assert.equal(r.layout.best.panouri, 600);   // 363 kWp / 300 kW → DC/AC 1,21
  assert.ok(r.layout.ok);
});

test('LONGi 580 W + Sungrow SG350HX: max 26 panouri/string (β Voc −0,23 %/°C)', () => {
  const r = Calc.stringPV({ ...LOC, n: 26, ...Catalog.panouInputs(Catalog.panou('longi-lr5-72hth-580m')),
    ...Catalog.invertorInputs(Catalog.invertor('sungrow-sg350hx')) });
  // Voc,max = 52,21 · (1 + 0,0023 · 45) = 57,61 V → 1500 / 57,61 = 26,04 → 26
  assert.equal(r.nMax, 26);
  assert.equal(r.stringsPerMppt, 2);
  assert.ok(r.layout.ok);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import Calc from '../calc.js';
import Catalog from '../catalog.js';

const near = (a, e, tol, msg) => assert.ok(Math.abs(a - e) <= tol, `${msg}: ${a} ≠ ${e} (±${tol})`);
const of = (o) => ({ moneda: 'RON', unitate: 'buc', bucPeUnitate: 1, tva: 'exclus', ...o });

test('fiecare ofertă din catalog are model existent, link, dată și condiții de preț', () => {
  const ids = new Set([...Catalog.PANOURI, ...Catalog.INVERTOARE].map(x => x.id));
  assert.ok(Catalog.OFERTE.length >= 1);
  for (const o of Catalog.OFERTE) {
    assert.ok(ids.has(o.echipament), `${o.furnizor}: model necunoscut ${o.echipament}`);
    assert.match(o.url, /^https:\/\//, `${o.furnizor}: fără link`);
    assert.match(o.verificat, /^\d{4}-\d{2}-\d{2}$/, `${o.furnizor}: data verificării`);
    assert.ok(o.pret > 0, `${o.furnizor}: preț`);
    assert.ok(['RON', 'EUR'].includes(o.moneda), `${o.furnizor}: monedă`);
    assert.ok(['exclus', 'inclus', 'neprecizat'].includes(o.tva), `${o.furnizor}: TVA`);
    assert.ok(Number.isInteger(o.bucPeUnitate) && o.bucPeUnitate >= 1, `${o.furnizor}: bucăți pe unitate`);
    assert.ok(o.furnizor && o.stoc && o.unitate, `${o.furnizor}: furnizor, stoc, unitate`);
  }
  assert.deepEqual(Catalog.oferte('model-inexistent'), []);
});

test('prețul pe bucată fără TVA: TVA inclus se scoate, paletul se împarte, TVA neprecizat nu se folosește', () => {
  assert.equal(Calc.pretBucFaraTva(of({ pret: 37100 }), 21), 37100);
  near(Calc.pretBucFaraTva(of({ pret: 47270.34, tva: 'inclus', cotaTva: 21 }), 19), 39066.40, 0.01, 'cota de pe pagină');
  near(Calc.pretBucFaraTva(of({ pret: 121, tva: 'inclus' }), 21), 100, 1e-9, 'cota din deviz');
  near(Calc.pretBucFaraTva(of({ pret: 3840.62, moneda: 'EUR', unitate: 'palet', bucPeUnitate: 36 }), 21), 106.68, 0.01, 'palet de 36');
  assert.equal(Calc.pretBucFaraTva(of({ pret: 500, tva: 'neprecizat' }), 21), null);
  assert.equal(Calc.pretBucFaraTva(of({ pret: 0 }), 21), null);
  assert.equal(Calc.pretBucFaraTva(of({ pret: 500, bucPeUnitate: 0 }), 21), null);
});

test('alegerea ofertei: cea mai ieftină; fără curs, leii nu se compară cu EUR', () => {
  const lei = of({ furnizor: 'A', pret: 504.9 });
  const leiScump = of({ furnizor: 'B', pret: 643.6 });
  const eur = of({ furnizor: 'C', pret: 79.98, moneda: 'EUR' });
  const eurPalet = of({ furnizor: 'D', pret: 3840.62, moneda: 'EUR', unitate: 'palet', bucPeUnitate: 36 });
  assert.equal(Calc.alegeOferta([leiScump, eur, lei], 21).oferta.furnizor, 'A');
  assert.equal(Calc.alegeOferta([eurPalet, eur], 21).oferta.furnizor, 'C');
  const cuCurs = Calc.alegeOferta([lei, eur, eurPalet], 21, 5);
  assert.equal(cuCurs.oferta.furnizor, 'C');
  near(cuCurs.lei, 399.9, 1e-9, '79,98 EUR × 5');
  assert.equal(Calc.alegeOferta([], 21), null);
  assert.equal(Calc.alegeOferta([of({ pret: 100, tva: 'neprecizat' })], 21), null);
});

test('cantitățile exemplului: 22 invertoare, 12 672 panouri, 3 transformatoare, un BESS', () => {
  const q = Calc.cantitatiParc({ pvMw: 6.5, pac: 300000, panouriPeInvertor: 576, pmod: 610, nTrafo: 3, bessMw: 5, bessMwh: 10.032 });
  assert.deepEqual([q.invertoare, q.panouri, q.transformatoare, q.bess], [22, 12672, 3, 1]);
  near(q.kwp, 7729.92, 1e-6, 'kWp');
  assert.equal(Calc.cantitatiParc({ pvMw: 6.5, pac: 300000, panouriPeInvertor: 576, pmod: 610, nTrafo: 3, bessMw: 0, bessMwh: 0 }).bess, 0);
});

test('devizul: liniile fără preț nu intră în total și nu devin zero', () => {
  const d = Calc.deviz([
    { nume: 'Panouri', cantitate: 12672, unitate: 'buc', pret: null, moneda: 'RON' },
    { nume: 'Invertoare', cantitate: 22, unitate: 'buc', pret: 37100, moneda: 'RON' },
    { nume: 'Transformatoare', cantitate: 3, unitate: 'buc', pret: -5, moneda: 'RON' },
    { nume: 'BESS', cantitate: 0, unitate: 'sistem', pret: null, moneda: 'RON' }
  ], { cotaTva: 21, kwp: 7729.92 });
  assert.equal(d.totalLei, 816200);
  assert.equal(d.complet, false);
  assert.deepEqual(d.lipsa, ['Panouri', 'Transformatoare']);
  assert.equal(d.linii.length, 3);
  assert.equal(d.linii[0].valoare, null);
  assert.equal(d.leiPeKwp, null);
});

test('devizul complet: total, TVA și cost pe kWp', () => {
  const d = Calc.deviz([
    { nume: 'Panouri', cantitate: 13200, unitate: 'buc', pret: 504.9, moneda: 'RON' },
    { nume: 'Invertoare', cantitate: 22, unitate: 'buc', pret: 37100, moneda: 'RON' }
  ], { cotaTva: 21, kwp: 7986 });
  near(d.totalLei, 7480880, 1e-6, 'total');
  near(d.tva, 1570984.8, 1e-6, 'TVA');
  near(d.totalCuTva, 9051864.8, 1e-6, 'total cu TVA');
  near(d.leiPeKwp, 936.75, 0.01, 'lei pe kWp');
  assert.equal(d.complet, true);
});

test('lei și EUR nu se adună fără curs; cu curs se adună', () => {
  const linii = [
    { nume: 'Panouri', cantitate: 100, unitate: 'buc', pret: 80, moneda: 'EUR' },
    { nume: 'Invertoare', cantitate: 2, unitate: 'buc', pret: 37100, moneda: 'RON' }
  ];
  const fara = Calc.deviz(linii, { cotaTva: 21, kwp: 60 });
  assert.deepEqual([fara.totalRon, fara.totalEur, fara.totalLei, fara.tva, fara.totalCuTva, fara.leiPeKwp], [74200, 8000, null, null, null, null]);
  const cu = Calc.deviz(linii, { cotaTva: 21, kwp: 60, cursEur: 5 });
  assert.equal(cu.totalLei, 114200);
});

test('vârsta ofertei în zile', () => {
  assert.equal(Calc.zileIntre('2026-12-15', '2026-12-15'), 0);
  assert.equal(Calc.zileIntre('2026-12-15', '2027-03-20'), 95);
});

test('exemplul: invertorul Huawei 330KTL are ofertă publică utilizabilă, panoul Jinko 610 nu', () => {
  assert.ok(Calc.alegeOferta(Catalog.oferte('huawei-330ktl-h1'), 21));
  assert.equal(Calc.alegeOferta(Catalog.oferte('jinko-610n-78hl4-bdv'), 21), null);
});

test('locuința: invertoarele și panoul JA 460 W au ofertă publică; prețul eMAG fără TVA precizat nu se folosește', () => {
  const curs = Catalog.CURS_EUR.valoare;
  assert.ok(curs > 4 && curs < 7, 'cursul EUR');
  assert.match(Catalog.CURS_EUR.data, /^\d{4}-\d{2}-\d{2}$/);
  for (const id of ['huawei-5ktl-m1', 'huawei-10ktl-m1', 'ja-jam54d40-460lb']) {
    assert.ok(Calc.alegeOferta(Catalog.oferte(id), 21, curs), `${id}: fără ofertă utilizabilă`);
  }
  assert.equal(Calc.alegeOferta(Catalog.oferte('growatt-mod10ktl3-x'), 21, curs), null);
  const ja = Calc.alegeOferta(Catalog.oferte('ja-jam54d40-460lb'), 21, 5);
  near(ja.lei, 68.51 * 5, 1e-9, '68,51 EUR × 5');
});

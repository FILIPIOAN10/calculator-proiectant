import test from 'node:test';
import assert from 'node:assert/strict';
import P from '../parc.js';
import K from '../corector.js';
import C from '../calc.js';

const PARC = { pvMw: 6.5, bessMw: 5, uMt: 20, uJt: 0.8, kva: 2500, nTrafo: 3, uk: 6, cablu: { l: 150, mat: 'al', izo: 'xlpe' } };
const fa = (schimbari = {}) => P.schema({ ...PARC, ...schimbari });
const suma = (s, tip) => s.piese.filter(p => p.tip === tip).reduce((t, p) => t + p.p, 0);

test('parcul din exemplu: schema iese fără nicio greșeală și cu toată puterea unui post', () => {
  const r = fa();
  assert.deepEqual(K.corecteaza(r.schema).probleme, []);
  assert.ok(Math.abs(suma(r.schema, 'panouri') - 6500 / 3) < 0.2);
  assert.ok(Math.abs(suma(r.schema, 'baterie') - 2500) < 0.2);
  assert.equal(r.mesaj, 'Am desenat un post de panouri din 3 și un post de baterie din 2. Celelalte sunt la fel.');
});

test('întrerupătorul general e același ca în pasul 3', () => {
  for (const [kva, uJt] of [[2500, 0.8], [1600, 0.4], [3150, 0.8]]) {
    const s = fa({ kva, uJt, pvMw: 1.5, bessMw: 0, nTrafo: 1 }).schema;
    const trafo = s.piese.find(p => p.tip === 'trafo');
    const jos = s.leg.find(l => l[0] === trafo.id)[1];
    assert.equal(s.piese.find(p => p.id === jos).in, C.trafo({ kva, uMt: 20, uJt, uk: 6 }).acb);
  }
});

test('și alte parcuri ies fără greșeli: mici, fără baterie, cu cabluri lungi, la 400 V', () => {
  for (const x of [{ bessMw: 0 }, { pvMw: 0.05, bessMw: 0.03, nTrafo: 1, kva: 100, uk: 4, uJt: 0.4 }, { cablu: { l: 500, mat: 'cu', izo: 'pvc' } }, { uJt: 0.4, kva: 1000, nTrafo: 7 }]) {
    const s = fa(x).schema;
    assert.deepEqual(K.corecteaza(s).probleme.map(p => p.titlu), [], JSON.stringify(x));
    assert.equal(s.piese.some(p => p.tip === 'baterie'), x.bessMw !== 0);
  }
});

test('un transformator ales prea mic rămâne în schemă și se vede', () => {
  const r = fa({ nTrafo: 2 });
  assert.equal(r.schema.piese.find(p => p.tip === 'trafo').s, 2500);
  assert.deepEqual(K.corecteaza(r.schema).probleme.map(p => p.regula), ['trafo']);
});

test('ce nu știe corectorul se spune, nu se desenează altceva', () => {
  for (const x of [{ uJt: 0.69 }, { uMt: 10 }, { kva: 2600 }, { uk: 0.5 }]) {
    const r = fa(x);
    assert.match(r.eroare, /pasul 1/);
    assert.equal(r.schema, undefined);
  }
});

test('câte dulapuri: hotărăște cea mai mare dintre putere și energie', () => {
  assert.equal(P.dulapuri(5, 10.032), 50);
  assert.equal(P.dulapuri(1, 10.75), 50);
  assert.equal(P.dulapuri(0.05, 0.1), 1);
  assert.equal(P.dulapuri(0, 10), 0);
});

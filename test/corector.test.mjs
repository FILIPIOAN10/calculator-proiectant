import test from 'node:test';
import assert from 'node:assert/strict';
import K from '../corector.js';

const near = (a, e, tol, msg) => assert.ok(Math.abs(a - e) <= tol, `${msg}: ${a} ≠ ${e} (±${tol})`);

/** Construiește o schemă în linie: fiecare piesă e legată de cea dinainte. */
function linie(...lista) {
  const s = { piese: [], leg: [] };
  lista.forEach(([tip, cifre]) => {
    const p = K.piesa(s, tip, 0, 0, cifre);
    if (s.piese.length) s.leg.push([s.piese.at(-1).id, p.id]);
    s.piese.push(p);
  });
  return s;
}
const JT = ['retea', { u: 400, isc: 6 }];
const reguli = (s, nivel = 'rau') => K.corecteaza(s).probleme.filter(p => p.nivel === nivel).map(p => p.regula);
const gaseste = (s, regula) => K.corecteaza(s).probleme.find(p => p.regula === regula);

test('curentul admisibil: valorile din tabel, inclusiv exemplul din I7 (2,5 mmp, 2 fire, pe perete = 27 A)', () => {
  const c = { izo: 'pvc', mat: 'cu', poz: 'perete', s: 2.5, n: 1 };
  assert.equal(K.iz(c, true), 27);
  assert.equal(K.iz(c, false), 24);
  assert.equal(K.iz({ ...c, izo: 'xlpe', mat: 'al', s: 185 }, false), 323);
  assert.equal(K.iz({ ...c, s: 240, n: 3 }, false), 1209);
  assert.equal(K.iz({ ...c, mat: 'al', s: 1.5 }, false), null);
});

test('tabelul: 16 valori pe rând, crescătoare, iar 2 fire țin cel puțin cât 3', () => {
  for (const [cheie, rand] of Object.entries(K.IZ)) {
    assert.equal(rand.length, K.SECTIUNI.length, cheie);
    const v = rand.filter(x => x !== null);
    v.forEach((x, i) => i && assert.ok(x > v[i - 1], `${cheie}: ${v[i - 1]} → ${x}`));
    const pereche = K.IZ[cheie.replace('-2-', '-3-')];
    rand.forEach((x, i) => assert.ok(x === null ? pereche[i] === null : x >= pereche[i], `${cheie} ${K.SECTIUNI[i]}`));
    if (cheie.startsWith('pvc')) rand.forEach((x, i) => assert.ok(x === null || K.IZ[cheie.replace('pvc', 'xlpe')][i] > x, `${cheie} ${K.SECTIUNI[i]}`));
  }
});

test('curenții: motor trifazat, prize pe o fază, trei circuite monofazate egale se echilibrează', () => {
  const m = K.curenti({ triS: 22 / (0.9 * 0.85), triP: 22 / 0.9, mono: [] }, 400);
  near(m.i, 41.5, 0.1, 'motor 22 kW');
  assert.equal(m.nul, 0);
  const unu = K.curenti({ triS: 0, triP: 0, mono: [{ S: 2, P: 2 }] }, 400);
  near(unu.i, 8.66, 0.01, '2 kW la 230 V');
  near(unu.nul, unu.i, 1e-9, 'la o fază, nulul duce tot curentul');
  const trei = K.curenti({ triS: 0, triP: 0, mono: [1, 2, 3].map(() => ({ S: 2, P: 2 })) }, 400);
  near(trei.i, 8.66, 0.01, 'trei circuite egale');
  near(trei.nul, 0, 1e-6, 'nulul e gol');
});

test('exemplul are exact cele patru greșeli puse intenționat', () => {
  const r = K.corecteaza(K.exemplu());
  assert.deepEqual(r.probleme.filter(p => p.nivel === 'rau').map(p => p.regula).sort(), ['cadere', 'diferential', 'intrerupator', 'scurtcircuit']);
  assert.equal(r.probleme.filter(p => p.nivel === 'verifica').length, 0);
});

test('exemplul: după toate soluțiile, schema e curată', () => {
  let s = K.exemplu();
  for (let i = 0; i < 10; i++) {
    const p = K.corecteaza(s).probleme.find(q => q.fix);
    if (!p) break;
    s = K.aplica(s, p.fix);
  }
  assert.deepEqual(K.corecteaza(s).probleme, []);
  assert.ok(Object.values(K.corecteaza(s).stare).every(x => x.nivel === 'bun'));
});

test('circuit corect de prize: nicio problemă', () => {
  const s = linie(JT, ['tablou'], ['intrerupator', { in: 16, icu: 6, ddr: '30' }], ['cablu', { l: 20, s: 2.5 }], ['prize', { p: 2 }]);
  assert.deepEqual(K.corecteaza(s).probleme, []);
});

test('legăturile: fără rețea, piesă nelegată, cerc, două rețele', () => {
  assert.equal(K.corecteaza({ piese: [], leg: [] }).gol, true);
  assert.match(K.corecteaza(linie(['tablou'])).probleme[0].titlu, /Lipsește rețeaua/);
  const s = linie(JT, ['intrerupator', { ddr: '30' }], ['cablu'], ['prize']);
  s.leg.pop();
  assert.match(gaseste(s, 'legaturi').titlu, /nu ajunge curent/);
  const c = linie(JT, ['intrerupator'], ['cablu'], ['motor']);
  c.leg.push([c.piese[0].id, c.piese[3].id]);
  const r = K.corecteaza(c);
  assert.match(r.probleme[0].titlu, /cerc/);
  assert.equal(r.complet, false);
  assert.ok(!Object.values(r.stare).some(x => x.nivel === 'bun'), 'nimic nu e declarat bun fără calcul');
  assert.match(K.corecteaza(linie(JT, ['retea'])).probleme[0].titlu, /mai multe rețele/);
});

test('cablu fără întrerupător: greșit; soluția pune unul bun între piese', () => {
  const s = linie(JT, ['cablu', { l: 30, s: 10 }], ['motor', { p: 11 }]);
  const p = gaseste(s, 'protectie');
  assert.equal(p.nivel, 'rau');
  const dupa = K.aplica(s, p.fix);
  assert.equal(dupa.piese.length, s.piese.length + 1);
  assert.deepEqual(K.corecteaza(dupa).probleme, []);
  assert.equal(s.piese.length, 3, 'schema veche rămâne neschimbată');
});

test('întrerupătorul de după cablu: permis de la transformator sau până la 3 m', () => {
  const dupa = (l) => linie(JT, ['cablu', { l, s: 10 }], ['intrerupator', { in: 32 }], ['cablu', { s: 10 }], ['motor', { p: 11 }]);
  assert.deepEqual(reguli(dupa(3)), []);
  assert.deepEqual(reguli(dupa(3), 'verifica'), ['protectie']);
  assert.deepEqual(reguli(dupa(4)), ['protectie']);
  const t = linie(['retea'], ['intrerupator', { in: 16, icu: 25 }], ['trafo', { s: 100 }], ['cablu', { l: 10, s: 50 }], ['intrerupator', { in: 125 }], ['tablou'], ['intrerupator', { in: 32 }], ['cablu', { s: 10 }], ['motor', { p: 11 }]);
  assert.deepEqual(reguli(t), []);
  assert.deepEqual(reguli(t, 'verifica'), ['protectie']);
});

test('întrerupător – cablu: Ib ≤ In ≤ Iz', () => {
  const m = (inA, s) => linie(JT, ['intrerupator', { in: inA }], ['cablu', { l: 10, s }], ['motor', { p: 22 }]);   // Ib = 41,5 A
  assert.deepEqual(reguli(m(50, 10)), []);                         // 41,5 ≤ 50 ≤ 57
  assert.deepEqual(gaseste(m(100, 10), 'intrerupator').fix, [{ op: 'set', id: 'p2', camp: 'in', val: 50 }]);
  assert.match(gaseste(m(32, 10), 'intrerupator').titlu, /prea mic/);
  const c = gaseste(m(50, 6), 'cablu');                            // 6 mmp ține 41 A
  assert.equal(c.fix.find(z => z.camp === 's').val, 10);
});

test('curentul mare cere cabluri în paralel', () => {
  const a = K.alegeCablu({ izo: 'xlpe', mat: 'al', poz: 'perete', s: 185, n: 1 }, false, 1000);
  assert.ok(a.n > 1 && a.iz >= 1000 && a.s >= 50);
});

test('căderea de tensiune: 2·I·L/(γ·S) la o fază, 1,73·I·L·cos/(γ·S) la trei', () => {
  const luminaLa = (u, l) => linie(u, ['intrerupator', { in: 10, icu: 25, ddr: '30' }], ['cablu', { l, s: 1.5 }], ['lumina', { p: 1 }]);
  // 4,33 A · 2 · 60 m / (56 · 1,5) = 6,19 V din 230,9 V = 2,68 %
  assert.match(K.corecteaza(luminaLa(JT, 60)).info.p4[1], /2,7 % din tensiune \(voie: 3 %\)/);
  assert.deepEqual(reguli(luminaLa(JT, 60)), []);
  const p = gaseste(luminaLa(JT, 80), 'cadere');
  assert.deepEqual(p.fix, [{ op: 'set', id: 'p3', camp: 's', val: 2.5 }]);
  // motor: 41,5 A · 1,732 · 100 m · 0,85 / (56 · 10) = 10,9 V din 400 = 2,73 %
  const m = linie(JT, ['intrerupator', { in: 50 }], ['cablu', { l: 100, s: 10 }], ['motor', { p: 22 }]);
  assert.match(K.corecteaza(m).info.p4[1], /2,7 % din tensiune \(voie: 5 %\)/);
});

test('limita de cădere: 3/5 % de la branșament, 6/8 % de la transformator', () => {
  const t = linie(['retea'], ['intrerupator', { icu: 25 }], ['trafo', { s: 100 }], ['intrerupator', { in: 10, ddr: '30' }], ['cablu', { l: 80, s: 1.5 }], ['lumina', { p: 1 }]);
  assert.deepEqual(reguli(t), []);
  assert.match(K.corecteaza(t).info.p6[1], /voie: 6 %/);
});

test('scurtcircuit: 250 kVA, uk 4 % → 9 kA; cablul lung îl micșorează', () => {
  const s = (icu, l) => linie(['retea'], ['intrerupator', { icu: 25 }], ['trafo', { s: 250, uk: 4 }], ['intrerupator', { in: 32, icu: 10 }], ['cablu', { l, s: 10 }], ['tablou'], ['intrerupator', { in: 32, icu }], ['cablu', { s: 10 }], ['motor', { p: 11 }]);
  assert.match(K.corecteaza(s(10, 1)).info.p3[1], /9 kA/);
  assert.deepEqual(gaseste(s(6, 1), 'scurtcircuit').fix, [{ op: 'set', id: 'p7', camp: 'icu', val: 10 }]);
  assert.deepEqual(reguli(s(6, 50)), []);
});

test('transformator prea mic', () => {
  const s = linie(['retea'], ['intrerupator', { icu: 25 }], ['trafo', { s: 100 }], ['intrerupator', { in: 250 }], ['tablou'], ['intrerupator', { in: 250 }], ['cablu', { l: 10, s: 120 }], ['motor', { p: 110 }]);
  assert.deepEqual(gaseste(s, 'trafo').fix, [{ op: 'set', id: 'p3', camp: 's', val: 160 }]);
});

test('coeficientul din tablou micșorează curentul dinainte, nu pe cel de după', () => {
  const s = linie(JT, ['intrerupator', { in: 50 }], ['tablou', { ks: 50 }], ['intrerupator', { in: 50 }], ['cablu', { l: 10, s: 10 }], ['motor', { p: 22 }]);
  const i = K.corecteaza(s).info;
  assert.match(i.p2[0], /21 A/);
  assert.match(i.p4[0], /42 A/);
});

test('diferențial: obligatoriu la prize, de verificat la lumină, ajunge și cel din amonte', () => {
  const c = (tip, ddr, sus) => linie(JT, ['intrerupator', { in: 16, ddr: sus }], ['tablou'], ['intrerupator', { in: 16, ddr }], ['cablu', { l: 10, s: 2.5 }], [tip, { p: 1 }]);
  assert.deepEqual(reguli(c('prize', 'nu', 'nu')), ['diferential']);
  assert.deepEqual(reguli(c('prize', '300', 'nu')), ['diferential']);
  assert.deepEqual(reguli(c('prize', '30', 'nu')), []);
  assert.deepEqual(reguli(c('prize', 'nu', '30')), []);
  assert.deepEqual(reguli(c('lumina', 'nu', 'nu')), []);
  assert.deepEqual(reguli(c('lumina', 'nu', 'nu'), 'verifica'), ['diferential']);
});

test('secțiunea minimă: 2,5 mmp la prize, 4 mmp aluminiu la putere', () => {
  const s = linie(JT, ['intrerupator', { in: 10, ddr: '30' }], ['cablu', { l: 5, s: 1.5 }], ['prize', { p: 1 }]);
  assert.equal(gaseste(s, 'cablu').fix[0].val, 2.5);
  const a = linie(JT, ['intrerupator', { in: 10 }], ['cablu', { l: 5, s: 2.5, mat: 'al' }], ['motor', { p: 2 }]);
  assert.equal(gaseste(a, 'cablu').fix[0].val, 4);
});

test('tensiunea: consumator la 20 kV, prize la 800 V, transformator la 400 V', () => {
  assert.deepEqual(reguli(linie(['retea'], ['intrerupator', { icu: 25 }], ['motor'])), ['tensiune']);
  assert.deepEqual(reguli(linie(['retea'], ['intrerupator', { icu: 25 }], ['trafo', { uJt: 800 }], ['intrerupator', { icu: 25, ddr: '30' }], ['cablu'], ['prize'])), ['tensiune']);
  assert.deepEqual(reguli(linie(JT, ['intrerupator'], ['trafo'])), ['tensiune']);
});

test('aranjează: rețeaua sus, nicio piesă peste alta', () => {
  const s = K.aranjeaza(K.exemplu(), 100, 90);
  assert.equal(s.piese.find(p => p.tip === 'retea').y, 0);
  assert.equal(new Set(s.piese.map(p => p.x + ',' + p.y)).size, s.piese.length);
});

test('scheme la întâmplare: soluțiile duc mereu la o schemă fără greșeli reparabile, fără NaN', () => {
  let sm = 7;
  const rnd = (n) => { sm = (sm * 1103515245 + 12345) % 2147483648; return Math.floor(sm / 65536) % n; };
  const din = (l) => l[rnd(l.length)];
  for (let t = 0; t < 400; t++) {
    let s = { piese: [], leg: [] };
    const pune = (tip, sus, c) => { const p = K.piesa(s, tip, 0, 0, c); s.piese.push(p); if (sus) s.leg.push([sus.id, p.id]); return p; };
    const br = (sus) => pune('intrerupator', sus, { in: din(K.IN), icu: din(K.ICU), ddr: din(['nu', '30', '300']) });
    const cb = (sus) => pune('cablu', sus, { l: 1 + rnd(150), s: din(K.SECTIUNI), mat: din(['cu', 'al']), izo: din(['pvc', 'xlpe']), poz: din(['perete', 'pamant']), n: 1 + rnd(2) });
    let sus = pune('retea', null, rnd(2) ? { u: 400, isc: 1 + rnd(20) } : {});
    if (sus.u > 1000) sus = pune('trafo', rnd(2) ? br(sus) : sus, { s: din(K.KVA), uk: din([4, 6]), uJt: din([400, 400, 800]) });
    if (rnd(2)) sus = br(sus);
    if (rnd(2)) sus = cb(sus);
    const tab = pune('tablou', sus, { ks: 50 + rnd(51) });
    for (let k = 0; k <= rnd(5); k++) {
      let x = tab;
      if (rnd(4)) x = br(x);
      if (rnd(4)) x = cb(x);
      const tip = din(['motor', 'prize', 'lumina', 'panouri', 'baterie']);
      pune(tip, x, { p: 1 + rnd(tip === 'prize' || tip === 'lumina' ? 5 : 90) });
    }
    let pasi = 0;
    for (;; pasi++) {
      const r = K.corecteaza(s);
      const text = JSON.stringify(r);
      assert.ok(!/NaN|Infinity|undefined/.test(text), text);
      const p = r.probleme.find(q => q.fix && q.nivel === 'rau');
      if (!p) break;
      assert.ok(pasi < 80, `schema ${t} nu se termină: ${p.titlu} ${JSON.stringify(p.fix)}`);
      s = K.aplica(s, p.fix);
    }
  }
});

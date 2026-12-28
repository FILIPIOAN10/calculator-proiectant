import test from 'node:test';
import assert from 'node:assert/strict';
import K from '../corector.js';
import R from '../raport.js';

const OPT = { titlu: 'Test', autor: '', data: '28.12.2026', desen: '<svg></svg>', nuVerific: ['ceva'] };
function reparat() {
  let s = K.exemplu(), p;
  while ((p = K.corecteaza(s).probleme.find(q => q.fix))) s = K.aplica(s, p.fix);
  return s;
}
const calc = (o, nume) => o.calcule.find(c => c.nume === nume).linii.join('\n');

test('exemplul reparat: lista de cabluri are capetele, protecția și cifrele din corector', () => {
  const o = R.date(reparat());
  assert.equal(o.rau.length, 0);
  assert.equal(o.cabluri.length, 4);
  const c = o.cabluri[0];
  assert.deepEqual([c.nume, c.de, c.pana, c.in, c.iz, c.l], ['Cablu 1', 'Tablou 1', 'Motor 1', 50, 57, 40]);
  assert.ok(Math.abs(c.ib - 41.5) < 0.1);
  assert.equal(c.faze, 'trei faze');
  assert.equal(o.cabluri[1].faze, 'o fază');
});

test('calculele se pot reface pe hârtie', () => {
  const o = R.date(reparat());
  assert.match(calc(o, 'Motor 1'), /22 ÷ \(0,9 × 0,85\) = 28,76 kVA/);
  assert.match(calc(o, 'Motor 1'), /28,76 × 1000 ÷ \(1,732 × 400\) = 41,5 A/);
  assert.match(calc(o, 'Transformator 1'), /361 × 100 ÷ 4 = 9 kA/);
  // (41,5 + 0) × 40 × 0,85 ÷ (56 × 10) = 2,52 V din 231 V = 1,09 %
  assert.match(calc(o, 'Cablu 1'), /\(41,5 \+ 0\) × 40 × 0,85 ÷ \(56 × 10\) = 2,52 V din 231 V = 1,09 %/);
  assert.match(calc(o, 'Cablu 1'), /41,5 ≤ 50 ≤ 57, bun/);
  // fiecare cădere tipărită se potrivește cu formula tipărită
  for (const l of o.calcule.flatMap(c => c.linii).filter(l => l.startsWith('căderea pe el'))) {
    const n = l.replace(/,/g, '.').match(/\((.+) \+ (.+)\) × (.+) × (.+) ÷ \((\d+) × (.+)\) = (.+) V din/).slice(1).map(Number);
    assert.ok(Math.abs((n[0] + n[1]) * n[2] * n[3] / (n[4] * n[5]) - n[6]) < 0.05 + 0.02 * n[6], l);
  }
});

test('căderea până la consumator = suma cablurilor de pe drum', () => {
  const s = { piese: [], leg: [] };
  [['retea', { u: 400, isc: 6 }], ['intrerupator', { in: 32 }], ['cablu', { l: 30, s: 10 }], ['tablou'], ['intrerupator', { in: 32 }], ['cablu', { l: 20, s: 6 }], ['motor', { p: 11 }]].forEach(([t, c]) => {
    const p = K.piesa(s, t, 0, 0, c);
    if (s.piese.length) s.leg.push([s.piese.at(-1).id, p.id]);
    s.piese.push(p);
  });
  const o = R.date(s);
  assert.ok(Math.abs(o.cabluri[0].du + o.cabluri[1].du - o.consumatori[0].total) < 1e-9);
  assert.deepEqual(o.cabluri.map(c => [c.de, c.pana]), [['Rețea', 'Tablou 1'], ['Tablou 1', 'Motor 1']]);
});

test('materialele la fel se adună, cablurile în paralel se înmulțesc', () => {
  const s = { piese: [], leg: [] };
  const pune = (t, sus, c) => { const p = K.piesa(s, t, 0, 0, c); s.piese.push(p); if (sus) s.leg.push([sus.id, p.id]); return p; };
  const tab = pune('tablou', pune('intrerupator', pune('retea', null, { u: 400, isc: 6 }), { in: 63 }));
  for (const l of [10, 15.5]) pune('prize', pune('cablu', pune('intrerupator', tab, { ddr: '30' }), { l, s: 2.5 }));
  pune('motor', pune('cablu', pune('intrerupator', tab, { in: 50 }), { l: 20, s: 50, n: 2 }), { p: 22 });
  const m = Object.fromEntries(R.date(s).materiale.map(x => [x.nume, x.cat + ' ' + x.um]));
  assert.deepEqual(m, {
    'Tablou electric': '1 buc',
    'Întrerupător 63 A, 10 kA, trei faze': '1 buc',
    'Întrerupător 50 A, 10 kA, trei faze': '1 buc',
    'Întrerupător 16 A, 10 kA, o fază, cu diferențial 30 mA': '2 buc',
    'Cablu cupru, PVC, 50 mmp, trei faze': '40 m',
    'Cablu cupru, PVC, 2,5 mmp, o fază': '25.5 m'
  });
});

test('schema cu greșeli: raportul o spune sus; fără rețea sau cu cerc nu se face', () => {
  const h = R.html(R.date(K.exemplu()), OPT);
  assert.match(h, /Schema are 4 greșeli/);
  assert.ok(h.indexOf('Schema are 4') < h.indexOf('Lista de cabluri'));
  assert.match(h, /NU respectă 41,5 ≤ 100 ≤ 57/);
  assert.equal(R.date({ piese: [], leg: [] }).gata, false);
});

test('piesele nelegate apar ca lipsă, nu dispar pe ascuns', () => {
  const s = reparat();
  s.piese.push(K.piesa(s, 'motor', 0, 0));
  const o = R.date(s);
  assert.deepEqual(o.fara, ['Motor 2']);
  assert.match(R.html(o, OPT), /Lipsesc din liste.*Motor 2/);
});

test('numele scrise de om nu devin HTML; pagina nu are NaN', () => {
  const s = reparat();
  s.piese.forEach(p => { p.nume = '<img src=x onerror=1>' + p.id; });
  const h = R.html(R.date(s), { ...OPT, titlu: '<script>', autor: '"><i>' });
  assert.ok(!/<img|<script|<i>/.test(h));
  assert.ok(!/NaN|Infinity|undefined|null/.test(h));
});

test('300 de scheme la întâmplare: fiecare piesă cu curent e în listă, metrii se adună, fără NaN', () => {
  let k = 7;
  const la = n => { k = (k * 1103515245 + 12345) % 2147483648; return Math.floor(k / 65536) % n; };
  let facute = 0;
  for (let i = 0; i < 300; i++) {
    const s = { piese: [], leg: [] };
    const pune = (t, sus, c) => { const p = K.piesa(s, t, 0, 0, c); s.piese.push(p); if (sus) s.leg.push([sus.id, p.id]); return p; };
    let sus = pune('retea', null, la(2) ? { u: 400, isc: 6 } : { u: 20000, isc: 16 });
    if (sus.u > 1000) sus = pune('trafo', pune('intrerupator', sus));
    const tab = pune('tablou', pune('intrerupator', sus, { in: K.IN[la(K.IN.length)] }), { ks: 50 + la(51) });
    for (let j = 0; j <= la(5); j++) {
      const c = pune('cablu', la(5) ? pune('intrerupator', tab, { in: K.IN[la(K.IN.length)] }) : tab, { l: 1 + la(200), s: K.SECTIUNI[la(K.SECTIUNI.length)], n: 1 + la(3), mat: la(2) ? 'cu' : 'al' });
      if (la(6)) pune(['motor', 'prize', 'lumina', 'panouri', 'baterie'][la(5)], c);
    }
    const o = R.date(s);
    if (!o.gata) continue;
    facute++;
    const cabluri = s.piese.filter(p => p.tip === 'cablu');
    assert.equal(o.cabluri.length + cabluri.filter(p => o.fara.includes(p.nume)).length, cabluri.length);
    const metri = o.materiale.filter(m => m.um === 'm').reduce((a, m) => a + m.cat, 0);
    assert.equal(metri, cabluri.filter(p => !o.fara.includes(p.nume)).reduce((a, p) => a + p.l * p.n, 0));
    assert.ok(!/NaN|Infinity|undefined|null/.test(R.html(o, OPT)));
  }
  assert.ok(facute > 200, 'prea puține scheme complete: ' + facute);
});

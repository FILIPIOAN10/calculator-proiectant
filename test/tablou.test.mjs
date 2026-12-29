import test from 'node:test';
import assert from 'node:assert/strict';
import T from '../tablou.js';
import D from '../tablou-desen.js';

const aproape = (a, b, e = 0.05) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const rele = t => T.corecteaza(t).probleme.filter(p => p.nivel === 'rau');
const titluri = t => T.corecteaza(t).probleme.map(p => p.titlu);
/** Un tablou curat cu un singur circuit, de stricat în test. */
const cu = (faze, tip, cifre) => {
  const t = T.gol(faze);
  T.adauga(t, tip, cifre);
  return T.alege(t);
};
/** Apasă „Pune soluția” până nu mai e nimic de reparat. */
function repara(t) {
  for (let i = 0; i < 40; i++) {
    const p = T.corecteaza(t).probleme.find(x => x.fix);
    if (!p) return t;
    t = T.aplica(t, p.fix);
  }
  assert.fail('soluțiile se învârt în cerc: ' + titluri(t).join(' | '));
}

test('curenții, calculați de mână: plită 7,2 kW pe o fază și încărcător 11 kW pe trei', () => {
  // 7200 ÷ 230 = 31,3 A; 11000 ÷ (1,732 × 400) = 15,9 A
  aproape(T.curentul({ tip: 'plita', p: 7.2, faze: 1 }), 31.3);
  aproape(T.curentul({ tip: 'masina', p: 11, faze: 3 }), 15.88);
  // pompă 1,1 kW, cos φ 0,8: 1100 ÷ (230 × 0,8) = 5,98 A
  aproape(T.curentul({ tip: 'pompa', p: 1.1, faze: 1 }), 5.98);
});

test('căderea de tensiune, calculată de mână: 2 kW, 20 m, 2,5 mmp', () => {
  // 2 × 8,696 A × 20 m ÷ (56 × 2,5) ÷ 230 V = 1,08 %
  aproape(T.cadereCircuit({ tip: 'prize', p: 2, l: 20, faze: 1, s: 2.5 }), 1.08, 0.005);
});

test('aplicația alege corect: lumină, prize, plită, cuptor', () => {
  const ales = (tip, faze = 1) => { const c = cu(faze, tip).circuite[0]; return [c.in, c.s]; };
  assert.deepEqual(ales('lumina'), [10, 1.5]);
  assert.deepEqual(ales('prize'), [16, 2.5]);
  assert.deepEqual(ales('plita'), [32, 6]);       // 6 mmp în tub ține 38 A
  assert.deepEqual(ales('cuptor'), [16, 2.5]);    // 15,2 A
  assert.deepEqual(ales('masina', 3), [16, 2.5]); // 15,9 A pe trei faze
});

test('tablourile gata făcute, mono și trifazat, nu au nicio observație', () => {
  for (const [nume, t] of [['apartament', T.apartament()], ['casa', T.casa()]]) assert.deepEqual(titluri(t), [], nume);
  assert.equal(T.apartament().faze, 1);
  assert.equal(T.casa().faze, 3);
});

test('orice combinație făcută de aplicație trece de propriul corector', () => {
  const tipuri = Object.keys(T.TIPURI);
  let x = 7;
  const zar = n => (x = (x * 1103515245 + 12345) % 2147483648) % n;
  for (let k = 0; k < 400; k++) {
    const t = T.gol(k % 2 ? 3 : 1);
    t.loc = zar(2) ? 'casa' : 'apartament';
    t.aerian = !!zar(2);
    t.coloana.l = 1 + zar(40);
    const n = 1 + zar(k % 2 ? 14 : 8);
    for (let i = 0; i < n; i++) T.adauga(t, tipuri[zar(tipuri.length)], { l: 2 + zar(50) });
    const a = T.alege(t);
    // rămâne doar ce nu are soluție într-un tablou de casă: prea multă putere pentru 63 A sau un drum prea lung
    const r = T.corecteaza(a).probleme.filter(p => !(a.general.in === 63 && ['general', 'coloana'].includes(p.id)));
    assert.deepEqual(r.map(p => p.titlu), [], JSON.stringify(a.circuite.map(c => [c.tip, c.l])));
  }
});

test('exemplul are exact cele șase greșeli, iar soluțiile le repară pe toate', () => {
  const t = T.exemplu();
  const p = rele(t);
  assert.equal(p.length, 6);
  assert.equal(titluri(t).length, 6);
  const are = bucata => assert.ok(p.some(x => x.titlu.includes(bucata)), bucata);
  are('Prize living: prea multe');
  are('Cuptor: firul arde');
  are('Prize bucătărie: lipsește protecția la electrocutare');
  are('Prize dormitor: nulul e de la Diferențialul');
  are('Mașină de spălat: lipsește firul de pământ');
  are('Generalul e prea mic');
  assert.ok(p.every(x => x.fix && x.calcul && x.solutie));
  assert.deepEqual(titluri(repara(t)), []);
});

test('siguranță prea mică: cere una mai mare, cu tot cu firul ei', () => {
  const t = cu(1, 'plita');
  Object.assign(t.circuite[0], { in: 16, s: 2.5 });
  const [p] = rele(t);
  assert.match(p.titlu, /sare siguranța/);
  const c = T.aplica(t, p.fix).circuite[0];
  assert.deepEqual([c.in, c.s], [32, 6]);
  assert.equal(t.circuite[0].in, 16);   // tabloul vechi rămâne cum era
});

test('siguranță prea mare pentru fir: o micșorează dacă ajunge, altfel îngroașă firul', () => {
  const a = cu(1, 'prize'); a.circuite[0].in = 32;
  assert.deepEqual(rele(a)[0].fix, [{ op: 'set', ce: 'circuit', id: 'c1', camp: 'in', val: 16 }]);
  const b = cu(1, 'plita'); b.circuite[0].s = 4;   // 30 A < 32 A
  assert.deepEqual(rele(b)[0].fix, [{ op: 'set', ce: 'circuit', id: 'c1', camp: 's', val: 6 }]);
});

test('fir de 1,5 mmp la prize: nu e voie', () => {
  const t = cu(1, 'prize'); t.circuite[0].s = 1.5;
  assert.match(rele(t)[0].titlu, /mai subțire decât voie/);
});

test('diferențialul: obligatoriu la prize oriunde, la lumină doar în case', () => {
  for (const [loc, nivel] of [['casa', 'rau'], ['apartament', 'verifica']]) {
    const t = cu(1, 'lumina'); t.loc = loc; t.circuite[0].dif = 'nu'; T.curata(t);
    assert.deepEqual(T.corecteaza(t).probleme.map(p => p.nivel), [nivel], loc);
  }
  const p = cu(1, 'prize'); p.circuite[0].dif = 'nu'; T.curata(p);
  assert.equal(rele(p).length, 1);
  assert.deepEqual(titluri(repara(p)), []);
});

test('un diferențial de 300 mA nu ține loc de cel de 30 mA', () => {
  const t = cu(1, 'prize'); t.dif[0].ma = 300;
  assert.match(rele(t)[0].titlu, /nu te apără de electrocutare/);
});

test('diferențialul trebuie să ducă fie generalul, fie suma siguranțelor de după el', () => {
  const t = T.apartament();
  t.dif[0].in = 25;
  // general 25 A sau mai mult; suma siguranțelor trece de 25 A
  const m = T.masoara(t).dif[t.dif[0].id];
  assert.ok(m.nevoie > 25 === rele(t).some(p => p.titlu.includes('se poate arde')));
  t.general.in = 63; t.coloana.s = 16;
  assert.ok(rele(t).some(p => p.titlu.includes('Diferențialul 1: e prea mic')));
});

test('toată casa pe un singur diferențial: propune al doilea, cu lumina împărțită', () => {
  const t = T.apartament();
  t.circuite.forEach(c => { c.dif = 'D1'; }); T.curata(t); t.dif[0].in = 63;
  const p = T.corecteaza(t).probleme.find(x => x.titlu.includes('prea multe circuite'));
  const n = T.aplica(t, p.fix);
  assert.equal(n.dif.length, 2);
  assert.equal(new Set(n.circuite.filter(c => c.tip === 'lumina').map(c => c.dif)).size, 2);
});

test('trifazat: toate pe L1 → le împarte pe cele trei faze', () => {
  const t = T.casa();
  t.circuite.forEach(c => { if (c.faze === 1) c.faza = 1; });
  const p = T.corecteaza(t).probleme.find(x => x.id === 'faze');
  assert.match(p.titlu, /L1/);
  const inainte = Math.max(...T.masoara(t).instalat), dupa = Math.max(...T.masoara(T.aplica(t, p.fix)).instalat);
  assert.ok(dupa < inainte * 0.6);
  assert.ok(!T.corecteaza(T.aplica(t, p.fix)).probleme.some(x => x.id === 'faze'));
});

test('trecerea de la trifazat la monofazat: aparatele cer mai mult curent și corectorul prinde asta', () => {
  const t = T.schimbaFaze(T.casa(), 1);
  assert.ok(t.circuite.every(c => c.faze === 1 && c.faza === 1));
  assert.ok(rele(t).some(p => p.titlu.includes('Pompă de căldură')));   // 4 kW: 6,4 A pe trei faze, 19,3 A pe una
  assert.ok(rele(t).some(p => p.id === 'general'));
});

test('monofazat cu prea multă putere: îl trimite la trifazat, fără soluție falsă', () => {
  const t = T.gol(1);
  for (let i = 0; i < 4; i++) T.adauga(t, 'plita');
  const p = rele(T.alege(t)).find(x => x.id === 'general');
  assert.match(p.solutie, /trifazat/);
  assert.equal(p.fix, null);
});

test('siguranța de la contor: prea mică pentru casă sau mai mică decât generalul', () => {
  const t = T.apartament(); t.contor = 16;
  assert.match(rele(t).find(p => p.id === 'general').titlu, /Contorul nu ajunge/);
  const u = T.apartament(); u.general.in = 63; u.contor = 40; u.coloana.s = 10; u.dif.forEach(d => { d.in = 63; });
  const q = T.corecteaza(u).probleme;
  assert.deepEqual(q.map(p => p.titlu), ['Generalul e mai mare decât siguranța de la contor']);
});

test('panourile solare nu se adună la consum, dar cer loc în general', () => {
  const t = T.casa(), fara = T.masoara(t).consum;
  T.adauga(t, 'solar', { p: 10 });
  assert.equal(T.masoara(t).consum, fara);
  aproape(T.masoara(t).solar, 14.43);
  t.circuite.at(-1).dif = t.dif[0].id;
  assert.ok(titluri(t).some(x => x.includes('pe același diferențial cu casa')));
});

test('cutia: aparatele nu se taie pe două rânduri și corectorul vede când nu încap', () => {
  const t = T.casa();
  const { randuri } = T.asaza(t);
  randuri.forEach(r => assert.ok(r.reduce((a, b) => a + b.lat, 0) <= T.PE_RAND));
  assert.equal(randuri.flat().length, T.bucati(t).length);
  t.cutie = 12;
  const p = rele(t).find(x => x.id === 'cutie');
  assert.deepEqual(titluri(T.aplica(t, p.fix)), []);
});

test('linie pe stâlpi fără descărcător: atrage atenția; îngropată: nu', () => {
  const t = T.casa(); t.spd = false;
  assert.ok(T.corecteaza(t).probleme.some(p => p.id === 'spd'));
  t.aerian = false;
  assert.ok(!T.corecteaza(t).probleme.some(p => p.id === 'spd'));
});

test('lista de materiale se potrivește cu tabloul', () => {
  const t = T.casa(), m = T.materiale(t);
  const aparate = m.filter(x => /^Întrerupător (automat|cu diferențial)/.test(x.nume)).reduce((a, x) => a + x.cate, 0);
  assert.equal(aparate, t.circuite.length);
  const metri = m.filter(x => /pentru circuite/.test(x.nume)).reduce((a, x) => a + x.cate, 0);
  aproape(metri, t.circuite.reduce((a, c) => a + c.l, 0), 1e-6);
  assert.ok(m.some(x => /5 × .*de la contor/.test(x.nume)));
});

/* ---------- firele ---------- */
const fir = (t, a, b) => T.trageFir(t, a, b);
const scoate = (t, a, b) => T.scoateFir(t, T.cheie([a, b]));
/** Mută capătul unui fir: scoate a–x și pune b–x. */
const muta = (t, a, x, b) => fir(scoate(t, a, x), b, x);
const cPe = (t, nume) => t.circuite.find(c => c.nume === nume);
const singura = t => { const p = T.corecteaza(t).probleme; assert.equal(p.length, 1, p.map(x => x.titlu).join(' | ')); return p[0]; };

test('firele trase de aplicație ajung la fiecare șurub, cu și fără releu, mono și trifazat', () => {
  for (const baza of [T.apartament(), T.casa()]) for (const releu of [false, true]) for (const repartitor of [false, true]) {
    const t = { ...baza, releu, repartitor, cutie: 72 };
    const s = T.suruburi(t);
    T.firele(t).forEach(([a, b]) => assert.equal(s[a], s[b], a + ' – ' + b));
    assert.deepEqual(titluri(t).filter(x => !x.includes('prea multe fire')), []);
  }
});

test('orice fir scos se vede și „Pune soluția” îl pune la loc', () => {
  for (const t of [T.apartament(), T.casa()]) for (const f of T.firele(t)) {
    const r = scoate(t, ...f);
    const p = rele(r);
    assert.ok(p.length >= 1, f.join(' – '));
    assert.deepEqual(titluri(repara(r)), [], f.join(' – '));
  }
});

test('nulul de la alt diferențial: spune care sunt și de ce sare', () => {
  const t = T.apartament(), c = cPe(t, 'Prize dormitor'), alt = t.dif.find(d => d.id !== c.dif).id;
  const p = singura(muta(t, c.dif + '.j.N', c.id + '.j.N', alt + '.j.N'));
  assert.match(p.titlu, /nulul e de la Diferențialul 1, restul de la Diferențialul 2/);
  assert.match(p.deCe, /sare imediat/);
  assert.equal(p.fire.length, 1);
});

test('și faza, și nulul la alt diferențial: merge, dar lista zice altceva', () => {
  let t = T.apartament();
  const c = cPe(t, 'Prize dormitor'), alt = t.dif.find(d => d.id !== c.dif).id;
  t = muta(muta(t, c.dif + '.j.N', c.id + '.j.N', alt + '.j.N'), c.dif + '.j.L1', c.id + '.j.L', alt + '.j.L1');
  const p = singura(t);
  assert.equal(p.nivel, 'verifica');
  const n = T.aplica(t, p.fix);
  assert.equal(cPe(n, 'Prize dormitor').dif, alt);
  assert.deepEqual(titluri(n), ['Diferențialul 1: ține prea multe circuite']);   // acum are 6: observația e corectă
});

test('faza cu nulul încurcate la cablul unui aparat: o singură greșeală, nu două', () => {
  let t = T.apartament();
  const c = cPe(t, 'Cuptor').id;
  t = muta(muta(t, c + '.s.L', c + '.o.L', c + '.s.N'), c + '.s.N', c + '.o.N', c + '.s.L');
  const p = singura(t);
  assert.match(p.titlu, /Cuptor: faza și nulul sunt încurcate/);
  assert.deepEqual(titluri(T.aplica(t, p.fix)), []);
});

test('fir în plus între fază și nul: scurtcircuit; soluția îl scoate', () => {
  const t = T.apartament(), c = cPe(t, 'Cuptor').id, r = fir(t, c + '.s.L', c + '.s.N');
  assert.match(singura(r).titlu, /scurtcircuit/);
  assert.deepEqual(titluri(repara(r)), []);
});

test('ocoliri: generalul, diferențialul, siguranța', () => {
  const t = T.apartament(), c = cPe(t, 'Cuptor'), i = c.id;
  const ocolGeneral = rele(muta(t, 'general.j.L1', 'D1.s.L1', 'retea.o.L1'));
  assert.match(ocolGeneral[0].titlu, /Diferențialul 1: ocolește generalul/);
  const [ocolDif] = rele(muta(muta(t, c.dif + '.j.L1', i + '.j.L', 'general.j.L1'), c.dif + '.j.N', i + '.j.N', 'general.j.N'));
  assert.match(ocolDif.titlu, /Cuptor: ocolește Diferențialul 2/);
  assert.match(ocolDif.deCe, /nu te apără de electrocutare/);
  assert.match(singura(muta(t, i + '.s.L', i + '.o.L', c.dif + '.j.L1')).titlu, /Cuptor: ocolește siguranța/);
});

test('pământul: faza pe pământ și nulul pe pământ sunt greșeli, fiecare cu textul ei', () => {
  const t = T.apartament(), i = cPe(t, 'Cuptor').id;
  assert.match(rele(fir(t, i + '.s.L', 'bara'))[0].titlu, /faza e legată la pământ/);
  assert.match(rele(fir(t, i + '.s.N', 'bara'))[0].titlu, /nulul e legat cu pământul/);
});

test('trifazat: circuit pus pe altă fază decât scrie în listă', () => {
  const t = T.casa(), c = t.circuite.find(x => x.faze === 1 && x.dif.startsWith('D')), alta = c.faza % 3 + 1;
  const p = singura(muta(t, c.dif + '.j.L' + c.faza, c.id + '.j.L', c.dif + '.j.L' + alta));
  assert.equal(p.nivel, 'verifica');
  assert.match(p.titlu, new RegExp('e legat pe L' + alta + ', nu pe L' + c.faza));
});

test('legat de la zero: un singur mesaj scurt, apoi totul bun după „lasă-mă pe mine”', () => {
  for (const baza of [T.apartament(), T.casa()]) {
    const t = { ...baza, manual: true, puse: [], scoase: [] };
    assert.equal(T.firele(t).length, 0);
    const p = singura(t);
    assert.match(p.titlu, /șuruburi nelegate/);
    assert.deepEqual(titluri(T.aplica(t, p.fix)), []);
  }
});

test('legat de mână din aproape în aproape (siguranță la siguranță) e bun', () => {
  let t = T.apartament();
  const [a, b] = t.circuite.filter(c => c.dif === 'D1');
  for (const k of ['L', 'N']) t = muta(t, 'D1.j.' + (k === 'L' ? 'L1' : 'N'), b.id + '.j.' + k, a.id + '.j.' + k);
  assert.deepEqual(titluri(t), []);
});

test('firele tale rămân când adaugi sau ștergi alt circuit', () => {
  let t = T.apartament();
  const i = cPe(t, 'Cuptor').id;
  t = scoate(t, i + '.o.PE', 'bara');
  T.adauga(t, 'boiler');
  assert.ok(titluri(t).includes('Cuptor: lipsește firul de pământ'));
  t.circuite = t.circuite.filter(c => c.id !== i);
  assert.ok(!titluri(t).some(x => x.includes('pământ')));
});

test('trei plecări dintr-un singur șurub: propune repartitor', () => {
  const t = T.casa(); t.repartitor = false;
  const p = T.corecteaza(t).probleme.find(x => x.titlu.includes('prea multe fire'));
  assert.equal(p.nivel, 'verifica');
  assert.deepEqual(titluri(T.aplica(t, p.fix)), []);
});

test('de pe o fază pe trei și înapoi: firele se trag din nou, fără fire rătăcite', () => {
  let t = T.apartament();
  t = scoate(t, 'general.j.L1', 'D1.s.L1');
  for (const n of [3, 1]) {
    t = T.schimbaFaze(t, n);
    assert.deepEqual(T.corecteaza(t).probleme.filter(p => p.fire.length || p.suruburi.length), []);
  }
});

test('desenul: fiecare șurub are locul lui, iar numele scris de om nu devine cod', () => {
  for (const t of [T.apartament(), T.casa(), T.exemplu(), T.gol(1), T.gol(3), { ...T.casa(), releu: true, cutie: 24 }]) {
    const d = D.deseneaza(t, {});
    assert.deepEqual(Object.keys(T.suruburi(t)).filter(x => x !== 'bara' && !d.loc[x]), []);
    assert.equal(d.drumuri.length, T.firele(t).length);
    assert.ok(!/NaN|undefined/.test(d.svg));
  }
  const t = T.apartament(); t.circuite[0].nume = '<img src=x>';
  assert.ok(!D.deseneaza(t, {}).svg.includes('<img'));
});

test('desenul: două fire diferite nu merg unul peste altul prin același canal', () => {
  const { unde, cate } = D.culoare({ a: [0, 100], b: [50, 200], c: [120, 300], d: [400, 500] });
  assert.notEqual(unde.a, unde.b);
  assert.notEqual(unde.b, unde.c);
  assert.equal(cate, 2);
});

test('tablou gol: nicio problemă inventată', () => {
  const r = T.corecteaza(T.gol(1));
  assert.ok(r.gol);
  assert.equal(r.probleme.length, 0);
});

/* Regulile tabloului electric de casă, monofazat sau trifazat. Funcții pure: merg și în browser, și în Node (teste).
   Un tablou = { faze, loc, aerian, contor, ks, general: {in}, coloana: {l, s}, spd, cutie, dif: [{id, in, ma, tip}], circuite: [...] }.
   Un circuit = { id, tip, nume, p (kW), l (m), faze (1 sau 3), faza (1, 2, 3), in (A), s (mmp), dif }.
   dif = id-ul unui diferențial comun, 'propriu' (întrerupătorul lui are și diferențial) sau 'nu'.
   Firele: vezi „firele dintre aparate” mai jos.

   Surse:
   - I7-2011, cu modificările din 2023 (Monitorul Oficial 512): articolul e scris la fiecare regulă
   - curenții admisibili: IEC 60364-5-52, tabelele B.52.2 și B.52.4 (broșura Top Cable), modul B2 = cablu în tub, în perete
   Unde regula e obicei de meserie și nu normativ, textul o spune. */
(function (root) {
  'use strict';

  var UF = 230, UL = 400, SQRT3 = Math.sqrt(3), GAMMA = 56;   // GAMMA pentru cupru, ca în calc.js
  var SECTIUNI = [1.5, 2.5, 4, 6, 10, 16, 25, 35];
  var IZ = {
    1: [16.5, 23, 30, 38, 52, 69, 90, 111],   // B.52.2: PVC, cupru, două fire încărcate
    3: [15, 20, 27, 34, 46, 62, 80, 99]       // B.52.4: PVC, cupru, trei fire încărcate
  };
  var IN = [6, 10, 13, 16, 20, 25, 32, 40, 50, 63];
  var IN_DIF = [25, 40, 63, 80, 100];
  var CUTII = [12, 24, 36, 48, 60, 72];
  var PE_RAND = 12, PE_DIF = 5, LIBER = 0.2;   // obiceiuri de meserie, nu cifre din normativ

  /* priza = aparatul stă în priză (fir de minimum 2,5 mmp); tri = poate fi și pe trei faze. */
  var TIPURI = {
    lumina: { nume: 'Lumină', p: 0.5, l: 20, minIn: 10 },
    prize: { nume: 'Prize', p: 2, l: 20, priza: true, minIn: 16 },
    plita: { nume: 'Plită electrică', p: 7.2, l: 10, tri: true, minIn: 16 },
    cuptor: { nume: 'Cuptor', p: 3.5, l: 10, priza: true, minIn: 16 },
    spalat: { nume: 'Mașină de spălat', p: 2.2, l: 12, priza: true, minIn: 16 },
    vase: { nume: 'Mașină de vase', p: 2, l: 10, priza: true, minIn: 16 },
    boiler: { nume: 'Boiler', p: 2, l: 12, tri: true, minIn: 16 },
    aer: { nume: 'Aer condiționat', p: 1.5, cos: 0.9, l: 15, priza: true, minIn: 16 },
    centrala: { nume: 'Centrală', p: 0.2, l: 12, priza: true, minIn: 16 },
    pompa: { nume: 'Pompă de apă', p: 1.1, cos: 0.8, l: 25, tri: true, minIn: 10 },
    caldura: { nume: 'Pompă de căldură', p: 4, cos: 0.9, l: 15, tri: true, faze: 3, minIn: 16 },
    masina: { nume: 'Mașină electrică', p: 7.4, p3: 11, l: 15, tri: true, faze: 3, minIn: 16 },
    solar: { nume: 'Panouri solare', p: 5, l: 15, tri: true, faze: 3, minIn: 16 },
    altul: { nume: 'Alt aparat', p: 1, l: 15, tri: true, minIn: 10 }
  };

  function primul(lista, x) {
    for (var i = 0; i < lista.length; i++) if (lista[i] >= x - 1e-9) return lista[i];
    return null;
  }
  function f(x, d) {
    if (d === undefined) d = Math.abs(x) < 100 ? 1 : 0;
    var p = Math.pow(10, d);
    return String(Math.round(x * p) / p).replace('.', ',');
  }
  function copie(t) { return JSON.parse(JSON.stringify(t)); }
  function maxim(a) { return a.length ? Math.max.apply(null, a) : 0; }

  function iz(faze, s) { return IZ[faze][SECTIUNI.indexOf(s)] || 0; }
  /** Cel mai subțire fir permis care ține curentul cerut. */
  function firPentru(faze, curent, minim) {
    for (var i = 0; i < SECTIUNI.length; i++) if (SECTIUNI[i] >= minim && IZ[faze][i] >= curent - 1e-9) return SECTIUNI[i];
    return null;
  }
  function cosFi(c) { return TIPURI[c.tip].cos || 1; }
  function curentul(c) { return c.faze === 3 ? c.p * 1000 / (SQRT3 * UL * cosFi(c)) : c.p * 1000 / (UF * cosFi(c)); }
  function firMinim(c) { return TIPURI[c.tip].priza ? 2.5 : 1.5; }   // I7, anexa 5.32
  function limita(c) { return c.tip === 'lumina' ? 3 : 5; }          // I7, art. 5.2.5.1
  function cadereCircuit(c, s) {
    var k = c.faze === 3 ? SQRT3 / UL : 2 / UF;
    return k * curentul(c) * c.l * cosFi(c) / (GAMMA * (s || c.s)) * 100;
  }
  function numeDif(t, id) {
    for (var i = 0; i < t.dif.length; i++) if (t.dif[i].id === id) return 'Diferențialul ' + (i + 1);
    return '';
  }

  /* ---------- cifrele tabloului ---------- */
  /** Curenții instalați pe L1, L2, L3 (la monofazat, totul pe prima). Panourile solare se țin separat: dau curent, nu iau. */
  function peFaze(t, circuite) {
    var v = [0, 0, 0];
    circuite.forEach(function (c) {
      if (c.tip === 'solar') return;
      var i = curentul(c);
      if (c.faze === 3) { v[0] += i; v[1] += i; v[2] += i; } else v[t.faze === 3 ? c.faza - 1 : 0] += i;
    });
    return v;
  }
  function cadereColoana(t, m, s) {
    var g = GAMMA * (s || t.coloana.s), a = m.cerut;
    if (t.faze === 1) return 2 * m.ig * t.coloana.l / g / UF * 100;
    var nul = Math.sqrt(Math.max(0, a[0] * a[0] + a[1] * a[1] + a[2] * a[2] - a[0] * a[1] - a[1] * a[2] - a[2] * a[0]));
    return (m.ig + nul) * t.coloana.l / g / UF * 100;   // faza cea mai încărcată, plus drumul de întoarcere pe nul
  }
  function masoara(t) {
    var m = { c: {}, dif: {}, instalat: peFaze(t, t.circuite) };
    var ks = t.ks / 100, consum = t.circuite.filter(function (c) { return c.tip !== 'solar'; });
    m.pi = consum.reduce(function (a, c) { return a + c.p; }, 0);
    m.pa = m.pi * ks;
    m.cerut = m.instalat.map(function (i) { return i * ks; });
    m.mare = maxim(consum.map(curentul));                        // cel mai mare consumator singur
    m.consum = Math.max(maxim(m.cerut), m.mare);
    m.solar = maxim(t.circuite.filter(function (c) { return c.tip === 'solar'; }).map(curentul));
    m.ig = Math.max(m.consum, m.solar);
    m.duColoana = cadereColoana(t, m);
    t.circuite.forEach(function (c) {
      var du = cadereCircuit(c);
      m.c[c.id] = { ib: curentul(c), iz: iz(c.faze, c.s), du: du, total: du + (c.tip === 'solar' ? 0 : m.duColoana), lim: limita(c) };
    });
    t.dif.forEach(function (d) {
      var ale = t.circuite.filter(function (c) { return c.dif === d.id; });
      m.dif[d.id] = { circuite: ale, nevoie: nevoieDif(t, ale) };
    });
    m.module = bucati(t).reduce(function (a, b) { return a + b.lat; }, 0);
    m.randuri = asaza(t).randuri.length;
    return m;
  }
  /** Diferențialul comun nu se apără singur la prea mult curent: trebuie să ducă fie tot ce lasă generalul, fie toate întrerupătoarele de după el. */
  function nevoieDif(t, ale) {
    var v = [0, 0, 0], solar = 0;
    ale.forEach(function (c) { if (c.faze === 3) { v[0] += c.in; v[1] += c.in; v[2] += c.in; } else v[t.faze === 3 ? c.faza - 1 : 0] += c.in; });
    t.circuite.forEach(function (c) { if (c.tip === 'solar') solar = Math.max(solar, c.in); });
    return Math.min(t.general.in + solar, maxim(v));
  }

  /* ---------- ce intră în cutie ---------- */
  /** Aparatele, în ordinea de pe șină, cu lățimea în module de 18 mm. */
  function bucati(t) {
    var r = [], tri = t.faze === 3;
    r.push({ fel: 'general', id: 'general', lat: tri ? 4 : 2, scris: 'C' + t.general.in, nume: 'Întrerupător general' });
    if (t.releu) r.push({ fel: 'releu', id: 'releu', lat: tri ? 4 : 2, scris: '230V', nume: 'Releu de tensiune' });
    if (t.repartitor) r.push({ fel: 'rep', id: 'rep', lat: tri ? 4 : 2, scris: '', nume: 'Repartitor' });
    if (t.spd) r.push({ fel: 'spd', id: 'spd', lat: tri ? 4 : 2, scris: 'T2', nume: 'Descărcător' });
    function circuit(c, grup) {
      var propriu = c.dif === 'propriu', nr = t.circuite.indexOf(c) + 1;
      r.push({ fel: propriu ? 'combinat' : 'intrerupator', id: c.id, nr: nr, grup: grup, lat: c.faze === 3 ? 4 : propriu ? 2 : 1, scris: 'C' + c.in, nume: c.nume });
    }
    t.dif.forEach(function (d, i) {
      r.push({ fel: 'dif', id: d.id, grup: d.id, lat: tri ? 4 : 2, scris: d.in + 'A', nume: 'Diferențial ' + (i + 1), ma: d.ma });
      t.circuite.forEach(function (c) { if (c.dif === d.id) circuit(c, d.id); });
    });
    t.circuite.forEach(function (c) { if (c.dif === 'propriu' || c.dif === 'nu') circuit(c, null); });
    return r;
  }
  /** Pune aparatele pe rânduri de 12 locuri. Un diferențial începe rând nou dacă încape așa cu tot cu circuitele lui. */
  function asaza(t) {
    var b = bucati(t);
    function pune(peGrupuri) {
      var randuri = [[]], ocupat = 0;
      b.forEach(function (x, i) {
        var cere = x.lat;
        if (peGrupuri && x.fel === 'dif') for (var k = i + 1; k < b.length && b[k].grup === x.grup; k++) cere += b[k].lat;
        if (ocupat && ocupat + (cere <= PE_RAND ? cere : x.lat) > PE_RAND) { randuri.push([]); ocupat = 0; }
        randuri[randuri.length - 1].push(x);
        ocupat += x.lat;
      });
      return randuri;
    }
    var frumos = pune(true), strans = pune(false), are = Math.round(t.cutie / PE_RAND);
    var r = frumos.length <= are ? frumos : strans;
    return { randuri: r, are: are };
  }
  function cutiePentru(t) {
    for (var i = 0; i < CUTII.length; i++) {
      var q = copie(t); q.cutie = CUTII[i];
      var loc = bucati(q).reduce(function (a, b) { return a + b.lat; }, 0);
      if (asaza(q).randuri.length <= CUTII[i] / PE_RAND && CUTII[i] - loc >= CUTII[i] * LIBER) return CUTII[i];
    }
    return null;
  }

  /* ---------- firele dintre aparate ----------
     Un șurub are numele „aparat.loc.fir”: loc = s (sus), j (jos), o (capătul cablului care pleacă în casă); fir = L1, L2, L3, N, PE sau L.
     Curentul intră pe sus în general și în diferențiale și iese pe jos; la siguranțe intră pe jos (pieptene) și iese pe sus.
     t.manual = false: firele sunt cele trase de aplicație, minus t.scoase, plus t.puse. t.manual = true: doar cele din t.puse. */
  function faze(n) { return n === 3 ? ['L1', 'L2', 'L3'] : ['L1']; }
  function legatDirect(t) { return t.circuite.filter(function (c) { return c.dif === 'nu' || c.dif === 'propriu'; }); }
  function plecari(t) { return (t.spd ? 1 : 0) + t.dif.length + legatDirect(t).length; }
  /** Fiecare șurub, cu „nodul” de care trebuie să țină. Un fir e bun când leagă două șuruburi din același nod. */
  function suruburi(t) {
    var r = {}, lin = faze(t.faze).concat('N'), dupa = t.releu ? 'releu' : 'general';
    function pune(id, nod) { r[id] = nod; }
    lin.forEach(function (k) {
      pune('retea.o.' + k, 'retea.' + k); pune('general.s.' + k, 'retea.' + k); pune('general.j.' + k, 'general.' + k);
      if (t.releu) { pune('releu.s.' + k, 'general.' + k); pune('releu.j.' + k, 'releu.' + k); }
      if (t.repartitor) { pune('rep.s.' + k, dupa + '.' + k); pune('rep.j.' + k, dupa + '.' + k); }
      if (t.spd) pune('spd.s.' + k, dupa + '.' + k);
      t.dif.forEach(function (d) { pune(d.id + '.s.' + k, dupa + '.' + k); pune(d.id + '.j.' + k, d.id + '.' + k); });
    });
    pune('retea.o.PE', 'PE'); pune('bara', 'PE');
    if (t.spd) pune('spd.j.PE', 'PE');
    t.circuite.forEach(function (c) {
      var de = t.dif.some(function (d) { return d.id === c.dif; }) ? c.dif : dupa;
      (c.faze === 3 ? lin : ['L', 'N']).forEach(function (k) {
        pune(c.id + '.j.' + k, de + '.' + (k === 'L' ? 'L' + (t.faze === 3 ? c.faza : 1) : k));
        pune(c.id + '.s.' + k, c.id + '.' + k); pune(c.id + '.o.' + k, c.id + '.' + k);
      });
      pune(c.id + '.o.PE', 'PE');
    });
    return r;
  }
  /** Șurubul din care primește curent un nod. */
  function izvor(nod) {
    if (nod === 'PE') return 'bara';
    var p = nod.split('.');
    return p[0] + (p[0] === 'retea' ? '.o.' : p[0].charAt(0) === 'c' ? '.s.' : '.j.') + p[1];
  }
  function cheie(f) { return f[0] < f[1] ? f[0] + '|' + f[1] : f[1] + '|' + f[0]; }
  /** Firele corecte, scrise [de unde, până unde]. */
  function fireleBune(t) {
    var s = suruburi(t), r = [];
    Object.keys(s).forEach(function (id) {
      var de = izvor(s[id]), p = id.split('.');
      if (de === id) return;
      if (t.repartitor && p[0] !== 'rep' && s['rep.j.' + p[2]] === s[id]) de = 'rep.' + (p[1] === 'j' ? 'j' : 's') + '.' + p[2];
      else if (t.repartitor && p[1] === 'j' && p[0].charAt(0) === 'c' && s[id].split('.')[0] === (t.releu ? 'releu' : 'general')) de = 'rep.j.' + s[id].split('.')[1];
      if (p[0] === 'rep' && p[1] === 's') return;   // sus și jos sunt legate în interiorul repartitorului
      r.push([de, id]);
    });
    return r;
  }
  function firele(t) {
    var s = suruburi(t), vazut = {}, scoase = {};
    (t.scoase || []).forEach(function (k) { scoase[k] = true; });
    return (t.manual ? [] : fireleBune(t).filter(function (f) { return !scoase[cheie(f)]; })).concat(t.puse || []).filter(function (f) {
      var k = cheie(f);
      if (vazut[k] || !s[f[0]] || !s[f[1]] || f[0] === f[1]) return false;
      return (vazut[k] = true);
    });
  }
  /** Ține minte exact firele date, ca diferență față de cele trase de aplicație. */
  function scrieFire(t, lista) {
    if (t.manual) { t.puse = lista; t.scoase = []; return t; }
    var bune = {}, are = {};
    fireleBune(t).forEach(function (f) { bune[cheie(f)] = true; });
    lista.forEach(function (f) { are[cheie(f)] = true; });
    t.scoase = Object.keys(bune).filter(function (k) { return !are[k]; });
    t.puse = lista.filter(function (f) { return !bune[cheie(f)]; });
    return t;
  }
  function trageFir(vechi, a, b) { var t = copie(vechi); return scrieFire(t, firele(t).concat([[a, b]])); }
  function scoateFir(vechi, k) { var t = copie(vechi); return scrieFire(t, firele(t).filter(function (f) { return cheie(f) !== k; })); }

  /** Greșelile din fire: întâi firele care leagă ce nu trebuie, apoi șuruburile rămase nelegate. */
  function verificaFire(t, pune) {
    var s = suruburi(t), lista = firele(t), bune = fireleBune(t), tata = {};
    function cap(x) { while (tata[x] !== x) x = tata[x] = tata[tata[x]]; return x; }
    Object.keys(s).forEach(function (id) { tata[id] = id; });
    if (t.repartitor) faze(t.faze).concat('N').forEach(function (k) { tata[cap('rep.s.' + k)] = cap('rep.j.' + k); });
    var gresite = [];
    lista.forEach(function (f) { if (s[f[0]] === s[f[1]]) tata[cap(f[0])] = cap(f[1]); else gresite.push(f); });
    function areCurent(id) { return cap(id) === cap(izvor(s[id])); }
    function circuit(id) { var x = id.split('.')[0]; return t.circuite.filter(function (c) { return c.id === x; })[0]; }
    function nume(id) {
      var c = circuit(id), x = id.split('.')[0];
      return c ? c.nume : x === 'bara' ? 'Bara de pământ' : x === 'retea' ? 'Cablul de la contor' : x === 'general' ? 'Generalul' : x === 'releu' ? 'Releul de tensiune' : x === 'rep' ? 'Repartitorul' : x === 'spd' ? 'Descărcătorul' : numeDif(t, x);
    }
    function fir(nod) { var k = nod === 'PE' ? 'PE' : nod.split('.')[1]; return k === 'N' || k === 'PE' ? k : 'L'; }
    function loc(nod) { return nod.split('.')[0]; }

    /* fire care leagă ce nu trebuie, strânse pe aparat și pe fel de greșeală */
    var grupe = {}, ordine = [];
    gresite.forEach(function (f) {
      var a = f[0], b = f[1];
      // b = capătul care primește: cel fără alt fir bun, iar la egalitate circuitul
      if ((areCurent(b) && !areCurent(a)) || (areCurent(a) === areCurent(b) && circuit(a) && !circuit(b))) { a = f[1]; b = f[0]; }
      var na = s[a], nb = s[b], fa = fir(na), fb = fir(nb), scurt = areCurent(a) && areCurent(b), fel;
      if (fa !== fb) fel = fa === 'PE' || fb === 'PE' ? (fa === 'L' || fb === 'L' ? 'faza-pamant' : 'nul-pamant') : scurt ? 'scurt' : 'inversate';
      else if (loc(na) === loc(nb)) fel = scurt ? 'faze-scurt' : 'alta-faza';
      else if (loc(na) === 'retea' || loc(nb) === 'retea') fel = 'ocol-general';
      else if (circuit(na) && circuit(nb)) fel = 'doua-circuite';
      else if (circuit(na) || circuit(nb)) fel = 'ocol-siguranta';
      else if (loc(na).charAt(0) === 'D' && loc(nb).charAt(0) === 'D') fel = 'alt-dif';
      else if (loc(na).charAt(0) === 'D' || loc(nb).charAt(0) === 'D') fel = 'ocol-dif';
      else fel = 'ocol-releu';
      var k = b.split('.')[0] + '/' + fel;
      if (!grupe[k]) { grupe[k] = { fel: fel, a: a, b: b, fire: [] }; ordine.push(k); }
      grupe[k].fire.push({ f: f, a: a, b: b });
    });
    ordine.forEach(function (k) {
      var g = grupe[k], id = g.b.split('.')[0], n = nume(g.b), alt = nume(g.a), nivel = 'rau', titlu, deCe, sol = 'Mută firul la locul lui.', fix;
      var ce = g.fire.map(function (x) { return fir(s[x.b]); }), numai = ce.every(function (x) { return x === ce[0]; }) ? ce[0] : '', c = circuit(g.b);
      fix = [{ op: 'fire', scoate: g.fire.map(function (x) { return cheie(x.f); }), pune: bune.filter(function (f) {
        return g.fire.some(function (x) { return (f[1] === x.b && !areCurent(x.b)) || (f[1] === x.a && !areCurent(x.a)); });
      }) }];
      var difA = loc(s[g.a]), difB = loc(s[g.b]);
      if (g.fel === 'faza-pamant') { titlu = n + ': faza e legată la pământ'; deCe = 'Carcasele metalice din casă pot ajunge sub tensiune. Te poți electrocuta.'; }
      else if (g.fel === 'nul-pamant') { titlu = n + ': nulul e legat cu pământul'; deCe = 'După tabloul principal, nulul și pământul nu se mai ating. Altfel diferențialul sare degeaba sau nu mai sare când trebuie.'; }
      else if (g.fel === 'scurt') { titlu = n + ': scurtcircuit, faza e legată direct cu nulul'; deCe = 'Când dai drumul la curent, sare totul cu scânteie.'; sol = 'Scoate firul acesta.'; }
      else if (g.fel === 'inversate') { titlu = n + ': faza și nulul sunt încurcate'; deCe = 'Siguranța 1P+N măsoară curentul doar pe fază. Cu firele inversate poate să nu vadă un defect.'; sol = 'Pune faza (maro) la L și nulul (albastru) la N.'; }
      else if (g.fel === 'faze-scurt') { titlu = n + ': două faze legate între ele'; deCe = 'Între două faze sunt 400 V. E scurtcircuit.'; sol = 'Scoate firul acesta.'; }
      else if (g.fel === 'alta-faza') {
        nivel = 'verifica';
        var pe = s[g.a].split('.')[1], vrut = s[g.b].split('.')[1];
        titlu = n + ': e legat pe ' + pe + ', nu pe ' + vrut; deCe = c && c.faze === 1 ? 'În listă ai ales ' + vrut + '. Încărcarea fazelor se calculează după listă.' : 'Fazele sunt schimbate între ele. Un motor pe trei faze se poate învârti invers.';
        sol = 'Mută firul pe ' + vrut + '.';
      }
      else if (g.fel === 'ocol-general') { titlu = n + ': ocolește generalul'; deCe = 'Rămâne sub tensiune și când oprești generalul. Cine lucrează la tablou nu se așteaptă.'; sol = 'Ia curentul de după general.'; }
      else if (g.fel === 'ocol-releu') { nivel = 'verifica'; titlu = n + ': ocolește releul de tensiune'; deCe = 'Partea asta nu mai e apărată când tensiunea crește prea mult.'; sol = 'Ia curentul de după releu.'; }
      else if (g.fel === 'ocol-siguranta') { titlu = n + ': ocolește siguranța'; deCe = 'La un scurtcircuit nu e nimic care să oprească la timp curentul. Firul arde.'; sol = 'Cablul circuitului se leagă sus, la ieșirea siguranței lui.'; }
      else if (g.fel === 'doua-circuite') { titlu = n + ' și ' + alt + ': două circuite legate între ele'; deCe = 'Oprești o siguranță și firul rămâne sub tensiune prin cealaltă.'; sol = 'Scoate firul dintre ele.'; }
      else if (g.fel === 'alt-dif' || g.fel === 'ocol-dif') {
        var cu = difA.charAt(0) === 'D' ? difA : difB, tot = !numai;
        if (g.fel === 'alt-dif' && tot && c) {
          nivel = 'verifica'; titlu = n + ': e legat la ' + numeDif(t, difA) + ', nu la ' + numeDif(t, difB); deCe = 'Merge și așa, dar în listă scrie altceva.'; sol = 'Pun în listă ' + numeDif(t, difA) + '.';
          fix = [{ op: 'set', ce: 'circuit', id: c.id, camp: 'dif', val: difA }];
        } else if (g.fel === 'alt-dif') {
          titlu = n + ': ' + (numai === 'N' ? 'nulul' : 'faza') + ' e de la ' + numeDif(t, difA) + ', restul de la ' + numeDif(t, difB); deCe = 'Diferențialul compară curentul de pe fază cu cel de pe nul. Dacă vin din locuri diferite, sare imediat ce pornești ceva.';
          sol = 'Leagă și faza, și nulul la ' + numeDif(t, difB) + '.';
        } else {
          titlu = n + ': ' + (numai === 'N' ? 'nulul ocolește ' : numai === 'L' ? 'faza ocolește ' : 'ocolește ') + numeDif(t, cu); deCe = tot ? 'Diferențialul nu vede circuitul, deci nu te apără de electrocutare.' : 'Diferențialul vede curent doar pe un fir și sare imediat ce pornești ceva.';
          sol = 'Leagă faza și nulul după ' + numeDif(t, cu) + '.';
        }
      }
      var p = pune(nivel, id, titlu, deCe, g.fire.map(function (x) { return 'fir: ' + numeSurub(t, x.a) + ' → ' + numeSurub(t, x.b); }).join('\n') + (g.fel === 'nul-pamant' ? '\nI7, art. 4.1.4.1.11, modificat în 2023: diferențialul se pune doar unde nulul și pământul sunt separate (TN-S)' : ''), sol, fix);
      p.fire = g.fire.map(function (x) { return cheie(x.f); });
    });

    /* șuruburi la care nu ajunge nimic */
    var atinse = {}, lipsa = {}, cine = [];
    gresite.forEach(function (f) { atinse[f[0]] = atinse[f[1]] = true; });
    Object.keys(s).forEach(function (id) {
      if (atinse[id] || areCurent(id) || /^rep\.s/.test(id)) return;
      var p = id.split('.'), k = p[0] + '/' + (p[0].charAt(0) === 'c' ? (p[2] === 'PE' ? 'PE' : p[1]) : '');
      if (!lipsa[k]) { lipsa[k] = []; cine.push(k); }
      lipsa[k].push(id);
    });
    function repar(ids) { return [{ op: 'fire', scoate: [], pune: bune.filter(function (f) { return ids.indexOf(f[1]) >= 0; }) }]; }
    if (cine.length > 6) {
      var toate = cine.reduce(function (a, k) { return a.concat(lipsa[k]); }, []);
      var p = pune('rau', '', 'Mai ai ' + toate.length + (toate.length % 100 >= 20 || toate.length % 100 === 0 ? ' de' : '') + ' șuruburi nelegate', 'Apeși un șurub, apoi șurubul unde duci firul. Începe de la cablul de la contor.', toate.slice(0, 40).map(function (x) { return numeSurub(t, x); }).join('\n') + (toate.length > 40 ? '\n…' : ''), 'Leagă-le tu sau lasă-mă pe mine.', repar(toate));
      p.suruburi = toate;
    } else cine.forEach(function (k) {
      var ids = lipsa[k], n = nume(ids[0]), fel = k.split('/')[1], ce = ids.map(function (x) { var q = x.split('.')[2]; return q === 'N' ? 'nulul' : q === 'PE' ? 'pământul' : q === 'L' || t.faze === 1 ? 'faza' : q; });
      var titlu = fel === 'PE' ? n + ': lipsește firul de pământ' : fel === 'o' ? n + ': cablul nu e legat la siguranță' : n + ': nu e legat';
      var p = pune('rau', ids[0].split('.')[0] === 'bara' ? '' : ids[0].split('.')[0], titlu,
        fel === 'PE' ? 'Dacă se strică aparatul, carcasa lui poate rămâne sub tensiune, iar diferențialul sare abia când pune cineva mâna.' : 'Lipsește ' + ce.join(' și ') + '. Partea asta nu merge.',
        ids.map(function (x) { return 'nelegat: ' + numeSurub(t, x); }).join('\n') + (fel === 'PE' ? '\nprizele de 230 V au contact de protecție (I7, art. 5.4.8)' : ''), fel === 'PE' ? 'Trage firul galben-verde până la bara de pământ.' : 'Trage firul care lipsește.', repar(ids));
      p.suruburi = ids;
    });

    /* prea multe fire într-un șurub: pieptenele, repartitorul și bara sunt făcute pentru multe */
    var cate = {};
    lista.forEach(function (f) { f.forEach(function (x) { cate[x] = (cate[x] || 0) + 1; }); });
    var pline = Object.keys(cate).filter(function (x) { return cate[x] > 2 && !/^(rep|bara|D\d+\.j|c\d+\.j|retea)/.test(x); });
    if (pline.length) {
      pune('verifica', pline[0].split('.')[0], nume(pline[0]) + ': prea multe fire într-un șurub', 'Un șurub strânge bine cel mult două fire. Restul se slăbesc și se încălzesc.', pline.map(function (x) { return numeSurub(t, x) + ': ' + cate[x] + ' fire'; }).join('\n') + '\nobicei de meserie; numărul exact e în fișa aparatului',
        t.repartitor ? 'Mută firele pe repartitor.' : 'Pune un repartitor după ' + (t.releu ? 'releu' : 'general') + '.', t.repartitor ? null : [set('tablou', '', 'repartitor', true)]);
    }
  }
  function set(ce, id, camp, val) { return { op: 'set', ce: ce, id: id, camp: camp, val: val }; }
  /** „Cuptor, jos, N” — cum îi spun unui șurub în mesaje. */
  function numeSurub(t, id) {
    if (id === 'bara') return 'bara de pământ';
    var p = id.split('.'), c = t.circuite.filter(function (x) { return x.id === p[0]; })[0];
    var fir = p[2] === 'N' ? 'nul (N)' : p[2] === 'PE' ? 'pământ (PE)' : p[2] === 'L' || t.faze === 1 ? 'fază (L)' : p[2];
    var ap = p[0] === 'retea' ? 'cablul de la contor' : p[0] === 'general' ? 'general' : p[0] === 'releu' ? 'releul de tensiune' : p[0] === 'rep' ? 'repartitor' : p[0] === 'spd' ? 'descărcător' : c ? (p[1] === 'o' ? 'cablul spre ' + c.nume : 'siguranța ' + c.nume) : numeDif(t, p[0]).toLowerCase();
    return ap + (p[1] === 's' ? ', sus' : p[1] === 'j' ? ', jos' : '') + ', ' + fir;
  }

  /* ---------- alegerea făcută de aplicație ---------- */
  function idNou(lista, litera) {
    var max = 0;
    lista.forEach(function (x) { max = Math.max(max, Number(x.id.slice(1)) || 0); });
    return litera + (max + 1);
  }
  function numeNou(t, nume) {
    var luate = t.circuite.map(function (c) { return c.nume; }), n = 2;
    if (luate.indexOf(nume) < 0) return nume;
    while (luate.indexOf(nume + ' ' + n) >= 0) n++;
    return nume + ' ' + n;
  }
  function potriveste(c) {   // întrerupătorul și firul potrivite pentru putere
    c.in = primul(IN, Math.max(curentul(c), TIPURI[c.tip].minIn)) || 63;
    c.s = firPentru(c.faze, c.in, firMinim(c)) || 35;
  }
  function fazaLibera(t) {
    var v = peFaze(t, t.circuite);
    return v.indexOf(Math.min(v[0], v[1], v[2])) + 1;
  }
  function difNou(t) {
    var d = { id: idNou(t.dif, 'D'), in: 40, ma: 30, tip: 'A' };
    t.dif.push(d);
    return d;
  }
  /** Adaugă un circuit cu valori potrivite pentru el; restul tabloului rămâne cum l-ai lăsat. */
  function adauga(t, tip, cifre) {
    var q = TIPURI[tip], faze = t.faze === 3 && q.faze === 3 ? 3 : 1;
    var c = { id: idNou(t.circuite, 'c'), tip: tip, nume: numeNou(t, q.nume), p: faze === 3 && q.p3 ? q.p3 : q.p, l: q.l, faze: faze, faza: t.faze === 3 ? fazaLibera(t) : 1 };
    Object.keys(cifre || {}).forEach(function (k) { c[k] = cifre[k]; });
    potriveste(c);
    if (cifre && cifre.in) c.in = cifre.in;
    if (cifre && cifre.s) c.s = cifre.s;
    if (!c.dif) {
      if (tip === 'solar') c.dif = 'nu';
      else if (tip === 'masina' || c.faze === 3 || c.in > 32) c.dif = 'propriu';
      else {
        var liber = t.dif.filter(function (d) { return t.circuite.filter(function (x) { return x.dif === d.id; }).length < PE_DIF; })[0];
        c.dif = (liber || difNou(t)).id;
      }
    }
    t.circuite.push(c);
    return c;
  }
  function curata(t) {
    t.dif = t.dif.filter(function (d) { return t.circuite.some(function (c) { return c.dif === d.id; }); });
    return t;
  }
  function echilibreaza(t) {
    if (t.faze !== 3) return t;
    var mono = t.circuite.filter(function (c) { return c.faze === 1; });
    var v = peFaze(t, t.circuite.filter(function (c) { return c.faze === 3; }));
    mono.slice().sort(function (a, b) { return curentul(b) - curentul(a); }).forEach(function (c) {
      var k = v.indexOf(Math.min(v[0], v[1], v[2]));
      c.faza = k + 1;
      if (c.tip !== 'solar') v[k] += curentul(c);
    });
    return t;
  }
  function imparte(t, id, n) {
    var i = t.circuite.map(function (c) { return c.id; }).indexOf(id), c = t.circuite[i];
    c.p = Math.round(c.p / n * 100) / 100;
    for (var k = 1; k < n; k++) {
      var b = copie(c);
      b.id = idNou(t.circuite, 'c'); b.nume = numeNou(t, c.nume.replace(/ \d+$/, ''));
      if (t.faze === 3 && b.faze === 1) b.faza = (c.faza - 1 + k) % 3 + 1;
      t.circuite.splice(i + k, 0, b);
    }
    return t;
  }
  function marimeDif(t, id) {
    var ale = t.circuite.filter(function (c) { return c.dif === id; });
    return primul(IN_DIF, nevoieDif(t, ale)) || 100;
  }
  function generalPentru(t) {
    var m = masoara(t), ramura = maxim(t.circuite.map(function (c) { return c.in; }));
    var x = Math.max(primul(IN, m.ig) || 63, primul(IN, ramura + 1) || 63);
    return t.contor ? Math.max(Math.min(x, t.contor), 6) : x;
  }
  /** Face tot tabloul: păstrează ce aparate ai, puterile și lungimile, alege restul. */
  function alege(vechi) {
    var t = copie(vechi);
    t.circuite.slice().forEach(function (c) {
      if (c.tip === 'prize' && c.p > 2) imparte(t, c.id, Math.ceil(c.p / 2));
      if (c.tip === 'lumina' && c.p > 3) imparte(t, c.id, Math.ceil(c.p / 3));
    });
    t.circuite.forEach(function (c) { if (t.faze === 1) { c.faze = 1; c.faza = 1; } potriveste(c); });
    echilibreaza(t);
    var comune = t.circuite.filter(function (c) {
      c.dif = c.tip === 'solar' ? 'nu' : c.tip === 'masina' || c.faze === 3 || c.in > 32 ? 'propriu' : '';
      return !c.dif;
    });
    t.dif = [];
    var n = comune.length < 4 ? Math.min(1, comune.length) : Math.max(2, Math.ceil(comune.length / PE_DIF));
    for (var i = 0; i < n; i++) difNou(t);
    // întâi lumina, pe rând: dacă sare un diferențial, să nu rămână toată casa pe întuneric
    comune.slice().sort(function (a, b) { return (b.tip === 'lumina') - (a.tip === 'lumina'); }).forEach(function (c, k) { c.dif = t.dif[k % n].id; });
    t.general.in = generalPentru(t);
    t.coloana.s = firPentru(t.faze, t.contor || t.general.in, 4) || 35;
    var m = masoara(t);
    while (cadereColoana(t, m) > 1 && t.coloana.s < 35) t.coloana.s = SECTIUNI[SECTIUNI.indexOf(t.coloana.s) + 1];
    var col = cadereColoana(t, m);
    t.circuite.forEach(function (c) {
      while (cadereCircuit(c) + (c.tip === 'solar' ? 0 : col) > limita(c) && c.s < 35) c.s = SECTIUNI[SECTIUNI.indexOf(c.s) + 1];
    });
    t.dif.forEach(function (d) { d.in = marimeDif(t, d.id); });
    if (t.aerian) t.spd = true;
    t.repartitor = plecari(t) > 2;
    t.cutie = cutiePentru(t) || 72;
    t.manual = false; t.scoase = []; t.puse = [];   // firele le trage aplicația
    return t;
  }

  /* ---------- corectorul ---------- */
  function corecteaza(t) {
    var m = masoara(t), probleme = [];
    function pune(nivel, id, titlu, deCe, calcul, solutie, fix) {
      var p = { nivel: nivel, id: id, titlu: titlu, deCe: deCe, calcul: calcul || '', solutie: solutie || '', fix: fix || null, fire: [], suruburi: [] };
      probleme.push(p);
      return p;
    }
    function gata() {
      var stare = {}, fire = {}, sur = {};
      probleme = probleme.filter(function (p) { return p.nivel === 'rau'; }).concat(probleme.filter(function (p) { return p.nivel !== 'rau'; }));
      probleme.forEach(function (p, i) { p.nr = i + 1; if (p.id && !stare[p.id]) stare[p.id] = { nivel: p.nivel, nr: p.nr }; p.fire.forEach(function (k) { fire[k] = p.nivel; }); p.suruburi.forEach(function (k) { sur[k] = true; }); });
      return { probleme: probleme, stare: stare, fire: fire, suruburi: sur, masuri: m, gol: !t.circuite.length };
    }
    if (!t.circuite.length) return gata();
    var firCupru = ' mmp, cupru în tub';

    t.circuite.forEach(function (c) {
      var q = TIPURI[c.tip], x = m.c[c.id], bun = primul(IN, x.ib), min = firMinim(c), id = c.id;
      var calculIb = f(c.p, 2) + ' kW × 1000 ÷ (' + (c.faze === 3 ? '1,732 × 400' : '230') + (cosFi(c) < 1 ? ' × ' + f(cosFi(c), 2) : '') + ') = ' + f(x.ib) + ' A';

      /* prea mult pe un circuit */
      if (c.tip === 'prize' && c.p > 2) {
        var n = Math.ceil(c.p / 2);
        pune('rau', id, c.nume + ': prea multe pe un singur circuit', 'Un circuit de prize se face pentru 2 kW. Tu ai pus ' + f(c.p, 2) + ' kW.', f(c.p, 2) + ' kW > 2 kW (I7, art. 5.4.7)',
          'Fă ' + n + ' circuite de prize.', [{ op: 'imparte', id: id, n: n }]);
      }
      if (c.tip === 'lumina' && c.p > 3) {
        pune('verifica', id, c.nume + ': multe becuri pe un circuit', 'Normativul recomandă cel mult 3 kW pe un circuit de lumină. Tu ai ' + f(c.p, 2) + ' kW.', f(c.p, 2) + ' kW > 3 kW (I7, art. 5.4.5)',
          'Împarte lumina în ' + Math.ceil(c.p / 3) + ' circuite.', [{ op: 'imparte', id: id, n: Math.ceil(c.p / 3) }]);
      }

      /* întrerupătorul și firul */
      var stricat = false;
      if (c.in < x.ib) {
        stricat = true;
        var s1 = bun && firPentru(c.faze, bun, Math.max(min, c.s)), fix1 = bun && s1 ? [set('circuit', id, 'in', bun)] : null;
        if (fix1 && s1 !== c.s) fix1.push(set('circuit', id, 's', s1));
        pune('rau', id, c.nume + ': sare siguranța, e prea mică', 'Aparatul trage ' + f(x.ib) + ' A, iar siguranța e de ' + c.in + ' A. Sare deși nu e niciun defect.',
          calculIb + '\nregula: curentul aparatului ≤ amperii siguranței (I7, art. 4.3.2.1.3)\n' + f(x.ib) + ' A > ' + c.in + ' A',
          fix1 ? 'Pune siguranță de ' + bun + ' A' + (s1 !== c.s ? ' și fir de ' + f(s1) + ' mmp' : '') + '.' : c.faze === 1 ? 'E prea mult pentru o singură fază: alege un aparat pe trei faze sau împarte puterea.' : 'Trece de ce încape într-un tablou de casă.', fix1);
      }
      if (c.s < min) {
        var s0 = firPentru(c.faze, c.in, min) || min;
        pune('rau', id, c.nume + ': firul e mai subțire decât voie', 'La prize firul trebuie să aibă cel puțin 2,5 mmp. Tu ai ' + f(c.s) + ' mmp.', f(c.s) + ' mmp < 2,5 mmp (I7, anexa 5.32)', 'Pune fir de ' + f(s0) + ' mmp.', [set('circuit', id, 's', s0)]);
      } else if (!stricat && c.in > x.iz) {
        var mic = primul(IN, Math.max(x.ib, q.minIn)), fir = firPentru(c.faze, c.in, min);
        var ajungeMic = mic && mic <= x.iz;
        pune('rau', id, c.nume + ': firul arde înainte să sară siguranța', 'Firul de ' + f(c.s) + ' mmp ține ' + f(x.iz) + ' A, dar siguranța lasă să treacă ' + c.in + ' A.',
          'regula: amperii siguranței ≤ amperii pe care îi ține firul (I7, art. 4.3.2.1.3)\n' + c.in + ' A > ' + f(x.iz) + ' A\n' + f(c.s) + firCupru + ': ' + f(x.iz) + ' A (IEC 60364-5-52, tabelul ' + (c.faze === 3 ? 'B.52.4' : 'B.52.2') + ', B2)',
          ajungeMic ? 'Pune siguranță de ' + mic + ' A. Ajunge: aparatul trage ' + f(x.ib) + ' A.' : fir ? 'Pune fir de ' + f(fir) + ' mmp.' : 'Împarte puterea pe mai multe circuite.',
          ajungeMic ? [set('circuit', id, 'in', mic)] : fir ? [set('circuit', id, 's', fir)] : null);
      } else if (q.priza && c.in > 16 && !stricat) {
        pune('verifica', id, c.nume + ': prizele obișnuite țin 16 A', 'Siguranța de ' + c.in + ' A lasă mai mult curent decât ține o priză de casă.', 'priză obișnuită: 16 A < ' + c.in + ' A',
          x.ib <= 16 ? 'Pune siguranță de 16 A.' : 'Leagă aparatul direct la cablu, fără priză.', x.ib <= 16 ? [set('circuit', id, 'in', 16)] : null);
      }

      /* tensiunea pierdută pe drum */
      if (x.total > x.lim) {
        var col = x.total - x.du, sBun = SECTIUNI.filter(function (s) { return s > c.s && cadereCircuit(c, s) + col <= x.lim; })[0];
        pune(c.tip === 'solar' ? 'verifica' : 'rau', id, c.nume + ': se pierde prea multă tensiune pe drum',
          'Pe ' + f(c.l) + ' m de fir se pierd ' + f(x.total) + ' %. Voie: ' + x.lim + ' %. ' + (c.tip === 'solar' ? 'Invertorul se poate opri singur la soare puternic.' : c.tip === 'lumina' ? 'Becurile luminează mai slab.' : 'Aparatul merge prost.'),
          'cablul de la contor: ' + f(col, 2) + ' %\nfirul circuitului: ' + (c.faze === 3 ? '1,732' : '2') + ' × ' + f(x.ib) + ' A × ' + f(c.l) + ' m ÷ (56 × ' + f(c.s) + ' mmp × ' + (c.faze === 3 ? UL : UF) + ' V) = ' + f(x.du, 2) + ' %\ntotal ' + f(x.total, 2) + ' % > ' + x.lim + ' % (I7, art. 5.2.5.1)',
          sBun ? 'Pune fir de ' + f(sBun) + ' mmp.' : 'Scurtează drumul sau îngroașă cablul de la contor.', sBun ? [set('circuit', id, 's', sBun)] : null);
      }

      /* protecția la electrocutare */
      var d = t.dif.filter(function (y) { return y.id === c.dif; })[0], fara = c.dif === 'nu';
      if (c.tip === 'solar') {
        if (d) pune('verifica', id, c.nume + ': pe același diferențial cu casa', 'Când diferențialul sare, se oprește și invertorul, iar invertorul îl poate face să sară degeaba. Unele invertoare cer un diferențial special, de tip B.', 'I7, art. 7.11.7 și 7.11.8',
          'Leagă-l direct după general și caută în cartea invertorului ce diferențial cere.', [set('circuit', id, 'dif', 'nu')]);
      } else if (fara) {
        var laFix = c.tip === 'masina' || c.faze === 3 || c.in > 32 ? [set('circuit', id, 'dif', 'propriu')] : [{ op: 'pe-dif', id: id }];
        if (c.in > 32) {
          pune('verifica', id, c.nume + ': fără diferențial', 'Peste 32 A normativul nu-l cere de fiecare dată, dar într-o casă e bine să fie.', 'I7, art. 4.1.5.2.1: obligatoriu până la 32 A', 'Pune un întrerupător cu diferențial de 30 mA.', laFix);
        } else if (c.tip === 'lumina' && t.loc !== 'casa') {
          pune('verifica', id, c.nume + ': lumină fără diferențial', 'La o casă pentru o familie e obligatoriu. La apartament normativul nu-l cere, dar te apără.', 'I7, art. 4.1.5.2.1, modificat în 2023', 'Pune lumina pe un diferențial de 30 mA.', laFix);
        } else {
          pune('rau', id, c.nume + ': lipsește protecția la electrocutare', 'Dacă atingi un fir sub tensiune, siguranța obișnuită nu sare. Diferențialul de 30 mA sare imediat.',
            (c.tip === 'lumina' ? 'lumina din casele pentru o familie' : 'prize și aparate până la 32 A') + ' → diferențial de cel mult 30 mA (I7, art. 4.1.5.2.1, modificat în 2023)', 'Pune circuitul pe un diferențial de 30 mA.', laFix);
        }
      } else if (c.tip === 'masina' && d) {
        pune('verifica', id, c.nume + ': vrea diferențialul ei', 'Încărcătorul poate strica protecția celorlalte circuite de pe același diferențial.', 'regula vine din standardul SR HD 60364-7-722, nu din I7', 'Pune-i întrerupător cu diferențial propriu. În cartea încărcătorului scrie ce tip cere.', [set('circuit', id, 'dif', 'propriu')]);
      }
    });

    /* --- diferențialele comune --- */
    t.dif.forEach(function (d) {
      var x = m.dif[d.id], nume = numeDif(t, d.id), n = x.circuite.length, treb = primul(IN_DIF, x.nevoie);
      if (!n) return;
      if (d.ma > 30) {
        pune('rau', d.id, nume + ': nu te apără de electrocutare', 'La ' + d.ma + ' mA sare prea târziu pentru un om. Cel de 300 mA e doar contra incendiului.', d.ma + ' mA > 30 mA (I7, art. 4.1.5.2.1)', 'Pune unul de 30 mA.', [set('dif', d.id, 'ma', 30)]);
      }
      if (d.in < x.nevoie) {
        pune('rau', d.id, nume + ': e prea mic și se poate arde', 'Diferențialul nu sare la prea mult curent, deci trebuie să ducă tot ce pot lăsa siguranțele. Aici pot trece ' + f(x.nevoie) + ' A, iar el ține ' + d.in + ' A.',
          'cel mai mic dintre: generalul și suma siguranțelor de după el' + (t.faze === 3 ? ', pe faza cea mai încărcată' : '') + ' = ' + f(x.nevoie) + ' A > ' + d.in + ' A',
          treb ? 'Pune unul de ' + treb + ' A.' : 'Împarte circuitele pe mai multe diferențiale.', treb ? [set('dif', d.id, 'in', treb)] : null);
      }
      if (d.tip === 'AC') {
        pune('verifica', d.id, nume + ': tipul AC e cel vechi', 'Mașinile de spălat, plitele cu inducție și alte aparate cu electronică pot avea defecte pe care tipul AC nu le simte.', 'tipurile AC și A sunt descrise în I7, art. 4.1.5.2.5; alegerea tipului A e recomandare', 'Pune unul de tip A.', [set('dif', d.id, 'tip', 'A')]);
      }
      if (n > PE_DIF || (t.dif.length === 1 && n >= 4)) {
        var luate = [], lum = x.circuite.filter(function (c) { return c.tip === 'lumina'; }), rest = x.circuite.filter(function (c) { return c.tip !== 'lumina'; });
        lum.concat(rest).forEach(function (c, i) { if (i % 2) luate.push(c.id); });
        pune('verifica', d.id, nume + ': ține prea multe circuite', 'La un singur defect rămâi fără ' + n + ' circuite deodată' + (n === t.circuite.length ? ', adică fără nimic în casă' : '') + '.', 'obicei de meserie, nu regulă din normativ: cel puțin două diferențiale și cel mult ' + PE_DIF + ' circuite pe fiecare',
          'Mută jumătate din circuite pe un diferențial nou.', [{ op: 'dif-nou', circuite: luate }]);
      }
    });

    /* --- generalul și cablul de la contor --- */
    var g = t.general.in, bunG = primul(IN, m.ig), ramura = maxim(t.circuite.map(function (c) { return c.in; }));
    function coloanaPentru(amperi) {
      var s = firPentru(t.faze, t.contor || amperi, Math.max(4, t.coloana.s));
      return s && s !== t.coloana.s ? [set('coloana', '', 's', s)] : [];
    }
    var calculIg = 'puteri adunate: ' + f(m.pi, 2) + ' kW; merg deodată ' + t.ks + ' %' +
      (t.faze === 3 ? '\nL1 ' + f(m.cerut[0]) + ' A, L2 ' + f(m.cerut[1]) + ' A, L3 ' + f(m.cerut[2]) + ' A' : '') + '\ncurentul cerut = ' + f(m.ig) + ' A';
    if (t.contor && m.ig > t.contor) {
      pune('rau', 'general', 'Contorul nu ajunge pentru toată casa', 'Casa cere ' + f(m.ig) + ' A, iar siguranța de la contor e de ' + t.contor + ' A. Rămâi fără curent când merg mai multe deodată.', calculIg + ' > ' + t.contor + ' A',
        'Cere putere mai mare la distribuitor' + (t.faze === 1 ? ' (eventual trifazat)' : '') + ' sau nu porni toate aparatele deodată.');
    } else if (g < m.ig) {
      pune('rau', 'general', 'Generalul e prea mic, sare singur', 'Casa cere ' + f(m.ig) + ' A, iar generalul e de ' + g + ' A.', calculIg + ' > ' + g + ' A (I7, art. 4.3.2.1.3)',
        bunG ? 'Pune general de ' + bunG + ' A.' : t.faze === 1 ? 'E prea mult pentru monofazat: treci la tablou trifazat.' : 'Trece de ce încape într-un tablou de casă.', bunG ? [set('general', '', 'in', bunG)].concat(coloanaPentru(bunG)) : null);
    } else if (t.contor && g > t.contor) {
      pune('verifica', 'general', 'Generalul e mai mare decât siguranța de la contor', 'La prea mult curent sare cea de la contor, unde poate nu ajungi.', g + ' A > ' + t.contor + ' A', 'Pune general de ' + t.contor + ' A.', IN.indexOf(t.contor) >= 0 ? [set('general', '', 'in', t.contor)] : null);
    } else if (g <= ramura && !(t.contor && g >= t.contor)) {
      var sus = primul(IN, ramura + 1);
      if (sus && t.contor) sus = Math.min(sus, t.contor);
      pune('verifica', 'general', 'Generalul poate sări înaintea siguranței circuitului', 'Ai un circuit de ' + ramura + ' A, iar generalul e tot de ' + g + ' A. La un defect rămâne toată casa fără curent.', 'obicei de meserie: generalul e mai mare decât orice circuit; ' + g + ' A ≤ ' + ramura + ' A',
        sus > g ? 'Pune general de ' + sus + ' A.' : 'Micșorează circuitul cel mare.', sus > g ? [set('general', '', 'in', sus)].concat(coloanaPentru(sus)) : null);
    }
    var prot = t.contor || g, izc = iz(t.faze, t.coloana.s);
    if (t.coloana.s < 4) {
      pune('rau', 'coloana', 'Cablul de la contor e mai subțire decât voie', 'De la contor la tablou firul trebuie să aibă cel puțin 4 mmp.', f(t.coloana.s) + ' mmp < 4 mmp (I7, anexa 5.32)', 'Pune ' + f(firPentru(t.faze, prot, 4) || 35) + ' mmp.', [set('coloana', '', 's', firPentru(t.faze, prot, 4) || 35)]);
    } else if (prot > izc) {
      var sc = firPentru(t.faze, prot, 4);
      pune('rau', 'coloana', 'Cablul de la contor e prea subțire', 'Ține ' + f(izc) + ' A, dar ' + (t.contor ? 'siguranța de la contor' : 'generalul') + ' lasă să treacă ' + prot + ' A. Se încinge.',
        prot + ' A > ' + f(izc) + ' A (I7, art. 4.3.2.1.3)\n' + f(t.coloana.s) + firCupru + ': ' + f(izc) + ' A (IEC 60364-5-52)' + (t.contor ? '' : '\nam presupus la contor aceeași siguranță ca generalul'), sc ? 'Pune cablu de ' + f(sc) + ' mmp.' : 'Trebuie un cablu mai gros decât știe aplicația.', sc ? [set('coloana', '', 's', sc)] : null);
    }

    /* --- fazele --- */
    if (t.faze === 3) {
      var ideal = echilibreaza(copie(t)), acum = maxim(m.instalat), poate = maxim(peFaze(ideal, ideal.circuite));
      if (acum > 0 && poate <= acum * 0.8) {
        var plina = m.instalat.indexOf(acum) + 1;
        pune('verifica', 'faze', 'Prea multe pe faza L' + plina, 'Celelalte faze stau aproape degeaba, iar generalul sare din cauza lui L' + plina + '.',
          'acum: L1 ' + f(m.instalat[0]) + ' A, L2 ' + f(m.instalat[1]) + ' A, L3 ' + f(m.instalat[2]) + ' A\nse poate: cel mult ' + f(poate) + ' A pe fază\nîncărcare cât mai echilibrată: I7, art. 3.1.5.8', 'Împarte aparatele pe cele trei faze.', [{ op: 'echilibreaza' }]);
      }
    }

    verificaFire(t, pune);

    /* --- supratensiunile și cutia --- */
    if (!t.spd && t.aerian) {
      pune('verifica', 'spd', 'Lipsește descărcătorul', 'Curentul vine pe stâlpi. Un trăsnet căzut pe linie îți poate arde televizorul, centrala și restul electronicelor.', 'I7, art. 4.4.2.3: nu e necesar doar când rețeaua e toată îngropată', 'Pune un descărcător de tip 2, imediat după general.', [set('tablou', '', 'spd', true)]);
    }
    var maiMare = cutiePentru(t), liber = t.cutie - m.module;
    if (m.randuri > t.cutie / PE_RAND) {
      pune('rau', 'cutie', 'Nu încap toate în cutie', 'Aparatele ocupă ' + m.module + ' locuri, iar cutia are ' + t.cutie + '.', m.module + ' module pe ' + m.randuri + ' rânduri de câte ' + PE_RAND, maiMare ? 'Pune o cutie de ' + maiMare + ' locuri.' : 'Împarte casa pe două tablouri.', maiMare ? [set('tablou', '', 'cutie', maiMare)] : null);
    } else if (liber < t.cutie * LIBER && maiMare && maiMare > t.cutie) {
      pune('verifica', 'cutie', 'Cutia e aproape plină', 'Mai ai ' + liber + (liber === 1 ? ' loc liber' : ' locuri libere') + ' din ' + t.cutie + '. Când adaugi ceva, trebuie schimbată.', 'obicei de meserie: cam o cincime liberă', 'Pune o cutie de ' + maiMare + ' locuri.', [set('tablou', '', 'cutie', maiMare)]);
    }
    return gata();
  }

  /** Pune soluția; întoarce un tablou nou, cel vechi rămâne neschimbat. */
  function aplica(vechi, fix) {
    var t = copie(vechi);
    fix.forEach(function (z) {
      if (z.op === 'set') {
        var x = z.ce === 'tablou' ? t : z.ce === 'general' ? t.general : z.ce === 'coloana' ? t.coloana :
          (z.ce === 'dif' ? t.dif : t.circuite).filter(function (q) { return q.id === z.id; })[0];
        x[z.camp] = z.val;
      } else if (z.op === 'fire') scrieFire(t, firele(t).filter(function (f) { return z.scoate.indexOf(cheie(f)) < 0; }).concat(z.pune));
      else if (z.op === 'imparte') imparte(t, z.id, z.n);
      else if (z.op === 'echilibreaza') echilibreaza(t);
      else if (z.op === 'pe-dif' || z.op === 'dif-nou') {
        var ids = z.op === 'pe-dif' ? [z.id] : z.circuite, d = null;
        if (z.op === 'pe-dif') d = t.dif.filter(function (y) { return y.ma <= 30 && t.circuite.filter(function (c) { return c.dif === y.id; }).length < PE_DIF; })[0];
        var nou = !d;
        if (nou) d = difNou(t);
        t.circuite.forEach(function (c) { if (ids.indexOf(c.id) >= 0) c.dif = d.id; });
        d.in = nou ? marimeDif(t, d.id) : Math.max(d.in, marimeDif(t, d.id));
      }
    });
    return curata(t);
  }
  /** Trece tot tabloul pe o fază sau pe trei. Siguranțele rămân cum erau: corectorul spune ce nu mai merge. */
  function schimbaFaze(vechi, faze) {
    var t = copie(vechi);
    t.faze = faze;
    t.manual = false; t.scoase = []; t.puse = [];   // la alt număr de faze, firele se trag din nou
    t.circuite.forEach(function (c) {
      if (faze === 1) { c.faze = 1; c.faza = 1; } else if (TIPURI[c.tip].faze === 3) c.faze = 3;
    });
    return faze === 3 ? echilibreaza(t) : t;
  }

  /* ---------- lista de materiale ---------- */
  function materiale(t) {
    var r = [], fir = {}, buc = {};
    function pune(nume, cate, unitate) { r.push({ nume: nume, cate: cate, unitate: unitate }); }
    var poli = t.faze === 3 ? '3P+N' : '1P+N', p4 = t.faze === 3 ? '4P' : '2P';
    pune('Cutie pentru tablou, ' + t.cutie + ' locuri (' + t.cutie / PE_RAND + (t.cutie === PE_RAND ? ' rând' : ' rânduri') + '), cu bară de pământ', 1, 'buc');
    pune('Întrerupător general C' + t.general.in + ', ' + p4 + ', 6 kA', 1, 'buc');
    if (t.releu) pune('Releu de tensiune, ' + (t.faze === 3 ? 'trifazat' : 'monofazat') + ', cel puțin ' + t.general.in + ' A', 1, 'buc');
    if (t.repartitor) pune('Repartitor pe șină, ' + (t.faze === 3 ? '4 poli' : '2 poli') + ', cel puțin ' + t.general.in + ' A', 1, 'buc');
    if (t.spd) pune('Descărcător de supratensiuni tip 2, ' + poli, 1, 'buc');
    function numara(k) { buc[k] = (buc[k] || 0) + 1; }
    t.dif.forEach(function (d) { numara('Diferențial ' + d.in + ' A, ' + d.ma + ' mA, tip ' + d.tip + ', ' + p4); });
    t.circuite.forEach(function (c) {
      var pol = c.faze === 3 ? '3P+N' : '1P+N';
      numara(c.dif === 'propriu' ? 'Întrerupător cu diferențial C' + c.in + ', 30 mA, tip A, ' + pol + ', 6 kA' : 'Întrerupător automat C' + c.in + ', ' + pol + ', 6 kA');
      var k = (c.faze === 3 ? 5 : 3) + ' × ' + f(c.s);
      fir[k] = (fir[k] || 0) + c.l;
    });
    Object.keys(buc).forEach(function (k) { pune(k, buc[k], 'buc'); });
    if (t.dif.length) pune('Pieptene fază + nul, câte unul după fiecare diferențial', t.dif.length, 'buc');
    var kc = (t.faze === 3 ? 5 : 3) + ' × ' + f(t.coloana.s);
    pune('Cablu de cupru ' + kc + ' mmp, de la contor la tablou', t.coloana.l, 'm');
    Object.keys(fir).sort(function (a, b) { return parseFloat(a.split('× ')[1].replace(',', '.')) - parseFloat(b.split('× ')[1].replace(',', '.')) || (a < b ? -1 : 1); })
      .forEach(function (k) { pune('Cablu de cupru ' + k + ' mmp, pentru circuite', Math.round(fir[k] * 10) / 10, 'm'); });
    return r;
  }

  /* ---------- tablourile gata făcute ---------- */
  function gol(faze) {
    return { faze: faze || 1, loc: faze === 3 ? 'casa' : 'apartament', aerian: faze === 3, contor: null, ks: 60, general: { in: faze === 3 ? 25 : 40 }, coloana: { l: 10, s: faze === 3 ? 6 : 10 }, spd: faze === 3, releu: false, repartitor: faze === 3, cutie: 24, dif: [], circuite: [], manual: false, scoase: [], puse: [] };
  }
  function din(faze, lista) {
    var t = gol(faze);
    lista.forEach(function (x) { adauga(t, x[0], x[1] ? { nume: x[1] } : null); });
    return alege(t);
  }
  function apartament() {
    return din(1, [['lumina', 'Lumină camere'], ['lumina', 'Lumină bucătărie și baie'], ['prize', 'Prize living'], ['prize', 'Prize dormitor'], ['prize', 'Prize bucătărie'], ['cuptor'], ['spalat'], ['aer'], ['centrala']]);
  }
  function casa() {
    return din(3, [['lumina', 'Lumină parter'], ['lumina', 'Lumină etaj'], ['lumina', 'Lumină curte'], ['prize', 'Prize living'], ['prize', 'Prize dormitoare'], ['prize', 'Prize bucătărie'], ['plita'], ['cuptor'], ['spalat'], ['vase'], ['aer'], ['pompa'], ['caldura']]);
  }
  /** Tabloul de pornire al corectorului. Are șase greșeli puse intenționat, patru la aparate și două la fire. */
  function exemplu() {
    var t = apartament(), dupa = {};
    t.circuite.forEach(function (c) { dupa[c.nume] = c; });
    dupa['Prize living'].p = 3.5;               // 1: prea mult pe un circuit
    dupa['Cuptor'].in = 32;                     // 2: siguranță prea mare pentru fir
    dupa['Prize bucătărie'].dif = 'nu';         // 3: fără protecție la electrocutare
    t.general.in = 16;                          // 4: general prea mic
    t.repartitor = true;
    var bun = dupa['Prize dormitor'], celalalt = t.dif.filter(function (d) { return d.id !== bun.dif; })[0].id;
    t = scoateFir(t, cheie([bun.dif + '.j.N', bun.id + '.j.N']));
    t = trageFir(t, celalalt + '.j.N', bun.id + '.j.N');                       // 5: nulul de la alt diferențial
    t = scoateFir(t, cheie([dupa['Mașină de spălat'].id + '.o.PE', 'bara']));   // 6: fără fir de pământ
    return t;
  }

  var Tablou = {
    SECTIUNI: SECTIUNI, IN: IN, IN_DIF: IN_DIF, CUTII: CUTII, PE_RAND: PE_RAND, TIPURI: TIPURI, iz: iz, f: f,
    curentul: curentul, cadereCircuit: cadereCircuit, masoara: masoara, bucati: bucati, asaza: asaza, numeDif: numeDif,
    adauga: adauga, alege: alege, corecteaza: corecteaza, aplica: aplica, schimbaFaze: schimbaFaze, curata: curata, difNou: difNou, marimeDif: marimeDif,
    suruburi: suruburi, fireleBune: fireleBune, firele: firele, trageFir: trageFir, scoateFir: scoateFir, cheie: cheie, numeSurub: numeSurub,
    materiale: materiale, gol: gol, apartament: apartament, casa: casa, exemplu: exemplu
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Tablou;
  else root.Tablou = Tablou;
})(this);

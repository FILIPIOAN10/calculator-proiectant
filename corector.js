/* Regulile corectorului de scheme. Funcții pure: merg și în browser, și în Node (teste).
   O schemă = { piese: [{ id, tip, nume, x, y, ...cifre }], leg: [[idA, idB], ...] }.
   Schema se citește ca un arbore care pornește din rețea: rețea → transformator → tablou → consumatori.

   Surse:
   - I7-2011, cu modificările din 2023 (Monitorul Oficial 512): articolele sunt scrise la fiecare regulă
   - curenții admisibili: IEC 60364-5-52, tabelele B.52.2–B.52.5 (broșura Top Cable), modurile C și D2 */
(function (root) {
  'use strict';

  var SQRT3 = Math.sqrt(3);
  var SECTIUNI = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];
  var IN = [6, 10, 13, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000];
  var ICU = [4.5, 6, 10, 15, 25, 36, 50, 65, 100];
  var KVA = [63, 100, 160, 250, 400, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150];
  var GAMMA = { cu: 56, al: 34 };   // aceleași ca în calc.js

  /* Curentul admisibil (A) pentru un cablu singur; aer 30 °C, pământ 20 °C.
     Cheia: izolație-material-fire încărcate (2 = monofazat, 3 = trifazat)-pozare. null = tabelul nu are valoare. */
  var IZ = {
    'pvc-cu-2-perete': [19.5, 27, 36, 46, 63, 85, 112, 138, 168, 213, 258, 299, 344, 392, 461, 530],
    'pvc-cu-2-pamant': [22, 28, 38, 48, 64, 83, 110, 132, 156, 192, 230, 261, 293, 331, 382, 427],
    'pvc-al-2-perete': [null, 21, 28, 36, 49, 66, 83, 103, 125, 160, 195, 226, 261, 298, 352, 406],
    'pvc-al-2-pamant': [null, null, null, null, null, 63, 82, 98, 117, 145, 173, 200, 224, 255, 298, 336],
    'xlpe-cu-2-perete': [24, 33, 45, 58, 80, 107, 138, 171, 209, 269, 328, 382, 441, 506, 599, 693],
    'xlpe-cu-2-pamant': [27, 35, 46, 58, 77, 100, 129, 155, 183, 225, 270, 306, 343, 387, 448, 502],
    'xlpe-al-2-perete': [null, 26, 35, 45, 62, 84, 101, 126, 154, 198, 241, 280, 324, 371, 439, 508],
    'xlpe-al-2-pamant': [null, null, null, null, null, 76, 98, 117, 139, 170, 204, 233, 261, 296, 343, 386],
    'pvc-cu-3-perete': [17.5, 24, 32, 41, 57, 76, 96, 119, 144, 184, 223, 259, 299, 341, 403, 464],
    'pvc-cu-3-pamant': [19, 24, 33, 41, 54, 70, 92, 110, 130, 162, 193, 220, 246, 278, 320, 359],
    'pvc-al-3-perete': [null, 18.5, 25, 32, 44, 59, 73, 90, 110, 140, 170, 197, 227, 259, 305, 351],
    'pvc-al-3-pamant': [null, null, null, null, null, 53, 69, 83, 99, 122, 148, 169, 189, 214, 250, 282],
    'xlpe-cu-3-perete': [22, 30, 40, 52, 71, 96, 119, 147, 179, 229, 278, 322, 371, 424, 500, 576],
    'xlpe-cu-3-pamant': [23, 30, 39, 49, 65, 84, 107, 129, 153, 188, 226, 257, 287, 324, 375, 419],
    'xlpe-al-3-perete': [null, 24, 32, 41, 57, 76, 90, 112, 136, 174, 211, 245, 283, 323, 382, 440],
    'xlpe-al-3-pamant': [null, null, null, null, null, 64, 82, 98, 117, 144, 172, 197, 220, 250, 290, 326]
  };

  /* Piesele, cu cifrele de pornire. */
  var TIPURI = {
    retea: { nume: 'Rețea', def: { u: 20000, isc: 16 } },
    trafo: { nume: 'Transformator', def: { s: 250, uk: 4, uJt: 400 } },
    intrerupator: { nume: 'Întrerupător', def: { in: 16, icu: 10, ddr: 'nu' } },
    cablu: { nume: 'Cablu', def: { l: 20, s: 2.5, mat: 'cu', izo: 'pvc', poz: 'perete', n: 1 } },
    tablou: { nume: 'Tablou', def: { ks: 100 } },
    motor: { nume: 'Motor', def: { p: 11, cos: 0.85, rand: 0.9 } },
    prize: { nume: 'Prize', def: { p: 2, cos: 1 } },
    lumina: { nume: 'Lumină', def: { p: 1, cos: 1 } },
    panouri: { nume: 'Panouri', def: { p: 30 } },
    baterie: { nume: 'Baterie', def: { p: 30 } }
  };
  var CONSUMATOR = { motor: 1, prize: 1, lumina: 1, panouri: 1, baterie: 1 };
  var MONO = { prize: 1, lumina: 1 };
  var NOD = { retea: 1, trafo: 1, tablou: 1 };   // de aici pleacă circuite separate

  function primul(lista, x) {
    for (var i = 0; i < lista.length; i++) if (lista[i] >= x - 1e-9) return lista[i];
    return null;
  }
  function f(x, d) {
    if (d === undefined) d = Math.abs(x) < 10 ? 1 : 0;
    var p = Math.pow(10, d);
    return String(Math.round(x * p) / p).replace('.', ',');
  }

  /** Curentul admisibil al cablului (A), cu tot cu cablurile în paralel; null dacă tabelul nu are valoare. */
  function iz(c, mono, s, n) {
    var rand = IZ[c.izo + '-' + c.mat + '-' + (mono ? 2 : 3) + '-' + c.poz];
    var v = rand ? rand[SECTIUNI.indexOf(s === undefined ? c.s : s)] : null;
    return v ? v * (n === undefined ? c.n : n) : null;
  }

  /** Cea mai mică secțiune (și, dacă nu ajunge, mai multe cabluri în paralel) care ține curentul cerut. */
  function alegeCablu(c, mono, curent) {
    for (var n = Math.max(1, c.n); n <= 8; n++) {
      for (var k = 0; k < SECTIUNI.length; k++) {
        if (n > 1 && SECTIUNI[k] < 50 && n !== c.n) continue;
        var v = iz(c, mono, SECTIUNI[k], n);
        if (v && v >= curent) return { s: SECTIUNI[k], n: n, iz: v };
      }
    }
    return null;
  }
  function numeCablu(s, n) { return (n > 1 ? n + ' × ' : '') + f(s, 1) + ' mmp'; }

  /* ---------- curenții ---------- */
  function putere(x) {   // puterea luată din rețea (kW) și puterea aparentă (kVA)
    if (x.tip === 'motor') return { P: x.p / x.rand, S: x.p / (x.rand * x.cos) };
    if (MONO[x.tip]) return { P: x.p, S: x.p / x.cos };
    return { P: x.p, S: x.p };
  }
  function grup() { return { triS: 0, triP: 0, mono: [] }; }
  function aduna(a, b) { a.triS += b.triS; a.triP += b.triP; a.mono = a.mono.concat(b.mono); }

  /** Curentul pe faza cea mai încărcată și pe nul. Circuitele monofazate se împart pe cele 3 faze, cele mari întâi. */
  function curenti(g, u) {
    var faze = [0, 0, 0], S = g.triS, P = g.triP;
    g.mono.slice().sort(function (a, b) { return b.S - a.S; }).forEach(function (m) {
      var k = faze.indexOf(Math.min(faze[0], faze[1], faze[2]));
      faze[k] += m.S * 1000 / (u / SQRT3);
      S += m.S; P += m.P;
    });
    var a = faze[0], b = faze[1], c = faze[2];
    return {
      i: g.triS * 1000 / (SQRT3 * u) + Math.max(a, b, c),
      nul: Math.sqrt(Math.max(0, a * a + b * b + c * c - a * b - b * c - c * a)),
      S: S, cos: S > 0 ? P / S : 1
    };
  }

  /* ---------- corectorul ---------- */
  function corecteaza(schema) {
    var piese = schema.piese, dupaId = {}, vecini = {}, probleme = [], info = {}, detalii = {};
    piese.forEach(function (x) { dupaId[x.id] = x; vecini[x.id] = []; info[x.id] = []; });
    schema.leg.forEach(function (l) {
      if (dupaId[l[0]] && dupaId[l[1]]) { vecini[l[0]].push(l[1]); vecini[l[1]].push(l[0]); }
    });
    function pune(nivel, regula, ids, titlu, deCe, calcul, solutie, fix) {
      probleme.push({ nivel: nivel, regula: regula, piese: ids, titlu: titlu, deCe: deCe, calcul: calcul || '', solutie: solutie || '', fix: fix || null });
    }
    function gata(complet) {
      var ordine = { rau: 0, verifica: 1 }, stare = {};
      probleme.forEach(function (p, i) { p.poz = i; });
      probleme.sort(function (a, b) { return ordine[a.nivel] - ordine[b.nivel] || a.poz - b.poz; });
      probleme.forEach(function (p, i) {
        p.nr = i + 1;
        delete p.poz;
        p.piese.forEach(function (id) { if (!stare[id]) stare[id] = { nivel: p.nivel, nr: p.nr }; });
      });
      piese.forEach(function (x) { if (!stare[x.id]) stare[x.id] = { nivel: complet ? 'bun' : 'neverificat', nr: 0 }; });
      return { probleme: probleme, stare: stare, info: info, detalii: detalii, complet: complet, gol: !piese.length };
    }
    if (!piese.length) return gata(false);

    /* --- 1. legăturile --- */
    var retele = piese.filter(function (x) { return x.tip === 'retea'; });
    if (!retele.length) {
      pune('rau', 'legaturi', [], 'Lipsește rețeaua', 'Schema n-are de unde să ia curent.', '', 'Pune piesa „Rețea” și leagă de ea prima piesă.');
      return gata(false);
    }
    if (retele.length > 1) {
      pune('rau', 'legaturi', retele.slice(1).map(function (x) { return x.id; }), 'Ai mai multe rețele', 'Corectorul știe scheme cu o singură alimentare.', '', 'Păstrează o singură rețea.');
      return gata(false);
    }
    var radacina = retele[0], parinte = {}, copii = {}, ordine = [], vazut = {}, bucla = null;
    piese.forEach(function (x) { copii[x.id] = []; });
    vazut[radacina.id] = true;
    var coada = [radacina.id];
    while (coada.length) {
      var id = coada.shift();
      ordine.push(id);
      vecini[id].forEach(function (v) {
        if (v === parinte[id]) return;
        if (vazut[v]) { bucla = bucla || [id, v]; return; }
        vazut[v] = true; parinte[v] = id; copii[id].push(v); coada.push(v);
      });
    }
    piese.filter(function (x) { return !vazut[x.id]; }).forEach(function (x) {
      var singura = !vecini[x.id].length;
      pune('rau', 'legaturi', [x.id], x.nume + ': nu ajunge curent aici',
        singura ? 'Piesa nu e legată de nimic.' : 'E legată de alte piese, dar niciuna nu duce până la rețea.', '',
        'Apasă piesa, apoi „Leagă de altă piesă”, apoi piesa din care primește curent.');
    });
    if (bucla) {
      pune('rau', 'legaturi', bucla, 'Schema face un cerc', dupaId[bucla[0]].nume + ' și ' + dupaId[bucla[1]].nume + ' primesc curent din două părți.', '',
        'Șterge una dintre legăturile din cerc. Restul verificărilor le fac după aceea.');
      return gata(false);
    }

    function P(id) { return dupaId[id]; }
    /** Merge spre rețea până la primul tablou / transformator / rețea și întoarce primul întrerupător întâlnit. */
    function protectieSus(id) {
      for (var a = parinte[id]; a !== undefined && !NOD[P(a).tip]; a = parinte[a]) if (P(a).tip === 'intrerupator') return P(a);
      return null;
    }
    /** Primul întrerupător de după cablu, dacă între ele nu pleacă nimic altceva. */
    function protectieJos(id) {
      for (var c = copii[id]; c.length === 1; c = copii[c[0]]) {
        var x = P(c[0]);
        if (x.tip === 'intrerupator') return x;
        if (x.tip !== 'cablu') return null;
      }
      return null;
    }
    function originea(id) { var a = parinte[id]; while (!NOD[P(a).tip]) a = parinte[a]; return P(a); }

    /* --- tensiunea și scurtcircuitul în fiecare punct --- */
    var U = {}, scc = {}, greu = {}, sursa = {};
    ordine.forEach(function (id) {
      var x = P(id), sus = parinte[id];
      if (sus === undefined) {
        U[id] = x.u;
        scc[id] = { x: x.u / (SQRT3 * x.isc * 1000), r: 0 };
        sursa[id] = x;
        return;
      }
      U[id] = U[sus]; scc[id] = { x: scc[sus].x, r: scc[sus].r }; sursa[id] = sursa[sus]; greu[id] = greu[sus];
      if (greu[id]) return;
      if (x.tip === 'trafo') {
        if (U[sus] < 1000) {
          greu[id] = true;
          pune('rau', 'tensiune', [id], x.nume + ': e legat la joasă tensiune', 'Transformatorul din schemă coboară medie tensiune (20 kV) la joasă tensiune. Aici primește ' + f(U[sus], 0) + ' V.', '', 'Leagă-l la o rețea de 20 kV sau scoate-l din schemă.');
          return;
        }
        U[id] = x.uJt;
        var inJt = x.s * 1000 / (SQRT3 * x.uJt);
        scc[id] = { x: x.uJt / (SQRT3 * inJt * 100 / x.uk), r: 0 };
        sursa[id] = x;
      } else if (x.tip === 'cablu') {
        scc[id].r += x.l / (GAMMA[x.mat] * x.s * x.n);
      } else if (CONSUMATOR[x.tip] && U[id] > 1000) {
        greu[id] = true;
        pune('rau', 'tensiune', [id], x.nume + ': e legat direct la ' + f(U[id] / 1000, 0) + ' kV', 'Un consumator obișnuit merge la 230 sau 400 V. La ' + f(U[id] / 1000, 0) + ' kV se distruge.', '', 'Pune un transformator între rețea și consumator.');
      } else if (MONO[x.tip] && U[id] !== 400) {
        greu[id] = true;
        pune('rau', 'tensiune', [id], x.nume + ': tensiunea nu se potrivește', 'Prizele și lumina au nevoie de 230 V, adică o rețea de 400 V între faze. Aici sunt ' + f(U[id], 0) + ' V.', '', 'Alimentează-le dintr-un transformator cu ieșire de 400 V.');
      }
    });
    function iscIn(id) { var z = scc[id]; return U[id] / (SQRT3 * Math.sqrt(z.x * z.x + z.r * z.r)); }

    /* --- puterile adunate de jos în sus --- */
    var sarcina = {};
    ordine.slice().reverse().forEach(function (id) {
      var x = P(id), c = grup(), p = grup();
      copii[id].forEach(function (k) { aduna(c, sarcina[k].c); aduna(p, sarcina[k].p); });
      if (CONSUMATOR[x.tip] && !greu[id]) {
        var w = putere(x);
        if (MONO[x.tip]) c.mono.push({ S: w.S, P: w.P, direct: true });
        else {
          if (x.tip !== 'panouri') { c.triS += w.S; c.triP += w.P; }
          if (x.tip === 'panouri' || x.tip === 'baterie') { p.triS += w.S; p.triP += w.P; }
        }
      }
      if (NOD[x.tip]) {
        var k = x.tip === 'tablou' ? x.ks / 100 : 1;
        c.triS *= k; c.triP *= k;
        c.mono = c.mono.map(function (m) { return { S: m.S * k, P: m.P * k, direct: false }; });
      } else {
        // prizele și lumina de pe același circuit stau pe aceeași fază
        var dir = c.mono.filter(function (m) { return m.direct; });
        if (dir.length > 1) {
          c.mono = c.mono.filter(function (m) { return !m.direct; }).concat([dir.reduce(function (a, b) { return { S: a.S + b.S, P: a.P + b.P, direct: true }; })]);
        }
      }
      sarcina[id] = { c: c, p: p };
    });
    function curent(id) {
      var c = curenti(sarcina[id].c, U[id]), p = curenti(sarcina[id].p, U[id]);
      var g = sarcina[id].c;
      return { c: c, p: p, ib: Math.max(c.i, p.i), mono: !p.i && !g.triS && g.mono.length === 1 && g.mono[0].direct };
    }
    var I = {};
    ordine.forEach(function (id) { I[id] = curent(id); });

    /* --- 2. fiecare piesă, de la rețea în jos --- */
    ordine.forEach(function (id) {
      var x = P(id), cur = I[id], ib = cur.ib, sus = parinte[id];
      if (greu[id]) return;

      if (x.tip === 'trafo') {
        var S = Math.max(cur.c.S, cur.p.S);
        info[id].push('Îi cer ' + f(S, 0) + ' kVA din ' + f(x.s, 0) + ' kVA (' + f(S / x.s * 100, 0) + ' %).', 'La un scurtcircuit chiar după el: ' + f(iscIn(id) / 1000, 1) + ' kA.');
        if (S > x.s) {
          var nou = primul(KVA, S);
          pune('rau', 'trafo', [id], x.nume + ': e prea mic', 'Trebuie să ducă ' + f(S, 0) + ' kVA, iar el poate ' + f(x.s, 0) + ' kVA. S-ar supraîncălzi.',
            'puterile adunate = ' + f(S, 1) + ' kVA > ' + f(x.s, 0) + ' kVA',
            nou ? 'Pune un transformator de ' + nou + ' kVA.' : 'Împarte consumatorii pe două transformatoare.', nou ? [{ op: 'set', id: id, camp: 's', val: nou }] : null);
        }
        if (!protectieSus(id)) {
          var inMt = x.s * 1000 / (SQRT3 * U[sus]);
          pune('verifica', 'protectie', [id], x.nume + ': fără protecție pe medie tensiune', 'La un defect în transformator nu e nimic în schemă care să taie curentul de la ' + f(U[sus] / 1000, 0) + ' kV.',
            'curentul lui pe medie tensiune = ' + f(x.s, 0) + ' kVA ÷ (1,73 × ' + f(U[sus] / 1000, 0) + ' kV) = ' + f(inMt, 1) + ' A',
            'Pune un întrerupător (sau siguranțe) între rețea și transformator. Mărimea exactă o dă producătorul.',
            [insereaza(sus, id, primul(IN, inMt), iscIn(sus))]);
        }
      }

      if (x.tip === 'intrerupator') {
        var isc = iscIn(id) / 1000;
        info[id].push('Trec prin el ' + f(ib) + ' A din ' + f(x.in, 0) + ' A.', 'La un scurtcircuit chiar aici: ' + f(isc, 1) + ' kA. El poate tăia ' + f(x.icu, 1) + ' kA.');
        if (ib > x.in) {
          var bun = primul(IN, ib);
          pune('rau', 'intrerupator', [id], x.nume + ': e prea mic, sare singur', 'Prin el trec ' + f(ib) + ' A, iar el e de ' + f(x.in, 0) + ' A. Oprește curentul deși nu e niciun defect.',
            'regula: curentul care trece ≤ amperii întrerupătorului\n' + f(ib) + ' A > ' + f(x.in, 0) + ' A (I7, art. 4.3.2.1.3)',
            bun ? 'Pune un întrerupător de ' + bun + ' A.' : 'Împarte consumatorii pe mai multe circuite.', bun ? [{ op: 'set', id: id, camp: 'in', val: bun }] : null);
        }
        if (isc > x.icu + 1e-9) {
          var icu = primul(ICU, isc);
          pune('rau', 'scurtcircuit', [id], x.nume + ': nu poate opri un scurtcircuit', 'La un scurtcircuit chiar după el apar ' + f(isc, 1) + ' kA, iar el poate tăia doar ' + f(x.icu, 1) + ' kA. Poate exploda în loc să oprească curentul.',
            'regula: capacitatea de rupere (Icu) ≥ curentul de scurtcircuit\n' + f(x.icu, 1) + ' kA < ' + f(isc, 1) + ' kA (I7, art. 4.3.5.1)',
            icu ? 'Alege unul cu capacitate de rupere de cel puțin ' + f(icu, 1) + ' kA. Merge și cel mic, dacă producătorul scrie că lucrează în pereche cu întrerupătorul dinainte.' : 'Trebuie studiu separat: scurtcircuitul e peste aparatele din listă.',
            icu ? [{ op: 'set', id: id, camp: 'icu', val: icu }] : null);
        }
      }

      if (x.tip === 'cablu') cabluVerifica(x, cur);

      if (CONSUMATOR[x.tip]) {
        info[id].push('Curentul lui: ' + f(ib) + ' A' + (MONO[x.tip] ? ' (o fază, 230 V).' : ' (trei faze, ' + f(U[id], 0) + ' V).'));
        if (copii[id].length) {
          pune('rau', 'legaturi', [copii[id][0]], P(copii[id][0]).nume + ': e legat după un consumator', x.nume + ' e capăt de circuit: din el nu pleacă alte piese.', '', 'Leagă piesa la tablou, nu la ' + x.nume + '.');
        }
        var br = protectieSus(id);
        if (!br && !cabluSus(id)) {
          pune('rau', 'protectie', [id], x.nume + ': n-are întrerupător', 'La un defect nu e nimic care să taie curentul pe circuitul ăsta.', 'I7, art. 4.3.2.1.1 și 4.3.3.1.1', 'Pune un întrerupător între ' + P(sus).nume + ' și ' + x.nume + '.',
            [insereaza(sus, id, primul(IN, ib), iscIn(sus), x.tip === 'prize')]);
        }
        if (br && !cabluSus(id)) pune('verifica', 'legaturi', [id], x.nume + ': n-ai desenat cablul', 'Fără lungimea și grosimea cablului nu pot verifica dacă rezistă și câtă tensiune se pierde.', '', 'Pune un cablu între ' + P(sus).nume + ' și ' + x.nume + '.');
        if (br && (x.tip === 'prize' || x.tip === 'lumina') && !areDdr(id)) {
          var fixD = [{ op: 'set', id: br.id, camp: 'ddr', val: '30' }];
          if (x.tip === 'prize') {
            pune('rau', 'diferential', [br.id], br.nume + ': lipsește protecția la electrocutare', 'La prize, dacă cineva atinge un fir sub tensiune, întrerupătorul obișnuit nu sare. Diferențialul de 30 mA sare imediat.',
              'prize de uz general până la 32 A → diferențial de cel mult 30 mA (I7, art. 4.1.5.2.1, modificat în 2023)', 'Alege la ' + br.nume + ' „Diferențial 30 mA”.', fixD);
          } else {
            pune('verifica', 'diferential', [br.id], br.nume + ': diferențial la lumină?', 'Într-o casă pentru o familie, și circuitele de lumină au nevoie de diferențial de 30 mA. În alte clădiri nu e obligatoriu.',
              'I7, art. 4.1.5.2.1, modificat în 2023', 'Dacă e casă, alege „Diferențial 30 mA”.', fixD);
          }
        }
      }
      if (!CONSUMATOR[x.tip] && !copii[id].length) {
        pune('verifica', 'legaturi', [id], x.nume + ': nu duce nicăieri', 'După piesa asta nu mai e nimic legat.', '', x.tip === 'intrerupator' ? 'Dacă e rezervă, e în regulă. Altfel, leagă un consumator.' : 'Leagă un consumator sau șterge piesa.');
      }
    });

    function cabluSus(id) {
      for (var a = parinte[id]; a !== undefined && !NOD[P(a).tip]; a = parinte[a]) if (P(a).tip === 'cablu') return true;
      return false;
    }
    function areDdr(id) {
      for (var a = parinte[id]; a !== undefined && P(a).tip !== 'trafo'; a = parinte[a]) if (P(a).tip === 'intrerupator' && P(a).ddr === '30') return true;
      return false;
    }
    function insereaza(sus, jos, inA, iscA, ddr) {
      return { op: 'insereaza', sus: sus, jos: jos, tip: 'intrerupator', cifre: { in: inA || 4000, icu: primul(ICU, iscA / 1000) || 100, ddr: ddr ? '30' : 'nu' } };
    }

    function cabluVerifica(x, cur) {
      var id = x.id, ib = cur.ib, sus = protectieSus(id), jos = protectieJos(id), de = originea(id);
      if (!sus) {
        var laLoc = 'I7, art. 4.3.2.1.1 și 4.3.3.1.1: protecția stă la începutul cablului';
        if (jos && de.tip === 'trafo') {
          pune('verifica', 'protectie', [id], x.nume + ': fără întrerupător la început', 'De la transformator până la primul întrerupător e permis, dar atunci protecția de pe medie tensiune trebuie să apere și cablul ăsta.', 'I7, art. 4.3.3.1.3.1', 'Ține-l cât mai scurt și verifică reglajul de pe medie tensiune.');
        } else if (jos && x.l <= 3) {
          pune('verifica', 'protectie', [id], x.nume + ': întrerupătorul e abia după cablu', 'E permis doar pentru că are cel mult 3 m și din el nu pleacă altceva.', 'I7, art. 4.3.3.1.2.2', 'Montează-l ferit de lovituri și departe de materiale care ard.');
        } else {
          pune('rau', 'protectie', [id], x.nume + ': n-are întrerupător înainte', 'La un defect pe cablu nu e nimic care să taie curentul. Cablul arde.', laLoc, 'Pune un întrerupător între ' + P(parinte[id]).nume + ' și ' + x.nume + '.',
            [insereaza(parinte[id], id, primul(IN, ib), iscIn(parinte[id]))]);
        }
      }
      if (U[id] > 1000) {
        pune('verifica', 'cablu', [id], x.nume + ': cablu de medie tensiune', 'Tabelul meu de curenți e doar pentru joasă tensiune, deci nu pot spune dacă ține.', 'curentul prin el: ' + f(ib) + ' A', 'Verifică-l în catalogul producătorului de cablu.');
        return;
      }

      // secțiunea minimă: I7, anexa 5.32
      var deServici = [];
      (function strange(k) { copii[k].forEach(function (c) { if (CONSUMATOR[P(c).tip]) deServici.push(P(c).tip); if (!NOD[P(c).tip]) strange(c); }); })(id);
      var minim = 0, pt = '';
      if (deServici.indexOf('prize') >= 0) { minim = 2.5; pt = 'prize'; }
      else if (deServici.indexOf('lumina') >= 0) { minim = 1.5; pt = 'lumină'; }
      if (pt && x.mat === 'al') {
        pune('verifica', 'cablu', [id], x.nume + ': aluminiu la ' + pt, 'Pentru ' + pt + ', normativul dă secțiune minimă doar la cupru.', 'I7, anexa 5.32', 'Folosește cablu de cupru.');
      } else if (deServici.length && x.mat === 'al') { minim = 4; pt = 'putere, din aluminiu'; }
      if (x.s < minim) {
        pune('rau', 'cablu', [id], x.nume + ': e mai subțire decât voie', 'Pentru ' + pt + ', firul trebuie să aibă cel puțin ' + f(minim, 1) + ' mmp.', f(x.s, 1) + ' mmp < ' + f(minim, 1) + ' mmp (I7, anexa 5.32)', 'Pune ' + f(minim, 1) + ' mmp.', [{ op: 'set', id: id, camp: 's', val: minim }]);
        return;
      }

      var tine = iz(x, cur.mono);
      if (tine === null) {
        var alt = alegeCablu(x, cur.mono, Math.max(ib, 1));
        pune('verifica', 'cablu', [id], x.nume + ': nu am cifra pentru el', 'Tabelul nu are curentul admisibil pentru aluminiu de ' + f(x.s, 1) + ' mmp pus așa.', 'IEC 60364-5-52, tabelele B.52.2–B.52.5', alt ? 'Alege ' + numeCablu(alt.s, alt.n) + '.' : 'Verifică în catalogul producătorului.',
          alt ? [{ op: 'set', id: id, camp: 's', val: alt.s }, { op: 'set', id: id, camp: 'n', val: alt.n }] : null);
        return;
      }
      info[id].push('Trec prin el ' + f(ib) + ' A. Ține ' + f(tine) + ' A.');

      // protecția care contează la suprasarcină: cea mai mică dintre cea de dinainte și cea de imediat după
      var prot = sus && jos ? (jos.in < sus.in ? jos : sus) : sus || jos;
      if (!prot) {
        if (ib > tine) subtire();
        return;
      }
      if (prot.in <= tine) return;
      if (prot.in < ib && ib <= tine) return;   // întâi se schimbă întrerupătorul, are deja mesajul lui
      var laProt = I[prot.id].ib, inBun = primul(IN, laProt);
      if (inBun === null) return;
      var regula = 'regula: amperii întrerupătorului ≤ amperii pe care îi ține cablul\n' + f(prot.in, 0) + ' A > ' + f(tine) + ' A (I7, art. 4.3.2.1.3)\n' +
        numeCablu(x.s, x.n) + ' ' + (x.mat === 'cu' ? 'cupru' : 'aluminiu') + ' ' + x.izo.toUpperCase() + ', ' + (x.poz === 'perete' ? 'pe perete' : 'în pământ') + ': ' + f(tine) + ' A (IEC 60364-5-52)';
      if (inBun <= tine) {
        pune('rau', 'intrerupator', [id, prot.id], x.nume + ': arde înainte să sară ' + prot.nume, 'Cablul ține ' + f(tine) + ' A, dar ' + prot.nume + ' lasă să treacă ' + f(prot.in, 0) + ' A. Cablul se încinge și întrerupătorul nu oprește.',
          regula, 'Pune ' + inBun + ' A la ' + prot.nume + ': consumul e de ' + f(laProt) + ' A, deci ajunge.', [{ op: 'set', id: prot.id, camp: 'in', val: inBun }]);
      } else {
        var tinta = alegeCablu(x, cur.mono, inBun), f2 = null;
        if (tinta) {
          f2 = [{ op: 'set', id: id, camp: 's', val: tinta.s }, { op: 'set', id: id, camp: 'n', val: tinta.n }];
          if (prot.in !== inBun) f2.push({ op: 'set', id: prot.id, camp: 'in', val: inBun });
        }
        pune('rau', 'cablu', [id], x.nume + ': e prea subțire', 'Trec prin el ' + f(ib) + ' A și e protejat la ' + f(prot.in, 0) + ' A, dar ține doar ' + f(tine) + ' A. Se încinge.',
          regula, tinta ? 'Pune cablu de ' + numeCablu(tinta.s, tinta.n) + (tinta.n > 1 ? ' în paralel' : '') + ' (ține ' + f(tinta.iz) + ' A)' + (prot.in !== inBun ? ' și ' + inBun + ' A la ' + prot.nume : '') + '.' : 'Împarte consumatorii pe mai multe cabluri.', f2);
      }
      function subtire() {
        var t = alegeCablu(x, cur.mono, ib);
        pune('rau', 'cablu', [id], x.nume + ': e prea subțire', 'Trec prin el ' + f(ib) + ' A, dar ține doar ' + f(tine) + ' A.', f(ib) + ' A > ' + f(tine) + ' A (IEC 60364-5-52)', t ? 'Pune cablu de ' + numeCablu(t.s, t.n) + '.' : 'Împarte consumatorii pe mai multe cabluri.',
          t ? [{ op: 'set', id: id, camp: 's', val: t.s }, { op: 'set', id: id, camp: 'n', val: t.n }] : null);
      }
    }

    /* --- 3. căderea de tensiune până la fiecare consumator --- */
    function cadere(c, prod, s) {   // în %, pe faza cea mai încărcată; la monofazat iese 2·I·L/(γ·S)
      var k = prod ? I[c.id].p : I[c.id].c;
      return (k.i + k.nul) * c.l * k.cos / (GAMMA[c.mat] * (s || c.s) * c.n) / (U[c.id] / SQRT3) * 100;
    }
    // cifrele fiecărei piese, pentru raport (raport.js); piesele fără curent sau la tensiune greșită lipsesc
    ordine.forEach(function (id) {
      if (greu[id]) return;
      var x = P(id), cur = I[id], d = { u: U[id], ib: cur.ib, mono: cur.mono, isc: iscIn(id), x: scc[id].x, r: scc[id].r, S: Math.max(cur.c.S, cur.p.S), parinte: parinte[id] };
      detalii[id] = d;
      if (x.tip === 'cablu') {
        var sus = protectieSus(id), jos = protectieJos(id), prot = sus && jos ? (jos.in < sus.in ? jos : sus) : sus || jos;
        var prod = !cur.c.i, k = prod ? cur.p : cur.c;
        d.de = originea(id).id;
        d.pana = [];
        (function capete(a) { copii[a].forEach(function (c) { if (NOD[P(c).tip] || CONSUMATOR[P(c).tip]) d.pana.push(c); else capete(c); }); })(id);
        d.prot = prot ? prot.id : null;
        d.iz = U[id] > 1000 ? null : iz(x, cur.mono);
        d.i = k.i; d.nul = k.nul; d.cos = k.cos;
        d.du = cadere(x, prod);
      }
    });

    var peCablu = {};
    ordine.forEach(function (id) {
      var x = P(id);
      if (!CONSUMATOR[x.tip] || greu[id]) return;
      var prod = x.tip === 'panouri', drum = [];
      for (var a = parinte[id]; a !== undefined && P(a).tip !== 'trafo'; a = parinte[a]) if (P(a).tip === 'cablu') drum.push(P(a));
      if (!drum.length) return;
      var total = drum.reduce(function (t, c) { return t + cadere(c, prod); }, 0);
      var dinTrafo = sursa[id].tip === 'trafo', lim = x.tip === 'lumina' ? (dinTrafo ? 6 : 3) : (dinTrafo ? 8 : 5);
      detalii[id].total = total; detalii[id].lim = lim;
      info[id].push('Pe cablu se pierd ' + f(total, 1) + ' % din tensiune (voie: ' + lim + ' %).');
      if (total <= lim) return;
      // îngroșăm pe rând cablul care pierde cel mai mult, până intră în limită
      var s = {}, ok = true;
      drum.forEach(function (c) { s[c.id] = c.s; });
      function acum() { return drum.reduce(function (t, c) { return t + cadere(c, prod, s[c.id]); }, 0); }
      while (acum() > lim) {
        var candidat = drum.filter(function (c) { return s[c.id] < 300; }).sort(function (a, b) { return cadere(b, prod, s[b.id]) - cadere(a, prod, s[a.id]); })[0];
        if (!candidat) { ok = false; break; }
        s[candidat.id] = SECTIUNI[SECTIUNI.indexOf(s[candidat.id]) + 1];
      }
      var vinovat = drum.slice().sort(function (a, b) { return cadere(b, prod) - cadere(a, prod); })[0];
      var schimba = drum.filter(function (c) { return s[c.id] !== c.s; });
      var k = prod ? I[vinovat.id].p : I[vinovat.id].c;
      var pb = {
        depasire: total / lim, cablu: vinovat,
        arg: [prod ? 'verifica' : 'rau', 'cadere', [vinovat.id], vinovat.nume + ': se pierde prea multă tensiune',
          (prod ? 'De la ' + x.nume + ' se pierd ' : 'Până la ' + x.nume + ' se pierd ') + f(total, 1) + ' % din tensiune. Voie: ' + lim + ' %. ' +
            (prod ? 'Normativul nu are o limită pentru panouri; am folosit-o pe cea de la consumatori.' : x.tip === 'motor' ? 'Motorul se încinge și pornește greu.' : x.tip === 'lumina' ? 'Becurile luminează slab.' : 'Aparatele merg prost.'),
          drum.slice().reverse().map(function (c) {
            var q = prod ? I[c.id].p : I[c.id].c;
            return c.nume + ': ' + f(q.i) + ' A, ' + f(c.l, 0) + ' m, ' + numeCablu(c.s, c.n) + ' → ' + f(cadere(c, prod), 1) + ' %';
          }).join('\n') + '\ntotal ' + f(total, 1) + ' % > ' + lim + ' % (I7, art. ' + (dinTrafo ? '5.2.5.2' : '5.2.5.1') + ')',
          ok ? 'Pune ' + schimba.map(function (c) { return numeCablu(s[c.id], c.n) + ' la ' + c.nume; }).join(' și ') + '. Sau scurtează traseul.' : 'Nici 300 mmp nu ajunge: scurtează traseul sau adu transformatorul mai aproape.',
          ok ? schimba.map(function (c) { return { op: 'set', id: c.id, camp: 's', val: s[c.id] }; }) : null]
      };
      if (!peCablu[vinovat.id] || peCablu[vinovat.id].depasire < pb.depasire) peCablu[vinovat.id] = pb;
    });
    ordine.forEach(function (id) { if (peCablu[id]) pune.apply(null, peCablu[id].arg); });

    return gata(true);
  }

  /* ---------- schimbări în schemă ---------- */
  function idNou(schema) {
    var max = 0;
    schema.piese.forEach(function (x) { max = Math.max(max, Number(String(x.id).replace(/\D/g, '')) || 0); });
    return 'p' + (max + 1);
  }
  function piesa(schema, tip, x, y, cifre) {
    var nr = 1, nume = TIPURI[tip].nume, luate = schema.piese.map(function (q) { return q.nume; });
    while (luate.indexOf(tip === 'retea' ? nume : nume + ' ' + nr) >= 0 && nr < 999) nr++;
    var o = { id: idNou(schema), tip: tip, nume: tip === 'retea' && luate.indexOf(nume) < 0 ? nume : nume + ' ' + nr, x: x || 0, y: y || 0 };
    [TIPURI[tip].def, cifre || {}].forEach(function (src) { Object.keys(src).forEach(function (k) { o[k] = src[k]; }); });
    return o;
  }
  /** Pune soluția unei probleme; întoarce o schemă nouă, cea veche rămâne neschimbată. */
  function aplica(schema, fix) {
    var s = JSON.parse(JSON.stringify(schema));
    fix.forEach(function (z) {
      if (z.op === 'set') s.piese.forEach(function (x) { if (x.id === z.id) x[z.camp] = z.val; });
      if (z.op === 'insereaza') {
        var a = s.piese.filter(function (x) { return x.id === z.sus; })[0], b = s.piese.filter(function (x) { return x.id === z.jos; })[0];
        var p = piesa(s, z.tip, (a.x + b.x) / 2, (a.y + b.y) / 2, z.cifre);
        s.piese.push(p);
        s.leg = s.leg.filter(function (l) { return !((l[0] === z.sus && l[1] === z.jos) || (l[1] === z.sus && l[0] === z.jos)); });
        s.leg.push([z.sus, p.id], [p.id, z.jos]);
      }
    });
    return s;
  }

  /** Așază schema frumos: rețeaua sus, fiecare circuit pe coloana lui. Pasul: dx pe orizontală, dy pe verticală. */
  function aranjeaza(schema, dx, dy) {
    var s = JSON.parse(JSON.stringify(schema)), dupaId = {}, vecini = {}, vazut = {}, col = 0;
    s.piese.forEach(function (x) { dupaId[x.id] = x; vecini[x.id] = []; });
    s.leg.forEach(function (l) { vecini[l[0]].push(l[1]); vecini[l[1]].push(l[0]); });
    function pune(id, rand) {
      vazut[id] = true;
      var copii = [];
      vecini[id].forEach(function (v) { if (!vazut[v]) copii.push(pune(v, rand + 1)); });
      var x = dupaId[id];
      x.y = rand * dy;
      x.x = copii.length ? (copii[0] + copii[copii.length - 1]) / 2 : (col++) * dx;
      return x.x;
    }
    s.piese.slice().sort(function (a, b) { return (b.tip === 'retea') - (a.tip === 'retea'); }).forEach(function (x) { if (!vazut[x.id]) pune(x.id, 0); });
    return s;
  }

  /** Schema de pornire. Are patru greșeli puse intenționat. */
  function exemplu() {
    var s = { piese: [], leg: [] };
    function adauga(tip, sus, cifre) {
      var p = piesa(s, tip, 0, 0, cifre);
      s.piese.push(p);
      if (sus) s.leg.push([sus.id, p.id]);
      return p;
    }
    var r = adauga('retea', null, {});
    var mt = adauga('intrerupator', r, { in: 16, icu: 25 });
    var t = adauga('trafo', mt, { s: 250, uk: 4 });
    var g = adauga('intrerupator', t, { in: 400, icu: 36 });
    var tab = adauga('tablou', g, {});
    // 1: întrerupător prea mare pentru cablu
    adauga('motor', adauga('cablu', adauga('intrerupator', tab, { in: 100, icu: 10 }), { l: 40, s: 10 }), { p: 22 });
    // 2: prize fără diferențial
    adauga('prize', adauga('cablu', adauga('intrerupator', tab, { in: 16, icu: 10 }), { l: 25, s: 2.5 }), { p: 2 });
    // 3: cablu lung și subțire la lumină
    adauga('lumina', adauga('cablu', adauga('intrerupator', tab, { in: 10, icu: 10, ddr: '30' }), { l: 120, s: 1.5 }), { p: 1.5 });
    // 4: întrerupător care nu poate tăia scurtcircuitul
    adauga('panouri', adauga('cablu', adauga('intrerupator', tab, { in: 63, icu: 6 }), { l: 30, s: 16 }), { p: 30 });
    return s;
  }

  var Corector = {
    SECTIUNI: SECTIUNI, IN: IN, ICU: ICU, KVA: KVA, IZ: IZ, TIPURI: TIPURI, CONSUMATOR: CONSUMATOR,
    GAMMA: GAMMA, iz: iz, alegeCablu: alegeCablu, putere: putere, curenti: curenti, corecteaza: corecteaza, aplica: aplica,
    piesa: piesa, aranjeaza: aranjeaza, exemplu: exemplu
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Corector;
  else root.Corector = Corector;
})(this);

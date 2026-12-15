/*
 * calc.js — formulele aplicației „Calculator proiectant electric”.
 * Doar funcții pure (fără DOM). Merge și în browser (window.Calc),
 * și în Node (module.exports), ca să poată fi testate cu `node --test`.
 */
(function (root) {
  'use strict';

  var SQRT3 = 1.732;
  var SECTIUNI = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300, 400, 500, 630];
  var ACB = [630, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000];
  var ICU = [25, 36, 50, 65];
  var HH = [6.3, 10, 16, 20, 25, 31.5, 40, 50, 63, 80, 100, 125, 160, 200];
  var GAMMA = { Cu: 56, Al: 34 };
  var K = { Cu: { PVC: 115, XLPE: 143 }, Al: { PVC: 76, XLPE: 94 } };

  /** Prima valoare din listă ≥ x (sau null dacă nu există). */
  function nextStandard(list, x) {
    for (var i = 0; i < list.length; i++) if (list[i] >= x - 1e-9) return list[i];
    return null;
  }

  /* ---------- 1. String PV ---------- */
  function stringPV(p) {
    var bVoc = Math.abs(p.betaVoc) / 100;
    var bVmp = Math.abs(p.betaVmp) / 100;
    var vocMax = p.voc * (1 + bVoc * (25 - p.tmin));        // iarna, la rece
    var nMax = Math.floor(p.umax / vocMax);
    var vmpHot = p.vmp * (1 - bVmp * (p.tmax - 25));        // vara, celula caldă
    var vmpCold = p.vmp * (1 + bVmp * (25 - p.tmin));       // iarna
    var nMin = Math.ceil(p.mpptMin / vmpHot);
    var nMaxMppt = Math.floor(p.mpptMax / vmpCold);
    var iCalc = 1.25 * p.isc;
    var iscMax = p.iscMaxMppt > 0 ? p.iscMaxMppt : 0;
    var intrari = p.intrariMppt > 0 ? Math.floor(p.intrariMppt) : 0;
    // Siguranță: dacă știm Isc max al invertorului, suma Isc a stringurilor din MPPT nu trece de el;
    // altfel (date introduse de mână fără Isc max) folosim regula acoperitoare 1,25 · Isc ≤ I max.
    var dupaIsc = iscMax ? Math.floor(iscMax / p.isc + 1e-9) : Math.floor(p.imaxMppt / iCalc + 1e-9);
    var limitaIntrari = intrari || Infinity;
    // Curent de lucru: peste I max, invertorul taie curentul (pierzi putere), deci nu punem mai multe stringuri
    // decât încap la Imp; dar un string încape mereu dacă trece de verificarea de siguranță.
    var dupaImp = Math.max(1, Math.floor(p.imaxMppt / p.imp + 1e-9));
    var stringsPerMppt = Math.max(0, Math.min(dupaIsc, limitaIntrari, dupaImp));
    var limitatDe = stringsPerMppt === limitaIntrari ? 'intrari' : (stringsPerMppt === dupaIsc ? 'isc' : 'imp');
    var iLucruMppt = stringsPerMppt * p.imp;
    var nHi = Math.min(nMax, nMaxMppt);
    var n = p.n;
    var nMppt = p.nMppt > 0 ? Math.floor(p.nMppt) : 1;
    var totalStrings = stringsPerMppt * nMppt;
    var layout = (p.pmod > 0 && p.pac > 0) ? dcAcLayout(p.pmod, p.pac, nMin, nHi, totalStrings) : null;
    return {
      vocMax: vocMax, nMax: nMax, vmpHot: vmpHot, vmpCold: vmpCold,
      nMin: nMin, nMaxMppt: nMaxMppt, nHi: nHi, iCalc: iCalc, stringsPerMppt: stringsPerMppt,
      dupaIsc: dupaIsc, dupaImp: dupaImp, intrari: intrari, limitatDe: limitatDe,
      iLucruMppt: iLucruMppt, okImp: stringsPerMppt === 0 || iLucruMppt <= p.imaxMppt + 1e-9,
      nMppt: nMppt, totalStrings: totalStrings, layout: layout,
      n: n,
      uStringCold: n * vocMax,           // tensiunea maximă a stringului
      uStringHot: n * vmpHot,            // tensiunea de lucru vara
      uStringWinter: n * vmpCold,        // tensiunea de lucru iarna
      uStringStc: n * p.vmp,             // tensiunea de lucru la 25 °C
      okUmax: n * vocMax <= p.umax,
      okMpptMin: n * vmpHot >= p.mpptMin,
      okMpptMax: n * vmpCold <= p.mpptMax,
      okCurrent: stringsPerMppt >= 1
    };
  }

  /**
   * Câte panouri ia invertorul: caută stringuri × panouri/string (toate stringurile egale),
   * cu N între nMin și nHi și cel mult totalStrings stringuri, astfel încât
   * raportul DC/AC = panouri · Pmod / Pac să fie cât mai mare, dar ≤ 1,3.
   * ok = raportul iese între 1,1 și 1,3.
   */
  var DCAC_MIN = 1.1, DCAC_MAX = 1.3;
  function dcAcLayout(pmod, pac, nMin, nHi, totalStrings) {
    var best = null;
    for (var s = 1; s <= totalStrings; s++) {
      for (var n = nMin; n <= nHi; n++) {
        var r = s * n * pmod / pac;
        if (r > DCAC_MAX + 1e-9) break;
        if (!best || r > best.ratio + 1e-9 || (Math.abs(r - best.ratio) < 1e-9 && n > best.n)) {
          best = { strings: s, n: n, panouri: s * n, pdc: s * n * pmod, ratio: r };
        }
      }
    }
    var minPanouri = Math.ceil(DCAC_MIN * pac / pmod - 1e-9);
    var maxPanouri = Math.floor(DCAC_MAX * pac / pmod + 1e-9);
    return {
      best: best, minPanouri: minPanouri, maxPanouri: maxPanouri,
      maxHardware: totalStrings * Math.max(0, nHi),
      ok: !!best && Math.round(best.ratio * 100) / 100 >= DCAC_MIN - 1e-9   // comparăm ce se vede: 2 zecimale
    };
  }

  /* ---------- 2. Cablu ---------- */
  function cableCurrent(p) {
    if (p.sursa !== 'P') return p.i;
    var w = p.pKw * 1000;
    return p.sistem === 'AC3' ? w / (SQRT3 * p.u * p.cos) : w / (p.u * p.cos);
  }

  function voltageDrop(sistem, i, l, gamma, s, cos) {
    return sistem === 'AC3'
      ? SQRT3 * i * l * cos / (gamma * s)
      : 2 * l * i / (gamma * s);
  }

  function cable(p) {
    var i = cableCurrent(p);
    var gamma = GAMMA[p.material];
    var k = K[p.material][p.izolatie];
    var cos = p.sistem === 'AC3' ? p.cos : 1;
    var du = voltageDrop(p.sistem, i, p.l, gamma, p.s, cos);
    var duPct = du / p.u * 100;
    var sTermic = p.iscKa * 1000 * Math.sqrt(p.t) / k;
    var recomandat = null;
    for (var j = 0; j < SECTIUNI.length; j++) {
      var s = SECTIUNI[j];
      var d = voltageDrop(p.sistem, i, p.l, gamma, s, cos) / p.u * 100;
      if (d <= p.duMaxPct + 1e-9 && s >= sTermic - 1e-9) { recomandat = s; break; }
    }
    return {
      i: i, gamma: gamma, k: k, cos: cos, du: du, duPct: duPct,
      sTermic: sTermic, sTermicStd: nextStandard(SECTIUNI, sTermic),
      recomandat: recomandat,
      okDu: duPct <= p.duMaxPct + 1e-9,
      okTermic: p.s >= sTermic - 1e-9
    };
  }

  /* ---------- 3. Post de transformare ---------- */
  function trafo(p) {
    var inMt = p.kva / (SQRT3 * p.uMt);              // kVA / kV = A
    var inJt = p.kva / (SQRT3 * p.uJt);
    var isc = inJt * 100 / p.uk;                     // A
    var iscKa = isc / 1000;
    var acb = nextStandard(ACB, inJt);
    var icu = nextStandard(ICU, iscKa);
    var hhMin = 1.5 * inMt, hhMax = 2 * inMt;
    var hhList = HH.filter(function (x) { return x >= hhMin - 1e-9 && x <= hhMax + 1e-9; });
    var iscPeMt = isc / (p.uMt / p.uJt);
    return {
      inMt: inMt, inJt: inJt, isc: isc, iscKa: iscKa, acb: acb, icu: icu,
      hhMin: hhMin, hhMax: hhMax, hhList: hhList,
      hhSugerat: hhList.length ? hhList[hhList.length - 1] : nextStandard(HH, hhMin),
      iscPeMt: iscPeMt
    };
  }

  /* ---------- 4. BESS ---------- */
  function bess(p) {
    if (!(p.mw > 0) || !(p.mwh > 0)) {
      return { faraBess: true, ore: 0, cRate: 0, auxMwh: 0, ePcc: 0, pct: 0,
        cicluriAn: 0, mwhAn: 0, okCerut: false, okCRate: true, okCicluri: true };
    }
    var ore = p.mwh / p.mw;
    var cRate = p.mw / p.mwh;
    var auxMwh = p.auxKw / 1000 * ore;
    var ePcc = p.mwh * p.soc / 100 * p.eff - auxMwh;
    var pct = ePcc / p.mwh * 100;
    return {
      ore: ore, cRate: cRate, auxMwh: auxMwh, ePcc: ePcc, pct: pct,
      cicluriAn: p.cicluri * 365,
      mwhAn: ePcc * p.cicluri * 365,
      okCerut: ePcc >= p.cerutMwh - 1e-9,
      okCRate: cRate <= 1 + 1e-9,
      okCicluri: p.cicluri <= 2
    };
  }

  /* ---------- 5. PV + BESS cu limita din aviz ---------- */
  var RTE = 0.87;
  var ZI_ORE = 12;

  /** Producția PV la ora t (0…12 h de la răsărit): jumătate de sinusoidă. */
  function pvAt(pv, t) {
    return pv * Math.sin(Math.PI * t / ZI_ORE);
  }

  function pvBess(p) {
    var dt = 0.001, prod = 0, taiat = 0, incarcabil = 0;
    for (var t = dt / 2; t < ZI_ORE; t += dt) {
      var pw = pvAt(p.pv, t);
      var exces = Math.max(0, pw - p.atr);
      prod += pw * dt;
      taiat += exces * dt;
      incarcabil += Math.min(exces, p.bessMw) * dt;   // limita de putere a BESS
    }
    var soc = p.soc != null ? p.soc : 95;              // % din capacitate
    var rte = p.rte != null ? p.rte : RTE;             // randament dus-întors
    var utilizabil = p.bessMwh * soc / 100;
    var stocat = Math.max(0, Math.min(taiat, incarcabil, utilizabil));
    var vandut = stocat * rte;
    var leiZi = vandut * p.pretSeara;
    return {
      prod: prod, taiat: taiat, incarcabil: incarcabil, utilizabil: utilizabil,
      stocat: stocat, vandut: vandut, leiZi: leiZi, leiAn: leiZi * p.zile,
      pierdutFaraBess: taiat * p.pretAmiaza,
      pctTaiat: prod > 0 ? taiat / prod * 100 : 0,
      pctRecuperat: taiat > 0 ? vandut / taiat * 100 : 0,
      soc: soc, rte: rte
    };
  }

  /** Câte invertoare îi trebuie unui parc: ⌈P parc ÷ P invertor⌉. pvMw în MW, pacW în W. */
  function nrInvertoare(pvMw, pacW) {
    if (!(pvMw > 0) || !(pacW > 0)) return 0;
    return Math.ceil(pvMw * 1e6 / pacW - 1e-9);
  }

  /* ---------- 6. Casa mea: din consum → câte panouri, ce invertor, cum le legi, cât costă ---------- */
  /**
   * o.consumLuna kWh/lună · o.kwhKwp kWh produși pe an de 1 kWp (PVGIS) · o.factor (orientarea acoperișului)
   * o.panou {pmod, voc, vmp, isc, imp, betaVoc, betaVmp} · o.invertoare [{id, umax, mpptMin, …, pac}]
   * o.tmin, o.tmax °C · o.pretMin, o.pretMax lei pe kWp instalat
   */
  function casa(o) {
    var consumAn = o.consumLuna * 12;
    var prodKwp = o.kwhKwp * o.factor;
    var kwpNecesar = consumAn / prodKwp;
    var panouri = Math.max(1, Math.ceil(kwpNecesar * 1000 / o.panou.pmod - 1e-9));

    var variante = o.invertoare.map(function (inv) {
      var r = stringPV(Object.assign({}, o.panou, inv, { tmin: o.tmin, tmax: o.tmax, n: 1 }));
      var v = { inv: inv, r: r, potrivit: r.nMin <= r.nHi && r.nHi >= 1 && r.stringsPerMppt > 0 };
      if (!v.potrivit) return v;
      var p0 = Math.max(panouri, r.nMin);          // sub minimul de pe string nu merge invertorul
      for (var s = 1; s <= r.totalStrings; s++) {
        var n = Math.ceil(p0 / s - 1e-9);
        if (n <= r.nHi && n >= r.nMin) { v.s = s; v.n = n; break; }
      }
      if (!v.s) { v.s = r.totalStrings; v.n = r.nHi; v.mic = true; }   // invertorul nu ia toate panourile
      v.total = v.s * v.n;
      v.kwp = v.total * o.panou.pmod / 1000;
      v.ratio = v.total * o.panou.pmod / inv.pac;
      v.peste = v.ratio > DCAC_MAX + 1e-9;
      return v;
    });

    // cel mai mic invertor care ia toate panourile, cu DC/AC ≤ 1,3; întâi cele fără limitare de curent
    var bune = variante.filter(function (v) { return v.potrivit && !v.mic && !v.peste; });
    bune.sort(function (a, b) { return (b.r.okImp - a.r.okImp) || (a.inv.pac - b.inv.pac); });
    var alegere = bune[0];
    if (!alegere) {   // nimic nu încape: arătăm cel mai mare invertor și spunem de ce nu ajunge
      var rest = variante.filter(function (v) { return v.potrivit; });
      rest.sort(function (a, b) { return b.inv.pac - a.inv.pac; });
      alegere = rest[0] || null;
    }
    var rez = { consumAn: consumAn, prodKwp: prodKwp, kwpNecesar: kwpNecesar, panouriNecesare: panouri, variante: variante, alegere: alegere };
    if (alegere) {
      rez.productieAn = alegere.kwp * prodKwp;
      rez.acoperire = rez.productieAn / consumAn;
      rez.pretMin = alegere.kwp * o.pretMin;
      rez.pretMax = alegere.kwp * o.pretMax;
    }
    return rez;
  }

  /* ---------- 7. Materiale și cost estimativ ---------- */
  /** Prețul unei bucăți, fără TVA, în moneda ofertei. null = oferta nu poate fi folosită (nu ghicim). */
  function pretBucFaraTva(of, cotaTva) {
    if (!of || !(of.pret > 0) || !(of.bucPeUnitate >= 1)) return null;
    var p = of.pret / of.bucPeUnitate;
    if (of.tva === 'exclus') return p;
    if (of.tva !== 'inclus') return null;                     // TVA neprecizat
    var cota = of.cotaTva != null ? of.cotaTva : cotaTva;     // cota de pe pagină, altfel cota din deviz
    return cota >= 0 ? p / (1 + cota / 100) : null;
  }

  /**
   * Oferta cea mai ieftină pe bucată, fără TVA.
   * Cu curs EUR: compară toate ofertele în lei. Fără curs: compară doar ofertele în lei;
   * dacă nu e niciuna în lei, ia cea mai ieftină în EUR și linia rămâne în EUR.
   */
  function alegeOferta(oferte, cotaTva, cursEur) {
    var curs = cursEur > 0 ? cursEur : 0, best = null;
    (oferte || []).forEach(function (of) {
      var p = pretBucFaraTva(of, cotaTva);
      if (p === null || (of.moneda !== 'RON' && of.moneda !== 'EUR')) return;
      var c = { oferta: of, pret: p, moneda: of.moneda, lei: of.moneda === 'RON' ? p : (curs ? p * curs : null) };
      if (!best) best = c;
      else if (c.lei !== null && best.lei !== null) { if (c.lei < best.lei) best = c; }
      else if (c.lei !== null) best = c;                              // un preț în lei bate „EUR fără curs”
      else if (best.lei === null && c.pret < best.pret) best = c;     // ambele în EUR, fără curs
    });
    return best;
  }

  /** Cantitățile parcului, din datele pașilor 1, 2 și 4. */
  function cantitatiParc(o) {
    var inv = nrInvertoare(o.pvMw, o.pac);
    var panouri = inv * (o.panouriPeInvertor > 0 ? o.panouriPeInvertor : 0);
    return {
      invertoare: inv, panouri: panouri, kwp: panouri * o.pmod / 1000,
      transformatoare: o.nTrafo > 0 ? o.nTrafo : 0,
      bess: o.bessMw > 0 && o.bessMwh > 0 ? 1 : 0             // un singur sistem complet, nu subansambluri
    };
  }

  /**
   * Devizul. linii: [{ nume, cantitate, unitate, pret, moneda }] — pret pe unitate, fără TVA; null = fără preț.
   * Liniile cu cantitate 0 nu intră. Lei și EUR se adună doar cu un curs scris de utilizator.
   */
  function deviz(linii, o) {
    var curs = o.cursEur > 0 ? o.cursEur : 0;
    var rez = { linii: [], lipsa: [], totalRon: 0, totalEur: 0 };
    linii.forEach(function (l) {
      if (!(l.cantitate > 0)) return;
      var arePret = l.pret > 0 && (l.moneda === 'RON' || l.moneda === 'EUR');
      var val = arePret ? l.cantitate * l.pret : null;
      rez.linii.push(Object.assign({}, l, { pret: arePret ? l.pret : null, valoare: val }));
      if (!arePret) rez.lipsa.push(l.nume);
      else if (l.moneda === 'RON') rez.totalRon += val;
      else rez.totalEur += val;
    });
    rez.complet = rez.linii.length > 0 && rez.lipsa.length === 0;
    rez.totalLei = rez.totalEur === 0 || curs ? rez.totalRon + rez.totalEur * curs : null;
    rez.tva = rez.totalLei === null ? null : rez.totalLei * o.cotaTva / 100;
    rez.totalCuTva = rez.totalLei === null ? null : rez.totalLei + rez.tva;
    rez.leiPeKwp = rez.complet && rez.totalLei !== null && o.kwp > 0 ? rez.totalLei / o.kwp : null;
    return rez;
  }

  /** Zile între două date scrise „AAAA-LL-ZZ”. */
  function zileIntre(a, b) {
    return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
  }

  var Calc = {
    casa: casa, nrInvertoare: nrInvertoare,
    pretBucFaraTva: pretBucFaraTva, alegeOferta: alegeOferta, cantitatiParc: cantitatiParc, deviz: deviz, zileIntre: zileIntre,
    SQRT3: SQRT3, SECTIUNI: SECTIUNI, ACB: ACB, ICU: ICU, HH: HH, GAMMA: GAMMA, K: K,
    RTE: RTE, ZI_ORE: ZI_ORE,
    DCAC_MIN: DCAC_MIN, DCAC_MAX: DCAC_MAX, dcAcLayout: dcAcLayout,
    nextStandard: nextStandard, stringPV: stringPV, cableCurrent: cableCurrent,
    voltageDrop: voltageDrop, cable: cable, trafo: trafo, bess: bess, pvAt: pvAt, pvBess: pvBess
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Calc;
  else root.Calc = Calc;
})(this);

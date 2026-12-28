/* Leagă pașii de calcul de celelalte unelte: din datele parcului iese schema pentru corector și numărul de dulapuri de baterie.
   Funcții pure: merg și în browser, și în Node (teste). */
(function (root) {
  'use strict';
  var K = typeof module !== 'undefined' && module.exports ? require('./corector.js') : root.Corector;

  var KW_PE_CIRCUIT = 850;     // peste atât împart puterea unui post pe mai multe circuite
  var CIRCUITE_MAX = 3;        // mai multe nu încap pe ecran
  // dulapul din proba bateriei (bess-lab, Plant.java)
  var DULAP = { kw: 100, kwh: 215 };

  function marime(amperi) {
    for (var i = 0; i < K.IN.length; i++) if (K.IN[i] >= amperi) return K.IN[i];
    return K.IN[K.IN.length - 1];
  }
  function n0(x) { return String(Math.round(x)); }

  /** Ce nu poate intra în corector, sau null. */
  function piedica(d) {
    if (Math.round(d.uJt * 1000) !== 400 && Math.round(d.uJt * 1000) !== 800) return 'Corectorul știe transformatoare cu ieșire de 0,4 sau 0,8 kV. Schimbă „Tensiune JT” în pasul 1.';
    if (d.uMt !== 20) return 'Corectorul știe rețele de 20 kV. Schimbă „Tensiune MT” în pasul 1.';
    if (K.KVA.indexOf(d.kva) < 0) return 'Corectorul știe transformatoare standard: ' + K.KVA.join(', ') + ' kVA. Schimbă puterea în pasul 1.';
    if (d.uk < 1) return 'Tensiunea de scurtcircuit uk trebuie să fie cel puțin 1 %. O schimbi în pasul 1.';
    return null;
  }

  /**
   * Un post de panouri și unul de baterie, desenate în întregime; celelalte sunt la fel.
   * Bateria are posturile ei: ziua se încarcă, seara dă energie, deci nu împarte transformatorul cu panourile.
   * @param d pvMw, bessMw, uMt și uJt în kV, kva, nTrafo, uk și cablu {l, mat, izo}
   */
  function schema(d) {
    var motiv = piedica(d);
    if (motiv) return { eroare: motiv };
    var s = { piese: [], leg: [] };
    function adauga(tip, sus, cifre) {
      var p = K.piesa(s, tip, 0, 0, cifre);
      s.piese.push(p);
      if (sus) s.leg.push([sus.id, p.id]);
      return p;
    }
    var retea = adauga('retea', null, { u: 20000 });
    function post(consumator, kw) {
      var mt = adauga('intrerupator', retea, { in: marime(d.kva / (Math.sqrt(3) * d.uMt)), icu: 25 });
      var trafo = adauga('trafo', mt, { s: d.kva, uk: d.uk, uJt: Math.round(d.uJt * 1000) });
      var tablou = adauga('tablou', adauga('intrerupator', trafo, { in: marime(d.kva / (Math.sqrt(3) * d.uJt)), icu: K.ICU[0] }), {});
      var n = Math.min(CIRCUITE_MAX, Math.max(1, Math.ceil(kw / KW_PE_CIRCUIT)));
      for (var i = 0; i < n; i++) {
        var br = adauga('intrerupator', tablou, { in: K.IN[0], icu: K.ICU[0] });
        var c = adauga('cablu', br, { l: d.cablu.l, s: d.cablu.mat === 'al' ? 16 : 2.5, mat: d.cablu.mat, izo: d.cablu.izo, poz: 'pamant' });
        adauga(consumator, c, { p: Math.round(kw / n * 10) / 10 });
      }
    }
    var posturiBaterie = d.bessMw > 0 ? Math.ceil(d.bessMw * 1000 / d.kva - 1e-9) : 0;
    if (d.pvMw > 0) post('panouri', d.pvMw * 1000 / d.nTrafo);
    if (posturiBaterie) post('baterie', d.bessMw * 1000 / posturiBaterie);

    // Întrerupătoarele de lângă transformator sunt după curentul lui, ca în pasul 3. Restul pornește de la cea mai mică mărime; corectorul spune cât trebuie, până nu mai are ce schimba.
    // Transformatorul rămâne cel ales de om: dacă e prea mic, asta trebuie să se vadă.
    for (var k = 0; k < 40; k++) {
      var fix = K.corecteaza(s).probleme.filter(function (p) { return p.fix && p.regula !== 'trafo'; })[0];
      if (!fix) break;
      s = K.aplica(s, fix.fix);
    }
    var parti = [];
    if (d.pvMw > 0) parti.push(d.nTrafo === 1 ? 'postul de panouri' : 'un post de panouri din ' + n0(d.nTrafo));
    if (posturiBaterie) parti.push(posturiBaterie === 1 ? 'postul bateriei' : 'un post de baterie din ' + posturiBaterie);
    return { schema: s, posturiBaterie: posturiBaterie, mesaj: 'Am desenat ' + parti.join(' și ') + '.' + (d.nTrafo > 1 || posturiBaterie > 1 ? ' Celelalte sunt la fel.' : '') };
  }

  /** Câte dulapuri ca acela din probă ar face bateria din proiect. */
  function dulapuri(mw, mwh) {
    if (!(mw > 0 && mwh > 0)) return 0;
    return Math.max(Math.ceil(mw * 1000 / DULAP.kw - 1e-9), Math.ceil(mwh * 1000 / DULAP.kwh - 1e-9));
  }

  var Parc = { schema: schema, dulapuri: dulapuri, DULAP: DULAP };
  if (typeof module !== 'undefined' && module.exports) module.exports = Parc;
  else root.Parc = Parc;
})(this);

/* Raportul scos din schemă: liste, materiale și calcule. Funcții pure: date(schema) → cifre, html(date) → pagina.
   Cifrele vin din corector.js; aici nu se calculează nicio regulă nouă. */
(function (root) {
  'use strict';
  var K = typeof module !== 'undefined' && module.exports ? require('./corector.js') : root.Corector;
  var SQRT3 = Math.sqrt(3);

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  /** Număr scris românește; d = câte zecimale. Fără d: o zecimală sub 100, altfel întreg. */
  function f(x, d) {
    if (d === undefined) d = Math.abs(x) < 100 ? 1 : 0;
    var p = Math.pow(10, d);
    return String(Math.round(x * p) / p).replace('.', ',');
  }
  function sectiune(x) { return (x.n > 1 ? x.n + ' × ' : '') + f(x.s, 1) + ' mmp'; }
  function felCablu(x) { return (x.mat === 'cu' ? 'cupru' : 'aluminiu') + ', ' + x.izo.toUpperCase(); }
  function difer(x) { return x.ddr === 'nu' ? '' : x.ddr + ' mA'; }

  function date(schema) {
    var rez = K.corecteaza(schema), D = rez.detalii, dupaId = {};
    schema.piese.forEach(function (x) { dupaId[x.id] = x; });
    var rau = rez.probleme.filter(function (p) { return p.nivel === 'rau'; });
    var o = { gata: rez.complet, gol: rez.gol, rau: rau, verifica: rez.probleme.filter(function (p) { return p.nivel !== 'rau'; }),
      alimentare: [], cabluri: [], intrerupatoare: [], consumatori: [], materiale: [], calcule: [], fara: [] };
    if (!rez.complet) return o;
    function nume(id) { return dupaId[id].nume; }
    function cu(tip) { return schema.piese.filter(function (x) { return x.tip === tip && D[x.id]; }); }
    o.fara = schema.piese.filter(function (x) { return !D[x.id]; }).map(function (x) { return x.nume; });

    /* --- alimentarea --- */
    cu('retea').forEach(function (x) {
      o.alimentare.push([x.nume, x.u >= 1000 ? f(x.u / 1000, 1) + ' kV' : x.u + ' V', 'scurtcircuit ' + f(x.isc, 1) + ' kA (dat de operator)']);
    });
    cu('trafo').forEach(function (x) {
      var d = D[x.id], inJt = x.s * 1000 / (SQRT3 * x.uJt);
      o.alimentare.push([x.nume, x.s + ' kVA, ' + f(D[d.parinte].u / 1000, 1) + ' / ' + f(x.uJt / 1000, 2) + ' kV, uk ' + f(x.uk, 1) + ' %', 'i se cer ' + f(d.S) + ' kVA (' + f(d.S / x.s * 100, 0) + ' %)']);
      o.calcule.push({ nume: x.nume, linii: [
        'curentul la ieșire = ' + x.s + ' × 1000 ÷ (1,732 × ' + x.uJt + ') = ' + f(inJt) + ' A',
        'scurtcircuitul la ieșire = ' + f(inJt) + ' × 100 ÷ ' + f(x.uk, 1) + ' = ' + f(d.isc / 1000, 1) + ' kA',
        'încărcarea = ' + f(d.S) + ' ÷ ' + x.s + ' = ' + f(d.S / x.s * 100, 0) + ' %'] });
    });

    /* --- consumatorii --- */
    schema.piese.filter(function (x) { return K.CONSUMATOR[x.tip] && D[x.id]; }).forEach(function (x) {
      var d = D[x.id], w = K.putere(x), faza = x.tip === 'prize' || x.tip === 'lumina';
      o.consumatori.push({ nume: x.nume, p: f(x.p, 2) + ' kW', faze: faza ? 'o fază' : 'trei faze', ib: d.ib, total: d.total === undefined ? null : d.total, lim: d.lim });
      var linii = [];
      if (x.tip === 'motor') linii.push('puterea aparentă = ' + f(x.p, 2) + ' ÷ (' + f(x.rand, 2) + ' × ' + f(x.cos, 2) + ') = ' + f(w.S, 2) + ' kVA');
      else if (faza) linii.push('puterea aparentă = ' + f(x.p, 2) + ' ÷ ' + f(x.cos, 2) + ' = ' + f(w.S, 2) + ' kVA');
      linii.push('curentul = ' + f(w.S, 2) + ' × 1000 ÷ ' + (faza ? '231' : '(1,732 × ' + d.u + ')') + ' = ' + f(d.ib) + ' A');
      if (d.total !== undefined) linii.push('căderea de tensiune până la el = ' + f(d.total, 2) + ' % ' + (d.total <= d.lim ? '≤' : '>') + ' ' + d.lim + ' %');
      o.calcule.push({ nume: x.nume, linii: linii });
    });

    /* --- cablurile --- */
    cu('cablu').forEach(function (x) {
      var d = D[x.id], prot = d.prot && dupaId[d.prot], uf = d.u / SQRT3;
      o.cabluri.push({
        nume: x.nume, de: nume(d.de), pana: d.pana.map(nume).join(', ') || '–', fel: felCablu(x), sectiune: sectiune(x), poz: x.poz === 'perete' ? 'pe perete' : 'în pământ',
        faze: d.mono ? 'o fază' : 'trei faze', l: x.l, ib: d.ib, in: prot ? prot.in : null, prot: prot ? prot.nume : null, iz: d.iz, du: d.du
      });
      var linii = [];
      if (prot && d.iz) linii.push('curentul: ' + f(d.ib) + ' A prin el; ' + prot.nume + ' (' + prot.in + ' A); cablul ține ' + f(d.iz) + ' A → ' +
        (d.ib <= prot.in && prot.in <= d.iz ? f(d.ib) + ' ≤ ' + prot.in + ' ≤ ' + f(d.iz) + ', bun' : 'NU respectă ' + f(d.ib) + ' ≤ ' + prot.in + ' ≤ ' + f(d.iz)));
      else linii.push('curentul prin el: ' + f(d.ib) + ' A' + (prot ? '' : '; fără întrerupător') + (d.iz ? '; cablul ține ' + f(d.iz) + ' A' : '; curentul pe care îl ține: din catalogul producătorului'));
      linii.push('căderea pe el = (' + f(d.i) + ' + ' + f(d.nul) + ') × ' + f(x.l, 1) + ' × ' + f(d.cos, 2) + ' ÷ (' + K.GAMMA[x.mat] + ' × ' + (x.n > 1 ? x.n + ' × ' : '') + f(x.s, 1) + ') = ' +
        f(d.du / 100 * uf, 2) + ' V din ' + f(uf, 0) + ' V = ' + f(d.du, 2) + ' %');
      o.calcule.push({ nume: x.nume, linii: linii });
    });

    /* --- întrerupătoarele --- */
    cu('intrerupator').forEach(function (x) {
      var d = D[x.id];
      o.intrerupatoare.push({ nume: x.nume, in: x.in, faze: d.mono ? 'o fază' : 'trei faze', ib: d.ib, icu: x.icu, isc: d.isc / 1000, ddr: difer(x), mt: d.u > 1000 });
      o.calcule.push({ nume: x.nume, linii: [
        'scurtcircuitul lângă el = ' + f(d.u / SQRT3, 0) + ' V ÷ √(' + f(d.x * 1000, 2) + '² + ' + f(d.r * 1000, 2) + '²) mΩ = ' + f(d.isc / 1000, 1) + ' kA ' + (d.isc / 1000 <= x.icu + 1e-9 ? '≤' : '>') + ' ' + f(x.icu, 1) + ' kA cât poate opri',
        'curentul prin el = ' + f(d.ib) + ' A ' + (d.ib <= x.in ? '≤' : '>') + ' ' + x.in + ' A'] });
    });

    /* --- materialele: piesele la fel se adună --- */
    var gramezi = {}, ordine = [];
    function aduna(cheie, nume, cat, um, sort) {
      if (!gramezi[cheie]) { gramezi[cheie] = { nume: nume, cat: 0, um: um, sort: sort }; ordine.push(cheie); }
      gramezi[cheie].cat += cat;
    }
    cu('trafo').forEach(function (x) { var n = 'Transformator ' + x.s + ' kVA, ' + f(D[D[x.id].parinte].u / 1000, 1) + ' / ' + f(x.uJt / 1000, 2) + ' kV, uk ' + f(x.uk, 1) + ' %'; aduna(n, n, 1, 'buc', [0, -x.s]); });
    cu('tablou').forEach(function () { aduna('tablou', 'Tablou electric', 1, 'buc', [1, 0]); });
    cu('intrerupator').forEach(function (x) {
      var d = D[x.id], n = 'Întrerupător ' + x.in + ' A, ' + f(x.icu, 1) + ' kA, ' + (d.u > 1000 ? 'medie tensiune' : d.mono ? 'o fază' : 'trei faze') + (difer(x) ? ', cu diferențial ' + difer(x) : '');
      aduna(n, n, 1, 'buc', [2, -x.in]);
    });
    cu('cablu').forEach(function (x) {
      var d = D[x.id], n = 'Cablu ' + felCablu(x) + ', ' + f(x.s, 1) + ' mmp, ' + (d.u > 1000 ? 'medie tensiune' : d.mono ? 'o fază' : 'trei faze');
      aduna(n, n, x.l * x.n, 'm', [3, -x.s]);
    });
    o.materiale = ordine.map(function (c) { return gramezi[c]; }).sort(function (a, b) { return a.sort[0] - b.sort[0] || a.sort[1] - b.sort[1]; });
    return o;
  }

  /* ---------- pagina ---------- */
  function tabel(clasa, cap, randuri) {
    return '<div class="rp-tabel"><table class="' + clasa + '"><thead><tr>' + cap.map(function (c) { return '<th scope="col">' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
      randuri.map(function (r) { return '<tr>' + r.map(function (c, i) { return (i ? '<td>' : '<th scope="row">') + esc(c) + (i ? '</td>' : '</th>'); }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function lista(titlu, pb) {
    return pb.length ? '<h3>' + titlu + '</h3><ol>' + pb.map(function (p) { return '<li><b>' + esc(p.titlu) + '.</b> ' + esc(p.deCe) + (p.solutie ? ' ' + esc(p.solutie) : '') + '</li>'; }).join('') + '</ol>' : '';
  }
  /** opt: { titlu, autor, data, desen (svg gata făcut), nuVerific: [texte] } */
  function html(o, opt) {
    var h = '<h1>' + esc(opt.titlu || 'Schemă electrică') + '</h1><p class="rp-sub">Raport din Corectorul de scheme, ' + esc(opt.data) + (opt.autor ? '. Întocmit de ' + esc(opt.autor) : '') + '</p>';
    h += o.rau.length ? '<p class="rp-stare bad"><b>Schema are ' + o.rau.length + (o.rau.length === 1 ? ' greșeală' : ' greșeli') + '.</b> Repar-o înainte să folosești listele de mai jos.</p>'
      : '<p class="rp-stare ' + (o.verifica.length ? 'partial' : 'ok') + '"><b>Nicio greșeală la verificările făcute.</b>' + (o.verifica.length ? ' Rămân ' + (o.verifica.length === 1 ? 'un lucru' : o.verifica.length + ' lucruri') + ' de verificat de om.' : '') + '</p>';
    h += lista('Greșeli', o.rau) + lista('De verificat de om', o.verifica);
    h += '<h2>1. Schema</h2><div class="rp-desen">' + opt.desen + '</div>';
    h += '<h2>2. Alimentarea</h2>' + tabel('', ['Piesa', 'Date', 'Observații'], o.alimentare);
    if (o.consumatori.length) h += '<h2>3. Consumatori și surse</h2>' + tabel('cifre', ['Nume', 'Putere', 'Faze', 'Curent', 'Cădere de tensiune', 'Voie'],
      o.consumatori.map(function (c) { return [c.nume, c.p, c.faze, f(c.ib) + ' A', c.total === null ? '–' : f(c.total, 1) + ' %', c.total === null ? '–' : c.lim + ' %']; }));
    if (o.cabluri.length) h += '<h2>4. Lista de cabluri</h2>' + tabel('cifre', ['Nume', 'De la', 'Până la', 'Cablu', 'Lungime', 'Trec prin el', 'Întrerupător', 'Ține', 'Cădere'],
      o.cabluri.map(function (c) { return [c.nume, c.de, c.pana, c.sectiune + ' ' + c.fel + ', ' + c.faze + ', ' + c.poz, f(c.l, 1) + ' m', f(c.ib) + ' A', c.in === null ? 'lipsește' : c.in + ' A', c.iz === null ? '–' : f(c.iz) + ' A', f(c.du, 1) + ' %']; }));
    if (o.intrerupatoare.length) h += '<h2>5. Întrerupătoare</h2>' + tabel('cifre', ['Nume', 'Amperi', 'Faze', 'Trec prin el', 'Scurtcircuit acolo', 'Poate opri', 'Diferențial'],
      o.intrerupatoare.map(function (c) { return [c.nume, c.in + ' A', c.mt ? 'medie tensiune' : c.faze, f(c.ib) + ' A', f(c.isc, 1) + ' kA', f(c.icu, 1) + ' kA', c.ddr || 'fără']; }));
    if (o.materiale.length) h += '<h2>6. Lista de materiale</h2>' + tabel('mat', ['Material', 'Cantitate'], o.materiale.map(function (m) { return [m.nume, f(m.cat, 1) + ' ' + m.um]; })) +
      '<p class="rp-mic">Lungimile sunt cele din schemă, fără rezervă. Numărul de fire (nul, pământ), tuburile, dozele și montajul nu sunt incluse.</p>';
    if (o.calcule.length) h += '<h2>7. Calculele</h2><p class="rp-mic">Căderea de tensiune: (curentul pe fază + curentul pe nul) × lungimea × cos φ ÷ (γ × secțiunea), cu γ = 56 la cupru și 34 la aluminiu. La o fază, nulul duce același curent ca faza; la trei faze echilibrate, nulul e 0. Consumatorii sunt socotiți toți porniți, dacă în tablou nu e scris alt procent.</p>' +
      '<div class="rp-calcule">' + o.calcule.map(function (c) { return '<div><h4>' + esc(c.nume) + '</h4>' + c.linii.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div>'; }).join('') + '</div>';
    h += '<h2>8. Reguli și limite</h2><p>Regulile: normativul I7-2011 cu modificările din 2023: protecția cablurilor (art. 4.3.2.1.1, 4.3.2.1.3, 4.3.3.1.1), scurtcircuitul (4.3.5.1), diferențialul (4.1.5.2.1), căderea de tensiune (5.2.5.1, 5.2.5.2), secțiunile minime (anexa 5.32). Curenții pe care îi țin cablurile: IEC 60364-5-52, tabelele B.52.2–B.52.5, cablu singur, aer la 30 °C sau pământ la 20 °C.</p>' +
      '<p><b>Nu s-a verificat:</b> ' + opt.nuVerific.map(esc).join('; ') + '.</p>' + (o.fara.length ? '<p><b>Lipsesc din liste</b>, pentru că nu primesc curent sau au tensiunea greșită: ' + esc(o.fara.join(', ')) + '.</p>' : '') +
      '<p><b>Document de lucru, pentru învățare.</b> Nu înlocuiește un proiect semnat de un proiectant autorizat.</p>';
    return h;
  }

  var Raport = { date: date, html: html };
  if (typeof module !== 'undefined' && module.exports) module.exports = Raport;
  else root.Raport = Raport;
})(this);

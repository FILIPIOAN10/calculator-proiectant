/* Desenul tabloului: aparatele văzute din față, pe șină, cu firele dintre ele. Funcție pură: tablou → text SVG și locul fiecărui șurub.
   Un rând are, de sus în jos: cablurile care pleacă în casă, bara de pământ, canalul de sus, aparatele, canalul de jos.
   Firele merg numai prin canale și prin marginea din stânga; fiecare nod primește culoarul lui, ca să nu se suprapună două fire diferite. */
(function (root) {
  'use strict';
  var T = typeof module !== 'undefined' && module.exports ? require('./tablou.js') : root.Tablou;
  var M = 54, LAT = M * T.PE_RAND;                       // un modul, un rând
  var CABLU = 104, SURUB_O = 116, BARA = 134, BARA_H = 16, APARAT = 150, PAS = 9;
  var CULORI = { L1: '#7a4520', L2: '#1c1c1c', L3: '#8b9197', N: '#1c5fd4', PE: '#3f9b3a' };

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function r1(x) { return Math.round(x * 10) / 10; }

  /** Culoarul fiecărui interval, ca două noduri diferite să nu stea unul peste altul. */
  function culoare(intervale) {
    var ocupat = [], unde = {};
    Object.keys(intervale).sort(function (a, b) { return intervale[a][0] - intervale[b][0] || (a < b ? -1 : 1); }).forEach(function (k) {
      var v = intervale[k], i = 0;
      while (ocupat[i] !== undefined && ocupat[i] > v[0] - 6) i++;
      ocupat[i] = v[1];
      unde[k] = i;
    });
    return { unde: unde, cate: ocupat.length };
  }
  function intinde(o, k, a, b) {
    if (!o[k]) o[k] = [Math.min(a, b), Math.max(a, b)];
    else o[k] = [Math.min(o[k][0], a, b), Math.max(o[k][1], a, b)];
  }

  /* ---------- aparatele ---------- */
  function surubSvg(x, y, r) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#a9b0b4" stroke="#4c555a"/><path d="M' + r1(x - r * 0.55) + ' ' + r1(y - r * 0.55) + 'l' + r1(r * 1.1) + ' ' + r1(r * 1.1) + 'm0 ' + r1(-r * 1.1) + 'l' + r1(-r * 1.1) + ' ' + r1(r * 1.1) + '" stroke="#20272b" stroke-width="2"/>';
  }
  function maneta(x, lat, culoare_) {
    return '<rect x="' + (x - lat / 2 - 4) + '" y="60" width="' + (lat + 8) + '" height="38" rx="2" fill="#c6ccd0"/>' +
      '<rect x="' + (x - lat / 2) + '" y="56" width="' + lat + '" height="34" rx="2" fill="' + culoare_ + '"/><text x="' + x + '" y="78" class="tb-man">I</text>';
  }
  function text(x, y, t, cls) { return '<text x="' + x + '" y="' + y + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(t) + '</text>'; }
  function fata(b, w) {
    var m = w / 2, s = '<rect class="tb-corp" x="1" y="0" width="' + (w - 2) + '" height="' + APARAT + '" rx="3"/>';
    s += '<path d="M1 36H' + (w - 1) + 'M1 114H' + (w - 1) + '" stroke="#c3cbcf"/>';
    if (b.fel === 'rep') {
      s = '<rect class="tb-corp" x="1" y="0" width="' + (w - 2) + '" height="' + APARAT + '" rx="3"/>';
      b.fire.forEach(function (k, i) { s += '<rect x="' + (i * M + 6) + '" y="8" width="' + (M - 12) + '" height="' + (APARAT - 16) + '" rx="3" fill="' + CULORI[k] + '" opacity=".28"/>' + text(i * M + M / 2, 80, k === 'L1' && b.fire.length === 2 ? 'L' : k, 'tb-mare'); });
      return s;
    }
    if (b.fel === 'releu') return s + '<rect x="' + (m - 34) + '" y="44" width="68" height="28" rx="3" fill="#1d2529"/><text x="' + m + '" y="64" class="tb-ecran">230 V</text>' +
      [-20, 0, 20].map(function (d) { return '<circle cx="' + (m + d) + '" cy="90" r="6" fill="#dfe4e7" stroke="#8c979c"/>'; }).join('') + text(m, 109, 'tensiune', 'tb-mic');
    if (b.fel === 'spd') return s + b.fire.map(function (k, i) { return '<rect x="' + (i * M + 15) + '" y="46" width="24" height="16" rx="2" fill="#3fae5a" stroke="#2b7c40"/>'; }).join('') + text(m, 84, 'SPD', 'tb-tare') + text(m, 102, 'tip 2', 'tb-mic');
    var dif = b.fel === 'dif' || b.fel === 'combinat';
    s += '<rect x="1" y="36" width="' + (w - 2) + '" height="5" fill="' + (dif ? '#1f56c4' : '#0f5e6e') + '"/>';
    if (w === M) return s + text(m, 53, b.scris, 'tb-tare') + maneta(m, 24, '#1b2226') + text(m, 109, '6 kA', 'tb-mic');
    var x = w - (w > 2 * M ? 60 : 34);
    s += maneta(x, w > 2 * M ? 56 : 34, dif ? '#1f56c4' : '#1b2226');
    s += '<text x="8" y="60" class="tb-tare tb-st">' + esc(b.fel === 'dif' ? b.scris.replace('A', ' A') : b.scris) + '</text>';
    s += '<text x="8" y="77" class="tb-mic tb-st">' + (dif ? (b.ma || 30) + ' mA' : '6 kA') + '</text>';
    if (dif) s += '<rect x="8" y="86" width="20" height="16" rx="3" fill="#e6eaec" stroke="#8c979c"/><text x="18" y="98" class="tb-mic">T</text>';
    return s;
  }

  /**
   * @param o { ales, surub, fir (ce e ales), stare, fire, suruburi (din corector), curat: true pentru tipar }
   */
  function deseneaza(t, o) {
    o = o || {};
    var asezat = T.asaza(t), noduri = T.suruburi(t), fire = T.firele(t), tri = t.faze === 3;
    var randuri = asezat.randuri.slice(), loc = {}, piese = [];
    while (randuri.length < asezat.are) randuri.push([]);
    var lin = tri ? ['L1', 'L2', 'L3', 'N'] : ['L1', 'N'];
    var dupaId = {};
    t.circuite.forEach(function (c) { dupaId[c.id] = c; });

    /* --- 1. pe orizontală: aparatele și șuruburile lor; y rămâne „sus”/„jos” până știm cât de înalte sunt canalele --- */
    randuri.forEach(function (rand, ri) {
      var x = 0;
      rand.forEach(function (b) {
        var w = b.lat * M, c = dupaId[b.id], sus, jos, id = b.id;
        function pol(i, n) { return n * M === w ? x + i * M + M / 2 : x + (i ? w - 15 : 15); }   // 1P+N într-un singur modul: două șuruburi mai mici
        sus = jos = c ? (c.faze === 3 ? lin : ['L', 'N']) : lin;
        b.fire = sus;
        if (id === 'spd') jos = ['PE'];
        sus.forEach(function (k, i) { loc[id + '.s.' + k] = { x: pol(i, sus.length), rand: ri, zona: 's', r: w === M ? 8 : 10 }; });
        jos.forEach(function (k, i) { loc[id + '.j.' + k] = { x: jos.length === 1 ? x + w / 2 : pol(i, jos.length), rand: ri, zona: 'j', r: w === M ? 8 : 10 }; });
        if (c || id === 'general') {   // cablul: pleacă în casă sau vine de la contor
          var cap = c ? id + '.o.' : 'retea.o.';
          sus.forEach(function (k, i) { loc[cap + k] = { x: w === M ? x + (i ? w - 11 : 11) : pol(i, sus.length), rand: ri, zona: 'o', r: w === M ? 6.5 : 8 }; });
          loc[cap + 'PE'] = { x: x + w / 2, rand: ri, zona: 'o', r: w === M ? 6.5 : 8 };
        }
        piese.push({ b: b, x: x, w: w, rand: ri, c: c });
        x += w;
      });
    });

    /* --- 2. drumul fiecărui fir: ce canale și ce margine folosește --- */
    var canale = {}, margini = {}, drumuri = [];
    function canal(p) { return p.rand + (p.zona === 'j' ? 'j' : 's'); }
    fire.forEach(function (f) {
      var ia = f[0], ib = f[1], k = T.cheie(f), bun = noduri[ia] === noduri[ib], net = bun ? noduri[ia] : k;
      if (ib === 'bara') { ib = f[0]; ia = 'bara'; }
      var a = loc[ia], b = loc[ib], d = { f: f, k: k, net: net, bun: bun, a: a, b: b };
      if (ia === 'bara' && b.zona !== 'j') d.fel = 'bara';                              // drept în sus sau în jos, până la bară
      else if (ia === 'bara') { d.fel = 'bara-jos'; intinde(canale[canal(b)] = canale[canal(b)] || {}, net, b.x, LAT + 14); }
      else if (canal(a) === canal(b) && Math.abs(a.x - b.x) < 8) d.fel = 'drept';
      else if (canal(a) === canal(b)) { d.fel = 'canal'; intinde(canale[canal(a)] = canale[canal(a)] || {}, net, a.x, b.x); }
      else {
        d.fel = 'margine';
        [a, b].forEach(function (p) { intinde(canale[canal(p)] = canale[canal(p)] || {}, net, -14, p.x); });
        var ord = function (p) { return p.rand * 2 + (p.zona === 'j' ? 1 : 0); };
        intinde(margini, net, ord(a) * 100, ord(b) * 100);
      }
      drumuri.push(d);
    });
    var cul = {}, y0 = 8, sus = [];
    randuri.forEach(function (_, ri) {
      var s = cul[ri + 's'] = culoare(canale[ri + 's'] || {}), j = cul[ri + 'j'] = culoare(canale[ri + 'j'] || {});
      var q = { y: y0 };
      q.canalS = y0 + BARA + BARA_H + 10;
      q.aparat = q.canalS + Math.max(1, s.cate) * PAS + 4;
      q.canalJ = q.aparat + APARAT + 10;
      q.jos = q.canalJ + Math.max(1, j.cate) * PAS + 10;
      if (!randuri[ri].length) { q.aparat = y0 + 20; q.jos = q.aparat + 60; q.gol = true; }
      sus.push(q);
      y0 = q.jos;
    });
    var mar = culoare(margini), stanga = 26 + Math.max(0, mar.cate) * 8, W = stanga + LAT + 34, H = y0 + 4;
    Object.keys(loc).forEach(function (id) {
      var p = loc[id], q = sus[p.rand];
      p.x += stanga;
      p.y = p.zona === 'o' ? q.y + SURUB_O : p.zona === 's' ? q.aparat + 16 : q.aparat + APARAT - 16;
    });
    function yCanal(p, net) { var c = canal(p); return (p.zona === 'j' ? sus[p.rand].canalJ : sus[p.rand].canalS) + cul[c].unde[net] * PAS; }

    /* --- 3. desenul --- */
    var s = '<rect class="tb-cutie" x="1" y="1" width="' + (W - 2) + '" height="' + (H - 2) + '" rx="8"/>';
    sus.forEach(function (q, ri) {
      if (q.gol) {
        s += '<rect class="tb-sina" x="' + stanga + '" y="' + (q.aparat + 16) + '" width="' + LAT + '" height="26"/>' + '<text class="tb-liber" x="' + (stanga + LAT / 2) + '" y="' + (q.aparat + 34) + '">rând liber, 12 locuri</text>';
        return;
      }
      s += '<rect class="tb-sina" x="' + (stanga - 6) + '" y="' + (q.aparat + 60) + '" width="' + (LAT + 12) + '" height="30"/>';
      var ocupat = randuri[ri].reduce(function (a, b) { return a + b.lat; }, 0);
      if (ocupat < T.PE_RAND) s += '<rect class="tb-gol" x="' + (stanga + ocupat * M + 2) + '" y="' + q.aparat + '" width="' + ((T.PE_RAND - ocupat) * M - 4) + '" height="' + APARAT + '" rx="3"/>' +
        '<text class="tb-liber" x="' + (stanga + (ocupat + T.PE_RAND) / 2 * M) + '" y="' + (q.aparat + 80) + '">' + (T.PE_RAND - ocupat === 1 ? 'liber' : (T.PE_RAND - ocupat) + ' libere') + '</text>';
      // bara de pământ; barele de pe rânduri sunt legate între ele în dreapta
      var bx = stanga - 6, by = q.y + BARA;
      s += '<g class="tb-surub tb-bara' + (o.surub === 'bara' ? ' ales' : '') + '" data-surub="bara"' + (o.curat ? '' : ' tabindex="0" role="button" aria-label="Bara de pământ, rândul ' + (ri + 1) + '"') + '><rect x="' + bx + '" y="' + by + '" width="' + (LAT + 26) + '" height="' + BARA_H + '" rx="2" fill="#d6b64c" stroke="#8a6f1d"/>';
      for (var i = 0; i < 24; i++) s += '<circle cx="' + (stanga + 13.5 + i * 27) + '" cy="' + (by + 8) + '" r="3.4" fill="#a4862c"/>';
      s += '</g>';
      if (ri && !sus[ri - 1].gol) s += '<path d="M' + (stanga + LAT + 22) + ' ' + (sus[ri - 1].y + BARA + BARA_H) + 'V' + by + '" class="tb-pe"/><path d="M' + (stanga + LAT + 22) + ' ' + (sus[ri - 1].y + BARA + BARA_H) + 'V' + by + '" class="tb-pe2"/>';
    });

    piese.forEach(function (p) {
      var q = sus[p.rand], x = stanga + p.x, b = p.b, st = (o.stare || {})[b.id], cls = 'tb-ap' + (o.ales === b.id ? ' ales' : '') + (st ? ' ' + st.nivel : '');
      var spune = b.nume + (p.c ? ', siguranță ' + p.c.in + ' A, fir ' + T.f(p.c.s) + ' mmp' : '');
      if (p.c || b.id === 'general') {   // cablul cu numele lui
        var lat = Math.min(p.w - 10, 60), cx = x + p.w / 2, numeScurt = p.c ? b.nume : 'de la contor', sec = (p.c ? (p.c.faze === 3 ? 5 : 3) + '×' + T.f(p.c.s) : (tri ? 5 : 3) + '×' + T.f(t.coloana.s));
        var maxL = 17, l1 = numeScurt, l2 = '';
        if (numeScurt.length > maxL) { var tai = numeScurt.lastIndexOf(' ', maxL); if (tai < 4) tai = maxL; l1 = numeScurt.slice(0, tai); l2 = numeScurt.slice(tai).trim(); if (l2.length > maxL) l2 = l2.slice(0, maxL - 1) + '…'; }
        s += '<g class="tb-cablu" data-ap="' + b.id + '"><rect x="' + (cx - lat / 2) + '" y="' + q.y + '" width="' + lat + '" height="' + (CABLU - 2) + '" rx="4"/>' +
          '<text transform="translate(' + r1(cx + (l2 ? -9 : -2)) + ' ' + (q.y + CABLU - 8) + ') rotate(-90)" class="tb-et">' + esc(l1) + '</text>' +
          (l2 ? '<text transform="translate(' + r1(cx + 4) + ' ' + (q.y + CABLU - 8) + ') rotate(-90)" class="tb-et">' + esc(l2) + '</text>' : '') +
          '<text transform="translate(' + r1(cx + (l2 ? 17 : 13)) + ' ' + (q.y + CABLU - 8) + ') rotate(-90)" class="tb-et2">' + sec + '</text></g>';
      } else s += '<text class="tb-nume" x="' + (x + p.w / 2) + '" y="' + (q.y + CABLU + 12) + '">' + esc(b.nume.replace('Releu de tensiune', 'Releu tensiune')) + '</text>';
      s += '<g class="' + cls + '" data-ap="' + b.id + '" transform="translate(' + x + ' ' + q.aparat + ')"' + (o.curat ? '' : ' tabindex="0" role="button" aria-label="' + esc(spune) + '"') + '>' + fata(b, p.w) + '</g>';
    });

    /* firele: întâi cele bune, apoi cele greșite, deasupra */
    var greu = o.fire || {};
    function drum(d) {
      var a = d.a, b = d.b, yb;
      if (d.fel === 'bara') { yb = sus[b.rand].y + BARA + (b.zona === 'o' ? 4 : BARA_H - 4); return 'M' + b.x + ' ' + b.y + 'V' + yb; }
      if (d.fel === 'bara-jos') return 'M' + b.x + ' ' + b.y + 'V' + yCanal(b, d.net) + 'H' + (stanga + LAT + 14) + 'V' + (sus[b.rand].y + BARA + BARA_H - 4);
      if (d.fel === 'drept') return 'M' + a.x + ' ' + a.y + 'L' + b.x + ' ' + b.y;
      if (d.fel === 'canal') return 'M' + a.x + ' ' + a.y + 'V' + yCanal(a, d.net) + 'H' + b.x + 'V' + b.y;
      return 'M' + a.x + ' ' + a.y + 'V' + yCanal(a, d.net) + 'H' + (stanga - 14 - mar.unde[d.net] * 8) + 'V' + yCanal(b, d.net) + 'H' + b.x + 'V' + b.y;
    }
    function culoarea(d) {
      var id = d.f[0], k = id === 'bara' ? 'PE' : id.split('.')[2], c = dupaId[id.split('.')[0]];
      return k === 'L' ? 'L' + (tri && c ? c.faza : 1) : k;
    }
    drumuri.sort(function (a, b) { return (greu[a.k] ? 1 : 0) - (greu[b.k] ? 1 : 0); }).forEach(function (d) {
      var p = drum(d), k = culoarea(d);
      s += '<g class="tb-fir' + (greu[d.k] ? ' ' + greu[d.k] : '') + (o.fir === d.k ? ' ales' : '') + '" data-fir="' + esc(d.k) + '">' +
        (greu[d.k] || o.fir === d.k ? '<path class="tb-halou" d="' + p + '"/>' : '') +
        '<path d="' + p + '" stroke="' + CULORI[k] + '" stroke-width="3.2" fill="none" stroke-linejoin="round"/>' +
        (k === 'PE' ? '<path d="' + p + '" class="tb-pe2"/>' : '') + (o.curat ? '' : '<path class="tb-prinde" d="' + p + '"/>') + '</g>';
    });

    /* șuruburile, peste fire */
    Object.keys(loc).forEach(function (id) {
      var p = loc[id], lipsa = (o.suruburi || {})[id];
      s += '<g class="tb-surub' + (o.surub === id ? ' ales' : '') + (lipsa ? ' lipsa' : '') + '" data-surub="' + id + '"' + (o.curat ? '' : ' tabindex="0" role="button" aria-label="' + esc(T.numeSurub(t, id)) + '"') + '>' +
        (p.zona === 'o' ? '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + p.r + '" fill="' + (/PE$/.test(id) ? CULORI.PE : /N$/.test(id) ? CULORI.N : CULORI['L' + (/L$/.test(id) ? (tri ? dupaId[id.split('.')[0]].faza : 1) : id.slice(-1))]) + '" stroke="#fff" stroke-width="1.5"/>' : surubSvg(p.x, p.y, p.r)) +
        (o.surub === id || lipsa ? '<circle class="tb-inel" cx="' + p.x + '" cy="' + p.y + '" r="' + (p.r + 4) + '"/>' : '') + '</g>';
      if (p.zona === 's' || (p.zona === 'j' && id === 'spd.j.PE')) {
        var k = id.split('.')[2];
        if (id.indexOf('rep.') !== 0) s += '<text class="tb-pol" x="' + p.x + '" y="' + (p.zona === 's' ? p.y + p.r + 8 : p.y - p.r - 3) + '">' + (k === 'L1' && !tri ? 'L' : k) + '</text>';
      }
    });
    /* semnul de pe aparatele cu observații */
    if (o.stare) piese.forEach(function (p) {
      var st = o.stare[p.b.id];
      if (st) s += '<g class="tb-semn ' + st.nivel + '" transform="translate(' + (stanga + p.x + p.w - 9) + ' ' + (sus[p.rand].aparat - 2) + ')"><circle r="10"/><text y="4">' + st.nr + '</text></g>';
    });
    return { svg: s, W: W, H: H, loc: loc, bare: sus.filter(function (q) { return !q.gol; }).map(function (q) { return { y: q.y + BARA, h: BARA_H, x: stanga - 6, w: LAT + 26 }; }), drumuri: drumuri };
  }

  var TablouDesen = { deseneaza: deseneaza, culoare: culoare };
  if (typeof module !== 'undefined' && module.exports) module.exports = TablouDesen;
  else root.TablouDesen = TablouDesen;
})(this);

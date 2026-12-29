/* Pagina „Fă tabloul”: pui aparate, tragi fire între șuruburi, apeși „Corectează”.
   Regulile sunt în tablou.js, desenul în tablou-desen.js; aici sunt butoanele, setările și foaia de tipărit. */
(function () {
  'use strict';
  var T = window.Tablou, D = window.TablouDesen, f = T.f;
  var STORE = 'tablou-v1', STORE_RAPORT = 'tablou-raport-v1';
  var SCARA_MIN = 0.85, SCARA_MAX = 1.15;

  var CE = {
    general: 'Oprește toată casa dintr-o mișcare. Curentul intră pe sus și iese pe jos.',
    dif: 'Te apără de electrocutare: compară curentul care pleacă pe fază cu cel care se întoarce pe nul. Dacă lipsește puțin, sare.',
    spd: 'Apără aparatele când cade un trăsnet pe linie: trimite surplusul în pământ. Se numește descărcător (SPD).',
    releu: 'Oprește casa când tensiunea e prea mare sau prea mică, de exemplu când se rupe nulul pe stradă. Normativul nu-l cere în orice casă.',
    rep: 'Împarte curentul la mai multe aparate, ca să nu strângi trei fire în același șurub.',
    bara: 'Aici se strâng toate firele galben-verzi, de pământ. Barele de pe rânduri sunt legate între ele.'
  };
  var CE_CIRCUIT = {
    lumina: 'Becurile din casă.', prize: 'Prizele obișnuite. Un circuit se face pentru 2 kW.', plita: 'Plita, pe circuitul ei.', cuptor: 'Cuptorul electric, pe circuitul lui.',
    spalat: 'Mașina de spălat, pe circuitul ei.', vase: 'Mașina de vase, pe circuitul ei.', boiler: 'Boilerul electric.', aer: 'Aerul condiționat.', centrala: 'Centrala termică.',
    pompa: 'Pompa de apă.', caldura: 'Pompa de căldură.', masina: 'Încărcătorul mașinii electrice.', solar: 'Invertorul panourilor solare. El dă curent, nu ia.', altul: 'Orice alt aparat.'
  };
  var NU_VERIFIC = [
    'dacă siguranța sare destul de repede la un defect la capătul unui cablu lung',
    'scurtcircuitul de la contor: presupun că nu trece de 6 kA, cât pot opri aparatele de casă',
    'cabluri puse mai multe în același tub sau prin izolație: atunci țin mai puțin decât scrie aici',
    'pornirea motoarelor mari',
    'legarea la pământ a casei: priza de pământ se măsoară la fața locului',
    'cât strângi șuruburile și ce scrie în fișa fiecărui aparat'
  ];

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function show(n) { return String(n).replace('.', ','); }
  function numar(t) { t = String(t).trim().replace(/\s/g, '').replace(',', '.'); return t === '' ? NaN : Number(t); }
  function copie(x) { return JSON.parse(JSON.stringify(x)); }

  /* ---------- starea ---------- */
  var tablou = incarca(), inapoi = [], rez = null, expirat = false;
  var ales = null;      // aparatul ales: id sau 'bara'
  var fir = null;       // firul ales (cheia lui)
  var surub = null;     // șurubul de la care pleacă firul nou
  var el, svg, cutie, spune, desenat;

  function incarca() {
    try {
      var t = JSON.parse(localStorage.getItem(STORE));
      if (t && t.circuite && t.dif) { T.corecteaza(t); D.deseneaza(t); return t; }
    } catch (e) { /* nimic salvat sau stricat: pornim cu exemplul */ }
    return T.exemplu();
  }
  function salveaza() { try { localStorage.setItem(STORE, JSON.stringify(tablou)); } catch (e) { /* fără memorie, ține cât e deschisă pagina */ } }
  function circuit(id) { return tablou.circuite.filter(function (c) { return c.id === id; })[0]; }
  function dif(id) { return tablou.dif.filter(function (d) { return d.id === id; })[0]; }
  function exista(id) { return id === 'bara' || id === 'general' || (/^(spd|releu)$/.test(id) && tablou[id]) || (id === 'rep' && tablou.repartitor) || !!circuit(id) || !!dif(id); }

  function schimba(nou, pastreazaRezultat) {
    inapoi.push(JSON.stringify(tablou));
    if (inapoi.length > 60) inapoi.shift();
    tablou = nou;
    var s = T.suruburi(tablou);   // firele aparatelor șterse se uită, ca să nu apară la un aparat nou
    tablou.puse = (tablou.puse || []).filter(function (x) { return s[x[0]] && s[x[1]]; });
    tablou.scoase = (tablou.scoase || []).filter(function (k) { return k.split('|').every(function (x) { return s[x]; }); });
    if (!pastreazaRezultat && rez) { rez = null; expirat = true; }
    if (ales && !exista(ales)) ales = null;
    salveaza();
  }
  function inlocuieste(nou, mesaj) {
    schimba(nou);
    rez = null; expirat = false; ales = fir = surub = null;
    deseneaza();
    cutie.scrollTo(0, 0);
    spune(mesaj);
  }
  function corecteaza() { rez = T.corecteaza(tablou); expirat = false; surub = null; deseneaza(); }

  /* ---------- desenul ---------- */
  function stari() {
    if (!rez) return {};
    var s = copie(rez.stare);
    if (s.coloana && !s.general) s.general = s.coloana;   // cablul de la contor se vede la general
    return s;
  }
  function deseneazaTabla() {
    desenat = D.deseneaza(tablou, { ales: ales, fir: fir, surub: surub, stare: rez && stari(), fire: rez && rez.fire, suruburi: rez && rez.suruburi });
    var scara = Math.max(SCARA_MIN, Math.min(SCARA_MAX, (cutie.clientWidth - 2 || desenat.W) / desenat.W));
    svg.setAttribute('viewBox', '0 0 ' + desenat.W + ' ' + desenat.H);
    svg.style.width = desenat.W * scara + 'px';
    svg.style.height = desenat.H * scara + 'px';
    svg.innerHTML = desenat.svg;
  }
  function arata(id) {
    var g = svg.querySelector(id === 'bara' ? '.tb-bara' : '.tb-ap[data-ap="' + id + '"]');
    if (!g) return;
    var a = g.getBoundingClientRect(), b = cutie.getBoundingClientRect();
    if (a.left < b.left || a.right > b.right) cutie.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2;
    if (a.top < 70 || a.bottom > window.innerHeight) g.scrollIntoView({ block: 'center' });
  }

  /* ---------- firele ---------- */
  function leaga(a, b) {
    surub = null;
    if (a === b) { deseneaza(); return; }
    var k = T.cheie([a, b]);
    if (T.firele(tablou).some(function (x) { return T.cheie(x) === k; })) { fir = k; ales = null; deseneaza(); spune('Firul acesta e deja tras.'); return; }
    schimba(T.trageFir(tablou, a, b));
    fir = k; ales = null;
    deseneaza();
    spune('Fir tras: ' + T.numeSurub(tablou, a) + ' → ' + T.numeSurub(tablou, b) + '.');
  }
  function apasaSurub(id) {
    if (surub) { leaga(surub, id); return; }
    surub = id; ales = fir = null;
    deseneaza();
  }
  function scoateFirul() {
    var k = fir;
    fir = null;
    schimba(T.scoateFir(tablou, k));
    deseneaza();
    spune('Am scos firul. „Înapoi” îl pune la loc.');
  }
  function alege(id) {
    ales = id; fir = surub = null;
    deseneaza();
    arataCifre();
  }

  /** Mouse, deget: apeși două șuruburi pe rând sau tragi de la unul la altul. */
  function mutare() {
    var t = null;
    function punct(e) {
      var r = svg.getBoundingClientRect(), k = desenat.W / r.width;
      return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k, k: k };
    }
    function surubLa(p) {   // cel mai apropiat, ca să nimerești și cu degetul
      var bun = null, d = 13 * Math.max(1, p.k);
      Object.keys(desenat.loc).forEach(function (id) {
        var q = desenat.loc[id], e = Math.sqrt((q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y));
        if (e < d) { d = e; bun = id; }
      });
      if (!bun && desenat.bare.some(function (b) { return p.y > b.y - 2 && p.y < b.y + b.h + 2 && p.x > b.x && p.x < b.x + b.w; })) bun = 'bara';
      return bun;
    }
    svg.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      var p = punct(e), id = surubLa(p);
      t = { id: id, p: p, tinta: e.target };
      if (id) svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', function (e) {
      if (!t || !t.id) return;
      var p = punct(e);
      if (!t.trage && Math.abs(p.x - t.p.x) + Math.abs(p.y - t.p.y) < 14) return;
      if (!t.trage) {
        t.trage = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        t.trage.setAttribute('class', 'tb-trage');
        svg.appendChild(t.trage);
      }
      var a = desenat.loc[t.id] || t.p;
      t.trage.setAttribute('d', 'M' + a.x + ' ' + a.y + 'L' + p.x + ' ' + p.y);
    });
    svg.addEventListener('pointerup', function (e) {
      if (!t) return;
      var q = t, p = punct(e), id = surubLa(p);
      t = null;
      if (q.trage) {
        q.trage.remove();
        if (id && id !== q.id) leaga(q.id, id);
        else spune('Trage firul până la alt șurub.');
        return;
      }
      if (q.id) { apasaSurub(q.id); return; }
      var w = q.tinta.closest('.tb-fir'), a = q.tinta.closest('[data-ap]');
      if (w) { fir = w.dataset.fir; ales = surub = null; deseneaza(); arataCifre(); }
      else if (a) alege(a.dataset.ap);
      else if (ales || fir || surub) { ales = fir = surub = null; deseneaza(); }
    });
    svg.addEventListener('pointercancel', function () { if (t && t.trage) t.trage.remove(); t = null; });
    svg.addEventListener('keydown', function (e) {
      var s = e.target.closest('.tb-surub'), a = e.target.closest('.tb-ap');
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (s) { apasaSurub(s.dataset.surub); focus('[data-surub="' + s.dataset.surub + '"]'); }
      else if (a) { alege(a.dataset.ap); focus('.tb-ap[data-ap="' + a.dataset.ap + '"]'); }
    });
  }
  function focus(cauta) { var g = svg.querySelector(cauta); if (g) g.focus({ preventScroll: true }); }
  /** Setările: pe telefon sunt sub desen, pe ecran mare în coloana din stânga, care se derulează singură. */
  function arataCifre() {
    var c = el.querySelector('.cs-cifre'), s = el.querySelector('.cs-stanga');
    if (window.innerWidth < 900) c.scrollIntoView({ block: 'start' });
    else s.scrollTop += c.getBoundingClientRect().top - s.getBoundingClientRect().top;
  }

  /* ---------- setările ---------- */
  function camp(ce, id, nume, eticheta, o) {
    var i = 'tb-' + ce + '-' + nume, val = o.val, ctl;
    var date = ' id="' + i + '" data-ce="' + ce + '" data-id="' + id + '" data-camp="' + nume + '"';
    if (o.alege) ctl = '<select' + date + '>' + o.alege.map(function (x) { return '<option value="' + esc(JSON.stringify(x[0])) + '"' + (x[0] === val ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select>';
    else ctl = '<input' + date + ' type="text" autocomplete="off"' + (o.text ? ' maxlength="30"' : ' inputmode="decimal" data-min="' + o.min + '" data-max="' + o.max + '"') + ' value="' + esc(o.text ? val : show(val)) + '">';
    return '<div class="field' + (o.lat ? ' wide' : '') + '"><label for="' + i + '">' + eticheta + '</label><div class="wrap">' + ctl + (o.unit ? '<span class="unit">' + o.unit + '</span>' : '') + '</div><small class="err" hidden></small>' + (o.ajutor ? '<small class="cs-ajutor">' + o.ajutor + '</small>' : '') + '</div>';
  }
  function lista(valori, unitate) { return valori.map(function (x) { return [x, show(x) + ' ' + unitate]; }); }
  var DA_NU = function (da, nu) { return [[true, da], [false, nu]]; };

  function deseneazaCasa() {
    var t = tablou;
    el.querySelectorAll('[data-faze]').forEach(function (b) { b.setAttribute('aria-pressed', Number(b.dataset.faze) === t.faze); });
    el.querySelector('.tb-casa-in').innerHTML = '<div class="fields">' +
      camp('tablou', '', 'loc', 'Unde e', { val: t.loc, alege: [['casa', 'Casă'], ['apartament', 'Apartament']] }) +
      camp('tablou', '', 'aerian', 'Curentul vine', { val: t.aerian, alege: DA_NU('pe stâlpi', 'pe sub pământ') }) +
      camp('tablou', '', 'contor', 'Siguranța de la contor', { val: t.contor, alege: [[null, 'nu știu']].concat(lista(T.IN, 'A')) }) +
      camp('tablou', '', 'ks', 'Cât merge deodată', { val: t.ks, unit: '%', min: 10, max: 100 }) +
      camp('coloana', '', 'l', 'De la contor la tablou', { val: t.coloana.l, unit: 'm', min: 0.5, max: 300 }) +
      camp('coloana', '', 's', 'Firul de la contor', { val: t.coloana.s, alege: lista(T.SECTIUNI, 'mmp') }) +
      camp('tablou', '', 'cutie', 'Cutia', { val: t.cutie, lat: true, alege: T.CUTII.map(function (x) { return [x, x + ' locuri, ' + x / T.PE_RAND + (x === T.PE_RAND ? ' rând' : ' rânduri')]; }) }) + '</div>';
  }
  function cheama(text) { return '<p class="cs-ce">' + text + '</p>'; }
  function deseneazaCifre() {
    var box = el.querySelector('.cs-cifre-in'), h = '', c, d, x;
    if (surub) h = cheama('<b>Firul pleacă de la ' + esc(T.numeSurub(tablou, surub)) + '.</b> Apasă acum șurubul unde duci firul.') + '<div class="cs-rand"><button type="button" class="btn slab" data-do="renunta">Renunță</button></div>';
    else if (fir) {
      x = fir.split('|');
      h = probleme(function (p) { return p.fire.indexOf(fir) >= 0; }) + cheama('Fir între <b>' + esc(T.numeSurub(tablou, x[0])) + '</b> și <b>' + esc(T.numeSurub(tablou, x[1])) + '</b>.') + '<div class="cs-rand"><button type="button" class="btn slab rosu" data-do="scoate-fir">Scoate firul</button></div>';
    } else if (!ales) h = cheama('Apasă un aparat din desen ca să-i schimbi amperii, firul sau numele.') + cheama('Ca să tragi un fir, apasă un șurub, apoi alt șurub.');
    else {
      h = probleme(function (p) { return p.id === ales || (ales === 'general' && p.id === 'coloana'); });
      if ((c = circuit(ales))) {
        var ib = T.curentul(c), tri = tablou.faze === 3;
        h += cheama(CE_CIRCUIT[c.tip]) + '<p class="cs-info tb-info">' + info(c, ib) + '</p><div class="fields">' +
          camp('circuit', c.id, 'nume', 'Numele', { val: c.nume, text: true, lat: true }) +
          camp('circuit', c.id, 'p', 'Puterea', { val: c.p, unit: 'kW', min: 0.01, max: 40 }) + camp('circuit', c.id, 'l', 'Cât cablu', { val: c.l, unit: 'm', min: 0.5, max: 300 }) +
          camp('circuit', c.id, 'in', 'Siguranța', { val: c.in, alege: lista(T.IN, 'A') }) + camp('circuit', c.id, 's', 'Firul', { val: c.s, alege: lista(T.SECTIUNI, 'mmp') }) +
          (tri && T.TIPURI[c.tip].tri ? camp('circuit', c.id, 'faze', 'Aparatul e', { val: c.faze, alege: [[1, 'pe o fază'], [3, 'pe trei faze']] }) : '') +
          (tri && c.faze === 1 ? camp('circuit', c.id, 'faza', 'Pe ce fază', { val: c.faza, alege: [[1, 'L1'], [2, 'L2'], [3, 'L3']] }) : '') +
          camp('circuit', c.id, 'dif', 'Diferențialul (contra electrocutării)', { val: c.dif, lat: true, alege: tablou.dif.map(function (q) { return [q.id, T.numeDif(tablou, q.id) + ', ' + q.in + ' A']; }).concat([['propriu', 'Are unul doar al lui'], ['nu', 'Fără diferențial'], ['nou', 'Pune un diferențial nou']]) }) +
          '</div>' + sterge('Șterge circuitul');
      } else if ((d = dif(ales))) {
        h += cheama(CE.dif) + '<div class="fields">' + camp('dif', d.id, 'in', 'Cât curent ține', { val: d.in, alege: lista(T.IN_DIF, 'A') }) +
          camp('dif', d.id, 'ma', 'Când sare', { val: d.ma, alege: [[10, '10 mA'], [30, '30 mA (pentru oameni)'], [300, '300 mA (contra incendiului)']] }) +
          camp('dif', d.id, 'tip', 'Tipul', { val: d.tip, lat: true, alege: [['A', 'A (cel de acum)'], ['AC', 'AC (cel vechi)']] }) + '</div>' + sterge('Șterge diferențialul');
      } else if (ales === 'general') {
        var m = T.masoara(tablou);
        h += cheama(CE.general) + '<p class="cs-info tb-info">Casa cere cam ' + f(m.ig) + ' A' + (tablou.faze === 3 ? ' pe faza cea mai încărcată' : '') + '.</p><div class="fields">' + camp('general', '', 'in', 'Câți amperi', { val: tablou.general.in, lat: true, alege: lista(T.IN, 'A') }) + '</div>';
      } else h += cheama(CE[ales]) + (ales === 'bara' ? '' : sterge('Scoate-l din tablou'));
    }
    box.innerHTML = h;
  }
  function info(c, ib) {
    return (c.tip === 'solar' ? 'Dă ' : 'Trage ') + f(ib) + ' A. Siguranța sare peste ' + c.in + ' A. Firul de ' + f(c.s) + ' mmp ține ' + f(T.iz(c.faze, c.s)) + ' A.';
  }
  function sterge(text) { return '<div class="cs-rand"><button type="button" class="btn slab rosu" data-do="sterge">' + text + '</button></div>'; }
  function probleme(care) {
    var a = rez ? rez.probleme.filter(care) : [];
    return a.length ? '<div class="cs-lista">' + a.map(card).join('') + '</div>' : '';
  }

  function scrieCamp(x) {
    var d = x.dataset, val, msg = '';
    if (x.tagName === 'SELECT') val = JSON.parse(x.value);
    else if (d.camp === 'nume') { val = x.value.trim(); if (!val) return; }
    else {
      val = numar(x.value);
      msg = !isFinite(val) ? 'Scrie un număr.' : val < Number(d.min) ? 'Minim ' + show(d.min) + '.' : val > Number(d.max) ? 'Maxim ' + show(d.max) + '.' : '';
      var err = x.closest('.field').querySelector('.err');
      err.textContent = msg; err.hidden = !msg;
      x.classList.toggle('invalid', !!msg);
      x.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }
    if (msg) return;
    var t = copie(tablou), tinta = d.ce === 'tablou' ? t : d.ce === 'general' ? t.general : d.ce === 'coloana' ? t.coloana : (d.ce === 'dif' ? t.dif : t.circuite).filter(function (q) { return q.id === d.id; })[0];
    if (!tinta || tinta[d.camp] === val) return;
    if (d.camp === 'dif' && val === 'nou') val = T.difNou(t).id;
    tinta[d.camp] = val;
    if (d.camp === 'faze' && val === 3 && T.TIPURI[tinta.tip].p3 && tinta.p === T.TIPURI[tinta.tip].p) tinta.p = T.TIPURI[tinta.tip].p3;
    var doarNume = d.camp === 'nume';
    schimba(t, doarNume);
    if (doarNume && rez) rez = T.corecteaza(tablou);
    if (x.tagName === 'SELECT') {   // lista rămâne aleasă după redesenare
      var id = x.id;
      deseneaza();
      var y = document.getElementById(id);
      if (y) y.focus({ preventScroll: true });
    } else {                        // în mijlocul scrisului nu refac câmpul
      deseneazaTabla(); deseneazaRezultat(); butoane();
      var c = circuit(ales), i = el.querySelector('.tb-info');
      if (c && i) i.textContent = info(c, T.curentul(c));
      if (!rez) el.querySelectorAll('.cs-cifre-in .cs-lista').forEach(function (n) { n.remove(); });
    }
  }

  /* ---------- rezultatul ---------- */
  function card(p) {
    var i = rez.probleme.indexOf(p), unde = p.id === 'coloana' ? 'general' : exista(p.id) ? p.id : '';
    return '<div class="card ' + (p.nivel === 'rau' ? 'bad' : 'partial') + '"><div class="head"><span class="title"><span class="cs-nr">' + p.nr + '</span>' + esc(p.titlu) + '</span></div>' +
      '<p class="why">' + esc(p.deCe) + '</p>' + (p.solutie ? '<p class="cs-sol"><b>Ce faci:</b> ' + esc(p.solutie) + '</p>' : '') +
      (p.calcul ? '<details class="calc"><summary>Vezi calculul</summary><div class="formula tb-formula">' + esc(p.calcul) + '</div></details>' : '') +
      '<div class="cs-rand">' + (p.fix ? '<button type="button" class="btn" data-fix="' + i + '">Pune soluția</button>' : '') +
      (unde ? '<button type="button" class="btn slab arata" data-vezi="' + unde + '">Arată în desen</button>' : '') + '</div></div>';
  }
  function deseneazaRezultat() {
    var jos = el.querySelector('.cs-rez'), sus = el.querySelector('.cs-verdict'), h;
    el.querySelector('.cs-nota').textContent = expirat ? 'Ai schimbat tabloul. Apasă din nou „Corectează”.' : '';
    jos.innerHTML = '';
    if (!rez) { sus.innerHTML = ''; return; }
    if (rez.gol) { sus.innerHTML = '<div class="hero partial"><div class="big">Tabloul e gol</div><p>Alege din listă ce ai în casă.</p></div>'; return; }
    var rau = rez.probleme.filter(function (p) { return p.nivel === 'rau'; }).length, ver = rez.probleme.length - rau;
    if (rau) h = '<div class="hero bad"><div class="big">Am găsit <b>' + rau + '</b> ' + (rau === 1 ? 'greșeală' : 'greșeli') + '</div><p>Apasă ce e roșu în desen sau citește lista de sub el.</p></div>';
    else if (ver) h = '<div class="hero partial"><div class="big">Nicio greșeală, dar ' + (ver === 1 ? 'un lucru' : ver + ' lucruri') + ' de verificat</div><p>Merge și așa, dar uită-te și la ele.</p></div>';
    else h = '<div class="hero ok"><div class="big">Nicio greșeală la ce știu să verific</div><p>Poți tipări foaia cu desenul, circuitele și materialele.</p></div>';
    sus.innerHTML = h + '<button type="button" class="btn slab cs-mare" data-do="raport">Fă foaia de tipărit</button>';
    if (rez.probleme.length) jos.innerHTML = '<div class="cs-lista">' + rez.probleme.map(card).join('') + '</div>';
  }
  function butoane() { el.querySelector('[data-do="inapoi"]').disabled = !inapoi.length; el.querySelector('.cs-indemn').textContent = surub ? 'Apasă șurubul unde duci firul.' : 'Apasă un șurub ca să tragi un fir, sau un aparat ca să-l schimbi.'; el.classList.toggle('tri', tablou.faze === 3); }
  /** Mesajele de deasupra apar și dispar; desenul rămâne pe loc sub deget. */
  function deseneaza() {
    var y = cutie.getBoundingClientRect(), tine = y.top < window.innerHeight * 0.7 && y.top < 200 && y.bottom > 0;
    refa();
    var d = cutie.getBoundingClientRect().top - y.top;
    if (tine && Math.abs(d) > 1) window.scrollBy(0, d);
  }
  function refa() { deseneazaTabla(); deseneazaCasa(); deseneazaCifre(); deseneazaRezultat(); butoane(); }

  /* ---------- foaia de tipărit ---------- */
  var antet = { titlu: '', autor: '' };
  try { var vechi = JSON.parse(localStorage.getItem(STORE_RAPORT)); if (vechi) antet = { titlu: String(vechi.titlu || ''), autor: String(vechi.autor || '') }; } catch (e) { /* pornește gol */ }
  function tabel(cap, randuri, clasa) {
    return '<div class="rp-tabel"><table class="' + (clasa || 'cifre') + '"><thead><tr>' + cap.map(function (c) { return '<th scope="col">' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
      randuri.map(function (r) { return '<tr>' + r.map(function (c, i) { return (i ? '<td>' : '<th scope="row">') + esc(c) + (i ? '</td>' : '</th>'); }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function scrieRaport() {
    var t = tablou, r = T.corecteaza(t), m = r.masuri, d = D.deseneaza(t, { curat: true }), z = new Date(), doua = function (n) { return (n < 10 ? '0' : '') + n; };
    var rau = r.probleme.filter(function (p) { return p.nivel === 'rau'; }), ver = r.probleme.length - rau.length;
    var h = '<h1>' + esc(antet.titlu.trim() || 'Tablou electric') + '</h1><p class="rp-sub">' + (t.faze === 3 ? 'Trifazat' : 'Monofazat') + ', ' + (t.loc === 'casa' ? 'casă' : 'apartament') + '. ' + doua(z.getDate()) + '.' + doua(z.getMonth() + 1) + '.' + z.getFullYear() + (antet.autor.trim() ? '. Făcut de ' + esc(antet.autor.trim()) : '') + '</p>';
    h += rau.length ? '<p class="rp-stare bad"><b>Tabloul are ' + rau.length + (rau.length === 1 ? ' greșeală' : ' greșeli') + '.</b> Repar-o înainte să cumperi ceva.</p>'
      : '<p class="rp-stare ' + (ver ? 'partial' : 'ok') + '"><b>Nicio greșeală la verificările făcute.</b>' + (ver ? ' Rămân ' + (ver === 1 ? 'un lucru' : ver + ' lucruri') + ' de verificat.' : '') + '</p>';
    if (r.probleme.length) h += '<ol>' + r.probleme.map(function (p) { return '<li><b>' + esc(p.titlu) + '.</b> ' + esc(p.deCe) + ' ' + esc(p.solutie) + '</li>'; }).join('') + '</ol>';
    h += '<h2>1. Tabloul</h2><div class="rp-desen tb-rp"><svg class="tb-svg" role="img" aria-label="Tabloul văzut din față" viewBox="0 0 ' + d.W + ' ' + d.H + '">' + d.svg + '</svg></div>';
    h += '<h2>2. Circuitele</h2><p class="rp-mic">Lista aceasta se lipește și pe ușa tabloului.</p>' + tabel(['Nr.', 'Circuit', 'Siguranță', 'Diferențial', 'Cablu', 'Faza', 'Putere', 'Lungime'], t.circuite.map(function (c, i) {
      return [i + 1, c.nume, 'C' + c.in, c.dif === 'propriu' ? 'al lui, 30 mA' : c.dif === 'nu' ? 'fără' : T.numeDif(t, c.dif), (c.faze === 3 ? 5 : 3) + ' × ' + f(c.s) + ' mmp', c.faze === 3 ? 'L1, L2, L3' : t.faze === 3 ? 'L' + c.faza : 'L', f(c.p, 2) + ' kW', f(c.l) + ' m'];
    }));
    h += '<h2>3. Ce cumperi</h2>' + tabel(['Material', 'Cantitate'], T.materiale(t).map(function (x) { return [x.nume, f(x.cate) + ' ' + x.unitate]; }), 'mat') + '<p class="rp-mic">Cablurile sunt fără rezervă. Dozele, tuburile și firele scurte din tablou nu sunt în listă.</p>';
    h += '<h2>4. Calculele</h2><p>Casa cere ' + f(m.ig) + ' A din ' + f(m.pi) + ' kW puși, cu ' + show(t.ks) + ' % porniți deodată. Generalul e de ' + t.general.in + ' A. De la contor se pierd ' + f(m.duColoana, 2) + ' % din tensiune.</p>' +
      tabel(['Circuit', 'Trage', 'Siguranța', 'Firul ține', 'Cât se pierde', 'Voie'], t.circuite.map(function (c) { var x = m.c[c.id]; return [c.nume, f(x.ib) + ' A', c.in + ' A', f(x.iz) + ' A', f(x.total, 1) + ' %', x.lim + ' %']; }));
    h += '<h2>5. Reguli și limite</h2><p>Regulile: normativul I7-2011 cu modificările din 2023. Curenții pe care îi țin cablurile: IEC 60364-5-52, cablu de cupru singur, în tub, în perete, la 30 °C.</p><p><b>Nu s-a verificat:</b> ' + NU_VERIFIC.map(esc).join('; ') + '.</p>' +
      '<p><b>Document de lucru, pentru învățare.</b> Tabloul se execută și se verifică de un electrician autorizat ANRE.</p>';
    el.querySelector('.rp').innerHTML = h;
  }
  function raport(deschis) {
    if (deschis) scrieRaport();
    el.classList.toggle('cu-raport', deschis);
    if (!deschis) deseneazaTabla();
    window.scrollTo(0, 0);
    el.querySelector(deschis ? '[data-do="tipareste"]' : '[data-do="corecteaza"]').focus({ preventScroll: true });
  }
  function tipareste() {
    var titlu = document.title;   // browserul îl pune ca nume al fișierului PDF
    document.title = antet.titlu.trim() || 'Tablou electric';
    window.addEventListener('afterprint', function pus() { document.title = titlu; window.removeEventListener('afterprint', pus); });
    window.print();
  }

  /* ---------- pagina ---------- */
  function buton(ce, text) { return '<button type="button" class="btn slab" data-do="' + ce + '">' + text + '</button>'; }
  function monteaza(panou, toast) {
    el = panou; spune = toast;
    el.innerHTML = '<p class="intro">Alegi ce ai în casă, pui siguranțele și tragi firele. Apeși „Corectează”: ce e greșit se face roșu și îți spune de ce și ce pui în loc.</p>' +
      '<div class="cs tb">' +
      '<div class="cs-stanga"><div class="box cs-piese"><h2>1. Casa ta</h2>' +
        '<div class="tb-faze" role="group" aria-label="Câte faze ai"><button type="button" data-faze="1">Monofazat<small>230 V, 2 fire</small></button><button type="button" data-faze="3">Trifazat<small>400 V, 4 fire</small></button></div>' +
        '<details class="more tb-detalii"><summary>Contor, cablu, cutie</summary><div class="tb-casa-in"></div></details>' +
        '<h2>2. Ce ai în casă?</h2><div class="tb-paleta">' + Object.keys(T.TIPURI).map(function (k) { return '<button type="button" data-pune="' + k + '">' + T.TIPURI[k].nume + '</button>'; }).join('') + '</div>' +
        '<p class="note">Pentru protecție:</p><div class="tb-paleta tb-prot"><button type="button" data-extra="dif">Diferențial</button><button type="button" data-extra="spd">Descărcător</button><button type="button" data-extra="releu">Releu de tensiune</button><button type="button" data-extra="repartitor">Repartitor</button></div></div>' +
        '<div class="box cs-cifre"><h2>3. Ce ai ales în desen</h2><div class="cs-cifre-in"></div></div></div>' +
      '<div class="box cs-tabla"><div class="cs-unelte">' + buton('inapoi', 'Înapoi') + buton('exemplu', 'Exemplu cu greșeli') + buton('apartament', 'Apartament gata făcut') + buton('casa', 'Casă gata făcută') + buton('gol', 'Tablou gol') + '</div>' +
        '<button type="button" class="btn cs-mare" data-do="corecteaza">Corectează</button><p class="cs-nota" role="status"></p><div class="cs-verdict" aria-live="polite"></div>' +
        '<div class="cs-unelte">' + buton('fire-mana', 'Leg eu firele de la zero') + buton('fire-auto', 'Leagă tu toate firele') + buton('alege', 'Alege tu tot ce trebuie') + '</div>' +
        '<p class="cs-indemn" role="status"></p><div class="cs-cutie tb-cadru"><svg class="tb-svg" role="group" aria-label="Tabloul văzut din față"></svg></div>' +
        '<p class="tb-legenda"><span><i style="background:#7a4520"></i>fază</span><span class="tb-tri"><i style="background:#1c1c1c"></i>faza 2</span><span class="tb-tri"><i style="background:#8b9197"></i>faza 3</span><span><i style="background:#1c5fd4"></i>nul</span><span><i class="tb-gv"></i>pământ</span></p>' +
        '<p class="note">Poți și să tragi firul cu mouse-ul, de la un șurub la altul. Unele siguranțe ocupă două locuri, nu unul: uită-te în fișa lor.</p></div>' +
      '<div class="cs-jos"><div class="cs-rez"></div><details class="more"><summary>Ce nu verifică și de unde sunt regulile</summary>' +
        '<p class="note">Te ajută să înveți și să prinzi greșeli. Tabloul adevărat îl leagă un electrician autorizat ANRE, cu curentul oprit. Nu verifică:</p><ul class="cs-lim">' + NU_VERIFIC.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
        '<div class="sources"><p>Regulile: normativul I7-2011 (<a href="https://www.arya.ro/legislatie/pdf.php?slug=normativ-i7-2011" target="_blank" rel="noopener">textul</a>), cu <a href="https://migs.ro/wp-content/uploads/2023/06/Normativ-pentru-proiectarea-executia-si-exploatarea-instalatiilor-electrice-aferente-cladirilor-indicativ-I-7%E2%80%942011.pdf" target="_blank" rel="noopener">modificările din 2023</a>. Articolul e scris la fiecare greșeală, la „Vezi calculul”. Unde e doar obicei de meserie, scrie așa.</p></div></details></div></div>' +
      '<div class="cs-raport"><div class="box rp-bara"><div class="cs-rand"><button type="button" class="btn" data-do="tipareste">Tipărește sau salvează PDF</button><button type="button" class="btn slab" data-do="inchide-raport">Înapoi la tablou</button></div>' +
        '<div class="fields"><div class="field"><label for="tb-titlu">Numele tabloului</label><div class="wrap"><input id="tb-titlu" data-antet="titlu" type="text" maxlength="80" autocomplete="off" placeholder="Tablou electric" value="' + esc(antet.titlu) + '"></div></div>' +
        '<div class="field"><label for="tb-autor">Numele tău (opțional)</label><div class="wrap"><input id="tb-autor" data-antet="autor" type="text" maxlength="60" autocomplete="off" value="' + esc(antet.autor) + '"></div></div></div></div><article class="rp"></article></div>';
    svg = el.querySelector('.tb-svg');
    cutie = el.querySelector('.cs-cutie');
    mutare();
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'), t;
      if (!b) return;
      if (b.dataset.faze) {
        if (Number(b.dataset.faze) === tablou.faze) return;
        inlocuieste(T.schimbaFaze(tablou, Number(b.dataset.faze)), 'Am trecut pe ' + (b.dataset.faze === '3' ? 'trei faze' : 'o fază') + '. Firele sunt trase din nou. Apasă „Corectează”.');
      } else if (b.dataset.pune) {
        t = copie(tablou);
        var nou = T.adauga(t, b.dataset.pune);
        schimba(t);
        ales = nou.id; fir = surub = null;
        deseneaza(); arata(ales);
        spune('Am pus ' + nou.nume + ', cu firele trase.' + (tablou.manual ? ' Firele le legi tu.' : ''));
      } else if (b.dataset.extra) extra(b.dataset.extra);
      else if (b.dataset.fix !== undefined) {
        var p = rez.probleme[Number(b.dataset.fix)];
        schimba(T.aplica(tablou, p.fix), true);
        ales = exista(p.id) ? p.id : null; fir = null;
        corecteaza();
        spune('Am pus soluția. „Înapoi” o anulează.');
      } else if (b.dataset.vezi) { ales = b.dataset.vezi; fir = surub = null; deseneaza(); if (window.innerWidth >= 900) arataCifre(); arata(ales); }
      else if (b.dataset.do) fa(b.dataset.do);
    });
    el.addEventListener('input', function (e) {
      if (e.target.matches('input[data-camp]')) scrieCamp(e.target);
      else if (e.target.matches('input[data-antet]')) {
        antet[e.target.dataset.antet] = e.target.value;
        try { localStorage.setItem(STORE_RAPORT, JSON.stringify(antet)); } catch (err) { /* merge și fără memorie */ }
        scrieRaport();
      }
    });
    el.addEventListener('change', function (e) { if (e.target.matches('select[data-camp]')) scrieCamp(e.target); });
    window.addEventListener('resize', function () { if (!el.hidden && !el.classList.contains('cu-raport')) deseneazaTabla(); });
    deseneaza();
  }
  function extra(ce) {
    var t = copie(tablou), id = ce === 'repartitor' ? 'rep' : ce;
    if (ce === 'dif') { id = T.difNou(t).id; t.dif[t.dif.length - 1].in = 40; }
    else if (t[ce]) { alege(id); spune('Îl ai deja în tablou.'); return; }
    else t[ce] = true;
    schimba(t);
    ales = id; fir = surub = null;
    deseneaza(); arata(id);
    if (ce === 'dif') spune('Am pus diferențialul. Alege un circuit și mută-l pe el.');
  }
  function fa(ce) {
    var t;
    if (ce === 'corecteaza') {
      var gresit = el.querySelector('.cs .invalid');
      if (gresit) { el.querySelector('.cs-nota').textContent = 'O cifră e scrisă greșit. Repar-o întâi.'; gresit.focus(); return; }
      corecteaza();
      el.querySelector('.cs-tabla').scrollIntoView({ block: 'nearest' });
    } else if (ce === 'inapoi' && inapoi.length) {
      tablou = JSON.parse(inapoi.pop());
      if (rez) { rez = null; expirat = true; }
      if (ales && !exista(ales)) ales = null;
      fir = surub = null;
      salveaza(); deseneaza();
    } else if (ce === 'exemplu') inlocuieste(T.exemplu(), 'Exemplul are 6 greșeli. „Înapoi” aduce tabloul tău.');
    else if (ce === 'apartament') inlocuieste(T.apartament(), 'Un apartament obișnuit, monofazat. „Înapoi” aduce tabloul tău.');
    else if (ce === 'casa') inlocuieste(T.casa(), 'O casă obișnuită, trifazată. „Înapoi” aduce tabloul tău.');
    else if (ce === 'gol') inlocuieste(T.gol(tablou.faze), 'Tablou gol. „Înapoi” îl aduce pe cel vechi.');
    else if (ce === 'alege') { inlocuieste(T.alege(tablou), 'Am ales siguranțele, cablurile, diferențialele și firele. „Înapoi” anulează.'); corecteaza(); }
    else if (ce === 'fire-mana') { t = copie(tablou); t.manual = true; t.puse = []; t.scoase = []; inlocuieste(t, 'Am scos toate firele. Începe de la cablul de la contor.'); }
    else if (ce === 'fire-auto') { t = copie(tablou); t.manual = false; t.puse = []; t.scoase = []; inlocuieste(t, 'Am tras toate firele la locul lor.'); }
    else if (ce === 'renunta') { surub = null; deseneaza(); }
    else if (ce === 'scoate-fir') scoateFirul();
    else if (ce === 'sterge') {
      t = copie(tablou);
      var nume = circuit(ales) ? circuit(ales).nume : dif(ales) ? T.numeDif(tablou, ales) : 'aparatul';
      if (circuit(ales)) t.circuite = t.circuite.filter(function (c) { return c.id !== ales; });
      else if (dif(ales)) { t.dif = t.dif.filter(function (d) { return d.id !== ales; }); t.circuite.forEach(function (c) { if (c.dif === ales) c.dif = 'nu'; }); }
      else t[ales === 'rep' ? 'repartitor' : ales] = false;
      schimba(t); deseneaza();
      spune('Am șters ' + nume + '. „Înapoi” îl pune la loc.');
    } else if (ce === 'raport') raport(true);
    else if (ce === 'inchide-raport') raport(false);
    else if (ce === 'tipareste') tipareste();
  }

  /** Casa gata făcută, cu invertorul ales la „Pentru o casă”. Invertoarele de casă din catalog sunt trifazate. */
  function cuPanouri(kw) {
    if (el.classList.contains('cu-raport')) raport(false);
    var t = T.casa();
    T.adauga(t, 'solar', { p: kw, faze: 3 });
    inlocuieste(T.alege(t), 'O casă obișnuită, cu invertorul tău de ' + f(kw) + ' kW. Schimbă ce nu ai. „Înapoi” aduce tabloul tău.');
    corecteaza();
  }

  window.TablouUI = {
    monteaza: monteaza,
    cuPanouri: cuPanouri,
    arata: function () { deseneazaTabla(); },   // abia acum se știe lățimea paginii
    exemplu: function () { if (el.classList.contains('cu-raport')) raport(false); fa('exemplu'); }
  };
})();

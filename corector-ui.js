/* Editorul de scheme: pui piese, le legi, scrii cifrele, apeși „Corectează”.
   Regulile sunt în corector.js; aici e doar desenul și butoanele. */
(function () {
  'use strict';
  var K = window.Corector;
  var STORE = 'corector-scheme-v1';
  var LAT = 104, INALT = 72, DX = 116, DY = 94;   // mărimea unei piese și pasul grilei
  var SCARA_MIN = 0.8;

  /* ---------- piesele: ce sunt și ce cifre au ---------- */
  function optiuni(lista, unitate) { return lista.map(function (x) { return [x, show(x) + ' ' + unitate]; }); }
  var PIESE = {
    retea: {
      ce: 'De aici vine curentul, de la compania de electricitate.',
      campuri: [
        { id: 'u', label: 'Tensiunea', alege: [[20000, '20 kV (medie tensiune)'], [400, '400 V (direct de la stradă)']] },
        { id: 'isc', label: 'Curentul la scurtcircuit', unit: 'kA', min: 0.1, max: 100, ajutor: 'Îl dă operatorul de rețea. Dacă nu-l știi, lasă-l așa.' }
      ]
    },
    trafo: {
      ce: 'Coboară tensiunea de la 20 kV la una pe care o pot folosi aparatele.',
      campuri: [
        { id: 's', label: 'Puterea', alege: optiuni(K.KVA, 'kVA') },
        { id: 'uJt', label: 'Tensiunea la ieșire', alege: [[400, '400 V'], [800, '800 V (parcuri solare)']] },
        { id: 'uk', label: 'Tensiunea de scurtcircuit uk', unit: '%', min: 1, max: 20, ajutor: 'E pe plăcuța transformatorului, de obicei 4 sau 6 %.' }
      ]
    },
    intrerupator: {
      ce: 'Taie singur curentul când e prea mare, ca siguranța din tabloul de acasă.',
      campuri: [
        { id: 'in', label: 'Câți amperi lasă să treacă', alege: optiuni(K.IN, 'A') },
        { id: 'icu', label: 'Ce scurtcircuit poate opri', alege: optiuni(K.ICU, 'kA'), ajutor: 'Se numește capacitate de rupere și e scrisă pe aparat (6000 = 6 kA).' },
        { id: 'ddr', label: 'Protecție la electrocutare (diferențial)', alege: [['nu', 'Fără'], ['30', 'Diferențial 30 mA'], ['300', 'Diferențial 300 mA (contra incendiului)']] }
      ]
    },
    cablu: {
      ce: 'Duce curentul. Dacă e prea subțire se încinge, dacă e prea lung se pierde tensiune.',
      campuri: [
        { id: 'l', label: 'Lungimea', unit: 'm', min: 0.1, max: 5000 },
        { id: 's', label: 'Grosimea unui fir', alege: optiuni(K.SECTIUNI, 'mmp') },
        { id: 'mat', label: 'Din ce e făcut', alege: [['cu', 'Cupru'], ['al', 'Aluminiu']] },
        { id: 'poz', label: 'Unde stă', alege: [['perete', 'Pe perete, în aer'], ['pamant', 'Îngropat în pământ']] },
        { id: 'izo', label: 'Izolația', alege: [['pvc', 'PVC (obișnuită)'], ['xlpe', 'XLPE (ține la mai cald)']] },
        { id: 'n', label: 'Câte cabluri în paralel', min: 1, max: 8, intreg: true }
      ]
    },
    tablou: {
      ce: 'Cutia din care pleacă mai multe circuite.',
      campuri: [{ id: 'ks', label: 'Cât merge deodată', unit: '%', min: 1, max: 100, ajutor: '100 = toți consumatorii sunt porniți la maximum în același timp.' }]
    },
    motor: {
      ce: 'Motor pe trei faze: pompă, ventilator, lift.',
      campuri: [
        { id: 'p', label: 'Puterea de pe plăcuță', unit: 'kW', min: 0.01, max: 2000 },
        { id: 'cos', label: 'Factorul de putere (cos φ)', min: 0.1, max: 1, ajutor: 'E pe plăcuța motorului.' },
        { id: 'rand', label: 'Randamentul', min: 0.1, max: 1, ajutor: '0,9 = din 10 kW luați din rețea, 9 ajung la ax.' }
      ]
    },
    prize: {
      ce: 'Un circuit de prize de 230 V.',
      campuri: [{ id: 'p', label: 'Puterea aparatelor', unit: 'kW', min: 0.01, max: 100 }, { id: 'cos', label: 'Factorul de putere (cos φ)', min: 0.1, max: 1 }]
    },
    lumina: {
      ce: 'Un circuit de lumină de 230 V.',
      campuri: [{ id: 'p', label: 'Puterea becurilor', unit: 'kW', min: 0.01, max: 100 }, { id: 'cos', label: 'Factorul de putere (cos φ)', min: 0.1, max: 1 }]
    },
    panouri: {
      ce: 'Panouri solare cu invertorul lor. Dau curent în schemă.',
      campuri: [{ id: 'p', label: 'Puterea invertorului', unit: 'kW', min: 0.1, max: 5000 }]
    },
    baterie: {
      ce: 'Baterie cu invertorul ei. Ia curent când se încarcă și dă curent când se descarcă.',
      campuri: [{ id: 'p', label: 'Puterea invertorului', unit: 'kW', min: 0.1, max: 5000 }]
    }
  };
  var NU_VERIFIC = [
    'pornirea motoarelor (curentul mare din primele secunde)',
    'dacă întrerupătorul sare destul de repede la un defect la capătul cablului și dacă rezistă cablul cât durează scurtcircuitul',
    'care întrerupător sare primul (selectivitatea)',
    'cabluri puse unul lângă altul sau la peste 30 °C: atunci țin mai puțin decât scrie aici',
    'reactanța cablurilor: la secțiuni mari, căderea reală de tensiune e puțin mai mare',
    'curentul de scurtcircuit adus de motoare, panouri și baterii',
    'legarea la pământ, supratensiunile și partea de medie tensiune'
  ];

  /* ---------- simbolurile, în 30 × 30 ---------- */
  var SIMBOL = {
    retea: '<path d="M7 29 15 2l8 27M10 19h10M12 12h6M4 8h22M4 8v3M26 8v3"/>',
    trafo: '<circle cx="15" cy="10" r="8"/><circle cx="15" cy="20" r="8"/>',
    intrerupator: '<path d="M15 0v8M15 30v-9M15 21 6 8M12 5l6 6M18 5l-6 6"/>',
    cablu: '<path d="M15 0v30M10 13l10-5M10 18l10-5M10 23l10-5"/>',
    tablou: '<path d="M1 12h28" stroke-width="5"/><path d="M15 0v12M6 14v13M15 14v13M24 14v13"/>',
    motor: '<circle cx="15" cy="15" r="13"/><path d="M9 21V9l6 8 6-8v12"/>',
    prize: '<path d="M4 20a11 11 0 0 1 22 0M4 20h22M15 9V1"/>',
    lumina: '<circle cx="15" cy="15" r="12"/><path d="m6.5 6.5 17 17M23.5 6.5l-17 17"/>',
    panouri: '<path d="M8 4h20l-6 16H2zM5 12h20M18 4l-6 16M15 20v8M9 28h12"/>',
    baterie: '<path d="M15 0v9M5 9h20M10 14h10M5 19h20M10 24h10M15 24v6"/>'
  };
  function simbol(tip, extra) {
    return '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '>' + SIMBOL[tip] + '</g>';
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function show(n) { return String(n).replace('.', ','); }
  function numar(t) {
    t = String(t).trim().replace(/\s/g, '').replace(',', '.');
    return t === '' ? NaN : Number(t);
  }
  function cifre(x) {
    switch (x.tip) {
      case 'retea': return x.u >= 1000 ? show(x.u / 1000) + ' kV' : x.u + ' V';
      case 'trafo': return x.s + ' kVA';
      case 'intrerupator': return x.in + ' A, ' + show(x.icu) + ' kA';
      case 'cablu': return show(x.l) + ' m, ' + (x.n > 1 ? x.n + '×' : '') + show(x.s) + ' mmp';
      case 'tablou': return x.ks < 100 ? show(x.ks) + ' % deodată' : '';
      default: return show(x.p) + ' kW';
    }
  }

  /* ---------- starea ---------- */
  var schema = incarca();
  var inapoi = [];           // schemele de dinainte, pentru „Înapoi”
  var ales = null;           // id-ul piesei alese
  var legAles = null;        // indexul legăturii alese
  var leaga = null;          // id-ul piesei pentru care căutăm perechea
  var rez = null;            // ultimul rezultat; null = schema s-a schimbat de atunci
  var expirat = false;
  var el, svg, cutie, spune, parcul;

  function valida(s) {
    return s && Array.isArray(s.piese) && Array.isArray(s.leg) && s.piese.every(function (x) { return x && PIESE[x.tip] && isFinite(x.x) && isFinite(x.y); });
  }
  function incarca() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE));
      if (valida(s)) return s;
    } catch (e) { /* nimic salvat sau stricat: pornim cu exemplul */ }
    return K.aranjeaza(K.exemplu(), DX, DY);
  }
  function salveaza() {
    try { localStorage.setItem(STORE, JSON.stringify(schema)); } catch (e) { /* fără storage: schema ține cât e deschisă pagina */ }
  }
  function piesa(id) { return schema.piese.filter(function (x) { return x.id === id; })[0]; }
  function areLeg(a, b) { return schema.leg.some(function (l) { return (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a); }); }

  /** Schimbă schema: ține minte varianta veche și anulează rezultatul vechi. */
  function schimba(noua, pastreazaRezultat) {
    inapoi.push(JSON.stringify(schema));
    if (inapoi.length > 60) inapoi.shift();
    schema = noua;
    if (!pastreazaRezultat && rez) { rez = null; expirat = true; }
    salveaza();
  }
  function copie() { return JSON.parse(JSON.stringify(schema)); }

  /* ---------- acțiuni ---------- */
  function locLiber(x, y) {
    function ocupat(px, py) { return schema.piese.some(function (q) { return Math.abs(q.x - px) < LAT && Math.abs(q.y - py) < INALT; }); }
    for (var k = 0; k < 60; k++) {
      var px = x + Math.ceil(k / 2) * DX * (k % 2 ? 1 : -1);
      if (!ocupat(px, y)) return { x: px, y: y };
    }
    return { x: x, y: y + DY };
  }
  /** Consumatorul e capăt de circuit: piesa nouă se leagă de tabloul din care vine el. */
  function deUndePleaca(id) {
    if (!K.CONSUMATOR[piesa(id).tip]) return id;
    var vazut = {}, coada = [id];
    vazut[id] = true;
    while (coada.length) {
      var a = coada.shift();
      if (a !== id && /^(tablou|trafo|retea)$/.test(piesa(a).tip)) return a;
      schema.leg.forEach(function (l) {
        var b = l[0] === a ? l[1] : l[1] === a ? l[0] : null;
        if (b && !vazut[b]) { vazut[b] = true; coada.push(b); }
      });
    }
    return null;
  }
  function pune(tip) {
    var sus = ales && piesa(ales) && tip !== 'retea' ? deUndePleaca(ales) : null;
    var a = sus && piesa(sus);
    var maxY = schema.piese.reduce(function (m, q) { return Math.max(m, q.y); }, -DY);
    var loc = a ? locLiber(a.x, a.y + DY) : locLiber(0, schema.piese.length ? maxY + DY : 0);
    var s = copie(), p = K.piesa(s, tip, loc.x, loc.y, tip === 'intrerupator' && a && a.tip === 'retea' && a.u > 1000 ? { icu: 25 } : {});   // pe medie tensiune, aparatele pornesc de la 25 kA
    s.piese.push(p);
    if (a) s.leg.push([sus, p.id]);
    schimba(s);
    ales = p.id; legAles = null; leaga = null;
    zi(a ? 'Am legat ' + p.nume + ' de ' + a.nume + '.' : schema.piese.length > 1 ? p.nume + ' nu e legat încă. Apasă „Leagă de altă piesă”.' : 'Bun. Pune acum piesa următoare: se leagă singură.');
    deseneaza();
    arata(p.id);
  }
  function sterge(id) {
    var s = copie(), nume = piesa(id).nume;
    s.piese = s.piese.filter(function (x) { return x.id !== id; });
    s.leg = s.leg.filter(function (l) { return l[0] !== id && l[1] !== id; });
    schimba(s);
    ales = null; leaga = null;
    zi('Am șters ' + nume + '. „Înapoi” o pune la loc.');
    deseneaza();
  }
  function apasaPiesa(id) {
    if (leaga && leaga !== id) {
      var a = leaga;
      leaga = null;
      if (areLeg(a, id)) zi('Erau deja legate.');
      else {
        var s = copie();
        s.leg.push([a, id]);
        schimba(s);
        zi('Am legat ' + piesa(a).nume + ' de ' + piesa(id).nume + '.');
      }
    } else leaga = null;
    ales = id; legAles = null;
    deseneaza();
    // pe telefon explicația e sub schemă: mergem la ea
    if (window.innerWidth < 900 && el.querySelector('.cs-cifre .cs-lista')) el.querySelector('.cs-cifre').scrollIntoView({ block: 'start' });
  }
  function corecteaza() {
    rez = K.corecteaza(schema);
    expirat = false;
    leaga = null;
    deseneaza();
  }
  function inlocuieste(noua, mesaj) {
    schimba(noua);
    rez = null; expirat = false; ales = null; legAles = null; leaga = null;
    zi(mesaj);
    deseneaza();
    cutie.scrollTo(0, 0);
  }

  /* ---------- desenul ---------- */
  function drum(a, b) {
    if (a.y > b.y) { var t = a; a = b; b = t; }
    var x1 = a.x + LAT / 2, x2 = b.x + LAT / 2, y1 = a.y + INALT, y2 = b.y;
    if (y2 - y1 < 8) return 'M' + x1 + ' ' + (a.y + INALT / 2) + 'L' + x2 + ' ' + (b.y + INALT / 2);
    var m = y1 + (y2 - y1) / 2;
    return 'M' + x1 + ' ' + y1 + 'V' + m + 'H' + x2 + 'V' + y2;
  }
  function deseneazaTabla() {
    var P = schema.piese;
    if (!P.length) {
      cutie.classList.add('goala');
      svg.innerHTML = '';
      svg.style.width = svg.style.height = '0';
      return;
    }
    cutie.classList.remove('goala');
    var x0 = Math.min.apply(null, P.map(function (q) { return q.x; })) - 14, y0 = Math.min.apply(null, P.map(function (q) { return q.y; })) - 14;
    var w = Math.max.apply(null, P.map(function (q) { return q.x; })) + LAT + 14 - x0, h = Math.max.apply(null, P.map(function (q) { return q.y; })) + INALT + 14 - y0;
    var scara = Math.max(SCARA_MIN, Math.min(1, (cutie.clientWidth || w) / w));
    svg.setAttribute('viewBox', x0 + ' ' + y0 + ' ' + w + ' ' + h);
    svg.style.width = w * scara + 'px';
    svg.style.height = h * scara + 'px';

    var html = schema.leg.map(function (l, i) {
      var d = drum(piesa(l[0]), piesa(l[1]));
      return '<g class="leg' + (legAles === i ? ' ales' : '') + '" data-leg="' + i + '"><path class="prinde" d="' + d + '"/><path class="fir" d="' + d + '"/></g>';
    }).join('');
    html += P.map(function (x) {
      var st = rez && !rez.gol ? rez.stare[x.id] : null;
      var semn = !st || st.nivel === 'neverificat' ? '' : st.nivel === 'bun'
        ? '<g class="semn"><circle cx="' + (LAT - 6) + '" cy="6" r="10"/><path d="m' + (LAT - 10.5) + ' 6 3.5 3.5 6-7"/></g>'
        : '<g class="semn"><circle cx="' + (LAT - 6) + '" cy="6" r="11"/><text x="' + (LAT - 6) + '" y="10.5">' + st.nr + '</text></g>';
      var spus = x.nume + ', ' + cifre(x) + (!st ? '' : st.nivel === 'rau' ? ', greșit' : st.nivel === 'verifica' ? ', de verificat' : st.nivel === 'bun' ? ', bun' : '');
      var nume = x.nume.length > 15 ? x.nume.slice(0, 14) + '…' : x.nume;
      return '<g class="piesa ' + (st ? st.nivel : '') + (ales === x.id ? ' aleasa' : '') + (leaga === x.id ? ' leaga' : '') + '" data-id="' + x.id + '" tabindex="0" role="button" aria-pressed="' + (ales === x.id) + '" aria-label="' + esc(spus) + '" transform="translate(' + x.x + ' ' + x.y + ')">' +
        '<rect width="' + LAT + '" height="' + INALT + '" rx="8"/>' + simbol(x.tip, ' class="sim" transform="translate(' + (LAT / 2 - 13) + ' 5) scale(.87)"') +
        '<text class="nume" x="' + LAT / 2 + '" y="48">' + esc(nume) + '</text><text class="cif" x="' + LAT / 2 + '" y="64">' + esc(cifre(x)) + '</text>' + semn + '</g>';
    }).join('');
    svg.innerHTML = html;
  }
  /** Aduce piesa în partea vizibilă a tablei. */
  function arata(id) {
    var g = svg.querySelector('[data-id="' + id + '"]');
    if (!g) return;
    var a = g.getBoundingClientRect(), b = cutie.getBoundingClientRect();
    if (a.left < b.left || a.right > b.right) cutie.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2;
    if (a.top < 70 || a.bottom > window.innerHeight) g.scrollIntoView({ block: 'center' });
  }

  /* ---------- cifrele piesei alese ---------- */
  function deseneazaCifre() {
    var box = el.querySelector('.cs-cifre-in');
    if (legAles !== null && schema.leg[legAles]) {
      var l = schema.leg[legAles];
      box.innerHTML = '<p class="cs-ce">Legătura dintre <b>' + esc(piesa(l[0]).nume) + '</b> și <b>' + esc(piesa(l[1]).nume) + '</b>.</p><div class="cs-rand"><button type="button" class="btn slab rosu" data-do="sterge-leg">Șterge legătura</button></div>';
      return;
    }
    var x = ales && piesa(ales);
    if (!x) {
      box.innerHTML = '<p class="cs-ce">Apasă o piesă din schemă ca să-i vezi și să-i schimbi cifrele.</p>';
      return;
    }
    var ale = rez ? rez.probleme.filter(function (p) { return p.piese.indexOf(x.id) >= 0; }) : [];
    var html = (ale.length ? '<div class="cs-lista">' + ale.map(cardProblema).join('') + '</div>' : '') + '<p class="cs-ce">' + PIESE[x.tip].ce + '</p>';
    if (rez && rez.info[x.id] && rez.info[x.id].length) html += '<ul class="cs-info">' + rez.info[x.id].map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
    html += '<div class="fields"><div class="field wide"><label for="cs-nume">Numele</label><div class="wrap"><input id="cs-nume" data-camp="nume" type="text" maxlength="30" autocomplete="off" value="' + esc(x.nume) + '"></div></div>';
    PIESE[x.tip].campuri.forEach(function (c) {
      var id = 'cs-' + c.id, ctl;
      if (c.alege) {
        ctl = '<select id="' + id + '" data-camp="' + c.id + '">' + c.alege.map(function (o, i) { return '<option value="' + i + '"' + (o[0] === x[c.id] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
      } else {
        ctl = '<input id="' + id + '" data-camp="' + c.id + '" type="text" inputmode="decimal" autocomplete="off" value="' + show(x[c.id]) + '">';
      }
      html += '<div class="field wide"><label for="' + id + '">' + c.label + '</label><div class="wrap">' + ctl + (c.unit ? '<span class="unit">' + c.unit + '</span>' : '') + '</div>' +
        '<small class="err" hidden></small>' + (c.ajutor ? '<small class="cs-ajutor">' + c.ajutor + '</small>' : '') + '</div>';
    });
    html += '</div><div class="cs-rand">' +
      '<button type="button" class="btn slab" data-do="leaga">' + (leaga ? 'Renunță la legat' : 'Leagă de altă piesă') + '</button>' +
      '<button type="button" class="btn slab rosu" data-do="sterge">Șterge piesa</button></div>';
    box.innerHTML = html;
  }
  function scrieCamp(input) {
    var x = piesa(ales), camp = input.dataset.camp;
    if (!x) return;
    var val, msg = '', def = PIESE[x.tip].campuri.filter(function (c) { return c.id === camp; })[0];
    if (camp === 'nume') {
      val = input.value.trim();
      if (!val) return;
    } else if (def.alege) val = def.alege[Number(input.value)][0];
    else {
      val = numar(input.value);
      if (!isFinite(val)) msg = 'Scrie un număr.';
      else if (val < def.min) msg = 'Minim ' + show(def.min) + '.';
      else if (val > def.max) msg = 'Maxim ' + show(def.max) + '.';
      else if (def.intreg && val % 1) msg = 'Trebuie să fie număr întreg.';
      var err = input.closest('.field').querySelector('.err');
      err.textContent = msg; err.hidden = !msg;
      input.classList.toggle('invalid', !!msg);
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }
    if (msg || x[camp] === val) return;
    var s = copie();
    s.piese.forEach(function (q) {
      if (q.id !== x.id) return;
      q[camp] = val;
      if (q.tip === 'retea' && camp === 'u') q.isc = val >= 1000 ? 16 : 6;   // altă tensiune, altă valoare de pornire
    });
    schimba(s, camp === 'nume');
    if (camp === 'nume' && rez) rez = K.corecteaza(schema);
    if (camp === 'u') deseneazaCifre();
    else if (!rez) el.querySelectorAll('.cs-cifre-in .cs-info, .cs-cifre-in .cs-lista').forEach(function (n) { n.remove(); });
    deseneazaTabla(); deseneazaRezultat(); butoane();
  }

  /* ---------- rezultatul ---------- */
  function cardProblema(p) {
    var i = rez.probleme.indexOf(p);
    return '<div class="card ' + (p.nivel === 'rau' ? 'bad' : 'partial') + '"><div class="head"><span class="title"><span class="cs-nr">' + p.nr + '</span>' + esc(p.titlu) + '</span></div>' +
      '<p class="why">' + esc(p.deCe) + '</p>' + (p.solutie ? '<p class="cs-sol"><b>Ce faci:</b> ' + esc(p.solutie) + '</p>' : '') +
      (p.calcul ? '<details class="calc"><summary>Vezi calculul</summary><div class="formula">' + esc(p.calcul) + '</div></details>' : '') +
      '<div class="cs-rand">' + (p.fix ? '<button type="button" class="btn" data-fix="' + i + '">Pune soluția</button>' : '') +
      (p.piese.length ? '<button type="button" class="btn slab arata" data-vezi="' + p.piese[0] + '">Arată piesa</button>' : '') + '</div></div>';
  }
  function deseneazaRezultat() {
    var lista = el.querySelector('.cs-rez'), sus = el.querySelector('.cs-verdict');
    el.querySelector('.cs-nota').textContent = expirat ? 'Ai schimbat schema. Apasă din nou „Corectează”.' : '';
    lista.innerHTML = '';
    if (!rez) { sus.innerHTML = ''; return; }
    if (rez.gol) { sus.innerHTML = '<div class="hero partial"><div class="big">Schema e goală</div><p>Pune întâi piesa „Rețea”, apoi restul.</p></div>'; return; }
    var rau = rez.probleme.filter(function (p) { return p.nivel === 'rau'; }).length, ver = rez.probleme.length - rau;
    var html;
    if (rau) html = '<div class="hero bad"><div class="big">Am găsit <b>' + rau + '</b> ' + (rau === 1 ? 'greșeală' : 'greșeli') + '</div><p>Apasă o piesă roșie ca să vezi ce are, sau citește lista de sub schemă.' + (rez.complet ? '' : ' Restul verificărilor le fac după ce repari legăturile.') + '</p></div>';
    else if (ver) html = '<div class="hero partial"><div class="big">Nicio greșeală, dar ' + (ver === 1 ? 'un lucru' : ver + ' lucruri') + ' de verificat</div><p>Pe acestea nu le pot hotărî singur din schemă.</p></div>';
    else html = '<div class="hero ok"><div class="big">Nicio greșeală la ce știu să verific</div><p>Apasă orice piesă ca să vezi cât curent trece prin ea și cât ține.</p></div>';
    if (rez.complet) html += '<button type="button" class="btn slab cs-mare" data-do="raport">4. Fă raportul</button>';
    sus.innerHTML = html;
    if (rez.probleme.length) lista.innerHTML = '<div class="cs-lista">' + rez.probleme.map(cardProblema).join('') + '</div>';
  }

  function butoane() {
    el.querySelector('[data-do="inapoi"]').disabled = !inapoi.length;
    el.querySelector('[data-do="aranjeaza"]').disabled = el.querySelector('[data-do="gol"]').disabled = !schema.piese.length;
    el.querySelector('.cs-indemn').textContent = leaga ? 'Apasă piesa cu care vrei să legi ' + piesa(leaga).nume + '.' : '';
  }
  function deseneaza() {
    var focus = document.activeElement && svg.contains(document.activeElement);
    deseneazaTabla(); deseneazaCifre(); deseneazaRezultat(); butoane();
    if (focus && ales) { var g = svg.querySelector('[data-id="' + ales + '"]'); if (g) g.focus({ preventScroll: true }); }
  }
  function zi(text) { spune(text); }

  /* ---------- mutatul pieselor cu degetul sau cu mouse-ul ---------- */
  function mutare() {
    var t = null;
    svg.addEventListener('pointerdown', function (e) {
      var g = e.target.closest('.piesa');
      if (!g || e.button) return;
      var x = piesa(g.dataset.id);
      t = { g: g, id: x.id, x: x.x, y: x.y, px: e.clientX, py: e.clientY, scara: svg.getBoundingClientRect().width / svg.viewBox.baseVal.width, mutat: false };
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', function (e) {
      if (!t) return;
      var dx = (e.clientX - t.px) / t.scara, dy = (e.clientY - t.py) / t.scara;
      if (!t.mutat && Math.abs(dx) + Math.abs(dy) < 8) return;
      t.mutat = true;
      t.nx = Math.round((t.x + dx) / 4) * 4; t.ny = Math.round((t.y + dy) / 4) * 4;
      t.g.setAttribute('transform', 'translate(' + t.nx + ' ' + t.ny + ')');
      schema.leg.forEach(function (l, i) {
        if (l[0] !== t.id && l[1] !== t.id) return;
        var a = piesa(l[0]), b = piesa(l[1]), n = { x: t.nx, y: t.ny }, d = drum(l[0] === t.id ? n : a, l[1] === t.id ? n : b);
        svg.querySelectorAll('[data-leg="' + i + '"] path').forEach(function (p) { p.setAttribute('d', d); });
      });
    });
    function gata(e, renunta) {
      if (!t) return;
      var q = t;
      t = null;
      if (!q.mutat) { if (!renunta) apasaPiesa(q.id); return; }
      if (!renunta) {
        var s = copie();
        s.piese.forEach(function (x) { if (x.id === q.id) { x.x = q.nx; x.y = q.ny; } });
        schimba(s, true);   // mutarea nu schimbă calculul
        ales = q.id; legAles = null;
      }
      deseneaza();
    }
    svg.addEventListener('pointerup', function (e) { gata(e, false); });
    svg.addEventListener('pointercancel', function (e) { gata(e, true); });
    svg.addEventListener('click', function (e) {
      var l = e.target.closest('.leg');
      if (!l) return;
      legAles = Number(l.dataset.leg); ales = null; leaga = null;
      deseneaza();
    });
    svg.addEventListener('keydown', function (e) {
      var g = e.target.closest('.piesa');
      if (!g) return;
      var pas = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apasaPiesa(g.dataset.id); }
      else if (e.key === 'Delete') { e.preventDefault(); sterge(g.dataset.id); }
      else if (pas) {
        e.preventDefault();
        var s = copie();
        s.piese.forEach(function (x) { if (x.id === g.dataset.id) { x.x += pas[0]; x.y += pas[1]; } });
        schimba(s, true);
        ales = g.dataset.id; legAles = null;
        deseneaza();
      }
    });
  }

  /* ---------- raportul (raport.js) ---------- */
  var STORE_RAPORT = 'corector-raport-v1';
  var antet = { titlu: '', autor: '' };
  try { var vechi = JSON.parse(localStorage.getItem(STORE_RAPORT)); if (vechi) antet = { titlu: String(vechi.titlu || ''), autor: String(vechi.autor || '') }; } catch (e) { /* fără memorie, pornește gol */ }
  /** Schema desenată curat, fără piesa aleasă și fără butoane. */
  function desenCurat() {
    var tine = [ales, legAles, leaga];
    ales = legAles = leaga = null;
    deseneazaTabla();
    var c = svg.cloneNode(true);
    ales = tine[0]; legAles = tine[1]; leaga = tine[2];
    deseneazaTabla();
    c.setAttribute('role', 'img');
    c.querySelectorAll('.prinde').forEach(function (n) { n.remove(); });
    c.querySelectorAll('.piesa').forEach(function (n) { ['tabindex', 'role', 'aria-pressed', 'data-id'].forEach(function (a) { n.removeAttribute(a); }); });
    return c.outerHTML;
  }
  function scrieRaport() {
    var z = new Date(), doua = function (n) { return (n < 10 ? '0' : '') + n; };
    el.querySelector('.rp').innerHTML = window.Raport.html(window.Raport.date(schema), {
      titlu: antet.titlu.trim(), autor: antet.autor.trim(), data: doua(z.getDate()) + '.' + doua(z.getMonth() + 1) + '.' + z.getFullYear(), desen: desen, nuVerific: NU_VERIFIC
    });
  }
  var desen = '';
  function raport(deschis) {
    if (deschis) { desen = desenCurat(); scrieRaport(); }
    el.classList.toggle('cu-raport', deschis);
    if (!deschis) deseneazaTabla();
    window.scrollTo(0, 0);
    el.querySelector(deschis ? '[data-do="tipareste"]' : '[data-do="corecteaza"]').focus({ preventScroll: true });
  }
  function tipareste() {
    var titlu = document.title;   // browserul îl pune ca nume al fișierului PDF
    document.title = antet.titlu.trim() || 'Raport schema electrica';
    window.addEventListener('afterprint', function pus() { document.title = titlu; window.removeEventListener('afterprint', pus); });
    window.print();
  }

  /* ---------- pagina ---------- */
  function monteaza(panou, toast, dinCalcule) {
    el = panou; spune = toast; parcul = dinCalcule;
    el.innerHTML = '<p class="intro">Desenezi schema, scrii cifrele și apeși „Corectează”. Piesa greșită se face roșie și îți spune de ce și ce să pui în loc.</p>' +
      '<div class="cs">' +
      '<div class="cs-stanga"><div class="box cs-piese"><h2>1. Pune piese</h2><div class="cs-paleta">' + Object.keys(PIESE).map(function (t) {
        return '<button type="button" data-pune="' + t + '"><svg viewBox="-1 -1 32 32" aria-hidden="true">' + simbol(t) + '</svg><span>' + K.TIPURI[t].nume + '</span></button>';
      }).join('') + '</div><p class="note">Piesa nouă se leagă singură de cea aleasă. Tragi de ea ca s-o muți.</p></div>' +
      '<div class="box cs-cifre"><h2>2. Scrie cifrele</h2><div class="cs-cifre-in"></div></div></div>' +
      '<div class="box cs-tabla"><div class="cs-unelte">' +
        '<button type="button" class="btn slab" data-do="inapoi">Înapoi</button><button type="button" class="btn slab" data-do="aranjeaza">Aranjează</button>' +
        '<button type="button" class="btn slab" data-do="gol">Schemă nouă</button><button type="button" class="btn slab" data-do="exemplu">Exemplu cu greșeli</button><button type="button" class="btn slab" data-do="parc">Parcul din calcule</button></div>' +
        '<button type="button" class="btn cs-mare" data-do="corecteaza">3. Corectează</button><p class="cs-nota" role="status"></p><div class="cs-verdict" aria-live="polite"></div>' +
        '<p class="cs-indemn" role="status"></p>' +
        '<div class="cs-cutie"><svg class="cs-svg" role="group" aria-label="Schema electrică"></svg><p class="cs-gol">Începe cu „Rețea”: de acolo vine curentul.</p></div></div>' +
      '<div class="cs-jos"><div class="cs-rez"></div>' +
        '<details class="more"><summary>Ce nu verifică și de unde sunt regulile</summary>' +
        '<p class="note">Te ajută să înveți și să prinzi greșeli. Nu înlocuiește un proiectant sau un verificator autorizat. Nu verifică:</p><ul class="cs-lim">' + NU_VERIFIC.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
        '<div class="sources"><p>Regulile: normativul I7-2011 (<a href="https://www.arya.ro/legislatie/pdf.php?slug=normativ-i7-2011" target="_blank" rel="noopener">textul</a>), cu <a href="https://migs.ro/wp-content/uploads/2023/06/Normativ-pentru-proiectarea-executia-si-exploatarea-instalatiilor-electrice-aferente-cladirilor-indicativ-I-7%E2%80%942011.pdf" target="_blank" rel="noopener">modificările din 2023</a>. Articolul e scris la fiecare greșeală.</p>' +
        '<p>Cât curent ține un cablu: IEC 60364-5-52, tabelele B.52.2–B.52.5, din <a href="https://autarquiapersonal.com/wp-content/uploads/2021/01/tablas-iec-60364-5-52.pdf" target="_blank" rel="noopener">broșura Top Cable</a>. Cablu singur, aer la 30 °C sau pământ la 20 °C.</p></div></details></div>' +
      '</div>' +
      '<div class="cs-raport"><div class="box rp-bara"><div class="cs-rand"><button type="button" class="btn" data-do="tipareste">Tipărește sau salvează PDF</button><button type="button" class="btn slab" data-do="inchide-raport">Înapoi la schemă</button></div>' +
        '<div class="fields"><div class="field"><label for="rp-titlu">Numele proiectului</label><div class="wrap"><input id="rp-titlu" data-antet="titlu" type="text" maxlength="80" autocomplete="off" placeholder="Schemă electrică" value="' + esc(antet.titlu) + '"></div></div>' +
        '<div class="field"><label for="rp-autor">Numele tău (opțional)</label><div class="wrap"><input id="rp-autor" data-antet="autor" type="text" maxlength="60" autocomplete="off" value="' + esc(antet.autor) + '"></div></div></div></div>' +
        '<article class="rp"></article></div>';
    svg = el.querySelector('.cs-svg');
    cutie = el.querySelector('.cs-cutie');
    mutare();
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.pune) pune(b.dataset.pune);
      else if (b.dataset.fix !== undefined) {
        var p = rez.probleme[Number(b.dataset.fix)];
        schimba(K.aplica(schema, p.fix), true);
        if (p.fix.some(function (z) { return z.op === 'insereaza'; })) schema = K.aranjeaza(schema, DX, DY);
        salveaza();
        ales = p.piese[0] || null; legAles = null;
        corecteaza();
        zi('Am pus soluția. „Înapoi” o anulează.');
      } else if (b.dataset.vezi) {
        ales = b.dataset.vezi; legAles = null; leaga = null;
        deseneaza();
        arata(ales);
      } else if (b.dataset.do) fa(b.dataset.do);
    });
    el.addEventListener('input', function (e) {
      if (e.target.matches('input[data-camp]')) scrieCamp(e.target);
      else if (e.target.matches('input[data-antet]')) {
        antet[e.target.dataset.antet] = e.target.value;
        try { localStorage.setItem(STORE_RAPORT, JSON.stringify(antet)); } catch (err) { /* fără memorie merge oricum */ }
        scrieRaport();
      }
    });
    el.addEventListener('change', function (e) { if (e.target.matches('select[data-camp]')) scrieCamp(e.target); });
    window.addEventListener('resize', function () { if (!el.hidden) deseneazaTabla(); });
    deseneaza();
  }
  function fa(ce) {
    if (ce === 'corecteaza') {
      var gresit = el.querySelector('.cs-cifre-in .invalid');
      if (gresit) {
        el.querySelector('.cs-nota').textContent = 'O cifră e scrisă greșit. Repar-o întâi.';
        gresit.focus();
        return;
      }
      corecteaza();
      el.querySelector('.cs-tabla').scrollIntoView({ block: 'nearest' });
    } else if (ce === 'inapoi' && inapoi.length) {
      schema = JSON.parse(inapoi.pop());
      if (rez) { rez = null; expirat = true; }
      if (ales && !piesa(ales)) ales = null;
      legAles = null; leaga = null;
      salveaza(); deseneaza();
    } else if (ce === 'aranjeaza') { schimba(K.aranjeaza(schema, DX, DY), true); deseneaza(); }
    else if (ce === 'raport') raport(true);
    else if (ce === 'inchide-raport') raport(false);
    else if (ce === 'tipareste') tipareste();
    else if (ce === 'gol') inlocuieste({ piese: [], leg: [] }, 'Schemă nouă. „Înapoi” o aduce pe cea veche.');
    else if (ce === 'exemplu') inlocuieste(K.aranjeaza(K.exemplu(), DX, DY), 'Exemplul are 4 greșeli. „Înapoi” aduce schema ta.');
    else if (ce === 'parc') parcul();
    else if (ce === 'sterge') sterge(ales);
    else if (ce === 'leaga') { leaga = leaga ? null : ales; deseneaza(); if (leaga) el.querySelector('.cs-tabla').scrollIntoView({ block: 'start' }); }
    else if (ce === 'sterge-leg') {
      var s = copie();
      s.leg.splice(legAles, 1);
      schimba(s);
      legAles = null;
      deseneaza();
    }
  }

  window.CorectorUI = {
    monteaza: monteaza,
    /** Pune o schemă făcută de aplicație și o verifică pe loc. */
    deschide: function (noua, mesaj) {
      if (el.classList.contains('cu-raport')) raport(false);
      inlocuieste(K.aranjeaza(noua, DX, DY), mesaj);
      corecteaza();
      if (window.innerWidth < 900) el.querySelector('.cs-tabla').scrollIntoView();   // pe telefon piesele stau deasupra schemei
      else window.scrollTo(0, 0);
    },
    arata: function () { deseneazaTabla(); },   // la deschiderea paginii abia acum se știe lățimea
    exemplu: function () { if (el.classList.contains('cu-raport')) raport(false); fa('exemplu'); }
  };
})();

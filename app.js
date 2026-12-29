/* app.js — interfața. Formulele sunt în calc.js (window.Calc). */
(function () {
  'use strict';
  var C = window.Calc;
  var STORE = 'calc-proiectant-v3';

  /* ---------- formatare (virgulă zecimală, spațiu la mii) ---------- */
  function f(x, d) {
    if (x === null || x === undefined || !isFinite(x)) return '—';
    if (d === undefined) d = 1;
    var s = Math.abs(x).toFixed(d);
    var parts = s.split('.');
    var int = parts[0];
    if (int.length > 4) int = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return (x < 0 && Number(s) !== 0 ? '−' : '') + int + (parts[1] ? ',' + parts[1] : '');
  }
  /** Secțiune de cablu: 95 → „95”, 2,5 → „2,5”. */
  function fs(x) { return f(x, x % 1 ? 1 : 0); }
  /** Procent: 1 zecimală peste 1 %, 2 sub 1 %. */
  function fp(x) { return f(x, Math.abs(x) >= 1 ? 1 : 2); }
  /** „de 5 ori”, „de 50 de ori” (româna cere „de” de la 20 în sus). */
  function ori(x) { var n = Math.round(x); return n % 100 >= 20 || n % 100 === 0 ? n + ' de ori' : n + ' ori'; }
  var AV = 'Setări avansate (valorile puse sunt deja bune)';
  function card(ok, title, value, why, formula, full) {
    return { ok: ok, title: title, value: value, why: why, formula: formula, full: full };
  }
  /** Trei stări: true = Trece, false = Nu trece, 'partial' = Orientativ. */
  function stare(ok) {
    if (ok === 'partial') return { cls: 'partial', semn: '!', text: 'Orientativ' };
    return ok ? { cls: 'ok', semn: '✔', text: 'Trece' } : { cls: 'bad', semn: '✘', text: 'Nu trece' };
  }

  /* ---------- catalogul de panouri și invertoare (catalog.js) ---------- */
  var K = window.Catalog;
  function optiuni(list) {
    var rez = [];
    ['rezidential', 'parc'].forEach(function (tip) {
      list.forEach(function (x) {
        if (x.tip !== tip) return;
        var putere = x.pmax ? x.pmax + ' W' : f(x.pac / 1000, x.pac % 1000 ? 1 : 0) + ' kW';
        rez.push([x.id, (tip === 'parc' ? 'Parc · ' : 'Casă · ') + putere + ' · ' + x.nume.replace(/\s*\([^)]*\)\s*$/, '')]);
      });
    });
    rez.push(['altul', 'Altul (introduc eu datele)']);
    return rez;
  }
  /** „Fișa X — https://…” → text + link. */
  function sursaHtml(sursa) {
    var m = String(sursa).match(/^(.*?)\s+—\s+(https:\/\/\S+)\s*(\(.*\))?$/);
    if (!m) return 'Sursa: ' + esc(sursa) + '.';
    return 'Sursa: <a href="' + esc(m[2]) + '" target="_blank" rel="noopener">' + esc(m[1]) + '</a>' + (m[3] ? ' ' + esc(m[3]) : '') + '.';
  }
  /* ---------- prețuri din oferte publice (catalog.js → OFERTE) ---------- */
  var OFERTA_VECHE_ZILE = 90;
  function dataRo(iso) { var p = String(iso).split('-'); return p[2] + '.' + p[1] + '.' + p[0]; }
  function azi() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function bani(x, moneda) { return f(x, Math.abs(x) < 1000 ? 2 : 0) + (moneda === 'EUR' ? ' EUR' : ' lei'); }
  function scurt(nume) { return String(nume).replace(/\s*\([^)]*\)\s*$/, ''); }
  /** Prețul unei linii: întâi prețul scris de utilizator (lei, fără TVA), apoi cea mai ieftină ofertă din catalog. */
  function pretLinie(manual, idCatalog, v, cantitate) {
    if (manual > 0) return { pret: manual, moneda: 'RON', sursa: 'Preț propriu' };
    var lista = idCatalog ? K.oferte(idCatalog) : [];
    // întâi ofertele la care cantitatea ajunge la comanda minimă; dacă nu e niciuna, toate (cu avertisment)
    var potrivite = cantitate > 0 ? lista.filter(function (o) { return !(o.minBuc > cantitate); }) : lista;
    var a = C.alegeOferta(potrivite, v.cotaTva, v.cursEur), subMinim = false;
    if (!a && potrivite.length < lista.length) { a = C.alegeOferta(lista, v.cotaTva, v.cursEur); subMinim = !!a; }
    if (!a) return { pret: null, moneda: 'RON', sursa: 'Necesită ofertă' };
    return { pret: a.pret, moneda: a.moneda, oferta: a.oferta, sursa: a.oferta.furnizor, subMinim: subMinim };
  }
  /** Cum a ieșit prețul pe bucată, cu cifre (pentru „Vezi calculul”). */
  function formulaPret(p, v) {
    if (!p.oferta) return p.pret === null ? 'nicio ofertă publică pentru modelul exact și niciun preț scris de tine' : 'preț scris de tine: ' + bani(p.pret, 'RON') + ' pe bucată, fără TVA';
    var o = p.oferta, t = bani(o.pret, o.moneda) + ' pe ' + o.unitate + ' (' + o.furnizor + ', ' + dataRo(o.verificat) + ')';
    if (o.bucPeUnitate > 1) t += '\n÷ ' + o.bucPeUnitate + ' buc = ' + bani(o.pret / o.bucPeUnitate, o.moneda) + ' pe bucată';
    if (o.tva === 'inclus') {
      var cota = o.cotaTva != null ? o.cotaTva : v.cotaTva;
      t += '\n÷ ' + f(1 + cota / 100, 2) + ' (TVA ' + f(cota, 0) + ' % scos) = ' + bani(p.pret, p.moneda) + ' pe bucată, fără TVA';
    } else t += '\nprețul de pe pagină e fără TVA';
    return t;
  }
  /** O ofertă, cu link, dată și condiții. */
  function ofertaHtml(o, v, folosita) {
    var p = C.pretBucFaraTva(o, v.cotaTva);
    var zile = C.zileIntre(o.verificat, azi());
    return '<a href="' + esc(o.url) + '" target="_blank" rel="noopener">' + esc(o.furnizor) + '</a>: ' +
      (p === null ? 'preț nefolosit (TVA neprecizat)' : '<b>' + bani(p, o.moneda) + '</b> pe bucată, fără TVA') +
      (o.bucPeUnitate > 1 ? ' (vândut la ' + esc(o.unitate) + ' de ' + o.bucPeUnitate + ' buc)' : '') +
      (o.minBuc > 1 ? ' · minim ' + o.minBuc + ' buc' : '') + ' · ' + esc(o.stoc) +
      ' · verificat la ' + dataRo(o.verificat) + (zile > OFERTA_VECHE_ZILE ? ' — <b>ofertă veche (' + zile + ' zile), reverifică</b>' : '') +
      (o.nota ? ' · ' + esc(o.nota) : '') + (folosita ? ' — <b>folosită în deviz</b>' : '');
  }
  /** Tabelul devizului: o linie pe material, apoi totalurile (cu TVA doar dacă lei și EUR se pot aduna). */
  function tabelDeviz(d, v) {
    var tabel = '<table class="compara deviz"><thead><tr><th>Material</th><th>Cantitate</th><th>Preț unitar</th><th>Valoare</th><th>Sursa prețului</th></tr></thead><tbody>' +
      d.linii.map(function (l) {
        var sursa = l.p.oferta
          ? '<a href="' + esc(l.p.oferta.url) + '" target="_blank" rel="noopener">Vezi oferta</a> · ' + esc(l.p.oferta.furnizor) + ' · verificat la ' + dataRo(l.p.oferta.verificat)
          : esc(l.p.sursa);
        return '<tr><td>' + esc(l.nume) + '</td><td>' + f(l.cantitate, 0) + ' ' + l.unitate + '</td>' +
          '<td>' + (l.pret === null ? '—' : bani(l.pret, l.moneda)) + '</td>' +
          '<td>' + (l.valoare === null ? '<span class="lipsa">Necesită ofertă</span>' : bani(l.valoare, l.moneda)) + '</td>' +
          '<td>' + sursa + '</td></tr>';
      }).join('') + '</tbody><tfoot>';
    if (d.totalLei !== null) {
      tabel += '<tr><td colspan="3">Total fără TVA' + (d.complet ? '' : ' (doar liniile cu preț)') + '</td><td>' + bani(d.totalLei, 'RON') + '</td><td></td></tr>' +
        '<tr><td colspan="3">TVA ' + f(v.cotaTva, 0) + ' %</td><td>' + bani(d.tva, 'RON') + '</td><td></td></tr>' +
        '<tr><td colspan="3">Total cu TVA</td><td>' + bani(d.totalCuTva, 'RON') + '</td><td></td></tr>';
    } else {
      tabel += '<tr><td colspan="3">Total în lei, fără TVA</td><td>' + bani(d.totalRon, 'RON') + '</td><td></td></tr>' +
        '<tr><td colspan="3">Total în EUR, fără TVA</td><td>' + bani(d.totalEur, 'EUR') + '</td><td>neadunat: lipsește cursul</td></tr>';
    }
    tabel += '</tfoot></table>';
    return tabel;
  }
  function listaOferte(titlu, cat, p, v) {
    if (!cat) return '<p>' + titlu + ' — date scrise de tine, fără model din catalog: scrie prețul din oferta ta.</p>';
    var lista = K.oferte(cat.id);
    if (!lista.length) return '<p>' + titlu + ' — <b>' + esc(cat.nume) + '</b>: nu am găsit ofertă publică pentru modelul exact. Necesită ofertă de la distribuitor.</p>';
    return '<p>' + titlu + ' — <b>' + esc(cat.nume) + '</b>, oferte publice:</p><ul>' +
      lista.map(function (o) { return '<li>' + ofertaHtml(o, v, o === p.oferta) + '</li>'; }).join('') + '</ul>';
  }

  /**
   * Câte panouri pe string alege aplicația singură: cele din combinația cu DC/AC bun,
   * altfel maximul permis. Calculul nu depinde de n, așa că îl punem doar ca să meargă stringPV.
   */
  function nRecomandat(v) {
    var r = C.stringPV(Object.assign({}, v, { n: 1 }));
    if (r.layout && r.layout.best) return r.layout.best.n;
    return Math.max(1, r.nHi >= r.nMin ? r.nHi : r.nMin);
  }
  // după ce schimbi panoul, invertorul sau locul, numărul tău de panouri se golește: îl alege iar aplicația
  function alegePanou(id) {
    var p = K.panou(id);
    return p ? Object.assign(K.panouInputs(p), { n: null }) : { n: null };
  }
  function alegeInvertor(id) {
    var inv = K.invertor(id);
    return inv ? Object.assign(K.invertorInputs(inv), { n: null }) : { n: null };
  }
  function alegeLoc(id) {
    var t = { campie: -20, munte: -25 }[id];
    return t === undefined ? { n: null } : { tmin: t, n: null };
  }

  /* ---------- definiția tab-urilor ---------- */
  var TABS = [
    {
      id: 'proiect', nr: 1, name: 'Date proiect',
      intro: 'Aici scrii o singură dată datele de bază ale parcului. Începi cu pasul ăsta: ceilalți pași le folosesc.',
      fields: [
        { heading: '1. Parcul și rețeaua' },
        { id: 'pvMw', label: 'PV: putere AC maximă', unit: 'MW', def: 6.5, shared: true },
        { id: 'atrMw', label: 'Limita din aviz (ATR) la PCC', unit: 'MW', def: 5, shared: true },
        { heading: '2. Transformarea' },
        { id: 'uMt', label: 'Tensiune MT', unit: 'kV', def: 20, shared: true },
        { id: 'uJt', label: 'Tensiune JT', unit: 'kV', def: 0.8, shared: true },
        { id: 'kva', label: 'Putere pe transformator', unit: 'kVA', def: 2500, shared: true },
        { id: 'nTrafo', label: 'Număr de transformatoare', unit: 'buc', def: 3, shared: true, intreg: true },
        { id: 'uk', label: 'Tensiune de scurtcircuit uk', unit: '%', def: 6, shared: true, max: 20, fold: AV }
      ],
      compute: function (v) {
        if (v.uJt >= v.uMt) throw new Error('tensiunea JT trebuie să fie sub tensiunea MT');
        var surplus = v.pvMw - v.atrMw;
        var total = v.nTrafo * v.kva;
        var head = surplus > 0
          ? '<div class="hero partial"><div class="big">Parcul poate produce cu <b>' + f(surplus, 2) + ' MW</b> peste limita din aviz</div>' +
            '<p>La prânz, în zilele senine, energia peste ' + f(v.atrMw, 2) + ' MW se taie. Pașii 4 și 6 arată cât recuperează o baterie.</p></div>'
          : '<div class="hero ok"><div class="big">Parcul rămâne sub limita din aviz</div><p>Puterea PV nu trece de ' + f(v.atrMw, 2) + ' MW: nu se taie energie.</p></div>';
        var cards = [
          card(surplus > 0 ? 'partial' : true, 'Surplus de putere la vârf', f(surplus, 2) + ' MW',
            surplus > 0 ? 'La vârf, parcul produce mai mult decât are voie să dea în rețea.' : 'Parcul nu trece de limita din aviz.',
            'PV − ATR = ' + f(v.pvMw, 2) + ' − ' + f(v.atrMw, 2) + ' = ' + f(surplus, 2) + ' MW'),
          card(total < v.pvMw * 1000 ? false : 'partial', 'Putere instalată în transformatoare', f(total, 0) + ' kVA',
            total < v.pvMw * 1000 ? 'Transformatoarele nu duc puterea PV: mărește puterea sau numărul lor.'
              : 'Acoperă puterea PV la cos φ = 1. Puterea reactivă cerută de operator și încărcarea BESS se verifică separat.',
            f(v.nTrafo, 0) + ' × ' + f(v.kva, 0) + ' = ' + f(total, 0) + ' kVA ' + (total < v.pvMw * 1000 ? '<' : '≥') + ' ' + f(v.pvMw * 1000, 0) + ' kW'),
          card(true, 'Limita din aviz și transformatorul', f(v.atrMw, 2) + ' MW',
            'Limita ATR vine din avizul operatorului. Puterea transformatoarelor nu o schimbă.',
            'ATR = ' + f(v.atrMw, 2) + ' MW (din aviz)', true)
        ];
        return { head: head, cards: cards };
      }
    },

    {
      id: 'string', nr: 2, name: 'Configurație PV',
      cheie: ['Maxim de panouri', 'Minim de panouri', 'Pentru tot parcul'],
      intro: 'Alegi panoul și invertorul și afli câte panouri legi în serie (un string) și câte ia un invertor. Îl folosești când alegi echipamentele parcului.',
      fields: [
        { heading: '1. Panoul' },
        { id: 'panou', label: 'Panou', kind: 'select', wide: true, def: 'jinko-610n-78hl4-bdv', options: optiuni(K.PANOURI), onSet: alegePanou },
        { id: 'pmod', label: 'Putere panou (Pmax)', unit: 'W', def: 610, group: 'panou', fold: 'Datele panoului (din fișă — le poți schimba)' },
        { id: 'voc', label: 'Voc panou (STC)', unit: 'V', def: 55.31, group: 'panou', fold: 'Datele panoului (din fișă — le poți schimba)' },
        { id: 'vmp', label: 'Vmp panou (STC)', unit: 'V', def: 45.6, group: 'panou', fold: 'Datele panoului (din fișă — le poți schimba)' },
        { id: 'isc', label: 'Isc panou', unit: 'A', def: 14.03, group: 'panou', fold: 'Datele panoului (din fișă — le poți schimba)' },
        { id: 'imp', label: 'Imp panou', unit: 'A', def: 13.38, group: 'panou', fold: 'Datele panoului (din fișă — le poți schimba)' },
        { id: 'betaVoc', label: 'Coef. temperatură Voc', unit: '%/°C', def: -0.25, group: 'panou', fold: 'Datele panoului (din fișă — le poți schimba)', min: -1, max: 1 },
        { id: 'betaVmp', label: 'Coef. temperatură Vmp', unit: '%/°C', def: -0.30, group: 'panou', fold: 'Datele panoului (din fișă — le poți schimba)', min: -1, max: 1 },
        { heading: '2. Invertorul' },
        { id: 'invertor', label: 'Invertor', kind: 'select', wide: true, def: 'huawei-330ktl-h1', options: optiuni(K.INVERTOARE), onSet: alegeInvertor },
        { id: 'umax', label: 'Tensiune DC maximă', unit: 'V', def: 1500, group: 'invertor', fold: 'Datele invertorului (din fișă — le poți schimba)' },
        { id: 'mpptMin', label: 'MPPT minim', unit: 'V', def: 500, group: 'invertor', fold: 'Datele invertorului (din fișă — le poți schimba)' },
        { id: 'mpptMax', label: 'MPPT maxim', unit: 'V', def: 1500, group: 'invertor', fold: 'Datele invertorului (din fișă — le poți schimba)' },
        { id: 'nMppt', label: 'Câte MPPT are', unit: 'buc', def: 6, group: 'invertor', fold: 'Datele invertorului (din fișă — le poți schimba)', intreg: true },
        { id: 'imaxMppt', label: 'Curent maxim pe un MPPT', unit: 'A', def: 65, group: 'invertor', fold: 'Datele invertorului (din fișă — le poți schimba)' },
        { id: 'iscMaxMppt', label: 'Isc maxim pe un MPPT (0 = nu știu)', unit: 'A', def: 115, group: 'invertor', fold: 'Datele invertorului (din fișă — le poți schimba)', min: 0 },
        { id: 'intrariMppt', label: 'Intrări pe un MPPT (0 = fără limită)', unit: 'buc', def: 4, group: 'invertor', fold: 'Datele invertorului (din fișă — le poți schimba)', min: 0, intreg: true },
        { id: 'pac', label: 'Putere AC invertor', unit: 'W', def: 300000, group: 'invertor', fold: 'Datele invertorului (din fișă — le poți schimba)' },
        { heading: '3. Locul' },
        { id: 'loc', label: 'Unde e parcul', kind: 'select', wide: true, def: 'campie',
          options: [['campie', 'România, câmpie / deal (−20 °C)'], ['munte', 'România, munte (−25 °C)'], ['manual', 'Scriu eu temperatura']], onSet: alegeLoc },
        { id: 'tmin', label: 'Temperatura minimă iarna', unit: '°C', def: -20, group: 'loc', min: -60, max: 20, fold: AV },
        { id: 'tmax', label: 'Temperatura celulei vara', unit: '°C', def: 70, min: 25, max: 100, fold: AV },
        { id: 'n', label: 'Câte panouri pui pe string (gol = le alege aplicația)', unit: 'buc', def: null, optional: true, wide: true, intreg: true,
          placeholder: 'gol = recomandat', fold: 'Vreau să verific alt număr de panouri pe string (opțional)' }
      ],
      compute: function (v) {
        if (v.tmin >= v.tmax) throw new Error('temperatura minimă trebuie să fie sub temperatura celulei vara');
        if (!(v.mpptMin < v.mpptMax && v.mpptMax <= v.umax)) throw new Error('fereastra MPPT trebuie să fie în ordine: minim < maxim ≤ tensiunea DC maximă');
        var auto = !(v.n > 0);
        if (auto) v = Object.assign({}, v, { n: nRecomandat(v) });
        var r = C.stringPV(v);
        var b = Math.abs(v.betaVoc) / 100, g = Math.abs(v.betaVmp) / 100;
        var L = r.layout, best = L && L.best;
        var potrivit = r.nMin <= r.nHi && r.nHi >= 1;

        /* --- rezultatul mare, primul --- */
        var head = '<div class="hero ' + (potrivit && r.stringsPerMppt > 0 ? 'ok' : 'bad') + '">';
        if (!potrivit) {
          head += '<div class="big">✘ Panoul ăsta nu se potrivește cu invertorul ăsta</div>' +
            '<p>Ca să încapă în MPPT vara îți trebuie minim ' + r.nMin + ' panouri, dar iarna maxim ' + Math.max(r.nHi, 0) + ' au voie. Alege alt invertor (fereastră MPPT mai largă) sau alt panou.</p>';
        } else {
          head += '<div class="big">Poți pune între <b>' + r.nMin + '</b> și <b>' + r.nHi + '</b> panouri pe un string</div>';
          if (r.stringsPerMppt > 0) {
            head += '<p>Pe fiecare MPPT: <b>' + r.stringsPerMppt + (r.stringsPerMppt === 1 ? ' string' : ' stringuri') + '</b> · ' + r.nMppt + ' MPPT → maxim <b>' + r.totalStrings + '</b> stringuri pe invertor.</p>';
          } else {
            head += '<p>✘ Dar nici un string nu încape pe un MPPT: curentul panoului e prea mare pentru invertor.</p>';
          }
          head += '<p class="rec">' + (auto
            ? 'Recomandat: <b>' + v.n + ' panouri pe un string</b>' + (best ? ' (cu ele invertorul e folosit cel mai bine, vezi mai jos).' : '.') + ''
            : 'Ai ales <b>' + v.n + ' panouri pe un string</b>; cardurile de mai jos îl verifică. Golește câmpul ca să revii la recomandare.') + '</p>';
          if (best) {
            head += '<p>Invertorul ia în total ≈ <b>' + best.panouri + ' panouri</b> = ' + best.strings + (best.strings === 1 ? ' string' : ' stringuri') + ' × ' + best.n +
              ' panouri = ' + f(best.pdc / 1000, 1) + ' kWp pe ' + f(v.pac / 1000, 1) + ' kW AC (DC/AC ' + f(best.ratio, 2) + ').</p>';
          }
        }
        if (potrivit && r.stringsPerMppt > 0 && !r.okImp) {
          head += '<p class="warn">✘ Atenție: ' + r.stringsPerMppt + ' × Imp = ' + f(r.iLucruMppt, 1) + ' A, peste ' + f(v.imaxMppt, 1) + ' A pe MPPT — invertorul taie din curent la soare plin (vezi mai jos).</p>';
        }
        if (potrivit && L && best && !L.ok) {
          head += '<p class="small">DC/AC rămâne sub 1,1: invertorul e mai mare decât au nevoie panourile astea.</p>';
        }
        head += '</div>';

        /* --- de unde vin datele --- */
        var panouCat = K.panou(v.panou), invCat = K.invertor(v.invertor);
        var surse = '';
        if (panouCat) {
          surse += '<p>Panou — date din fișa tehnică: <b>' + esc(panouCat.nume) + '</b>. ' + sursaHtml(panouCat.sursa) +
            (panouCat.betaVmpDinPmax ? ' Fișa nu dă coeficientul Vmp: folosim coeficientul Pmax (' + f(panouCat.betaVmp, 2) + ' %/°C), o aproximare.' : '') + '</p>';
        }
        if (invCat) {
          surse += '<p>Invertor — date din fișa tehnică: <b>' + esc(invCat.nume) + '</b>. ' + sursaHtml(invCat.sursa) +
            (invCat.nota ? ' ' + esc(invCat.nota) : '') + '</p>';
        }
        if (surse) surse = '<div class="sources">' + surse + '<p>Verifică pe fișa tehnică a modelului exact pe care îl cumperi (variante, versiuni).</p></div>';

        /* --- cardurile cu ✔/✘ --- */
        var nMaxWhy = r.nMax >= 1 ? 'Cu mai multe, iarna stringul ar trece de ' + f(v.umax, 0) + ' V și ar strica invertorul.' : 'Nici un panou nu încape: verifică tensiunea invertorului.';
        if (r.nMaxMppt < r.nMax) nMaxWhy += ' Dar iarna, la lucru, peste ' + r.nMaxMppt + ' panouri ieși din MPPT maxim, deci limita practică e ' + r.nHi + '.';
        var stringWhy, stringForm;
        if (r.stringsPerMppt === 0) {
          stringWhy = 'Nici un string nu încape: Isc-ul panoului e peste ce suportă un MPPT.';
        } else if (r.limitatDe === 'intrari') {
          stringWhy = 'Invertorul are ' + r.intrari + (r.intrari === 1 ? ' intrare' : ' intrări') + ' pe MPPT: atâtea stringuri se pot lega direct.';
        } else if (r.limitatDe === 'isc') {
          stringWhy = v.iscMaxMppt > 0 ? 'Suma Isc a stringurilor nu are voie să treacă de Isc maxim al MPPT-ului (' + f(v.iscMaxMppt, 0) + ' A).' : 'Calculăm cu 1,25 × Isc (soare puternic, reflexii); atâtea stringuri încap sub ' + f(v.imaxMppt, 0) + ' A.';
        } else {
          stringWhy = 'Mai multe stringuri ar depăși curentul maxim de lucru (' + f(v.imaxMppt, 0) + ' A) și invertorul ar tăia din putere.';
        }
        stringForm = (v.iscMaxMppt > 0
          ? 'după Isc: ⌊' + f(v.iscMaxMppt, 1) + ' ÷ ' + f(v.isc, 2) + '⌋ = ' + r.dupaIsc
          : 'după curent: I calcul = 1,25 × ' + f(v.isc, 2) + ' = ' + f(r.iCalc, 2) + ' A → ⌊' + f(v.imaxMppt, 1) + ' ÷ ' + f(r.iCalc, 2) + '⌋ = ' + r.dupaIsc) +
          '\ndupă Imp: ⌊' + f(v.imaxMppt, 1) + ' ÷ ' + f(v.imp, 2) + '⌋ = ' + r.dupaImp + ' (minim 1)' +
          (r.intrari ? '\nintrări pe MPPT: ' + r.intrari : '') +
          '\n→ cel mai mic: ' + r.stringsPerMppt;

        var cards = [
          card(true, 'Voc maxim (iarna, la ' + f(v.tmin, 0) + ' °C)', f(r.vocMax) + ' V',
            'La rece panoul dă mai multă tensiune decât pe etichetă.',
            'Voc,max = Voc · (1 + |β| · (25 − Tmin))\n= ' + f(v.voc, 2) + ' · (1 + ' + f(b, 4) + ' · ' + f(25 - v.tmin, 0) + ') = ' + f(r.vocMax, 2) + ' V'),
          card(r.nMax >= 1, 'Maxim de panouri pe string', r.nHi + ' buc', nMaxWhy,
            'Nmax = ⌊Umax ÷ Voc,max⌋ = ⌊' + f(v.umax, 0) + ' ÷ ' + f(r.vocMax, 2) + '⌋ = ' + r.nMax +
            '\nla MPPT maxim: Vmp iarna = ' + f(r.vmpCold, 2) + ' V → ⌊' + f(v.mpptMax, 0) + ' ÷ ' + f(r.vmpCold, 2) + '⌋ = ' + r.nMaxMppt),
          card(potrivit, 'Minim de panouri pe string', r.nMin + ' buc',
            potrivit ? 'Cu mai puține, vara (cald) tensiunea scade sub MPPT minim și invertorul pierde energie.' : 'Minimul e peste maxim: panoul nu se potrivește cu invertorul ăsta.',
            'Vmp vara = ' + f(v.vmp, 2) + ' · (1 − ' + f(g, 4) + ' · ' + f(v.tmax - 25, 0) + ') = ' + f(r.vmpHot, 2) + ' V\nNmin = ⌈' + f(v.mpptMin, 0) + ' ÷ ' + f(r.vmpHot, 2) + '⌉ = ' + r.nMin),
          card(r.okUmax, (auto ? 'Stringul recomandat de ' : 'Stringul tău de ') + v.n + ' panouri, iarna', f(r.uStringCold, 0) + ' V',
            r.okUmax ? 'Sub ' + f(v.umax, 0) + ' V: invertorul e în siguranță și în cea mai rece zi.' : 'Peste ' + f(v.umax, 0) + ' V: scoate panouri din string (max ' + r.nMax + ').',
            v.n + ' × ' + f(r.vocMax, 2) + ' = ' + f(r.uStringCold, 0) + ' V ' + (r.okUmax ? '≤' : '>') + ' ' + f(v.umax, 0) + ' V'),
          card(r.okMpptMin && r.okMpptMax, 'Tensiunea de lucru (MPPT)', f(r.uStringHot, 0) + '…' + f(r.uStringWinter, 0) + ' V',
            r.okMpptMin && r.okMpptMax ? 'Și vara, și iarna stringul rămâne în fereastra MPPT: invertorul scoate toată puterea.'
              : (!r.okMpptMin ? 'Vara tensiunea e sub MPPT minim: pune mai multe panouri (min ' + r.nMin + ').' : 'Iarna tensiunea de lucru trece de MPPT maxim: pune mai puține panouri (max ' + r.nHi + ').'),
            'vara: ' + v.n + ' × ' + f(r.vmpHot, 2) + ' = ' + f(r.uStringHot, 0) + ' V ' + (r.okMpptMin ? '≥' : '<') + ' ' + f(v.mpptMin, 0) + ' V\niarna: ' + v.n + ' × ' + f(r.vmpCold, 2) + ' = ' + f(r.uStringWinter, 0) + ' V ' + (r.okMpptMax ? '≤' : '>') + ' ' + f(v.mpptMax, 0) + ' V'),
          card(r.stringsPerMppt > 0, 'Stringuri pe un MPPT', r.stringsPerMppt + (r.stringsPerMppt === 1 ? ' string' : ' stringuri'), stringWhy, stringForm),
          card(r.okImp, 'Curentul de lucru pe un MPPT', f(r.iLucruMppt, 1) + ' A',
            r.okImp ? 'Sub ' + f(v.imaxMppt, 1) + ' A: invertorul folosește tot curentul panourilor.'
              : 'Peste ' + f(v.imaxMppt, 1) + ' A: invertorul limitează curentul și pierzi ≈ ' + f((1 - v.imaxMppt / r.iLucruMppt) * 100, 0) + ' % la soare plin. Alege un invertor cu curent mai mare pe MPPT sau un panou cu Imp mai mic.',
            r.stringsPerMppt + ' × Imp ' + f(v.imp, 2) + ' = ' + f(r.iLucruMppt, 2) + ' A ' + (r.okImp ? '≤' : '>') + ' ' + f(v.imaxMppt, 1) + ' A')
        ];
        if (L) {
          cards.push(card(L.ok ? true : (best ? 'partial' : false), 'Câte panouri ia invertorul', best ? best.panouri + ' panouri' : '—',
            !best ? 'Nici o combinație nu încape: verifică stringurile și MPPT-urile.'
              : L.ok ? best.strings + ' × ' + best.n + ' panouri dau DC/AC ' + f(best.ratio, 2) + ': în intervalul obișnuit 1,1–1,3.'
                : 'Cu ' + r.totalStrings + ' stringuri de maxim ' + r.nHi + ' panouri, DC/AC ajunge doar la ' + f(best.ratio, 2) + ' (sub 1,1): invertorul e mare pentru panourile astea — merge, dar nu e folosit din plin.',
            'ținta: ' + f(C.DCAC_MIN, 1) + '…' + f(C.DCAC_MAX, 1) + ' × ' + f(v.pac, 0) + ' W ÷ ' + f(v.pmod, 0) + ' W = ' + L.minPanouri + '…' + L.maxPanouri + ' panouri' +
              '\ninvertorul primește maxim ' + r.totalStrings + ' stringuri × ' + r.nHi + ' = ' + L.maxHardware + ' panouri' +
              (best ? '\nales: ' + best.strings + ' × ' + best.n + ' = ' + best.panouri + ' × ' + f(v.pmod, 0) + ' W = ' + f(best.pdc, 0) + ' W → DC/AC = ' + f(best.pdc, 0) + ' ÷ ' + f(v.pac, 0) + ' = ' + f(best.ratio, 2) : '') +
              '\n\nDC/AC = puterea panourilor ÷ puterea invertorului. Se pune de obicei 1,1–1,3: panourile dau rar puterea maximă, așa că puțin mai multe panouri umplu mai bine invertorul.', true));
        }
        if (best) {
          var nInv = C.nrInvertoare(v.pvMw, v.pac);
          cards.push(card('partial', 'Pentru tot parcul', nInv + ' invertoare',
            'Parcul de ' + f(v.pvMw, 1) + ' MW are nevoie de ' + nInv + ' invertoare de ' + f(v.pac / 1000, 0) + ' kW, adică ≈ ' + f(nInv * best.panouri, 0) +
              ' panouri (' + f(nInv * best.pdc / 1e6, 2) + ' MWp).',
            '⌈' + f(v.pvMw * 1000, 0) + ' kW ÷ ' + f(v.pac / 1000, 0) + ' kW⌉ = ' + nInv +
              '\npanouri = ' + nInv + ' × ' + best.panouri + ' = ' + f(nInv * best.panouri, 0) + '\nMWp = ' + nInv + ' × ' + f(best.pdc / 1000, 2) + ' kWp = ' + f(nInv * best.pdc / 1e6, 2) + ' MWp', true));
        }
        return {
          head: head, surse: surse,
          cards: cards
        };
      }
    },

    {
      id: 'retea', nr: 3, name: 'Cabluri și transformator',
      cheie: ['Căderea de tensiune', 'Secțiunea recomandată', 'Întrerupător general'],
      intro: 'Verifici transformatorul (curenți, scurtcircuit, întrerupător) și un cablu: dacă e destul de gros. Îl folosești când alegi aparatele și secțiunea cablurilor.',
      fields: [
        { heading: 'Circuitul verificat' },
        { id: 'sistem', label: 'Sistem', kind: 'select', def: 'AC3', options: [['AC3', 'AC trifazat'], ['DC', 'DC']] },
        { id: 'sursa', label: 'Știu…', kind: 'select', def: 'P', options: [['P', 'puterea (P, U, cos φ)'], ['I', 'curentul direct']] },
        { id: 'pKw', label: 'Putere', unit: 'kW', def: 300, showIf: function (v) { return v.sursa === 'P'; } },
        { id: 'i', label: 'Curent', unit: 'A', def: 217, showIf: function (v) { return v.sursa === 'I'; } },
        { id: 'u', label: 'Tensiune', unit: 'V', def: 800 },
        { id: 'l', label: 'Lungime (un sens)', unit: 'm', def: 150 },
        { id: 'material', label: 'Material', kind: 'select', def: 'Al', options: [['Cu', 'Cupru (γ 56)'], ['Al', 'Aluminiu (γ 34)']] },
        { id: 's', label: 'Secțiunea aleasă', unit: 'mm²', def: 185 },
        { id: 'cos', label: 'cos φ', unit: '', def: 1, max: 1, fold: AV, showIf: function (v) { return v.sistem === 'AC3'; } },
        { id: 'izolatie', label: 'Izolație', kind: 'select', def: 'XLPE', fold: AV, options: [['XLPE', 'XLPE'], ['PVC', 'PVC']] },
        { id: 'duMaxPct', label: 'Cădere maximă permisă', unit: '%', def: 1.5, fold: AV },
        { id: 'iscKa', label: 'Curent de scurtcircuit', unit: 'kA', def: 30, min: 0, fold: AV },
        { id: 't', label: 'Timp de deconectare', unit: 's', def: 0.2, fold: AV }
      ],
      compute: function (v) {
        if (v.uJt >= v.uMt) throw new Error('tensiunea JT trebuie să fie sub tensiunea MT');
        var r = C.trafo(v);
        var raport = v.uMt / v.uJt;
        var cardsTrafo = [{ sectiune: 'Transformator ' + f(v.kva, 0) + ' kVA, ' + f(v.uMt, 1) + '/' + f(v.uJt, 2) + ' kV' },
          card(true, 'Curent nominal pe MT', f(r.inMt) + ' A', 'Pe partea de medie tensiune curentul e mic, pentru că tensiunea e mare.',
            'In = S / (1,732 · U) = ' + f(v.kva, 0) + ' / (1,732 · ' + f(v.uMt, 1) + ') = ' + f(r.inMt) + ' A'),
          card(true, 'Curent nominal pe JT', f(r.inJt, 0) + ' A', 'Pe joasă tensiune curentul e de ' + ori(raport) + ' mai mare: de aici bare și cabluri groase.',
            'In = ' + f(v.kva, 0) + ' / (1,732 · ' + f(v.uJt, 2) + ') = ' + f(r.inJt, 0) + ' A'),
          card(true, 'Scurtcircuit pe bara de JT', '≈ ' + f(r.iscKa, 1) + ' kA', 'Cel mai mare curent la un defect chiar lângă trafo (rețeaua din amonte considerată „infinită”, deci acoperitor).',
            'Isc = In · 100 / uk = ' + f(r.inJt, 0) + ' · 100 / ' + f(v.uk, 1) + ' = ' + f(r.isc, 0) + ' A ≈ ' + f(r.iscKa, 1) + ' kA'),
          card(r.acb !== null, 'Întrerupător general JT (ACB)', r.acb === null ? 'peste 4000 A' : r.acb + ' A',
            r.acb !== null ? 'Prima mărime standard peste ' + f(r.inJt, 0) + ' A.' : 'Curentul trece de 4000 A: împarte pe două trafo-uri sau două bare.',
            'standard: 630 · 800 · 1000 · 1250 · 1600 · 2000 · 2500 · 3200 · 4000 A → ' + (r.acb || '—') + ' A ≥ ' + f(r.inJt, 0) + ' A'),
          card(r.icu !== null, 'Puterea de rupere a aparatelor (Icu)', r.icu === null ? 'peste 65 kA' : r.icu + ' kA',
            r.icu !== null ? 'Aparatele de pe bara de JT trebuie să poată întrerupe ' + f(r.iscKa, 1) + ' kA fără să explodeze.' : 'Scurtcircuitul e peste 65 kA: alege uk mai mare sau împarte bara.',
            'Icu ≥ Isc: 25 · 36 · 50 · 65 kA → ' + (r.icu || '—') + ' kA ≥ ' + f(r.iscKa, 1) + ' kA'),
          card('partial', 'Siguranțe HH pe MT', f(r.hhMin, 0) + '…' + f(r.hhMax, 0) + ' A',
            'Ordin de mărime ' + (r.hhList.length ? '(ex. ' + r.hhList.map(function (x) { return f(x, x % 1 ? 1 : 0); }).join(' / ') + ' A)' : '') + '. Exact: tabelul producătorului siguranțelor, pentru trafo-ul ăsta.',
            '≈ 1,5…2 × In MT = 1,5…2 × ' + f(r.inMt) + ' = ' + f(r.hhMin, 0) + '…' + f(r.hhMax, 0) + ' A'),
          card(true, 'Defectul de JT, văzut pe MT', f(r.iscPeMt, 0) + ' A',
            'Un scurtcircuit de ' + f(r.iscKa, 1) + ' kA pe JT apare pe MT de ' + ori(raport) + ' mai mic: pentru reglajul protecțiilor de MT.',
            'I pe MT = Isc / (U MT / U JT) = ' + f(r.isc, 0) + ' / (' + f(v.uMt, 1) + ' / ' + f(v.uJt, 2) + ') = ' + f(r.iscPeMt, 0) + ' A', true),
          { nota: 'Scurtcircuitul estimat: ' + f(r.iscKa, 1) + ' kA. Câmpul «Curent de scurtcircuit» al circuitului îl scrii tu.' }
        ];
        // de aici, r = circuitul verificat
        r = C.cable(v);
        var ac = v.sistem === 'AC3';
        var iForm;
        if (v.sursa === 'P') {
          iForm = ac
            ? 'I = P / (1,732 · U · cos φ) = ' + f(v.pKw * 1000, 0) + ' / (1,732 · ' + f(v.u, 0) + ' · ' + f(v.cos, 2) + ') = ' + f(r.i) + ' A'
            : 'I = P / U = ' + f(v.pKw * 1000, 0) + ' / ' + f(v.u, 0) + ' = ' + f(r.i) + ' A';
        } else {
          iForm = 'I = ' + f(r.i) + ' A (scris de tine)';
        }
        var duForm = ac
          ? 'ΔU = 1,732 · I · L · cos φ / (γ · S)\n= 1,732 · ' + f(r.i) + ' · ' + f(v.l, 0) + ' · ' + f(v.cos, 2) + ' / (' + r.gamma + ' · ' + fs(v.s) + ') = ' + f(r.du, 2) + ' V'
          : 'ΔU = 2 · L · I / (γ · S)\n= 2 · ' + f(v.l, 0) + ' · ' + f(r.i) + ' / (' + r.gamma + ' · ' + fs(v.s) + ') = ' + f(r.du, 2) + ' V';
        duForm += '\nΔU% = ' + f(r.du, 2) + ' / ' + f(v.u, 0) + ' · 100 = ' + fp(r.duPct) + ' %';
        var rec = r.recomandat;
        var cardsCablu = [
          card(r.i > 0, 'Curentul prin cablu', f(r.i) + ' A', 'Asta e curentul pe care îl duce cablul în funcționare normală.', iForm),
          card(r.okDu, 'Căderea de tensiune', f(r.du, 1) + ' V = ' + fp(r.duPct) + ' %',
            r.okDu ? fp(r.duPct) + ' % ≤ ' + f(v.duMaxPct, 1) + ' %: la capăt ajunge destulă tensiune.' : fp(r.duPct) + ' % > ' + f(v.duMaxPct, 1) + ' %: cablul e prea subțire pentru lungimea asta — mărește secțiunea.',
            duForm),
          card(r.okTermic, 'Rezistă la scurtcircuit?', 'min ' + f(r.sTermic, 1) + ' mm²',
            r.okTermic ? fs(v.s) + ' mm² ≥ ' + f(r.sTermic, 1) + ' mm²: cablul nu se arde cât protecția îl deconectează.' : fs(v.s) + ' mm² < ' + f(r.sTermic, 1) + ' mm²: la scurtcircuit cablul s-ar încălzi prea tare. Secțiunea standard minimă: ' + fs(r.sTermicStd) + ' mm².',
            'S ≥ Isc · √t / k   (k ' + v.material + '-' + v.izolatie + ' = ' + r.k + ')\n= ' + f(v.iscKa * 1000, 0) + ' A · √' + f(v.t, 2) + ' / ' + r.k + ' = ' + f(r.sTermic, 1) + ' mm² → standard ' + fs(r.sTermicStd) + ' mm²'),
          card(rec !== null && v.s >= rec ? 'partial' : false, 'Secțiunea recomandată', rec === null ? 'peste 630 mm²' : fs(rec) + ' mm²',
            rec === null ? 'Nicio secțiune până la 630 mm² nu trece: pune cabluri în paralel sau scurtează traseul.'
              : (v.s >= rec ? 'Cea mai mică secțiune standard care trece ambele verificări. Alegerea ta (' + fs(v.s) + ' mm²) e bună' + (v.s > rec ? ', dar mai mare decât e nevoie.' : '.') + ' Verificare parțială: curentul admisibil după pozare nu e inclus.' : 'Alegerea ta (' + fs(v.s) + ' mm²) e prea mică. Prima secțiune standard care trece ambele verificări e ' + fs(rec) + ' mm².'),
            'caut în 1,5 · 2,5 · 4 … 630 mm² prima S cu ΔU% ≤ ' + f(v.duMaxPct, 1) + ' % și S ≥ ' + f(r.sTermic, 1) + ' mm²', true)
        ];
        var trafoOk = cardsTrafo.every(function (c) { return c.ok !== false; });
        var cabluOk = r.okDu && r.okTermic;
        var headRetea = '<div class="hero ' + (trafoOk && cabluOk ? 'ok' : 'bad') + '"><div class="big">' +
          (cabluOk ? 'Cablul de <b>' + fs(v.s) + ' mm²</b> trece' : 'Cablul de <b>' + fs(v.s) + ' mm²</b> nu trece') + '</div>' +
          '<p>Cădere de tensiune ' + fp(r.duPct) + ' % (maxim ' + f(v.duMaxPct, 1) + ' %)' + (rec !== null ? ' · minim necesar ' + fs(rec) + ' mm²' : '') + '.</p>' +
          '<p>La transformator: întrerupător general ' + cardsTrafo[4].value + ', aparate de ' + cardsTrafo[5].value + ' (scurtcircuit ' + cardsTrafo[3].value + ').</p></div>';
        return {
          head: headRetea,
          cards: cardsTrafo.concat([{ sectiune: 'Circuitul verificat' }], cardsCablu),
          note: 'Nu e inclusă încălzirea în regim normal (curentul admisibil din tabelul producătorului, după modul de pozare) — se verifică separat.' +
            (ac ? '' : ' La stringuri PV se folosește de obicei cablu solar de 4 sau 6 mm².')
        };
      }
    },

    {
      id: 'bess', nr: 4, name: 'BESS',
      cheie: ['Energia care ajunge', 'Cât timp descarcă', 'C-rate'],
      intro: 'Afli câtă energie dă bateria în rețea: una de „10 MWh” dă mai puțin, din cauza pierderilor. Îl folosești când dimensionezi bateria.',
      fields: [
        { id: 'bessMw', label: 'Putere (0 = fără baterie)', unit: 'MW', def: 5, shared: true, min: 0 },
        { id: 'bessMwh', label: 'Capacitate pe etichetă (0 = fără baterie)', unit: 'MWh', def: 10.032, shared: true, min: 0 },
        { id: 'cerutMwh', label: 'Energie cerută la PCC (contract)', unit: 'MWh', def: 9, min: 0 },
        { id: 'soc', label: 'Fereastra SoC folosită', unit: '%', def: 95, shared: true, max: 100, fold: AV },
        { id: 'eff', label: 'Randament pe drum (baterie → PCC)', unit: '', def: 0.97, max: 1, fold: AV },
        { id: 'auxKw', label: 'Servicii proprii (HVAC etc.)', unit: 'kW', def: 75, min: 0, fold: AV },
        { id: 'cicluri', label: 'Cicluri pe zi', unit: '', def: 1, min: 0, fold: AV }

      ],
      compute: function (v) {
        var r = C.bess({ mw: v.bessMw, mwh: v.bessMwh, soc: v.soc, eff: v.eff, auxKw: v.auxKw, cicluri: v.cicluri, cerutMwh: v.cerutMwh });
        if (r.faraBess) {
          return { head: '<div class="hero partial"><div class="big">Proiect fără baterie</div><p>Pune o putere și o capacitate mai mari ca 0 ca să vezi ce dă bateria în rețea.</p></div>', cards: [] };
        }
        var ORIENT = ' Orientativ: limita exactă e în fișa și garanția producătorului.';
        var cards = [
          card(r.ore > 0, 'Cât timp descarcă la putere maximă', f(r.ore, 2) + ' h', 'Baterie „de ' + f(r.ore, 0) + ' ore”: dă ' + f(v.bessMw, 1) + ' MW atâta timp.',
            'ore = MWh / MW = ' + f(v.bessMwh, 3) + ' / ' + f(v.bessMw, 2) + ' = ' + f(r.ore, 2) + ' h'),
          card(r.okCRate ? true : 'partial', 'C-rate', f(r.cRate, 2) + 'C', (r.okCRate ? 'Sub 1C: descărcare de cel puțin o oră.' : 'Peste 1C: descărcare foarte rapidă — verifică dacă celulele permit.') + ORIENT,
            'C = MW / MWh = ' + f(v.bessMw, 2) + ' / ' + f(v.bessMwh, 3) + ' = ' + f(r.cRate, 2) + 'C'),
          card(r.okCerut, 'Energia care ajunge în rețea (PCC)', f(r.ePcc, 2) + ' MWh (' + f(r.pct, 0) + ' %)',
            r.okCerut ? 'Peste cele ' + f(v.cerutMwh, 2) + ' MWh cerute: contractul e respectat.' : 'Sub cele ' + f(v.cerutMwh, 2) + ' MWh cerute: mai adaugă capacitate (sau cere mai puțin în contract).',
            'E = MWh · SoC · η − aux · ore\n= ' + f(v.bessMwh, 3) + ' · ' + f(v.soc / 100, 2) + ' · ' + f(v.eff, 2) + ' − ' + f(v.auxKw / 1000, 3) + ' · ' + f(r.ore, 2) + ' = ' + f(r.ePcc, 2) + ' MWh'),
          card(v.cicluri <= 2 ? true : 'partial', 'Utilizare pe an', f(r.cicluriAn, 0) + ' cicluri · ' + f(r.mwhAn, 0) + ' MWh',
            (v.cicluri <= 2 ? 'Până la 1–2 cicluri/zi intră de obicei în garanția producătorului.' : 'Peste 2 cicluri/zi bateria îmbătrânește repede — verifică garanția.') + ORIENT,
            'cicluri/an = ' + f(v.cicluri, 1) + ' · 365 = ' + f(r.cicluriAn, 0) + '\nMWh/an = ' + f(r.ePcc, 2) + ' · ' + f(r.cicluriAn, 0) + ' = ' + f(r.mwhAn, 0) + ' MWh')
        ];
        var head = '<div class="hero ' + (r.okCerut ? 'ok' : 'bad') + '"><div class="big">Bateria dă <b>' + f(r.ePcc, 2) + ' MWh</b> în rețea</div>' +
          '<p>Din ' + f(v.bessMwh, 2) + ' MWh pe etichetă ajung ' + f(r.pct, 0) + ' %: ' + (r.okCerut ? 'peste' : 'sub') + ' cei ' + f(v.cerutMwh, 2) + ' MWh ceruți. Descarcă ' + f(r.ore, 1) + ' h la ' + f(v.bessMw, 1) + ' MW.</p></div>';
        return { head: head, cards: cards };
      }
    },

    {
      id: 'materiale', nr: 5, name: 'Materiale și cost',
      cheie: ['Invertoare în parc', 'Panouri în parc', 'Total'],
      intro: 'Afli ce echipamente cumperi și cât costă, din oferte publice cu link. Îl folosești pentru un buget estimativ. Prețurile sunt fără TVA.',
      fields: [
        { heading: '1. Prețuri proprii (opțional, fără TVA)' },
        { id: 'pretPanou', label: 'Panou (gol = oferta din catalog)', unit: 'lei/buc', def: null, optional: true, placeholder: 'din catalog' },
        { id: 'pretInvertor', label: 'Invertor (gol = oferta din catalog)', unit: 'lei/buc', def: null, optional: true, placeholder: 'din catalog' },
        { id: 'pretTrafo', label: 'Transformator', unit: 'lei/buc', def: null, optional: true, placeholder: 'necesită ofertă' },
        { id: 'pretBess', label: 'Sistem BESS complet', unit: 'lei', def: null, optional: true, placeholder: 'necesită ofertă' },
        { id: 'cursEur', label: 'Curs EUR (gol = nu adun lei cu EUR)', unit: 'lei', def: null, optional: true, placeholder: 'cursul BNR al zilei', fold: AV },
        { id: 'cotaTva', label: 'Cota TVA', unit: '%', def: 21, min: 0, max: 50, fold: AV }
      ],
      compute: function (v) {
        var s = values(TAB_BY_ID.string), best = null;
        try {
          if (!(s.n > 0)) s = Object.assign({}, s, { n: nRecomandat(s) });
          var rs = C.stringPV(s);
          best = rs.layout && rs.layout.best;
        } catch (e) { best = null; }
        if (!best) throw new Error('corectează întâi Configurația PV (pasul 2) — nu există o combinație validă de panouri pe invertor');

        var q = C.cantitatiParc({ pvMw: v.pvMw, pac: s.pac, panouriPeInvertor: best.panouri, pmod: s.pmod,
          nTrafo: v.nTrafo, bessMw: v.bessMw, bessMwh: v.bessMwh });
        var panouCat = K.panou(s.panou), invCat = K.invertor(s.invertor);
        var pp = pretLinie(v.pretPanou, panouCat && panouCat.id, v);
        var pi = pretLinie(v.pretInvertor, invCat && invCat.id, v);
        var pt = pretLinie(v.pretTrafo, null, v);
        var pb = pretLinie(v.pretBess, null, v);
        var linii = [
          { nume: 'Panouri ' + (panouCat ? scurt(panouCat.nume) : f(s.pmod, 0) + ' W (date proprii)'), cantitate: q.panouri, unitate: 'buc', p: pp },
          { nume: 'Invertoare ' + (invCat ? scurt(invCat.nume) : f(s.pac / 1000, 0) + ' kW (date proprii)'), cantitate: q.invertoare, unitate: 'buc', p: pi },
          { nume: 'Transformatoare ' + f(v.kva, 0) + ' kVA, ' + f(v.uMt, 1) + '/' + f(v.uJt, 2) + ' kV', cantitate: q.transformatoare, unitate: 'buc', p: pt },
          { nume: 'Sistem BESS complet ' + f(v.bessMw, 1) + ' MW / ' + f(v.bessMwh, 3) + ' MWh', cantitate: q.bess, unitate: 'sistem', p: pb }
        ].map(function (l) { return Object.assign(l, { pret: l.p.pret, moneda: l.p.moneda }); });
        var d = C.deviz(linii, { cursEur: v.cursEur, cotaTva: v.cotaTva, kwp: q.kwp });

        /* --- rezultatul mare --- */
        var parti = [];
        if (d.totalLei !== null) parti.push(bani(d.totalLei, 'RON'));
        else { if (d.totalRon > 0) parti.push(bani(d.totalRon, 'RON')); parti.push(bani(d.totalEur, 'EUR')); }
        var total = parti.join(' + ');
        var cuPret = d.linii.length - d.lipsa.length;
        var head = '<div class="hero partial"><div class="big">' +
          (d.complet ? 'Echipamente principale: ≈ <b>' + total + '</b> fără TVA'
            : cuPret ? 'Deviz incomplet: <b>' + total + '</b> fără TVA, doar pentru liniile cu preț'
              : 'Niciun preț încă: toate liniile necesită ofertă') + '</div>';
        if (d.lipsa.length) head += '<p>Fără preț: ' + esc(d.lipsa.join('; ')) + '. Cere ofertă și scrie prețul în stânga.</p>';
        if (d.totalLei === null) head += '<p class="warn">Sunt prețuri în lei și în EUR. Scrie cursul EUR ca să le adun.</p>';
        if (d.leiPeKwp !== null) head += '<p>Cu TVA ' + f(v.cotaTva, 0) + ' %: ' + bani(d.totalCuTva, 'RON') + ' · ' + bani(d.leiPeKwp, 'RON') + ' pe kWp instalat.</p>';
        head += '<p class="small">Estimare pe baza prețurilor publice verificate la datele indicate. Prețurile și disponibilitatea se pot modifica. Nu reprezintă ofertă comercială.</p></div>';

        /* --- tabelul devizului --- */
        var tabel = tabelDeviz(d, v);

        /* --- toate ofertele pentru modelele alese --- */
        var surse = '<div class="sources">' + listaOferte('Panou', panouCat, pp, v) + listaOferte('Invertor', invCat, pi, v) +
          '<p>Transformatoarele și sistemul BESS nu au preț public: se cer oferte de la producător sau integrator.</p>' +
          '<p>Prețul public pe bucată nu este prețul de achiziție pentru cantitățile unui parc: la volum se negociază direct cu distribuitorul.</p></div>';

        var cards = [
          card(true, 'Invertoare în parc', q.invertoare + ' buc', 'Puterea parcului împărțită la puterea unui invertor, rotunjit în sus.',
            '⌈' + f(v.pvMw * 1000, 0) + ' kW ÷ ' + f(s.pac / 1000, 0) + ' kW⌉ = ' + q.invertoare + ' invertoare'),
          card(true, 'Panouri în parc', f(q.panouri, 0) + ' buc', 'Câte panouri ia un invertor (pasul 2) × câte invertoare are parcul: ' + f(q.kwp / 1000, 2) + ' MWp.',
            q.invertoare + ' invertoare × ' + best.panouri + ' panouri = ' + f(q.panouri, 0) + ' buc\n' + f(q.panouri, 0) + ' × ' + f(s.pmod, 0) + ' W = ' + f(q.kwp / 1000, 2) + ' MWp'),
          card('partial', 'Prețul panoului', pp.pret === null ? 'Necesită ofertă' : bani(pp.pret, pp.moneda) + '/buc',
            pp.oferta ? 'Cea mai ieftină ofertă publică pentru modelul exact, adusă la preț pe bucată fără TVA.' : (pp.pret === null ? 'Nu inventăm un preț: fără ofertă pentru modelul exact, linia rămâne goală.' : 'Prețul scris de tine înlocuiește oferta din catalog.'),
            formulaPret(pp, v)),
          card('partial', 'Prețul invertorului', pi.pret === null ? 'Necesită ofertă' : bani(pi.pret, pi.moneda) + '/buc',
            pi.oferta ? 'Cea mai ieftină ofertă publică pentru modelul exact, adusă la preț pe bucată fără TVA.' : (pi.pret === null ? 'Nu inventăm un preț: fără ofertă pentru modelul exact, linia rămâne goală.' : 'Prețul scris de tine înlocuiește oferta din catalog.'),
            formulaPret(pi, v))
        ];
        cards.push(card('partial', d.complet ? 'Total echipamente, fără TVA' : 'Total parțial, fără TVA', cuPret ? total : 'Necesită ofertă',
          d.complet ? 'Toate liniile au preț. Rămâne o estimare, nu o ofertă.' : 'Doar liniile cu preț; liniile fără preț nu sunt puse pe zero.',
          d.linii.map(function (l) {
            return l.nume + ': ' + (l.valoare === null ? 'necesită ofertă' : f(l.cantitate, 0) + ' × ' + bani(l.pret, l.moneda) + ' = ' + bani(l.valoare, l.moneda));
          }).join('\n'), true));
        if (d.leiPeKwp !== null) {
          cards.push(card('partial', 'Cost echipamente pe kWp', bani(d.leiPeKwp, 'RON') + '/kWp', 'Doar echipamentele din tabel, fără montaj, structură și cabluri.',
            bani(d.totalLei, 'RON') + ' ÷ ' + f(q.kwp, 0) + ' kWp = ' + bani(d.leiPeKwp, 'RON') + ' pe kWp', true));
        }
        return {
          head: head, compara: tabel, surse: surse, cards: cards,
          note: 'Nu sunt incluse: structura de montaj, cablurile, tablourile și protecțiile, celulele de MT, lucrările civile, montajul, transportul, proiectarea și avizele.'
        };
      }
    },
    {
      id: 'pvbess', nr: 6, name: 'Comparație și concluzii',
      cheie: ['Energie tăiată', 'Recuperat cu bateria', 'Venit brut'],
      intro: 'Compari parcul fără și cu baterie: câtă energie se pierde la prânz și câtă recuperează bateria. Îl folosești ca să arăți de ce merită bateria.',
      fields: [
        { id: 'pretAmiaza', label: 'Preț energie la prânz', unit: 'lei/MWh', def: 250, min: 0 },
        { id: 'pretSeara', label: 'Preț energie seara', unit: 'lei/MWh', def: 700, min: 0 },
        { id: 'zile', label: 'Zile senine pe an (cu tăiere)', unit: 'zile', def: 150, min: 0, max: 366, fold: AV },
        { id: 'rte', label: 'Randament dus-întors al bateriei', unit: '', def: 0.87, max: 1, fold: AV }
      ],
      compute: function (v) {
        var r = C.pvBess({ pv: v.pvMw, atr: v.atrMw, bessMw: v.bessMw, bessMwh: v.bessMwh, soc: v.soc, rte: v.rte,
          pretAmiaza: v.pretAmiaza, pretSeara: v.pretSeara, zile: v.zile });
        var limita = r.stocat === 0 ? '' : (r.stocat >= r.utilizabil - 1e-6 ? 'se umple: o oprește capacitatea în MWh' : (r.incarcabil < r.taiat - 1e-6 ? 'nu ține pasul: o oprește puterea în MW' : 'a încăput tot ce se tăia'));
        var cards = [
          card(true, 'Producția PV într-o zi senină', f(r.prod, 1) + ' MWh', 'Aria de sub curbă: ziua de 12 ore, jumătate de sinusoidă cu vârful ' + f(v.pvMw, 1) + ' MW.',
            'E = P · 12 · 2 / π = ' + f(v.pvMw, 2) + ' · 7,64 = ' + f(r.prod, 1) + ' MWh'),
          card(r.taiat <= 1e-6 ? true : 'partial', 'Energie tăiată (fără baterie)', f(r.taiat, 2) + ' MWh/zi',
            r.taiat <= 1e-6 ? 'PV nu trece de limita din aviz: nu se pierde nimic.' : 'Atât produc panourile peste ' + f(v.atrMw, 2) + ' MW la prânz — fără baterie se pierde (' + f(r.pctTaiat, 1) + ' % din producție).',
            'tăiat = ∫ max(0, P(t) − ATR) dt  = zona roșie din grafic'),
          card(r.vandut > 0 || r.taiat <= 1e-6 ? true : 'partial', 'Recuperat cu bateria, vândut seara', f(r.vandut, 2) + ' MWh/zi',
            r.taiat <= 1e-6 ? 'Nu e nimic de recuperat; bateria poate face doar arbitraj din rețea.'
              : !(r.stocat > 0) ? 'Proiect fără baterie: energia tăiată se pierde.'
              : 'Bateria stochează ' + f(r.stocat, 2) + ' MWh (' + limita + '), iar seara ajung în rețea ' + f(r.pctRecuperat, 0) + ' % din ce se tăia.',
            'stocat = min(tăiat ' + f(r.taiat, 2) + '; limita MW ' + f(r.incarcabil, 2) + '; ' + f(v.bessMwh, 3) + ' · ' + f(v.soc / 100, 2) + ' = ' + f(r.utilizabil, 2) + ') = ' + f(r.stocat, 2) + ' MWh\nvândut = ' + f(r.stocat, 2) + ' · RTE ' + f(v.rte, 2) + ' = ' + f(r.vandut, 2) + ' MWh'),
          card(r.leiZi > 0 || r.taiat <= 1e-6, 'Venit brut suplimentar estimat', f(r.leiZi, 0) + ' lei/zi · ' + f(r.leiAn, 0) + ' lei/an',
            r.taiat <= 1e-6 ? 'Fără tăiere nu apare venit în plus din modelul ăsta. Fără costuri, taxe și degradare: nu e profit.' : 'Energie care altfel se pierdea, vândută la prețul de seară. (Chiar și la prețul de prânz ar fi valorat ' + f(r.pierdutFaraBess, 0) + ' lei/zi.) Fără costuri, taxe și degradare: nu e profit.',
            'lei/zi = ' + f(r.vandut, 2) + ' MWh · ' + f(v.pretSeara, 0) + ' lei/MWh = ' + f(r.leiZi, 0) + '\nlei/an = ' + f(r.leiZi, 0) + ' · ' + f(v.zile, 0) + ' zile = ' + f(r.leiAn, 0), true)
        ];
        var fara = C.pvBess({ pv: v.pvMw, atr: v.atrMw, bessMw: 0, bessMwh: 0, soc: v.soc, rte: v.rte,
          pretAmiaza: v.pretAmiaza, pretSeara: v.pretSeara, zile: v.zile });
        var compara = '<table class="compara"><thead><tr><th>Pe o zi senină</th><th>Fără BESS</th><th>Cu BESS</th></tr></thead><tbody>' +
          '<tr><td>Energie produsă de PV</td><td>' + f(fara.prod, 1) + ' MWh</td><td>' + f(r.prod, 1) + ' MWh</td></tr>' +
          '<tr><td>Energie peste limita ATR</td><td>' + f(fara.taiat, 2) + ' MWh</td><td>' + f(r.taiat, 2) + ' MWh</td></tr>' +
          '<tr><td>Energie recuperată și livrată seara</td><td>' + f(fara.vandut, 2) + ' MWh</td><td>' + f(r.vandut, 2) + ' MWh</td></tr>' +
          '<tr><td>Energie pierdută</td><td>' + f(fara.taiat, 2) + ' MWh</td><td>' + f(r.taiat - r.stocat, 2) + ' MWh</td></tr>' +
          '<tr><td>Venit brut suplimentar estimat pe an</td><td>0 lei</td><td>' + f(r.leiAn, 0) + ' lei</td></tr>' +
          '</tbody></table>';
        var headPv = r.taiat <= 1e-6
          ? '<div class="hero ok"><div class="big">Nu se taie energie</div><p>Parcul nu trece de limita din aviz de ' + f(v.atrMw, 2) + ' MW.</p></div>'
          : '<div class="hero ' + (r.vandut > 0 ? 'ok' : 'partial') + '"><div class="big">' + (r.vandut > 0
            ? 'Bateria recuperează <b>' + f(r.vandut, 2) + ' MWh</b> pe zi'
            : 'Se pierd <b>' + f(r.taiat, 2) + ' MWh</b> pe zi') + '</div>' +
            '<p>La prânz se taie ' + f(r.taiat, 2) + ' MWh peste limita din aviz' + (r.vandut > 0 ? '; vânduți seara, aduc ≈ <b>' + f(r.leiAn, 0) + ' lei pe an</b> (venit brut, nu profit).' : ': fără baterie, energia asta se pierde.') + '</p></div>';
        return {
          head: headPv,
          cards: cards,
          chart: chartSvg(v, r),
          compara: compara,
          rezumat: rezumatHtml(),
          actions: [
            { label: 'Desenează schema parcului', run: schemaParcului },
            { label: 'Probează o baterie', run: function () { go('baterie'); } },
            { label: 'Tipărește rezumatul', run: function () { window.print(); } }
          ],
          note: 'Model simplu, ca să vezi ordinul de mărime: zi senină de 12 h, producție = jumătate de sinusoidă cu vârful dat; ce trece de ATR se taie; bateria ia cât îi permit puterea (MW) și capacitatea (' + f(v.soc, 0) + ' % din MWh), iar seara dă înapoi × ' + f(v.rte, 2) + ' (randament dus-întors). Nu ține cont de nori, de degradare sau de taxe. Adăugarea unei baterii poate cere actualizarea avizului de racordare; se confirmă cu operatorul.',
          answer: r.taiat > 1e-6 ? '<b>Cum putem realiza acest proiect mai bine?</b>Cu o baterie, energia care la prânz s-ar tăia ajunge în rețea seara. În exemplu se recuperează ' + f(r.vandut, 2) + ' MWh pe zi din ' + f(r.taiat, 2) + ' MWh tăiați.' : ''
        };
      }
    },

    {
      id: 'casa', secundar: true, name: 'Calcul pentru o locuință',
      cheie: ['Câte panouri', 'Panouri pe un string', 'Prețul estimativ'],
      intro: 'Pentru o casă: scrii cât curent consumi și unde e casa, iar aplicația îți spune câte panouri îți trebuie, ce invertor, câte panouri pui pe un string și cât costă cam tot sistemul.',
      fields: [
        { heading: '1. Consumul tău' },
        { id: 'consumLuna', label: 'Cât consumi pe lună (scrie pe factură, în kWh)', unit: 'kWh', def: 300, wide: true },
        { heading: '2. Casa' },
        { id: 'oras', label: 'Orașul (cel mai apropiat)', kind: 'select', def: 'bucuresti',
          options: K.LOCURI.map(function (l) { return [l.id, l.nume + ' (' + l.kwhKwp + ' kWh pe an la 1 kWp)']; }) },
        { id: 'orientare', label: 'Încotro stă acoperișul', kind: 'select', def: 'sud',
          options: K.ORIENTARI.map(function (o) { return [o.id, o.nume]; }) },
        { heading: '3. Panoul' },
        { id: 'panou', label: 'Panou', kind: 'select', wide: true, def: 'trina-450neg9r28',
          options: optiuni(K.PANOURI).filter(function (o) { return o[0] !== 'altul'; }) },
        { id: 'pretMin', label: 'Preț minim pe kWp', unit: 'lei', def: K.PRET.min, fold: 'Prețul (lei pe kWp instalat — îl poți schimba cu oferta ta)' },
        { id: 'pretMax', label: 'Preț maxim pe kWp', unit: 'lei', def: K.PRET.max, fold: 'Prețul (lei pe kWp instalat — îl poți schimba cu oferta ta)' },
        { id: 'pretPanou', label: 'Preț panou (gol = oferta publică)', unit: 'lei/buc', def: null, optional: true, placeholder: 'din catalog', fold: 'Prețul echipamentelor (din oferte publice — îl poți schimba)' },
        { id: 'pretInvertor', label: 'Preț invertor (gol = oferta publică)', unit: 'lei/buc', def: null, optional: true, placeholder: 'din catalog', fold: 'Prețul echipamentelor (din oferte publice — îl poți schimba)' },
        { id: 'cursEur', label: 'Curs EUR (BNR ' + K.CURS_EUR.data.split('-').reverse().join('.') + ')', unit: 'lei', def: K.CURS_EUR.valoare, optional: true, placeholder: 'gol = nu adun', fold: 'Prețul echipamentelor (din oferte publice — îl poți schimba)' },
        { id: 'cotaTva', label: 'Cota TVA', unit: '%', def: 21, min: 0, max: 50, fold: 'Prețul echipamentelor (din oferte publice — îl poți schimba)' }
      ],
      compute: function (v) {
        var loc = K.loc(v.oras), ori_ = K.orientare(v.orientare), pan = K.panou(v.panou);
        var invList = K.INVERTOARE.filter(function (i) { return i.tip === 'rezidential'; })
          .map(function (i) { return Object.assign({ id: i.id }, K.invertorInputs(i)); });
        if (!(v.consumLuna > 0)) throw new Error('scrie un consum mai mare ca 0');
        var x = C.casa({ consumLuna: v.consumLuna, kwhKwp: loc.kwhKwp, factor: ori_.factor, panou: K.panouInputs(pan),
          invertoare: invList, tmin: loc.tmin, tmax: 70, pretMin: v.pretMin, pretMax: v.pretMax });
        var a = x.alegere;
        var panScurt = pan.nume.replace(/\s*\([^)]*\)\s*$/, '');
        function lei(n) { return f(Math.round(n / 100) * 100, 0); }

        var head;
        if (!a) {
          head = '<div class="hero bad"><div class="big">✘ Panoul ăsta nu merge cu invertoarele de casă din listă</div><p>Alege alt panou (de exemplu Trina 450 W).</p></div>';
          return { head: head, cards: [] };
        }
        var inv = K.invertor(a.inv.id);
        var bun = !a.mic && !a.peste && a.r.okImp;
        head = '<div class="hero ' + (bun ? 'ok' : 'bad') + '">' +
          '<div class="big">Îți trebuie <b>' + a.total + '</b> panouri de ' + pan.pmax + ' W (' + f(a.kwp, 2) + ' kWp)</div>' +
          '<p class="rec">Le legi pe <b>' + a.s + (a.s === 1 ? ' string' : ' stringuri') + ' × ' + a.n + ' panouri</b>' +
            (a.s > 1 && a.s <= a.inv.nMppt ? ' (câte un string pe fiecare MPPT)' : '') + ', la un invertor <b>' + esc(inv.nume.replace(/\s*\([^)]*\)\s*$/, '')) + '</b> de ' + f(inv.pac / 1000, 0) + ' kW.</p>' +
          '<p>Pe un string pot sta între ' + a.r.nMin + ' și ' + a.r.nHi + ' panouri de felul ăsta, deci ' + a.n + ' e în regulă.</p>' +
          '<p>Produc ≈ <b>' + f(x.productieAn, 0) + ' kWh pe an</b>, adică ' + f(x.acoperire * 100, 0) + ' % din consumul tău (' + f(x.consumAn, 0) + ' kWh pe an).</p>' +
          '<p class="rec">Preț estimativ: <b>' + lei(x.pretMin) + ' – ' + lei(x.pretMax) + ' lei</b> (panouri, invertor, structură, montaj; fără baterie).</p>';
        if (!a.r.okImp) head += '<p class="warn">✘ Curentul panoului (Imp ' + f(pan.imp, 2) + ' A) e peste ce ia invertorul pe un MPPT (' + f(a.inv.imaxMppt, 0) + ' A): pierzi din putere la soare plin. Alege un panou cu Imp mai mic (de exemplu Trina 450 W, 10,09 A).</p>';
        if (a.mic) head += '<p class="warn">✘ Nici cel mai mare invertor din listă nu ia toate cele ' + x.panouriNecesare + ' panouri: ar trebui un invertor mai mare sau două invertoare.</p>';
        if (a.peste) head += '<p class="warn">✘ Panourile sunt prea multe pentru invertorul ăsta (DC/AC ' + f(a.ratio, 2) + ', peste 1,3): ar trebui un invertor mai mare sau două.</p>';
        if (!a.mic && a.ratio < 0.8) head += '<p class="small">Invertorul de ' + f(inv.pac / 1000, 0) + ' kW e mare pentru ' + f(a.kwp, 2) + ' kWp (DC/AC ' + f(a.ratio, 2) + '). Merge, și poți adăuga panouri mai târziu; un invertor mai mic ar fi mai ieftin, dar încă nu e în listă.</p>';
        if (a.total > x.panouriNecesare) head += '<p class="small">Din calcul ieșeau ' + x.panouriNecesare + ' panouri; am rotunjit la ' + a.total + ' ca stringurile să fie egale sau să ajungă la minimul de pe string.</p>';
        /* --- echipamentele, din oferte publice --- */
        var pp = pretLinie(v.pretPanou, pan.id, v, a.total);
        var pi = pretLinie(v.pretInvertor, inv.id, v, 1);
        var d = C.deviz([
          { nume: 'Panouri ' + panScurt, cantitate: a.total, unitate: 'buc', pret: pp.pret, moneda: pp.moneda, p: pp },
          { nume: 'Invertor ' + scurt(inv.nume), cantitate: 1, unitate: 'buc', pret: pi.pret, moneda: pi.moneda, p: pi }
        ], { cursEur: v.cursEur, cotaTva: v.cotaTva, kwp: a.kwp });
        if (d.complet && d.totalLei !== null) {
          head += '<p class="rec">Panourile și invertorul, din oferte publice: <b>' + bani(d.totalCuTva, 'RON') + ' cu TVA</b> (' + bani(d.totalLei, 'RON') + ' fără TVA). ' +
            'Din prețul estimat mai sus, restul e structură, cabluri, protecții, montaj și transport.</p>';
        } else if (d.lipsa.length) {
          head += '<p>Fără preț public pentru: ' + esc(d.lipsa.join('; ')) + '. Alege alt model sau scrie prețul din oferta ta.</p>';
        } else {
          head += '<p class="warn">Sunt prețuri în lei și în EUR. Scrie cursul EUR ca să le adun.</p>';
        }
        if (pp.subMinim) head += '<p class="warn">' + esc(pp.oferta.furnizor) + ' vinde panoul doar de la ' + pp.oferta.minBuc + ' buc.: pentru ' + a.total + ' panouri cere ofertă de la un magazin care vinde la bucată.</p>';
        head += '</div>';
        var tabelCasa = tabelDeviz(d, v) + '<div class="sources">' + listaOferte('Panou', pan, pp, v) + listaOferte('Invertor', inv, pi, v) +
          '<p>Cursul EUR — ' + sursaHtml(K.CURS_EUR.sursa.text + ' — ' + K.CURS_EUR.sursa.url) + '</p></div>';

        var surse = '<div class="sources">' +
          '<p>Producția — ' + sursaHtml(K.PVGIS) + '</p>' +
          '<p>Prețul — ' + sursaHtml(K.PRET.sursa) + ' Ofertele reale diferă: cere 2–3 oferte și pune prețul lor mai sus.</p>' +
          '<p>Panou — ' + sursaHtml(pan.sursa) + '</p>' +
          '<p>Invertor — ' + sursaHtml(inv.sursa) + '</p>' +
          '<p>E o predimensionare: umbrele, suprafața acoperișului și avizul de racordare le verifici separat.</p></div>';

        var cards = [
          card(true, 'Consumul pe an', f(x.consumAn, 0) + ' kWh', 'Cât consumă casa într-un an.', f(v.consumLuna, 0) + ' kWh × 12 luni = ' + f(x.consumAn, 0) + ' kWh'),
          card(true, 'Cât produce 1 kWp la tine', f(x.prodKwp, 0) + ' kWh/an', 'Din PVGIS pentru ' + loc.nume + ', corectat după cum stă acoperișul (' + ori_.nume.toLowerCase() + ').',
            f(loc.kwhKwp, 0) + ' kWh × ' + f(ori_.factor, 2) + ' = ' + f(x.prodKwp, 0) + ' kWh pe an la 1 kWp'),
          card(true, 'Puterea de care ai nevoie', f(x.kwpNecesar, 2) + ' kWp', 'Cât trebuie să instalezi ca să produci într-un an cât consumi.',
            f(x.consumAn, 0) + ' ÷ ' + f(x.prodKwp, 0) + ' = ' + f(x.kwpNecesar, 2) + ' kWp'),
          card(true, 'Câte panouri', a.total + ' buc', 'Împărțim puterea la puterea unui panou și rotunjim în sus.',
            f(x.kwpNecesar * 1000, 0) + ' W ÷ ' + pan.pmax + ' W = ' + f(x.kwpNecesar * 1000 / pan.pmax, 2) + ' → ' + x.panouriNecesare + ' panouri' +
            (a.total !== x.panouriNecesare ? '\nrotunjit pentru stringuri: ' + a.s + ' × ' + a.n + ' = ' + a.total : '')),
          card(a.n >= a.r.nMin && a.n <= a.r.nHi, 'Panouri pe un string', a.n + ' buc', 'Iarna stringul nu trece de ' + f(a.inv.umax, 0) + ' V, vara nu coboară sub MPPT minim (' + f(a.inv.mpptMin, 0) + ' V).',
            'minim ' + a.r.nMin + ' (vara, ' + a.r.nMin + ' × ' + f(a.r.vmpHot, 2) + ' V ≥ ' + f(a.inv.mpptMin, 0) + ' V)\nmaxim ' + a.r.nHi + ' (iarna la ' + f(loc.tmin, 0) + ' °C, Voc ' + f(a.r.vocMax, 2) + ' V)\nales: ' + a.n + ' → iarna ' + a.n + ' × ' + f(a.r.vocMax, 2) + ' = ' + f(a.n * a.r.vocMax, 0) + ' V ≤ ' + f(a.inv.umax, 0) + ' V'),
          card(!a.mic && !a.peste, 'Invertorul', f(inv.pac / 1000, 0) + ' kW', 'Cel mai mic invertor din listă care ia toate panourile, cu DC/AC până la 1,3.',
            'DC/AC = ' + f(a.kwp * 1000, 0) + ' W ÷ ' + f(a.inv.pac, 0) + ' W = ' + f(a.ratio, 2) + '\nstringuri: ' + a.s + ' din maxim ' + a.r.totalStrings),
          card(true, 'Prețul estimativ', lei(x.pretMin) + '–' + lei(x.pretMax) + ' lei', 'Preț pe kWp instalat × puterea sistemului. Fără baterie.',
            f(a.kwp, 2) + ' kWp × ' + f(v.pretMin, 0) + '…' + f(v.pretMax, 0) + ' lei = ' + f(x.pretMin, 0) + '…' + f(x.pretMax, 0) + ' lei', true),
          card('partial', 'Panouri și invertor, din oferte', d.complet && d.totalLei !== null ? bani(d.totalCuTva, 'RON') + ' cu TVA' : 'Incomplet',
            'Cea mai ieftină ofertă publică pentru modelul exact, adusă la preț pe bucată fără TVA' + (v.cursEur > 0 ? ', cu EUR la cursul de ' + f(v.cursEur, 4) + ' lei' : '') + '. Fără structură, montaj și transport.',
            d.linii.map(function (l) {
              return l.nume + ': ' + (l.valoare === null ? 'fără preț' : f(l.cantitate, 0) + ' × ' + bani(l.pret, l.moneda) + ' = ' + bani(l.valoare, l.moneda)) +
                (l.p.oferta ? ' (' + l.p.oferta.furnizor + ')' : '');
            }).join('\n') +
            (d.totalLei !== null ? '\ntotal fără TVA: ' + bani(d.totalLei, 'RON') + (d.totalEur > 0 ? ' (EUR × ' + f(v.cursEur, 4) + ')' : '') + '\n+ TVA ' + f(v.cotaTva, 0) + ' % = ' + bani(d.totalCuTva, 'RON') : ''), true)
        ];
        return {
          head: head, surse: surse, compara: tabelCasa, cards: cards,
          actions: [{
            label: 'Vezi detaliile stringului în Configurație PV',
            run: function () {
              setValues('string', Object.assign({ panou: pan.id, invertor: inv.id, loc: loc.tmin === -25 ? 'munte' : 'campie', tmin: loc.tmin, n: a.n },
                K.panouInputs(pan), K.invertorInputs(inv)));
              go('string', 'Am pus în Configurație PV: ' + panScurt + ', ' + inv.nume + ', ' + a.n + ' panouri pe string.');
            }
          }, {
            label: 'Fă tabloul casei cu acest invertor',
            run: function () { go('tablou'); window.TablouUI.cuPanouri(K.invertorInputs(inv).pac / 1000); }
          }]
        };
      }
    }
  ];

  /* ---------- rezumatul proiectului (pasul 6) ---------- */
  function rezumatHtml() {
    var html = '<div class="rezumat"><h2>Rezumatul proiectului</h2>';
    ['proiect', 'string', 'retea', 'bess', 'materiale'].forEach(function (id) {
      var tab = TAB_BY_ID[id], res;
      try { res = tab.compute(values(tab)); } catch (e) { res = null; }
      html += '<h3>' + tab.nr + '. ' + esc(tab.name) + '</h3>';
      if (!res) { html += '<p class="small">Date incomplete.</p>'; return; }
      var lista = res.cards.filter(function (c) { return !c.sectiune && !c.nota; });
      if (!lista.length) { html += '<p class="small">' + (id === 'bess' ? 'Proiect fără baterie.' : 'Nimic de arătat.') + '</p>'; return; }
      html += '<ul>' + lista.map(function (c) {
        var st = stare(c.ok);
        return '<li>' + esc(c.title) + ': <b>' + esc(c.value) + '</b> — <span class="st ' + st.cls + '">' + st.text + '</span></li>';
      }).join('') + '</ul>';
    });
    html += '<h3>Ce rămâne de verificat în proiectul real</h3><ul>' +
      '<li>Curentul admisibil al cablurilor, după pozare și temperatură.</li>' +
      '<li>Studiul de rețea, puterea reactivă și condițiile din ATR.</li>' +
      '<li>Reglajul și selectivitatea protecțiilor.</li>' +
      '<li>Fișele tehnice ale modelelor exacte de panou, invertor, transformator și baterie.</li>' +
      '<li>Profilul real de producție și de preț, costurile și degradarea bateriei.</li></ul></div>';
    return html;
  }

  /* ---------- grafic PV + ATR ---------- */
  function chartSvg(v, r) {
    var W = 340, H = 170, L = 34, R = 8, T = 10, B = 24;
    var top = Math.max(v.pvMw, v.atrMw, 0.1) * 1.15;
    var x = function (t) { return L + t / C.ZI_ORE * (W - L - R); };
    var y = function (p) { return T + (1 - p / top) * (H - T - B); };
    var pts = [];
    for (var i = 0; i <= 96; i++) {
      var t = C.ZI_ORE * i / 96;
      pts.push(x(t).toFixed(1) + ',' + y(C.pvAt(v.pvMw, t)).toFixed(1));
    }
    var area = x(0) + ',' + y(0) + ' ' + pts.join(' ') + ' ' + x(C.ZI_ORE) + ',' + y(0);
    var yAtr = y(v.atrMw);
    var ticks = '';
    for (var h = 0; h <= 12; h += 3) {
      ticks += '<text x="' + x(h) + '" y="' + (H - 8) + '" font-size="10" text-anchor="' + (h === 0 ? 'start' : h === 12 ? 'end' : 'middle') + '" fill="#5b6478">' + (6 + h) + ':00</text>';
    }
    return '<div class="chart box"><h2>Ziua senină: producție PV față de limita din aviz</h2>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc('Grafic: producția PV pe o zi, vârf ' + f(v.pvMw, 1) + ' MW, limita ATR ' + f(v.atrMw, 2) + ' MW') + '">' +
      '<defs><clipPath id="peste"><rect x="0" y="0" width="' + W + '" height="' + Math.max(0, yAtr) + '"/></clipPath></defs>' +
      '<line x1="' + L + '" y1="' + y(0) + '" x2="' + (W - R) + '" y2="' + y(0) + '" stroke="#c7cedb"/>' +
      '<polygon points="' + area + '" fill="#fde68a" opacity=".8"/>' +
      '<polygon points="' + area + '" fill="#ef4444" clip-path="url(#peste)"/>' +
      '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#d97706" stroke-width="2"/>' +
      '<line x1="' + L + '" y1="' + yAtr + '" x2="' + (W - R) + '" y2="' + yAtr + '" stroke="#0f5e6e" stroke-width="2" stroke-dasharray="6 4"/>' +
      '<text x="' + (L + 2) + '" y="' + (yAtr - 4) + '" font-size="10" fill="#0f5e6e">ATR ' + f(v.atrMw, 2) + ' MW</text>' +
      '<text x="' + (L - 4) + '" y="' + (y(v.pvMw) + 3) + '" font-size="10" text-anchor="end" fill="#5b6478">' + f(v.pvMw, 1) + '</text>' +
      '<text x="' + (L - 4) + '" y="' + (y(0) + 3) + '" font-size="10" text-anchor="end" fill="#5b6478">0</text>' +
      ticks +
      '<text x="' + (W - R) + '" y="' + (H - 1) + '" font-size="9" text-anchor="end" fill="#5b6478">ora</text>' +
      '<text x="' + (L - 4) + '" y="' + (T + 2) + '" font-size="9" text-anchor="end" fill="#5b6478">MW</text>' +
      '</svg>' +
      '<div class="legend"><span><i class="sw" style="background:#fde68a"></i>intră în rețea</span>' +
      '<span><i class="sw" style="background:#ef4444"></i>peste aviz (tăiat): ' + f(r.taiat, 2) + ' MWh</span>' +
      '<span><i class="sw" style="background:#0f5e6e"></i>limita din aviz</span>' +
      '<span>recuperat cu bateria: ' + f(r.vandut, 2) + ' MWh</span></div></div>';
  }

  /* ---------- stare + randare ---------- */
  var state = load();
  var TAB_BY_ID = {};
  TABS.forEach(function (t) { TAB_BY_ID[t.id] = t; });
  // date comune: un câmp cu shared: true se scrie o dată și ajunge în toți pașii
  var SHARED_DEF = {};
  TABS.forEach(function (t) {
    t.fields.forEach(function (fl) { if (fl.shared) SHARED_DEF[fl.id] = fl.def; });
  });

  function defaults(tab) {
    var o = {};
    tab.fields.forEach(function (fl) { if (fl.id && !fl.shared) o[fl.id] = fl.def; });
    return o;
  }
  function load() {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; }
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* fișier local fără storage: ignorăm */ }
  }
  function values(tab) {
    var v = defaults(tab);
    var s = state[tab.id] || {};
    Object.keys(s).forEach(function (k) { if (k in v) v[k] = s[k]; });
    var p = state._p || {};
    Object.keys(SHARED_DEF).forEach(function (k) { v[k] = k in p ? p[k] : SHARED_DEF[k]; });
    return v;
  }
  function parseNum(text) {
    var t = String(text).trim().replace(/\s/g, '').replace('−', '-').replace(',', '.');
    if (t === '' || t === '-' || t === '.') return NaN;
    return Number(t);
  }
  function show(n) { return String(n).replace('.', ','); }

  var erori = {};   // 'tab.camp' sau '_p.camp' → mesaj
  function cheieCamp(tab, fl) { return (fl.shared ? '_p' : tab.id) + '.' + fl.id; }
  function verificaCamp(fl, val) {
    if (val === null && fl.optional) return '';
    if (!isFinite(val)) return 'Scrie un număr.';
    if (fl.min === undefined ? !(val > 0) : val < fl.min) return fl.min === undefined ? 'Trebuie să fie mai mare ca 0.' : 'Minim ' + show(fl.min) + '.';
    if (fl.max !== undefined && val > fl.max) return 'Maxim ' + show(fl.max) + '.';
    if (fl.intreg && val % 1 !== 0) return 'Trebuie să fie număr întreg.';
    return '';
  }

  var tabsEl = document.getElementById('tabs');
  var panelsEl = document.getElementById('panels');

  function buildAll() {
    tabsEl.innerHTML = '';
    panelsEl.innerHTML = '';
    TABS.forEach(function (tab) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.id = 'tab-' + tab.id;
      b.setAttribute('aria-controls', 'panel-' + tab.id);
      if (tab.secundar) { b.className = 'tab-casa'; b.textContent = 'Pentru o casă'; }
      else b.innerHTML = '<span class="nr">' + tab.nr + '</span><span>' + tab.name + '</span>';
      b.addEventListener('click', function () { go(tab.id); });
      tabsEl.appendChild(b);

      var p = document.createElement('section');
      p.className = 'panel';
      p.id = 'panel-' + tab.id;
      p.setAttribute('role', 'tabpanel');
      p.setAttribute('aria-labelledby', 'tab-' + tab.id);
      p.innerHTML = '<p class="intro">' + tab.intro + '</p>' +
        '<div class="cols"><div class="box"><h2>Date</h2><div class="fields"></div></div>' +
        '<div class="out" aria-live="polite"></div></div>';
      panelsEl.appendChild(p);
      buildFields(tab, p.querySelector('.fields'));
      render(tab);
    });
    UNELTE.forEach(buildUnealta);
  }

  /* Pe lângă pași sunt trei unelte cu pagina lor: corectorul de scheme (corector-ui.js), tabloul casei (tablou-ui.js) și bateria simulată (baterie-ui.js). */
  var UNELTE = [
    { id: 'schema', nume: 'Desenează schema', ui: window.CorectorUI },
    { id: 'tablou', nume: 'Fă tabloul casei', ui: window.TablouUI },
    { id: 'baterie', nume: 'Probează bateria', ui: window.BaterieUI }
  ];
  function buildUnealta(u) {
    var p = document.createElement('section');
    p.className = 'panel';
    p.id = 'panel-' + u.id;
    p.setAttribute('aria-label', u.nume);
    panelsEl.appendChild(p);
    u.ui.monteaza(p, toast, schemaParcului);
  }
  function eUnealta(id) { return UNELTE.some(function (u) { return u.id === id; }); }
  function existaPagina(id) { return eUnealta(id) || !!TAB_BY_ID[id]; }

  /** Duce datele din pași în corector, ca schemă gata desenată și verificată. */
  function schemaParcului() {
    var v = values(TAB_BY_ID.retea);
    var r = window.Parc.schema({
      pvMw: v.pvMw, bessMw: v.bessMw, uMt: v.uMt, uJt: v.uJt, kva: v.kva, nTrafo: v.nTrafo, uk: v.uk,
      cablu: { l: v.l, mat: v.material.toLowerCase(), izo: v.izolatie.toLowerCase() }
    });
    if (r.eroare) { toast(r.eroare); return; }
    go('schema');
    window.CorectorUI.deschide(r.schema, r.mesaj + ' „Înapoi” aduce schema ta.');
  }
  /** Ce legătură are bateria din probă cu cea din proiect. */
  function despreBaterie() {
    var v = values(TAB_BY_ID.bess), n = window.Parc.dulapuri(v.bessMw, v.bessMwh);
    if (!n) return '';
    return 'Bateria din proiectul tău, ' + f(v.bessMw, v.bessMw % 1 ? 1 : 0) + ' MW / ' + f(v.bessMwh, 1) + ' MWh, ar avea ' +
      (n === 1 ? 'un singur dulap' : 'cam ' + f(n, 0) + (n % 100 >= 20 || n % 100 === 0 ? ' de dulapuri' : ' dulapuri')) + ' ca acesta. Proba se face la fel, pe fiecare.';
  }

  function buildFields(tab, el) {
    var v = values(tab);
    var folds = {};
    function foldFor(fl) {
      if (!folds[fl.fold]) {
        var d = document.createElement('details');
        d.className = 'fold';
        d.dataset.group = fl.group || '';
        d.open = fl.group ? v[fl.group] === 'altul' : (fl.optional && v[fl.id] != null);
        d.innerHTML = '<summary>' + esc(fl.fold) + '</summary><div class="fields"></div>';
        el.appendChild(d);
        folds[fl.fold] = d.querySelector('.fields');
      }
      return folds[fl.fold];
    }
    tab.fields.forEach(function (fl) {
      if (fl.heading) {
        var h = document.createElement('h3');
        h.className = 'fhead';
        h.textContent = fl.heading;
        el.appendChild(h);
        return;
      }
      var wrap = document.createElement('div');
      wrap.className = 'field' + (fl.wide ? ' wide' : '');
      wrap.dataset.id = fl.id;
      var inputId = tab.id + '-' + fl.id;
      var control;
      if (fl.kind === 'select') {
        control = '<select id="' + inputId + '">' + fl.options.map(function (o) {
          return '<option value="' + o[0] + '"' + (v[fl.id] === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
        }).join('') + '</select>';
      } else {
        control = '<input id="' + inputId + '" type="text" inputmode="decimal" autocomplete="off" value="' + (v[fl.id] == null ? '' : show(v[fl.id])) + '"' +
          (fl.placeholder ? ' placeholder="' + esc(fl.placeholder) + '"' : '') + '>';
      }
      wrap.innerHTML = '<label for="' + inputId + '">' + fl.label + '</label><div class="wrap">' + control +
        (fl.unit ? '<span class="unit">' + fl.unit + '</span>' : '') + '</div>' +
        (fl.kind === 'select' ? '' : '<small class="err" hidden></small>');
      (fl.fold ? foldFor(fl) : el).appendChild(wrap);
      var input = wrap.querySelector('input, select');
      input.addEventListener(fl.kind === 'select' ? 'change' : 'input', function () {
        var val = fl.kind === 'select' ? input.value : parseNum(input.value);
        if (fl.optional && input.value.trim() === '') val = null;   // gol = îl alege aplicația
        if (fl.kind !== 'select') {
          var msg = verificaCamp(fl, val);
          var errEl = wrap.querySelector('.err');
          input.classList.toggle('invalid', !!msg);
          errEl.textContent = msg; errEl.hidden = !msg;
          if (msg) { var fd = wrap.closest('details.fold'); if (fd) fd.open = true; erori[cheieCamp(tab, fl)] = msg; renderAll(); return; }   // valoarea greșită nu se salvează
          delete erori[cheieCamp(tab, fl)];
        }
        if (fl.shared) { state._p = state._p || {}; state._p[fl.id] = val; }
        else { state[tab.id] = state[tab.id] || {}; state[tab.id][fl.id] = val; }
        // ai schimbat de mână o valoare venită din catalog → selectorul trece pe „Altul”
        if (fl.group) {
          state[tab.id][fl.group] = fl.group === 'loc' ? 'manual' : 'altul';
          var sel = document.getElementById(tab.id + '-' + fl.group);
          if (sel) sel.value = state[tab.id][fl.group];
        }
        save();
        if (fl.kind === 'select') {
          var fold = el.querySelector('details.fold[data-group="' + fl.id + '"]');
          if (fold && val === 'altul') fold.open = true;
        }
        if (fl.onSet) {
          var extra = fl.onSet(val, values(tab));
          if (extra) { setValues(tab.id, extra); return; }
        }
        renderAll();
      });
    });
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderAll() { TABS.forEach(render); }
  var deschise = {};   // ce „Vezi calculul” a deschis utilizatorul: rămân deschise la recalculare

  function render(tab) {
    var p = document.getElementById('panel-' + tab.id);
    var v = values(tab);
    // câmpuri care apar doar în anumite cazuri
    tab.fields.forEach(function (fl) {
      if (!fl.id || !fl.showIf) return;
      p.querySelector('.field[data-id="' + fl.id + '"]').hidden = !fl.showIf(v);
    });
    var out = p.querySelector('.out');
    var blocat = tab.fields.some(function (fl) { return fl.id && erori[cheieCamp(tab, fl)]; }) ||
      Object.keys(erori).some(function (k) { return k.indexOf('_p.') === 0; });
    if (blocat) {
      out.innerHTML = '<div class="hero partial"><div class="big">Completează datele</div>' +
        '<p>Un câmp are o valoare care nu poate fi folosită. Corecteaz-o ca să vezi rezultatul.</p></div>';
      return;
    }
    var res;
    try { res = tab.compute(v); } catch (e) {
      out.innerHTML = '<div class="hero bad"><div class="big">Nu pot calcula: ' + esc(e.message) + '</div></div>';
      return;
    }
    var html = (res.head || '') + (res.chart || '') + (res.compara || '');
    function cardHtml(c) {
      if (c.sectiune) return '<h3 class="sect">' + esc(c.sectiune) + '</h3>';
      if (c.nota) return '<p class="small sect">' + esc(c.nota) + '</p>';
      var st = stare(c.ok);
      var cheie = tab.id + '|' + c.title;
      return '<div class="card ' + st.cls + (c.full ? ' full' : '') + '">' +
        '<div class="head"><span class="title">' + esc(c.title) + '</span><span class="value">' + esc(c.value) + '</span></div>' +
        '<p class="why"><span class="mark">' + st.semn + ' ' + st.text + '</span> ' + esc(c.why) + '</p>' +
        '<details class="calc" data-cheie="' + esc(cheie) + '"' + (deschise[cheie] ? ' open' : '') + '>' +
        '<summary>Vezi calculul</summary><div class="formula">' + esc(c.formula) + '</div></details></div>';
    }
    // la vedere: cifrele cheie ale pasului și orice verificare care nu trece; restul, sub „Toate verificările”
    var reale = res.cards.filter(function (c) { return c.title; });
    var esteCheie = function (c) {
      return c.ok === false || (tab.cheie || []).some(function (k) { return c.title.indexOf(k) === 0; });
    };
    var sus = tab.cheie && reale.length > 3 ? reale.filter(esteCheie) : reale;
    var jos = tab.cheie && reale.length > 3 ? res.cards.filter(function (c) { return !c.title || !esteCheie(c); }) : [];
    if (!jos.some(function (c) { return c.title; })) jos = [];
    if (sus.length) html += '<div class="cards">' + sus.map(cardHtml).join('') + '</div>';
    if (jos.length) {
      var nJos = jos.filter(function (c) { return c.title; }).length;
      html += '<details class="more" data-cheie="' + tab.id + '|toate"' + (deschise[tab.id + '|toate'] ? ' open' : '') + '>' +
        '<summary>Toate verificările (încă ' + nJos + ')</summary><div class="cards">' + jos.map(cardHtml).join('') + '</div></details>';
    }
    if (res.surse) html += res.surse;
    if (res.answer) html += '<div class="answer">' + res.answer + '</div>';
    if (res.note) html += '<p class="note">' + esc(res.note) + '</p>';
    if (res.rezumat) html += res.rezumat;
    if (res.actions) html += '<div class="actions">' + res.actions.map(function (a, i) {
      return '<button type="button" class="btn" data-action="' + i + '">' + esc(a.label) + '</button>';
    }).join('') + '</div>';
    out.innerHTML = html;
    out.querySelectorAll('details.calc, details.more').forEach(function (d) {
      d.addEventListener('toggle', function () { deschise[d.dataset.cheie] = d.open; });
    });
    if (res.actions) {
      out.querySelectorAll('[data-action]').forEach(function (b) {
        b.addEventListener('click', function () { res.actions[Number(b.dataset.action)].run(); });
      });
    }
  }

  /** Pune valori în alt pas (folosit de butonul din calculul pentru locuință). */
  function setValues(tabId, obj) {
    var tab = TAB_BY_ID[tabId];
    state[tabId] = Object.assign({}, values(tab), obj);
    save();
    var p = document.getElementById('panel-' + tabId);
    Object.keys(obj).forEach(function (k) {
      var input = p.querySelector('#' + tabId + '-' + k);
      if (!input) return;
      input.value = input.tagName === 'SELECT' ? obj[k] : (obj[k] == null ? '' : show(obj[k]));
      input.classList.remove('invalid');
      var err = input.closest('.field').querySelector('.err');
      if (err) { err.hidden = true; err.textContent = ''; }
      delete erori[tabId + '.' + k];
    });
    renderAll();
  }

  var ultimulPas = 'proiect';
  function go(tabId, message) {
    var calcule = !eUnealta(tabId);
    if (calcule) ultimulPas = tabId;
    TABS.forEach(function (t) {
      var on = t.id === tabId;
      document.getElementById('tab-' + t.id).setAttribute('aria-selected', on ? 'true' : 'false');
      document.getElementById('panel-' + t.id).hidden = !on;
    });
    tabsEl.hidden = !calcule;
    UNELTE.forEach(function (u) { document.getElementById('panel-' + u.id).hidden = u.id !== tabId; });
    document.querySelectorAll('#unelte button').forEach(function (b) {
      if (b.dataset.unealta === (calcule ? 'calcule' : tabId)) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    if (tabId === 'schema') window.CorectorUI.arata();
    if (tabId === 'tablou') window.TablouUI.arata();
    if (tabId === 'baterie') window.BaterieUI.arata(despreBaterie());
    else window.BaterieUI.ascunde();
    window.scrollTo(0, 0);
    if (location.hash !== '#' + tabId) history.replaceState(null, '', '#' + tabId);
    if (message) toast(message);
  }

  var toastTimer;
  function toast(msg) {
    var el = document.querySelector('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 4000);
  }

  document.getElementById('reset').addEventListener('click', function () {
    if (location.hash === '#schema') { window.CorectorUI.exemplu(); return; }   // aici „exemplul” e schema cu greșeli
    if (location.hash === '#tablou') { window.TablouUI.exemplu(); return; }
    if (location.hash === '#baterie') { window.BaterieUI.deLaCapat(); window.BaterieUI.arata(despreBaterie()); return; }
    state = {};
    erori = {};
    save();
    var current = (location.hash || '#proiect').slice(1);
    buildAll();
    go(existaPagina(current) ? current : 'proiect', 'Am pus la loc exemplul.');
  });

  document.getElementById('unelte').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) go(b.dataset.unealta === 'calcule' ? ultimulPas : b.dataset.unealta);
  });

  buildAll();
  var start = (location.hash || '').slice(1);
  go(existaPagina(start) ? start : 'proiect');
})();

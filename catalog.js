/*
 * catalog.js — panouri și invertoare cu datele din fișa tehnică a producătorului.
 * Fiecare cifră e copiată din tabelul fișei indicate în `sursa` (citită pe 2026-12-15).
 * Nu sunt valori „tipice”: un model fără fișă oficială citită nu intră aici.
 * Merge și în browser (window.Catalog), și în Node (module.exports).
 */
(function (root) {
  'use strict';

  var CITIT = 'citită pe 15.12.2026';

  /*
   * Panou: pmax W · voc V · vmp V · isc A · imp A (toate la STC)
   * betaVoc %/°C · betaVmp %/°C (dacă fișa nu-l dă, punem coeficientul Pmax și scriem asta)
   */
  var PANOURI = [
    {
      id: 'cs-cs61-54td-460', tip: 'rezidential',
      nume: 'Canadian Solar TOPHiKu6 CS6.1-54TD-460 (460 W)',
      pmax: 460, voc: 39.3, vmp: 33.4, isc: 14.69, imp: 13.78,
      betaVoc: -0.25, betaVmp: -0.29, betaVmpDinPmax: true,
      sursa: 'Fișa Canadian Solar CS6.1-54TD-460|465|470, ©CSJ JUL.2024_V1.5 — https://csisolar.co.jp/wp-content/themes/canadian_solar/pdf/CS6.1-54TD-460-470.pdf (' + CITIT + ')'
    },
    {
      id: 'trina-450neg9r28', tip: 'rezidential',
      nume: 'Trina Vertex S+ TSM-450NEG9R.28 (450 W)',
      pmax: 450, voc: 52.9, vmp: 44.6, isc: 10.74, imp: 10.09,
      betaVoc: -0.24, betaVmp: -0.29, betaVmpDinPmax: true,
      sursa: 'Fișa Trina TSM-NEG9R.28 440-470W, Version TSM_APAC_EN_2025_D — https://www-cdn.trinasolar.com/wwwstorage/sites/6/DT-M-0043-APAC-EN-Datasheet_210R_NEG9R.28_440-470-EN_2025_D_web.pdf (' + CITIT + ')'
    },
    {
      id: 'jinko-610n-78hl4-bdv', tip: 'parc',
      nume: 'Jinko Tiger Neo JKM610N-78HL4-BDV (610 W)',
      pmax: 610, voc: 55.31, vmp: 45.6, isc: 14.03, imp: 13.38,
      betaVoc: -0.25, betaVmp: -0.30, betaVmpDinPmax: true,
      sursa: 'Fișa Jinko JKM590-610N-78HL4-BDV-F1-EN (IEC 2016), ©2021 — https://www.jinkosolar.com/uploads/61a0507f/JKM590-610N-78HL4-BDV-F1-EN.pdf (' + CITIT + ')'
    },
    {
      id: 'trina-640neg19rc20', tip: 'parc',
      nume: 'Trina Vertex N TSM-NEG19RC.20 (640 W)',
      pmax: 640, voc: 49.3, vmp: 41.06, isc: 16.51, imp: 15.6,
      betaVoc: -0.24, betaVmp: -0.29, betaVmpDinPmax: true,
      sursa: 'Fișa Trina Vertex N NEG19RC.20 625-650W, Version TSM_EN_2025_D — https://www-cdn.trinasolar.com/wwwstorage/sites/3/DT-M-0045-G-EN-K-Datasheet_Vertex_NEG19RC.20_2025_D.pdf (' + CITIT + ')'
    },
    {
      id: 'longi-lr5-54hth-435m', tip: 'rezidential',
      nume: 'LONGi Hi-MO 6 Explorer LR5-54HTH-435M (435 W)',
      pmax: 435, voc: 39.33, vmp: 33.04, isc: 14.22, imp: 13.17,
      betaVoc: -0.23, betaVmp: -0.29, betaVmpDinPmax: true,
      sursa: 'Pagina oficială LONGi Hi-MO 6 Explorer, tab „Detail Parameters” → LR5-54HTH (tabel STC + coeficienți) — https://www.longi.com/en/products/modules/hi-mo-6-explorer/ (' + CITIT + ')'
    },
    {
      id: 'longi-lr5-72hth-580m', tip: 'parc',
      nume: 'LONGi Hi-MO 6 Explorer LR5-72HTH-580M (580 W)',
      pmax: 580, voc: 52.21, vmp: 44.06, isc: 14.2, imp: 13.17,
      betaVoc: -0.23, betaVmp: -0.29, betaVmpDinPmax: true,
      sursa: 'Pagina oficială LONGi Hi-MO 6 Explorer, tab „Detail Parameters” → LR5-72HTH (tabel STC + coeficienți) — https://www.longi.com/en/products/modules/hi-mo-6-explorer/ (' + CITIT + ')'
    },
    {
      id: 'ja-jam54d40-460lb', tip: 'rezidential',
      nume: 'JA Solar DeepBlue 4.0 Pro JAM54D40-460/LB (460 W)',
      pmax: 460, voc: 39.7, vmp: 33.17, isc: 14.64, imp: 13.87,
      betaVoc: -0.25, betaVmp: -0.29, betaVmpDinPmax: true,
      sursa: 'Fișa JA Solar JAM54D40 LB 435-460W, 版本号 中文-CN-20241105A (centrul de descărcare jasolar.com) — https://www.jasolar.com/uploadfile/fujian/2024/1120/66c564aad0b27d6.pdf (' + CITIT + ')'
    },
    {
      id: 'ja-jam72d40-605mb', tip: 'parc',
      nume: 'JA Solar DeepBlue 4.0 Pro JAM72D40-605/MB (605 W)',
      pmax: 605, voc: 53.0, vmp: 45.05, isc: 14.09, imp: 13.43,
      betaVoc: -0.25, betaVmp: -0.29, betaVmpDinPmax: true,
      sursa: 'Fișa JA Solar JAM72D40 MB 580-605W, 版本号 中文-CN-20241105A (centrul de descărcare jasolar.com) — https://www.jasolar.com/uploadfile/fujian/2024/1120/3d376c85ee34ff0.pdf (' + CITIT + ')'
    }
  ];

  /*
   * Invertor: umax V (tensiune DC maximă) · mpptMin/mpptMax V · nMppt
   * imaxMppt A (curent maxim de lucru pe MPPT) · iscMaxMppt A (curent de scurtcircuit maxim pe MPPT)
   * intrariMppt (câte stringuri intră direct într-un MPPT; 0 = prin cutii de joncțiune, fără limită în invertor)
   * pac W (puterea AC nominală)
   */
  var INVERTOARE = [
    {
      id: 'huawei-5ktl-m1', tip: 'rezidential',
      nume: 'Huawei SUN2000-5KTL-M1 (5 kW)',
      umax: 1100, mpptMin: 140, mpptMax: 980, nMppt: 2, imaxMppt: 11, iscMaxMppt: 15, intrariMppt: 1, pac: 5000,
      sursa: 'Fișa Huawei SUN2000-5/8/10KTL-M1, Version No.:01-(20190716) — https://solar.huawei.com/-/media/Solar/attachment/pdf/apac/datasheet/SUN2000-5-10KTL-M1.pdf (' + CITIT + ')'
    },
    {
      id: 'huawei-10ktl-m1', tip: 'rezidential',
      nume: 'Huawei SUN2000-10KTL-M1 (10 kW)',
      umax: 1100, mpptMin: 140, mpptMax: 980, nMppt: 2, imaxMppt: 11, iscMaxMppt: 15, intrariMppt: 1, pac: 10000,
      sursa: 'Fișa Huawei SUN2000-5/8/10KTL-M1, Version No.:01-(20190716) — https://solar.huawei.com/-/media/Solar/attachment/pdf/apac/datasheet/SUN2000-5-10KTL-M1.pdf (' + CITIT + ')'
    },
    {
      id: 'growatt-mod10ktl3-x', tip: 'rezidential',
      nume: 'Growatt MOD 10KTL3-X (10 kW)',
      umax: 1100, mpptMin: 140, mpptMax: 1000, nMppt: 2, imaxMppt: 13, iscMaxMppt: 16, intrariMppt: 1, pac: 10000,
      sursa: 'Fișa Growatt MOD10~15KTL3-X(AU), coloana MOD 10KTL3-X-AU (încărcată 15.11.2022) — https://au.growatt.com/upload/file/20221115/007b7fe49d86c80457d680eed6bac11a.pdf (' + CITIT + ')'
    },
    {
      id: 'huawei-330ktl-h1', tip: 'parc',
      nume: 'Huawei SUN2000-330KTL-H1 (300 kW)',
      umax: 1500, mpptMin: 500, mpptMax: 1500, nMppt: 6, imaxMppt: 65, iscMaxMppt: 115, intrariMppt: 4, pac: 300000,
      nota: 'Fișa dă 4/5/5/4/5/5 intrări pe MPPT (28 în total); calculăm cu 4 pe fiecare MPPT, ca să fim acoperitori.',
      sursa: 'Broșura Huawei SUN2000-330KTL-H1-Brochure-EN-V202502 — https://solar.huawei.com/dam/asset/view/e8eb12ab0f6b436e81df5627041ef206.pdf (' + CITIT + ')'
    },
    {
      id: 'sungrow-sg350hx', tip: 'parc',
      nume: 'Sungrow SG350HX (320 kVA la 40 °C)',
      umax: 1500, mpptMin: 500, mpptMax: 1500, nMppt: 12, imaxMppt: 40, iscMaxMppt: 60, intrariMppt: 2, pac: 320000,
      nota: 'Fișa dă 352 kVA la 30 °C, 320 kVA la 40 °C, 295 kVA la 50 °C; calculăm cu 320 kVA. Varianta standard are 12 MPPT (opțional 14 sau 16).',
      sursa: 'Fișa Sungrow SG350HX, ©2023, Version 20 — https://info-support.sungrowpower.com/application/pdf/2023/12/29/DS_20231208_SG350HX_Datasheet_V20_EN.pdf (' + CITIT + ')'
    },
    {
      id: 'sma-shp150-20', tip: 'parc',
      nume: 'SMA Sunny Highpower PEAK3 SHP 150-20 (150 kW)',
      umax: 1500, mpptMin: 880, mpptMax: 1450, nMppt: 1, imaxMppt: 180, iscMaxMppt: 325, intrariMppt: 0, pac: 150000,
      nota: 'Are un singur MPPT; stringurile se adună în cutii de joncțiune (DC combiner) în teren, nu direct în invertor.',
      sursa: 'Fișa SMA SHP-20-DS-en-22 — https://files.sma.de/downloads/SHP-20-DS-en-22.pdf (' + CITIT + ')'
    }
  ];

  var CAMPURI_PANOU = ['pmax', 'voc', 'vmp', 'isc', 'imp', 'betaVoc', 'betaVmp'];
  var CAMPURI_INVERTOR = ['umax', 'mpptMin', 'mpptMax', 'nMppt', 'imaxMppt', 'iscMaxMppt', 'intrariMppt', 'pac'];

  function find(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /*
   * Cât produce pe an 1 kWp, pe oraș. PVGIS 5.3 (Comisia Europeană, JRC), baza SARAH3,
   * sistem fix cu înclinare și orientare optime, pierderi 14 %. Interogat pe 15.12.2026:
   * https://re.jrc.ec.europa.eu/api/v5_3/PVcalc?lat=…&lon=…&peakpower=1&loss=14&optimalangles=1
   */
  var PVGIS = 'PVGIS 5.3 (Comisia Europeană, JRC), SARAH3, înclinare optimă spre sud, pierderi 14 % — https://re.jrc.ec.europa.eu/pvg_tools/en/ (' + CITIT.replace('citită', 'interogat') + ')';
  var LOCURI = [
    { id: 'bucuresti', nume: 'București', kwhKwp: 1298, tmin: -20 },
    { id: 'cluj', nume: 'Cluj-Napoca', kwhKwp: 1217, tmin: -20 },
    { id: 'iasi', nume: 'Iași', kwhKwp: 1217, tmin: -20 },
    { id: 'timisoara', nume: 'Timișoara', kwhKwp: 1260, tmin: -20 },
    { id: 'constanta', nume: 'Constanța', kwhKwp: 1318, tmin: -20 },
    { id: 'craiova', nume: 'Craiova', kwhKwp: 1318, tmin: -20 },
    { id: 'brasov', nume: 'Brașov', kwhKwp: 1183, tmin: -25 },
    { id: 'suceava', nume: 'Suceava', kwhKwp: 1165, tmin: -25 }
  ];
  /* Cât pierzi după cum stă acoperișul, față de optim (PVGIS 5.3, București: optim 1298 kWh/kWp). */
  var ORIENTARI = [
    { id: 'sud', nume: 'Spre sud, înclinat ~30°', factor: 1.0, pvgis: 1292 },
    { id: 'sudest', nume: 'Spre sud-est sau sud-vest', factor: 0.94, pvgis: 1215 },
    { id: 'est', nume: 'Spre est sau vest', factor: 0.8, pvgis: 1038 },
    { id: 'plat', nume: 'Acoperiș plat (panouri la ~10°)', factor: 0.92, pvgis: 1196 }
  ];
  /* Preț orientativ pe kWp instalat (panouri + invertor + structură + manoperă, fără baterie). */
  var PRET = {
    min: 3500, max: 5000,
    sursa: 'Playtech, „Cât costă montarea de panouri solare în 2026”, 12.03.2026: „între 3.500 și 5.000 lei” pe kW instalat — https://playtech.ro/2026/cat-costa-montarea-de-panouri-solare-in-2026-ce-ajutor-mai-primesti-de-la-stat/ (' + CITIT + ')'
  };

  /*
   * OFERTE — prețuri publice, separate de datele tehnice. Un echipament poate avea mai multe.
   * Fiecare ofertă a fost citită pe pagina produsului (nu în rezultatul căutării), pentru modelul exact.
   * echipament = id-ul din PANOURI / INVERTOARE · pret = cum scrie pe pagină, pentru o `unitate`
   * bucPeUnitate = câte bucăți are unitatea (palet de 36 → 36) · tva: 'exclus' | 'inclus' | 'neprecizat'
   * cotaTva = cota scrisă pe pagină (doar la 'inclus') · minBuc = comanda minimă · verificat = AAAA-LL-ZZ
   * Fără ofertă publică pentru modelul exact = fără rând aici: aplicația arată „Necesită ofertă”.
   */
  var VERIFICAT = '2026-12-15';
  var OFERTE = [
    {
      echipament: 'huawei-330ktl-h1', furnizor: 'ElectricUP',
      url: 'https://electricup.ro/invertor-on-grid-trifazat-huawei-sun2000-330ktl-h1-wlan-330-kw/',
      pret: 37100, moneda: 'RON', unitate: 'buc', bucPeUnitate: 1, tva: 'exclus', minBuc: 1,
      stoc: 'în stoc', verificat: VERIFICAT, nota: 'Pe pagină: 44.891,00 lei cu TVA 21 %. Timbrul verde e inclus. Transport gratuit peste 15.000 lei.'
    },
    {
      echipament: 'huawei-330ktl-h1', furnizor: 'InstallHouse',
      url: 'https://www.installhouse.ro/invertor-on-grid-trifazat-huawei-sun2000-330ktl-h1-330-kw-pentru-sisteme-fotovoltaice-comerciale-p259/',
      pret: 47270.34, moneda: 'RON', unitate: 'buc', bucPeUnitate: 1, tva: 'inclus', cotaTva: 21, minBuc: 1,
      stoc: 'disponibil la furnizor', verificat: VERIFICAT, nota: 'Prețul include timbru verde 92 lei/buc.'
    },
    {
      echipament: 'huawei-330ktl-h1', furnizor: 'LowCostSolar',
      url: 'https://lowcostsolar.ro/produse/inv-hua-330ktl-h1',
      pret: 53746.52, moneda: 'RON', unitate: 'buc', bucPeUnitate: 1, tva: 'inclus', minBuc: 1,
      stoc: 'la comandă', verificat: VERIFICAT, nota: 'Pagina scrie „TVA inclus”, fără cotă: scoatem cota din deviz. Transport 300 lei prima bucată, 50 lei fiecare bucată în plus.'
    },
    {
      echipament: 'huawei-10ktl-m1', furnizor: 'Electricom',
      url: 'https://shop.electricom.ro/products/huawei-sun2000-10ktl-m1',
      pret: 5350, moneda: 'RON', unitate: 'buc', bucPeUnitate: 1, tva: 'exclus', minBuc: 1,
      stoc: 'în stoc', verificat: VERIFICAT, nota: 'Pe pagină: 6.473,50 lei cu TVA 21 %. Ridicare din depozit; taxă de procesare 30 lei + TVA pe comandă.'
    },
    {
      echipament: 'huawei-10ktl-m1', furnizor: 'Sud Solar',
      url: 'https://sudsolar.ro/produs/invertor-on-grid-trifazat-huawei-sun2000-10ktl-m1-wlan-4g-10-kw-battery-ready-smart-dongle-wi-fi-integrat/',
      pret: 4450, moneda: 'RON', unitate: 'buc', bucPeUnitate: 1, tva: 'exclus', minBuc: 1,
      stoc: 'stoc limitat', verificat: VERIFICAT, nota: 'Pe pagină: 5.384,50 lei cu TVA 21 %.'
    },
    {
      echipament: 'trina-450neg9r28', furnizor: 'SolarGear (Litio Store)',
      url: 'https://www.solargear.eu/ro/produs/trina-tsm-450neg9r-28-450wp-palet-36-buc-16-2kwp/',
      pret: 3117.65, moneda: 'EUR', unitate: 'palet', bucPeUnitate: 36, tva: 'exclus', minBuc: 36,
      stoc: 'în stoc', verificat: VERIFICAT, nota: 'Preț orientativ pe pagină. Transport 400 EUR în UE, fără TVA.'
    },
    {
      echipament: 'ja-jam72d40-605mb', furnizor: 'ANFI-Power',
      url: 'https://anfi-power.ro/produs/panou-fotovoltaic-ja-solar-605w-n-type-bifacial-jam72d40-605-mb/',
      pret: 504.9, moneda: 'RON', unitate: 'buc', bucPeUnitate: 1, tva: 'exclus', minBuc: 36,
      stoc: 'în stoc', verificat: VERIFICAT, nota: 'Prețul e fără TVA și fără timbru verde; pe pagină, 643,60 lei cu TVA și toate taxele. Se livrează doar la palet de 36 buc.; transportul se calculează la comandă.'
    },
    {
      echipament: 'ja-jam72d40-605mb', furnizor: 'SolarGear (Litio Store)',
      url: 'https://www.solargear.eu/ro/produs/ja-solar-jam72d40-605-mb-605wp-palet-36-buc-21-78kwp/',
      pret: 3840.62, moneda: 'EUR', unitate: 'palet', bucPeUnitate: 36, tva: 'exclus', minBuc: 36,
      stoc: 'în stoc', verificat: VERIFICAT, nota: 'Preț orientativ pe pagină. Transport 400 EUR în UE, fără TVA.'
    },
    {
      echipament: 'ja-jam72d40-605mb', furnizor: 'PVhurt',
      url: 'https://pvhurt.ro/product/305766660876/',
      pret: 79.98, moneda: 'EUR', unitate: 'buc', bucPeUnitate: 1, tva: 'exclus', minBuc: 5,
      stoc: 'în stoc', verificat: VERIFICAT, nota: 'Pagina scrie și „minim 1 buc.”, și „comanda minimă: 5 buc.”: am pus 5. Transportul se calculează individual.'
    },
    {
      echipament: 'huawei-330ktl-h1', furnizor: 'Panpower (depozit în Polonia)',
      url: 'https://panpower.eu/ro/produs/huawei-sun2000-330ktl-h1-111298-ro',
      pret: 7335.95, moneda: 'EUR', unitate: 'buc', bucPeUnitate: 1, tva: 'exclus', minBuc: 1,
      stoc: 'în stoc (76 buc., depozit Radzymin)', verificat: VERIFICAT, nota: 'Pe pagină: 8.876,50 EUR cu TVA 21 %; alt depozit (Katowice) 7.650,59 EUR. Livrare în România, colet 18,64–39,94 EUR, pe factura proformă.'
    },
    {
      echipament: 'huawei-5ktl-m1', furnizor: 'Panpower (depozit în Polonia)',
      url: 'https://panpower.eu/ro/produs/huawei-sun-2000-5ktl-m1-5-kw-105584-ro',
      pret: 709.73, moneda: 'EUR', unitate: 'buc', bucPeUnitate: 1, tva: 'exclus', minBuc: 1,
      stoc: 'în stoc (17 buc., depozit Radzymin)', verificat: VERIFICAT, nota: 'Pe pagină: 858,77 EUR cu TVA 21 %; alt depozit (Wałbrzych) 885,97 EUR. Livrare în România, colet 18,64–39,94 EUR. Pagina scrie 12,5 A pe MPPT; fișa Huawei din catalog: 11 A.'
    },
    {
      echipament: 'ja-jam54d40-460lb', furnizor: 'Panpower (depozit în Polonia)',
      url: 'https://panpower.eu/ro/produs/ja-solar-deepblue-4-0-pro-jam54d40-460-lb-460w-rama-neagra-111389-ro',
      pret: 68.51, moneda: 'EUR', unitate: 'buc', bucPeUnitate: 1, tva: 'exclus', minBuc: 5,
      stoc: 'în stoc (5309 buc.)', verificat: VERIFICAT, nota: 'Pe pagină: 82,90 EUR cu TVA 21 %; palet de 36 buc. Livrare în România, palet 158–338,63 EUR, pe factura proformă.'
    },
    {
      echipament: 'growatt-mod10ktl3-x', furnizor: 'eMAG (vândut de Canton Distribution)',
      url: 'https://www.emag.ro/invertor-10kw-on-grid-trifazat-growatt-mod-10ktl3-x-wifi-integrat-mod10ktl3-x/pd/DWV308MBM/',
      pret: 4356, moneda: 'RON', unitate: 'buc', bucPeUnitate: 1, tva: 'neprecizat', minBuc: 1,
      stoc: 'în stoc', verificat: VERIFICAT, nota: 'Pagina nu scrie dacă prețul include TVA, deci nu îl folosim în deviz. Livrare gratuită.'
    }
  ];
  /** Cursul EUR folosit implicit în calculul pentru locuință (îl poți schimba). */
  var CURS_EUR = {
    valoare: 5.3452, data: '2026-12-15',
    sursa: { text: 'Banca Națională a României, cursul de referință din 15.12.2026', url: 'https://www.bnr.ro/' }
  };
  /** Ofertele unui echipament din catalog (listă goală dacă nu are). */
  function oferte(id) {
    return OFERTE.filter(function (o) { return o.echipament === id; });
  }

  /** Valorile pe care le pune în formular un panou din catalog (numele câmpurilor din tab-ul String PV). */
  function panouInputs(p) {
    return { pmod: p.pmax, voc: p.voc, vmp: p.vmp, isc: p.isc, imp: p.imp, betaVoc: p.betaVoc, betaVmp: p.betaVmp };
  }
  /** Valorile pe care le pune în formular un invertor din catalog. */
  function invertorInputs(inv) {
    return {
      umax: inv.umax, mpptMin: inv.mpptMin, mpptMax: inv.mpptMax, nMppt: inv.nMppt,
      imaxMppt: inv.imaxMppt, iscMaxMppt: inv.iscMaxMppt, intrariMppt: inv.intrariMppt, pac: inv.pac
    };
  }

  var Catalog = {
    PANOURI: PANOURI, INVERTOARE: INVERTOARE, OFERTE: OFERTE, oferte: oferte, CURS_EUR: CURS_EUR,
    LOCURI: LOCURI, ORIENTARI: ORIENTARI, PRET: PRET, PVGIS: PVGIS,
    loc: function (id) { return find(LOCURI, id); },
    orientare: function (id) { return find(ORIENTARI, id); },
    CAMPURI_PANOU: CAMPURI_PANOU, CAMPURI_INVERTOR: CAMPURI_INVERTOR,
    panou: function (id) { return find(PANOURI, id); },
    invertor: function (id) { return find(INVERTOARE, id); },
    panouInputs: panouInputs, invertorInputs: invertorInputs
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Catalog;
  else root.Catalog = Catalog;
})(this);

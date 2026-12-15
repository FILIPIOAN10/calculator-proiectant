# ⚡ Calculator proiectant electric

O aplicație mică, într-o singură pagină, care adună calculele de bază pentru **panouri pe o casă** (câte, cum le legi, cât costă) și dintr-un proiect de **parc fotovoltaic cu baterii (PV + BESS)** și de **instalații JT/MT**: stringuri PV, cabluri, post de transformare, baterie și câștigul unei baterii pusă lângă un parc limitat de aviz.

Fiecare rezultat arată:

- **✔ sau ✘** — trece sau nu trece verificarea;
- **o propoziție scurtă care spune de ce**;
- **formula cu cifrele puse**, ca să poți reface calculul pe hârtie.

Pornește cu valori de exemplu, deci vezi rezultate din prima secundă.

## Cum o deschizi

- Dublu-click pe `index.html`. Atât. Nu are nevoie de internet, de instalare sau de server.
- Pe telefon: copiezi folderul pe telefon și deschizi `index.html` în browser (sau o pui pe GitHub Pages).
- Valorile scrise de tine rămân salvate în browser; linkul „Pune la loc valorile din exemplu” le resetează.

## Testele

Formulele sunt în `calc.js` (funcții pure). Testele verifică valorile de referință de mai jos:

```
node --test
```

(Node 18 sau mai nou, fără nimic de instalat.)

## Cele 6 tab-uri

### 🏠 Casa mea — „vreau panouri pe casă: câte, cum le leg, cât costă?”
Pentru cine nu știe datele tehnice. Scrii doar:
- cât consumi pe lună (kWh, de pe factură);
- orașul cel mai apropiat și încotro stă acoperișul;
- panoul (din catalog).

Primești: câte panouri îți trebuie, la ce invertor, **câte panouri pui pe un string**, cât produc pe an și un **preț estimativ**.

Cum calculează:
1. consum pe an = consum pe lună × 12
2. cât produce 1 kWp la tine = valoarea PVGIS a orașului × factorul acoperișului
3. kWp necesar = consum pe an ÷ producția unui kWp → panouri = ⌈kWp × 1000 ÷ Pmax⌉
4. invertorul = cel mai mic invertor de casă din catalog care ia toate panourile, cu DC/AC ≤ 1,3 (întâi cele la care curentul panoului încape pe MPPT)
5. stringurile = cele mai puține stringuri cu care fiecare string stă între minimul și maximul calculat ca la String PV (iarna −20 °C, la Brașov și Suceava −25 °C; vara 70 °C)
6. preț = kWp × preț pe kWp (3.500–5.000 lei, se poate schimba)

Surse:
- **Producția** pe oraș: [PVGIS 5.3](https://re.jrc.ec.europa.eu/pvg_tools/en/) (Comisia Europeană, JRC), baza SARAH3, înclinare optimă spre sud, pierderi 14 %, interogat pe 15.12.2026: București 1298, Cluj 1217, Iași 1217, Timișoara 1260, Constanța 1318, Craiova 1318, Brașov 1183, Suceava 1165 kWh/kWp pe an.
- **Acoperișul** (PVGIS, București, față de 1298): sud 30° 1292 (×1,00), sud-est/sud-vest 30° 1215 (×0,94), est/vest 30° 1038–1046 (×0,80), plat 10° 1196 (×0,92).
- **Prețul**: [Playtech, 12.03.2026](https://playtech.ro/2026/cat-costa-montarea-de-panouri-solare-in-2026-ce-ajutor-mai-primesti-de-la-stat/), „între 3.500 și 5.000 lei” pe kW instalat (panouri, invertor, structură, manoperă; fără baterie). E o medie de presă, nu o ofertă: pune prețul din ofertele tale.

Exemplu: 300 kWh/lună, București, sud, Trina 450 W → 7 panouri (3,15 kWp), 1 string × 7, invertor Huawei 5 kW, ≈ 4089 kWh/an, 11.000–15.800 lei.

Limite: nu știe suprafața acoperișului, umbrele sau puterea aprobată la racordare; catalogul n-are încă invertoare sub 5 kW.

### ☀️ String PV
Alegi **panoul** și **invertorul** din liste (sau „Altul”, ca să scrii tu datele) și **locul** (câmpie −20 °C, munte −25 °C sau temperatura ta). Aplicația spune direct, sus și cu litere mari:

> **Poți pune între Nmin și Nmax panouri pe un string**, câte stringuri pe fiecare MPPT și câte panouri ia invertorul în total.

Formulele:

- Voc,max = Voc · (1 + |β| · (25 − Tmin)) → Nmax = ⌊Umax invertor ÷ Voc,max⌋ (și ⌊MPPT max ÷ Vmp iarna⌋, dacă e mai mic)
- Vmp vara = Vmp · (1 − |βVmp| · (Tcelulă − 25)) → Nmin = ⌈MPPT min ÷ Vmp vara⌉
- stringuri pe MPPT = cel mai mic dintre:
  - ⌊Isc max pe MPPT ÷ Isc panou⌋ (dacă nu știi Isc max al invertorului: ⌊I max ÷ (1,25 · Isc)⌋),
  - ⌊I max pe MPPT ÷ Imp⌋ (minim 1),
  - numărul de intrări pe MPPT.
- curentul de lucru: stringuri · Imp ≤ I max pe MPPT; peste, invertorul taie din curent (✘ cu procentul pierdut).
- câte panouri ia invertorul: caută stringuri × panouri (între Nmin și Nmax, cel mult câte stringuri încap), cu raportul **DC/AC = putere panouri ÷ putere AC** cât mai mare, dar ≤ 1,3; ✔ dacă iese între 1,1 și 1,3.

Exemplu (date introduse de mână): Voc 51,0 V, −0,25 %/°C, −20 °C, invertor 1500 V → Voc,max = 56,7 V → **26 panouri** (26 × 56,7 = 1475 V < 1500 V); curent de calcul 1,25 × 14,2 = 17,75 A.

Exemple din catalog:

| Panou + invertor | Panouri pe string | Stringuri | Total |
| --- | --- | --- | --- |
| Trina 450 W + Huawei SUN2000-10KTL-M1 | 4…18 | 1 pe MPPT × 2 | 2 × 14 = 28 panouri, 12,6 kWp (DC/AC 1,26) |
| Jinko 610 W + Sungrow SG350HX | 13…24 | 2 pe MPPT × 12 | 24 × 24 = 576 panouri, 351 kWp (DC/AC 1,10) |
| Jinko 610 W + Huawei SUN2000-330KTL-H1 | 13…24 | 4 pe MPPT × 6 | 24 × 24 = 576 panouri (DC/AC 1,17) |

Butonul **„Folosește în tab-ul Cablu (DC)”** trimite Imp și tensiunea stringului în tab-ul Cablu.

#### Catalogul (`catalog.js`)

O pagină statică nu poate citi singură fișele de pe site-urile producătorilor, așa că datele stau în aplicație. **Fiecare cifră e copiată din tabelul fișei tehnice oficiale** (citite pe 15.12.2026), iar fiecare model are câmpul `sursa` cu fișa și linkul. Unde fișa nu dă coeficientul Vmp, se folosește coeficientul Pmax și aplicația spune asta. Înainte de un proiect real, verifică pe fișa modelului exact (variante, versiuni).

Panouri:

| Model | Pmax | Voc | Vmp | Isc | Imp | β Voc | β Pmax | Fișa |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Canadian Solar TOPHiKu6 CS6.1-54TD-460 | 460 W | 39,3 V | 33,4 V | 14,69 A | 13,78 A | −0,25 | −0,29 | [CS6.1-54TD-460\|465\|470, JUL.2024_V1.5](https://csisolar.co.jp/wp-content/themes/canadian_solar/pdf/CS6.1-54TD-460-470.pdf) |
| Trina Vertex S+ TSM-450NEG9R.28 | 450 W | 52,9 V | 44,6 V | 10,74 A | 10,09 A | −0,24 | −0,29 | [TSM_APAC_EN_2025_D](https://www-cdn.trinasolar.com/wwwstorage/sites/6/DT-M-0043-APAC-EN-Datasheet_210R_NEG9R.28_440-470-EN_2025_D_web.pdf) |
| Jinko Tiger Neo JKM610N-78HL4-BDV | 610 W | 55,31 V | 45,6 V | 14,03 A | 13,38 A | −0,25 | −0,30 | [JKM590-610N-78HL4-BDV-F1-EN](https://www.jinkosolar.com/uploads/61a0507f/JKM590-610N-78HL4-BDV-F1-EN.pdf) |
| Trina Vertex N TSM-NEG19RC.20 640 W | 640 W | 49,3 V | 41,06 V | 16,51 A | 15,6 A | −0,24 | −0,29 | [TSM_EN_2025_D](https://www-cdn.trinasolar.com/wwwstorage/sites/3/DT-M-0045-G-EN-K-Datasheet_Vertex_NEG19RC.20_2025_D.pdf) |
| LONGi Hi-MO 6 Explorer LR5-54HTH-435M | 435 W | 39,33 V | 33,04 V | 14,22 A | 13,17 A | −0,23 | −0,29 | [pagina oficială, tab Detail Parameters](https://www.longi.com/en/products/modules/hi-mo-6-explorer/) |
| LONGi Hi-MO 6 Explorer LR5-72HTH-580M | 580 W | 52,21 V | 44,06 V | 14,20 A | 13,17 A | −0,23 | −0,29 | [pagina oficială, tab Detail Parameters](https://www.longi.com/en/products/modules/hi-mo-6-explorer/) |
| JA Solar JAM54D40-460/LB | 460 W | 39,70 V | 33,17 V | 14,64 A | 13,87 A | −0,25 | −0,29 | [CN-20241105A](https://www.jasolar.com/uploadfile/fujian/2024/1120/66c564aad0b27d6.pdf) |
| JA Solar JAM72D40-605/MB | 605 W | 53,00 V | 45,05 V | 14,09 A | 13,43 A | −0,25 | −0,29 | [CN-20241105A](https://www.jasolar.com/uploadfile/fujian/2024/1120/3d376c85ee34ff0.pdf) |

Invertoare:

| Model | U DC max | MPPT | Nr. MPPT | I max / Isc max pe MPPT | Intrări pe MPPT | Putere AC | Fișa |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Huawei SUN2000-5KTL-M1 | 1100 V | 140–980 V | 2 | 11 A / 15 A | 1 | 5 kW | [Version 01 (20190716)](https://solar.huawei.com/-/media/Solar/attachment/pdf/apac/datasheet/SUN2000-5-10KTL-M1.pdf) |
| Huawei SUN2000-10KTL-M1 | 1100 V | 140–980 V | 2 | 11 A / 15 A | 1 | 10 kW | [Version 01 (20190716)](https://solar.huawei.com/-/media/Solar/attachment/pdf/apac/datasheet/SUN2000-5-10KTL-M1.pdf) |
| Growatt MOD 10KTL3-X | 1100 V | 140–1000 V | 2 | 13 A / 16 A | 1 | 10 kW | [MOD10~15KTL3-X(AU)](https://au.growatt.com/upload/file/20221115/007b7fe49d86c80457d680eed6bac11a.pdf) |
| Huawei SUN2000-330KTL-H1 | 1500 V | 500–1500 V | 6 | 65 A / 115 A | 4/5/5/4/5/5 (calculăm cu 4) | 300 kW | [Brochure V202502](https://solar.huawei.com/dam/asset/view/e8eb12ab0f6b436e81df5627041ef206.pdf) |
| Sungrow SG350HX | 1500 V | 500–1500 V | 12 | 40 A / 60 A | 2 | 320 kVA la 40 °C | [Version 20](https://info-support.sungrowpower.com/application/pdf/2023/12/29/DS_20231208_SG350HX_Datasheet_V20_EN.pdf) |
| SMA Sunny Highpower PEAK3 SHP 150-20 | 1500 V | 880–1450 V | 1 | 180 A / 325 A | prin cutii de joncțiune | 150 kW | [SHP-20-DS-en-22](https://files.sma.de/downloads/SHP-20-DS-en-22.pdf) |

Lăsate deoparte (mai bine mai puține modele, dar corecte):

- **LONGi Hi-MO 7 / Hi-MO 9**: încă necitite. LONGi nu dă PDF-ul direct; cifrele pentru Hi-MO 6 sunt din tabelul de pe pagina oficială a produsului.
- **Alte modele JA Solar** (JAM54D41, JAM66D45, DeepBlue 5.0): n-au intrat încă. Cele două de mai sus sunt din fișele de pe jasolar.com (centrul de descărcare, versiunea în chineză; cifrele din tabel sunt aceleași unități, STC).
- **Jinko Tiger Neo 440 W (rezidențial)**: fișa oficială nu s-a deschis (404 / timeout).
- **SMA Sunny Tripower 10.0** și **Fronius Symo 10.0-3-M**: au MPPT-uri diferite între ele (intrarea A ia mai mult curent decât B); aplicația socotește toate MPPT-urile la fel, deci ar da un rezultat greșit.

### 🔌 Cablu
Verifică un cablu la căderea de tensiune și la scurtcircuit, apoi recomandă cea mai mică secțiune standard (1,5 … 630 mm²) care trece ambele.

- curent din putere: I = P / (1,732 · U · cos φ) (trifazat) sau I = P / U (DC)
- AC trifazat: ΔU = 1,732 · I · L · cos φ / (γ · S)
- DC / monofazat: ΔU = 2 · L · I / (γ · S)
- γ: cupru 56, aluminiu 34 · L = lungimea pe un sens
- scurtcircuit (termic): S ≥ Isc · √t / k, cu k: Cu-PVC 115, Cu-XLPE 143, Al-PVC 76, Al-XLPE 94

Exemple: 100 kW, 400 V, cos φ 1, 100 m, Cu 95 mm² → I = 144 A, ΔU = 4,7 V = **1,2 %**. 10 kA, 0,5 s, Al-XLPE → S ≥ 75 mm² → **95 mm²**.

Nu verifică încălzirea în regim normal (curentul admisibil din tabelul producătorului, după pozare): aia se face separat.

### 🏭 Post trafo
Din puterea transformatorului: curenții pe MT și JT, scurtcircuitul pe bara de JT și aparatele.

- In = S / (1,732 · U)
- Isc pe JT = In · 100 / uk (rețeaua din amonte considerată „infinită”, deci acoperitor)
- întrerupător general (ACB): prima mărime standard ≥ In (630 … 4000 A)
- Icu aparate ≥ Isc: 25 / 36 / 50 / 65 kA
- siguranțe HH pe MT ≈ 1,5…2 × In MT (exact: tabelul producătorului)
- defectul de JT văzut pe MT = Isc ÷ (U MT / U JT)

Exemple: 1000 kVA, 20/0,4 kV, uk 6 % → 28,9 A pe MT, 1443 A pe JT, ≈ 24 kA, **ACB 1600 A, aparate 25 kA**, defectul se vede pe MT ca ≈ 480 A. 2500 kVA, 20/0,8 kV → 1804 A, 72,2 A, ≈ 30 kA.

Butonul **„Folosește în tab-ul PV + BESS”** pune puterea trafo-ului ca limită la rețea.

### 🔋 BESS
Cât dă de fapt o baterie în rețea.

- ore = MWh / MW · C-rate = MW / MWh
- energie la PCC = MWh · SoC · randament − servicii proprii · ore

Exemplu: 5 MW / 10,032 MWh, SoC 95 %, randament 0,97, servicii proprii 75 kW → 2 h, 0,5C, **≈ 9,1 MWh (≈ 91 %)**.

### 💡 PV + BESS — „Cum putem realiza acest proiect mai bine?”
Parcul poate produce la prânz mai mult decât are voie să dea în rețea (puterea din aviz / ATR). Fără baterie, surplusul se taie. Cu baterie, îl stochezi și îl vinzi seara, mai scump: **același aviz, același punct de conexiune, mai mult venit.**

Model simplu (scris și în aplicație):

- zi senină de 12 h, producția = jumătate de sinusoidă cu vârful dat: P(t) = Ppv · sin(π · t / 12)
- energia peste ATR = tăiată
- bateria stochează min(tăiat, ce permite puterea ei în MW, 95 % din MWh)
- seara dă înapoi stocat × 0,87 (randament dus-întors) × prețul de seară
- lei/an = lei/zi × zilele senine pe an

Nu ține cont de nori, degradare, taxe sau profilul real de preț: e pentru ordinul de mărime.

## Fișiere

| Fișier | Ce face |
| --- | --- |
| `index.html` | pagina |
| `calc.js` | toate formulele (funcții pure; merg și în browser, și în Node) |
| `catalog.js` | panourile și invertoarele, cu datele și sursa din fișa tehnică |
| `app.js` | tab-urile, câmpurile, cardurile cu ✔/✘ și formulele cu cifre |
| `style.css` | aspectul, gândit întâi pentru telefon |
| `test/calc.test.mjs` | testele cu valorile de referință |
| `test/catalog.test.mjs` | catalogul: câmpuri + sursă la fiecare model, același rezultat ca datele scrise de mână |
| `test/casa.test.mjs` | tab-ul Casa mea: panouri, stringuri, invertor și preț pentru câteva consumuri |

## Notă

Formulele le-am ales și verificat eu; codul a fost scris cu ajutorul AI.

Calculele sunt simplificate, pentru predimensionare și învățare. Într-un proiect real valorile exacte vin din fișele producătorilor, din normative și din avizul operatorului de rețea.

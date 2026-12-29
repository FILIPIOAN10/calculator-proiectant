# Calculator proiectant electric

O singură aplicație, într-o singură pagină, pentru un **parc fotovoltaic cu baterii (PV + BESS)**. Are patru unelte:

| Unealta | Ce face |
| --- | --- |
| **Calculează** | predimensionarea parcului și a infrastructurii electrice **JT/MT**, în 6 pași; plus calculul pentru o casă |
| **Desenează schema** | schema monofilară, verificată după reguli, și raportul cu cabluri și materiale |
| **Fă tabloul casei** | tabloul electric, monofazat sau trifazat, desenat din față, cu fire; aplicația îl corectează |
| **Probează bateria** | o baterie simulată de 100 kW, cu defecte ascunse, și un inspector automat care le caută |

Datele se scriu o singură dată. De la pasul 6, „Desenează schema parcului” face schema din calcule, iar „Probează o baterie” trece la probă.

La calcule, fiecare rezultat arată:

- **starea**: Trece, Nu trece sau Orientativ (verificare simplificată, de confirmat în proiectul real);
- **o propoziție scurtă care spune de ce**;
- **formula cu cifrele puse**, sub „Vezi calculul”, ca să poți reface calculul pe hârtie.

Pe fiecare pas vezi întâi rezultatul și 3 cifre cheie. Restul verificărilor stă sub „Toate verificările”, iar datele de specialitate (temperaturi, cos φ, timp de deconectare, randamente, TVA…) sub „Setări avansate”, deja completate.

O valoare greșită (gol, text, în afara limitelor) primește un mesaj lângă câmp, iar rezultatele dispar până o corectezi.

**Ghid pas cu pas, fără formule: [GHID.md](GHID.md)**

## Cum o deschizi

- Dublu-click pe `index.html`. Atât. Nu are nevoie de internet, de instalare sau de server.
- Online: https://filipioan10.github.io/calculator-proiectant/
- Valorile scrise de tine rămân salvate în browser; linkul „Resetează exemplul” le pune la loc.

## Testele

Formulele sunt în `calc.js` (funcții pure). Testele verifică valorile de referință de mai jos, corectorul de scheme, tabloul casei și bateria simulată (cam 15 secunde):

```
node --test
```

(Node 18 sau mai nou, fără nimic de instalat.)

Dacă ai schimbat un `.js` sau un `.css`, rulează înainte de commit:

```
node unelte/versiune.mjs
```

Pune o versiune nouă pe fișierele din `index.html`, ca browserul să nu le folosească pe cele vechi după publicare. Dacă uiți, un test pică și îți spune.

## Exemplul de prezentare

| Mărime | Valoare |
| --- | --- |
| PV, putere AC maximă | 6,5 MW |
| Limita ATR la PCC | 5 MW |
| Tensiune MT / JT | 20 kV / 0,8 kV |
| Transformatoare | 3 × 2500 kVA, uk 6 % |
| Panou / invertor | Jinko Tiger Neo 610 W / Huawei SUN2000-330KTL-H1 |
| Loc | câmpie, −20 °C; celulă 70 °C |
| Circuit verificat | AC trifazat, 300 kW, 800 V, cos φ 1, 150 m, Al-XLPE, 185 mm², ΔU max 1,5 %, 30 kA, 0,2 s |
| BESS | 5 MW / 10,032 MWh, SoC 95 %, randament 0,97, servicii proprii 75 kW, 1 ciclu/zi, cerut 9 MWh |
| Prețuri | 250 lei/MWh la prânz, 700 lei/MWh seara, 150 zile, randament dus-întors 0,87 |

## Cei 6 pași

### 1. Date proiect
Puterea PV, limita din aviz (ATR), tensiunile MT/JT și transformatoarele. Le scrii aici o dată; pașii 2–6 le folosesc.

- surplus la vârf = PV − ATR = 6,50 − 5,00 = **1,50 MW** (Orientativ: se taie la prânz)
- putere în transformatoare = 3 × 2500 = 7500 kVA ≥ 6500 kW (Orientativ: puterea reactivă și încărcarea BESS se verifică separat; sub puterea PV → Nu trece)
- limita ATR vine din avizul operatorului; puterea transformatoarelor nu o schimbă.

### 2. Configurație PV
Alegi **panoul** și **invertorul** din liste (sau „Altul”, ca să scrii tu datele) și **locul** (câmpie −20 °C, munte −25 °C sau temperatura ta). Aplicația spune direct, sus și cu litere mari:

> **Poți pune între Nmin și Nmax panouri pe un string**, câte stringuri pe fiecare MPPT și câte panouri ia invertorul în total.

Formulele:

- Voc,max = Voc · (1 + |β| · (25 − Tmin)) → Nmax = ⌊Umax invertor ÷ Voc,max⌋ (și ⌊MPPT max ÷ Vmp iarna⌋, dacă e mai mic)
- Vmp vara = Vmp · (1 − |βVmp| · (Tcelulă − 25)) → Nmin = ⌈MPPT min ÷ Vmp vara⌉
- stringuri pe MPPT = cel mai mic dintre:
  - ⌊Isc max pe MPPT ÷ Isc panou⌋ (dacă nu știi Isc max al invertorului: ⌊I max ÷ (1,25 · Isc)⌋),
  - ⌊I max pe MPPT ÷ Imp⌋ (minim 1),
  - numărul de intrări pe MPPT.
- curentul de lucru: stringuri · Imp ≤ I max pe MPPT; peste, invertorul taie din curent (Nu trece, cu procentul pierdut).
- câte panouri ia invertorul: caută stringuri × panouri (între Nmin și Nmax, cel mult câte stringuri încap), cu raportul **DC/AC = putere panouri ÷ putere AC** cât mai mare, dar ≤ 1,3; Trece dacă iese între 1,1 și 1,3, altfel Orientativ.

Exemplu (date introduse de mână): Voc 51,0 V, −0,25 %/°C, −20 °C, invertor 1500 V → Voc,max = 56,7 V → **26 panouri** (26 × 56,7 = 1475 V < 1500 V); curent de calcul 1,25 × 14,2 = 17,75 A.

Exemple din catalog:

| Panou + invertor | Panouri pe string | Stringuri | Total |
| --- | --- | --- | --- |
| Trina 450 W + Huawei SUN2000-10KTL-M1 | 4…18 | 1 pe MPPT × 2 | 2 × 14 = 28 panouri, 12,6 kWp (DC/AC 1,26) |
| Jinko 610 W + Sungrow SG350HX | 13…24 | 2 pe MPPT × 12 | 24 × 24 = 576 panouri, 351 kWp (DC/AC 1,10) |
| Jinko 610 W + Huawei SUN2000-330KTL-H1 | 13…24 | 4 pe MPPT × 6 | 24 × 24 = 576 panouri (DC/AC 1,17) |

Cardul **„Pentru tot parcul”**: câte invertoare îi trebuie parcului din pasul 1, ⌈P parc ÷ P invertor⌉. În exemplu: ⌈6500 kW ÷ 300 kW⌉ = **22 invertoare**, ≈ 12.672 panouri (7,73 MWp).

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

### 3. Cabluri și transformator
Curenții și scurtcircuitul la transformator, apoi verificarea unui circuit.

#### Transformatorul
Din puterea transformatorului (pasul 1): curenții pe MT și JT, scurtcircuitul pe bara de JT și aparatele.

- In = S / (1,732 · U)
- Isc pe JT = In · 100 / uk (rețeaua din amonte considerată „infinită”, deci acoperitor)
- întrerupător general (ACB): prima mărime standard ≥ In (630 … 4000 A)
- Icu aparate ≥ Isc: 25 / 36 / 50 / 65 kA
- siguranțe HH pe MT ≈ 1,5…2 × In MT (exact: tabelul producătorului)
- defectul de JT văzut pe MT = Isc ÷ (U MT / U JT)

Exemplu: 2500 kVA, 20/0,8 kV, uk 6 % → 72,2 A pe MT, 1804 A pe JT, ≈ **30,1 kA**, **ACB 2000 A, aparate 36 kA**, HH 125 A, defectul se vede pe MT ca ≈ 1203 A. Alt exemplu: 1000 kVA, 20/0,4 kV → 28,9 A, 1443 A, ≈ 24 kA, ACB 1600 A, 25 kA.

Scurtcircuitul estimat nu se copiază în circuit: câmpul „Curent de scurtcircuit” îl scrii tu.

#### Circuitul verificat
Verifică un cablu la căderea de tensiune și la scurtcircuit, apoi recomandă cea mai mică secțiune standard (1,5 … 630 mm²) care trece ambele.

- curent din putere: I = P / (1,732 · U · cos φ) (trifazat) sau I = P / U (DC)
- AC trifazat: ΔU = 1,732 · I · L · cos φ / (γ · S)
- DC: ΔU = 2 · L · I / (γ · S)
- γ: cupru 56, aluminiu 34 · L = lungimea pe un sens
- scurtcircuit (termic): S ≥ Isc · √t / k, cu k: Cu-PVC 115, Cu-XLPE 143, Al-PVC 76, Al-XLPE 94

Exemplu: 300 kW, 800 V, cos φ 1, 150 m, Al-XLPE 185 mm², 30 kA, 0,2 s → I = 216,5 A, ΔU = 8,94 V = **1,12 %**, secțiune termică minimă 142,7 mm², **recomandat 150 mm²** (Orientativ: curentul admisibil după pozare nu e inclus).

Nu verifică încălzirea în regim normal (curentul admisibil, după pozare): pe aia o face „Desenează schema”, pentru joasă tensiune.

### 4. BESS
Cât dă de fapt o baterie în rețea. Puterea, capacitatea și SoC sunt date comune: le folosește și pasul 6. Cu 0 MW sau 0 MWh, proiectul e „fără baterie”.

- ore = MWh / MW · C-rate = MW / MWh
- energie la PCC = MWh · SoC · randament − servicii proprii · ore

Exemplu: 5 MW / 10,032 MWh, SoC 95 %, randament 0,97, servicii proprii 75 kW → 2,01 h, 0,50C, **9,09 MWh la PCC (90,65 %)**. C-rate și ciclurile sunt Orientative: limita exactă e în fișa și garanția producătorului.

### 5. Materiale și cost
Cantitățile vin din pașii 1, 2 și 4; prețurile vin din oferte publice salvate în `catalog.js` (`OFERTE`), fiecare cu furnizor, link, monedă, TVA, unitate de vânzare și data verificării.

- invertoare = ⌈P parc ÷ P invertor⌉ · panouri = invertoare × panourile pe un invertor (pasul 2)
- transformatoare = numărul din pasul 1 · BESS = un sistem complet, dacă puterea și capacitatea sunt peste 0
- preț pe bucată fără TVA = prețul de pe pagină ÷ bucățile din unitate (palet), cu TVA scos dacă pagina îl include
- se folosește cea mai ieftină ofertă pentru **modelul exact**; un preț scris de tine o înlocuiește
- fără ofertă publică → „Necesită ofertă”: linia nu intră în total și nu devine zero
- lei și EUR se adună doar dacă scrii cursul EUR
- oferta mai veche de 90 de zile e marcată „ofertă veche, reverifică”

Exemplul: 22 invertoare × 37.100 lei = **816.200 lei fără TVA** (ElectricUP, verificat la 15.12.2026). Panoul Jinko 610 W nu are ofertă publică pentru modelul exact, iar transformatoarele și BESS se cumpără pe ofertă: devizul apare „incomplet”. Cu panoul JA Solar 605 W: 13.200 panouri × 504,90 lei = 6.664.680 lei.

Nu sunt incluse structura, cablurile, tablourile, celulele de MT, lucrările civile, montajul, transportul, proiectarea și avizele. Prețul public pe bucată nu este prețul de achiziție pentru cantitățile unui parc.

### 6. Comparație și concluzii — „Cum putem realiza acest proiect mai bine?”
Parcul poate produce la prânz mai mult decât are voie să dea în rețea (puterea din aviz / ATR). Fără baterie, surplusul se taie. Cu baterie, îl stochezi și îl vinzi seara, mai scump: **același aviz, același punct de conexiune, mai mult venit.**

Model simplu (scris și în aplicație):

- zi senină de 12 h, producția = jumătate de sinusoidă cu vârful dat: P(t) = Ppv · sin(π · t / 12)
- energia peste ATR = tăiată
- bateria stochează min(tăiat, ce permite puterea ei în MW, SoC × MWh), cu SoC din pasul 4 (implicit 95 %)
- seara dă înapoi stocat × randamentul dus-întors (implicit 0,87) × prețul de seară
- lei/an = lei/zi × zilele senine pe an

Nu ține cont de nori, degradare, taxe sau profilul real de preț: e pentru ordinul de mărime. Rezultatul se numește **venit brut suplimentar estimat**: nu e profit.

Exemplul: producție 49,66 MWh/zi, tăiat 5,25 MWh/zi (10,6 %), stocat 5,25 MWh, vândut seara 4,57 MWh, 3.199 lei/zi, **479.789 lei/an**. Fără BESS: 0 recuperat, 0 lei.

Pasul 6 mai are:
- un **tabel fără BESS / cu BESS** (produs, peste ATR, recuperat, pierdut, venit pe an);
- **rezumatul proiectului**: fiecare verificare din pașii 1–5, cu starea ei;
- butonul **„Tipărește rezumatul”**: la tipărire rămân doar rezultatele și rezumatul.

Adăugarea unei baterii poate cere actualizarea avizului de racordare; se confirmă cu operatorul.

## Limitele calculelor

Ce rămâne de verificat în proiectul real (scris și în rezumatul din pasul 6):

- Curentul admisibil al cablurilor, după pozare și temperatură.
- Studiul de rețea, puterea reactivă și condițiile din ATR.
- Reglajul și selectivitatea protecțiilor.
- Fișele tehnice ale modelelor exacte de panou, invertor, transformator și baterie.
- Profilul real de producție și de preț, costurile și degradarea bateriei.

## Desenează schema

Desenezi o schemă electrică monofilară, scrii cifrele și apeși „Corectează”. Piesa greșită se face roșie și spune de ce, cu calculul și cu ce să pui în loc. Butonul „Pune soluția” o repară singur.

1. **Pui piese**: rețea, transformator, întrerupător, cablu, tablou, motor, prize, lumină, panouri, baterie. Piesa nouă se leagă singură de cea aleasă; o muți trăgând de ea.
2. **Scrii cifrele** piesei alese. Fiecare câmp e explicat pe scurt.
3. **Apeși „Corectează”**: roșu = greșit, galben = de verificat de om, verde = bun.
4. **Apeși „Fă raportul”**: schema, lista de cabluri, întrerupătoarele, materialele și calculele cu cifrele tale, gata de tipărit sau de salvat ca PDF ([exemplu](docs/raport-exemplu.pdf)).

Pornește cu un exemplu care are patru greșeli puse intenționat. Schema se salvează în browser.

| Ce verifică | Regula | Sursa |
| --- | --- | --- |
| Legăturile | tot ce e în schemă primește curent din rețea, fără cercuri; nimic legat după un consumator | – |
| Protecția | fiecare cablu are întrerupător la început; excepții: până la 3 m, sau de la transformator la tabloul lui | I7, art. 4.3.2.1.1, 4.3.3.1.1, 4.3.3.1.2.2, 4.3.3.1.3.1 |
| Întrerupător – cablu | Ib ≤ In ≤ Iz | I7, art. 4.3.2.1.3 |
| Cât curent ține cablul (Iz) | tabelele pentru 2 și 3 fire încărcate, pe perete (C) și în pământ (D2) | IEC 60364-5-52, B.52.2–B.52.5, din [broșura Top Cable](https://autarquiapersonal.com/wp-content/uploads/2021/01/tablas-iec-60364-5-52.pdf) |
| Scurtcircuitul | Icu ≥ Isc în locul unde stă aparatul | I7, art. 4.3.5.1 |
| Căderea de tensiune | de la branșament: 3 % lumină, 5 % restul; de la transformator: 6 % și 8 % | I7, art. 5.2.5.1 și 5.2.5.2 |
| Diferențialul | 30 mA la prize; la lumină, în locuințe unifamiliale | I7, art. 4.1.5.2.1, modificat în 2023 |
| Secțiunea minimă | cupru: 1,5 mmp lumină, 2,5 mmp prize; aluminiu: 4 mmp putere | I7, anexa 5.32 |
| Transformatorul | puterea aparentă cerută ≤ puterea lui | – |

Textul normativului: [I7-2011](https://www.arya.ro/legislatie/pdf.php?slug=normativ-i7-2011) și [modificările din 2023](https://migs.ro/wp-content/uploads/2023/06/Normativ-pentru-proiectarea-executia-si-exploatarea-instalatiilor-electrice-aferente-cladirilor-indicativ-I-7%E2%80%942011.pdf). Copia din I7 nu are cifrele din anexa cu curenți admisibili; de aceea vin din tabelele IEC. Exemplul de calcul din I7 (2,5 mmp cupru, PVC, 2 fire, pe perete: 27 A) dă aceeași valoare.

Cum calculează:

- curentul: trifazat I = S / (1,732 · U), monofazat I = S / 230; prizele și lumina se împart pe cele trei faze, iar cablul se verifică pe faza cea mai încărcată;
- consumatorii și panourile nu se scad unii din alții: se ia cazul mai greu dintre „doar consum” și „doar producție”;
- căderea de tensiune: (I fază + I nul) · L · cos φ / (γ · S), adică 1,732 · I · L · cos φ / (γ · S) la trei faze și 2 · I · L · cos φ / (γ · S) la una;
- scurtcircuitul: In · 100 / uk la transformator, micșorat de rezistența cablurilor până în punctul respectiv.

**Ce nu verifică:** pornirea motoarelor, timpul de deconectare și rezistența cablului la scurtcircuit, selectivitatea, gruparea cablurilor și alte temperaturi, reactanța cablurilor, scurtcircuitul adus de motoare și invertoare, legarea la pământ, supratensiunile, partea de medie tensiune. E pentru învățare și pentru prins greșeli; nu înlocuiește un verificator autorizat.

### Schema făcută din calcule

Butonul „Desenează schema parcului” (pasul 6) sau „Parcul din calcule” (pe pagina schemei). Desenează **un post de panouri și un post de baterie**; celelalte posturi sunt la fel. Întrerupătorul general e cel din pasul 3, iar cablurile și restul aparatelor sunt alese cu regulile de mai sus. Un transformator prea mic nu se schimbă pe ascuns: rămâne în schemă, cu roșu. Bateria are transformatoarele ei, pe lângă cele din pasul 1.

## Fă tabloul casei

Tabloul electric al unei case sau al unui apartament, monofazat sau trifazat, desenat din față: aparatele pe șină, șuruburile și firele dintre ele. Alegi circuitele, siguranțele și cablurile, tragi firele de la un șurub la altul și apeși „Corectează”. „Pune soluția” repară fiecare greșeală, iar „Alege tu tot ce trebuie” face tot tabloul.

Pornește cu un exemplu care are șase greșeli puse intenționat. Desenele sunt făcute aici, în SVG; ideea de a arăta aparatele ca în realitate vine de la [QElectroTech](https://qelectrotech.org/).

| Ce verifică | Regula | Sursa |
| --- | --- | --- |
| Siguranță – cablu | Ib ≤ In ≤ Iz, pentru cablu în tub, în perete (B2) | I7, art. 4.3.2.1.3; IEC 60364-5-52, B.52.2 și B.52.4 |
| Diferențialul | 30 mA la prize și la aparate până la 32 A; la lumină, în casele unifamiliale | I7, art. 4.1.5.2.1, modificat în 2023 |
| Diferențialul, cât ține | cât pot lăsa generalul sau siguranțele de după el | regulă de calcul |
| Circuitele | 2 kW pe un circuit de prize; lumina, cel mult 3 kW recomandat | I7, art. 5.4.7, 5.4.5 |
| Firele cele mai subțiri | 1,5 mmp lumină, 2,5 mmp prize, 4 mmp de la contor | I7, anexa 5.32 |
| Căderea de tensiune | 3 % lumină, 5 % restul, de la contor | I7, art. 5.2.5.1 |
| Generalul și contorul | curentul cerut ≤ generalul; faza cea mai încărcată la trifazat | I7, art. 4.3.2.1.3, 3.1.5.8 |
| Descărcătorul | când curentul vine pe stâlpi | I7, art. 4.4.2.3 |
| Firele din tablou | fiecare șurub primește firul lui: scurtcircuit, fază și nul inversate, ocolirea generalului, a siguranței sau a diferențialului, nul de la alt diferențial, pământ lipsă, altă fază | legăturile din desen; I7, art. 4.1.4.1.11 pentru nul și pământ separate |
| Cutia, numărul de circuite pe diferențial, câte fire într-un șurub | – | obicei de meserie; aplicația o spune |

**Ce nu verifică:** timpul de deconectare la capătul cablurilor lungi, scurtcircuitul de la contor (presupune cel mult 6 kA), cablurile grupate, pornirea motoarelor, priza de pământ. Tabloul se execută de un electrician autorizat ANRE.

## Probează bateria

O baterie simulată de 100 kW / 200 kWh, cât un dulap, cu contor, invertor, contactoare și buton de oprire. Ascunzi un defect, iar inspectorul dă comenzi, măsoară și spune ce e stricat, fără să știe ce ai ales. Poți și să conduci tu bateria sau să pornești examenul.

| Examenul | Rezultat |
| --- | --- |
| 12 defecte ascunse | **12 găsite**, cu locul și cauza |
| 4 instalații sănătoase | **0 alarme false** |

Totul e simulat, iar autorul inspectorului știa lista de defecte. Rezultatul arată că probele merg, nu că ar găsi orice defect într-o instalație reală.

Simulatorul și inspectorul sunt scrise în Java, în [bess-lab](https://github.com/FILIPIOAN10/bess-lab). Aici rulează același cod, tradus în JavaScript cu [TeaVM](https://teavm.org), direct în browser: nimic de instalat și nicio dată trimisă nicăieri. În varianta Java, aparatele comunică și prin Modbus TCP; în browser, registrele se citesc direct.

Cum se face din nou `baterie-motor.js`, cu cele două proiecte în același folder:

```
cd bess-lab
mvn -Pweb process-classes
cd ../calculator-proiectant
node unelte/aduce-bateria.mjs ../bess-lab
```

## Calcul pentru o locuință

Se deschide din „Calculează”, cu butonul „Pentru o casă”. Răspunde la „vreau panouri pe casă: câte, cum le leg, cât costă?”.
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
5. stringurile = cele mai puține stringuri cu care fiecare string stă între minimul și maximul calculat ca la pasul 2 (iarna −20 °C, la Brașov și Suceava −25 °C; vara 70 °C)
6. preț = kWp × preț pe kWp (3.500–5.000 lei, se poate schimba)
7. panouri și invertor din oferte publice = panouri × prețul panoului + prețul invertorului, cu cea mai ieftină ofertă pentru modelul exact (ca la pasul 5). EUR se aduce la lei cu cursul BNR din catalog (15.12.2026: 5,3452 lei), pe care îl poți schimba; oferta cu comandă minimă peste numărul de panouri e folosită doar cu avertisment

Surse:
- **Producția** pe oraș: [PVGIS 5.3](https://re.jrc.ec.europa.eu/pvg_tools/en/) (Comisia Europeană, JRC), baza SARAH3, înclinare optimă spre sud, pierderi 14 %, interogat pe 15.12.2026: București 1298, Cluj 1217, Iași 1217, Timișoara 1260, Constanța 1318, Craiova 1318, Brașov 1183, Suceava 1165 kWh/kWp pe an.
- **Acoperișul** (PVGIS, București, față de 1298): sud 30° 1292 (×1,00), sud-est/sud-vest 30° 1215 (×0,94), est/vest 30° 1038–1046 (×0,80), plat 10° 1196 (×0,92).
- **Prețul**: [Playtech, 12.03.2026](https://playtech.ro/2026/cat-costa-montarea-de-panouri-solare-in-2026-ce-ajutor-mai-primesti-de-la-stat/), „între 3.500 și 5.000 lei” pe kW instalat (panouri, invertor, structură, manoperă; fără baterie). E o medie de presă, nu o ofertă: pune prețul din ofertele tale.

Exemplu: 300 kWh/lună, București, sud, Trina 450 W → 7 panouri (3,15 kWp), 1 string × 7, invertor Huawei 5 kW, ≈ 4089 kWh/an, 11.000–15.800 lei.

Limite: nu știe suprafața acoperișului, umbrele sau puterea aprobată la racordare; catalogul n-are încă invertoare sub 5 kW.

## Fișiere

| Fișier | Ce face |
| --- | --- |
| `index.html` | pagina |
| `calc.js` | toate formulele (funcții pure; merg și în browser, și în Node) |
| `catalog.js` | panourile și invertoarele, cu datele și sursa din fișa tehnică; ofertele publice de preț (`OFERTE`) |
| `corector.js` | regulile corectorului de scheme și tabelele de curenți admisibili (funcții pure) |
| `raport.js` | raportul din schemă: listele, materialele și calculele scrise pas cu pas (funcții pure) |
| `corector-ui.js` | editorul de scheme: piese, legături, cifre, rezultatul, pagina raportului |
| `tablou.js` | regulile tabloului de casă: siguranțe, diferențiale, fire, materiale (funcții pure) |
| `tablou-desen.js` | desenul tabloului și drumul fiecărui fir (funcție pură) |
| `tablou-ui.js`, `tablou.css` | pagina tabloului: aparate, fire, setări, foaia de tipărit |
| `parc.js` | schema parcului, făcută din datele de la pași (funcții pure) |
| `baterie-motor.js` | simulatorul și inspectorul bateriei; fișier generat, nu se modifică de mână |
| `baterie-ui.js`, `baterie.css` | pagina bateriei: proba, condusul cu mâna, examenul, raportul |
| `unelte/aduce-bateria.mjs` | face `baterie-motor.js` din bess-lab |
| `unelte/versiune.mjs` | pune versiunea pe fișierele din `index.html` |
| `licente/` | licențele codului din `baterie-motor.js` care nu e al meu |
| `app.js` | meniul, pașii, câmpurile, datele comune, validarea, cardurile cu trei stări și formulele cu cifre |
| `style.css` | aspectul: telefon întâi, două coloane pe ecran lat, tipărire |
| `test/calc.test.mjs` | testele cu valorile de referință |
| `test/catalog.test.mjs` | catalogul: câmpuri + sursă la fiecare model, același rezultat ca datele scrise de mână |
| `test/proiect.test.mjs` | exemplul de prezentare: PV + BESS, fără BESS, SoC și randament, 22 de invertoare, circuitul |
| `test/materiale.test.mjs` | ofertele din catalog, prețul pe bucată fără TVA, alegerea ofertei, cantitățile și devizul, ofertele pentru locuință |
| `test/corector.test.mjs` | regulile corectorului, exemplul cu patru greșeli și 400 de scheme la întâmplare |
| `test/raport.test.mjs` | listele, adunarea materialelor, formulele tipărite refăcute din cifrele tipărite, 300 de scheme la întâmplare |
| `test/tablou.test.mjs` | regulile tabloului, exemplul cu șase greșeli, fiecare fir scos pe rând, 400 de tablouri la întâmplare |
| `test/versiune.test.mjs` | `index.html` cere fișierele cu versiunea lor de acum |
| `test/parc.test.mjs` | schema făcută din calcule: fără greșeli, cu aparatele din pasul 3, și ce nu poate desena |
| `test/baterie.test.mjs` | examenul bateriei (12 din 12, fără alarme false), proba, raportul, butonul STOP |
| `test/casa.test.mjs` | calculul pentru o locuință: panouri, stringuri, invertor și preț pentru câteva consumuri |

## Notă

Formulele le-am ales și verificat eu; codul a fost scris cu ajutorul AI.

Calculele sunt simplificate, pentru predimensionare și învățare. Într-un proiect real valorile exacte vin din fișele producătorilor, din normative și din avizul operatorului de rețea.

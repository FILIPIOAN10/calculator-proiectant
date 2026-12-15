# ⚡ Calculator proiectant electric

O aplicație mică, într-o singură pagină, care adună calculele de bază dintr-un proiect de **parc fotovoltaic cu baterii (PV + BESS)** și de **instalații JT/MT**: stringuri PV, cabluri, post de transformare, baterie și câștigul unei baterii pusă lângă un parc limitat de aviz.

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

## Cele 5 tab-uri

### ☀️ String PV
Câte panouri pui în serie pe un string, ca stringul să încapă în invertor iarna (rece → tensiune mare) și vara (cald → tensiune mică), și câte stringuri pui pe un MPPT.

- Voc,max = Voc · (1 + |β| · (25 − Tmin))
- Nmax = ⌊Umax invertor ÷ Voc,max⌋
- Vmp vara = Vmp · (1 − |βVmp| · (Tcelulă − 25)); Nmin = ⌈MPPT min ÷ Vmp vara⌉
- curent de calcul = 1,25 · Isc; stringuri pe MPPT = ⌊Imax MPPT ÷ (1,25 · Isc)⌋

Exemplu: Voc 51,0 V, −0,25 %/°C, −20 °C, invertor 1500 V → Voc,max = 56,7 V → **26 panouri** (26 × 56,7 = 1475 V < 1500 V); curent de calcul 1,25 × 14,2 = 17,75 A.

Butonul **„Folosește în tab-ul Cablu (DC)”** trimite Imp și tensiunea stringului în tab-ul Cablu.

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
| `app.js` | tab-urile, câmpurile, cardurile cu ✔/✘ și formulele cu cifre |
| `style.css` | aspectul, gândit întâi pentru telefon |
| `test/calc.test.mjs` | testele cu valorile de referință |

## Notă

Formulele le-am ales și verificat eu; codul a fost scris cu ajutorul AI.

Calculele sunt simplificate, pentru predimensionare și învățare. Într-un proiect real valorile exacte vin din fișele producătorilor, din normative și din avizul operatorului de rețea.

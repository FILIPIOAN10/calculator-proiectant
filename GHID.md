# Cum folosești aplicația

**Ce face, pe scurt:** te ajută să alegi piesele unui parc solar cu baterie (panouri, invertoare, cabluri, transformator) și îți corectează schemele electrice.

## Cum o deschizi

- **De oriunde:** https://filipioan10.github.io/calculator-proiectant/
- **Pe calculatorul tău:** dublu-click pe `index.html`. Merge și fără internet.

Ce scrii se salvează singur în browserul tău.

| Vreau să… | Deschid |
| --- | --- |
| văd dacă schema mea electrică e bună | **Corector de scheme** (butonul din meniu) |
| calculez un parc solar | pașii **1 – 6** din meniu |
| aflu câte panouri îmi trebuie pe casă | **Calcul pentru o locuință** (linkul din josul paginii) |

---

## 1. Corectorul de scheme

![Corectorul de scheme: piesele greșite sunt roșii, iar explicația e în stânga](docs/corector.jpg)

### Cei 4 pași

1. **Pune piese.** Apeși pe o piesă și ea apare în schemă, legată de piesa aleasă (cea cu chenar).
2. **Scrie cifrele.** Apeși pe o piesă din schemă și îi completezi datele.
3. **Corectează.** Apeși butonul mare și piesele se colorează.
4. **Fă raportul.** Butonul apare după „Corectează”. Vezi mai jos ce primești.

Ce înseamnă culorile:

| Culoare | Ce înseamnă |
| --- | --- |
| Roșu | greșit |
| Galben | verifică tu, aplicația nu poate hotărî din schemă |
| Verde | bun |

Apeși pe o piesă roșie și vezi de ce e greșită și ce să pui în loc. **„Pune soluția”** o repară, iar **„Vezi calculul”** îți arată regula și cifrele.

### Încearcă întâi exemplul (1 minut)

1. Apasă **„Exemplu cu greșeli”**, apoi **„Corectează”**. Are 4 greșeli.
2. Apasă pe fiecare piesă roșie și citește ce are.
3. Apasă **„Pune soluția”** la fiecare. La final scrie „Nicio greșeală la ce știu să verific”.

### Fă prima ta schemă: un circuit de prize

1. Apasă **„Schemă nouă”**, apoi **Rețea**. La „Tensiunea” alege **400 V**.
2. Apasă pe rând: **Întrerupător, Tablou, Întrerupător, Cablu, Prize**. Se leagă singure.
3. Apasă **„Corectează”**. Găsește o greșeală: la prize lipsește protecția la electrocutare. Apasă **„Pune soluția”**.

Acum strică schema, ca să vezi cum te prinde:

| Schimbă | Ce îți spune | De ce |
| --- | --- | --- |
| la **Cablu 1**, lungimea din 20 în **100 m** | se pierde prea multă tensiune (5,4 %, voie 5 %) | cablul lung „mănâncă” din tensiune |
| pune la loc **20 m**, apoi la **Întrerupător 2** alege **40 A** | cablul arde înainte să sară întrerupătorul | cablul ține 27 A, dar întrerupătorul lasă 40 A |

După fiecare schimbare apeși din nou **„Corectează”**.

### Raportul: documentul pe care îl dai mai departe

După „Corectează”, apasă **„4. Fă raportul”**. Primești o pagină cu:

- schema desenată;
- **lista de cabluri**: de unde pleacă, unde ajunge, cât e de gros și cât curent trece prin el;
- **lista de întrerupătoare**;
- **lista de materiale**: ce cumperi și câte bucăți sau câți metri;
- **calculele**, scrise cu cifrele tale, ca să le poți reface pe hârtie.

Scrii numele proiectului sus, apoi apeși **„Tipărește sau salvează PDF”**. Ca să iasă fișier, în fereastra care se deschide alegi „Salvare ca PDF” în loc de imprimantă. Uite un [exemplu de raport](docs/raport-exemplu.pdf).

- Dacă schema are greșeli, raportul o scrie sus, cu roșu.
- Lungimile sunt exact cele din schemă: la cumpărat mai pui ceva în plus.
- La scheme foarte late (peste 10 circuite) desenul iese mic pe foaie; în PDF îl poți mări.

### Butoane utile

| Vreau să… | Fac așa |
| --- | --- |
| mut o piesă | trag de ea |
| pun încă un circuit | aleg **Tabloul**, apoi apăs pe piesa nouă |
| leg două piese | aleg o piesă → „Leagă de altă piesă” → apăs pe cealaltă |
| șterg o legătură | apăs pe linie → „Șterge legătura” |
| șterg o piesă | aleg piesa → „Șterge piesa” |
| anulez ultima schimbare | „Înapoi” |
| pun ordine în schemă | „Aranjează” |

### Ce cifre îmi trebuie și de unde le iau

| Piesa | Cifra | De unde |
| --- | --- | --- |
| Rețea | curentul la scurtcircuit | de la operatorul de rețea; dacă nu-l știi, lasă-l așa |
| Transformator | puterea (kVA) și uk (%) | de pe plăcuța lui |
| Întrerupător | amperii | scrie pe el, de exemplu C16 = 16 A |
| Întrerupător | ce scurtcircuit poate opri | scrie pe el, de exemplu 6000 = 6 kA |
| Cablu | grosimea firului (mmp) | scrie pe cablu, de exemplu 3×2,5 = 2,5 mmp |
| Motor | puterea și cos φ | de pe plăcuța lui |

### Ce nu verifică

Pornirea motoarelor, care întrerupător sare primul, cablurile puse unul lângă altul, legarea la pământ. Lista întreagă e în pagină, la „Ce nu verifică și de unde sunt regulile”.

**Nu înlocuiește un proiectant sau un verificator autorizat.**

---

## 2. Parcul solar: pașii 1 – 6

Începe cu pasul 1: ceilalți folosesc datele de acolo. Aplicația pornește cu un exemplu completat, deci poți doar să schimbi cifrele și să te uiți ce se întâmplă.

| Pasul | Ce scrii | Ce afli |
| --- | --- | --- |
| **1. Date proiect** | puterea parcului, limita din aviz, transformatoarele | cu cât trece parcul peste limită |
| **2. Configurație PV** | panoul, invertorul și locul | câte panouri legi în serie și câte invertoare îți trebuie |
| **3. Cabluri și transformator** | puterea, lungimea și grosimea unui cablu | dacă acel cablu e destul de gros și ce întrerupător pui la transformator |
| **4. BESS** (bateria) | puterea și capacitatea bateriei | câtă energie ajunge de fapt în rețea |
| **5. Materiale și cost** | prețurile tale, dacă le ai | ce cumperi și cât costă, cu link la oferte |
| **6. Comparație și concluzii** | prețul energiei la prânz și seara | ce câștigi cu bateria față de fără |

**Cum citești rezultatul:** sus e răspunsul, iar dedesubt sunt cifrele cheie.

- **Trece** = e bine.
- **Nu trece** = schimbă ceva; scrie și de ce.
- **Orientativ** = calcul simplificat, de confirmat în proiectul real.

**„Setări avansate”** le poți lăsa cum sunt. La pasul 6, **„Tipărește rezumatul”** scoate tot proiectul pe hârtie sau în PDF.

### Încearcă

În exemplu, parcul de 6,5 MW are voie să dea în rețea doar 5 MW, deci la prânz se pierde energie. Du-te la pasul 6: bateria recuperează 4,57 MWh pe zi. Apoi la pasul 4 scrie **0** la puterea bateriei și întoarce-te la pasul 6: nu mai recuperezi nimic.

---

## 3. Panouri pe casă

Apasă **„Calcul pentru o locuință”**, în josul paginii. Scrii:

1. cât consumi pe lună (kWh, de pe factură);
2. orașul cel mai apropiat și încotro stă acoperișul;
3. panoul, din listă.

Afli câte panouri îți trebuie, ce invertor, cum le legi și cam cât costă. Exemplu: 300 kWh pe lună, București, acoperiș spre sud → **7 panouri**, cam 11.000 – 15.800 lei. Prețul e orientativ: cere și oferte.

---

## Cuvinte pe care le întâlnești

| Cuvânt | Pe înțelesul tău |
| --- | --- |
| **Curent (A)** | câtă electricitate trece prin fir, ca debitul apei prin țeavă |
| **Tensiune (V)** | cât de tare e împinsă, ca presiunea apei |
| **Scurtcircuit** | firele se ating și curentul crește brusc, foarte mult |
| **Capacitate de rupere (kA)** | cel mai mare scurtcircuit pe care îl poate opri întrerupătorul |
| **Diferențial 30 mA** | oprește curentul dacă trece prin om |
| **Cădere de tensiune** | cât se pierde pe drum, într-un cablu lung sau subțire |
| **Aviz (ATR)** | cât ai voie să dai în rețea |
| **String** | panouri legate unul după altul |
| **MT / JT** | medie tensiune (20 kV) / joasă tensiune (400 sau 800 V) |

## Dacă ceva nu merge

| Problema | Ce faci |
| --- | --- |
| am stricat schema | „Înapoi”, de câte ori e nevoie |
| scrie „nu ajunge curent aici” | piesa nu e legată până la rețea: leag-o |
| nu apar rezultate la pașii 1 – 6 | un câmp e gol sau greșit; mesajul e sub el |
| vreau datele de la început | „Resetează exemplul”, în josul paginii (șterge cifrele tale de la pașii 1 – 6; pe pagina corectorului pune la loc doar schema exemplu) |
| văd varianta veche a paginii | Ctrl + F5 |

Formulele și sursele, pentru cine vrea detalii: [README.md](README.md).

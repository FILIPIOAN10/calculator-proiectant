/* „Probează bateria”: pagina bateriei simulate. Simulatorul și inspectorul sunt scrise în Java (proiectul bess-lab) și ajung aici
   traduse, în baterie-motor.js; fișierul de față doar arată ce spun ele. Vezi unelte/aduce-bateria.mjs. */
(() => {
'use strict'

const HTML = `<p class="intro">O baterie simulată, cât un dulap mare. Înainte să fie predată, cineva verifică dacă merge și dacă se oprește la timp. Aici poți strica orice, fără pericol.</p>
<p class="mine" id="bt-mine" hidden></p>
<div class="modes" role="group" aria-label="Ce vrei să faci"><button type="button" data-mode="proba">Inspectorul caută</button><button type="button" data-mode="condu">Condu tu bateria</button><button type="button" data-mode="examen">Examenul</button></div>
<div id="bt-work">
<section class="box start">
  <p id="bt-intro"></p>
  <form id="bt-form">
    <label id="bt-choiceLabel"><span id="bt-choiceText"></span>
      <select id="bt-choice"><option value="surpriza">Surpriză: nu știu nici eu</option></select>
    </label>
    <button type="submit" class="main" id="bt-start"></button>
  </form>
  <p id="bt-home" class="quiet"></p>
</section>

<section class="box" id="bt-site" aria-label="Schema instalației">
  <p id="bt-now"></p>
  <div class="diagram">
    <div class="device">
      <svg viewBox="0 0 84 84" aria-hidden="true"><circle class="sign" cx="42" cy="42" r="40"/><path class="mark" d="M18 42c8-22 16-22 24 0s16 22 24 0"/></svg>
      <h3>Rețea</h3><div class="value" id="bt-grid">–</div><small></small>
    </div>
    <div class="wire" data-from="meterKw"></div>
    <div class="device" id="bt-M">
      <svg viewBox="0 0 84 84" aria-hidden="true"><rect class="sign" x="2" y="2" width="80" height="80" rx="3"/><path class="mark" d="M2 28h80"/><text x="42" y="63" text-anchor="middle" font-size="24" fill="currentColor">kWh</text></svg>
      <h3>Contor</h3><div class="value" id="bt-meter">–</div><small id="bt-meterState"></small>
    </div>
    <div class="wire" data-from="inverterKw"></div>
    <div class="device" id="bt-P">
      <svg viewBox="0 0 84 84" aria-hidden="true"><rect class="sign" x="2" y="2" width="80" height="80" rx="3"/><path class="mark" d="M82 2 2 82M14 26c4-10 8-10 12 0s8 10 12 0M48 58h22M48 67h22"/></svg>
      <h3>Invertor</h3><div class="value" id="bt-inverter">–</div><small id="bt-inverterState"></small>
    </div>
    <div class="wire" data-from="inverterKw" id="bt-C"></div>
    <div class="switch" id="bt-K">
      <svg viewBox="0 0 64 84" aria-hidden="true"><path class="pole" d="M0 42h14M50 42h14"/><path class="blade" d="M14 42h36"/><circle cx="14" cy="42" r="5"/><circle cx="50" cy="42" r="5"/></svg>
      <small>Întrerupător<br> <span id="bt-switchState">deschis</span></small>
    </div>
    <div class="wire" data-from="inverterKw"></div>
    <div class="device" id="bt-B">
      <div class="rack" id="bt-rack" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
      <h3>Baterie</h3><div class="value" id="bt-soc">–</div><small id="bt-batteryState"></small>
    </div>
  </div>
  <ol class="steps" id="bt-steps"><li>Aparatele<small>Arată corect?</small></li><li>Comenzile<small>Ascultă și se oprește la nevoie?</small></li><li>Umplere<small>Se oprește singură când e plină?</small></li><li>Golire<small>Iese toată energia promisă?</small></li><li>Pierderi<small>Câtă energie se pierde pe drum?</small></li></ol>
  <p id="bt-message" role="status" aria-live="polite"></p>
  <details><summary>Ce sunt aparatele din schemă?</summary>
    <table><tbody>
      <tr><td><b>Rețea</b></td><td>firele orașului; de aici vine curentul și aici se întoarce</td></tr>
      <tr><td><b>Contor</b></td><td>numără energia, ca acela de acasă; minus înseamnă că luăm, plus că dăm</td></tr>
      <tr><td><b>Invertor</b></td><td>traducătorul: rețeaua și bateria folosesc feluri diferite de curent</td></tr>
      <tr><td><b>Întrerupător</b></td><td>leagă sau desparte bateria de restul instalației</td></tr>
      <tr><td><b>Baterie</b></td><td>ține energia; plină, ține cât să meargă 100 de fierbătoare o oră</td></tr>
    </tbody></table>
  </details>
</section>

<div id="bt-drive" hidden>
  <div class="drive">
    <section class="box">
      <h2>Tu dai comenzile</h2>
      <div class="orders"><button type="button" data-kw="-1">Încarcă</button><button type="button" data-kw="1">Dă energie</button><button type="button" data-kw="0">Oprește</button></div>
      <label class="strong"><span>Cât de tare: <output id="bt-strongText">100 kW</output></span><input type="range" id="bt-strong" min="10" max="100" step="10" value="100"></label>
      <div class="emergency">
        <button type="button" id="bt-red" aria-label="Oprire de urgență">STOP</button>
        <div><h3>Oprire de urgență</h3><p class="quiet" id="bt-redText"></p><button type="button" id="bt-rearm" hidden>Ridică butonul</button></div>
      </div>
      <div class="more">
        <button type="button" id="bt-computer">Taie legătura cu calculatorul</button>
        <label>Cât de repede trece timpul<select id="bt-speed"><option value="10">Încet: 10 secunde pe secundă</option><option value="60" selected>Normal: un minut pe secundă</option><option value="600">Repede: 10 minute pe secundă</option></select></label>
      </div>
    </section>
    <section class="box">
      <h2>Aparatele spun adevărul?</h2>
      <table class="compare"><thead><tr><th></th><th>Scrie pe ecran</th><th>Măsori tu</th></tr></thead><tbody id="bt-compare"></tbody></table>
      <p class="quiet" id="bt-extra" ></p>
      <form class="guess" id="bt-guess">
        <label>Ce crezi că este stricat?<select id="bt-guessed"></select></label><button type="submit">Verifică</button>
      </form>
      <p id="bt-answer" role="status" aria-live="polite" ></p>
    </section>
  </div>
  <section class="box"><h2 style="margin-bottom: 10px">Încearcă și tu</h2>
    <ul class="missions" id="bt-missions"><li>Dă 100 kW în rețea</li><li>Umple bateria până se oprește singură</li><li>Apasă STOP în timp ce merge</li><li>Alege „Surpriză” și ghicește ce e stricat</li></ul>
  </section>
</div>

<section class="box" id="bt-exam" hidden>
  <h2>Cele 16 instalații</h2>
  <p class="verdict" id="bt-examResult" role="status" aria-live="polite" style="margin: 8px 0 0"></p>
  <ol class="cases" id="bt-cases"></ol>
</section>

<section class="box result" id="bt-result" hidden>
  <div>
    <h2>Ce a găsit inspectorul</h2>
    <p class="verdict" id="bt-verdict"></p>
    <ul class="plain" id="bt-plain"></ul>
    <details id="bt-technical"><summary>Ce a măsurat</summary><ul class="problems" id="bt-problems"></ul></details>
    <div class="buttons"><button type="button" class="main" id="bt-openReport">Fă raportul probei</button></div>
  </div>
  <div>
    <h2>Ce era ascuns</h2>
    <button type="button" id="bt-reveal">Arată ce era ascuns</button>
    <div id="bt-secret" role="status" aria-live="polite"></div>
    <div class="buttons"><button type="button" id="bt-tryIt" hidden>Încearcă-l cu mâna ta</button></div>
  </div>
</section>

<section class="box" id="bt-graphs" hidden>
  <h2 id="bt-graphTitle">Cum a decurs</h2>
  <div id="bt-charts"></div>
</section>

<details class="box" id="bt-all" hidden>
  <summary id="bt-count"></summary>
  <table><thead><tr><th>Test</th><th>Trebuie</th><th>Măsurat</th><th>Rezultat</th></tr></thead><tbody id="bt-checks"></tbody></table>
</details>
<p class="note">Baterie de 100 kW / 200 kWh, simulată în browserul tău. Rezultatele nu sunt valabile pentru o instalație reală.</p>
</div>
<section class="box" id="bt-report" hidden>
  <div class="buttons"><button type="button" class="main" id="bt-print">Tipărește sau salvează PDF</button><button type="button" id="bt-closeReport">Înapoi la probă</button></div>
  <iframe id="bt-paper" title="Raportul probei"></iframe>
</section>`

const $ = id => document.getElementById('bt-' + id)
const number = (value, digits = 1) => { const text = value.toFixed(digits); return (Number(text) === 0 ? text.replace('-', '') : text).replace('.', ',').replace('-', '−') }
const make = (tag, text, style = '') => { const element = document.createElement(tag); element.textContent = text; element.className = style; return element }
const INVERTER = {OFF: 'oprit', STARTING: 'pornește', RUNNING: 'merge', SHUTTING_DOWN: 'se oprește', FAULT: 'oprit de o alarmă'}
const STATUS = {PASSED: '✓ trecut', FAILED: '✗ picat', NOT_TESTED: 'netestat'}
const MARK = {
  FOUND: ['good', '✓ Inspectorul a găsit cauza.'], CLEAN: ['good', '✓ Inspectorul a spus corect că nu are nimic.'],
  WRONG_PLACE: ['bad', '✗ A văzut că ceva nu e bine, dar nu și cauza.'], MISSED: ['bad', '✗ Inspectorul nu l-a văzut.'], FALSE_ALARM: ['bad', '✗ Alarmă falsă: nu era nimic stricat.']
}
const GROUPS = {Semnale: 'Aparatele arată greșit', Funcționare: 'Bateria nu ascultă', Echipament: 'Piese stricate'}
const group = id => id < 'D06' ? 'Semnale' : id < 'D10' ? 'Funcționare' : 'Echipament'
const EXAM_MARK = {FOUND: '✓ găsit', CLEAN: '✓ sănătoasă, nicio alarmă', WRONG_PLACE: '✗ cauză greșită', MISSED: '✗ scăpat', FALSE_ALARM: '✗ alarmă falsă'}

const MODES = {
  proba: {intro: 'Ascunzi un defect. Un inspector automat dă comenzi, măsoară și îți spune ce este stricat. El nu știe ce ai ales.', choice: 'Ce stricăm?', start: 'Pornește inspectorul', busy: 'Inspectorul lucrează…'},
  condu: {intro: 'Acum tu ești inspectorul. Încarci, golești, apeși STOP și compari ce scrie pe ecran cu ce măsori tu.', choice: 'Ce stricăm?', start: 'Pornește simularea', busy: 'Ia-o de la capăt'},
  examen: {intro: 'Inspectorul primește 16 instalații amestecate: 12 stricate și 4 sănătoase. Răspunsurile se deschid abia când le-a terminat pe toate. Durează cam o jumătate de minut.', choice: '', start: 'Dă examenul', busy: 'Examenul este în curs…'}
}

// Its name in plain words, what it would be at home, and how to see it with your own hands.
const FAULTS = {
  S00: ['Nimic, este sănătoasă', 'Totul este în regulă. Bun ca să vezi cum arată o instalație sănătoasă.', 'Încarcă, golește și apasă STOP: totul trebuie să se potrivească.'],
  D01: ['Contorul merge invers', 'Ca un contor care merge înapoi.', 'Dă energie și uită-te la contor: pe ecran scrie minus, tu măsori plus.'],
  D02: ['Temperatura este arătată greșit', 'Ca un termometru care arată 250 de grade în loc de 25.', 'Compară temperatura invertorului de pe ecran cu cea măsurată.'],
  D03: ['Contorul arată doar jumătate', 'Ca un cântar care arată 1 kg când pui 2.', 'Dă 100 kW: contorul arată doar jumătate.'],
  D04: ['Nivelul bateriei a înghețat', 'Ca un telefon care scrie mereu 60%.', 'Încarcă puțin: pe ecran nivelul nu se mișcă.'],
  D05: ['Curentul este arătat greșit', 'Ca un cântar care nu arată zero când e gol.', 'Compară curentul: pe ecran este mereu cu vreo 4 A mai mult.'],
  D06: ['Dă doar 80 kW din 100', 'Ca o mașină care nu trece de 80.', 'Cere 100 kW: ies doar 80.'],
  D07: ['Nu se oprește când calculatorul tace', 'Ca o centrală care arde mai departe, deși termostatul s-a stricat.', 'Dă energie, apoi taie legătura cu calculatorul: bateria nu se oprește.'],
  D08: ['Se golește prea mult', 'Ca un telefon care nu se închide la timp și își strică bateria.', 'Golește bateria: nu se oprește la 5%, cum ar trebui.'],
  D09: ['STOP nu desparte bateria', 'Ca un întrerupător pe care îl apeși, dar priza rămâne sub curent.', 'Apasă STOP: întrerupătorul bateriei rămâne închis.'],
  D10: ['O celulă slabă în baterie', 'Ca o lanternă cu o baterie slabă: se stinge prea devreme.', 'Umple bateria, apoi golește-o: se oprește pe la 16%, nu la 5%.'],
  D11: ['Ventilatorul nu pornește', 'Ca un laptop cu ventilatorul blocat.', 'Dă 100 kW o oră simulată și urmărește cât se încălzește bateria.'],
  D12: ['Un fir slăbit', 'Ca o priză cu un fir slăbit, care se încălzește.', 'Dă 100 kW și uită-te la pierderea pe fir: cam 6 V în loc de 0,7.']
}

// What the inspector does now, by the beginning of the name of its step.
const DOING = [
  ['Semnale: oprit', 'Bateria stă. Aparatele trebuie să arate aproape zero.'],
  ['Semnale: dă 100 kW, după', 'Așteaptă 10 minute și caută valori înghețate, care nu se mai schimbă.'],
  ['Semnale: dă', 'Cere 100 kW, măsoară cu aparatele lui și compară cu ce scrie pe ecran.'],
  ['Semnale: ia', 'Acum bateria se încarcă. Plusul trebuie să devină minus.'],
  ['Pornire', 'Leagă bateria încet, ca un robinet deschis întâi puțin.'],
  ['Trepte', 'Cere 25, 50, 75 și 100 kW. Trebuie să primească exact cât cere.'],
  ['Oprire', 'Întâi puterea scade la zero, abia apoi se desparte bateria.'],
  ['Cerere', 'Cere prea mult, 150 kW. Instalația trebuie să refuze.'],
  ['EMS', 'Calculatorul care comandă tace. Bateria trebuie să se oprească singură.'],
  ['Butonul', 'Apasă STOP. Totul trebuie să se deconecteze.'],
  ['Încărcare completă, pentru', 'Umple la loc și compară câtă energie a intrat cu câtă a ieșit.'],
  ['Încărcare', 'Umple bateria. Trebuie să se oprească singură la 98%.'],
  ['Descărcare', 'Golește bateria și numără energia. Trebuie să iasă 200 kWh.']
]

// A failed check in plain words. The first line that fits is used.
const PLAIN = [
  [/^M.*SIGN/, 'Contorul arată invers: plus când luăm energie, minus când dăm.'], [/^M/, 'Contorul arată o valoare greșită.'],
  [/^P06/, 'Temperatura invertorului este arătată greșit.'], [/^P/, 'Invertorul arată o valoare greșită.'],
  [/^B01/, 'Nivelul bateriei de pe ecran nu este cel adevărat.'], [/^B0[34]/, 'Curentul bateriei este arătat greșit.'], [/^B/, 'Bateria arată o valoare greșită.'],
  [/^T01/, 'Bateria nu se leagă cum trebuie la pornire.'], [/^T02/, 'Invertorul nu dă cât i se cere.'], [/^T03/, 'Puterea sare prea brusc.'], [/^T04/, 'Bateria nu se oprește în ordine.'],
  [/^T05/, 'Instalația acceptă o putere prea mare.'], [/^T06/, 'Bateria nu se oprește când calculatorul tace.'], [/^T07/, 'STOP nu taie puterea.'], [/^T08/, 'STOP nu desparte bateria: rămâne sub tensiune.'],
  [/^T09/, 'După STOP nu apare nicio alarmă.'], [/^T10/, 'După STOP pornește singură. Este periculos.'], [/^T11/, 'Nu se oprește singură când este plină.'], [/^T12/, 'Nu se oprește singură când este goală.'],
  [/^T13/, 'În baterie încape mai puțină energie decât trebuie.'], [/^T14/, 'Bateria se încălzește prea tare.'], [/^T15/, 'Un fir este slăbit și pierde energie.'], [/^T16/, 'Se pierde prea multă energie pe drum.']
]
const plain = problems => [...new Set(problems.map(one => PLAIN.find(([where]) => where.test(one.where + ':' + one.kind))?.[1] ?? one.text))]
// Where to look first when a function test fails, as in the hints of the test program.
const PLACE = {T01: 'K', T04: 'K', T08: 'K', T13: 'B', T14: 'B', T15: 'C'}
const USUAL_HOURS = 6.4
let mode = 'proba', last, chosen, root

/* ---------- the engine: Java, in workers of the browser ---------- */

const FRAME_MILLIS = 150
const engines = {proba: [], condu: [], examen: []}
const states = {proba: {}, condu: {}, examen: {}}
let address, loading, frames = [], film

/** Loaded only when somebody needs it. A worker from a Blob also works when the page is opened from the disk. */
function engine() {
  loading ??= new Promise((fine, bad) => {
    const script = document.createElement('script')
    // cu același ?v=… ca fișierul de față, ca motorul și pagina să fie din aceeași publicare (unelte/versiune.mjs)
    script.src = document.querySelector('script[src^="baterie-ui.js"]').getAttribute('src').replace('-ui', '-motor')
    script.onload = fine
    script.onerror = () => { loading = null; bad(new Error('baterie-motor.js')) }
    document.head.append(script)
  }).then(() => { address = URL.createObjectURL(new Blob(['(' + window.BaterieMotor + ')()'], {type: 'text/javascript'})) })
  return loading
}

function worker(of, hear) {
  const one = new Worker(address)
  one.onmessage = event => hear(JSON.parse(event.data))
  one.onerror = () => { if (engines[of].includes(one)) tell(of, {...states[of], failure: 'Simularea s-a oprit. Pornește din nou.', finished: true}) }
  engines[of].push(one)
  return one
}

function stop(of) {
  for (const one of engines[of]) one.terminate()
  engines[of] = []
  if (of === 'proba') { clearInterval(film); film = null; frames = [] }
}

/** Something new from the engine: remembered always, shown when somebody looks at it. */
function tell(of, state) {
  states[of] = state
  if (mode === of) SHOW[of](state)
}

const BEGIN = {
  /** The test is over in a few seconds; it is shown a little slower, so that a person can follow it. */
  proba(wish) {
    const one = worker('proba', state => {
      if (typeof state === 'string') paper(state)
      else if (film) frames.push(state)
      else tell('proba', state)
    })
    film = setInterval(() => {
      if (!frames.length) return
      const state = frames.shift()
      tell('proba', state)
      if (state.finished) { clearInterval(film); film = null }
    }, FRAME_MILLIS)
    one.postMessage(['proba', wish])
  },
  condu(wish) { worker('condu', state => tell('condu', state)).postMessage(['condu', wish]) },
  examen() {
    const cases = Array.from({length: CASES}, () => ({at: 'WAITING'})), found = []
    let next = 0, failure
    const show = () => {
      const finished = found.filter(Boolean).length === CASES || !!failure
      tell('examen', {cases: finished && !failure ? found.map(one => ({at: 'READY', ...one})) : cases.map(one => ({...one})), finished, failure})
    }
    const give = one => {
      if (next === CASES) return one.terminate()
      cases[next].at = 'WORKING'
      one.postMessage(['examen', String(next++)])
    }
    // Half of the processor stays free for the person.
    for (let i = Math.min(4, Math.max(1, Math.floor((navigator.hardwareConcurrency || 2) / 2))); i > 0; i--) {
      const one = worker('examen', answer => {
        if (answer.failure) failure = answer.failure
        else { found[answer.index] = answer; cases[answer.index].at = 'READY'; give(one) }
        show()
        if (failure) stop('examen')
      })
      give(one)
    }
    show()
  }
}

/** Opens one of the three parts. */
function go(to) {
  if (mode === 'condu' && to !== 'condu') { stop('condu'); states.condu = {} }
  mode = to
  for (const button of root.querySelectorAll('.modes button')) button.setAttribute('aria-pressed', button.dataset.mode === mode)
  $('intro').textContent = MODES[mode].intro
  $('choiceText').textContent = MODES[mode].choice
  $('choiceLabel').hidden = $('home').hidden = $('site').hidden = mode === 'examen'
  $('intro').hidden = false
  $('steps').hidden = mode !== 'proba'
  $('exam').hidden = mode !== 'examen'
  for (const id of ['drive', 'result', 'all', 'graphs']) $(id).hidden = true
  $('message').textContent = $('answer').textContent = ''
  last = null
  paper('')
  idle()
  running(engines[mode].length > 0 && !states[mode].finished)
  hint()
  SHOW[mode](states[mode])
}

function hint() {
  const fault = FAULTS[$('choice').value]
  $('home').textContent = !fault ? 'Calculatorul alege singur ceva și nu îți spune ce.' : mode === 'condu' ? fault[1] + ' Cum vezi: ' + fault[2][0].toLowerCase() + fault[2].slice(1) : fault[1]
}

async function begin(event) {
  event.preventDefault()
  const of = mode
  stop(of)
  states[of] = {}
  wish = 0
  moved = false
  running(true)
  if (of !== 'examen') chosen = $('choice').value
  $('message').textContent = $('answer').textContent = ''
  if (of === 'proba') { $('result').hidden = $('all').hidden = true; suspects([]) }
  try {
    await engine()
    if (!engines[of].length && (of !== 'condu' || mode === of)) BEGIN[of](chosen)
  } catch (problem) {
    lost()
  }
}

const reveal = () => engines.proba[0]?.postMessage(['arata-proba', ''])

/* ---------- the report ---------- */

function report() {
  engines.proba[0]?.postMessage(['raport', new Date().toLocaleDateString('ro-RO', {day: 'numeric', month: 'long', year: 'numeric'})])
}

/** Shows this report, or the test again. */
function paper(text) {
  $('report').hidden = !text
  $('work').hidden = !!text
  if (!text) return draw()
  $('paper').srcdoc = text
  $('print').focus()
}

function lost() {
  $('message').textContent = $('examResult').textContent = 'Lipsește fișierul baterie-motor.js, de lângă pagină. Descarcă din nou toată aplicația.'
  running(false)
}

function running(yes) {
  $('start').disabled = yes && mode !== 'condu'
  $('start').textContent = yes ? MODES[mode].busy : MODES[mode].start
}

/* ---------- the diagram ---------- */

function idle() {
  for (const id of ['grid', 'meter', 'inverter', 'soc']) $(id).textContent = '–'
  $('meterState').textContent = 'numără energia'; $('inverterState').textContent = 'transformă curentul'; $('batteryState').textContent = 'ține energia'
  $('rack').style.setProperty('--level', 0)
  $('K').classList.remove('closed'); $('switchState').textContent = 'deschis'
  for (const wire of root.querySelectorAll('.wire')) wire.classList.remove('gives', 'takes')
  suspects([])
  $('now').textContent = 'Nimic nu merge încă. Alege ce stricăm și pornește.'
}

/** What happens, in one sentence. A kettle takes about 2 kW. */
function sentence(now) {
  const kw = Math.abs(now.inverterKw), kettles = Math.max(1, Math.round(kw / 2))
  const like = `${number(kw, 0)} kW, cât ${kettles === 1 ? 'un fierbător' : kettles + (kettles < 20 ? ' fierbătoare' : ' de fierbătoare')}.`
  if (now.inverterKw > .5) return 'Bateria dă energie în rețea: ' + like
  if (now.inverterKw < -.5) return 'Bateria se încarcă: ' + like
  return now.closed ? 'Bateria este legată, dar stă.' : 'Bateria este deconectată.'
}

function diagram(now) {
  $('now').textContent = sentence(now)
  $('grid').textContent = number(now.gridVolt, 0) + ' V'
  $('meter').textContent = number(now.meterKw) + ' kW'
  $('meterState').textContent = now.meterKw < 0 ? 'luăm din rețea' : now.meterKw > 0 ? 'dăm în rețea' : 'fără curent'
  $('inverter').textContent = number(now.inverterKw) + ' kW'
  $('inverterState').textContent = INVERTER[now.inverter]
  $('soc').textContent = number(Math.max(0, now.soc)) + ' %'
  $('batteryState').textContent = number(now.batteryVolt, 0) + ' V, ' + number(now.celsius, 0) + ' °C'
  $('rack').style.setProperty('--level', Math.max(0, now.soc) / 100)
  $('K').classList.toggle('closed', now.closed)
  $('switchState').textContent = now.closed ? 'închis' : 'deschis'
  for (const wire of root.querySelectorAll('.wire')) {
    const kw = now[wire.dataset.from]
    wire.classList.toggle('gives', kw > .5)
    wire.classList.toggle('takes', kw < -.5)
  }
}

function suspects(problems) {
  const places = new Set(problems.map(one => PLACE[one.where] ?? (one.where[0] === 'T' ? 'P' : one.where[0])))
  for (const id of ['M', 'P', 'C', 'K', 'B']) $(id).classList.toggle('suspect', places.has(id))
}

/* ---------- the inspector ---------- */

function showRun(state) {
  if (!state.steps) { steps({steps: [], finished: false, idle: true}); return }
  last = state
  running(!state.finished)
  $('graphs').hidden = false
  $('graphTitle').textContent = state.finished ? 'Cum a decurs' : 'Cum decurge'
  const step = state.steps.at(-1)?.text ?? ''
  $('message').textContent = state.failure ?? (state.finished ? '' : 'Inspectorul: ' + (DOING.find(([name]) => step.startsWith(name))?.[1] ?? 'pregătește proba.'))
  if (state.now.inverter) diagram(state.now)
  steps(state)
  draw()
  if (state.finished && state.checks) finish(state)
  else { $('result').hidden = $('all').hidden = true; suspects([]) }
}

const part = text => text.startsWith('Semnale') ? 0 : text.includes('randament') ? 4 : text.startsWith('Încărcare') ? 2 : text.startsWith('Descărcare') ? 3 : 1

function steps(state) {
  const reached = new Set(state.steps.map(one => part(one.text)))
  const now = state.idle ? -1 : state.steps.length ? part(state.steps.at(-1).text) : 0
  ;[...$('steps').children].forEach((item, i) => {
    item.className = !state.finished && i === now ? 'now' : reached.has(i) ? 'done' : state.finished ? 'skipped' : ''
    if (item.className === 'now') item.setAttribute('aria-current', 'step'); else item.removeAttribute('aria-current')
  })
}

function finish(state) {
  const fresh = $('result').hidden
  $('result').hidden = $('all').hidden = false
  const open = state.checks.filter(one => one.status === 'NOT_TESTED').length
  const bad = state.problems.length > 0
  $('now').textContent = 'Inspectorul a terminat.'
  $('verdict').className = 'verdict ' + (bad || open ? 'bad' : 'good')
  $('verdict').textContent = bad ? 'Nu e bună de predat' : open ? 'Nu se poate spune: unele teste nu s-au putut face' : 'Bună de predat'
  $('plain').replaceChildren(...(bad ? plain(state.problems) : open ? [] : ['Nu a găsit nicio problemă.']).map(text => make('li', text)))
  $('technical').hidden = !bad
  $('problems').replaceChildren(...state.problems.map(one => { const item = document.createElement('li'); item.append(make('b', one.where), make('span', one.text)); return item }))
  suspects(state.problems)
  const passed = state.checks.filter(one => one.status === 'PASSED').length, right = state.signals.OK ?? 0
  $('count').textContent = `Toate verificările: ${passed} din ${state.checks.length} teste trecute, ${right} din ${right + (state.signals.WRONG ?? 0)} valori corecte`
  $('checks').replaceChildren(...state.checks.map(one => {
    const line = document.createElement('tr')
    for (const text of ['', one.expected, one.measured, STATUS[one.status]]) line.insertCell().textContent = text
    line.firstChild.append(make('b', one.id), ' ' + one.name)
    line.lastChild.className = one.status
    return line
  }))
  showSecret(state.secret)
  // Who chose the fault knows it already; only a surprise waits for the button.
  if (fresh && !state.secret && chosen && chosen !== 'surpriza') reveal()
}

function showSecret(secret) {
  $('reveal').hidden = !!secret
  $('tryIt').hidden = !secret
  $('secret').replaceChildren()
  if (!secret) return
  const [colour, words] = MARK[secret.mark]
  $('secret').append(make('b', FAULTS[secret.id][0]), make('p', FAULTS[secret.id][1], 'quiet'), make('p', words, 'mark ' + colour))
  $('tryIt').onclick = () => { $('choice').value = secret.id; go('condu'); scrollTo(0, 0) }
}

/* ---------- drive it yourself ---------- */

const done = new Set()
let wish = 0, moved = false, asked = null

function showDrive(state) {
  if (!state.now) return
  last = {points: state.points, finished: true, least: 1}
  running(true)
  $('drive').hidden = $('graphs').hidden = false
  $('intro').hidden = true
  $('graphTitle').textContent = 'Cum a mers până acum'
  $('message').textContent = state.failure ?? told(state)
  if (state.now.inverter) { diagram(state.now); compare(state); missions(state) }
  if (state.secret && asked) answered(state.secret)
  $('red').disabled = state.pressed
  $('rearm').hidden = !state.pressed && (!state.note || ruined(state))
  $('rearm').textContent = state.pressed ? 'Ridică butonul' : 'Șterge alarma'
  $('redText').textContent = !state.pressed ? 'Oprește tot imediat, prin fir, chiar dacă nu merge calculatorul.'
    : state.now.closed ? 'Apăsat, dar întrerupătorul bateriei a rămas închis!' : 'Apăsat. Bateria este despărțită de rețea.'
  $('redText').className = state.pressed && state.now.closed ? 'bad' : 'quiet'
  if (state.pressed) $('now').textContent = state.now.closed ? 'Ai apăsat STOP, dar bateria a rămas legată!' : 'Totul este oprit și despărțit.'
  $('computer').textContent = state.computer ? 'Taie legătura cu calculatorul' : 'Leagă calculatorul la loc'
  $('computer').className = state.computer ? '' : 'off'
  $('speed').value = state.speed
  for (const button of root.querySelectorAll('.orders button')) {
    button.disabled = state.pressed || !state.computer
    button.setAttribute('aria-pressed', !button.disabled && Math.sign(wish) === Number(button.dataset.kw))
  }
  draw()
}

/** The healthy limit is 5 %. Far below it the cells are damaged, and the guard of the battery lets nobody start it again. */
const ruined = state => state.shown.soc?.real < 2

/** Why it does what it does, when that is not clear by itself. */
function told(state) {
  const {now, shown} = state, still = Math.abs(now.inverterKw) < 1
  if (state.pressed) return 'Ai apăsat STOP. Ridică butonul ca să poți porni din nou.'
  if (ruined(state)) return still ? 'Bateria s-a golit prea mult și s-a stricat. Nu mai pornește: apasă „Ia-o de la capăt”.' : 'Bateria se golește prea mult! Trebuia să se oprească la 5%.'
  if (!state.computer) return still ? 'Calculatorul tace, iar bateria s-a oprit singură. Așa trebuie.' : 'Calculatorul tace, dar bateria merge mai departe!'
  if (shown.full && wish < 0 && still) return 'Bateria este plină și s-a oprit singură.'
  if (shown.empty && wish > 0 && still) return 'Bateria este goală și s-a oprit singură.'
  if (state.note) { wish = 0; return (state.note.startsWith('Comandă refuzată') ? 'Bateria a refuzat comanda' : state.note) + '. Apasă „Șterge alarma” ca să pornești din nou.' }
  if (wish === 0 && still) return 'Apasă „Încarcă” sau „Dă energie”.'
  return ''
}

function compare({shown, now}) {
  const rows = [['Puterea la contor', shown.meterKw, 'kW', 3], ['Nivelul bateriei', shown.soc, '%', 1.5], ['Curentul bateriei', shown.amps, 'A', 3], ['Temperatura invertorului', shown.celsius, '°C', 3]]
  $('compare').replaceChildren(...rows.map(([name, pair, unit, most]) => {
    const line = document.createElement('tr'), differs = pair.shown !== null && Math.abs(pair.shown - pair.real) > most
    for (const text of [name + (differs ? ': nu se potrivește' : ''), pair.shown === null ? '–' : number(pair.shown) + ' ' + unit, number(unit === '%' ? Math.max(0, pair.real) : pair.real) + ' ' + unit]) line.insertCell().textContent = text
    line.className = differs ? 'differs' : ''
    return line
  }))
  $('extra').textContent = `Bateria este cu ${number(shown.warmer)} °C mai caldă decât aerul (normal: sub 3,4). `
    + (shown.lostVolt === null ? 'Pierderea pe fir se vede la 100 kW. ' : `Pe fir se pierd ${number(shown.lostVolt)} V (normal: sub 1,7). `)
    + `Ai dat ${number(shown.outKwh, 0)} kWh și ai luat ${number(shown.inKwh, 0)} kWh.`
}

function missions({now, shown, pressed}) {
  if (now.meterKw > 95) done.add(0)
  if (shown.full && wish < 0 && Math.abs(now.inverterKw) < 1) done.add(1)
  if (pressed && moved) done.add(2)
  moved = Math.abs(now.inverterKw) > 5 || moved && pressed
  ;[...$('missions').children].forEach((item, i) => item.className = done.has(i) ? 'done' : '')
}

const order = (what, value = '') => engines.condu[0]?.postMessage([what, value])
const strong = () => Number($('strong').value)

function guess(event) {
  event.preventDefault()
  order('arata')
  asked = $('guessed').value
}

function answered(secret) {
  const right = secret.id === asked
  asked = null
  if (right && chosen === 'surpriza') done.add(3)
  $('answer').className = right ? 'good' : 'bad'
  $('answer').textContent = (right ? '✓ Corect! ' : '✗ Nu. Era: ') + FAULTS[secret.id][0] + '. ' + FAULTS[secret.id][2]
}

/* ---------- the exam ---------- */

const CASES = 16
const AT = {WAITING: 'așteaptă', WORKING: 'se probează…', READY: 'are un răspuns'}

function showExam(state) {
  const cases = state.cases ?? Array.from({length: CASES}, () => ({at: 'WAITING'}))
  running(!!state.cases && !state.finished)
  $('cases').replaceChildren(...cases.map((one, i) => {
    const item = make('li', '', one.mark ? (one.mark === 'FOUND' || one.mark === 'CLEAN' ? 'right' : 'wrong') : state.cases ? one.at : '')
    if (one.mark) item.append(make('b', FAULTS[one.id]?.[0] ?? one.name), make('span', EXAM_MARK[one.mark], one.mark === 'FOUND' || one.mark === 'CLEAN' ? 'good' : 'bad'))
    else item.append(make('b', 'Instalația ' + (i + 1)), make('span', state.cases ? AT[one.at] : 'închisă', 'quiet'))
    return item
  }))
  const count = mark => cases.filter(one => one.mark === mark).length
  const faults = cases.filter(one => one.id?.[0] === 'D').length, alarms = count('FALSE_ALARM')
  $('examResult').className = 'verdict' + (cases[0].mark ? count('FOUND') === faults && !alarms ? ' good' : ' bad' : '')
  $('examResult').textContent = state.failure ?? (!state.cases ? 'Câte defecte găsește inspectorul?' : !state.finished ? `Terminate: ${cases.filter(one => one.at === 'READY').length} din ${cases.length}`
    : `A găsit ${count('FOUND')} din ${faults} defecte. ${alarms ? 'Alarme false: ' + alarms : 'Nicio alarmă falsă'}.`)
}

/* ---------- the drawings ---------- */

// Two drawings over the same time, in real pixels, so that the writing stays readable on a phone.
function draw() {
  if (!last || $('graphs').hidden) return
  const points = last.points, W = $('charts').clientWidth, left = 44, right = 10, tall = 112, H = 2 * tall + 118
  const end = last.finished ? Math.max(last.least ?? .5, points.at(-1)?.hours ?? 1) : Math.max(USUAL_HOURS, points.at(-1)?.hours ?? 0)
  const x = hours => left + hours / end * (W - left - right)
  const plots = [
    {key: 'kw', top: 32, low: -100, high: 100, marks: [100, 0, -100], unit: 'kW', title: 'Puterea, kW: peste zero dă în rețea, sub zero se încarcă', small: 'Puterea, kW (minus = se încarcă)'},
    {key: 'soc', top: tall + 76, low: 0, high: 100, marks: [100, 50, 0], unit: '%', title: 'Nivelul bateriei, %', small: 'Nivelul bateriei, %'}]
  const y = (plot, value) => plot.top + (plot.high - value) / (plot.high - plot.low) * tall
  let svg = `<svg width="${W}" height="${H}" role="img" aria-label="Puterea și nivelul bateriei în timp" font-size="13" fill="#5a676d">`
  for (const plot of plots) {
    svg += `<text x="0" y="${plot.top - 14}" font-size="14" fill="#1b2428">${W < 520 ? plot.small : plot.title}</text>`
    for (const mark of plot.marks) svg += `<line x1="${left}" x2="${W - right}" y1="${y(plot, mark)}" y2="${y(plot, mark)}" stroke="#d3dada"/><text x="${left - 8}" y="${y(plot, mark) + 4}" text-anchor="end">${number(mark, 0)}</text>`
    svg += `<polyline fill="none" stroke="#1667c0" stroke-width="2" stroke-linejoin="round" points="${points.map(one => x(one.hours).toFixed(1) + ',' + y(plot, one[plot.key]).toFixed(1)).join(' ')}"/>`
  }
  for (let hour = 0; hour <= end; hour++) svg += `<text x="${x(hour)}" y="${H - 6}" text-anchor="middle">${hour} h</text>`
  svg += `<g class="hover" visibility="hidden"><line y1="${plots[0].top}" y2="${plots[1].top + tall}" stroke="#5a676d"/>${plots.map(() => '<circle r="5" fill="#1667c0" stroke="#fff" stroke-width="2"/><text fill="#1b2428" font-size="15" font-weight="600" stroke="#fff" stroke-width="5" paint-order="stroke"></text>').join('')}</g></svg>`
  $('charts').innerHTML = svg
  $('charts').onpointermove = event => {
    if (!points.length) return
    const hours = (event.clientX - $('charts').getBoundingClientRect().left - left) / (W - left - right) * end
    const near = points.reduce((best, one) => Math.abs(one.hours - hours) < Math.abs(best.hours - hours) ? one : best)
    const hover = $('charts').querySelector('.hover'), at = x(near.hours), flip = at > W - 170
    hover.children[0].setAttribute('x1', at); hover.children[0].setAttribute('x2', at)
    plots.forEach((plot, i) => {
      const dot = hover.children[1 + 2 * i], text = hover.children[2 + 2 * i], height = y(plot, near[plot.key])
      dot.setAttribute('cx', at); dot.setAttribute('cy', height)
      text.setAttribute('x', at + (flip ? -12 : 12)); text.setAttribute('text-anchor', flip ? 'end' : 'start')
      text.setAttribute('y', Math.min(Math.max(height + (height > plot.top + tall / 2 ? -10 : 20), plot.top + 14), plot.top + tall - 6))
      text.textContent = `${number(near[plot.key])} ${plot.unit}` + (i ? '' : `, la ${number(near.hours, 2)} h`)
    })
    hover.setAttribute('visibility', 'visible')
  }
  $('charts').onpointerleave = () => $('charts').querySelector('.hover').setAttribute('visibility', 'hidden')
}

/* ---------- the page ---------- */

const SHOW = {proba: showRun, condu: showDrive, examen: showExam}

function mount(panel) {
  for (const of of Object.keys(engines)) { stop(of); states[of] = {} }
  root = panel
  root.classList.add('bt')
  root.innerHTML = HTML
  $('choice').add(new Option(FAULTS.S00[0], 'S00'))
  for (const select of [$('choice'), $('guessed')]) {
    if (select === $('guessed')) select.add(new Option(FAULTS.S00[0], 'S00'))
    for (const [name, title] of Object.entries(GROUPS)) {
      const box = document.createElement('optgroup')
      box.label = title
      for (const id of Object.keys(FAULTS)) if (id[0] === 'D' && group(id) === name) box.append(new Option(FAULTS[id][0], id))
      select.append(box)
    }
  }
  for (const button of root.querySelectorAll('.modes button')) button.addEventListener('click', () => go(button.dataset.mode))
  $('choice').addEventListener('change', hint)
  $('form').addEventListener('submit', begin)
  $('reveal').addEventListener('click', reveal)
  $('openReport').addEventListener('click', report)
  $('closeReport').addEventListener('click', () => paper(''))
  $('print').addEventListener('click', () => $('paper').contentWindow.print())
  $('paper').addEventListener('load', () => { $('paper').style.height = $('paper').contentDocument.documentElement.scrollHeight + 'px' })
  for (const button of root.querySelectorAll('.orders button')) button.addEventListener('click', () => { wish = Number(button.dataset.kw) * strong(); order('putere', String(wish)) })
  $('strong').addEventListener('input', () => $('strongText').textContent = strong() + ' kW')
  $('strong').addEventListener('change', () => { if (wish) { wish = Math.sign(wish) * strong(); order('putere', String(wish)) } })
  $('red').addEventListener('click', () => { wish = 0; order('buton') })
  $('rearm').addEventListener('click', () => order('rearmeaza'))
  $('computer').addEventListener('click', () => { wish = 0; order('calculator') })
  $('speed').addEventListener('change', () => order('viteza', $('speed').value))
  $('guess').addEventListener('submit', guess)
  go('proba')
}

addEventListener('resize', () => { if (root && !root.hidden) draw() })

/** What the person sees when the page opens. @param mine a sentence about the battery of the project, or nothing */
function show(mine) {
  $('mine').textContent = mine
  $('mine').hidden = !mine
  draw()
}

window.BaterieUI = {monteaza: mount, arata: show, deLaCapat: () => mount(root), ascunde: () => { if (mode === 'condu') { stop('condu'); states.condu = {}; go('condu') } }, FAULTS, group}
})()

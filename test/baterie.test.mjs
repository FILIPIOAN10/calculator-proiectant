import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import vm from 'node:vm';
import { Worker } from 'node:worker_threads';

/* Motorul e Java tradus: aici se vede dacă fișierul din aplicație e întreg și găsește tot ce găsea în Java. */
const citeste = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const MOTOR = `const { parentPort } = require('node:worker_threads');
globalThis.window = {};
globalThis.self = { postMessage: text => parentPort.postMessage(text) };
(0, eval)(require('node:fs').readFileSync(${JSON.stringify(decodeURIComponent(new URL('../baterie-motor.js', import.meta.url).pathname).replace(/^\/(\w:)/, '$1'))}, 'utf8'));
(0, eval)('(' + window.BaterieMotor + ')()');   // la fel ca în pagină
parentPort.on('message', data => self.onmessage({ data }));`;

function motor() {
  const w = new Worker(MOTOR, { eval: true });
  return {
    gata: () => w.terminate(),
    intreaba: (ce, val = '', pana = () => true) => new Promise((bine, rau) => {
      w.once('error', rau);
      const auzi = text => { const r = JSON.parse(text); if (!pana(r)) return; w.off('message', auzi); w.off('error', rau); bine(r); };
      w.on('message', auzi);
      w.postMessage([ce, val]);
    })
  };
}

test('examenul: 12 defecte găsite din 12 și nicio alarmă falsă la 4 instalații sănătoase', async () => {
  const note = {};
  let urm = 0;
  await Promise.all(Array.from({ length: Math.min(8, Math.max(2, availableParallelism() >> 1)) }, async () => {
    const m = motor();
    while (urm < 16) { const r = await m.intreaba('examen', String(urm++)); note[r.id] = r.mark; }
    await m.gata();
  }));
  assert.equal(Object.keys(note).length, 16);
  for (const [id, nota] of Object.entries(note)) assert.equal(nota, id[0] === 'D' ? 'FOUND' : 'CLEAN', id);
});

test('proba: întâi rezultatul, apoi răspunsul ascuns și raportul', async () => {
  const m = motor();
  const r = await m.intreaba('proba', 'D12', x => x.finished);
  assert.deepEqual(r.problems.map(p => p.where), ['T15']);
  assert.equal(r.secret, undefined);
  assert.equal((await m.intreaba('arata-proba')).secret.id, 'D12');
  const raport = await m.intreaba('raport', '28 decembrie 2026');
  assert.match(raport, /28 decembrie 2026/);
  assert.match(raport, /T15 Legături de curent continuu/);
  await m.gata();
});

test('condu: bateria ascultă comanda și butonul STOP', async () => {
  const m = motor();
  await m.intreaba('condu', 'S00', x => x.now?.inverter);
  await m.intreaba('viteza', '600');
  await m.intreaba('putere', '100', x => x.now.meterKw > 95);
  const oprit = await m.intreaba('buton', '', x => x.pressed && !x.now.closed);
  assert.ok(Math.abs(oprit.now.inverterKw) < 1);
  await m.gata();
});

test('pagina are cuvinte pentru fiecare defect din motor, în grupa lui', async () => {
  const lume = { window: {}, addEventListener() {} };
  vm.runInNewContext(citeste('baterie-ui.js'), lume);
  const { FAULTS, group } = lume.window.BaterieUI;
  const m = motor();
  const alegeri = await m.intreaba('alegeri');
  await m.gata();
  const defecte = Object.keys(alegeri).filter(id => id[0] === 'D');
  assert.equal(defecte.length, 12);
  for (const id of defecte) {
    assert.equal(FAULTS[id].length, 3, id);
    assert.equal(group(id), alegeri[id].group, id);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cuVersiune, versiune } from '../unelte/versiune.mjs';

const citeste = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('index.html cere fișierele cu versiunea lor de acum', () => {
  const html = citeste('index.html');
  const cerute = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css)[^"]*)"/g)].map(m => m[1]);
  assert.ok(cerute.length >= 14, 'prea puține fișiere găsite în index.html');
  assert.deepEqual(cerute.filter(f => !f.endsWith('?v=' + versiune())), [], 'rulează: node unelte/versiune.mjs');
});

test('versiunea nouă o înlocuiește pe cea veche, fără să se adune', () => {
  assert.equal(cuVersiune('<script src="a-b.js"></script>', '1'), '<script src="a-b.js?v=1"></script>');
  assert.equal(cuVersiune('<link href="a.css?v=1">', '2'), '<link href="a.css?v=2">');
});

test('motorul bateriei se încarcă cu aceeași versiune ca pagina', () => {
  assert.match(citeste('baterie-ui.js'), /script\.src = document\.querySelector\('script\[src\^="baterie-ui\.js"\]'\)\.getAttribute\('src'\)/);
});

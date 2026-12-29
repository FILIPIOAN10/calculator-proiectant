/* Pune în index.html versiunea fișierelor: app.js?v=1a2b3c4d. Fără ea, după o publicare, browserul poate amesteca pagina nouă cu fișiere vechi.
   Înainte de commit, dacă ai schimbat un .js sau un .css:  node unelte/versiune.mjs */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const radacina = new URL('../', import.meta.url);

/** O amprentă din toate fișierele paginii. Rândurile se numără la fel pe Windows și pe Linux. */
export function versiune() {
  const h = createHash('sha256');
  for (const f of readdirSync(radacina).filter(f => /\.(js|css)$/.test(f)).sort()) {
    h.update(f + '\n' + readFileSync(new URL(f, radacina), 'utf8').replace(/\r\n/g, '\n'));
  }
  return h.digest('hex').slice(0, 8);
}

export const cuVersiune = (html, v) => html.replace(/((?:src|href)="[\w-]+\.(?:js|css))(?:\?v=\w*)?"/g, `$1?v=${v}"`);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pagina = new URL('index.html', radacina);
  writeFileSync(pagina, cuVersiune(readFileSync(pagina, 'utf8'), versiune()));
  console.log('index.html: versiunea ' + versiune());
}

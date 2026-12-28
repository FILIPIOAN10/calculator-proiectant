/* Aduce aici bateria simulată din proiectul Java bess-lab, tradusă în JavaScript.
   Întâi, în bess-lab:  mvn -Pweb process-classes
   Apoi, aici:          node unelte/aduce-bateria.mjs ../bess-lab */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const de = process.argv[2] ?? '../bess-lab';
const cod = readFileSync(`${de}/target/web/bess.js`, 'utf8');
const git = (...ce) => execFileSync('git', ['-C', de, ...ce], { encoding: 'utf8' }).trim();
const versiune = git('rev-parse', '--short', 'HEAD') + (git('status', '--porcelain', '--', 'src', 'plant', 'answers', 'sunspec', 'pom.xml') ? ' cu modificări' : '');

// O funcție, nu un fișier de worker: la dublu-click pe index.html browserul nu lasă un worker să citească alt fișier.
writeFileSync('baterie-motor.js', `/* GENERAT, nu se modifică aici. Sursa: https://github.com/FILIPIOAN10/bess-lab (${versiune}), Java tradus cu TeaVM. Licențe: licente/NOTICE.txt */
window.BaterieMotor = function () {
${cod}
main();
};
`);
console.log(`baterie-motor.js: ${Math.round(cod.length / 1024)} KB, din ${versiune}`);

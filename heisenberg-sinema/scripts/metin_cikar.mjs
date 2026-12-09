// Orijinal sunumdan yalnızca metinleri (SLIDES, SRC, erişim notu) çıkarır -> metinler.json
import fs from 'node:fs';
const src = fs.readFileSync(process.argv[2], 'utf8');
const grab = (name) => {
  const i = src.indexOf('const ' + name + '=[');
  let d = 0, j = src.indexOf('[', i);
  for (let k = j; k < src.length; k++) { if (src[k] === '[') d++; else if (src[k] === ']' && --d === 0) return src.slice(j, k + 1); }
};
const SLIDES = Function('return ' + grab('SLIDES'))();
const SRC = Function('return ' + grab('SRC'))();
const access = /Erişim: ([^<]+)<\/em>/.exec(src)[1];
const note = /srcn'\)\.textContent='([^']+)'/.exec(src)[1];
const buttons = [...src.matchAll(/<button class="btn" id="b\d" type="button">([^<]+)<\/button>/g)].map(m => m[1]);
const out = {
  slides: SLIDES.map(s => ({ eb: s.eb, ti: s.ti, lines: s.lines.filter(l => l !== '#btns'), ...(s.hint ? { hint: s.hint } : {}), ...(s.close ? { close: true } : {}) })),
  sources: SRC.map(([title, url]) => ({ title, url, access })),
  sourcesHeading: 'Kaynaklar', sourcesNote: note, closeButtons: buttons,
};
fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
console.log(out.slides.length, 'slayt,', out.slides.reduce((a, s) => a + s.lines.length, 0), 'satır,', out.sources.length, 'kaynak; düğmeler:', buttons.join(' / '), '; not:', note);

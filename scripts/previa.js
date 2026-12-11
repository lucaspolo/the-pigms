// A prévia num arquivo só: junta o CSS e o script do build (vite build --mode previa) dentro do index.html, para publicar
// o jogo como uma página só (sem pasta de assets).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const pasta = 'dist-previa', assets = readdirSync(pasta + '/assets');
let html = readFileSync(pasta + '/index.html', 'utf8');
for (const a of assets){
  const txt = readFileSync(`${pasta}/assets/${a}`, 'utf8');
  if (a.endsWith('.css')) html = html.replace(new RegExp(`<link rel="stylesheet"[^>]*${a.replace('.', '\\.')}">`), () => `<style>${txt}</style>`);
  if (a.endsWith('.js')) html = html.replace(new RegExp(`<script type="module" crossorigin src="[^"]*${a.replace('.', '\\.')}"></script>`), () => `<script type="module">${txt.replace(/<\/script/gi, '<\\/script')}</script>`);
}
writeFileSync(pasta + '/the-pigms.html', html);
console.log('prévia:', pasta + '/the-pigms.html', Math.round(html.length / 1024), 'KB');

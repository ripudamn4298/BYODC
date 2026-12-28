// Rewrites the modulepreload block in index.html from js/main.js's static imports, so a new visitor's
// browser asks for every script at once instead of finding them one import at a time.
// Run after adding, renaming or removing a script:  node tools/modulepreload.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
const root = resolve(dirname(new URL(import.meta.url).pathname), '..');
const seen = new Set(), order = [];
const IMPORT = /(?:^|[;\n])\s*(?:import|export)\s+(?:[^'"`;]*?\sfrom\s+)?['"](\.{1,2}\/[^'"]+)['"]/g;
(function walk(file){
  if (seen.has(file)) return; seen.add(file);
  const src = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const m of src.matchAll(IMPORT)) walk(join(dirname(file), m[1]));
  order.push(file);
})(join(root, 'js/main.js'));
const links = order.filter(f => !f.endsWith('js/main.js')).map(f => `<link rel="modulepreload" href="${relative(root, f)}">`);
const START = '<!-- modulepreload:start (written by tools/modulepreload.mjs) -->', END = '<!-- modulepreload:end -->';
const html = readFileSync(join(root, 'index.html'), 'utf8');
const block = [START, ...links, END].join('\n');
const out = html.includes(START) ? html.replace(new RegExp(`${START.replace(/[()]/g, '\\$&')}[\\s\\S]*?${END}`), block)
  : html.replace('<script type="module" src="js/main.js"></script>', `${block}\n<script type="module" src="js/main.js"></script>`);
if (out === html && !html.includes(START)) throw new Error('could not find the main.js script tag in index.html');
writeFileSync(join(root, 'index.html'), out);
console.log(`${links.length} modules listed in index.html`);

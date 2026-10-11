import fs from 'node:fs';

const file = process.argv[2] || 'tmp-words.ts';
const src = fs.readFileSync(file, 'utf8');
const js = src.replace(/^import type .*$/m, '').replace(/:\s*SeedWord\[\]/g, '');
const arr = (await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(js))).SEED_WORDS;

const errs = [];
const terms = arr.map((w) => w.term);
console.log('total:', arr.length);
if (arr.length !== 180) errs.push('count != 180');

const seen = new Map();
for (const t of terms) seen.set(t, (seen.get(t) || 0) + 1);
for (const [t, c] of seen) if (c > 1) errs.push('dup: ' + t);

const sorted = [...terms].sort();
if (JSON.stringify(sorted) !== JSON.stringify(terms)) {
  for (let i = 0; i < terms.length; i++) if (terms[i] !== sorted[i]) { errs.push(`sort mismatch at ${i}: ${terms[i]} vs ${sorted[i]}`); break; }
}

const tagCount = { cet4: 0, cet6: 0, kaoyan: 0, gaokao: 0, ielts: 0 };
const fields = ['term', 'phonetic', 'pos', 'meaningCn', 'meaningEn', 'example', 'exampleCn', 'tags'];
let minW = 99, maxW = 0;
const badPhon = [];
for (const w of arr) {
  for (const f of fields) if (!w[f] || (Array.isArray(w[f]) ? !w[f].length : !String(w[f]).trim())) errs.push(`${w.term}: empty ${f}`);
  if (Object.keys(w).length !== 8) errs.push(`${w.term}: keys=${Object.keys(w).length}`);
  if (!/^[a-z]+$/.test(w.term)) errs.push(`${w.term}: bad term`);
  if (!/^\/[^/]+\/$/.test(w.phonetic)) badPhon.push(`${w.term} ${w.phonetic}`);
  const wc = w.example.trim().split(/\s+/).length;
  minW = Math.min(minW, wc); maxW = Math.max(maxW, wc);
  if (wc < 8 || wc > 18) errs.push(`${w.term}: example ${wc} words`);
  if (w.tags.length < 1 || w.tags.length > 3) errs.push(`${w.term}: ${w.tags.length} tags`);
  const uniqTags = new Set(w.tags);
  if (uniqTags.size !== w.tags.length) errs.push(`${w.term}: repeated tag`);
  for (const t of w.tags) { if (!(t in tagCount)) errs.push(`${w.term}: bad tag ${t}`); else tagCount[t]++; }
  if (/[\u4e00-\u9fff]/.test(w.meaningEn) || /[\u4e00-\u9fff]/.test(w.example)) errs.push(`${w.term}: CJK in EN field`);
  if (!/[\u4e00-\u9fff]/.test(w.meaningCn)) errs.push(`${w.term}: meaningCn has no CJK`);
  if (!/[\u4e00-\u9fff]/.test(w.exampleCn)) errs.push(`${w.term}: exampleCn has no CJK`);
  if (!/^[a-z]+\./.test(w.pos)) errs.push(`${w.term}: odd pos "${w.pos}"`);
}
console.log('tag counts:', tagCount);
console.log('example words:', minW, '-', maxW);
for (const [k, v] of Object.entries(tagCount)) if (v < 40) errs.push(`tag ${k} only ${v} (<40)`);
if (badPhon.length) console.log('phonetic oddities:', badPhon.join(' | '));
const multiPos = arr.filter((w) => w.pos.includes('; ')).length;
console.log('entries with multi pos:', multiPos);
console.log('first/last:', terms[0], '/', terms[179]);
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'ALL CHECKS PASSED');

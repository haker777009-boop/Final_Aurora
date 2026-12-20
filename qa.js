#!/usr/bin/env node
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const html = read('aurora.html');
const packFile = 'data/hsk3-6.js';
const packCode = read(packFile);
const sandbox = { window: {} };
const errors = [], warnings = [];
const targets = {1:294,2:197,3:487,4:972,5:1547,6:1685};
const requiredFiles = ['index.html','www/index.html','www/data/hsk3-6.js','data/hsk3-6.schema.json','www/data/hsk3-6.schema.json','data/hsk_uz_ru.csv','scripts/import_hsk_dataset.py','.github/workflows/build.yml'];
for (const f of requiredFiles) if (!fs.existsSync(path.join(root,f))) errors.push(`Missing required file: ${f}`);
try { vm.runInNewContext(packCode, sandbox, { timeout: 1000, filename: packFile }); }
catch (e) { errors.push(`HSK data script syntax/runtime: ${e.message}`); }
const packs = sandbox.window.AURORA_HSK_PACKS;
if (!packs || ![1,2,3,4,5,6].every(n => Array.isArray(packs['hsk'+n]))) errors.push('HSK1–6 packs must expose six arrays');
const han = /[\u3400-\u9fff]/;
const pinyin = /[a-züvāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i;
const globalSeen = new Map();
for (let level=1; level<=6; level++) {
  const rows = packs?.['hsk'+level] || [], seen = new Set(), lessonCounts = Array(15).fill(0);
  rows.forEach((w,i) => {
    const at = `HSK${level} entry ${i+1}`;
    if (!w || typeof w !== 'object' || Array.isArray(w)) { errors.push(`${at}: not a plain record`); return; }
    if (typeof w.h !== 'string' || !han.test(w.h) || w.h.length>12) errors.push(`${at}: invalid Hanzi`);
    if (typeof w.p !== 'string' || !w.p.trim() || !pinyin.test(w.p)) errors.push(`${at}: missing/invalid pinyin`);
    if (typeof w.ru !== 'string' || !w.ru.trim()) errors.push(`${at}: missing Russian translation`);
    if (typeof w.uz !== 'string' || !w.uz.trim()) errors.push(`${at}: missing Uzbek translation`);
    const key = `${w.h}|${w.p}`;
    if (seen.has(key)) errors.push(`${at}: duplicate within HSK${level}`);
    if (globalSeen.has(key)) errors.push(`${at}: duplicate also appears in HSK${globalSeen.get(key)}`);
    seen.add(key); globalSeen.set(key, level);
    const lessonList = w.l && w.l['hsk'+level] || [1];
    if (!Array.isArray(lessonList) || !lessonList.length || lessonList.some(x => !Number.isInteger(x) || x<1 || x>15)) errors.push(`${at}: lesson must be 1..15`);
    else lessonList.forEach(x => lessonCounts[x-1]++);
    if (w.example && (!w.example.zh || !w.example.p || !w.example.ru || !w.example.uz)) warnings.push(`${at}: example sentence is incomplete`);
  });
  if (rows.length !== targets[level]) errors.push(`HSK${level}: ${rows.length}/${targets[level]} expected bilingual words.`);
  if (rows.length && lessonCounts.some(x => !x)) warnings.push(`HSK${level}: at least one lesson has no vocabulary.`);
}
if (!html.includes('<script src="./data/hsk3-6.js"></script>')) errors.push('Offline HSK data script is not loaded');
if (!sandbox.window.AURORA_HSK_SOURCE || sandbox.window.AURORA_HSK_SOURCE.license !== 'CC BY 4.0') errors.push('HSK dataset attribution/license metadata missing');
if (!html.includes('function importData(s)') || !html.includes('s.length > 8 * 1024 * 1024')) errors.push('Backup import validation guards missing');
if (!html.includes('function levelDataReady(level)')) errors.push('Level readiness guard missing');
const curriculum = html.match(/const HSK30_LEVELS = \[([\s\S]*?)\n\];/);
if (!curriculum) errors.push('HSK 2025 level thresholds missing');
else for (const [level,count] of Object.entries(targets)) { const re = new RegExp('\\{id:'+level+',add:'+count+',total:'); if (!re.test(curriculum[1])) errors.push(`HSK${level}: readiness threshold does not match imported word count ${count}`); }
if (!html.includes('Все шесть уровней словаря встроены офлайн')) warnings.push('Course overview text may need updating');
if (!html.includes('const GRAMMAR = [') || !html.includes('VW.grammar = grammarPage') || !html.includes('ACT.grammarQuiz') || !html.includes('ACT.grammarAnswer')) errors.push('Grammar learning section or quiz handlers missing');
const grammarBlock = html.match(/const GRAMMAR = \[([\s\S]*?)\n\];/);
if (!grammarBlock) errors.push('Grammar dataset not found');
else { const n = (grammarBlock[1].match(/\{l:\d,t:/g)||[]).length; if (n < 12) errors.push(`Grammar dataset too small: ${n} rules`); if (![1,2,3,4,5,6].every(l => grammarBlock[1].includes(`{l:${l},`))) errors.push('Grammar rules must cover HSK1–6'); }
if (read('index.html') !== html || read('www/index.html') !== html) errors.push('HTML entry points are not synchronized');
if (read('www/data/hsk3-6.js') !== packCode) errors.push('Pack in www is not synchronized with source');
// Parse every inline JavaScript block; external local data script is parsed separately above.
const scripts = [...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
scripts.forEach((m,i) => { try { new vm.Script(m[1], {filename:`inline-script-${i+1}.js`}); } catch(e) { errors.push(`Inline script ${i+1}: ${e.message}`); } });
const workflow = read('.github/workflows/build.yml');
if (!workflow.includes('python3 scripts/import_hsk_dataset.py')) errors.push('Android build does not import the bilingual HSK vocabulary source');
if (!(workflow.indexOf('python3 scripts/import_hsk_dataset.py') < workflow.indexOf('node scripts/qa.js'))) errors.push('HSK import must run before QA');
if (!workflow.includes('node scripts/qa.js')) errors.push('Android build does not run QA gate');
if (!workflow.includes('assembleDebug')) errors.push('Debug APK build step missing');
if (!workflow.includes('27.0.0')) errors.push('Android package version is not 27.0.0');
if (errors.length) { console.error('Aurora QA FAILED'); errors.forEach(x=>console.error('✗ '+x)); process.exit(1); }
console.log('Aurora QA passed.');
console.log(`${scripts.length} inline JavaScript blocks parsed; HSK pack schema and runtime integration checked.`);
warnings.forEach(x=>console.warn('! '+x));

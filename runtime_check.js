'use strict';
const fs=require('fs'),vm=require('vm');
const root=__dirname+'/..';
const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync(root+'/data/hsk3-6.js','utf8'),sandbox,{timeout:3000});
const p=sandbox.window.AURORA_HSK_PACKS;
const expected={1:294,2:197,3:487,4:972,5:1547,6:1685};
const seen=new Set();
for(let n=1;n<=6;n++){
 const rows=p['hsk'+n]; if(rows.length!==expected[n])throw Error(`HSK${n} count ${rows.length}`);
 const lessons=Array(15).fill(0);
 for(const w of rows){
  if(!w.h||!w.p||!w.ru||!w.uz)throw Error(`missing field HSK${n} ${w.h}`);
  const key=w.h+'|'+w.p;if(seen.has(key))throw Error('duplicate '+key);seen.add(key);
  const ls=w.l['hsk'+n];if(!Array.isArray(ls)||ls.length!==1||ls[0]<1||ls[0]>15)throw Error('bad lesson '+key);
  lessons[ls[0]-1]++;
 }
 if(lessons.some(x=>x===0))throw Error(`empty lesson in HSK${n}`);
 console.log(`HSK${n}: ${rows.length} words, lesson sizes ${Math.min(...lessons)}–${Math.max(...lessons)}`);
}
const html=fs.readFileSync(root+'/aurora.html','utf8');
if(!html.includes('window.AURORA_HSK_PACKS')||!html.includes('const HSK30_LEVELS'))throw Error('runtime wiring missing');
const dataScript=html.indexOf('<script src="./data/hsk3-6.js"></script>');
const coreScript=html.indexOf('<script>',dataScript+1);
if(dataScript<0||coreScript<0)throw Error('pack script must load before core');
console.log('Runtime data check passed.');

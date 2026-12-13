'use strict';
const fs=require('node:fs'),path=require('node:path');
const A=require('node:assert/strict'),crypto=require('node:crypto');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/\r\n/g,'\n');
const src=read('stock.json');
A.equal(crypto.createHash('sha256').update(src).digest('hex'),'a713c3bf0d543e97edc5fade992eb555ad8b36d7653431734e0056cfb3f6d8cb');
const steps=JSON.parse(src).nodes.slice(2,5).map(n=>new Function('$input',n.parameters.jsCode));
const blocks=Array.from(read('shopify-inventory-import.md').matchAll(/~~~csv\n([\s\S]*?)\n~~~/g),m=>m[1]);
A.equal(blocks.length,2);
const [requested_csv,observed_csv]=blocks;
function compare(csv) {
 let input=[{json:{requested_csv,observed_csv:csv}}];
 for(const step of steps)input=step({all:()=>input});
 return input.map(r=>r.json);
}
const actual=compare(observed_csv);
A.deepEqual(actual.map(r=>[r.location,r.sku,r.before,r.target,r.observed,r.difference,r.status]),[
 ['Denver','0007',5,0,4,4,'DIVERGED'],['Austin','0007',8,12,8,-4,'UNCHANGED']
]);
A.equal(actual.reduce((s,r)=>s+r.difference,0),0);
const [head,denver,austin]=observed_csv.split('\n');
const flipped=[head,austin,denver].join('\n');
A.deepEqual(compare(flipped).map(r=>r.difference),[4,-4]);
const one=observed_csv.replace('A01,4,','A01,0,');
const both=one.replace('A01,8,','A01,12,');
const repeat=both+'\n'+both.split('\n').at(-1);
A.deepEqual(compare(one).map(r=>r.status),['UNCHANGED','MATCH']);
A.deepEqual(compare(both).map(r=>r.status),['MATCH','MATCH']);
A.deepEqual(compare(repeat).map(r=>r.status),['AMBIGUOUS','MATCH']);
console.log('PASS Two locations, reversed rows, Denver fixed, both fixed, Austin duplicated.');
let demo=[{json:{requested_csv:read('examples/submitted.csv'),observed_csv:read('examples/later.csv')}}];
for(const step of steps)demo=step({all:()=>demo});
const items=demo.map(x=>x.json);
A.equal(items.length,11);
const howMany=states=>items.filter(x=>states.includes(x.status)).length;
A.equal(howMany(['MATCH','NO_CHANGE']),2);
A.equal(howMany(['UNCHANGED','DIVERGED']),4);
A.equal(howMany(['INVALID','MISSING','AMBIGUOUS','NOT_STOCKED']),4);
A.equal(howMany(['NO_REQUEST']),1);
A.deepEqual(items.filter(x=>x.sku==='0009').map(x=>[x.location,x.target,x.observed,x.difference]),[['Denver',6,8,2],['Austin',6,4,-2]]);
for(const [sku,status] of [['0094','MISSING'],['0095','AMBIGUOUS'],['0093','NO_REQUEST']])A.equal(items.find(x=>x.sku===sku)?.status,status);
console.log('PASS 11 records, missing and repeated identities, offset quantities, blank request.');

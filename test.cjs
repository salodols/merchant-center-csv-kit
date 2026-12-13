'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const assert = require('node:assert/strict');
const run = require('./convert.cjs');
const work = fs.mkdtempSync(path.join(os.tmpdir(),'feedkit-'));
const dest = s=>path.join(work,s);
const example = s=>path.join(__dirname,'example-'+s+'.csv');
const csv = (s,txt)=>{fs.writeFileSync(dest(s),txt,{flag:'wx'});return dest(s)};
const read = s=>JSON.parse(fs.readFileSync(dest(s),'utf8'));

try {
  const p=example('previous'),c=example('current');
  assert.equal(run(p,c,dest('pair')).requests,1);
  const a=read('pair/batch-001.json');
  assert.equal(a.previous[2].size,'L');
  assert.equal(a.current[2].size,'M');
  assert.equal(a.current[4].color,undefined);
  assert.throws(()=>run(p,c,dest('pair')),{code:'EEXIST'});
  assert.deepEqual(read('pair/batch-001.json'),a);
  run('-',c,dest('one'));
  assert.deepEqual(read('one/batch-001.json'),{current:a.current});
  const old=csv('prev','id,item_group_id,color\n001,old,Blue\n002,OLD,Red\n09,other,Green');
  const moved=csv('cur','id;item_group_id;option.RAM;note\n001;new;16;Private\n003;new;32;"ignored; field"');
  const summary=run(old,moved,dest('moved'));
  assert.equal(summary.requests,1);
  assert.deepEqual(summary.ignoredColumns,['note']);
  assert.deepEqual(summary.previousOnlyIds,['09']);
  const b=read('moved/batch-001.json');
  assert.equal(b.previous.length,2);
  assert.equal(b.current[0].id,'001');
  assert.equal(b.current[0].variant_option[0].value,'16');
  assert.ok(!JSON.stringify(b).includes('Private'));
  const mode='--changes-only';
  const delta=run(p,c,dest('selected'),mode);
  assert.equal(delta.fullRequests,1);
  assert.equal(delta.selectedCurrent,3);
  assert.deepEqual(read('selected/batch-001.json').current,a.current.slice(0,3));
  assert.equal(run(c,c,dest('none'),mode).requests,0);
  assert.deepEqual(fs.readdirSync(dest('none')),['manifest.json']);
  assert.throws(()=>run('-',c,dest('miss'),mode),/previous/);
  assert.throws(()=>run(p,c,dest('flag'),'--changes'),/Unknown option/);
  assert.ok(!fs.existsSync(dest('miss'))&&!fs.existsSync(dest('flag')));
  const bulk='id\titem_group_id\tsize\n'+Array.from({length:5000},(_,i)=>i+'\t'+Math.floor(i/2)+'\t'+(i%2)).join('\n');
  const all=csv('many',bulk);
  assert.equal(run(all,all,dest('many-out')).requests,34);
  assert.equal(run(all,all,dest('unchanged'),mode).requests,0);
  const oneDiff=csv('one-diff',bulk.replace('\n1\t0\t1\n','\n1\t0\t0\n'));
  const d=run(all,oneDiff,dest('just-one'),mode);
  assert.deepEqual([d.fullRequests,d.requests,d.selectedCurrent,d.skippedUnchanged],[34,1,2,4998]);
  assert.throws(()=>run('-',csv('big',bulk+'\n5001\tother\t1'),dest('big-out')),/5,000/);
  assert.throws(()=>run('-',csv('one-family',bulk.replace(/\t\d+\t/g,'\tOne\t')),dest('oversize')),/family/);
  assert.throws(()=>run('-',csv('bad',Buffer.from([0xc3])),dest('bad-out')));
  assert.ok(!fs.existsSync(dest('bad-out')));
  console.log('PASS: sample, current only, safe writes, moved groups, extra columns, UTF-8, size limits and 5,000 rows.');
} finally {
  if(path.dirname(work)===path.resolve(os.tmpdir()) && path.basename(work).startsWith('feedkit-')) {
    fs.rmSync(work,{recursive:true,force:true});
  }
}

'use strict';
const fs = require('node:fs');
const path = require('node:path');
require('./prepare.js');

function readText(name) {
  const stat = fs.statSync(name);
  if (!stat.isFile() || !stat.size || stat.size > 4194304)
    throw Error('Choose a nonempty regular file of up to 4 MiB.');
  const text = new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(name));
  if(!text.trim() || text.includes('\0')) throw Error('Use UTF-8 text with a header and product rows.');
  return text;
}

function prepare(previous, current, destination, mode) {
  if(mode !== undefined && mode !== '--changes-only') throw Error('Unknown option. Use --changes-only or omit the option.');
  const hasPrevious = previous !== '-';
  const before=hasPrevious ? readText(previous) : '', now=readText(current);
  const scopes=mode ? DriftPrep.plan(before,now) : null;
  const data=scopes ? scopes.changed : DriftPrep.convert(before,now);
  if(!data) throw Error('Changes mode needs a previous export with at least one product.');
  const results = data.batches.map(({previous, current})=>hasPrevious ? {previous, current} : {current});
  const outputs = results.map((batch,i) => {
    const body = JSON.stringify(batch);
    if(Buffer.byteLength(body) > 98304) throw Error('Batch exceeds 96 KiB.');
    return ['batch-'+String(i+1).padStart(3,'0')+'.json',body];
  });
  const manifest = {
    requests: outputs.length, previousCount:data.previousCount, currentCount:data.currentCount,
    ignoredColumns:data.ignoredColumns, previousOnlyIds:data.previousOnlyIds
  };
  if(scopes){
    manifest.scope='changed-families';
    manifest.fullRequests=scopes.full.batches.length;
    manifest.selectedCurrent=data.batches.reduce((n,b)=>n+b.current.length,0);
    manifest.selectedPrevious=data.batches.reduce((n,b)=>n+b.previous.length,0);
    manifest.skippedUnchanged=data.currentCount-manifest.selectedCurrent;
  }
  fs.mkdirSync(destination, {mode:0o700});
  // Write the manifest last. Ignore partial directories missing this file.
  for(const [name,body] of [...outputs,['manifest.json',JSON.stringify(manifest,null,2)]]) {
    fs.writeFileSync(path.join(destination,name),body,{flag:'wx',mode:0o600});
  }
  return manifest;
}

if(require.main === module) {
  try {
    const args = process.argv.slice(2);
    if(args.length<3||args.length>4) throw Error('Usage: node convert.cjs previous.csv current.csv new-folder [--changes-only]');
    const info = prepare(...args);
    if(info.scope) console.log('Changed families only. '+info.selectedCurrent+' current rows selected, '+info.skippedUnchanged+' unchanged current rows skipped.');
    console.log(info.requests + ' batches. ' + info.previousOnlyIds.length + ' excluded IDs. Review manifest.json before use. No network calls.');
  } catch(e) {
    console.error(e.code==='EEXIST' ? 'Destination exists. Select a new folder.' : e.message);
    process.exitCode = 1;
  }
}
module.exports = prepare;

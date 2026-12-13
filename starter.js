(()=>{
'use strict';
const by=id=>document.getElementById(id);
const show=(id,text)=>by(id).textContent=text;
const samplePrevious="id,item_group_id,size,color\nNF-01,NORTE,S,Blue\nNF-02,NORTE,M,Blue\nNF-03,NORTE,L,Blue\nMR-11,MAR,40,Rust\nMR-12,MAR,41,";
const sampleCurrent="id,item_group_id,size,color\nNF-01,NORTE,S,Blue\nNF-02,NORTE,M,Blue\nNF-03,NORTE,M,Blue\nMR-11,MAR,40,Rust\nMR-12,MAR,41,";
const hint=by('state').textContent;
let fixed=false,files=[],runId=0;
by('simulate').onclick=()=>{
 fixed=!fixed;
 document.querySelector('.audit').classList.toggle('fixed',fixed);
 show('flag',fixed?'No duplicates':'1 new duplicate');
 show('m2',fixed?'L':'M');
 show('simulate',fixed?'Show the issue':'Try restoring L');
 const lead=document.createElement('strong');
 lead.textContent=fixed?'Three sizes, three distinct SKUs.':'NF-03 changed from L to M.';
 by('cause').replaceChildren(lead,document.createTextNode(fixed?' The duplicate disappears when NF-03 returns to L. This only changes the example.':' It now matches NF-02. Check the source size before you edit the feed.'));
};
const clean=()=>{
 by('eprel').hidden=true;
 plans=null;changed=false;hasEarlier=false;
 by('fullSet').checked=true;by('changedOnly').disabled=true;by('offer').hidden=true;by('requestBlock').hidden=true;
 for(const id of ['count','rows','before','scopeHelp','budget','forecast','fullStats','changeStats'])show(id,'');
 ++runId;files=[];by('result').hidden=true;by('error').hidden=true;
 by('batch').replaceChildren();show('preview','');show('ignored','');show('unmatched','');
 show('state',hint);show('error','');
};
const clear=(reset=false)=>{
 if(reset===true)by('runs').value='30';
 clean();by('previous').value='';by('current').value='';
};
by('clear').onclick=()=>clear(true);
['previous','current'].forEach(id=>by(id).onchange=clean);
const render=()=>{
 const body=files[+by('batch').value];if(!body)return;
 show('preview',JSON.stringify(body,null,2));
};
by('batch').onchange=render;

by('downloadAll').onclick=()=>{
 if(!files.length)return;
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify(files)],{type:'application/json'}));
 a.download=changed?'changed-families.json':'catalog-requests.json';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),12000);
};
by('download').onclick=()=>{
 const i=+by('batch').value,body=files[i];if(!body)return;
 const url=URL.createObjectURL(new Blob([JSON.stringify(body)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='variant-drift-'+(changed?'changes-':'')+String(i+1).padStart(3,'0')+'.json';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),12000);
};
let plans=null,hasEarlier=false,changed=false;
const fmt=n=>n.toLocaleString('en-US');
const qty=(n,noun)=>fmt(n)+' '+noun+(n===1?'':'s');
function tally(scope){
 const rows=scope.batches.reduce((n,b)=>n+b.current.length,0);
 return qty(rows,'row')+' · '+qty(scope.batches.length,'request');
}
function costs(){
 const n=by('runs').value;
 const valid=/^\d{1,4}$/.test(n)&&+n>=1&&+n<=1000;
 by('runs').setAttribute('aria-invalid',String(!valid));
 const total=valid?files.length*Number(n):0;
 const ok=valid&&total>0&&total<=1000;
 by('offer').hidden=!ok;
 by('quota').classList.toggle('overLimit',!valid||total>1000);
 show('budget',!valid?'Enter 1 to 1,000 whole runs.':!total?'No request needed for this selection.':fmt(total)+' of 1,000 requests');
 let note='';
 if(valid&&total){
  if(total>1000){
   note='This would exceed the limit by '+fmt(total-1000)+'. '+(files.length>1000?'Reduce the scope before subscribing.':'At this batch size the plan covers up to '+qty(Math.floor(1000/files.length),'run')+' per cycle.');
   if(!changed&&plans.changed&&plans.changed.batches.length<files.length)note+=' Try the changed families above.';
  }else{
   note=fmt(1000-total)+' left before retries or other requests.';
  }
  note+=' Assumes the same batch count on every run. Recheck after each export.';
 }else if(valid)note='No current family differs in the included fields. Check excluded groups and ignored columns separately.';
 show('forecast',note);
}
function displayPlan(){
 const select=by('batch');
 select.replaceChildren();show('preview','');
 changed=!!plans.changed&&by('changedOnly').checked;
 const out=changed?plans.changed:plans.full;
 files=out.batches.map(b=>hasEarlier?b:{current:b.current});
 by('downloadAll').hidden=files.length<2;
 by('requestBlock').hidden=files.length===0;
 show('count',fmt(files.length));
 show('requestUnit',files.length===1?'Request per run':'Requests per run');
 const held=out.currentCount-files.reduce((n,b)=>n+b.current.length,0);
 show('scopeHelp',changed?'Skipped '+qty(held,'unchanged current row')+'. Each selected family includes all linked rows from both files. Existing issues in skipped families will be absent.':plans.changed?'Use the full feed for a baseline or to find issues in unchanged families.':'Add a previous feed with product rows to isolate changed families.');
 for(let i=0;i<files.length;i++)select.append(new Option('Batch '+(i+1)+' of '+files.length,String(i)));
 render();costs();
}
for(const opt of ['fullSet','changedOnly'])by(opt).onchange=()=>{if(plans)displayPlan()};
by('runs').oninput=()=>{if(plans)costs()};
function process(previous,current){
 plans=DriftPrep.plan(previous,current);hasEarlier=!!previous;
 const out=plans.full;
 show('rows',fmt(out.currentCount));
 show('before',hasEarlier?fmt(out.previousCount):'—');
 const extra=out.ignoredColumns;
 by('eprel').hidden=!extra.some(n=>/^(?:eprel|certification(?:$|\())/iu.test(n));
 show('ignored',extra.length?'Ignored columns include '+extra.slice(0,9).map(x=>x.slice(0,70)).join(', ')+(extra.length>9?' and '+(extra.length-9)+' more.':'.')+' Changes there do not select a family. Review custom options.':'');
 show('unmatched',out.previousOnlyIds.length?qty(out.previousOnlyIds.length,'previous row')+' in groups missing from the current file. Excluded in both modes. Check for removals or an incomplete export.':'');
 by('fullSet').checked=true;
 by('changedOnly').disabled=!plans.changed;
 by('pick').hidden=!plans.changed;
 show('fullStats',tally(out));show('changeStats',plans.changed?tally(plans.changed):'');
 displayPlan();by('result').hidden=false;
}
by('big').onclick=()=>{
 clear();show('state','Example loaded · 5,000 fictional products in 2,500 pairs. One size changed. No request sent.');
 const rows=['id,item_group_id,size,color'];
 for(let i=0;i<5000;i++)rows.push('SKU-'+(i+1)+',pair-'+Math.floor(i/2)+','+(i%2?'M':'S')+',Blue');
 const before=rows.join('\n');
 rows[2]='SKU-2,pair-0,S,Blue';
 try{process(before,rows.join('\n'));by('result').scrollIntoView({block:'start'});}catch(e){fail(e);}
};
const fail=e=>{
 show('error',String(e.message||'Check both files.').slice(0,250));by('error').hidden=false;
};
async function readFile(file){
 if(!file.size)throw Error('The selected file is empty.');
 if(file.size>4194304)throw Error('Choose a file up to 4 MiB. Keep related products together.');
 let s;
 try{s=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
 catch{throw Error('Could not read the file. Export a UTF-8 CSV or TSV and try again.');}
 if(!s.trim()||s.includes('\0'))throw Error('Use a nonempty UTF-8 CSV or TSV.');
 return s;
}
by('run').onclick=async()=>{
 clean();
 const cur=by('current').files[0],prev=by('previous').files[0],id=runId;
 try{
  if(!cur)throw Error('Choose the current feed or load the example above.');
  const [a,b]=await Promise.all([prev?readFile(prev):'',readFile(cur)]);
  if(id===runId)process(a,b);
 }catch(e){if(id===runId)fail(e);}
};
by('sample').onclick=()=>{
 clear();show('state','Example loaded · Five fictional products in each file. No request sent.');
 try{process(samplePrevious,sampleCurrent);by('result').scrollIntoView({block:'start'});}catch(e){fail(e);}
};
})();

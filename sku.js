(()=> {
'use strict';
const by=id=>document.getElementById(id);
const show=(id,t)=>by(id).textContent=t;
const n=s=>String(s||'').trim().replace(/\s+/gu,' ').normalize('NFC');
const group=r=>n(r.item_group_id).toLowerCase();
const attrs=row=>new Map([...['size','color','material','pattern','gender','age_group'].filter(k=>n(row[k])).map(k=>[k,n(row[k])]),...(row.variant_option||[]).map(o=>['option.'+n(o.name).toLowerCase(),n(o.value)])]);
const demo='id,item_group_id,size,color\nNF-01,NORTE,S,Blue\nNF-02,NORTE,M,Blue\nNF-03,NORTE,M,Blue\nMR-11,MAR,40,Rust\nMR-12,MAR,41,';
const note=by('mode').textContent;
let sample=false,epoch=0;
function reset(){
 ++epoch;by('error').hidden=by('results').hidden=true;
 for(const id of ['error','reason','verdict','ignored','tag','key','next'])show(id,'');
 by('matrix').replaceChildren();
}
function switchFile(){
 sample=false;reset();show('mode',note);by('mode').classList.remove('example');
}
function element(name,text,parent){
 const e=document.createElement(name);e.textContent=text;parent.append(e);return e;
}
function compare(csv,id){
 const out=DriftPrep.convert('',csv);
 const rows=out.batches.flatMap(b=>b.current);
 const matching=rows.filter(r=>n(r.id)===id);
 if(!matching.length)throw Error('No matching ID. Check capitalization, leading zeros and the current export.');
 if(matching.length>1)throw Error('This ID appears more than once. Identify the correct source row before comparing options.');
 const chosen=matching[0],key=group(chosen);
 if(!key)throw Error('This item has no item_group_id. Check how your feed groups variants before comparing them.');
 const family=rows.filter(r=>group(r)===key);
 if(family.length<2)throw Error('There is only one item in this group. Include all siblings from the same feed to check for duplicates.');
 if(new Set(family.map(r=>n(r.id))).size!==family.length)throw Error('A sibling ID is repeated. Resolve repeated IDs first.');
 const list=[chosen,...family.filter(r=>r!==chosen)].map(row=>({id:n(row.id),a:attrs(row)}));
 const fields=[...new Set(list.flatMap(o=>Array.from(o.a.keys())))];
 if(!fields.length)throw Error('No supported product options in this group. Include every distinguishing field, such as color and size.');
 if(fields.filter(k=>k.startsWith('option.')).length>30)throw Error('This group contains more than 30 custom dimensions. Check column names.');
 const ref=list[0].a;
 const absent=fields.filter(k=>!ref.has(k));
 const same=o=>!absent.length&&fields.every(k=>o.a.get(k)===ref.get(k));
 const siblings=list.slice(1);
 const hits=siblings.filter(same);
 const gaps=siblings.filter(o=>o.a.size<fields.length);
 const different=siblings.filter(o=>o.a.size===fields.length&&!same(o));
 show('tag',(sample?'Example':'Your file')+' · '+n(chosen.item_group_id)+' · '+family.length+' rows');
 if(absent.length){
  show('verdict',id+' is missing '+absent.join(', '));
  show('reason','Other products in this group use these fields. A complete comparison needs the missing values.');
  show('next','Check the product page and your source table. If the value exists, check the export mapping. If the field does not apply to this product, review the grouping.');
 }else if(hits.length){
  show('verdict',id+' matches '+(hits.length===1?hits[0].id:hits.length+' other IDs'));
  show('reason','The highlighted IDs share the same group and values for all '+fields.length+' supplied option '+(fields.length===1?'field.':'fields.')+' Check whether another option is missing from the export.');
  show('next',sample?'NF-03 used to be a large shirt. Both rows now say M. In a real catalog, check the previous export to see which row changed before correcting the feed.':'Verify the options against your product pages. If the items are distinct, find the omitted difference. Compare a previous export to determine which row changed.');
 }else{
  show('verdict',gaps.length?'Some comparisons are incomplete':'No exact match for '+id);
  show('reason','No other complete row matched this ID on all supplied dimensions. Check other spellings and any options that were left out.');
  show('next','Confirm that the file includes every sibling in the same market. Check the actual feed sent to Merchant Center, including any transformations after export.');
 }
 const ignored=out.ignoredColumns;
 if(ignored.length)show('ignored','Ignored columns include '+ignored.slice(0,6).map(k=>k.slice(0,60)).join(', ')+'. If a column distinguishes variants, rename it as a supported field or custom option before retrying.');
 const tbl=element('table','',by('matrix')),head=element('tr','',element('thead','',tbl));
 for(const k of ['ID',...fields])element('th',k,head).scope='col';
 const body=element('tbody','',tbl);
 for(const o of [list[0],...hits,...gaps,...different]){
  const tr=element('tr','',body);
  const target=o===list[0],match=!target&&same(o);
  tr.dataset.kind=target?'target':match?'match':'other';
  const label=element('th',o.id,tr);label.scope='row';
  element('small',target?'Selected':match?'Match':o.a.size!==fields.length?'Incomplete':absent.length?'Sibling':'Different',label);
  for(const k of fields){
   const td=element('td',o.a.get(k)||'Missing',tr);
   if(!o.a.has(k))td.dataset.kind='blank';
  }
 }
 show('key',(gaps.length?gaps.length+' incomplete sibling '+(gaps.length===1?'row was':'rows were')+' excluded from matching. ':'')+'Only the selected ID is checked. A local match does not establish a Google policy violation.');
 by('results').hidden=false;by('verdict').focus({preventScroll:true});by('results').scrollIntoView({block:'start'});
}
async function run(){
 reset();const job=epoch;
 try{
  const file=by('feed').files[0],id=n(by('sku').value);
  if(!file&&!sample)throw Error('Choose a current feed or try one of the examples.');
  if(!id)throw Error('Enter the exact product ID from the feed.');
  if(file?.size>4194304)throw Error('This file exceeds 4 MiB. Export only the relevant columns and keep every sibling.');
  let csv=demo;
  if(!sample){
   try{csv=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
   catch{throw Error('Save the file as UTF-8 CSV or TSV.');}
  }
  if(job===epoch)compare(csv,id);
 }catch(e){if(job===epoch){show('error',String(e.message).slice(0,265));by('error').hidden=false;}}
}
by('feed').onchange=switchFile;
by('sku').oninput=reset;
by('sku').onkeydown=event=>{if(event.key==='Enter'&&!event.isComposing)run();};
by('clear').onclick=()=>{by('feed').value='';by('sku').value='';switchFile();};
by('run').onclick=run;
for(const [btn,id] of [['sample','NF-03'],['missing','MR-12']]){
 by(btn).onclick=()=>{sample=true;by('feed').value='';by('sku').value=id;show('mode','Example feed selected. Choose a file to use your own data.');by('mode').classList.add('example');run();};
}
})();

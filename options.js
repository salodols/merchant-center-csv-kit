(()=>{
'use strict';
const $=id=>document.getElementById(id);
const example=[{name:'capacity',value:'5 guitars'},{name:'finish',value:'matte'}];
let epoch=0;
function error(id,text=''){ $(id).textContent=text;$(id).hidden=!text; }
function update(){
 epoch++;$('copied').textContent='';
 const rows=[...$('items').children];
 $('quota').textContent=rows.length+' of 30 options';
 $('add').disabled=rows.length>=30;
 const pairs=rows.map((row,i)=>{
  row.querySelector('button').setAttribute('aria-label','Remove option '+(i+1));
  row.querySelector('button').disabled=rows.length===1;
  const [a,b]=row.querySelectorAll('input');
  a.setAttribute('aria-label','Option '+(i+1)+' name');
  b.setAttribute('aria-label','Option '+(i+1)+' value');
  return {name:a.value,value:b.value};
 });
 try{
  const cell=DriftPrep.formatCell(pairs);
  if(/^[\p{C}\s]*[=@+\-＝＠＋－]/u.test(cell))throw Error('Use a first option name that starts with a word, to avoid spreadsheet formulas.');
  if(/[\r\n\t\u2028\u2029]/.test(cell))throw Error('Enter one line per option.');
  $('resultCell').textContent=cell;
  $('csv').textContent='"'+cell.replace(/"/g,'""')+'"';
  error('invalid');$('output').hidden=false;
 }catch(e){
  $('resultCell').textContent=$('csv').textContent='';$('output').hidden=true;
  error('invalid',e.message);
 }
}
function append({name='',value=''}={}){
 const row=document.createElement('div');row.className='pair';
 for(const [label,text] of [['Name',name],['Value',value]]){
  const field=document.createElement('label'),input=document.createElement('input');
  input.type='text';input.spellcheck=false;input.autocomplete='off';input.value=text;
  field.textContent=label;field.append(input);row.append(field);
  input.addEventListener('input',update);
  input.addEventListener('paste',e=>{
   const data=e.clipboardData?.getData('text/plain');
   if(data&&/[\r\n\t\u2028\u2029]/.test(data)){
    e.preventDefault();error('badPaste','Paste just one value without tabs or line breaks.');
   }else error('badPaste');
  });
 }
 const del=document.createElement('button');del.type='button';del.textContent='×';del.className='remove';
 del.onclick=()=>{
  const next=row.nextElementSibling||row.previousElementSibling;
  if(next){row.remove();update();next.querySelector('input').focus();}
 };
 row.append(del);$('items').append(row);
 return row;
}
function replace(pairs){
 $('items').replaceChildren();pairs.forEach(append);
 $('source').value='';$('decode').open=false;error('badCell');error('badPaste');update();
}
$('reset').onclick=()=>replace(example);
$('add').onclick=()=>{if(!$('add').disabled){const row=append();update();row.querySelector('input').focus();}};
$('source').oninput=()=>error('badCell');
$('parse').onclick=()=>{
 try{
  const raw=$('source').value;
  if(/[\n\r\t\u2028\u2029]/.test(raw))throw Error('Paste a single cell without tabs or line breaks.');
  if(raw.trim().startsWith('"')&&raw.trim().endsWith('"'))throw Error('Use the value from a spreadsheet cell without the outer CSV quotes.');
  replace(DriftPrep.parseCell(raw));$('items').querySelector('input').focus();
 }catch(e){error('badCell',e.message);}
};
$('copy').onclick=async()=>{
 if($('output').hidden)return;
 const at=epoch;
 try{
  await navigator.clipboard.writeText($('resultCell').textContent);
  if(epoch===at)$('copied').textContent='Copied. Paste into one plain-text cell.';
 }catch{
  if(epoch!==at)return;
  const range=document.createRange(),selection=getSelection();range.selectNodeContents($('resultCell'));
  selection.removeAllRanges();selection.addRange(range);
  $('copied').textContent='Text selected. Use your device’s Copy command.';
 }
};
replace(example);
})();

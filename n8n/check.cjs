'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto');
const expected={
  "cart": "86973fbc5d764e2d5496ff8b9fcf6bef55eabc7d84918919269985542082ffe2",
  "stock": "a713c3bf0d543e97edc5fade992eb555ad8b36d7653431734e0056cfb3f6d8cb"
};
for(const name of ['cart','stock']){
 const cart=name==='cart';
 const bytes=fs.readFileSync(path.join(__dirname,name+'.json'),'utf8').replace(/\r\n/g,'\n');
 A.equal(crypto.createHash('sha256').update(bytes).digest('hex'),expected[name],name+' workflow differs from the original');
 const wf=JSON.parse(bytes);
 const codes=wf.nodes.slice(2,5).map(n=>new Function('$input',n.parameters.jsCode));
 const original=Object.fromEntries(wf.nodes[1].parameters.assignments.assignments.map(x=>[x.name,x.value]));
 const fixed=cart?{...original,cart_csv:original.cart_csv.replace('mug-001','MUG-001')}:{...original,observed_csv:original.observed_csv.replace('Austin,A01,8,','Austin,A01,12,')};
 function run(fields){
  const read=codes[0]({all:()=>[{json:fields}]});
  const data=codes[1]({all:()=>read});
  const rows=codes[2]({all:()=>data});
  A.equal(data.length,rows.length);
  for(const entry of rows){
   const source=data[entry.pairedItem.item].json;
   A.equal(source.status,entry.json.status);
   A.equal(cart?source.item_id:source.requested_line,cart?entry.json.item_id:entry.json.requested_row);
  }
  return JSON.parse(JSON.stringify(rows.map(e=>e.json)));
 }
 const rows=run(original),after=run(fixed);
 const group=x=>x.map(r=>r.status);
 A.deepEqual(group(rows),cart?['ambiguous','ambiguous','ambiguous','unmatched','candidate','candidate','candidate','exact']:['INVALID','AMBIGUOUS','DIVERGED','UNCHANGED','MISSING','NOT_STOCKED','NO_REQUEST','NO_CHANGE','MATCH']);
 if(cart){
   A.equal(rows[0].possible_products,2);A.equal(rows[0].first_id_for_review,null);
   A.equal(rows[7].input_rows,2);A.equal(after.length,7);A.equal(after.at(-1).input_rows,3);
   A.equal(group(after).includes('unmatched'),false);
   const id='0001234567899876543210,"c"';
   for(const delim of [',',';','\t']){
    const quoted='"'+id.replaceAll('"','""')+'"';
    const result=run({cart_csv:'\uFEFFitem_id\r\n'+quoted+'\r\n',feed_csv:'id'+delim+'sku\r\n'+quoted+delim+'0012\r\n'});
    A.equal(result[0].item_id,id);A.equal(result[0].status,'exact');
   }
   for (const feed_csv of ['id,id\nx,b','id,sku\nx','id\n"x','sku\nx','id\n"y"x','id\nx"','id\n\n','id\n','id,unknown\nx,b','id\n'+'a'.repeat(1000001)]) A.throws(()=>run({...original,feed_csv}));
   A.throws(()=>run({...original,cart_csv:'item_id\n'+'x\n'.repeat(5001)}));
 }else{
   A.equal(rows[3].difference,-4);A.equal(rows[3].sku,'0007');
   A.equal(rows[8].observed,0);A.equal(rows[8].location,'Denver');
   const revised=after.find(r=>r.location==='Austin'&&r.sku==='0007');
   A.equal(revised.status,'MATCH');A.equal(revised.difference,0);
   A.equal(group(after).filter(s=>s==='MATCH').length,2);
   for(const delim of [';','\t']){
    const inputs=Object.fromEntries(Object.entries(original).map(([k,v])=>[k,'\uFEFF'+v.replaceAll(',',delim).replaceAll('\n','\r\n')+'\r\n']));
    A.deepEqual(run(inputs),rows);
   }
   A.throws(()=>run({...original,requested_csv:original.requested_csv.replace('On hand (new)','Unknown')}));
   A.throws(()=>run({...original,observed_csv:original.observed_csv.replace('Option 1 Value','Unknown')}));
 }
 console.log(name,rows.length,'rows, CSV parsing, examples, corrections and source references OK');
}

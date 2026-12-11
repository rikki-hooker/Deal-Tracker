// Fictional-only storage adapter. No network or FUB writes.
function makeStore(seed){
const fields=seed.fields;
const clone=x=>JSON.parse(JSON.stringify(x));
const allowed=(c,id)=>c?.accountId===1&&c?.userId===2&&c?.personId===3&&[4,5].includes(id);
function valid(f,v){
 if(v===null)return true;
 if(f.kind==='task')return [true,false,'Not started','In progress','Completed','Waived','Not applicable'].includes(v);
 if(f.kind==='condition')return [true,false,'Yes','No','TBD','Waived','Not applicable'].includes(v);
 if(f.kind==='currency')return typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1e10;
 if(f.kind==='date'){if(typeof v!=='string')return false;if(['Waived','Not applicable','N/A'].includes(v))return true;return /^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;}
 return typeof v==='string'&&v.length<=500;
}
function store(io){
 const key=id=>'fictional:v04:1:'+id+':v2';
 function read(c,id){if(!allowed(c,id))throw Error('Denied');const raw=io.getItem(key(id));const r=raw?JSON.parse(raw):{revision:0,values:clone(seed.records[id-4].values),audit:[]};if(!Number.isSafeInteger(r.revision)||r.revision<0||!Array.isArray(r.values)||r.values.length!==64||!r.values.every((v,i)=>valid(fields[i],v))||!Array.isArray(r.audit))throw Error('Invalid storage');return clone(r);}
 function save(c,id,revision,fieldId,value){const r=read(c,id);if(r.revision!==revision)throw Error('Conflict');const i=fields.findIndex(f=>f.id===fieldId);if(i<0||!valid(fields[i],value))throw Error('Invalid field');const old=r.values[i];r.values[i]=value;r.revision++;r.audit.push({revision:r.revision,actorId:c.userId,fieldId,old,value});io.setItem(key(id),JSON.stringify(r));return clone(r);}
 function reset(c,id){if(!allowed(c,id))throw Error('Denied');io.removeItem(key(id));return read(c,id);}
 return {read,save,reset};
}
return {store,valid};
}
if(typeof module!=='undefined')module.exports={...makeStore(require('../demo-data.json')),makeStore};

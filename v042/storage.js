// Server-only adapter; not exposed as an HTTP route. Inject a pg-compatible pool.
// authenticate must resolve a verified server session, never client claims.
const {fields}=require('../demo-data.json');
const {valid}=require('../v04/store');
const positive=n=>Number.isSafeInteger(n)&&n>0;
function createStorage(pool,authenticate){
 if(typeof authenticate!=='function')throw Error('Authentication required');
 async function transaction(session,dealId,fn){
  const c=await authenticate(session);
  if(!c||![c.accountId,c.userId,c.personId,dealId].every(positive))throw Error('Denied');
  const db=await pool.connect();let discard=false;
  try{
   await db.query('BEGIN');
   await db.query("SELECT set_config('tracker.account',$1,true),set_config('tracker.user',$2,true),set_config('tracker.person',$3,true)",[String(c.accountId),String(c.userId),String(c.personId)]);
   const a=await db.query('SELECT can_edit FROM transaction_access WHERE account_id=$1 AND deal_id=$2 AND user_id=$3 AND person_id=$4',[c.accountId,dealId,c.userId,c.personId]);
   if(a.rows.length!==1)throw Error('Denied');
   const result=await fn(db,c,a.rows[0].can_edit===true);
   await db.query('COMMIT');return result;
  }catch(e){try{await db.query('ROLLBACK')}catch{discard=true;throw Error('Storage unavailable')}throw e}
  finally{db.release(discard)}
 }
 function decode(row){
  if(!row)throw Error('Denied');
  const v=row.field_values,r=Number(row.revision);
  if(!v||Object.keys(v).length!==64||!fields.every(f=>Object.hasOwn(v,f.id)&&valid(f,v[f.id]))||!Number.isSafeInteger(r)||r<0)throw Error('Invalid stored record');
  return {revision:r,values:fields.map(f=>v[f.id])};
 }
 return {
 read:(session,id)=>transaction(session,id,async(db,c)=>decode((await db.query('SELECT revision,field_values FROM transaction_records WHERE account_id=$1 AND deal_id=$2',[c.accountId,id])).rows[0])),
 save:(session,id,revision,fieldId,value)=>transaction(session,id,async(db,c,edit)=>{
  if(!edit)throw Error('Denied');
  const f=fields.find(x=>x.id===fieldId);
  if(!f||!valid(f,value)||!Number.isSafeInteger(revision)||revision<0||revision>=Number.MAX_SAFE_INTEGER)throw Error('Invalid edit');
  const row=(await db.query('SELECT revision,field_values FROM transaction_records WHERE account_id=$1 AND deal_id=$2 FOR UPDATE',[c.accountId,id])).rows[0];
  const old=decode(row);if(old.revision!==revision)throw Error('Conflict');
  const values={...row.field_values,[fieldId]:value};
  const updated=await db.query('UPDATE transaction_records SET field_values=$3::jsonb,revision=revision+1,updated_at=now() WHERE account_id=$1 AND deal_id=$2 AND revision=$4 RETURNING revision,field_values',[c.accountId,id,JSON.stringify(values),revision]);
  if(updated.rowCount!==1)throw Error('Conflict');
  await db.query('INSERT INTO transaction_audit(account_id,deal_id,revision,actor_id,field_id,old_value,new_value) VALUES($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb)',[c.accountId,id,revision+1,c.userId,fieldId,JSON.stringify(row.field_values[fieldId]),JSON.stringify(value)]);
  return decode(updated.rows[0]);
 }),
 history:(session,id)=>transaction(session,id,async(db,c)=>(await db.query('SELECT revision,actor_id,field_id,old_value,new_value,changed_at FROM transaction_audit WHERE account_id=$1 AND deal_id=$2 ORDER BY revision DESC LIMIT 100',[c.accountId,id])).rows)
 };
}
module.exports={createStorage};

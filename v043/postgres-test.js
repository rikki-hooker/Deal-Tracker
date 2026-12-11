const {Pool}=require('pg');const assert=require('node:assert/strict');const fs=require('node:fs');const {fields,records}=require('../demo-data.json');const {createStorage}=require('./storage');const {repository}=require('./session-repository');
(async()=>{const admin=new Pool({connectionString:process.env.TEST_DATABASE_URL});const runtime=new Pool({connectionString:process.env.TEST_DATABASE_URL,options:'-c role=tracker_runtime'});const auth=new Pool({connectionString:process.env.TEST_DATABASE_URL,options:'-c role=tracker_auth'});try{
await admin.query('CREATE ROLE tracker_runtime NOLOGIN NOSUPERUSER NOBYPASSRLS');
for(const p of ['v04/schema.sql','v042/policies.sql','v043/security.sql'])await admin.query(fs.readFileSync(p,'utf8'));
const values=Object.fromEntries(fields.map((f,i)=>[f.id,records[0].values[i]]));
await admin.query('INSERT INTO transaction_records(account_id,deal_id,field_values) VALUES(1,4,$1),(9,4,$1)',[values]);
await admin.query('INSERT INTO transaction_access VALUES(1,4,2,3,true),(1,4,5,3,false)');
const s=createStorage(runtime,async t=>({editor:{accountId:1,userId:2,personId:3},reader:{accountId:1,userId:5,personId:3},other:{accountId:9,userId:2,personId:3}})[t]);
assert.equal((await s.read('editor',4)).values.length,64);await assert.rejects(s.read('other',4),/Denied/);await assert.rejects(s.save('reader',4,0,'postcard_mailed','Completed'),/Denied/);
const results=await Promise.allSettled([s.save('editor',4,0,'postcard_mailed','Completed'),s.save('editor',4,0,'postcard_mailed','Waived')]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.match(results.find(r=>r.status==='rejected').reason.message,/Conflict/);
const a=await s.history('editor',4);assert.equal(a.length,1);assert.equal(Number(a[0].actor_id),2);assert.equal((await s.read('editor',4)).revision,1);
await assert.rejects(runtime.query('DELETE FROM transaction_audit'),/permission denied/);await assert.rejects(runtime.query("INSERT INTO transaction_audit(account_id,deal_id,revision,actor_id,field_id) VALUES(1,4,2,2,'f01')"),/permission denied/);assert.equal((await runtime.query('SELECT * FROM transaction_records')).rowCount,0);
const r=repository(auth);await r.challenge('c',100);assert.equal(await r.consume('c','r','t',{userId:2},1,50),true);await r.challenge('d',100);assert.equal(await r.consume('d','r','u',{userId:2},1,50),false);assert.equal((await r.lookup('t',2)).userId,2);assert.equal(await r.lookup('t',51),null);await r.revoke('t');assert.equal(await r.lookup('t',2),null);console.log('PostgreSQL RLS, concurrent edits, audit and session repository passed');
}finally{await Promise.all([admin.end(),runtime.end(),auth.end()])}})().catch(e=>{console.error(e);process.exitCode=1});

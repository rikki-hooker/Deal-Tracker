const {locked,scope}=require('../v047/atomic');
// Requires global ingress paused and drained; operator pool is never exposed to HTTP.
async function reenable(pool,c,{approvedBy,ticket,drained}){if(drained!==true||typeof approvedBy!=='string'||!approvedBy.trim()||approvedBy.length>100||typeof ticket!=='string'||!ticket.trim()||ticket.length>100)throw Error('Denied');const k=scope(c);return locked(pool,k,async db=>{const r=await db.query('DELETE FROM tracker_disabled_grants WHERE scope=$1',[k]);if(!r.rowCount)return false;await db.query('INSERT INTO tracker_reenable_audit(scope,approved_by,ticket) VALUES($1,$2,$3)',[k,approvedBy,ticket]);return true})}
module.exports={reenable};

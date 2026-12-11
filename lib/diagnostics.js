const {allowed}=require('./pilot');
async function diagnose(c,e,fetcher=fetch){
  const result={authentication:false,account:false,user:false,deal:false};
  if(!allowed(c,e)||c.example!==undefined||c.debugState!==undefined||e.FUB_LIVE_READS!=='false')return result;
  if(!e.FUB_API_KEY||!e.FUB_SYSTEM||!e.FUB_SYSTEM_KEY||! /^[1-9][0-9]*$/.test(e.FUB_PILOT_DEAL_ID||''))return result;
  const get=async path=>{
    const r=await fetcher(new URL(path,'https://api.followupboss.com'),{method:'GET',redirect:'error',headers:{Authorization:'Basic '+Buffer.from(e.FUB_API_KEY+':').toString('base64'),'X-System':e.FUB_SYSTEM,'X-System-Key':e.FUB_SYSTEM_KEY,Accept:'application/json'},signal:AbortSignal.timeout(8000)});
    if(!r.ok)throw Error('Upstream failure');
    return r.json();
  };
  try{
    const identity=await get('/v1/identity');
    result.authentication=true;
    result.account=String(identity.account?.id)===e.FUB_ACCOUNT_ID;
    result.user=String(identity.user?.id)===e.FUB_PILOT_USER_ID;
    if(!result.account||!result.user)return result;
    const d=await get('/v1/deals/'+e.FUB_PILOT_DEAL_ID);
    result.deal=String(d.id)===e.FUB_PILOT_DEAL_ID&&Array.isArray(d.people)&&d.people.some(p=>String(p.id)===e.FUB_PILOT_PERSON_ID);
  }catch{/* Never return upstream errors or credentials. */}
  return result;
}
module.exports={diagnose};

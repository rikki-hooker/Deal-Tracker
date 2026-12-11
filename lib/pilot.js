const crypto = require('node:crypto');
function verify(raw,sig,secret) {
  if(typeof raw!=='string'||raw.length>24000||! /^[A-Za-z0-9_-]+={0,2}$/.test(raw)||typeof sig!=='string'||! /^[a-f0-9]{64}$/i.test(sig)||!secret) return null;
  const expected=crypto.createHmac('sha256',secret).update(raw).digest();
  if(!crypto.timingSafeEqual(expected,Buffer.from(sig,'hex'))) return null;
  try {return JSON.parse(Buffer.from(raw,'base64url').toString('utf8'));} catch {return null;}
}
const id=v=>Number.isSafeInteger(v)&&v>0;
function allowed(c,e) {
  return !!(c&&c.context==='person'&&id(c.account?.id)&&id(c.user?.id)&&id(c.person?.id)&&String(c.account.id)===e.FUB_ACCOUNT_ID&&String(c.user.id)===e.FUB_PILOT_USER_ID&&String(c.person.id)===e.FUB_PILOT_PERSON_ID);
}
async function deals(c,e,fetcher=fetch) {
  if(!allowed(c,e)||e.FUB_LIVE_READS!=='true'||!e.FUB_API_KEY||!e.FUB_SYSTEM||!e.FUB_SYSTEM_KEY) throw Error('Pilot not configured');
  const url=new URL('https://api.followupboss.com/v1/deals');
  url.searchParams.set('personId',String(c.person.id));
  const r=await fetcher(url,{method:'GET',redirect:'error',headers:{Authorization:'Basic '+Buffer.from(e.FUB_API_KEY+':').toString('base64'),'X-System':e.FUB_SYSTEM,'X-System-Key':e.FUB_SYSTEM_KEY,Accept:'application/json'},signal:AbortSignal.timeout(8000)});
  if(!r.ok) throw Error('Deal retrieval failed');
  const body=await r.json();
  if(!Array.isArray(body.deals)) throw Error('Unexpected response');
  return {deals:body.deals.filter(d=>String(d.id)===e.FUB_PILOT_DEAL_ID).map(d=>({id:d.id,name:d.name,price:d.price,stage:d.stageName??d.stage,closeDate:d.projectedCloseDate??d.closeDate})),partial:!!body._metadata?.next};
}
const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
module.exports={verify,allowed,deals,escapeHtml};

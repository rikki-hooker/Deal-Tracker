const {oauth}=require('../v045/oauth'),{flow}=require('../v045/flow');
function authorization({credentials,transport,system,systemKey,member,...opts}){
 const identified=(url,req)=>transport(url,{...req,headers:{...req.headers,'X-System':system,'X-System-Key':systemKey}});
 const current=async c=>{if(!await member(c))return false;const t=await credentials.access(c.accountId,c.userId);if(!t)return false;const get=async path=>identified('https://api.followupboss.com/v1/'+path,{method:'GET',redirect:'error',headers:{Authorization:'Bearer '+t},signal:AbortSignal.timeout(8000)});const i=await get('identity');if(!i.ok)return false;const who=await i.json();if(who.account?.id!==c.accountId||who.user?.id!==c.userId)return false;const p=await get('people/'+c.personId);return p.ok&&(await p.json()).id===c.personId};
 const adapter=oauth({...opts,transport:identified,onGrant:async(c,t)=>credentials.store(c.accountId,c.userId,t)});
 // Initial consent checks local membership; every established session checks current delegated access.
 const base=flow({...opts,oauth:adapter,member:async c=>member(c)});
 return {...base,async authenticate(t){const c=await base.authenticate(t);return c&&await current(c)?c:null},async resume(t,raw,sig){const c=await base.resume(t,raw,sig);if(!await current(c))throw Error('Denied');return c},async complete(req){const t=await base.complete(req);try{const c=await base.authenticate(t);if(c&&await current(c))return t}catch(e){await base.revoke(t);throw e}await base.revoke(t);throw Error('Denied')}};
}
module.exports={authorization};

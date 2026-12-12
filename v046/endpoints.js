// Framework-neutral route architecture; not mounted in production.
const {mutationAllowed}=require('../v045/headers');
function endpoints({auth,storage,repo,origin,ids,clock=Date.now}){return async ({method,path,headers,body={},trustedRateKey})=>{
 const send=(status,data)=>({status,data,headers:{'Cache-Control':'no-store','Content-Type':'application/json','X-Content-Type-Options':'nosniff'}});
 try{if(typeof trustedRateKey!=='string'||!trustedRateKey||!await repo.limit(trustedRateKey,clock()))return send(429,{error:'Rate limit'});if(method!=='GET'&&!mutationAllowed({headers},origin))return send(403,{error:'Denied'});
 if(method==='POST'&&path==='/oauth/start')return send(200,{url:await auth.begin(body)});
 if(method==='POST'&&path==='/oauth/complete')return send(200,{token:await auth.complete(body)});
 const t=headers.authorization?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1],c=await auth.authenticate(t);if(!c)return send(401,{error:'Denied'});
 if(method==='POST'&&path==='/session/resume')return send(200,{claims:await auth.resume(t,body.context,body.signature)});
 if(method==='POST'&&path==='/logout'){await auth.revoke(t);return send(200,{ok:true})}
 if(method==='GET'&&path==='/records'){const records=[];for(const id of await ids(c))records.push({id,...await storage.read(t,id)});return send(200,{records})}
 const m=path.match(/^\/records\/([1-9]\d*)(\/history)?$/);if(!m||!Number.isSafeInteger(Number(m[1])))return send(404,{error:'Not found'});const id=Number(m[1]);if(method==='GET')return send(200,m[2]?{history:await storage.history(t,id)}:await storage.read(t,id));if(method==='PATCH'&&!m[2])return send(200,await storage.save(t,id,body.revision,body.fieldId,body.value));return send(405,{error:'Method not allowed'});
 }catch(e){const status=({'Denied':403,'Conflict':409,'Invalid edit':400})[e.message]||503;return send(status,{error:status===503?'Unavailable':e.message})}
}}
module.exports={endpoints};

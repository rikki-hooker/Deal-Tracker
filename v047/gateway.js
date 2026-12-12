const crypto=require('node:crypto');
const {headers:securityHeaders}=require('../v045/headers');
// Adapter contract: trustedClient supplied by verified hosting ingress, never a request header.
function gateway({route,origin,frameOrigin,rateKey,enabled=false,emit=()=>{},clock=Date.now}){
 if(!Buffer.isBuffer(rateKey)||rateKey.length!==32)throw Error('Configuration');
 const security=securityHeaders(origin,frameOrigin);
 return async req=>{const started=clock();let status=503;const response=(s,data)=>{status=s;return {status:s,headers:{...security,'Content-Type':'application/json'},data}};
 try{if(!enabled)return response(503,{error:'Unavailable'});if(req.host!==new URL(origin).host||req.secure!==true||typeof req.trustedClient!=='string'||!req.trustedClient||req.trustedClient.length>256)return response(403,{error:'Denied'});
 if(!['GET','POST','PATCH'].includes(req.method))return response(405,{error:'Method not allowed'});
 if(typeof req.path!=='string'||req.path.length>256||!/^\/(?:oauth\/(?:start|complete)|session\/resume|logout|records(?:\/[1-9]\d*(?:\/history)?)?)$/.test(req.path))return response(404,{error:'Not found'});
 if(typeof req.rawBody!=='string'||Buffer.byteLength(req.rawBody)>16384)return response(413,{error:'Invalid body'});
 let body={};if(req.method!=='GET'){try{body=JSON.parse(req.rawBody);if(!body||typeof body!=='object'||Array.isArray(body))throw Error()}catch{return response(400,{error:'Invalid body'})}}else if(req.rawBody)return response(400,{error:'Invalid body'});
 const trustedRateKey=crypto.createHmac('sha256',rateKey).update(req.trustedClient).digest('hex');
 const r=await route({method:req.method,path:req.path,headers:req.headers,body,trustedRateKey});return response(r.status,r.data);
 }catch{return response(503,{error:'Unavailable'})}finally{try{emit({event:'request',status,durationMs:Math.max(0,clock()-started)})}catch{}}
 };
}
module.exports={gateway};

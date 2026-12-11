// Explicitly fictional, loopback-only integration. No production route or FUB writes.
const crypto=require('node:crypto');
const {fields}=require('../demo-data.json');
const {progress}=require('../engine');
const {sessions}=require('../v043/session');
const {createStorage}=require('../v043/storage');
function handler({pool,repository,secret,origin,identity,member,ids,clock=Date.now}){
 if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))throw Error('Loopback only');
 const auth=sessions(repository,secret,async c=>member({accountId:c.account.id,userId:c.user.id,personId:c.person.id}),clock);
 const authenticate=async t=>{const c=await auth.authenticate(t);return c&&await member(c)?c:null};
 const storage=createStorage(pool,authenticate),limits=new Map(),proofs=new Map();
 const random=()=>crypto.randomBytes(32).toString('base64url');
 return async(req,res)=>{
 const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});res.end(JSON.stringify(data))};
 try{
 if(req.headers.host!==new URL(origin).host)return send(403,{error:'Denied'});
 const now=clock();for(const [k,v] of limits)if(v.until<=now)limits.delete(k);for(const [k,v] of proofs)if(v.until<=now)proofs.delete(k);
 const key=req.socket.remoteAddress;let l=limits.get(key)||{count:0,until:now+60000};l.count++;limits.set(key,l);if(l.count>120)return send(429,{error:'Rate limit'});
 const path=req.url,method=req.method;
 if(method!=='GET'&&(req.headers.origin!==origin||req.headers['content-type']!=='application/json'||req.headers['x-tracker-request']!=='1'))return send(403,{error:'Denied'});
 const body=async()=>{let s='';for await(const chunk of req){s+=chunk;if(Buffer.byteLength(s)>16384)throw Error('Invalid edit')}try{return JSON.parse(s)}catch{throw Error('Invalid edit')}};
 if(method==='POST'&&path==='/challenge'){const b=await body(),c=await identity(b.proof);if(!c||!await member(c))return send(403,{error:'Denied'});const challenge=await auth.challenge();proofs.set(challenge,{c,until:now+120000});return send(200,{challenge})}
 if(method==='POST'&&path==='/exchange'){const b=await body(),p=proofs.get(b.challenge);proofs.delete(b.challenge);if(!p)return send(403,{error:'Denied'});const c=require('../lib/pilot').verify(b.context,b.signature,secret);if(!c||c.account?.id!==p.c.accountId||c.user?.id!==p.c.userId||c.person?.id!==p.c.personId)return send(403,{error:'Denied'});return send(200,{token:await auth.exchange(b.context,b.signature,b.challenge)})}
 const t=(req.headers.authorization||'').match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];const c=await authenticate(t);if(!c)return send(401,{error:'Authentication required'});
 if(method==='POST'&&path==='/logout'){await auth.revoke(t);return send(200,{ok:true})}
 if(method==='GET'&&path==='/records'){const records=[];for(const id of await ids(c)){try{const r=await storage.read(t,id);records.push({id,...r,progress:progress(fields,r.values)})}catch(e){if(e.message!=='Denied')throw e}}return send(200,{fields,records})}
 const m=path.match(/^\/records\/([1-9]\d*)(\/history)?$/);if(!m)return send(404,{error:'Not found'});const id=Number(m[1]);
 if(method==='GET'&&m[2])return send(200,{history:await storage.history(t,id)});
 if(method==='GET'&&!m[2]){const r=await storage.read(t,id);return send(200,{...r,progress:progress(fields,r.values)})}
 if(method==='PATCH'&&!m[2]){const b=await body();const r=await storage.save(t,id,b.revision,b.fieldId,b.value);return send(200,{...r,progress:progress(fields,r.values)})}
 return send(405,{error:'Method not allowed'});
 }catch(e){const codes={'Denied':403,'Conflict':409,'Invalid edit':400};return send(codes[e.message]||503,{error:codes[e.message]?e.message:'Unavailable'})}
 };
}
module.exports={handler};

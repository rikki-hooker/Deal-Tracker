const {gateway}=require('../v047/gateway');
const {TextDecoder}=require('node:util');
// Direct TLS ingress only. No forwarded headers are trusted.
function adapter({origin,frameOrigin,rateKey,route,enabled=false,emit=()=>{},maxBody=16384}){
 const dispatch=gateway({origin,frameOrigin,rateKey,route,enabled,emit});let accepting=true;const active=new Set();
 async function handle(req,res){const send=(status,data,headers={})=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers});res.end(JSON.stringify(data))};
 if(!accepting){req.resume();return send(503,{error:'Unavailable'},{Connection:'close'})}
 let done;const pending=new Promise(r=>done=r);active.add(pending);
 try{if(req.socket.encrypted!==true||!req.socket.remoteAddress||req.headers.host!==new URL(origin).host){req.resume();return send(403,{error:'Denied'})}
 const length=req.headers['content-length'];if(length!==undefined&&(!/^\d+$/.test(length)||Number(length)>maxBody)){req.resume();return send(413,{error:'Invalid body'},{Connection:'close'})}
 const chunks=[];let bytes=0;for await(const chunk of req){bytes+=chunk.length;if(bytes>maxBody){send(413,{error:'Invalid body'},{Connection:'close'});return}chunks.push(chunk)}
 let rawBody;try{rawBody=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks))}catch{return send(400,{error:'Invalid body'})}
 const r=await dispatch({host:req.headers.host,secure:true,trustedClient:req.socket.remoteAddress,method:req.method,path:req.url,headers:req.headers,rawBody});send(r.status,r.data,r.headers);
 }catch{if(!res.headersSent)send(503,{error:'Unavailable'});else res.destroy()}finally{active.delete(pending);done()}}
 return {handle,async drain(){accepting=false;await Promise.all([...active])},status(){return {accepting,active:active.size}}};
}
module.exports={adapter};

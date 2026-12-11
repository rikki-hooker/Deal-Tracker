const {verify,allowed,deals,escapeHtml:h}=require('../lib/pilot');
const {diagnose}=require('../lib/diagnostics');
module.exports=async function(req,res){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src https://eia.followupboss.com; style-src 'unsafe-inline'; frame-ancestors https://*.followupboss.com https://followupboss.com; base-uri 'none'; form-action 'none'");
  res.setHeader('Content-Type','text/html; charset=utf-8');
  const send=(status,body)=>res.status(status).send('<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Deal Tracker</title><style>body{font:14px system-ui;color:#24352e;margin:12px}article{border:1px solid #ddd;border-radius:8px;padding:10px;margin:8px 0}h2{font-size:16px}small{color:#555}</style><script src="https://eia.followupboss.com/embeddedApps-v1.0.0.js"></script><h2>Deal Tracker</h2>'+body+'</html>');
  if(req.method!=='GET')return send(405,'Read-only endpoint.');
  const c=verify(req.query?.context,req.query?.signature,process.env.FUB_EMBEDDED_APP_SECRET);
  if(!c)return send(403,'Invalid or missing signed context.');
  if(c.example===true){const states={working:'<article>Fictional preview deal<br>Price: $500,000<br>Read-only preview</article>',account_not_found:'Account not configured.',user_not_found:'User not configured.',person_not_found:'No linked deal.',unauthorized:'Access denied.'};return send(200,states[c.debugState]??'Preview unavailable.');}
  if(c.example!==undefined||c.debugState!==undefined||!allowed(c,process.env))return send(403,'This contact or user is outside the pilot.');
  if(process.env.FUB_LIVE_READS==='false'){const r=await diagnose(c,process.env);return send(200,'<small>Read-only credential diagnostics</small>'+Object.entries(r).map(([k,v])=>'<p>'+h(k)+': '+(v?'PASS':'FAIL')+'</p>').join(''));}
  try{const result=await deals(c,process.env);return send(200,'<small>Read-only pilot</small>'+ (result.deals.length?result.deals.map(d=>'<article><strong>'+h(d.name??'Deal')+'</strong><p>Price: '+h(d.price??'Unknown')+'</p><p>Stage: '+h(typeof d.stage==='string'?d.stage:'Unknown')+'</p><p>Closing: '+h(d.closeDate??'Unknown')+'</p></article>').join(''):'<p>No permitted deal found.</p>')+(result.partial?'<p>Additional results not loaded in this pilot.</p>':''));}catch{return send(503,'Deal retrieval unavailable. Check server configuration.');}
};

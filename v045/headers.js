// Explicit configured origins only; no wildcard framing or third-party cookies.
function headers(appOrigin,frameOrigin){for(const o of [appOrigin,frameOrigin]){const u=new URL(o);if(u.origin!==o||u.protocol!=='https:')throw Error('Invalid origin')}
return {'Content-Security-Policy':"default-src 'none'; script-src 'self' https://eia.followupboss.com; style-src 'self'; connect-src 'self'; frame-ancestors "+frameOrigin+"; base-uri 'none'; form-action 'none'; object-src 'none'",'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Permissions-Policy':'camera=(), microphone=(), geolocation=()'}}
function mutationAllowed(req,origin){return req.headers.origin===origin&&req.headers['content-type']==='application/json'&&req.headers['x-tracker-request']==='1'}
module.exports={headers,mutationAllowed};

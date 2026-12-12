const {verify}=require('../lib/pilot');
const {bootstrap}=require('./auth');
// Server-side orchestration. OAuth results never become browser-supplied identity claims.
function flow({oauth,repo,secret,member,clock=Date.now}){
 function claims(raw,sig){const c=verify(raw,sig,secret);if(!c||c.context!=='person'||'example' in c||'debugState' in c||![c.account?.id,c.user?.id,c.person?.id].every(x=>Number.isSafeInteger(x)&&x>0))throw Error('Denied');return {accountId:c.account.id,userId:c.user.id,personId:c.person.id}}
 const auth=bootstrap({repo,secret,member,clock,prove:async p=>p});
 return {async begin({context,signature,binding}){const c=claims(context,signature);if(!await member(c))throw Error('Denied');return oauth.begin(c,binding)},
 async complete({context,signature,binding,state,code,response}){const c=claims(context,signature);const proof=await oauth.complete({state,code,response,browserBinding:binding});return auth.exchange({context,signature,proof:{...proof.claims,nonce:proof.nonce,expires:proof.expires}})},
 async resume(token,context,signature){const c=claims(context,signature),s=await auth.authenticate(token);if(!s||!Object.keys(c).every(k=>s[k]===c[k]))throw Error('Denied');return s},
 authenticate:auth.authenticate,revoke:auth.revoke};
}
module.exports={flow};

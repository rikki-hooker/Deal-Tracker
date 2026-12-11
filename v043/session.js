const crypto=require('node:crypto');
const {verify}=require('../lib/pilot');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const token=()=>crypto.randomBytes(32).toString('base64url');
const validId=x=>Number.isSafeInteger(x)&&x>0;
// Repository must atomically consume a challenge and a signed context digest.
function sessions(repo,secret,authorize,clock=Date.now){
 if(typeof secret!=='string'||secret.length<32)throw Error('Session configuration');
 return {
 async challenge(){const t=token();await repo.challenge(hash(t),clock()+120000);return t},
 async exchange(raw,sig,challenge){
  const c=verify(raw,sig,secret);
  if(!c||c.example!==undefined||c.debugState!==undefined||c.context!=='person'||![c.account?.id,c.user?.id,c.person?.id].every(validId)||typeof challenge!=='string'||!await authorize(c))throw Error('Denied');
  const t=token(),now=clock();
  if(!await repo.consume(hash(challenge),hash(raw),hash(t),{accountId:c.account.id,userId:c.user.id,personId:c.person.id},now,now+900000))throw Error('Denied');
  return t;
 },
 async authenticate(t){if(typeof t!=='string'||! /^[A-Za-z0-9_-]{43}$/.test(t))return null;return repo.lookup(hash(t),clock())},
 async revoke(t){if(typeof t==='string')await repo.revoke(hash(t))}
 };
}
module.exports={sessions};

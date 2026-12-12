const crypto=require('node:crypto');
const {verify}=require('../lib/pilot');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const token=()=>crypto.randomBytes(32).toString('base64url');
const id=x=>Number.isSafeInteger(x)&&x>0;
// Independent proof provider must authenticate the actual browser user, not just an account API key.
function bootstrap({repo,secret,prove,member,clock=Date.now}){
 if(typeof secret!=='string'||secret.length<32||typeof prove!=='function'||typeof member!=='function')throw Error('Configuration');
 return {async exchange({context,signature,proof}){
 const c=verify(context,signature,secret);
 if(!c||c.context!=='person'||'example' in c||'debugState' in c||![c.account?.id,c.user?.id,c.person?.id].every(id))throw Error('Denied');
 const claims={accountId:c.account.id,userId:c.user.id,personId:c.person.id};
 const p=await prove(proof);const now=clock();
 if(!p||typeof p.nonce!=='string'||p.nonce.length<32||!Number.isSafeInteger(p.expires)||p.expires<=now||p.expires>now+120000||!Object.keys(claims).every(k=>p[k]===claims[k])||!await member(claims))throw Error('Denied');
 const t=token();if(!await repo.issue(hash(p.nonce),hash(context),hash(t),claims,now+900000))throw Error('Denied');return t;
 },async authenticate(t){if(typeof t!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(t))return null;const c=await repo.lookup(hash(t),clock());return c&&await member(c)?c:null},async revoke(t){if(typeof t==='string'&&/^[A-Za-z0-9_-]{43}$/.test(t))await repo.revoke(hash(t))}};
}
module.exports={bootstrap,hash};

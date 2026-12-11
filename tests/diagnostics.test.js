const {test}=require('node:test');
const assert=require('node:assert/strict');
const {diagnose}=require('../lib/diagnostics');
const c={context:'person',account:{id:1},user:{id:2},person:{id:3}};
const e={FUB_ACCOUNT_ID:'1',FUB_PILOT_USER_ID:'2',FUB_PILOT_PERSON_ID:'3',FUB_PILOT_DEAL_ID:'4',FUB_LIVE_READS:'false',FUB_API_KEY:'fake',FUB_SYSTEM:'fake',FUB_SYSTEM_KEY:'fake'};
const response=body=>({ok:true,json:async()=>body});
const identity={account:{id:1},user:{id:2}};
test('only fixed GET requests, identity and linked deal',async()=>{
 const paths=[];const r=await diagnose(c,e,async(url,o)=>{paths.push(url.href);assert.equal(o.method,'GET');assert.equal(o.redirect,'error');return response(paths.length===1?identity:{id:4,people:[{id:3}]});});
 assert.deepEqual(paths,['https://api.followupboss.com/v1/identity','https://api.followupboss.com/v1/deals/4']);assert.deepEqual(r,{authentication:true,account:true,user:true,deal:true});
});
test('deny wrong context, preview, missing secrets, live flag and invalid deal id without network',async()=>{
 for(const [ctx,env] of [[{...c,person:{id:9}},e],[{...c,account:{id:9}},e],[{...c,user:{id:9}},e],[{...c,example:true},e],[{...c,debugState:'working'},e],[c,{...e,FUB_API_KEY:''}],[c,{...e,FUB_LIVE_READS:'true'}],[c,{...e,FUB_PILOT_DEAL_ID:'../people'}]])assert.deepEqual(await diagnose(ctx,env,()=>assert.fail('network')),{authentication:false,account:false,user:false,deal:false});
});
test('identity mismatch stops before deal lookup',async()=>{let n=0;const r=await diagnose(c,e,async()=>{n++;return response({account:{id:9},user:{id:2}})});assert.equal(n,1);assert.equal(r.deal,false);});
test('wrong deal or unlinked deal rejected',async()=>{for(const d of [{id:9,people:[{id:3}]},{id:4,people:[{id:9}]}]){let n=0;assert.equal((await diagnose(c,e,async()=>response(n++===0?identity:d))).deal,false);}});
test('upstream errors sanitized',async()=>{const r=await diagnose(c,e,async()=>{throw Error('secret')});assert.equal(r.authentication,false);assert(!JSON.stringify(r).includes('secret'));});

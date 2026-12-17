const assert=require('node:assert/strict');
const {choose}=require('../dist/next-action.js');
const now=new Date(2026,11,16,12), past={at:+now-1}, later={at:+now+1};
const q=(due)=>({q:'Cue',a:'Answer',due});
assert.equal(choose(null,null,null,now),null);
assert.equal(choose([q('2026-12-17')],{a:later},{b:later},now),null);
assert.deepEqual(choose([q('2026-12-16'),q('2026-12-15'),q('2026-12-17')],{a:past},{a:past},now),{kind:'recall',count:2,href:'study.html#focus-reviews'});
assert.deepEqual(choose([],{a:past,b:later},{a:past},now),{kind:'sprint',count:1,href:'study.html#study-sprint'});
assert.deepEqual(choose([q('no-date')],null,{a:past},now),{kind:'cards',count:1,href:'study.html#study-drills'});
console.log('Next action: upcoming items excluded, due routes prioritized, malformed data ignored.');

const seeded={'mod1-psyc:seed0':past,'mod1-psyc:seed11':past};
assert.equal(choose([],null,seeded,now),null);
assert.deepEqual(choose([],null,{...seeded,'custom:seed0':past},now),{kind:'cards',count:1,href:'study.html#study-drills'});

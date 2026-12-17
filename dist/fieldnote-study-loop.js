/* Shared browser-local linkage. Timer completion writes to the existing study log. */
'use strict';
(()=>{
const keys={timer:'aster-timer',log:'aster-study-checkin-v1',receipts:'fieldnote-focus-receipts-v1'};
const day=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const get=(storage,key,fallback)=>{try{return JSON.parse(storage.getItem(key))??fallback}catch{return fallback}};
const put=(storage,key,value)=>{try{storage.setItem(key,JSON.stringify(value));return true}catch{return false}};
const clean=(x,n)=>typeof x==='string'?x.trim().slice(0,n):'';
const date=/^\d{4}-\d\d-\d\d$/;
function finish(state,now,storage){
 if(!state||!Number.isFinite(state.end)||state.end<1||state.end>now||!Number.isInteger(state.min)||state.min<1||state.min>360)return {kind:'inactive'};
 const end=new Date(state.end);
 if(!Number.isFinite(+end))return {kind:'inactive'};
 const id=clean(state.sessionId,90)||'legacy-focus-'+state.end;
 const raw=get(storage,keys.log,[]), receipts=get(storage,keys.receipts,[]);
 const rows=Array.isArray(raw)?raw:[], stamps=Array.isArray(receipts)?receipts:[];
 if(stamps.includes(id)||rows.some(x=>x?.focusId===id))return {kind:'already'};
 if(rows.length>=120)return {kind:'full'};
 const started=Number.isFinite(state.started)&&state.started>0&&state.started<=state.end?state.started:state.end-state.min*60000;
 const row={topic:clean(state.goal,115)||'Focus session',minutes:state.min,date:day(end),learned:'',next:'',started:new Date(started).toISOString(),focusId:id};
 if(typeof state.sourceDay==='string'&&date.test(state.sourceDay))row.sourceDay=state.sourceDay;
 if(!put(storage,keys.log,[row,...rows]))return {kind:'unavailable'};
 put(storage,keys.receipts,[id,...stamps].slice(0,240));
 return {kind:'logged',row};
}
if(typeof module!=='undefined'&&module.exports){module.exports={finish,day};return}
const report=(state,callback)=>{
 const run=()=>{
  let result;try{result=finish(state,Date.now(),localStorage)}catch{result={kind:'unavailable'}}
  if(result.kind==='logged')document.dispatchEvent(new CustomEvent('fieldnote-study-log-change',{detail:result.row}));
  callback?.(result);
  return result;
 };
 if(navigator.locks?.request)return navigator.locks.request('fieldnote-focus-log',run).catch(run);
 return Promise.resolve(run());
};
let wake=null;
function schedule(){
 if(wake!==null){clearTimeout(wake);wake=null}
 let s;try{s=get(localStorage,keys.timer,null)}catch{return}
 if(!s||!s.end)return;
 const wait=s.end-Date.now();
 if(wait<=0){report(s);return}
 wake=setTimeout(schedule,Math.min(wait+35,2147483000));
}
window.addEventListener('pageshow',schedule);
window.addEventListener('storage',e=>{if(e.key===keys.timer)schedule()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
window.FieldnoteStudyLoop={report,schedule};
schedule();
})();

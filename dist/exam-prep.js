'use strict';
const examPrepCore=(()=>{
 const day=86400000;
 const epoch=code=>{
  if(!/^\d{4}-\d{2}-\d{2}$/.test(code))return NaN;
  const n=Date.parse(code+'T12:00:00Z');
  return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===code?n:NaN;
 };
 const iso=n=>new Date(n).toISOString().slice(0,10);
 function topics(value){
  const entries=[], seen=new Set();
  for(const raw of String(value).split(/\r?\n/)){
   const m=raw.trim().match(/^(.*?)(?:\s*\|\s*([123]))?$/);const name=m?.[1]?.trim().slice(0,100);
   if(name&&!seen.has(name.toLowerCase())){seen.add(name.toLowerCase());entries.push({name,weight:+(m[2]||2)})}
   if(entries.length>=20)break;
  }
  return entries.sort((a,b)=>b.weight-a.weight);
 }
 function makePlan(start,end,per,to){
  const first=epoch(start), endDay=epoch(end), count=Math.round((endDay-first)/day);
  if(!Number.isInteger(count)||count<1||count>365||!to.length||!Number.isInteger(per)||per<1||per>7)return null;
  const n=Math.min(64,count,Math.ceil(count*per/7)), rows=[], used=to.map(()=>0);
  for(let i=0;i<n;i++){
   const date=iso(first+day*(n===1?0:Math.floor(i*(count-1)/(n-1))));
   if(i===n-1){rows.push({date,topic:'Mixed recall + review mistakes',review:true,done:false});continue}
   let j=0;
   // Give harder topics more minutes over repeated sessions, while cycling through otherwise equal topics.
   for(let k=1;k<to.length;k++)if(used[k]/to[k].weight<used[j]/to[j].weight)j=k;
   used[j]++;rows.push({date,topic:to[j].name,review:false,done:false});
  }
  return {rows,covered:used.filter(Boolean).length,topicCount:to.length};
 }
 const remain=(end,now)=>Math.max(0,Math.ceil((end-now)/1000));
 const pace=(secs,n)=>n?Math.floor(secs/n):null;
 const clock=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
 return {topics,makePlan,remain,pace,clock};
})();
if(typeof module!=='undefined')module.exports=examPrepCore;
if(typeof document!=='undefined')(()=>{
const $=id=>document.getElementById('ep-'+id), root=document.getElementById('exam-prep');if(!root)return;
const core=examPrepCore, namespace='aster-exam-prep-v1:', save=(k,v)=>{try{localStorage.setItem(namespace+k,JSON.stringify(v));return true}catch{return false}},
 read=(k,d)=>{try{return JSON.parse(localStorage.getItem(namespace+k))??d}catch{return d}};
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
const btn=(text,f)=>{const n=el('button',text);n.type='button';n.onclick=f;return n};
const dateCode=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>dateCode(new Date());
const localTomorrow=()=>{const d=new Date();d.setDate(d.getDate()+1);return dateCode(d)};
const pretty=s=>new Date(s+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
const hint=txt=>el('p',txt);
let plan=read('plan',null), room=read('room',null), mistakes=read('mistakes',[]), open=new Set(), prediction=null;
if(!Array.isArray(mistakes))mistakes=[];
const planStatus=text=>{$('plan-status').textContent=text};
function drawPlan(){
 const out=$('sessions');out.replaceChildren();if(!plan)return;
 const complete=plan.rows.filter(r=>r.done).length;
 planStatus(plan.name+' · '+complete+' of '+plan.rows.length+' sessions done'+(plan.covered<plan.topicCount?' · There are fewer topic sessions than topics. Fit the remaining topics into a mixed session.':''));
 for(const r of plan.rows){
  const li=el('li'), label=el('label'), box=el('input');box.type='checkbox';box.checked=r.done;
  box.onchange=()=>{r.done=box.checked;if(save('plan',plan)){$('plan-status').textContent=plan.rows.filter(x=>x.done).length+' of '+plan.rows.length+' sessions done.'}else planStatus('Could not save changes in this browser.')};
  label.append(box,document.createTextNode(' '+pretty(r.date)+' · '+r.topic+' · '+plan.minutes+' min'));li.append(label);out.append(li);
 }
}
$('date').min=localTomorrow();
if(plan){for(const [k,v] of Object.entries({name:plan.name,date:plan.date,per:plan.per,mins:plan.minutes,topics:plan.raw}))$(k).value=v;drawPlan()}
$('form').onsubmit=e=>{
 e.preventDefault();const name=$('name').value.trim(), date=$('date').value, per=+$('per').value, minutes=+$('mins').value, raw=$('topics').value;
 const result=core.makePlan(today(),date,per,core.topics(raw));
 if(!result||!name){planStatus('Enter an exam date within a year, a name, and at least one topic.');return}
 if(plan?.rows.some(x=>x.done)&&!window.confirm('Replace the existing exam plan and its checked sessions?'))return;
 plan={...result,name,date,per,minutes,raw};const ok=save('plan',plan);drawPlan();if(!ok)planStatus('Plan created for this visit only. Browser storage is unavailable.');
};
const roomStatus=txt=>{$('room-status').textContent=txt};let practiceTick=null;
function renderRoom(){const pane=$('room-active'), out=$('questions');pane.hidden=!room;out.replaceChildren();if(!room)return;
 for(let i=0;i<room.mark.length;i++){
  const item=room.mark[i], wrap=el('div'), l=el('label'), box=el('input');box.type='checkbox';box.checked=item.done;
  box.onchange=()=>{item.done=box.checked;if(!save('room',room))roomStatus('Could not save this practice session.');tick()};
  l.append(box,document.createTextNode(' '+(i+1)));l.setAttribute('aria-label','Question '+(i+1)+' answered');
  const flag=btn(item.flag?'Flagged':'Flag',()=>{item.flag=!item.flag;flag.textContent=item.flag?'Flagged':'Flag';flag.setAttribute('aria-pressed',String(item.flag));save('room',room);filterMarks()});
  flag.setAttribute('aria-label','Flag question '+(i+1));flag.setAttribute('aria-pressed',String(item.flag));
  wrap.append(l,flag);out.append(wrap);
 }
 filterMarks();tick();
}
function filterMarks(){[...$('questions').children].forEach((node,i)=>{node.hidden=$('flag-only').checked&&!room.mark[i].flag})}
function tick(){
 if(!room)return;
 const left=room.finish?0:core.remain(room.end,Date.now()), need=room.mark.filter(x=>!x.done).length, avg=core.pace(left,need);
 const clock=core.clock(left), summary=(room.mark.length-need)+' / '+room.mark.length+' answered'+(need&&left&&!$('clock').hidden?' · '+core.clock(avg)+' per unfinished question':'');
 if($('clock').textContent!==clock)$('clock').textContent=clock;
 if($('pace').textContent!==summary)$('pace').textContent=summary;
 if(!left&&!room.finish){room.finish='Time is up.';save('room',room);roomStatus(room.finish+' Review your flagged questions.')}
 $('end').disabled=Boolean(room.finish);
 if(!room.finish&&!document.hidden){if(practiceTick===null)practiceTick=setInterval(tick,1000);}
 else if(practiceTick!==null){clearInterval(practiceTick);practiceTick=null;}
}
$('room-form').onsubmit=e=>{
 e.preventDefault();const n=+$('count').value, m=+$('limit').value;
 if(!Number.isInteger(n)||n<1||n>200||!Number.isInteger(m)||m<1||m>240)return;
 if(room&&!room.finish&&core.remain(room.end,Date.now())&&!window.confirm('Replace the running practice session?'))return;
 room={end:Date.now()+m*60000,mark:Array.from({length:n},()=>({done:false,flag:false})),finish:''};
 $('flag-only').checked=false;$('clock').hidden=false;$('hide-timer').textContent='Hide timer';$('hide-timer').setAttribute('aria-pressed','false');
 const ok=save('room',room);renderRoom();roomStatus(ok?'Timer started. It keeps running if you reload.':'Timer started for this visit only.');
};
$('end').onclick=()=>{if(!room)return;room.finish='Practice finished.';save('room',room);tick();roomStatus('Practice finished. Review your flagged questions.')};
$('flag-only').onchange=filterMarks;
$('hide-timer').onclick=()=>{
 const hide=!$('clock').hidden;$('clock').hidden=hide;$('hide-timer').setAttribute('aria-pressed',String(hide));$('hide-timer').textContent=hide?'Show timer':'Hide timer';tick();
};
if(room){renderRoom();if(room.finish)roomStatus(room.finish+' Review your flagged questions.')}
document.addEventListener('visibilitychange',tick);
const logStatus=text=>{$('log-status').textContent=text};
const newId=()=>globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2)+Date.now();
function drawLog(){
 const out=$('mistakes');out.replaceChildren();
 const dueOnly=$('due-only').checked, rows=mistakes.filter(x=>!dueOnly||x.due<=today());
 if(!rows.length){out.append(hint(dueOnly?'No reviews due today.':'No mistakes saved yet.'));return}
 for(const item of rows){
  const entry=el('article'), toggle=el('details'), summary=el('summary',item.topic+' · Review '+pretty(item.due));toggle.open=open.has(item.id);
  toggle.ontoggle=()=>{if(toggle.open)open.add(item.id);else open.delete(item.id)};
  const actions=el('div');actions.className='sh-actions';
  actions.append(btn('Try tomorrow',()=>review(item,1)),btn('Got it · in 3 days',()=>review(item,3)),btn('Remove',()=>{if(window.confirm('Remove this correction?')){mistakes=mistakes.filter(x=>x.id!==item.id);save('mistakes',mistakes);drawLog()}}));
  toggle.append(summary,hint('Original attempt: '+item.error),hint('Correction: '+item.answer));
  if(item.cue)toggle.append(hint('Clue for next time: '+item.cue));
  toggle.append(actions);entry.append(toggle);out.append(entry);
 }
}
function review(item,days){
 const d=new Date();d.setDate(d.getDate()+days);item.due=dateCode(d);open.delete(item.id);
 const ok=save('mistakes',mistakes);drawLog();logStatus(ok?'Review set for '+pretty(item.due)+'.':'Next review updated for this visit only.');
}
function addMistake(topic,error,answer,cue){
 if(mistakes.length>=100){logStatus('Remove an old entry before adding another.');return false}
 mistakes.unshift({id:newId(),topic,error,answer,cue,due:localTomorrow()});const ok=save('mistakes',mistakes);drawLog();
 logStatus(ok?'Saved. Review tomorrow.':'Added for this visit only.');return true;
}
$('log-form').onsubmit=e=>{
 e.preventDefault();const [topic,error,answer,cue]=['m-topic','m-error','m-answer','m-cue'].map(k=>$(k).value.trim());
 if(!topic||!error||!answer){logStatus('Add a topic, original attempt, and correction.');return}
 if(addMistake(topic,error,answer,cue))e.target.reset();
};
$('due-only').onchange=drawLog;drawLog();
$('guess').onsubmit=e=>{
 e.preventDefault();const [q,a]=['g-q','g-a'].map(k=>$(k).value.trim());
 if(!q||!a)return;prediction={q,a};$('guess').hidden=true;$('prediction').textContent='Your prediction: '+a;$('feedback').hidden=false;$('g-check').focus();
};
function resetGuess(){prediction=null;$('guess').hidden=false;$('feedback').hidden=true;$('guess').reset();$('g-check').value=$('g-ref').value='';}
$('reset-guess').onclick=resetGuess;
$('save-guess').onclick=()=>{
 const value=$('g-check').value.trim();if(!prediction||!value){$('guess-status').textContent='Check the source and add the correction first.';return}
 if(addMistake(prediction.q,prediction.a,value,$('g-ref').value.trim())){resetGuess();$('guess-status').textContent='Prediction and correction added to your mistake log.'}
};
})();

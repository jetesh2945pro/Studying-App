'use strict';
const todayCore=(()=>{
 const date=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 const dateFmt=s=>new Date(s+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'});
 const arr=v=>Array.isArray(v)?v:[];
 function model({plan,tasks,events,sprints,flash,mistakes,log},now=new Date()){
  const day=date(now), pending=arr(plan?.rows).filter(r=>!r.done).sort((a,b)=>a.date.localeCompare(b.date));
  const duePlan=pending.find(x=>x.date<=day), nextPlan=pending[0];
  const items=arr(tasks).filter(x=>!x.done&&(x.due&&x.due<=day||x.remindAt&&Date.parse(x.remindAt)<=+now&&!x.reminderCleared)).sort((a,b)=>String(a.due||a.remindAt).localeCompare(String(b.due||b.remindAt)));
  const ahead=arr(events).filter(x=>Number.isFinite(x.instant)?x.instant>=+now:x.date>=day).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const due=v=>Object.values(v||{}).filter(x=>Number.isFinite(x?.at)&&x.at<=+now).length;
  const review={mistakes:arr(mistakes).filter(x=>x.due<=day).length,sprint:due(sprints),cards:due(flash)};
  const start=new Date(now);start.setDate(start.getDate()-6);
  const currentLog=arr(log).filter(x=>x.date>=date(start)&&x.date<=day);
  const minutes=currentLog.reduce((sum,l)=>sum+l.minutes,0);
  let next={title:'Try a quick Study Sprint',detail:'Three questions with feedback make a good warm-up.',link:'#study-sprint',label:'Open Study Sprint'};
  if(review.mistakes||review.sprint||review.cards){
   const path=review.mistakes?['mistake log','#ep-log']:review.sprint?['Study Sprint','#study-sprint']:['flashcards','#study-drills'];
   next={title:'Review what’s due',detail:'Start with your '+path[0]+'.',link:path[1],label:'Open due reviews'};
  }
  if(duePlan)next={title:duePlan.topic,detail:plan.name+' · '+plan.minutes+' minutes'+(duePlan.date<day?' · scheduled '+dateFmt(duePlan.date):' · planned for today'),link:'#ep-plan',label:'Open exam plan'};
  if(items.length)next={title:items[0].title,detail:'A task deadline or reminder is due.',link:'./#outlineTasks',label:'Open To-do'};
  return {next,nextPlan,review,items:items.slice(0,4),ahead:ahead.slice(0,4),minutes,days:new Set(currentLog.map(x=>x.date)).size};
 }
 function fold(line){
  const bytes=new TextEncoder();let part='', length=0, out=[];
  for(const c of line){const n=bytes.encode(c).length;if(length+n>75){out.push(part);part=' ';length=1}part+=c;length+=n}
  return [...out,part].join('\r\n');
 }
 function escape(s){return String(s).replace(/\\/g,'\\\\').replace(/\r?\n|\r/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g,'')}
 const utc=d=>d.toISOString().replace(/[-:]|\.\d+Z$/g,x=>x.endsWith('Z')?'Z':'');
 function exportPlan(plan,time,now=new Date()){
  if(!plan||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)||!Number.isFinite(plan.minutes)||plan.minutes<5||plan.minutes>180)return {count:0,text:''};
  const rows=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Fieldnote//Study Plan//EN','CALSCALE:GREGORIAN'];let count=0;
  for(const r of arr(plan.rows)){
   if(r.done||!/^\d{4}-\d{2}-\d{2}$/.test(r.date))continue;
   const start=new Date(r.date+'T'+time+':00');
   if(!Number.isFinite(+start)||date(start)!==r.date||start<=now||String(start.getHours()).padStart(2,'0')+':'+String(start.getMinutes()).padStart(2,'0')!==time)continue;
   const end=new Date(+start+plan.minutes*60000);
   let hash=2166136261;for(const ch of String(plan.name)+'|'+plan.date+'|'+r.date)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
   rows.push('BEGIN:VEVENT','UID:study-'+(hash>>>0).toString(16)+'@aster.local','DTSTAMP:'+utc(now),'DTSTART:'+utc(start),'DTEND:'+utc(end),'SUMMARY:'+escape(plan.name+' study: '+r.topic),'END:VEVENT');count++;
  }
  rows.push('END:VCALENDAR');return {count,text:count?rows.map(fold).join('\r\n')+'\r\n':''};
 }
 return {model,exportPlan,date,dateFmt};
})();
if(typeof module!=='undefined')module.exports=todayCore;
if(typeof document!=='undefined')(()=>{
 const $=id=>document.getElementById(id), root=$('study-today');if(!root)return;
 const base=todayCore, read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},
 store=(k,x)=>{try{localStorage.setItem(k,JSON.stringify(x));return true}catch{return false}};
 const text=(id,value)=>{$(id).textContent=value};
 const writeEl=(tag,value)=>{const item=document.createElement(tag);item.textContent=value;return item};
 const key='aster-study-checkin-v1';let scratch=read(key,[]);
 if(!Array.isArray(scratch))scratch=[];
 function refresh(){
  const plan=read('aster-exam-prep-v1:plan',null), now=new Date();
  const m=base.model({plan,tasks:read('aster-tasks-v1',[]),events:read('aster-coach-schedule-v1',[]),sprints:read('aster-sprint-v1',{}),flash:read('aster-srs-v1',{}),mistakes:read('aster-exam-prep-v1:mistakes',[]),log:scratch},now);
  text('today-date',now.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}));
  text('today-next-title',m.next.title);text('today-next-detail',m.next.detail);text('today-next-link',m.next.label);$('today-next-link').href=m.next.link;
  const bar=$('today-plan-progress'), rows=Array.isArray(plan?.rows)?plan.rows:[];
  bar.hidden=!rows.length;if(rows.length){bar.max=rows.length;bar.value=rows.filter(r=>r.done).length;}
  text('today-plan-text',rows.length?(bar.value+' of '+rows.length+' sessions done.'+(m.nextPlan?' Next: '+m.nextPlan.topic+' on '+base.dateFmt(m.nextPlan.date)+'.':' Plan complete.')):'Build a countdown plan to see your next session here.');
  text('today-reviews-text',Object.values(m.review).some(Boolean)?m.review.cards+' scheduled flashcards · '+m.review.sprint+' Sprint questions · '+m.review.mistakes+' mistakes due':'No scheduled reviews due. New cards still appear in their decks.');
  const events=$('today-events');events.replaceChildren();
  for(const t of m.items)events.append(writeEl('li',t.title+' · due'));
  for(const e of m.ahead.slice(0,Math.max(0,5-m.items.length))){
   const when=Number.isFinite(e.instant)?new Date(e.instant).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):base.dateFmt(e.date)+(e.time?' '+e.time:'');
   events.append(writeEl('li',e.title+' · '+when));
  }
  if(!events.children.length)events.append(writeEl('li','No due tasks or saved upcoming calendar items.'));
  text('today-week',m.minutes+' minutes logged on '+m.days+' '+(m.days===1?'day':'days')+' in the last seven days.');
  $('today-logs').replaceChildren(...scratch.slice(0,4).map((item,index)=>{
   const e=writeEl('li',base.dateFmt(item.date)+' · '+item.topic+' · '+item.minutes+' min'+(item.learned?' · Clicked: '+item.learned:'')+(item.next?' · Next: '+item.next:''));
   const b=writeEl('button','Remove');b.type='button';b.className='mini';b.setAttribute('aria-label','Remove study log for '+item.topic);
   b.onclick=()=>{if(!window.confirm('Remove this study session from your log?'))return;const next=scratch.filter((_,i)=>i!==index);if(store(key,next)){scratch=next;text('today-log-status','Study session removed.');refresh()}else text('today-log-status','Could not remove the saved session.')};e.append(' ',b);return e;
  }));
 }
 $('today-checkin').onsubmit=e=>{
  e.preventDefault();const fields=Object.fromEntries(new FormData(e.target)), topic=fields.topic.trim(), minutes=+fields.minutes;
  if(!topic||!Number.isInteger(minutes)||minutes<1||minutes>360)return;
  scratch.unshift({topic,minutes,date:base.date(new Date()),learned:fields.learned.trim(),next:fields.next.trim()});
  scratch=scratch.slice(0,120);const ok=store(key,scratch);
  text('today-log-status',ok?'Session saved in this browser.':'Session logged for this visit only.');
  e.target.reset();refresh();
 };
 $('today-calendar-form').onsubmit=e=>{
  e.preventDefault();const r=base.exportPlan(read('aster-exam-prep-v1:plan',null),$('today-calendar-time').value);
  if(!r.count){text('today-calendar-status','No unfinished future sessions at that time. Build a plan or choose a later start time.');return}
  const href=URL.createObjectURL(new Blob([r.text],{type:'text/calendar;charset=utf-8'}));
  const a=document.createElement('a');a.href=href;a.download='Fieldnote-study-plan.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),3000);
  text('today-calendar-status','Downloaded '+r.count+' '+(r.count===1?'session':'sessions')+'. Review the dates as you import to your calendar.');
 };
 document.getElementById('exam-prep')?.addEventListener('submit',()=>queueMicrotask(refresh));
 document.getElementById('exam-prep')?.addEventListener('change',e=>{if(e.target.matches('#ep-sessions input'))queueMicrotask(refresh)});
 window.addEventListener('focus',refresh);window.addEventListener('hashchange',refresh);
 window.addEventListener('storage',e=>{if(e.key===key)scratch=read(key,[]);refresh()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 refresh();
})();

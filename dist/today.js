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
  const review={mistakes:arr(mistakes).filter(x=>x.due<=day).length,sprint:due(sprints),cards:Object.entries(flash||{}).filter(([id,x])=>!/^mod1-psyc:seed(?:[0-9]|10|11)$/.test(id)&&Number.isFinite(x?.at)&&x.at<=+now).length};
  const start=new Date(now);start.setDate(start.getDate()-6);
  const currentLog=arr(log).filter(x=>x.date>=date(start)&&x.date<=day);
  const minutes=currentLog.reduce((sum,l)=>sum+l.minutes,0);
  let next={title:'Try a quick Study Sprint',detail:'Use your notes to make practice questions or flashcards.',link:'#study-sprint',label:'Open Study Sprint'};
  if(review.mistakes||review.sprint||review.cards){
   const path=review.mistakes?['mistake log','#ep-log']:review.sprint?['Study Sprint','#study-sprint']:['flashcards','#study-drills'];
   next={title:'Review what’s due',detail:'Start with your '+path[0]+'.',link:path[1],label:'Open due reviews'};
  }
  if(duePlan)next={title:duePlan.topic,detail:plan.name+' · '+plan.minutes+' minutes'+(duePlan.date<day?' · scheduled '+dateFmt(duePlan.date):' · planned for today'),link:'#ep-plan',label:'Open exam plan'};
  if(items.length)next={title:items[0].title,detail:'A task deadline or reminder is due.',link:'./#outlineTasks',label:'Open To-do'};
  return {next,nextPlan,review,items:items.slice(0,4),ahead:ahead.slice(0,4),minutes,days:new Set(currentLog.map(x=>x.date)).size};
 }
 function weekRows(log,now=new Date()){
  const grouped=new Map();
  for(const entry of arr(log)){
   if(!entry||typeof entry.date!=='string'||!Number.isFinite(entry.minutes)||entry.minutes<1)continue;
   const count=grouped.get(entry.date)||{minutes:0,sessions:0};
   count.minutes+=entry.minutes;count.sessions++;grouped.set(entry.date,count);
  }
  return Array.from({length:7},(_,index)=>{
   const day=new Date(now);day.setDate(day.getDate()+index-6);const key=date(day);
   return {date:key,day,...(grouped.get(key)||{minutes:0,sessions:0})};
  });
 }
 function fold(line){
  const bytes=new TextEncoder();let part='', length=0, out=[];
  for(const c of line){const n=bytes.encode(c).length;if(length+n>75){out.push(part);part=' ';length=1}part+=c;length+=n}
  return [...out,part].join('\r\n');
 }
 function escape(s){return String(s).replace(/\\/g,'\\\\').replace(/\r?\n|\r/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g,'')}
 const utc=d=>d.toISOString().replace(/[-:]|\.\d+Z$/g,x=>x.endsWith('Z')?'Z':'');
 const localStamp=d=>date(d)+'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
 function sessionCalendar(row,value,now=new Date()){
  if(!row||typeof row.topic!=='string'||!row.topic.trim()||!Number.isInteger(row.minutes)||row.minutes<1||row.minutes>360||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))return null;
  const start=new Date(value);if(!Number.isFinite(+start)||localStamp(start)!==value)return null;
  const end=new Date(+start+row.minutes*60000),title='Study: '+row.topic.trim();
  let hash=2166136261;for(const ch of title+'|'+value+'|'+row.minutes)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Fieldnote//Study check-in//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:checkin-'+(hash>>>0).toString(16)+'@fieldnote.local','DTSTAMP:'+utc(now),'DTSTART:'+utc(start),'DTEND:'+utc(end),'SUMMARY:'+escape(title),'END:VEVENT','END:VCALENDAR'];
  const google=new URL('https://calendar.google.com/calendar/render');
  google.search=new URLSearchParams({action:'TEMPLATE',text:title,dates:utc(start)+'/'+utc(end)});
  return {text:lines.map(fold).join('\r\n')+'\r\n', google:google.href};
 }
 function sessionNotes(row){
  const line=s=>String(s||'').replace(/[\r\n]+/g,' ').trim();
  const title=line(row.topic).replace(/[\\#*_~`|<>\[\]]/g,ch=>'\\'+ch);
  return ['# '+title,'','Date: '+line(row.date),'Time studied: '+row.minutes+' minutes',...(row.learned?['','What clicked: '+line(row.learned)]:[]),...(row.next?['','Next time: '+line(row.next)]:[]),''].join('\n');
 }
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
 return {model,exportPlan,date,dateFmt,weekRows,localStamp,sessionCalendar,sessionNotes};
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
  const m=base.model({plan,tasks:read('aster-tasks-v1',[]),events:read('aster-coach-schedule-v1',[]),flash:read('aster-srs-v1',{}),mistakes:read('aster-exam-prep-v1:mistakes',[]),log:scratch},now);
  text('today-date',now.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}));
  const edition=$('today-edition');if(edition){edition.dateTime=base.date(now);edition.textContent=now.toLocaleDateString('en-US',{month:'short'})+' ’'+String(now.getFullYear()).slice(-2)}
  text('today-next-title',m.next.title);text('today-next-detail',m.next.detail);text('today-next-link',m.next.label);$('today-next-link').href=m.next.link;
  const bar=$('today-plan-progress'), rows=Array.isArray(plan?.rows)?plan.rows:[];
  bar.hidden=!rows.length;if(rows.length){bar.max=rows.length;bar.value=rows.filter(r=>r.done).length;}
  text('today-plan-text',rows.length?(bar.value+' of '+rows.length+' sessions done.'+(m.nextPlan?' Next: '+m.nextPlan.topic+' on '+base.dateFmt(m.nextPlan.date)+'.':' Plan complete.')):'Build a countdown plan to see your next session here.');
  text('today-reviews-text',Object.values(m.review).some(Boolean)?m.review.cards+' scheduled flashcards · '+m.review.mistakes+' mistakes due':'No scheduled reviews due. New cards still appear in their decks.');
  const events=$('today-events');events.replaceChildren();
  for(const t of m.items)events.append(writeEl('li',t.title+' · due'));
  for(const e of m.ahead.slice(0,Math.max(0,5-m.items.length))){
   const when=Number.isFinite(e.instant)?new Date(e.instant).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):base.dateFmt(e.date)+(e.time?' '+e.time:'');
   events.append(writeEl('li',e.title+' · '+when));
  }
  if(!events.children.length)events.append(writeEl('li','No due tasks or saved upcoming calendar items.'));
  renderLog(now);
 }
 const logForm=$('today-checkin'), fields=logForm.elements;
 const presets=[...logForm.querySelectorAll('[data-checkin-min]')];
 let selectedDay=null, editing=null, shareItem=null;
 const share=$('today-share'), startField=$('today-share-start'), google=$('today-share-google');
 const press=(node,state)=>node.setAttribute('aria-pressed',String(state));
 function syncPreset(){for(const button of presets)press(button,button.dataset.checkinMin===fields.minutes.value);}
 function setEdit(row=null){
  editing=row;logForm.reset();
  if(row){fields.topic.value=row.topic;fields.minutes.value=row.minutes;fields.learned.value=row.learned||'';fields.next.value=row.next||'';}
  $('today-log-save').textContent=row?'Save changes':'Log session';$('today-log-cancel').hidden=!row;syncPreset();
 }
 function logButton(label,fn){
  const b=writeEl('button',label);b.type='button';b.className='mini';b.onclick=fn;return b;
 }
 function saveDownload(data,type,name){
  const url=URL.createObjectURL(new Blob([data],{type})),link=document.createElement('a');
  link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2500);
 }
 function syncCalendar(){
  const out=base.sessionCalendar(shareItem,startField.value);
  google.href=out?.google||'https://calendar.google.com/';return out;
 }
 function openShare(item){
  shareItem=item;
  const stamp=new Date(item.started||'');
  startField.value=Number.isFinite(+stamp)?base.localStamp(stamp):item.date+'T16:00';
  text('today-share-topic',item.topic+' · '+item.minutes+' min');
  text('today-share-status','');share.hidden=false;syncCalendar();
  $('today-share-heading').focus();
 }
 startField.addEventListener('input',syncCalendar);
 google.onclick=e=>{if(!$('today-share-calendar').reportValidity()||!syncCalendar()){e.preventDefault();text('today-share-status','Choose a valid local start time.')}};
 $('today-share-calendar').onsubmit=e=>{
  e.preventDefault();const out=syncCalendar();if(!out){text('today-share-status','Choose a valid local start time.');return;}
  saveDownload(out.text,'text/calendar;charset=utf-8','Fieldnote-session.ics');
  text('today-share-status','Calendar file downloaded. Open it to review and import the event.');
 };
 $('today-share-md').onclick=()=>{
  if(!shareItem)return;saveDownload(base.sessionNotes(shareItem),'text/markdown;charset=utf-8','Fieldnote-session-notes.md');
  text('today-share-status','Notes downloaded. Import the file in Notion or add it as a source in NotebookLM.');
 };
 $('today-share-close').onclick=()=>{share.hidden=true;shareItem=null;$('today-log-all').focus();};
 function renderLog(now){
  if(!Array.isArray(scratch))scratch=[];
  const days=base.weekRows(scratch,now), minutes=days.reduce((sum,d)=>sum+d.minutes,0);
  const sessions=days.reduce((sum,d)=>sum+d.sessions,0),activeDays=days.filter(d=>d.sessions).length;
  text('today-week',minutes+' min · '+sessions+' '+(sessions===1?'session':'sessions')+' · '+activeDays+'/7 days');
  if(selectedDay&&!days.some(day=>day.date===selectedDay))selectedDay=null;
  press($('today-log-all'),!selectedDay);
  const highest=Math.max(1,...days.map(d=>d.minutes));
  const wrap=$('today-log-days'), focus=document.activeElement?.dataset?.day;
  wrap.replaceChildren(...days.map((day,index)=>{
   const b=logButton('',()=>{selectedDay=selectedDay===day.date?null:day.date;renderLog(new Date());});
   const long=day.day.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'});
   b.dataset.day=day.date;press(b,selectedDay===day.date);
   b.setAttribute('aria-label',(index===6?'Today, ':'')+long+', '+day.minutes+' minutes, '+day.sessions+' '+(day.sessions===1?'session':'sessions'));
   if(index===6)b.dataset.today='';
   const bar=writeEl('span','');bar.className='fn-checkin-bar';bar.setAttribute('aria-hidden','true');bar.style.setProperty('--filled',Math.round(day.minutes/highest*100)+'%');
   const count=writeEl('span',String(day.minutes)+'m');count.className='fn-checkin-count';
   b.append(writeEl('span',index===6?'Today':day.day.toLocaleDateString(undefined,{weekday:'short'})),bar,count);return b;
  }));
  if(focus){[...wrap.children].find(b=>b.dataset.day===focus)?.focus({preventScroll:true});}
  const items=scratch.filter(x=>x&&typeof x.topic==='string'&&(!selectedDay||x.date===selectedDay)).slice(0,selectedDay?120:8);
  text('today-log-filter',selectedDay?(base.dateFmt(selectedDay)+' · '+(items.length?items.length+' '+(items.length===1?'session':'sessions'):'No sessions logged')):items.length?'Recent sessions':'No sessions yet. Log your first one above.');
  $('today-logs').replaceChildren(...items.map(item=>{
   const row=writeEl('li',''), summary=writeEl('div',''), title=writeEl('strong',item.topic), meta=writeEl('small',base.dateFmt(item.date)+' · '+item.minutes+' min');
   summary.append(title,meta);
   if(item.learned)summary.append(writeEl('p','Clicked: '+item.learned));
   if(item.next)summary.append(writeEl('p','Next: '+item.next));
   const actions=writeEl('div','');actions.className='fn-checkin-row-actions';
   const edit=logButton('Edit',()=>{setEdit(item);text('today-log-status','Editing '+item.topic+'.');fields.topic.focus();});
   edit.setAttribute('aria-label','Edit study log for '+item.topic);
   const remove=logButton('Remove',()=>{
    if(!window.confirm('Remove this study session from your log?'))return;
    const next=scratch.filter(x=>x!==item);
    if(store(key,next)){scratch=next;if(shareItem===item){shareItem=null;share.hidden=true;}if(editing===item)setEdit();text('today-log-status','Study session removed.');refresh();$('today-log-all').focus({preventScroll:true});}
    else text('today-log-status','Could not remove the saved session.');
   });
   remove.setAttribute('aria-label','Remove study log for '+item.topic);
   const shareButton=logButton('Calendar & export',()=>openShare(item));
   shareButton.setAttribute('aria-label','Calendar and export for '+item.topic);
   actions.append(shareButton,edit,remove);row.append(summary,actions);return row;
  }));
 }
 for(const button of presets)button.onclick=()=>{fields.minutes.value=button.dataset.checkinMin;syncPreset();};
 fields.minutes.addEventListener('input',syncPreset);
 $('today-log-all').onclick=()=>{selectedDay=null;renderLog(new Date());};
 $('today-log-cancel').onclick=()=>{setEdit();text('today-log-status','Edit canceled.');fields.topic.focus();};
 logForm.onsubmit=e=>{
  e.preventDefault();const v=Object.fromEntries(new FormData(e.target)), topic=v.topic.trim(),minutes=+v.minutes;
  if(!topic||!Number.isInteger(minutes)||minutes<1||minutes>360)return;
  const now=new Date(), row={topic,minutes,date:editing?.date||base.date(now),learned:v.learned.trim(),next:v.next.trim()};
  if(editing?.focusId)row.focusId=editing.focusId;
  if(editing?.sourceDay)row.sourceDay=editing.sourceDay;
  if(editing?.started)row.started=editing.started;else if(!editing)row.started=new Date(+now-minutes*60000).toISOString();
  if(editing&&!scratch.includes(editing)){text('today-log-status','That entry changed in another tab. Cancel and reopen it to edit.');return;}
  const isEdit=Boolean(editing), next=isEdit?scratch.map(x=>x===editing?row:x):[row,...scratch].slice(0,120);
  const ok=store(key,next);
  if(isEdit&&!ok){text('today-log-status','Could not save changes. Your previous entry is unchanged.');return;}
  if(shareItem&&editing===shareItem){share.hidden=true;shareItem=null;}
  scratch=next;selectedDay=row.date;setEdit();
  text('today-log-status',ok?(isEdit?'Changes saved.':'Session logged.'):'Session logged for this visit only.');
  refresh();fields.topic.focus({preventScroll:true});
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
 document.addEventListener('fieldnote-study-log-change',()=>{scratch=read(key,[]);refresh()});
 window.addEventListener('focus',refresh);window.addEventListener('hashchange',refresh);
 window.addEventListener('storage',e=>{if(e.key===key)scratch=read(key,[]);refresh()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 refresh();
})();

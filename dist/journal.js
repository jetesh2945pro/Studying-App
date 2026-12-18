/* A small plan for this sitting. Minutes are a budget, never a claim of time spent. */
(()=>{
'use strict';
const S=window.FieldnoteSyllabus,C=window.FieldnoteCourse,{read,write,get}=S;
const sessionKey='fn-session-v1',tasks='aster-tasks-v1',plans='fieldnote-plan-v2',history='fn-progress-v3';
const list=k=>{const r=read(k);return Array.isArray(r)?r:[]};
const el=(tag,t='',cl='')=>{const x=document.createElement(tag);x.className=cl;x.textContent=t;return x};
function button(t,fn,c=''){const b=el('button',t,c);b.type='button';b.onclick=fn;return b}
function go(k,label){const a=el('a',label,'j-go');a.href=S.pages[k][1];a.onclick=()=>sheet.close();return a}
const sheet=el('dialog','','j-sheet'),body=el('div','','j-body'),title=el('h2'),header=el('header'),status=el('p','','j-status');
title.id='j-heading';title.tabIndex=-1;sheet.setAttribute('aria-labelledby',title.id);status.role='status';
header.append(title,button('Close',()=>sheet.close()));sheet.append(header,body,status);document.body.append(sheet);
function open(label){
 title.textContent=label;body.replaceChildren();status.textContent='';
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0;title.focus({preventScroll:true})
}
function save(k,obj){if(write(k,obj))return true;status.textContent='Storage full or unavailable. Your previous work is unchanged.';return false}
function input(label,type,value,n){
 const l=el('label',label),i=el('input');i.type=type;i.value=value;if(n)i.maxLength=n;l.append(i);return [l,i]
}
function capture(){
 open('Quick Capture');
 const form=el('form'),[label,what]=input('Add to Reminders','text','',140),[due,date]=input('Due date · optional','date','');
 what.id='j-what';date.id='j-date';what.required=true;
 const quick=el('div','','j-picks');
 for(const [t,d] of [['Today',0],['Tomorrow',1],['No date',null]])quick.append(button(t,()=>{date.value=d===null?'':C.add(C.day(),d)}));
 const preview=el('output','','rc-preview'),suggest=button('',()=>{});
 function display(){
  const v=what.value.trim(),match=v.match(/^(.+?)\s+(today|tomorrow|\d{4}-\d\d-\d\d)$/i);
  const d=match&&(/today/i.test(match[2])?C.day():/tomorrow/i.test(match[2])?C.add(C.day(),1):match[2]);
  suggest.hidden=!d||!C.valid(d)||!!date.value;
  if(!suggest.hidden){
   suggest.textContent='Use '+d+' as the due date';
   suggest.onclick=()=>{what.value=match[1];date.value=d;display();what.focus()}
  }
  preview.textContent=(v||'New reminder')+'  ·  '+(date.value?new Date(date.value+'T12:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'}):'No date');
  [...quick.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(date.value===[C.day(),C.add(C.day(),1),''][i])))
 }
 what.placeholder='Try “Read chapter 3 tomorrow”';what.oninput=date.oninput=quick.onclick=display;display();
 form.append(label,suggest,due,quick,preview,el('button','Save reminder','j-hot'));body.append(form);what.focus();
 form.onsubmit=e=>{
  e.preventDefault();
  const title=what.value.trim(),due=date.value,all=list(tasks);
  if(!title||due&&!C.valid(due)){status.textContent='Check the title and date.';return}
  if(all.length>=200||all.some(t=>!t.done&&C.clean(t.title)===C.clean(title)&&t.due===due)){status.textContent=all.length>=200?'Reminder list full.':'Already in Plan.';return}
  const task={id:crypto.randomUUID(),title,due,done:false};
  if(!save(tasks,[...all,task]))return;
  function sync(){document.dispatchEvent(new Event('fieldnote-tasks-change'));window.dispatchEvent(new Event('journal-refresh'))}
  sync();open('Saved in Plan');
  body.append(el('p',title+' · '+(due||'Undated')),go('planning','Open Plan'),button('Undo',()=>{
   const current=list(tasks),found=current.find(t=>t.id===task.id);
   if(JSON.stringify(found)!==JSON.stringify(task)){status.textContent='This reminder has changed. Edit it in Plan.';return}
   if(save(tasks,current.filter(t=>t.id!==task.id))){sync();sheet.close()}
  }))
 }
}
let previous,hashed;
const course=()=>{const t=get()?.text||'';if(t!==previous){previous=t;hashed=C.hash(t)}return hashed};
function current(){const x=read(sessionKey);return x?.course===course()&&Array.isArray(x.steps)&&x.at<x.steps.length?x:null}
function recommend(){
 const s=get(),day=C.day(),pref=read('fieldnote-diary-next-v1',{}),all=list(tasks).filter(x=>!x.done);
 const booked=list(plans).filter(x=>!x.done&&x.date<=day).sort((a,b)=>Number(b.locked)-Number(a.locked)||a.date.localeCompare(b.date));
 const note=read('aster-notebook-vault-v1')?null:read('aster-note');
 const cards=[...C.extract(s.text,s.name).cards,...C.extract(note?.body||'','Notes').cards];
 const weak=list(history).filter(x=>x.misses&&x.streak<2&&cards.some(c=>x.id===c.id)).sort((a,b)=>a.due.localeCompare(b.due)||b.misses-a.misses)[0];
 const choice=C.recommend(all,pref,day,weak&&weak.due<=day),t=choice.task,b=booked[0];
 let target=s.name,why='Practice from this syllabus.',id='';
 if(t&&(!b||choice.why==='You pinned this'||t.due&&t.due<=C.add(day,2))){
  target=t.title;why=choice.why+(t.due?' · '+t.due:'')+(pref.difficulty?.[t.id]==='hard'?' · marked hard':'');id=t.id
 }else if(b){target=b.title;why=(b.locked?'Protected':'Planned')+' session · '+b.minutes+' min'}
 else if(weak){target=weak.term;why=weak.misses+' missed attempts · revisit '+weak.due}
 return {target,why,id,weak,all,booked,cards,minutes:Math.min(90,Math.max(10,Number(b&&!id?b.minutes:S.settings().minutes)||30))}
}
function stepsFor(n,goal,r){
 const a=[],weak=r.weak,rest=n>=40?5:0,review=Math.min(8,Math.floor(n*.2)),warm=Math.min(5,Math.ceil(n*.13)),end=n>=20?3:1;
 const work=n-rest-warm-review-end,assignment=!/quiz|exam|test|recall|review|midterm|final/i.test(goal)&&goal!==get().name;
 const step=(m,k,t,tip)=>a.push({m,k,t,tip:tip.slice(0,480)});
 step(warm,'notebook','Recall first','Close the source. Write what you know about '+goal+' and one question you still have.');
 if(rest){step(Math.ceil(work/2),'focus','One focused pass','Work on '+goal+'. Stop at a natural checkpoint.');step(rest,'focus','Take a break','Step away from the screen. No logging needed.')}
 const focus=assignment||!r.cards.length;
 step(rest?Math.floor(work/2):work,focus?'focus':'study-sprint',focus?'Make progress':'Test yourself',focus?'Choose one concrete result for '+goal+'. Use the clock for this block.':'Answer from memory, then explain each correction in your own words.');
 step(review,weak?'reviews':r.cards.length?'study-sprint':'notebook',weak?'Revisit a miss':'Check your recall',weak?'Try '+weak.term+' again. Explain what changed before revealing the answer.':'Compare your answer with the source. Write one thing you left out.');
 step(end,'planning','Leave a starting point','Schedule the next attempt while you remember what was hard.');
 return a
}
function design(){
 open('Plan this sitting');
 const r=recommend(),[tl,target]=input('I want to work on','text',r.target,160),[ml,minutes]=input('Minutes available','number',r.minutes);
 target.className='j-target';minutes.min=10;minutes.max=90;
 const picks=el('div','','j-picks'),alts=el('div','','j-picks'),why=el('p',r.why),steps=el('ol','','j-steps'),budget=el('strong','','j-budget');
 const dial=el('input','','rc-dial');dial.type='range';dial.min=10;dial.max=90;dial.setAttribute('aria-label','Adjust study minutes');
 const ribbon=el('div','','rc-ribbon');ribbon.setAttribute('aria-hidden','true');
 dial.oninput=()=>{minutes.value=dial.value;update()};
 let draft=[];
 const paint=()=>{
  steps.replaceChildren();ribbon.replaceChildren();dial.value=minutes.value;dial.setAttribute('aria-valuetext',dial.value+' minutes');
  draft.forEach(x=>{const part=el('i');part.style.flex=x.m;ribbon.append(part)});
  budget.textContent=draft.reduce((n,x)=>n+x.m,0)+' min';
  draft.forEach((x,i)=>{
   const li=el('li');li.append(el('b',x.t),el('span',x.m+' min'));
   if(i){const up=button('↑',()=>{[draft[i-1],draft[i]]=[draft[i],draft[i-1]];paint();steps.children[Math.max(1,i-1)].querySelector('button')?.focus();status.textContent=x.t+' moved to step '+i},'j-move');up.setAttribute('aria-label','Move '+x.t+' earlier');li.append(up)}
   steps.append(li)
  })
 };
 const update=()=>{
  const goal=target.value.trim();why.textContent=goal===r.target?r.why:'Your choice · existing dates stay put.';
  draft=goal&&minutes.value&&minutes.checkValidity()?stepsFor(+minutes.value,goal,r):[];paint();
  for(const b of picks.children)b.setAttribute('aria-pressed',String(parseInt(b.textContent)===+minutes.value))
 };
 target.oninput=minutes.oninput=update;
 for(const n of [10,20,30,45,60])picks.append(button(n+' min',()=>{minutes.value=n;update()}));
 for(const t of new Set([...r.all,...r.booked].map(t=>t.title).concat(get().name)))alts.append(button(t,()=>{target.value=t.slice(0,160);update()}));
 body.append(tl,why,alts,ml,dial,picks,budget,ribbon,steps,button('Start this plan',()=>{
  if(!draft.length){status.textContent='Choose a topic and 10–90 whole minutes.';return}
  const prior=current();
  if(prior&&!confirm('Replace your current step list? Completed study logs and planned dates will stay.'))return;
  const x={course:course(),target:target.value.trim(),steps:draft,at:0,id:crypto.randomUUID()};
  if(save(sessionKey,x)){refresh();follow(x)}
 },'j-hot'));
 if(current())body.append(button('Keep current plan',()=>follow(current())));
 update()
}
function refresh(){
 const s=current(),nav=document.querySelector('.fn-nav,.wb-header,.fm-header');
 if(nav){
  let b=nav.querySelector('.j-return');
  if(!s)b?.remove();
  else{
   if(!b){b=button('',()=>follow(current()),'j-return');nav.append(b)}
   b.textContent='Step '+(s.at+1)+'/'+s.steps.length;b.setAttribute('aria-label','My session · '+s.steps[s.at].t);b.title=s.target
  }
 }
 document.querySelectorAll('.j-build').forEach(b=>{const x=current();b.textContent=x?'My session · '+(x.at+1)+'/'+x.steps.length:'Plan my time'})}
function follow(x){
 if(!x)return design();
 const step=x.steps[x.at];open(x.target);
 const meter=el('progress');meter.max=x.steps.length;meter.value=x.at;meter.setAttribute('aria-label','Steps completed');
 body.append(meter,el('p','STEP '+(x.at+1)+' / '+x.steps.length+'   ·   '+step.m+' MIN','j-eyebrow'),el('h3',step.t),el('p',step.tip));
 const advance=d=>{
  if(JSON.stringify(read(sessionKey))!==JSON.stringify(x)){status.textContent='Your session changed in another tab. Close and reopen it.';return}
  const next={...x,at:x.at+d};
  if(!save(sessionKey,next))return;
  refresh();if(current())return follow(next);
  open('Session complete');body.append(el('p','Your steps are complete. Focus logs timed work separately. Add any untimed study in your check-in.'),go('study-today','Back to Today'),go('planning','View Plan'),button('Undo last step',()=>{if(JSON.stringify(read(sessionKey))===JSON.stringify(next)&&save(sessionKey,x)){refresh();follow(x)}}))
 };
 if(step.k==='planning'){
  const prior=list(plans).find(s=>s.sitting===x.id),r=recommend();
  const suggested='Recall '+(r.weak?.term||x.target);
  if(prior)body.append(el('p','Saved · '+prior.title+' · '+prior.date));
  else{
   const date=r.weak?.due>C.day()?r.weak.due:C.add(C.day(),1);
   const wrap=el('div');
   const form=Journal.schedule({title:suggested.slice(0,160),date,minutes:Math.min(20,S.settings().minutes||15),sitting:x.id},s=>{
    wrap.replaceChildren(el('p','Saved · '+s.title+' · '+s.date));window.dispatchEvent(new Event('journal-refresh'))
   });
   const update=()=>{
    const d=form.querySelector('input[type=date]').value;
    const used=list(plans).filter(t=>!t.done&&t.date===d).reduce((n,t)=>n+t.minutes,0);
    const cfg=S.settings(),budget=(cfg.days||[0,1,2,3,4,5,6]).includes(new Date(d+'T12:00').getDay())?cfg.minutes||25:0;
    info.textContent=used+' of '+budget+' min booked.'+(used+Number(form.querySelector('input[type=number]').value)>budget?' Over budget. Try a shorter session or change the date.':'')
   };
   const info=el('p','','j-small');form.addEventListener('input',update);update();wrap.append(form,info);body.append(wrap)
  }
 }else if(step.t!=='Take a break'){
  const dest=go(step.k,'Open '+S.pages[step.k][0]+' →');
  if(step.k==='focus')dest.addEventListener('click',()=>{
   const timer=read('aster-timer');
   if(timer?.paused||timer?.end>Date.now())return;
   try{localStorage.setItem('fieldnote-focus-goal-v1',x.target.slice(0,120));
    write('aster-timer',{min:step.m,remaining:step.m*60,end:0});window.dispatchEvent(new Event('fieldnote-timer-set'));
    const i=document.querySelector('#fn-focus-goal');if(i)i.value=x.target.slice(0,120)
   }catch{}
  });
  body.append(dest)
 }
 body.append(button('Finish step',()=>advance(1),'j-hot'));
 if(x.at)body.append(button('Undo step',()=>advance(-1)));
 body.append(button('Replan',design),el('p','Use the Step button to return from any tool. The checklist never adds estimated minutes to your log.','j-small'));
}
function actions(){
 const row=el('div','','j-actions');
 row.append(button('Plan my time',()=>follow(current()),'j-build'),button('+ Capture',capture,'j-add'));
 return row
}
function mount(){
 for(const root of [document.querySelector('.diary-lead>div'),document.querySelector('#desk')]){
  if(root&&!root.querySelector('.j-actions'))(root.id==='desk'?root.firstElementChild:root.querySelector('.diary-actions')).after(actions())
 }
 refresh()
}
window.Journal={actions,refresh,capture,plan:()=>follow(current()),current};
window.addEventListener('hashchange',()=>{if(sheet.open)sheet.close()});
window.addEventListener('pageshow',mount);window.addEventListener('storage',refresh);mount();
})();

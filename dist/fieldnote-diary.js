'use strict';
(()=>{
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const keyPattern=/^\d{4}-\d\d-\d\d$/;
const levels=['normal','easy','hard'];
function rank(list, difficulty, now=new Date()){
 const today=dateKey(now);
 const due=t=>keyPattern.test(t.due||'')?t.due:'9999-12-31';
 const score=t=>({hard:2,normal:1,easy:0}[difficulty[t.id]]??1);
 return (Array.isArray(list)?list:[]).filter(t=>t&&typeof t.id==='string'&&typeof t.title==='string'&&!t.done)
 .slice().sort((a,b)=>Number(due(b)<today)-Number(due(a)<today)||due(a).localeCompare(due(b))||score(b)-score(a));
}
function rec(review,flash,now=new Date()){
 const t=dateKey(now);
 const n=(Array.isArray(review)?review:[]).filter(x=>typeof x?.q==='string'&&typeof x.a==='string'&&keyPattern.test(x.due||'')&&x.due<=t).length;
 const f=Object.entries(flash||{}).filter(([id,x])=>!/^mod1-psyc:seed(?:[0-9]|10|11)$/.test(id)&&Number.isFinite(x?.at)&&x.at<=+now).length;
 return n?{id:'recall',label:n+' recall '+(n===1?'prompt':'prompts')+' due',href:'study.html#focus-reviews'}:f?{id:'flash',label:f+' '+(f===1?'flashcard':'flashcards')+' due',href:'study.html#study-drills'}:null;
}
function boardText(value, columns=22){
 const chars=Array.from(String(value).trim().replace(/\s+/g,' ').toLocaleUpperCase());
 if(!chars.length)return [];
 if(chars.length<=columns)return [chars.join('')];
 let split=chars.slice(0,columns+1).lastIndexOf(' ');
 if(split<Math.ceil(columns*.55))split=columns;
 const tail=Array.from(chars.slice(split).join('').trimStart());
 return [chars.slice(0,split).join('').trimEnd(),tail.length>columns?tail.slice(0,columns-1).join('').trimEnd()+'…':tail.join('')];
}
if(typeof module!=='undefined'&&module.exports){module.exports={rank,rec,dateKey,boardText};return}
const $=s=>document.getElementById(s), host=$('diary-title');
if(!host)return;
const make=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node};
const nodeBtn=(text,action)=>{const n=make('button',text);n.type='button';n.className='diary-small';n.onclick=action;return n};
const get=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const put=(k,data)=>{try{localStorage.setItem(k,JSON.stringify(data));return true}catch{return false}};
const box=key=>{const v=get(key,{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{}};
const entryKey='fieldnote-diary-v1', prefsKey='fieldnote-diary-next-v1', doneKey='fieldnote-diary-done-v1';
const note=$('diary-note'), restart=$('diary-next'), day=$('diary-day'), status=$('diary-status');
const pre=()=>box(prefsKey);
const openDiaryDate=new URLSearchParams(location.search).get('diary')||'';
function selectFocusTask(t){
 if(typeof timer==='undefined'||!t)return false;
 if(timer.end||timer.paused){location.hash='focus';$('timerStatus').textContent='Your current session is still here. Finish or reset it before switching tasks.';return true}
 const field=$('fn-focus-goal');field.value=t.title.slice(0,120);
 window.fieldnotePendingFocus={title:field.value,sourceDay:t.sourceDay};
 field.dispatchEvent(new Event('input',{bubbles:true}));
 location.hash='focus';requestAnimationFrame(()=>{field.focus({preventScroll:true})});
 return true;
}
window.FieldnoteDiaryFocus=selectFocusTask;
const todo=()=>{const result=get('aster-tasks-v1',[]);return Array.isArray(result)?result:[]};
const current=()=>rank(todo(),pre().difficulty||{});
const review=()=>rec(get('fieldnote-focus-recall-v1',[]),get('aster-srs-v1',{}));
const localDay=()=>dateKey(new Date());
let selected='', previous='', action=null, refreshDay=localDay();
function readDay(){
 const s=box(entryKey)[day.value]||{};note.value=typeof s.note==='string'?s.note:'';restart.value=typeof s.next==='string'?s.next:'';
 status.textContent='';renderProgress();
}
function saveEntry(){
 if(!keyPattern.test(day.value))return;
 const data=box(entryKey);
 if(note.value.trim()||restart.value.trim())data[day.value]={note:note.value,next:restart.value};else delete data[day.value];
 status.textContent=put(entryKey,data)?'Saved on this device.':'Not saved: browser storage is unavailable.';
}
function renderProgress(){
 const raw=get('aster-study-checkin-v1',[]), sessions=(Array.isArray(raw)?raw:[]).filter(t=>t&&t.date===day.value&&Number.isFinite(t.minutes)&&typeof t.topic==='string');
 const completed=box(doneKey)[day.value], done=Array.isArray(completed)?completed:[];
 const list=$('diary-finished');list.replaceChildren();
 const summary=[];
 if(sessions.length)summary.push(sessions.reduce((a,b)=>a+b.minutes,0)+' min studied');
 if(done.length)summary.push(done.length+' '+(done.length===1?'task':'tasks')+' completed');
 $('diary-totals').textContent=summary.length?summary.join(' · '):'Your completed tasks and logged sessions will show here.';
 for(const t of done)if(typeof t?.title==='string')list.append(make('li',t.title));
 for(const s of sessions)list.append(make('li',s.topic+' · '+s.minutes+' min'));
}
function dateStamp(){
 const n=new Date();
 $('diary-date').dateTime=localDay();
 $('diary-date').textContent=n.toLocaleDateString('en-US',{month:'short'})+' ’'+String(n.getFullYear()).slice(-2);
}
let lastCells=[], lastBoardText="";
function flap(value,identity=value,replay=false){
 if(identity===previous&&!replay)return;
 previous=identity;lastBoardText=value;
 const panel=$('diary-flap'),rows=boardText(value);
 if(!rows.length)return;
 const frag=document.createDocumentFragment(), next=[];
 for(const [row,line] of rows.entries()){
  const r=make('div');r.className='split-line';
  next[row]=Array.from(line);
  for(const [col,ch] of next[row].entries()){
   const old=replay?' ':lastCells[row]?.[col]||' ';
   const glyph=value=>value===' '?'\u00a0':value;
   const tile=make('div');tile.className='split-tile';
   for(const [className,letter] of [['split-top',ch],['split-bottom',ch],['split-fall',old],['split-rise',ch]]){
    const half=make('b');half.className='split-half '+className;half.append(make('i',glyph(letter)));tile.append(half);
   }
   if(ch!==old){tile.classList.add('split-changed');tile.style.setProperty('--split-delay',Math.min(410,row*45+col*17)+'ms')}
   if(!lastCells.length&&col>0&&col%11===0&&ch!==' ')tile.classList.add('split-heat');
   r.append(tile);
  }
  frag.append(r);
 }
 panel.replaceChildren(frag);lastCells=next;
}
function render(){
 const ts=current(), due=review(), override=pre().override;
 const picked=ts.find(t=>override==='t:'+t.id);
 action=picked?{type:'task',task:picked,why:'Pinned by you'}:
 due&&override==='r:'+due.id?{type:'review',due,why:'Pinned by you'}:
 ts[0]?.due&&ts[0].due<localDay()?{type:'task',task:ts[0],why:'Earliest overdue deadline'}:
 due?{type:'review',due,why:'A review is due now'}:
 ts[0]?{type:'task',task:ts[0],why:ts[0].due?'Earliest upcoming deadline':'First open task without a deadline'}:null;
 const link=$('diary-open'), next=$('diary-next-title'), why=$('diary-next-reason');
 if(action?.type==='task'){
  const t=action.task;flap(t.title,'t:'+t.id+':'+t.title);next.textContent=t.title;
  why.textContent=action.why+(t.due?' · '+new Date(t.due+'T12:00').toLocaleDateString(undefined,{month:'short',day:'numeric'}):'')+(pre().difficulty?.[t.id]==='hard'?' · Hard':'');
  link.href='./#outlineTasks';link.textContent='Open to-do';
 }else if(action?.type==='review'){
  flap(action.due.label,'r:'+action.due.label);next.textContent=action.due.label;why.textContent=action.why;link.href=action.due.href;link.textContent='Start review';
 }else{
  flap('Ready to study');next.textContent='Choose one thing to work on';why.textContent='Add a task or start with your own study file.';link.href='study.html#study-sprint';link.textContent='Open Study Sprint';
 }
 $('diary-done').hidden=$('diary-task-focus').hidden=action?.type!=='task';renderProgress();
}
function logTask({id,title,done}){
 if(typeof id!=='string'||typeof title!=='string')return;
 const data=box(doneKey), d=localDay();
 for(const k of Object.keys(data))if(Array.isArray(data[k])){data[k]=data[k].filter(x=>x?.id!==id);if(!data[k].length)delete data[k]}
 if(done)data[d]=[...(data[d]||[]),{id,title}].slice(-200);
 put(doneKey,data);renderProgress();timeline?.refresh();
}
function complete(){
 if(action?.type!=='task')return;
 const t=typeof tasks!=='undefined'&&Array.isArray(tasks)?tasks.find(t=>t.id===action.task.id):null;
 if(!t||typeof taskWrite!=='function')return;
 t.done=true;logTask(t);taskWrite('Task completed.');$('diary-open').focus();
}
function addTask(title,sourceDay){
 if(typeof tasks==='undefined'||!Array.isArray(tasks)||tasks.length>=200||typeof taskWrite!=='function')return false;
 if(typeof title!=='string'||!title.trim())return false;
 tasks.push({id:crypto.randomUUID(),title:title.trim().slice(0,140),due:'',done:false,...(keyPattern.test(sourceDay||'')?{sourceDay}:{})});
 taskWrite('Task added from the study diary.');return true;
}
const dialog=$('diary-choice');
function populate(){
 const options=$('diary-options'), state=pre(), r=review();options.replaceChildren();
 const pin=id=>{const p=pre();p.override=id;
  if(!put(prefsKey,p)){dialog.close();status.textContent='The selection could not be saved.';return}
  dialog.close();render();
 };
 options.append(nodeBtn('Use recommended next step',()=>pin('')));
 if(r)options.append(nodeBtn(r.label,()=>pin('r:'+r.id)));
 for(const t of current()){
  const row=make('div');row.className='diary-choose-row';
  const label=make('label','Difficulty '), pick=make('select');pick.setAttribute('aria-label','Difficulty for '+t.title);
  for(const value of levels){const option=make('option',value[0].toUpperCase()+value.slice(1));option.value=value;pick.append(option)}
  pick.value=state.difficulty?.[t.id]||'normal';
  pick.onchange=()=>{const p=pre();p.difficulty={...(p.difficulty||{}),[t.id]:pick.value};if(!put(prefsKey,p))status.textContent='Difficulty could not be saved.';render()};
  label.append(pick);row.append(nodeBtn(t.title,()=>pin('t:'+t.id)),label);options.append(row);
 }
}
const reduceFlap=matchMedia('(prefers-reduced-motion: reduce)');
const scrollFlap=$('diary-flap');let scrollYBefore=scrollY,rolled=0,flipCooldown=0,scrollPending=0;
function showScrollFlap(){
 if(reduceFlap.matches||document.hidden)return;
 const r=scrollFlap.getBoundingClientRect();
 if(r.bottom<=0||r.top>=innerHeight||Math.min(r.bottom,innerHeight)-Math.max(r.top,0)<Math.min(24,r.height*.5))return;
 flipCooldown=performance.now();scrollFlap.dataset.scrollFlip=String((Number(scrollFlap.dataset.scrollFlip)||0)+1);flap(lastBoardText,previous,true);
}
addEventListener('scroll',()=>{
 const y=scrollY;rolled+=Math.abs(y-scrollYBefore);scrollYBefore=y;
 if(scrollPending)clearTimeout(scrollPending);
 if(rolled>=30&&performance.now()-flipCooldown>800){rolled=0;showScrollFlap();}
 scrollPending=setTimeout(()=>{if(rolled>=30&&performance.now()-flipCooldown>800)showScrollFlap();rolled=0;scrollPending=0},140);
},{passive:true});
$('diary-override').onclick=()=>{populate();if(!dialog.open)dialog.showModal()};
$('diary-done').onclick=complete;
day.max=localDay();day.value=keyPattern.test(openDiaryDate)&&openDiaryDate<=day.max?openDiaryDate:localDay();dateStamp();day.onchange=readDay;note.oninput=restart.oninput=saveEntry;readDay();render();
document.addEventListener('fieldnote-task-toggle',e=>logTask(e.detail||{}));
document.addEventListener('fieldnote-tasks-change',render);
function update(){if(localDay()!==refreshDay){if(day.value===refreshDay){day.value=localDay();readDay()}refreshDay=localDay();day.max=refreshDay;dateStamp()}render();timeline?.refresh()}
addEventListener('pageshow',update);addEventListener('storage',update);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});
const desk=$('diary-desk-stage'), loadDesk=$('diary-load-desk'), globeButton=$('diary-open-globe');
let pending;
const timeline=window.FieldnoteTimeline?.mount($('diary-timeline'),{dayInput:day});
document.addEventListener('fieldnote-study-log-change',renderProgress);
$('diary-task-focus').onclick=()=>selectFocusTask(action?.task);
const chooseText=()=>(note.value.slice(note.selectionStart,note.selectionEnd)||'').trim();
const convert=$('diary-convert'), convertTitle=$('diary-convert-title'), convertForm=$('diary-convert-form'),
 convertField=$('diary-convert-text'), convertAnswer=$('diary-convert-answer'), answerLabel=$('diary-convert-answer-label'), convertStatus=$('diary-convert-status');
let convertMode='', fromDay='';
function syncSelection(){
 const selected=chooseText();
 $('diary-to-task').disabled=$('diary-to-card').disabled=!selected;
 $('diary-selection-hint').textContent=selected?selected.length+' characters selected. Turn them into a task or card.':'Highlight a line to turn it into a task or card.';
}
let lastSelection='';
for(const event of ['select','input','pointerup','keyup'])note.addEventListener(event,()=>{lastSelection=chooseText();syncSelection()});
for(const b of document.querySelectorAll('[data-diary-prefix]'))b.onclick=()=>{
 const position=note.selectionStart, start=position===0?0:note.value.lastIndexOf('\n',position-1)+1;
 if(note.value.length+b.dataset.diaryPrefix.length>note.maxLength)return;
 note.setRangeText(b.dataset.diaryPrefix,start,start,'preserve');note.focus();note.dispatchEvent(new Event('input',{bubbles:true}));
};
function newConversion(type){
 const selected=chooseText()||lastSelection;if(!selected)return;
 convertMode=type;fromDay=day.value;const card=type==='card';
 convertTitle.textContent=card?'Make a flashcard':'Make a task';
 $('diary-convert-label').textContent=card?'Question':'Task title';
 const context=$('diary-convert-context');context.textContent='From your diary · '+fromDay;
 convertField.maxLength=card?500:140;convertField.value=card?'':selected.replace(/\s+/g,' ').slice(0,140);
 convertAnswer.hidden=answerLabel.hidden=!card;convertAnswer.required=card;
 convertAnswer.value=card?selected.slice(0,1400):'';convertStatus.textContent='';
 convert.showModal();convertField.focus();if(!card)convertField.select();
}
$('diary-to-task').onclick=()=>newConversion('task');$('diary-to-card').onclick=()=>newConversion('card');
$('diary-convert-cancel').onclick=()=>convert.close();
convertForm.onsubmit=e=>{
 e.preventDefault();const text=convertField.value.trim();if(!text)return;
 if(convertMode==='task'){
  if(!addTask(text,fromDay)){convertStatus.textContent='Could not add the task. Check whether your planner is full.';return}
  convert.close();status.textContent='Added to your planner with a link back to this entry.';
 }else{
  const answer=convertAnswer.value.trim();if(!answer)return;const key='aster-study-decks-v1', stored=get(key,[]);
  const list=Array.isArray(stored)?stored:[];const id='fieldnote-diary-cards', old=list.find(d=>d.id===id);
  if((!old&&list.length>=30)||(old?.cards?.length>=100)){convertStatus.textContent='The flashcard deck is full.';return}
  const card={id:crypto.randomUUID(),q:text.slice(0,500),a:answer.slice(0,1400),sourceDay:fromDay};
  const deck={id,name:'Diary flashcards',cards:[card,...(old?.cards||[])]};
  if(!put(key,[...list.filter(d=>d.id!==id),deck])){convertStatus.textContent='Could not save this card. Your diary is unchanged.';return}
  convert.close();const a=make('a','Open diary flashcards');a.href='study.html?deck='+id+'#study-drills';status.replaceChildren('Saved to your diary deck. ',a);
 }
};
const expand=$('diary-expand-writing');
expand.onclick=()=>{
 const on=!document.body.hasAttribute('data-diary-writing');
 document.body.toggleAttribute('data-diary-writing',on);expand.setAttribute('aria-pressed',String(on));expand.textContent=on?'Back to diary':'Expand writing';
 if(on)note.focus();else expand.focus();
};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!e.defaultPrevented&&!document.querySelector('dialog[open]')&&document.body.hasAttribute('data-diary-writing'))expand.click();
});
function mountStudyPile(host){
 const tool=host.querySelector('.fn-object-2 .fn-open');if(!tool||!window.FieldnotePile)return;
 const section=make('section');section.className='fn-focus-station';section.hidden=true;section.setAttribute('aria-label','Study pile');
 const body=make('div');
 section.tabIndex=-1;section.append(body);host.append(section);
 let pile;
 const open=()=>{section.hidden=false;pile=pile||window.FieldnotePile.mount(body);tool.setAttribute('aria-expanded','true');return pile};
 tool.textContent='Study pile';tool.setAttribute('aria-expanded','false');
 tool.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();
  if(!section.hidden){section.hidden=true;tool.setAttribute('aria-expanded','false');return}
  open();section.scrollIntoView({block:'nearest'});section.focus({preventScroll:true});
 });
 for(const event of ['dragenter','dragover']){
  tool.addEventListener(event,e=>{if(e.dataTransfer?.types?.includes('Files')){e.preventDefault();e.dataTransfer.dropEffect='copy';tool.classList.add('fn-pile-drop-active')}});
 }
 tool.addEventListener('dragleave',()=>tool.classList.remove('fn-pile-drop-active'));
 tool.addEventListener('drop',e=>{
  const file=e.dataTransfer?.files?.[0];if(!file)return;e.preventDefault();tool.classList.remove('fn-pile-drop-active');open()?.openFile(file);section.scrollIntoView({block:'nearest'});
 });
}
function mountDeskFocus(host){
 const tool=host.querySelector('.fn-object-1 .fn-open');
 if(!tool||!window.FieldnoteFocusUI)return;
 const section=make('section');section.className='fn-focus-station';section.hidden=true;section.setAttribute('aria-label','Focus at the desk');
 const heading=make('h3','Focus station'), body=make('div');
 heading.tabIndex=-1;section.append(heading,body);host.append(section);
 let dispose;
 tool.setAttribute('aria-expanded','false');
 tool.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();section.hidden=!section.hidden;tool.setAttribute('aria-expanded',String(!section.hidden));
  if(!section.hidden){dispose=dispose||window.FieldnoteFocusUI.mount(body);section.scrollIntoView({block:'nearest'});heading.focus({preventScroll:true})}
 });
}
function loadAsset(tag,attr,url){return new Promise((ok,fail)=>{const el=make(tag);el[attr]=url;if(tag==='link')el.rel='stylesheet';el.onload=ok;el.onerror=()=>{el.remove();fail(Error('Could not load the desk asset.'))};document.head.append(el)})}
async function showDesk(){
 if(!desk.hidden)return true;
 loadDesk.disabled=globeButton.disabled=true;loadDesk.textContent='Opening…';
 try{
  if(!pending)pending=Promise.all([loadAsset('link','href','fieldnote-desk.css?v=44'),window.FieldnoteDesk?Promise.resolve():loadAsset('script','src','fieldnote-desk.js?v=44'),window.FieldnoteMat?Promise.resolve():loadAsset('script','src','fieldnote-mat.js'),window.FieldnotePile?Promise.resolve():loadAsset('script','src','fieldnote-pile.js'),loadAsset('link','href','fieldnote-pile.css')]);
  await pending;
  if(!desk.dataset.mounted){window.FieldnoteDesk.mount(desk);window.FieldnoteMat?.mount(desk);mountDeskFocus(desk);mountStudyPile(desk);desk.dataset.mounted='1'}
  desk.hidden=false;loadDesk.textContent='Hide desk';loadDesk.setAttribute('aria-expanded','true');return true;
 }catch{pending=null;loadDesk.textContent='Retry opening the desk';status.textContent='The desk didn’t load. The other study tools still work.'}
 finally{loadDesk.disabled=globeButton.disabled=false}
}
loadDesk.onclick=()=>{if(desk.hidden){showDesk();return}desk.hidden=true;loadDesk.textContent='Open the desk';loadDesk.setAttribute('aria-expanded','false')};
globeButton.onclick=async()=>{if(await showDesk())desk.dispatchEvent(new CustomEvent('fieldnote:open-globe',{detail:globeButton}))};
window.FieldnoteWidgets?.mount($('diary-widgets'),{addTask,drawFocus:window.FieldnoteFocusUI?.mount,openTool:id=>{
 if(id==='focus')$('fn-focus-launch').click();else location.href='study.html#focus-reviews';
}});
})();

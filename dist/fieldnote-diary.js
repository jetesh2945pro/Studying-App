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
 const f=Object.values(flash||{}).filter(x=>Number.isFinite(x?.at)&&x.at<=+now).length;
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
 $('diary-done').hidden=action?.type!=='task';renderProgress();
}
function logTask({id,title,done}){
 if(typeof id!=='string'||typeof title!=='string')return;
 const data=box(doneKey), d=localDay();
 for(const k of Object.keys(data))if(Array.isArray(data[k])){data[k]=data[k].filter(x=>x?.id!==id);if(!data[k].length)delete data[k]}
 if(done)data[d]=[...(data[d]||[]),{id,title}].slice(-200);
 put(doneKey,data);renderProgress();
}
function complete(){
 if(action?.type!=='task')return;
 const t=typeof tasks!=='undefined'&&Array.isArray(tasks)?tasks.find(t=>t.id===action.task.id):null;
 if(!t||typeof taskWrite!=='function')return;
 t.done=true;logTask(t);taskWrite('Task completed.');$('diary-open').focus();
}
function addTask(title){
 if(typeof tasks==='undefined'||!Array.isArray(tasks)||tasks.length>=200||typeof taskWrite!=='function')return false;
 if(typeof title!=='string'||!title.trim())return false;
 tasks.push({id:crypto.randomUUID(),title:title.trim().slice(0,140),due:'',done:false});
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
$('diary-replay').onclick=()=>{
 const announcement=$('diary-replay-status');
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){announcement.classList.remove('sr');announcement.textContent='Animation is off because your device requests reduced motion.';return}
 announcement.classList.add('sr');announcement.textContent='Replaying Next Up.';
 flap(lastBoardText,previous,true);
};
$('diary-override').onclick=()=>{populate();if(!dialog.open)dialog.showModal()};
$('diary-done').onclick=complete;
day.value=day.max=localDay();dateStamp();day.onchange=readDay;note.oninput=restart.oninput=saveEntry;readDay();render();
document.addEventListener('fieldnote-task-toggle',e=>logTask(e.detail||{}));
document.addEventListener('fieldnote-tasks-change',render);
function update(){if(localDay()!==refreshDay){if(day.value===refreshDay){day.value=localDay();readDay()}refreshDay=localDay();day.max=refreshDay;dateStamp()}render()}
addEventListener('pageshow',update);addEventListener('storage',update);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});
const desk=$('diary-desk-stage'), loadDesk=$('diary-load-desk'), globeButton=$('diary-open-globe');
let pending;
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
  if(!pending)pending=Promise.all([loadAsset('link','href','fieldnote-desk.css?v=39'),window.FieldnoteDesk?Promise.resolve():loadAsset('script','src','fieldnote-desk.js?v=39'),window.FieldnoteMat?Promise.resolve():loadAsset('script','src','fieldnote-mat.js')]);
  await pending;
  if(!desk.dataset.mounted){window.FieldnoteDesk.mount(desk);window.FieldnoteMat?.mount(desk);mountDeskFocus(desk);desk.dataset.mounted='1'}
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

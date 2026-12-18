'use strict';
(() => {
const $=id=>document.getElementById(id), main=document.querySelector('main'), body=document.body;
if(!main)return;
const header=document.querySelector('.fn-top');
if(header){
 let last=Math.max(0,window.scrollY), travel=0, frame=0;
 function revealHeader(){body.removeAttribute('data-fn-nav-hidden');travel=0;}
 function syncHeader(){
  frame=0;
  const y=Math.max(0,window.scrollY), delta=y-last;last=y;body.toggleAttribute('data-fn-nav-small',y>36);
  if(y<24||header.querySelector(':focus-visible')){revealHeader();return;}
  if(!delta)return;
  if(Math.sign(travel)!==Math.sign(delta))travel=0;
  travel+=delta;
  if(travel>16&&y>header.offsetHeight){revealHeader();}
  else if(travel< -12)revealHeader();
 }
 header.addEventListener('focusin',revealHeader);
 window.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(syncHeader);},{passive:true});
 window.addEventListener('pageshow',()=>{last=Math.max(0,window.scrollY);revealHeader();});
}
const shortcuts=$('fn-shortcuts'), keys=$('fn-shortcuts-open');
const mac=/Mac|iPad|iPhone/.test(navigator.platform||'');
document.querySelectorAll('[data-fn-alt]').forEach(n=>n.textContent=mac?'Option':'Alt');
keys?.addEventListener('click',()=>{if(shortcuts&&!shortcuts.open)shortcuts.showModal()});
const bindings={KeyT:'study-today',KeyP:'study-sprint',KeyN:'notebook'};
window.addEventListener('keydown',event=>{
 if(event.defaultPrevented||event.repeat||event.isComposing||!event.altKey||!event.shiftKey||event.metaKey||event.ctrlKey||document.querySelector('dialog[open]'))return;
 const target=event.target;
 if(target?.isContentEditable||target?.closest?.('input,textarea,select,[role="textbox"]'))return;
 const link=event.code==='KeyA'?$('coachOpen'):document.querySelector('[data-fn-route="'+(bindings[event.code]||'')+'"]');
 if(link){event.preventDefault();link.click();}
});

const routeKey=()=>{try{return decodeURIComponent(location.hash.slice(1))}catch{return ''}};
const mark=key=>document.querySelectorAll('[data-fn-route]').forEach(a=>{if(a.dataset.fnRoute===key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
const jump=node=>{if(node)requestAnimationFrame(()=>node.scrollIntoView({block:'start'}))};
const resumeKey='fieldnote-recent-tool-v1';
const resumeRoutes={
 focus:['Focus','index.html#focus'],check:['Check','index.html#check'],desk:['Workspace','index.html#desk'],
 reviews:['Review','study.html#reviews'],planning:['Plan','study.html#planning'],guide:['Study guide','study.html#guide'],
 board:['Whiteboard','whiteboard.html'],motion:['Motion Studio','motion-studio.html'],
 'lab':['Search','#lab'],'notebook':['Notebook','#notebook'],'outlineTasks':['To-do','#outlineTasks'],
 'study-today':['Today','study.html#study-today'],'study-sprint':['Study Sprint','study.html#study-sprint'],
 'study-drills':['Flashcards','study.html#study-drills'],'cornell':['Cornell notes','study.html#cornell'],
 'exam-prep':['Exam Prep','study.html#exam-prep'],'grade-lab':['Grade Lab','study.html#grade-lab'],
 'memory-lab':['Memory Lab','study.html#memory-lab'],'study-math':['Math tools','study.html#study-math']
};
function record(key){if(Object.hasOwn(resumeRoutes,key)){try{localStorage.setItem(resumeKey,key)}catch{}}}
function renderResume(){
 const a=$('fn-resume');
 if(!a)return;
 let previous;try{previous=localStorage.getItem(resumeKey)}catch{}
 const route=previous&&Object.hasOwn(resumeRoutes,previous)?resumeRoutes[previous]:null;
 a.hidden=!route;if(route){a.href=route[1];a.textContent='Continue '+route[0];a.setAttribute('aria-label',a.textContent);
 const icon=document.createElement('span');icon.textContent='→';icon.setAttribute('aria-hidden','true');a.append(icon);
 }else a.removeAttribute('href');
}
const names={research:'Search sources',notes:'Notebook',tasks:'To-do',check:'Check',focus:'Focus timer',calendar:'Calendar export',plan:'Planner',saved:'Saved'};
if(body.classList.contains('fn-home')){
 window.fnWorkspace=name=>{if(!names[name])return;record({research:'lab',notes:'notebook',tasks:'outlineTasks',focus:'focus',check:'check'}[name]);body.dataset.fnView='workspace';$('fn-work-title').textContent=names[name];mark(name==='notes'||name==='tasks'?'notebook':name==='research'?'lab':name==='focus'?'focus':'')};
 function homeRoute(){
  const key=routeKey(), modes={check:'check',lab:'research',notebook:'notes',outlineTasks:'tasks',focus:'focus','calendar-export':'calendar','saved-tool':'saved','planner-tool':'plan'};
  if(key==='check-downloads'||key==='privacy'||key==='backup-tools'){body.dataset.fnView=key==='check-downloads'?'check':key==='backup-tools'?'privacy':key;mark('');jump($(key));return}
  if(modes[key]){
   record(key);
   if(typeof show==='function'){show(modes[key]);if(['research','plan','saved'].includes(modes[key])&&typeof setMode==='function')setMode(modes[key]);}
   else window.fnWorkspace(modes[key]);
   if(key==='outlineTasks')jump($(key));return;
  }
  body.dataset.fnView='start';mark('');if(key==='desk')record('desk');renderResume();if(key==='diary')requestAnimationFrame(()=>{if(routeKey()==='diary')window.scrollTo(0,0)});
 }
 $('fn-focus-launch')?.addEventListener('click',()=>{
  location.hash='focus';
  if(typeof newTimer==='function'){
   renderClock();
   if(!timer.end && !timer.paused && (timer.remaining===timer.min*60 || timer.remaining===0)){
    newTimer(15);$('start').click();
   }
  }
 });
 const topQuery=$('fn-top-query');
 topQuery?.form.addEventListener('submit',event=>{
  if(typeof federatedSearch!=='function')return;
  event.preventDefault();
  const q=topQuery.value.trim().replace(/\s+/g,' ').slice(0,160);
  if(!q){topQuery.focus();return;}
  if(routeKey()!=='lab')history.pushState(null,'','#lab');
  if(body.dataset.fnView!=='workspace'||mode!=='research'||$('baseWork').hidden){show('research');setMode('research');}
  federatedSearch(q);$('query').focus({preventScroll:true});jump($('lab'));
 });
 window.addEventListener('pageshow',renderResume);
 window.addEventListener('hashchange',homeRoute);window.addEventListener('DOMContentLoaded',()=>{
  const url=new URL(location.href), q=(url.searchParams.get('q')||'').trim().slice(0,160);
  if(q){
   url.searchParams.delete('q');url.hash='lab';history.replaceState(history.state,'',url);
  }
  homeRoute();
  if(q){$('query').value=q;$('fn-top-query').value=q;$('promptForm').requestSubmit();}
 },{once:true});
 return;
}
const pieces=[...main.querySelectorAll(':scope > section[id]')];
function studyRoute(){
 const key=routeKey(), target=$(key), active=pieces.find(n=>n===target||n.contains(target));
 body.dataset.fnSection=active?.id||'directory';mark(active?.id||'');record(active?.id);
 pieces.forEach(p=>{p.hidden=active?p!==active:p.id!=='tools';});
 if(active&&active!==target)jump(target);else window.scrollTo(0,0);
}
window.addEventListener('hashchange',studyRoute);studyRoute();body.dataset.routed='';
const toolFilter=$('fn-tool-filter');
$('fn-study-find')?.addEventListener('click',()=>{
 if(location.hash!=='#tools')location.hash='tools';
 requestAnimationFrame(()=>toolFilter?.focus());
});
toolFilter?.addEventListener('input',()=>{
 const terms=toolFilter.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
 let count=0;
 for(const group of main.querySelectorAll('.fn-tool-group')){
  let groupCount=0;
  for(const row of group.querySelectorAll('li')){
   row.hidden=!terms.every(t=>row.textContent.toLocaleLowerCase().includes(t));if(!row.hidden)groupCount++;
  }
  group.hidden=!groupCount;count+=groupCount;
 }
 $('fn-tool-empty').hidden=Boolean(count);
});
})();
'use strict';
let queryLabel='', category='all', queryCache=[], sourceErrors=[], searchPending=0;
const cloudRoot='https://aster-cloud-research.alluringcairn32.chatgpt.site/';
const wikiEndpoint='https://en.wikipedia.org/w/api.php', paperEndpoint='https://api.crossref.org/works', bookEndpoint='https://openlibrary.org/search.json';
function linkFor(q){
 const topic=q.trim().slice(0,160), linkOut=new URL('https://www.google.com/search');
 if(topic)linkOut.searchParams.set('q',topic);
 el('webSearch').href=topic?linkOut.href:'https://www.google.com/';
 el('cloudSearch').href=topic?cloudRoot+'#q='+encodeURIComponent(topic):cloudRoot;
}
function filterSearch(items){return category==='all'?items:items.filter(x=>(x.provider||'wiki')===category)}
function updateSearch(){
 el('searchTools').hidden=mode!=='research'||!queryLabel;
 const total=filterSearch(current).length;
 el('searchMeta').textContent=queryLabel?(total+' '+(total===1?'result':'results')+' for “'+queryLabel+'”'+(searchPending?' · checking '+searchPending+' more '+(searchPending===1?'provider':'providers'):'')+(sourceErrors.length?' · '+sourceErrors.join(' and ')+' unavailable':'')):'';
 document.querySelectorAll('[data-filter-source]').forEach(b=>b.setAttribute('aria-pressed',String(category===b.dataset.filterSource)));
}
const cacheSearch=new Map();
async function fetchSources(url,signal){const r=await fetch(url,{credentials:'omit',signal});if(!r.ok)throw Error('Unavailable');return r.json()}
function queryUrls(q){
 const w=new URL(wikiEndpoint),p=new URL(paperEndpoint),b=new URL(bookEndpoint);
 w.search=new URLSearchParams({action:'query',generator:'search',gsrsearch:q,gsrnamespace:'0',gsrlimit:'5',prop:'extracts',exintro:'1',explaintext:'1',exchars:'275',formatversion:'2',format:'json',origin:'*'});
 p.search=new URLSearchParams({'query.bibliographic':q,rows:'5',filter:'type:journal-article',select:'DOI,title,container-title,published,author,type'});
 b.search=new URLSearchParams({q,fields:'key,title,author_name,first_publish_year',limit:'5',lang:'en'});
 return [w,p,b];
}
const stopTerms=new Set('a an and are as at be can did do does for from had has have how i in is it of on or should the to was what when where which who why will with would you your'.split(' '));
const queryTerms=value=>value.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
function sortSources(sources,q){
 const words=queryTerms(q).filter(w=>!stopTerms.has(w));
 const phrase=words.join(' ');
 const rank=x=>{
  const tokens=queryTerms(x.title), title=tokens.join(' '), titleWords=new Set(tokens);
  const hits=words.filter(w=>titleWords.has(w)).length;
  return (phrase&&title===phrase?35:phrase&&title.includes(phrase)?12:0)+hits*4+x.providerRank;
 };
 return sources.map(x=>({x,value:rank(x)})).sort((a,b)=>b.value-a.value||a.x.title.localeCompare(b.x.title)).map(e=>e.x);
}
function normalizeWiki(data){
 if(data.error)throw Error('Wikipedia unavailable');
 return (data.query?.pages||[]).filter(x=>Number.isSafeInteger(x.pageid)&&typeof x.title==='string').map((x,i)=>({kind:'source',provider:'wiki',id:x.pageid,title:x.title,summary:x.extract||'',providerRank:1.25-(x.index||i)*.15}));
}
function normalizePapers(data){
 return (data.message?.items||[]).filter(x=>typeof x.DOI==='string'&&/^10\.\d{4,9}\/.{1,250}$/i.test(x.DOI)&&typeof x.title?.[0]==='string').map((x,i)=>{
  const year=x.published?.['date-parts']?.[0]?.[0], venue=x['container-title']?.[0], authors=(x.author||[]).slice(0,3).map(a=>a.family||a.name).filter(Boolean);
  return {kind:'source',provider:'paper',id:x.DOI,title:x.title[0].slice(0,320),authors,year,summary:[authors.join(', '),venue,year].filter(Boolean).join(' · ')||'Open the DOI for publication details.',providerRank:1.2-i*.15};
 });
}
function normalizeBooks(data){
 return (data.docs||[]).flatMap((x,i)=>{
  const id=String(x.key||'').split('/').pop();
  if(!/^OL[0-9]+W$/.test(id)||typeof x.title!=='string')return [];
  const authors=Array.isArray(x.author_name)?x.author_name.filter(a=>typeof a==='string').slice(0,3):[];
  const year=Number.isInteger(x.first_publish_year)?x.first_publish_year:'';
  return [{kind:'source',provider:'book',id,title:x.title.slice(0,320),authors,year,summary:[authors.join(', '),year].filter(Boolean).join(' · ')||'Open the record to check editions and availability.',providerRank:1.1-i*.14}];
 });
}
function paintSearch(){
 const out=el('results'), focused=document.activeElement;
 const source=out.contains(focused)?focused.closest('[data-source-key]'):null;
 const role=focused?.matches('[data-book]')?'[data-book]':focused?.matches('[data-compare]')?'[data-compare]':focused?.matches('[data-cite-link]')?'[data-cite-link]':'a';
 const key=source?.dataset.sourceKey;
 render();updateSearch();
 if(key){const restored=[...out.querySelectorAll('[data-source-key]')].find(x=>x.dataset.sourceKey===key);restored?.querySelector(role)?.focus({preventScroll:true});}
 if(!filterSearch(current).length)el('results').innerHTML=searchPending?'<p>Looking for more sources…</p>':'<p>No results in this view. Try another topic or use Wider web search.</p>';
}
async function federatedSearch(q){
 q=q.trim().replace(/\s+/g,' ').slice(0,160);if(!q)return;
 const cacheKey=q.toLocaleLowerCase();
 if(searchPending&&activeSearch&&!activeSearch.signal.aborted&&queryLabel.toLocaleLowerCase()===cacheKey&&mode==='research'&&!el('baseWork').hidden)return;
 const id=++activeRequest;
 activeSearch?.abort();const ctr=new AbortController();activeSearch=ctr;
 const timeout=setTimeout(()=>ctr.abort(),11500);
 current=[];queryCache=[];sourceErrors=[];category='all';queryLabel=q;searchPending=0;
 document.dispatchEvent(new Event('aster-search'));
 el('query').value=q;linkFor(q);
 const shown=()=>id===activeRequest&&mode==='research'&&!el('baseWork').hidden;
 try{
  const cached=cacheSearch.get(cacheKey);
  if(cached&&Date.now()-cached.at<5*60*1000){current=[...cached.rows];queryCache=[...current];paintSearch();announce(current.length+' results');return}
  if(cached)cacheSearch.delete(cacheKey);
  const [w,p,b]=queryUrls(q);
  searchPending=3;paintSearch();
  async function collect(url, name, normalize){
   let batch=[], failed=false;
   try{batch=normalize(await fetchSources(url,ctr.signal))}catch{failed=true}
   if(!shown()){if(id===activeRequest)searchPending=0;return}
   --searchPending;
   if(failed)sourceErrors.push(name);
   current=sortSources([...current,...batch],q);queryCache=[...current];
   paintSearch();
   if(!searchPending){
    if(!sourceErrors.length&&current.length){cacheSearch.set(cacheKey,{at:Date.now(),rows:[...current]});if(cacheSearch.size>14)cacheSearch.delete(cacheSearch.keys().next().value)}
    announce(current.length+' results');
   }
  }
  await Promise.all([collect(w,'Wikipedia',normalizeWiki),collect(p,'Crossref',normalizePapers),collect(b,'Open Library',normalizeBooks)]);
 }finally{clearTimeout(timeout);if(id===activeRequest){searchPending=0;activeSearch=null}}
}
let activeSearch=null;
document.addEventListener('aster-research-hidden',()=>{activeSearch?.abort();searchPending=0});
el('heroSearch').addEventListener('submit',e=>{
 e.preventDefault();const q=el('heroQuery').value.trim();if(!q)return;
 if(!location.hash||location.hash==='#home')history.pushState(null,'','#lab');show('research');setMode('research');federatedSearch(q);el('lab').scrollIntoView();el('query').focus({preventScroll:true});
});
el('query').addEventListener('input',()=>{if(mode==='research')linkFor(el('query').value)});
document.querySelectorAll('[data-filter-source]').forEach(b=>b.onclick=()=>{
 category=b.dataset.filterSource;paintSearch();
});
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{
 searchPending=0;activeSearch?.abort();
 if(b.dataset.mode==='research'&&queryLabel){current=[...queryCache];el('query').value=queryLabel;linkFor(queryLabel);paintSearch()}
 else el('searchTools').hidden=true;
 document.querySelectorAll('[data-filter-source]').forEach(filter=>filter.disabled=false);
}));
el('reset').addEventListener('click',()=>{
 if(mode!=='research')return;
 activeSearch?.abort();searchPending=0;queryCache=[];queryLabel='';category='all';sourceErrors=[];linkFor('');updateSearch();
 document.dispatchEvent(new Event('aster-search'));
});
function updateGoogle(){
 const stamp=new Date(el('calStart').value);
 if(!Number.isFinite(+stamp))return false;
 const draft=new URL('https://calendar.google.com/calendar/render');
 draft.search=new URLSearchParams({action:'TEMPLATE',text:el('calTitle').value.trim()||'Study App Focus',dates:utcDate(stamp)+'/'+utcDate(new Date(+stamp+timer.min*60000))});
 el('toGoogle').href=draft.href;
 return true;
}
el('calForm').addEventListener('input',updateGoogle);
document.querySelectorAll('[data-min]').forEach(b=>b.addEventListener('click',updateGoogle));
el('toGoogle').addEventListener('click',e=>{
 if(!el('calForm').reportValidity()||!updateGoogle()){e.preventDefault();return}
 el('calStatus').textContent='Review the event in Google Calendar and select Save.';
});
updateGoogle();
const taskKey='aster-tasks-v1';
let tasks=read(taskKey,[]), taskFilter='open';
function taskWrite(msg){const ok=save(taskKey,tasks);el('taskStatus').textContent=ok?msg:'Changes could not be saved in this browser.';renderTasks();document.dispatchEvent(new Event('fieldnote-tasks-change'))}
function visibleTasks(){return tasks.filter(t=>taskFilter==='all'||t.done===(taskFilter==='done'))}
function renderTasks(){
 const pending=tasks.filter(x=>!x.done).length;if(typeof renderTaskReminders==='function')renderTaskReminders();
 el('taskCount').textContent=pending?'· '+pending:'';
 el('heroTaskCount').textContent=pending?' · '+pending:'';
 document.querySelectorAll('[data-task-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.taskFilter===taskFilter)));
 const rows=visibleTasks().sort((a,b)=>a.done-b.done||(a.due||'9999').localeCompare(b.due||'9999'));
 el('taskList').innerHTML=rows.length?rows.map(t=>{
  const due=t.due?'<small>Due '+esc(new Date(t.due+'T12:00:00').toLocaleDateString())+'</small>':'';
  const source=t.noteSource?'<a class="mini" href="#notebook">Source note</a>':/^\d{4}-\d\d-\d\d$/.test(t.sourceDay||'')?'<a class="mini" href="./?diary='+t.sourceDay+'#diary-entry-title">Diary note</a>':'';
  const reminder=t.remindAt&&Number.isFinite(Date.parse(t.remindAt))?'<small>Reminder '+esc(new Date(t.remindAt).toLocaleString())+'</small>':'';
  return '<li class="taskRow"><label class="step"><input type="checkbox" data-task-toggle="'+esc(t.id)+'" '+(t.done?'checked':'')+'><span>'+esc(t.title)+due+reminder+'</span></label><div class="chips">'+source+'<button type="button" data-task-reminder="'+esc(t.id)+'">Remind</button>'+(reminder?'<button type="button" data-task-calendar="'+esc(t.id)+'">Calendar</button>':'')+'<button data-task-focus="'+esc(t.id)+'">Focus</button><button data-task-remove="'+esc(t.id)+'" aria-label="Delete '+esc(t.title)+'">Delete</button></div></li>';
 }).join(''):'<li class="fine">'+(taskFilter==='done'?'No completed tasks yet.':'Nothing here yet. Add a task above.')+'</li>';
}
function taskJump(){show('tasks');el('outlineTasks').scrollIntoView({block:'start'});el('taskTitle').focus({preventScroll:true})}
el('jumpTasks').onclick=taskJump;
el('jumpNotebook').onclick=()=>{location.hash='notebook'};
el('selectedTask').onclick=()=>{
 const clip=body.value.slice(body.selectionStart,body.selectionEnd).trim().replace(/\s+/g,' ');
 if(!clip){vStatus.textContent='Highlight the part of your note you want to turn into a task.';return}
 if(seal&&!window.confirm('Copy this selection to To-do? To-do items are stored separately and aren’t protected by the notebook passphrase.'))return;
 taskJump();el('taskTitle').dataset.fromNote='true';el('taskTitle').value=clip.slice(0,140);el('taskStatus').textContent='Review the task title, then press Enter to add it.';
};
el('taskForm').onsubmit=e=>{
 e.preventDefault();const value=el('taskTitle').value.trim();if(!value)return;
 if(tasks.length>=200){el('taskStatus').textContent='Remove an old task before adding another.';return;}
 tasks.push({id:crypto.randomUUID(),title:value,due:el('taskDue').value,done:false,...(el('taskTitle').dataset.fromNote?{noteSource:true}:{})});delete el('taskTitle').dataset.fromNote;taskFilter='open';e.target.reset();taskWrite('Task added.');el('taskTitle').focus();
};
el('taskTitle').addEventListener('paste',e=>{
 const value=e.clipboardData?.getData('text/plain')||'';
 if(!value.includes('\n'))return;
 const lines=value.split(/\r?\n/).map(line=>line.trim().replace(/^(?:[-*•]|\d+[.)])\s+/,'').replace(/^\[[ xX]\]\s*/, '').trim()).filter(Boolean);
 if(lines.length<2)return;
 e.preventDefault();
 const accepted=lines.slice(0,Math.max(0,200-tasks.length)), due=el('taskDue').value;
 if(!accepted.length){el('taskStatus').textContent='Remove an old reminder before adding more.';return}
 for(const title of accepted)tasks.push({id:crypto.randomUUID(),title:title.slice(0,140),due,done:false});
 taskFilter='open';el('taskForm').reset();
 taskWrite(accepted.length+' reminders added.'+(accepted.length<lines.length?' The list reached its 200-item limit.':''));
});
document.querySelectorAll('[data-task-filter]').forEach(b=>b.onclick=()=>{taskFilter=b.dataset.taskFilter;renderTasks()});
el('taskList').onchange=e=>{
 const id=e.target.dataset.taskToggle;if(!id)return;
 const t=tasks.find(x=>x.id===id);if(t){t.done=e.target.checked;document.dispatchEvent(new CustomEvent('fieldnote-task-toggle',{detail:{id:t.id,title:t.title,done:t.done}}));taskWrite(t.done?'Task completed.':'Task reopened.');document.querySelector('[data-task-filter][aria-pressed=true]')?.focus()}
};
el('taskList').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const id=b.dataset.taskFocus||b.dataset.taskRemove,t=tasks.find(x=>x.id===id);if(!t)return;
 if(b.dataset.taskRemove&&window.confirm('Delete this task?')){tasks=tasks.filter(x=>x.id!==id);taskWrite('Task deleted.');return}
 if(b.dataset.taskFocus){if(window.FieldnoteDiaryFocus?.(t))return;show('focus');el('calTitle').value=t.title;if(t.due)el('calStart').value=t.due+'T16:00';updateGoogle();el('calForm').closest('details').open=true;el('timerStatus').textContent='Ready to focus on “'+t.title+'”.';el('start').focus();}
};
window.addEventListener('storage',e=>{if(e.key===taskKey){tasks=read(taskKey,[]);renderTasks()}});
renderTasks();linkFor('');

'use strict';
const byId=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function read(k,fallback){try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
let mode='research', scope='30 min', activeRequest=0, current=[], stored=read('prism-shelf',[]), planState=read('prism-plan',null);
const settings={
 research:{label:'RESEARCH / LIVE SOURCE SEARCH',title:'Find sources worth keeping.',desc:'Search overviews and research papers, filter results, or ask AI.',placeholder:'Search a question, topic or paper',button:'Search',samples:['Cognitive bias','Solar energy','History of basketball'],fine:'Searches Wikipedia, Crossref, and Open Library. Use Wider web search to search beyond those sources.'},
 plan:{label:'PLAN / LOCAL CHECKLIST',title:'What do you want to finish?',desc:'Turn a goal into a short checklist. No model call.',placeholder:'Enter a goal, e.g. outline my history essay',button:'Build plan',samples:['15 min','30 min','60 min'],fine:'Choose a time budget, then enter your goal. Your last plan stays in this browser.'},
 saved:{label:'SAVED / YOUR LOCAL SHELF'}};
const announce=s=>{byId('announce').textContent=s};
const savedKey=entry=>entry.kind+':'+entry.id;
function refreshCount(){byId('savedCount').textContent=stored.length?'· '+stored.length:''}
function bookmark(entry){
 if(stored.some(x=>savedKey(x)===savedKey(entry)))return;
 stored=[entry,...stored].slice(0,30);
 announce(save('prism-shelf',stored)?'Saved':'Saved for this visit only.');
 refreshCount();render();
}
function setMode(m){
 if(!settings[m])return;
 ++activeRequest;mode=m;current=[];byId('run').disabled=false;byId('modeLabel').textContent=settings[m].label;
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));
 byId('composer').hidden=m==='saved';
 if(m!=='saved'){
 const cfg=settings[m];
 byId('modeTitle').textContent=cfg.title;byId('modeDesc').textContent=cfg.desc.replace('editable-in-spirit ','');
 byId('query').value=m==='plan'&&planState?planState.goal:'';
 byId('query').placeholder=cfg.placeholder;byId('run').textContent=cfg.button;
 byId('modeFine').textContent=cfg.fine;
 byId('chips').innerHTML=cfg.samples.map(s=>'<button type="button" data-sample="'+esc(s)+'"'+(m==='plan'?' aria-pressed="'+String(s===scope)+'"':'')+'>'+esc(s)+'</button>').join('');
 }
 render();
}
function sourceLink(x){
 if(x.provider==='book'&&/^OL\d+W$/.test(x.id))return 'https://openlibrary.org/works/'+x.id;
 if(x.provider==='paper'&&/^10\.\d{4,9}\/.{1,250}$/i.test(x.id))return 'https://doi.org/'+encodeURIComponent(x.id).replace(/%2F/ig,'/');
 return 'https://en.wikipedia.org/?curid='+Number(x.id);
}
function article(x,action){
 const isLink=x.kind==='source';
 const suffix=isLink?sourceLink(x):'';
 const title=isLink?'<a target="_blank" rel="noopener noreferrer" href="'+suffix+'">'+esc(x.title)+'</a>':'<strong>'+esc(x.title)+'</strong>';
 return '<article class="result"'+(isLink?' data-source-key="'+esc((x.provider||'wiki')+':'+x.id)+'"':'')+'><div class="resultHead">'+title+action+'</div>'+(isLink?'<p class="sourceTag">'+(x.provider==='paper'?'Journal record · Crossref':x.provider==='book'?'Book record · Open Library':'Overview · Wikipedia')+'</p><p>'+esc(x.summary||'Open the source for details.')+'</p><div class="source-actions"><a href="study.html#citations" data-cite-link="'+esc(suffix)+'" data-cite-title="'+esc(x.title)+'" data-cite-author="'+esc((x.authors||[]).join(', '))+'" data-cite-year="'+esc(x.year||'')+'" class="mini">Cite this</a>'+ (mode==='research'?'<button type="button" class="mini" data-compare="'+current.indexOf(x)+'" aria-pressed="'+String(typeof onCompareList==='function'&&onCompareList(x))+'">Compare</button>':'') +'</div>':x.kind==='brief'?'<p class="briefCopy">'+esc(x.text)+'</p>':'<p>'+esc(x.scope)+' plan · '+x.steps.length+' steps</p>')+'</article>';
}
function render(){
 const researchAssist=byId('researchAssist'),savedInfo=byId('savedInfo');if(typeof paintCompare==='function')paintCompare();if(researchAssist)researchAssist.hidden=mode!=='research';if(savedInfo)savedInfo.hidden=mode!=='saved';
 const out=byId('results');
 if(mode==='research'){const list=typeof filterSearch==='function'?filterSearch(current):current;out.innerHTML=list.map(x=>article(x,stored.some(e=>savedKey(e)===savedKey(x))?'<span>Saved</span>':'<button type="button" class="mini" data-book="'+current.indexOf(x)+'">Save</button>')).join('');return}
 if(mode==='saved'){out.innerHTML=stored.length?stored.map((x,i)=>article(x,'<div>'+(x.kind==='plan'?'<button type="button" class="mini" data-openplan="'+i+'">Open</button> ':'')+'<button type="button" class="mini" data-remove="'+i+'" aria-label="Remove '+esc(x.title)+'">Remove</button></div>')).join(''):'<p>No saved items yet. Save a source or plan and it will show up here.</p>';return}
 if(!planState){out.innerHTML='';return}
 const p=planState, completed=p.done.filter(Boolean).length;
 out.innerHTML='<article class="result"><div class="resultHead"><strong>'+esc(p.goal)+'</strong><button type="button" class="mini" id="keepPlan">'+(stored.some(x=>x.kind==='plan'&&x.id===p.id)?'Update saved plan':'Save plan')+'</button></div><p id="progress">'+completed+' of '+p.steps.length+' complete</p>'+p.steps.map((step,i)=>'<label class="step"><input type="checkbox" data-step="'+i+'" '+(p.done[i]?'checked':'')+'><span>'+esc(step)+'</span></label>').join('')+'</article>';
}
async function search(q){
 if(typeof federatedSearch==='function')return federatedSearch(q);
 const id=++activeRequest;
 const url=new URL('https://en.wikipedia.org/w/api.php');
 url.search=new URLSearchParams({action:'query',generator:'search',gsrsearch:q,gsrnamespace:'0',gsrlimit:'4',prop:'extracts',exintro:'1',explaintext:'1',exchars:'240',formatversion:'2',format:'json',origin:'*'});
 current=[];document.dispatchEvent(new Event('aster-search'));byId('results').innerHTML='<p>Searching Wikipedia…</p>';byId('run').disabled=true;announce('Searching Wikipedia');
 try{
 const resp=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(8500)});
 if(!resp.ok)throw Error('HTTP '+resp.status);
 const body=await resp.json();
 if(body.error)throw Error(body.error.code);
 if(id!==activeRequest)return;
 current=(body.query?.pages||[]).sort((a,b)=>a.index-b.index).map(x=>({kind:'source',id:x.pageid,title:x.title,summary:x.extract||''}));
 render();if(!current.length)byId('results').innerHTML='<p>No articles found. Try a shorter or more specific topic.</p>';
 announce(current.length+' sources found');
 }catch{
 if(id!==activeRequest)return;
 byId('results').innerHTML='<p class="alert">Could not reach Wikipedia from this browser. You can <a href="https://en.wikipedia.org/w/index.php?search='+encodeURIComponent(q)+'" target="_blank" rel="noopener noreferrer">open the search directly</a>.</p>';
 announce('Wikipedia could not be reached');
 }finally{if(id===activeRequest)byId('run').disabled=false}
}
function buildPlan(q){
 const kits={
 '15 min':['2 min · Write one sentence describing what done looks like.','10 min · Make a rough first pass. Leave blanks instead of getting stuck.','3 min · Review the result and note the next move.'],
 '30 min':['5 min · Define the deliverable and gather what you already have.','15 min · Make a rough first pass. Focus on the most important part.','7 min · Review against the goal and fix the biggest gap.','3 min · Save the result and write the next action.'],
 '60 min':['10 min · Define the deliverable, constraints, and what counts as done.','10 min · Gather examples or sources and decide what to use.','25 min · Work through the largest piece without polishing early.','10 min · Review for gaps and fix the highest-impact issue.','5 min · Save the result and write the next action.']};
 planState={id:Date.now().toString(),goal:q,scope,steps:kits[scope],done:kits[scope].map(()=>false)};
 save('prism-plan',planState);render();announce('Plan created with '+planState.steps.length+' steps');
}
byId('promptForm').addEventListener('submit',e=>{
 e.preventDefault();const q=byId('query').value.trim();
 if(!q){byId('query').focus();return}
 if(mode==='research')search(q);if(mode==='plan')buildPlan(q);
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b)return;
 if(b.dataset.mode||b.dataset.open)setMode(b.dataset.mode||b.dataset.open);
 if(b.id==='reset'){setMode(mode);if(mode!=='saved')byId('query').value='';announce('View reset. Saved items are unchanged.')}
 if(b.dataset.sample){
 if(mode==='research'){byId('query').value=b.dataset.sample;byId('promptForm').requestSubmit()}
 if(mode==='plan'){scope=b.dataset.sample;byId('chips').querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===b)))}
 }
 if(b.dataset.book!==undefined)bookmark(current[Number(b.dataset.book)]);
 if(b.dataset.remove!==undefined){stored.splice(Number(b.dataset.remove),1);save('prism-shelf',stored);refreshCount();render();announce('Removed from Saved')}
 if(b.dataset.openplan!==undefined){
 const p=stored[Number(b.dataset.openplan)];
 planState={id:p.id,goal:p.title,scope:p.scope,steps:[...p.steps],done:[...p.done]};scope=p.scope;save('prism-plan',planState);setMode('plan');announce('Opened '+p.title);
 }
 if(b.id==='keepPlan'){
 const p=planState;stored=stored.filter(x=>!(x.kind==='plan'&&x.id===p.id));
 bookmark({kind:'plan',id:p.id,title:p.goal,scope:p.scope,steps:[...p.steps],done:[...p.done]});
 }
});
byId('results').addEventListener('change',e=>{
 if(e.target.dataset.step===undefined||!planState)return;
 planState.done[Number(e.target.dataset.step)]=e.target.checked;save('prism-plan',planState);
 const count=planState.done.filter(Boolean).length;byId('progress').textContent=count+' of '+planState.steps.length+' complete';announce(byId('progress').textContent);
});
if(planState)scope=planState.scope;
refreshCount();setMode('research');

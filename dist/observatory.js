'use strict';
(() => {
 const dialog=byId('commands'), opener=byId('commandOpen'), input=byId('commandQuery'), list=byId('commandList');
 const mac=/Mac|iPhone|iPad/.test(navigator.platform||'');
 byId('platformKey').textContent=mac?'⌘ K':'Ctrl K';
 const commands=[
  ['research','Search','Explore Wikipedia, journal records and books'],
  ['study','All study tools','Practice cards, plan reading, calculate grades, or graph functions'],
  ['saved','Saved','Revisit sources, plans, and briefs'],
  ['notes','Notebook','Write or open your browser-local note'],
  ['tasks','To-do','Add a task or pick up an open one'],
  ['plan','Planner','Break a goal into a checklist'],
  ['focus','Focus','Start a timer or schedule a block'],
  ['check','Check','Correct common typos without rewriting'],
  ['spotify','Spotify','Load a link in the player']
 ];
 let cursor=0, matches=commands;
 function renderCommands(){
  const term=input.value.trim().toLowerCase();
  const score=([,title,detail])=>!term?0:title.toLowerCase()===term?3:title.toLowerCase().startsWith(term)?2:title.toLowerCase().includes(term)?1:detail.toLowerCase().includes(term)?0:-1;
  matches=commands.filter(x=>score(x)>=0).sort((a,b)=>score(b)-score(a));
  cursor=Math.min(cursor,Math.max(0,matches.length-1));
  list.replaceChildren();
  for(const [i,[key,title,detail]] of matches.entries()){
   const b=document.createElement('button'), name=document.createElement('strong'), desc=document.createElement('span');
   b.type='button';b.dataset.current=String(i===cursor);name.textContent=title;desc.textContent=detail;
   b.append(name,desc);b.addEventListener('click',()=>select(key));list.append(b);
  }
  if(!matches.length){const p=document.createElement('p');p.textContent='No matching tools.';list.append(p)}
 }
 function select(key){
  dialog.close();
  if(key==='study'){location.assign('study.html');return}
  const target=document.querySelector('.modes [data-mode="'+key+'"],.modes [data-extra="'+key+'"]');
  target?.click();
  if(key==='tasks')return;
  byId('lab').scrollIntoView();
  (key==='research'||key==='plan'?byId('query'):target)?.focus({preventScroll:true});
 }
 function reveal(){if(dialog.open)return;input.value='';cursor=0;renderCommands();dialog.showModal();input.focus()}
 opener.onclick=reveal;byId('commandClose').onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}});
 input.addEventListener('input',()=>{cursor=0;renderCommands()});
 input.addEventListener('keydown',e=>{
  if(!matches.length)return;
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();cursor=(cursor+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length;renderCommands();list.children[cursor]?.scrollIntoView({block:'nearest'})}
  if(e.key==='Enter'){e.preventDefault();select(matches[cursor][0])}
 });
 window.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&!e.altKey&&e.key.toLowerCase()==='k'){e.preventDefault();dialog.open?dialog.close():reveal()}});
 document.querySelectorAll('[data-topic]').forEach(btn=>btn.onclick=()=>{byId('heroQuery').value=btn.dataset.topic;byId('heroSearch').requestSubmit()});
 document.addEventListener('click',e=>{
  const link=e.target.closest('[data-cite-link]');if(!link)return;
  try{sessionStorage.setItem('aster-citation-handoff',JSON.stringify({title:link.dataset.citeTitle,url:link.dataset.citeLink,author:link.dataset.citeAuthor,year:link.dataset.citeYear}))}catch{}
 });
})();

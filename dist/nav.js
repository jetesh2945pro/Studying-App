(() => {
 'use strict';
 const root=document.querySelector('.fn-nav')||document.querySelector('.wb-header,.fm-header');
 if(!root)return;
 const onHome=document.body.classList.contains('fn-home');
 for(const a of root.querySelectorAll('.fn-brand,.wb-home,.fm-header a')){
  if(a.getAttribute('href')!=='./')continue;
  a.href='index.html#diary'; a.setAttribute('aria-label','Fieldnote Home');
 }
 const rail=root.querySelector('.fn-navlinks')||root;
 const addLink=(name,href)=>{
  const a=document.createElement('a');a.href=href;a.textContent=name;a.className='fn-direct-link';
  if(name==='Home')rail.prepend(a);else rail.append(a);
  if((name==='Home'&&onHome&&(!location.hash||location.hash==='#diary'))||(name==='Check'&&onHome&&location.hash==='#check'))a.setAttribute('aria-current','page');
 };
 addLink('Home','index.html#diary');addLink('Check','index.html#check');
 let form=root.querySelector('.fn-top-search');
 if(!form){
  form=document.createElement('form');form.className='fn-top-search';
  form.innerHTML='<label class="sr" for="fn-top-query">Search Fieldnote sources</label><input type="search" id="fn-top-query" name="q" required maxlength="160" autocomplete="off" placeholder="Search sources"><button type="submit">Search</button>';
  root.append(form);
 }
 form.hidden=false;form.setAttribute('role','search');form.setAttribute('aria-label','Search Fieldnote sources');
 form.action='index.html#lab';form.method='get';
 if(!onHome)form.addEventListener('submit',e=>{
  e.preventDefault();const q=form.elements.q.value.trim().replace(/\s+/g,' ').slice(0,160);
  if(q)location.href='index.html?q='+encodeURIComponent(q)+'#lab';
 });
 window.addEventListener('hashchange',()=>{
  for(const a of rail.querySelectorAll('.fn-direct-link')){
   const active=onHome&&(a.textContent==='Home'?(!location.hash||location.hash==='#diary'):location.hash==='#check');
   if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  }
 });
})();

/* Same direct destinations on every surface. Pin links without changing routes. */
(()=>{
 const S=window.FieldnoteSyllabus;if(!S)return;
 const nav=document.querySelector('.fn-nav,.wb-header,.fm-header');if(!nav)return;
 const rail=nav.querySelector('.fn-navlinks'),key='fn-pins-v3';
 const paths={...S.pages,planner:['Goal planner','index.html#planner-tool'],check:['Check','index.html#check'],saved:['Saved research','index.html#saved-tool'],'study-methods':['Study methods','study.html#study-methods']};
 const node=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text;n.className=cls||'';return n};
 const link=id=>{const a=node('a',paths[id][0]);a.href=paths[id][1];a.dataset.fnRoute=id;return a};
 if(rail)rail.querySelector('[data-fn-route=planning]').before(link('reviews'));
 const desk=(rail||nav).querySelector('[data-fn-route=desk]')||link('desk');
 desk.textContent='Workspace';desk.className='handy j-workspace';desk.title='Desk, notebook and quick tools';
 if(!rail)nav.append(desk);
 const palette=node('dialog','','jump-palette');palette.setAttribute('aria-label','Search Fieldnote');
 const search=node('input',''),list=node('div','','jump-items'),bar=node('div','','jump-bar'),close=node('button','Close'),open=node('button','Find ⌘K','jump-key');
 search.placeholder='Search tools, notes and plans';search.type='search';search.setAttribute('aria-label','Search your Fieldnote');
 close.onclick=()=>palette.close();open.type=close.type='button';bar.append(search,close);
 const hint=node('p','Pin up to four shortcuts. Press Enter to open the first result.');hint.role='status';
 const quick=node('div','','j-picks'),start=node('button','My session'),capture=node('button','+ Capture');
 start.onclick=()=>{palette.close();Journal.plan()};capture.onclick=()=>{palette.close();Journal.capture()};
 const research=link('lab');research.textContent='Research sources ↗';research.onclick=()=>palette.close();
 quick.append(start,capture,research);
 const ask=document.getElementById('coachOpen');
 if(ask){
  const help=node('button','Ask Fieldnote');help.id='rc-ask';
  help.onclick=()=>{palette.close();if(document.getElementById('coachPanel').hidden)ask.click()};
  quick.append(help);
  const schedule=node('button','Schedule');schedule.id='rc-schedule';
  schedule.onclick=()=>{help.click();const docs=document.getElementById('coachDocuments');if(!docs.open)document.getElementById('coachAttach').click();document.getElementById('coachFile').focus()};
  quick.append(schedule)
 }
 if(['board','motion'].includes(S.route()))try{localStorage.setItem('fieldnote-recent-tool-v1',S.route())}catch{}
 palette.append(bar,quick,hint,list);document.body.append(palette);
 const pinned=node('div','','jump-pins');pinned.setAttribute('aria-label','Pinned tools');
 const readPins=()=>{const value=S.read(key,[]);return Array.isArray(value)?value.filter(k=>Object.hasOwn(paths,k)).slice(0,4):[]};
 function refresh(){
  const pins=readPins();pinned.replaceChildren(...pins.map(link));pinned.hidden=!pins.length;
  list.replaceChildren();
  for(const [id,[label]] of Object.entries(paths)){
   const active=pins.includes(id);
   if(!(label+' '+id+(id==='reviews'?' mistakes spaced recall':'')+(id==='study-sprint'?' quiz sprint mock exam':'')).toLowerCase().includes(search.value.toLowerCase().trim()))continue;
   const row=node('div',''),a=link(id),pin=node('button',active?'Unpin':'Pin');
   pin.setAttribute('aria-label',pin.textContent+' '+label);pin.onclick=()=>{
    if(!active&&pins.length>=4){hint.textContent='Unpin a shortcut first.';return}
    if(!S.write(key,active?pins.filter(x=>x!==id):[...pins,id])){hint.textContent='Storage unavailable.';return}
    refresh();search.focus()
   };
   a.onclick=()=>palette.close();row.append(a,pin);list.append(row);
  }
  const q=search.value.toLowerCase().trim();
  if(q){
   const add=(key,kind,label,body='')=>{
    if(!label&&!body||list.children.length>=36)return;
    const content=(label+' '+body).replace(/\s+/g,' '),i=content.toLowerCase().indexOf(q);if(i<0)return;
    const a=link(key),row=node('div');a.textContent=kind+' · '+(i>32?'…':'')+content.slice(Math.max(0,i-32),i+65);a.onclick=()=>palette.close();row.append(a);list.append(row)
   };
   if(!S.read('aster-notebook-vault-v1')){
    const note=S.read('aster-note');if(note)add('notebook','Notebook',note.title,note.body)
   }
   for(const [k,route,label] of [['aster-tasks-v1','planning','Reminder'],['fieldnote-plan-v2','planning','Session'],['fn-progress-v3','reviews','Topic'],['prism-shelf','saved','Saved source']]){
    const rows=S.read(k);if(Array.isArray(rows))for(const r of rows)if(r)add(route,label,r.title||r.term||r.name||'',r.due||r.date||'')
   }
   const syllabus=S.get();if(syllabus)add('guide','Syllabus',syllabus.name,syllabus.text);
   const boards=S.read('fieldnote.whiteboard.v1')?.boards;
   if(Array.isArray(boards))for(const board of boards)add('board','Whiteboard',board.title,Array.isArray(board.objects)?board.objects.map(x=>x.text||'').join(' '):'');
   const journal=S.read('fieldnote-diary-v1',{});
   for(const [date,entry] of Object.entries(journal))if(entry?.note)add('diary','Diary',date,entry.note);
   const notes=S.read('fieldnote.diary.widgets.v1')?.notes;
   if(Array.isArray(notes))for(const n of notes)add('diary','Sticky',n.text);
   hint.textContent=list.children.length?list.children.length+' local results · Enter opens the first destination.':'No local matches. Try “notes” or “practice”.'
  }else hint.textContent='Search stays on this device. Pin up to four shortcuts.';
 }
 function show(){if(document.querySelector('dialog[open]'))return;search.value='';refresh();palette.showModal();search.focus()}
 search.oninput=refresh;search.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();palette.close()}else if(e.key==='Enter')list.querySelector('a')?.click()};open.onclick=show;
 window.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&!e.isComposing){e.preventDefault();e.stopImmediatePropagation();if(palette.open)palette.close();else show()}},true);
 nav.append(open,pinned);refresh();
 open.textContent='Search';open.title='Search your work (⌘K or Ctrl K)';
 const help=document.querySelector('#fn-shortcuts-open');
 if(help){const shortcuts=node('button','Keyboard shortcuts');shortcuts.onclick=()=>{palette.close();help.click()};palette.append(shortcuts)}
 for(const a of document.querySelectorAll('a[href^="downloads/"]'))if(typeof window.previewAsset==='function'||!location.protocol.startsWith('file')){
  const unavailable=node('small',a.textContent+' · installer excluded from preview');a.replaceWith(unavailable)
 }
 if(rail&&matchMedia('(max-width:800px)').matches){const brand=nav.querySelector('.fn-brand');if(brand?.lastChild?.nodeType===3)brand.lastChild.textContent='Home'}
 const dock=node('nav','','fn-navlinks study-dock');dock.setAttribute('aria-label','Study navigation');
 for(const id of ['study-today','study-sprint','reviews','planning','tools'])dock.append(link(id));
 document.body.append(dock);
 const mark=()=>{for(const a of dock.children)a.setAttribute('aria-current',S.route()===a.dataset.fnRoute?'page':'false')};mark();window.addEventListener('hashchange',mark);
 const home=nav.querySelector('.fn-brand');if(home){home.href='index.html#diary';home.setAttribute('aria-label','Fieldnote Home')}
 if(rail){
  const searchLink=link('lab');searchLink.className='search-short';searchLink.textContent='Research';rail.append(searchLink);
  rail.querySelectorAll('a').forEach(a=>{if(['Notes','Focus','Desk','Check','Search'].includes(a.textContent))a.classList.add('handy')});
 }
})();

/* A tab remembers the caret, never the notebook text. */
(()=>{
 const page=document.getElementById('noteBody');if(!page)return;
 const key='fn-caret-'+(window.FieldnoteProfile?.sandbox?'sample':'notes');
 function keep(){
  if(!page.value||!page.getClientRects().length)return;
  try{sessionStorage.setItem(key,JSON.stringify([page.selectionStart,page.selectionEnd,page.scrollTop]))}catch{}
 }
 function resume(){
  if(location.hash!=='#notebook')return;
  requestAnimationFrame(()=>{
   try{const pos=JSON.parse(sessionStorage.getItem(key));if(pos&&page.value){page.setSelectionRange(pos[0],pos[1]);page.scrollTop=pos[2]}}catch{}
  })
 }
 page.addEventListener('blur',keep);page.addEventListener('select',keep);
 window.addEventListener('pagehide',keep);window.addEventListener('pageshow',resume);window.addEventListener('hashchange',resume)
})();
/* Load the animation only as the study footer approaches the viewport. */
(()=>{
 const footer=document.getElementById('fn-wispr-footer');if(!footer)return;
 const load=()=>{const script=document.createElement('script'),path='fieldnote-wispr-footer.js';
  script.src=window.previewAsset?.(path)||path;
  script.onerror=()=>{footer.textContent='Capture a question. Test yourself. Return tomorrow.'};
  document.head.append(script)
 };
 if(!('IntersectionObserver' in window)){load();return}
 const observer=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){observer.disconnect();load()}},{rootMargin:'240px'});
 observer.observe(footer)
})();
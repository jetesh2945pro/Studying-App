(() => {
 'use strict';
 const root=document.querySelector('.fn-nav')||document.querySelector('.wb-header,.fm-header');
 if(!root)return;
 const onHome=document.body.classList.contains('fn-home');
 for(const a of root.querySelectorAll('.fn-brand,.wb-home,.fm-header a')){
  if(a.getAttribute('href')!=='./')continue;
  a.href='index.html#diary'; a.setAttribute('aria-label','Study App Home');
 }
 const rail=root.querySelector('.fn-navlinks')||root;
 const addLink=(name,href)=>{
  const a=document.createElement('a');a.href=href;a.textContent=name;a.className='fn-direct-link';
  if(name==='Home')rail.prepend(a);else rail.append(a);
  if((name==='Home'&&onHome&&(!location.hash||location.hash==='#diary'))||(name==='Check'&&onHome&&location.hash==='#check'))a.setAttribute('aria-current','page');
 };
 // Check remains a searchable tool rather than a permanent top tab.
 let form=root.querySelector('.fn-top-search');
 if(!form){
  form=document.createElement('form');form.className='fn-top-search';
  form.innerHTML='<label class="sr" for="fn-top-query">Search Study App sources</label><input type="search" id="fn-top-query" name="q" required maxlength="160" autocomplete="off" placeholder="Search sources"><button type="submit">Search</button>';
  root.append(form);
 }
 form.hidden=false;form.setAttribute('role','search');form.setAttribute('aria-label','Search Study App sources');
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
 const palette=node('dialog','','jump-palette');palette.setAttribute('aria-label','Search Study App');
 const search=node('input',''),list=node('div','','jump-items'),bar=node('div','','jump-bar'),close=node('button','Close'),open=node('button','Find ⌘K','jump-key');
 search.placeholder='Search tools, notes and plans';search.type='search';search.setAttribute('aria-label','Search your Study App');
 close.onclick=()=>palette.close();open.type=close.type='button';bar.append(search,close);
 const hint=node('p','Pin up to four shortcuts. Press Enter to open the first result.');hint.role='status';
 const quick=node('div','','j-picks'),start=node('button','My session'),capture=node('button','+ Capture');
 start.onclick=()=>{palette.close();Journal.plan()};capture.onclick=()=>{palette.close();Journal.capture()};
 const research=link('lab');research.textContent='Research sources ↗';research.onclick=()=>palette.close();
 quick.append(start,capture,research);
 const ask=document.getElementById('coachOpen');
 if(ask){
  const help=node('button','Ask Study App');help.id='rc-ask';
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
 open.textContent='Search';open.setAttribute('aria-label','Search');open.title='Search your work (⌘K or Ctrl K)';
 const help=document.querySelector('#fn-shortcuts-open');
 if(help){const shortcuts=node('button','Keyboard shortcuts');shortcuts.onclick=()=>{palette.close();help.click()};palette.append(shortcuts)}
 for(const a of document.querySelectorAll('a[href^="downloads/"]'))if(typeof window.previewAsset==='function'||!location.protocol.startsWith('file')){
  const unavailable=node('small',a.textContent+' · installer excluded from preview');a.replaceWith(unavailable)
 }
 const dock=node('nav','','fn-navlinks study-dock');dock.setAttribute('aria-label','Study navigation');
 for(const id of ['study-today','study-sprint','reviews','planning','tools'])dock.append(link(id));
 document.body.append(dock);
 const mark=()=>{for(const a of dock.children)a.setAttribute('aria-current',S.route()===a.dataset.fnRoute?'page':'false')};mark();window.addEventListener('hashchange',mark);
 const home=nav.querySelector('.fn-brand');if(home){home.href='index.html#diary';home.setAttribute('aria-label','Study App Home')}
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
/* Study App appearance: local preference, explicit choices and a reversible reset. */
(()=>{
 'use strict';
 const S=window.FieldnoteSyllabus,nav=document.querySelector('.fn-nav,.wb-header,.fm-header');
 if(!S||!nav)return;
 const KEY='study-app-appearance-v1',themes={
  graphite:['Graphite','#b0b4ba','#777b84','#43484e'],
  ember:['Ember','#ff8f72','#ff4d57','#ffbf68'],
  aurora:['Aurora','#7de8d1','#35b5fd','#c0f477'],
  glacier:['Glacier','#91c8ff','#5b8dff','#d6f5ff'],
  ultraviolet:['Ultraviolet','#d0a0ff','#f56cb8','#8d7bff'],
  solar:['Solar','#f5ce67','#ff8e46','#ff526e'],
  midnight:['Midnight','#829dff','#4b5ac5','#a0ceff'],
  starlight:['Starlight','#e5d4b7','#daab73','#f8ecd9'],
  ocean:['Ocean','#7ecde9','#2463bb','#58e2b8'],
  rose:['Rose gold','#e8a0ad','#d872a4','#ffca9f']
 },logos={coral:'#ff8f72',silver:'#b0b4ba',mint:'#91dbbd',blue:'#91c8ff',violet:'#d0a0ff',gold:'#f5ce67',pink:'#f99ac5'};
 const clean=v=>({theme:Object.hasOwn(themes,v?.theme)?v.theme:'ember',logo:Object.hasOwn(logos,v?.logo)?v.logo:'coral',motion:v?.motion!==false});
 let state=clean(S.read(KEY,{}));
 const root=document.documentElement;
 const make=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
 const button=(name,fn,cls='')=>{const b=make('button',name,cls);b.type='button';b.addEventListener('click',fn);return b};
 const brand=nav.querySelector('.fn-brand,.wb-home')||nav.querySelector('a[href="./"],a[href="index.html#diary"]');
 if(brand){
  const mark=make('span','','sa-logo');mark.setAttribute('aria-hidden','true');
  mark.innerHTML='<svg viewBox="0 0 32 32" width="27" height="27" aria-hidden="true"><g transform="rotate(-42 16 16)"><rect x="12" y="3" width="8" height="6" rx="2" fill="#f8a7af" stroke="#171717" stroke-width=".7"/><path d="M12 9h8v3h-8z" fill="#c8ccd1" stroke="#171717" stroke-width=".6"/><path d="M12 12h8v14h-8z" fill="#f3c34a" stroke="#171717" stroke-width=".6"/><path d="M14 12v14M18 12v14" stroke="#d5a437" stroke-width=".8"/><path d="m12 26 4 5 4-5" fill="#f0d19f" stroke="#171717" stroke-width=".5"/><path d="m14.5 29 1.5 2 1.5-2" fill="#30343a"/></g></svg>';
  brand.querySelector('img')?.remove();brand.prepend(mark)
 }
 const dialog=make('dialog','','j-sheet sa-settings');dialog.setAttribute('aria-labelledby','sa-settings-title');const head=make('header'),title=make('h2','Settings');title.id='sa-settings-title';
 const trigger=button('Settings',()=>{if(!document.querySelector('dialog[open]')){syncPreferences();dialog.showModal()}},'sa-settings-open');trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-label','Settings');trigger.title='Settings · Alt + Shift + S';
 trigger.innerHTML='<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m9.5 3-.5 2.3-1.8 1-2.2-.7-2.5 4.3 1.8 1.6v2l-1.8 1.6L5 19.4l2.2-.7 1.8 1 .5 2.3h5l.5-2.3 1.8-1 2.2.7 2.5-4.3-1.8-1.6v-2l1.8-1.6L19 5.6l-2.2.7-1.8-1-.5-2.3z"/><circle cx="12" cy="12" r="3.2"/></svg>';
 const close=button('Close',()=>dialog.close());head.append(title,close);
 const blurb=make('p','Make your workspace yours. Appearance settings are saved on this device.');const status=make('p','','j-status');status.role='status';
 const themeGrid=make('div','','sa-choice-grid'),logoGrid=make('div','','sa-choice-grid');themeGrid.setAttribute('role','group');themeGrid.setAttribute('aria-label','Color theme');logoGrid.setAttribute('role','group');logoGrid.setAttribute('aria-label','Logo color');
 const choices=[];
 function apply(){const t=themes[state.theme];root.dataset.saTheme=state.theme;root.dataset.saMotion=state.motion?'on':'off';root.style.setProperty('--sa-accent',t[1]);root.style.setProperty('--sa-thermal-2',t[2]);root.style.setProperty('--sa-thermal-3',t[3]);root.style.setProperty('--sa-logo-color',logos[state.logo]);for(const c of choices)c.b.setAttribute('aria-pressed',String(state[c.key]===c.value));motion.textContent=state.motion?'Motion on':'Motion off';motion.setAttribute('aria-pressed',String(state.motion))}
 function select(patch){const next=clean({...state,...patch});if(!S.write(KEY,next)){status.textContent='Could not save your settings.';return}state=next;apply();status.textContent='Appearance saved.'}
 function choice(grid,key,value,name,color){const b=button(name,()=>select({[key]:value}),'sa-choice'),dot=make('span','','sa-swatch');dot.style.background=color;dot.setAttribute('aria-hidden','true');b.prepend(dot);grid.append(b);choices.push({b,key,value})}
 for(const [key,t] of Object.entries(themes))choice(themeGrid,'theme',key,t[0],t[1]);
 for(const [key,color] of Object.entries(logos))choice(logoGrid,'logo',key,key[0].toUpperCase()+key.slice(1),color);
 const motion=button('',()=>select({motion:!state.motion}),'sa-motion-toggle');
 const reset=button('Reset appearance',()=>select({theme:'ember',logo:'coral',motion:true}));
 const planGrid=make('div','','sa-choice-grid'),breakGrid=make('div','','sa-choice-grid'),prefs='fieldnote-preferences-v2',picks=[];
 planGrid.setAttribute('role','group');planGrid.setAttribute('aria-label','Default study plan');
 breakGrid.setAttribute('role','group');breakGrid.setAttribute('aria-label','Break duration');
 function syncPreferences(){
  const p=S.settings();for(const k of picks)k.b.setAttribute('aria-pressed',String((p[k.key]??(k.key==='home'?'adaptive':k.key==='minutes'?30:5))===k.value));
 }
 function setPreference(key,value){
  if(!S.write(prefs,{...S.settings(),[key]:value})){status.textContent='Could not save study preferences.';return}
  syncPreferences();status.textContent='Study preferences saved for your next session.';
  window.dispatchEvent(new Event('journal-refresh'))
 }
 function prefChoices(grid,key,values){
  for(const value of values){const b=button(value+' min',()=>setPreference(key,value),'sa-choice');grid.append(b);picks.push({b,key,value})}
 }
 prefChoices(planGrid,'minutes',[15,25,30,45,60,90]);prefChoices(breakGrid,'breakMinutes',[3,5,10,15]);
 const startup=make('div','','sa-startup-grid');startup.setAttribute('role','group');startup.setAttribute('aria-label','Opening page');
 for(const [value,label,description] of [
 ['adaptive','Today + resume last activity','See the daily plan and continue your last study activity.'],
 ['today','Daily newspaper','Start fresh with today’s deadlines, reviews and recommendations.'],
 ['desk','Interactive study desk','Open your movable desk, globe, notebook and widgets.'],
 ['resume','Reopen last workspace','Jump directly back to the last tool or study page you used.']
 ]){const b=button('',()=>setPreference('home',value),'sa-startup-choice');b.append(make('strong',label),make('small',description));startup.append(b);picks.push({b,key:'home',value})}
 const availability=button('Edit study availability',()=>{dialog.close();const a=make('a');a.href=S.pages.planning[1];a.hidden=true;document.body.append(a);a.click();a.remove()});

 const course=button('Manage syllabus',()=>{dialog.close();S.open()});
 const shortcuts=make('div','','sa-keylist');
 for(const [key,label] of [['⌘ / Ctrl + K','Search'],['Alt + Shift + T','Today'],['Alt + Shift + P','Practice'],['Alt + Shift + R','Review'],['Alt + Shift + L','Plan'],['Alt + Shift + N','Notebook'],['Alt + Shift + W','Workspace'],['Alt + Shift + F','Focus'],['Alt + Shift + U','Tools'],['Alt + Shift + S','Settings'],['Alt + Shift + C','Quick Capture']]){const row=make('div');row.append(make('kbd',key),make('span',label));shortcuts.append(row)}
 const tabs=make('div','','sa-settings-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Settings sections');
 const pane=make('div','','sa-settings-pane'),sections=[
 ['Appearance',blurb,make('h3','Accent theme'),themeGrid,make('h3','Logo color'),logoGrid,make('h3','Animation'),motion,reset],
 ['Study',make('h3','Default study plan'),planGrid,make('h3','Break duration'),breakGrid],
 ['Workspace',make('h3','When Study App opens'),make('p','Choose where to begin each time you return.'),startup,make('h3','Study availability'),make('p','Set the days and time you can study in Plan.'),availability],
 ['Course',make('h3','Course material'),make('p','Replace your syllabus or return to your study setup.'),course],
 ['Shortcuts',make('h3','Keyboard shortcuts'),shortcuts]
 ];const sectionButtons=[];
 function openSection(index){sections.forEach((section,i)=>{sectionButtons[i].setAttribute('aria-pressed',String(i===index));section[1].parentElement.hidden=i!==index});pane.scrollTop=0}
 for(const [i,section] of sections.entries()){
  const group=make('section','','sa-settings-section');group.setAttribute('aria-label',section[0]);group.append(...section.slice(1));pane.append(group);
  const b=button(section[0],()=>openSection(i));tabs.append(b);sectionButtons.push(b)
 }
 const layout=make('div','','sa-settings-layout');layout.append(tabs,pane);
 dialog.append(head,layout,status);openSection(0);
 document.body.append(dialog);nav.append(trigger);
 // Keep syllabus management reachable, without a separate Sample/Syllabus control in the header.
 nav.querySelectorAll('[data-syllabus-open]').forEach(b=>{b.hidden=true;b.classList.add('sa-hidden-course')});
 apply();syncPreferences();
 dialog.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))trigger.focus()});
 window.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.repeat||event.isComposing||!event.altKey||!event.shiftKey||event.metaKey||event.ctrlKey||document.querySelector('dialog[open]'))return;
  if(event.target?.isContentEditable||event.target?.closest?.('input,textarea,select,[role="textbox"]'))return;
  if(event.code==='KeyS'){event.preventDefault();trigger.click();return}
  if(event.code==='KeyC'&&S.get()&&window.Journal?.capture){event.preventDefault();window.Journal.capture();return}
  const routes={KeyR:'reviews',KeyL:'planning',KeyW:'desk',KeyF:'focus',KeyU:'tools'},id=routes[event.code];
  if(!id||!S.get()||!S.pages[id])return;
  event.preventDefault();const a=nav.querySelector('[data-fn-route="'+id+'"]');
  if(a){a.click();return}
  const jump=make('a');jump.href=S.pages[id][1];jump.hidden=true;document.body.append(jump);jump.click();jump.remove()
 });
})();

/* A movable/resizable toolbar, deliberately constrained to its sticky header. */
(()=>{
 const S=window.FieldnoteSyllabus,nav=document.querySelector('.fn-top.book-header .fn-nav');if(!S||!nav)return;
 const parent=nav.parentElement,key='study-app-dock-v1',limit=(n,min,max)=>Math.max(min,Math.min(max,n));
 let cfg=S.read(key,{});cfg={width:limit(Number(cfg?.width)||100,76,100),x:Number.isFinite(cfg?.x)?cfg.x:0};
 const desktop=matchMedia('(min-width:1051px)');
 function draw(save=false){
  nav.style.setProperty('--sa-dock-width',cfg.width+'%');
  const room=Math.max(0,(parent.clientWidth-nav.offsetWidth)/2);cfg.x=limit(cfg.x,-room,room);
  nav.style.setProperty('--sa-dock-x',(desktop.matches?cfg.x:0)+'px');
  if(save)S.write(key,cfg)
 }
 function handle(label,text,kind){
  const b=document.createElement('button');b.type='button';b.className='sa-dock-handle sa-dock-'+kind;b.setAttribute('aria-label',label);b.title=label;b.textContent=text;nav.append(b);
  let origin;
  b.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();origin=[e.clientX,cfg.width,cfg.x];try{b.setPointerCapture(e.pointerId)}catch{}});
  b.addEventListener('pointermove',e=>{if(!origin)return;const dx=e.clientX-origin[0];if(kind==='resize')cfg.width=limit(origin[1]+200*dx/parent.clientWidth,76,100);else cfg.x=origin[2]+dx;draw()});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,()=>{if(!origin)return;origin=null;draw(true)});
  b.addEventListener('keydown',e=>{if(e.key==='Home'){e.preventDefault();cfg={width:100,x:0};draw(true);return}
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const sign=e.key==='ArrowRight'?1:-1;if(kind==='resize')cfg.width=limit(cfg.width+sign*2,76,100);else cfg.x+=sign*12;draw(true)});
  b.addEventListener('dblclick',()=>{cfg={width:100,x:0};draw(true)});
 }
 handle('Resize toolbar · Home resets','↘','resize');
 nav.tabIndex=0;nav.setAttribute('aria-description','Drag empty toolbar space to move, or use arrow keys');
 let moving=null;
 nav.addEventListener('pointerdown',e=>{if(!desktop.matches||e.button!==0||e.target.closest('a,button,input,select,textarea,label,[role=button]'))return;moving=[e.clientX,cfg.x];try{nav.setPointerCapture(e.pointerId)}catch{}});
 nav.addEventListener('pointermove',e=>{if(!moving)return;cfg.x=moving[1]+e.clientX-moving[0];draw()});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])nav.addEventListener(name,()=>{if(!moving)return;moving=null;draw(true)});
 nav.addEventListener('keydown',e=>{if(e.target!==nav||!desktop.matches)return;if(e.key==='Home'){e.preventDefault();cfg={width:100,x:0};draw(true)}else if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();cfg.x+=e.key==='ArrowRight'?12:-12;draw(true)}});
 nav.classList.add('sa-liquid-dock');draw();window.addEventListener('resize',()=>draw(),{passive:true});
})();

/* Expandable paper surfaces keep the original editor and its data intact. */
(()=>{
 const surface=document.querySelector('#study-today')||document.querySelector('#notebook');if(!surface)return;
 const today=surface.id==='study-today',name=today?'Today newspaper':'Notebook';const root=document.body;
 const toolbar=document.createElement('div');toolbar.className='sa-paper-controls';
 const expand=document.createElement('button');expand.type='button';expand.className='sa-paper-expand';expand.textContent='⤢';expand.title='Expand '+name;expand.setAttribute('aria-label','Expand '+name);expand.setAttribute('aria-pressed','false');toolbar.append(expand);
 const grip=document.createElement('button');grip.type='button';grip.className='sa-paper-corner';grip.textContent='↘';grip.title='Resize '+name;grip.setAttribute('aria-label','Resize '+name+' with arrow keys or drag');surface.append(grip);
 surface.prepend(toolbar);let expanded=false,drag=null,extra=0;
 function render(){surface.classList.toggle('sa-paper-expanded',expanded);root.classList.toggle('sa-wide-'+(today?'today':'note'),expanded);surface.style.setProperty('--sa-paper-extra',extra+'px');expand.setAttribute('aria-pressed',String(expanded));expand.setAttribute('aria-label',(expanded?'Restore ':'Expand ')+name);expand.title=(expanded?'Restore ':'Expand ')+name;expand.textContent=expanded?'↙':'⤢'}
 expand.onclick=()=>{expanded=!expanded;render()};function stretch(n){extra=Math.max(0,Math.min(800,Math.round(n)));render()}
 grip.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();drag=[e.clientX,e.clientY,extra];try{grip.setPointerCapture(e.pointerId)}catch{}});
 grip.addEventListener('pointermove',e=>{if(!drag)return;if(Math.abs(e.clientX-drag[0])>35&&innerWidth>700)expanded=e.clientX>drag[0];stretch(drag[2]+e.clientY-drag[1])});
 for(const t of ['pointerup','pointercancel','lostpointercapture'])grip.addEventListener(t,()=>drag=null);
 grip.addEventListener('keydown',e=>{if(!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home'].includes(e.key))return;e.preventDefault();if(e.key==='Home'){extra=0;expanded=false;render()}else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){expanded=e.key==='ArrowRight';render()}else stretch(extra+(e.key==='ArrowDown'?60:-60))});
})();

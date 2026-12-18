'use strict';
(()=>{
const KEY='fieldnote-syllabus-v1',MAX_FILE=20000000,MAX_TEXT=160000;
const C=window.FieldnoteCourse, profile=window.FieldnoteProfile;
const read=(k,f=null)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
function get(){const s=read(KEY);return s&&typeof s.name==='string'&&s.name.length<=180&&typeof s.text==='string'&&s.text.length>=12&&s.text.length<=MAX_TEXT&&Number.isFinite(s.addedAt)?s:null}
const pages={
 'study-today':['Today','study.html#study-today'],'study-sprint':['Practice','study.html#study-sprint'],
 planning:['Plan','study.html#planning'],guide:['Study guide','study.html#guide'],reviews:['Review','study.html#reviews'],
 notebook:['Notes','index.html#notebook'],desk:['Desk','index.html#desk'],focus:['Focus','index.html#focus'],
 tools:['Tools','study.html#tools'],diary:['Diary','index.html#diary'],board:['Whiteboard','whiteboard.html'],
 'study-drills':['Flashcards','study.html#study-drills'],lab:['Search','index.html#lab'],
 'grade-lab':['Grade Lab','study.html#grade-lab'],'exam-prep':['Exam prep','study.html#exam-prep'],
 outlineTasks:['To-do','index.html#outlineTasks'],'backup-tools':['Backup','index.html#backup-tools'],
 'calendar-export':['Calendar export','index.html#calendar-export'],
 'motion':['Motion Studio','motion-studio.html']
};
const route=()=>document.body.matches('.wb-app')?'board':document.getElementById('fm-app')?'motion':location.hash.slice(1);
const has=k=>Object.hasOwn(pages,k);
const settings=()=>read('fieldnote-preferences-v2',{});
const recent=()=>read('fieldnote-return-v2','');
const sandbox=profile.sandbox;
const $=id=>document.getElementById(id);
const link=(k,label)=>{const a=document.createElement('a');a.href=pages[k][1];a.textContent=label||pages[k][0];return a};
let firstTarget=route();
const gate=document.createElement('dialog');
gate.id='syllabus-dialog';gate.setAttribute('aria-labelledby','syllabus-title');
gate.innerHTML='<div class="fn-book-art" aria-hidden="true"><div class="fn-volume"><span>Study App</span><i></i><b>STUDY JOURNAL</b></div></div>'+
 '<div class="fn-setup"><div class="fn-wordmark"><img src="fieldnote.svg" width="26" height="26" alt=""> Study App</div>'+
 '<h1 id="syllabus-title" tabindex="-1">Start from your syllabus</h1><p id="syllabus-caption"></p>'+
 '<div id="syllabus-entry"><button id="syllabus-pick" class="fn-solid" type="button"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6"/></svg>Upload a file</button><input type="file" hidden id="syllabus-file" accept=".txt,.md,.markdown,.csv,.pdf"><button id="syllabus-paste">Paste syllabus text</button><button id="syllabus-sample">Try a fictional sample</button><small id="syllabus-formats">TXT, Markdown or CSV · up to 20 MB and 160,000 characters. Text PDFs up to 80 pages require the optional PDF reader.</small></div>'+
 '<form id="syllabus-write" hidden><label for="syllabus-name">Course name (optional)</label><input id="syllabus-name" maxlength="120"><label for="syllabus-text">Syllabus text</label><textarea id="syllabus-text" rows="6" maxlength="160000"></textarea><button class="fn-solid">Use this text</button><button id="syllabus-back" type="button">Back</button></form>'+
 '<div id="syllabus-actions" hidden></div><p role="alert" id="syllabus-status"></p><button id="syllabus-close" hidden>Cancel</button><small class="fn-local">Saved only in this browser. No account needed.</small></div>';
document.body.append(gate);
const part=k=>$('syllabus-'+k),status=part('status');
function fail(msg){status.textContent=msg}
let busy=false;
function view(mode){
 const s=get(),start=mode==='start'&&s;
 for(const key of ['entry','write','actions'])part(key).hidden=key!==(start?'actions':mode);
 part('title').textContent=start?(sandbox?'Sample course':'What’s next?'):mode==='write'?'Paste your syllabus':s?'Replace syllabus':'Start from your syllabus';
 part('caption').textContent=start?s.name:s?'Your current syllabus stays in place until the new one saves. Notes, cards and plans stay here.':'Turn your course material into a plan, a study guide and practice questions.';
 part('sample').hidden=!!s;
 part('close').hidden=!s;part('close').textContent=start?'Close':'Cancel';
 gate.setAttribute('closedby',s?'closerequest':'none');fail('');
 if(start){
  const out=part('actions');out.replaceChildren();
  const dates=C.deadlines(s.text),cards=C.extract(s.text).cards,hasDates=dates.length>0,hasCards=cards.length>0;
  part('caption').textContent=s.name+' · '+(hasCards?cards.length+' practice prompts':'Add definitions in Notes to practice')+' · '+(hasDates?dates.length+' possible deadlines to review':'No clear deadlines detected')+'.';
  const best=has(firstTarget)?firstTarget:hasDates?'planning':hasCards?'study-sprint':'notebook';
  const choices=new Map([[best,has(firstTarget)?'Continue to '+pages[best][0]:null]]);
  for(const [key,label] of [['planning','Plan deadlines'],['study-sprint','Start quick practice'],['notebook','Open Notes'],['focus','Start Focus'],['study-today','Today'],['desk','Open workspace']]){
   if(!choices.get(key))choices.set(key,label);
  }
  if(has(recent())&&!choices.has(recent()))choices.set(recent(),'Continue '+pages[recent()][0]);
  for(const [k,label] of choices){const a=link(k,label);if(k===best)a.className='fn-solid';a.onclick=()=>gate.close();out.append(a)}
  const replace=document.createElement('button');replace.textContent=sandbox?'Exit sample':'Replace syllabus';
  replace.onclick=()=>sandbox?profile.exit():view('entry');out.append(replace);firstTarget='';
 }
 if(!gate.open)gate.showModal();
 part(mode==='write'?'text':'title').focus({preventScroll:true});
}
function update(){
 const s=get();document.body.toggleAttribute('data-syllabus-required',!s);
 document.querySelectorAll('[data-syllabus-open]').forEach(b=>{
  b.textContent=sandbox?'Sample':'Syllabus';b.title=s?s.name:'Add a syllabus';
  b.onclick=()=>{firstTarget='';view(get()?'start':'entry')};
 });
 if(!s&&!gate.open)view('entry');
}
window.FieldnoteSyllabus={get,read,write,pages,route,settings,recent,open:()=>view(get()?'start':'entry')};
async function extract(f){
 const pdfType=/\.pdf$/i.test(f.name)||f.type==='application/pdf';
 if(!pdfType&&!/\.(txt|md|markdown|csv)$/i.test(f.name))throw Error('Choose a PDF, TXT, Markdown, or CSV file.');
 if(!f.size||f.size>MAX_FILE)throw Error('Choose a nonempty syllabus file under 20 MB.');
 if(!pdfType){
  const content=(await f.text()).trim();if(content.length>MAX_TEXT)throw Error('That text file is too long. Save just the syllabus in a smaller file, then try again.');return content
 }
 const pdf=await import('./pdfjs/pdf.min.mjs').catch(()=>{throw Error('This copy lacks the optional PDF reader. Paste selectable text or use TXT, CSV or Markdown.')});pdf.GlobalWorkerOptions.workerSrc=new URL('pdfjs/pdf.worker.min.mjs',document.baseURI).href;
 const task=pdf.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false,disableFontFace:true,useSystemFonts:false,useWasm:false,standardFontDataUrl:new URL('pdfjs/standard_fonts/',document.baseURI).href});
 try{
  const doc=await task.promise;if(doc.numPages>80)throw Error('That PDF has more than 80 pages. Save just the syllabus pages, then try again.');
  let content='';
  for(let n=1;n<=doc.numPages;n++){const page=await doc.getPage(n),txt=await page.getTextContent();content+=txt.items.map(item=>(item.str||'')+(item.hasEOL?'\n':' ')).join('')+'\n';if(content.length>MAX_TEXT)throw Error('There is too much text. Save just the syllabus pages, then try again.');page.cleanup()}
  return content.trim();
 }finally{await task.destroy()}
}

function save(name,raw){
 const text=raw.trim();
 if(text.length>MAX_TEXT||/\0/.test(text)||text.replace(/[^\p{L}\p{N}]/gu,'').length<12||!/\p{L}{2}/u.test(text))throw Error('Add readable course text. A scan needs text recognition first.');
 if(get()?.text===text)throw Error('This syllabus is already saved. Cancel to keep using it.');
 const s={name:name.trim().slice(0,180)||'My syllabus',text,addedAt:Date.now()};
 if(!write(KEY,s))throw Error('Could not save. Check browser storage or free space. Your last saved syllabus is unchanged.');
 part('text').value=part('name').value='';
 document.dispatchEvent(new CustomEvent('fieldnote-syllabus-change'));update();view('start');
}
async function choose(f){
 if(!f||busy)return;
 busy=true;part('entry').querySelectorAll('button').forEach(b=>b.disabled=true);fail('Reading file…');
 const ticket=++serial;
 const cancel=document.createElement('button');cancel.id='syllabus-cancel-file';cancel.type='button';cancel.textContent='Cancel import';cancel.onclick=()=>{serial++;cancel.remove();busy=false;part('entry').querySelectorAll('button').forEach(b=>b.disabled=false);part('file').value='';fail('Import canceled.');part('pick').focus()};part('entry').append(cancel);
 try{const text=await extract(f);if(ticket===serial&&gate.open)save(f.name,text)}
 catch(e){if(ticket===serial)fail(e.name==='PasswordException'?'Unlock the PDF first or paste the text.':e.message||'Unable to read that file.')}
 finally{cancel.remove();if(ticket===serial){busy=false;part('file').value='';part('entry').querySelectorAll('button').forEach(b=>b.disabled=false)}}
}
let serial=0;
part('pick').onclick=()=>part('file').click();part('file').onchange=()=>choose(part('file').files[0]);
part('entry').ondragover=e=>{e.preventDefault();part('entry').classList.add('over')};
part('entry').ondragleave=()=>part('entry').classList.remove('over');
part('entry').ondrop=e=>{e.preventDefault();part('entry').classList.remove('over');choose(e.dataTransfer.files[0])};
part('paste').onclick=()=>view('write');part('back').onclick=()=>view('entry');
part('write').onsubmit=e=>{e.preventDefault();try{save(part('name').value,part('text').value)}catch(e){fail(e.message)}};
part('sample').onclick=()=>{
 const text='Learning & Memory\nQuiz 1: Jan 14, 2027.\nReflection: Jan 22, 2027.\nFinal: date TBD.\nObjective: Compare strategies for remembering ideas.\nRetrieval practice means trying to recall information before checking it.\nRereading means looking at the notes again.\nSpaced practice means revisiting material across sessions.\nExample: Recall a list on Monday and try again on Thursday.\nClassical conditioning associates stimuli; operant conditioning concerns behavior and its consequences.';
 try{sessionStorage.setItem('fn-show-sample','1');profile.enter({name:'Learning & Memory · Fictional sample',text,addedAt:Date.now()})}
 catch{fail('Temporary storage is blocked. Try pasting text instead.')}
};
part('close').onclick=()=>{if(get()){if(busy)part('cancel-file')?.click();serial++;gate.close();if(!route()&&document.body.matches('.fn-home'))goHome()}};
gate.oncancel=e=>{if(busy)part('cancel-file')?.click();serial++;if(!get()){e.preventDefault();if(!part('write').hidden)view('entry')}};
gate.onclose=()=>{if(!get())view('entry')};
function goHome(){
 const h=settings().home||'adaptive';
 const k=h==='desk'?'desk':h==='resume'&&has(recent())?recent():'study-today';
 location.replace(pages[k][1]);
}
function visit(){
 const k=route();if(!get())return;
 if(!k&&document.body.matches('.fn-home')&&!new URLSearchParams(location.search).has("q")&&!gate.open){goHome();return}
 if(has(k)&&!['study-today','tools','backup-tools'].includes(k))write('fieldnote-return-v2',k);
 document.querySelectorAll('.fn-navlinks a').forEach(a=>{a.toggleAttribute('data-active',a.dataset.fnRoute===k)});
 if(document.body.matches('.fn-home')){
  document.body.toggleAttribute('data-desk-only',k==='desk');
  if(k==='desk'){
   const load=$('diary-load-desk');if($('diary-desk-stage')?.hidden)load?.click();
   window.scrollTo(0,0);
  }
 }
}
if(sandbox){
 const tag=document.createElement('div');tag.id='fn-sandbox';tag.textContent='Fictional sample · Temporary workspace ';
 const exit=document.createElement('button');exit.textContent='Exit sample';exit.onclick=profile.exit;tag.append(exit);document.body.prepend(tag);
}
if($('backup-tools')&&!get()){
 const backup=$('backup-tools'),moved=document.createElement('div'),restore=document.createElement('button');
 const parent=backup.parentElement,following=backup.nextSibling;
 restore.type='button';restore.textContent='Restore a backup';
 restore.onclick=()=>{
  moved.append(backup);part('entry').hidden=true;part('title').textContent='Restore saved work';
  part('caption').textContent='Preview the categories first. Existing work is protected. Review the merge before saving.';
  const close=document.createElement('button');close.textContent='Back to setup';moved.append(close);
  backup.querySelectorAll('details').forEach(d=>d.open=true);
  close.onclick=()=>{parent.insertBefore(backup,following);moved.replaceChildren();view('entry')};
 };
 part('entry').append(restore);part('entry').after(moved);
}
update();
if(sandbox&&sessionStorage.getItem('fn-show-sample')){sessionStorage.removeItem('fn-show-sample');view('start')}
window.addEventListener('storage',e=>{if(e.key===KEY){if(get()&&gate.open)gate.close();update();document.dispatchEvent(new Event('fieldnote-syllabus-change'))}});
window.addEventListener('pageshow',update);
window.addEventListener('hashchange',visit);
document.addEventListener('DOMContentLoaded',visit);
})();

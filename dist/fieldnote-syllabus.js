'use strict';
(()=>{
const KEY='fieldnote-syllabus-v1', MAX_FILE=20000000, MAX_TEXT=160000;
const $=id=>document.getElementById('syllabus-'+id);
function get(){try{const a=JSON.parse(localStorage.getItem(KEY));return a&&typeof a.name==='string'&&a.name.length<=180&&typeof a.text==='string'&&a.text.length>=12&&a.text.length<=MAX_TEXT&&Number.isFinite(a.addedAt)?a:null}catch{return null}}
window.FieldnoteSyllabus={get};
function node(tag,text,attrs={}){const n=document.createElement(tag);if(text)n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n}
const dialog=node('dialog',null,{id:'syllabus-dialog','aria-labelledby':'syllabus-title',closedby:'closerequest'}),title=node('h1','Start with your syllabus',{id:'syllabus-title'}),caption=node('p','Add your course syllabus before you open the study tools. Your file is read and saved in this browser, not uploaded to a server.'),pick=node('button','Choose or drop a syllabus',{id:'syllabus-pick',type:'button'}),file=node('input',null,{type:'file',id:'syllabus-file',accept:'.pdf,.txt,.md,.csv,.markdown,application/pdf,text/plain,text/markdown,text/csv',hidden:''}),note=node('small','PDF, TXT, Markdown or CSV · up to 20 MB'),status=node('p',null,{id:'syllabus-status',role:'status'}),close=node('button','Back to Fieldnote',{id:'syllabus-close',type:'button',hidden:''});
const entry=node('div',null,{class:'syllabus-entry'});entry.append(pick,file,note);
dialog.append(node('p','FIELDNOTE / COURSE SETUP',{class:'syllabus-kicker'}),title,caption,entry,status,close);
document.body.append(dialog);
let busy=false;
function render(){
 const current=get();document.body.toggleAttribute('data-syllabus-required',!current);
 for(const el of [...document.body.children]){
  if(el===dialog||el.matches('script,style,link,template,noscript'))continue;
  if(!current&&!el.inert){el.inert=true;el.dataset.syllabusInert='yes'}
  if(current&&el.dataset.syllabusInert==='yes'){el.inert=false;delete el.dataset.syllabusInert}
 }
 dialog.setAttribute('closedby',current?'closerequest':'none');
 for(const b of document.querySelectorAll('[data-syllabus-open]')){
  b.textContent=current?'Syllabus':'Add syllabus';
  b.title=current?'Current syllabus: '+current.name:'Add a course syllabus';
  b.onclick=()=>open();
 }
 if(!current&&!dialog.open)open();
}
function open(){
 const current=get();
 title.textContent=current?'Your syllabus':'Start with your syllabus';
 caption.textContent=current?'Switch to a new syllabus whenever you need. Other notes, cards, and study sessions stay put.':'Add your course syllabus before you open the study tools. Your file is read and saved in this browser, not uploaded to a server.';
 pick.textContent=current?'Choose a replacement syllabus':'Choose or drop a syllabus';
 status.textContent=current?'Current file: '+current.name:'';
 close.hidden=!current;
 if(!dialog.open)dialog.showModal();
}
async function extract(f){
 const pdfType=/\.pdf$/i.test(f.name)||f.type==='application/pdf';
 if(!pdfType&&!/\.(txt|md|markdown|csv)$/i.test(f.name))throw Error('Choose a PDF, TXT, Markdown, or CSV file.');
 if(!f.size||f.size>MAX_FILE)throw Error('Choose a nonempty syllabus file under 20 MB.');
 if(!pdfType){
  const content=(await f.text()).trim();if(content.length>MAX_TEXT)throw Error('That text file is too long. Save just the syllabus in a smaller file, then try again.');return content
 }
 const pdf=await import('./pdfjs/pdf.min.mjs');pdf.GlobalWorkerOptions.workerSrc=new URL('pdfjs/pdf.worker.min.mjs',document.baseURI).href;
 const task=pdf.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false,disableFontFace:true,useSystemFonts:false,useWasm:false,standardFontDataUrl:new URL('pdfjs/standard_fonts/',document.baseURI).href});
 try{
  const doc=await task.promise;if(doc.numPages>80)throw Error('That PDF has more than 80 pages. Save just the syllabus pages, then try again.');
  let content='';
  for(let n=1;n<=doc.numPages;n++){const page=await doc.getPage(n),txt=await page.getTextContent();content+=txt.items.map(item=>(item.str||'')+(item.hasEOL?'\n':' ')).join('')+'\n';if(content.length>MAX_TEXT)throw Error('There is too much text. Save just the syllabus pages, then try again.');page.cleanup()}
  return content.trim();
 }finally{await task.destroy()}
}
async function choose(f){
 if(!f||busy)return;
 busy=true;pick.disabled=true;status.textContent='Reading your syllabus…';
 try{
  const text=await extract(f);
  if(text.replace(/\s/g,'').length<12)throw Error('No readable text found. Try a text-selectable PDF or save the syllabus as a TXT file.');
  localStorage.setItem(KEY,JSON.stringify({name:f.name.slice(0,180),text,addedAt:Date.now()}));
  if(!get())throw Error('The browser could not save this syllabus.');
  dialog.close();render();document.dispatchEvent(new CustomEvent('fieldnote-syllabus-change'));
  const button=document.querySelector('[data-syllabus-open]');if(button)button.focus();
 }catch(e){status.textContent=e?.name==='PasswordException'?'That PDF is password protected. Try an unlocked syllabus file.':e?.name==='QuotaExceededError'?'This browser is out of storage. Free some space and try again.':(e?.message||'Could not read this file. Try a TXT or PDF syllabus.')}
 finally{busy=false;pick.disabled=false;file.value=''}
}
pick.onclick=()=>file.click();
file.onchange=()=>choose(file.files?.[0]);
entry.addEventListener('dragover',e=>{e.preventDefault();entry.dataset.hover='true'});
entry.addEventListener('dragleave',()=>delete entry.dataset.hover);
entry.addEventListener('drop',e=>{e.preventDefault();delete entry.dataset.hover;choose(e.dataTransfer?.files?.[0])});
close.onclick=()=>{if(get())dialog.close()};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&dialog.open&&!get()){e.preventDefault();e.stopImmediatePropagation()}
},true);
dialog.addEventListener('cancel',e=>{if(!get())e.preventDefault()});
dialog.addEventListener('close',()=>{if(!get()&&!dialog.open)open()});
window.addEventListener('storage',e=>{if(e.key===KEY){if(get()&&dialog.open)dialog.close();render();document.dispatchEvent(new CustomEvent('fieldnote-syllabus-change'))}});
window.addEventListener('pageshow',render);render();
})();

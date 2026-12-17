'use strict';
function sprintFileCards(text){
 const generic = new Set('because therefore without through between however including different information another example before during important something according understand following'.split(' '));
 const lines=String(text).slice(0,150000).split(/\n+|(?<=[.!?])\s+/).map(s=>s.replace(/^\s*(?:[-*•#]+|\d+[.)])\s*/,'').replace(/\s+/g,' ').trim());
 const cards=[],seen=new Set();
 for(const line of lines){
  const d=/^([^:–—]{3,65})(?::|\s+[–—])\s+(.{8,300})$/.exec(line);
  if(!d&&(line.length<30||line.length>320))continue;
  const w=d?null:[...line.matchAll(/\p{L}[\p{L}\p{M}'’-]{4,}/gu)].filter(m=>!generic.has(m[0].toLowerCase())&&line.toLowerCase().split(m[0].toLowerCase()).length===2).sort((a,b)=>b[0].length-a[0].length)[0];
  if(!d&&!w)continue;
  const q=d?'What does “'+d[1].trim()+'” mean in your notes?':line.slice(0,w.index)+'_____'+line.slice(w.index+w[0].length);
  const id=q.toLowerCase();if(seen.has(id))continue;
  seen.add(id);cards.push({q,a:d?d[2]:w[0],source:line});
  if(cards.length===16)break;
 }
 return cards;
}
function sprintStudyGuide(text){
 const source=String(text).slice(0,150000);
 const cards=sprintFileCards(source);
 const highlights=Array.from(new Set(source.split(/\n+|(?<=[.!?])\s+/).map(s=>s.trim()).filter(s=>s.length>=15&&s.length<=500))).slice(0,8);
 return {highlights,prompts:cards.slice(0,6)};
}
if(typeof module!=='undefined')module.exports={fileCards:sprintFileCards,studyGuide:sprintStudyGuide};
if(typeof document!=='undefined')(()=>{
 const get=id=>document.getElementById('sprint-file'+(id?'-'+id:'')),file=get('');if(!file)return;
 const status=get('status'),stage=get('stage'),actions=get('actions'),drop=document.getElementById('sprint-drop'),label=get('label');
 let guide={highlights:[],prompts:[]},deck=[],position=0,kind='',shown=false,epoch=0,attempt='';
 const make=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node};
 const btn=(label,fn)=>{const b=make('button',label);b.type='button';b.onclick=fn;return b};
 const say=t=>{status.textContent=t};
 function reset(){guide={highlights:[],prompts:[]};stage.classList.remove('fn-flashcard-depth');deck=[];position=0;kind='';shown=false;attempt='';stage.hidden=true;stage.replaceChildren();actions.hidden=true}
 async function readFile(f){
  if(f.size>10*1024*1024)throw new RangeError('Choose a file up to 10 MB.');
  if(/\.(?:txt|md|markdown)$/i.test(f.name))return {text:await f.text(),truncated:false};
  if(!/\.pdf$/i.test(f.name))throw new RangeError('Choose a TXT, Markdown, or PDF file.');
  const pdf=await import('./pdfjs/pdf.min.mjs');
  pdf.GlobalWorkerOptions.workerSrc=new URL('./pdfjs/pdf.worker.min.mjs',document.baseURI).href;
  const task=pdf.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false,disableFontFace:true,useSystemFonts:false,useWasm:false,standardFontDataUrl:new URL('./pdfjs/standard_fonts/',document.baseURI).href});
  try{
   const d=await task.promise,chunks=[];
   let remaining=150000,pages=0;
   for(let i=1;i<=Math.min(d.numPages,30)&&remaining>0;i++){
    const page=await d.getPage(i),body=await page.getTextContent();
    const text=body.items.map(x=>(x.str||'')+(x.hasEOL?'\n':' ')).join('');
    chunks.push(text.slice(0,remaining));remaining-=text.length;pages++;page.cleanup();
   }
   return {text:chunks.join('\n'),truncated:d.numPages>pages||remaining<0};
  }finally{await task.destroy()}
 }
 function prepare(text, name, truncated=false){
  deck=sprintFileCards(text);guide=sprintStudyGuide(text);actions.hidden=false;
  get('guide').disabled=!guide.highlights.length&&!guide.prompts.length;
  get('quiz').disabled=get('cards').disabled=!deck.length;
  say(deck.length?deck.length+' prompts ready from '+name+'.'+(truncated?' Used the beginning of this PDF (up to 30 pages).':''):'No usable sentences found. Try complete sentences or “term: definition” lines. Scanned PDFs are not supported.');
 }
 function syllabus(){
  const current=window.FieldnoteSyllabus?.get();
  return typeof current?.text==='string'&&current.text.trim()?current:null;
 }
 if(!get('use-syllabus')){
  const controls=make('div');controls.className='sh-actions';
  const use=btn('Use uploaded syllabus',()=>{
   const current=syllabus();if(!current){syncSyllabus();return}
   epoch++;reset();file.value='';
   const name=typeof current.name==='string'&&current.name.trim()?current.name:'your syllabus';
   if(label)label.textContent=name;
   prepare(current.text,name);
  });
  use.id='sprint-file-use-syllabus';controls.append(use);status.before(controls);
  function syncSyllabus(){controls.hidden=!syllabus();}
  document.addEventListener('fieldnote-syllabus-change',syncSyllabus);
  document.addEventListener('DOMContentLoaded',syncSyllabus,{once:true});
  window.addEventListener('pageshow',syncSyllabus);
  syncSyllabus();
 }
 async function loadStudyFile(f){
  reset(); const stamp=++epoch;
  if(!f){if(label)label.textContent='Drop a study file here';say('');return;}
  if(label)label.textContent=f.name;
  say('Reading your file…');
  try{const input=await readFile(f);if(stamp!==epoch)return;prepare(input.text,f.name,input.truncated);}
  catch(e){if(stamp!==epoch)return;file.value='';if(label)label.textContent='Drop a study file here';say(e instanceof RangeError?e.message:'Could not read this file. Try TXT, Markdown, or an unlocked PDF with selectable text.');}
 }
 file.addEventListener('change',()=>loadStudyFile(file.files[0]));
 if(drop){
  const hasFiles=e=>Array.from(e.dataTransfer?.types||[]).includes('Files');
  drop.addEventListener('dragover',e=>{if(!hasFiles(e))return;e.preventDefault();e.dataTransfer.dropEffect='copy';drop.classList.add('is-dragging');});
  drop.addEventListener('dragleave',e=>{if(!e.relatedTarget||!drop.contains(e.relatedTarget))drop.classList.remove('is-dragging');});
  drop.addEventListener('drop',e=>{
   drop.classList.remove('is-dragging');
   if(!hasFiles(e))return;
   e.preventDefault();
   const incoming=e.dataTransfer.files;
   if(incoming.length!==1){say('Drop one file at a time.');return;}
   file.value='';loadStudyFile(incoming[0]);
  });
 }
 get('replace').onclick=()=>file.click();
 get('guide').onclick=()=>{
  if(!guide.highlights.length&&!guide.prompts.length)return;
  stage.replaceChildren();stage.classList.remove('fn-flashcard-depth');stage.hidden=false;
  const title=make('h3','Study guide from your file');title.tabIndex=-1;
  stage.append(title,make('p','Read the key excerpts, then try the practice prompts without looking back.'));
  const highlights=make('ul');
  for(const line of guide.highlights)highlights.append(make('li',line));
  if(highlights.children.length)stage.append(make('h4','Key excerpts'),highlights);
  if(guide.prompts.length)stage.append(make('h4','Practice prompts'));
  for(const prompt of guide.prompts){
   const item=make('details');item.append(make('summary',prompt.q),make('p',prompt.a));stage.append(item);
  }
  title.focus({preventScroll:true});
 };
 get('clear').onclick=()=>{epoch++;reset();file.value='';if(label)label.textContent='Drop a study file here';say('File removed.');file.focus()};
 function render(){
  stage.replaceChildren();stage.hidden=false;stage.classList.toggle('fn-flashcard-depth',kind==='card');
  const card=deck[position],title=make('h4',(kind==='quiz'?'Question ':'Flashcard ')+(position+1)+' of '+deck.length);
  title.tabIndex=-1;stage.append(title,make('p',card.q));
  if(shown){
   if(attempt)stage.append(make('p','You answered: '+attempt));
   stage.append(make('p','Answer: '+card.a),make('p','From your file: '+card.source));
   stage.append(btn(position+1===deck.length?'Finish':'Next',()=>{
    if(position+1===deck.length){stage.hidden=true;stage.replaceChildren();say('Finished '+deck.length+(kind==='quiz'?' questions.':' flashcards.'));get(kind==='quiz'?'quiz':'cards').focus();return;}
    position++;shown=false;attempt='';render();
   }));
  }else if(kind==='quiz'){
   const form=make('form'),label=make('label','Your answer'),field=make('input'),check=make('button','Check my answer');
   field.id='sprint-file-answer';field.maxLength=450;label.htmlFor=field.id;form.append(label,field,check);
   form.onsubmit=e=>{e.preventDefault();attempt=field.value.trim();shown=true;render()};stage.append(form);
  }else stage.append(btn('Reveal answer',()=>{shown=true;render()}));
  title.focus({preventScroll:true});
 }
 for(const [id,k] of [['quiz','quiz'],['cards','card']])get(id).onclick=()=>{if(!deck.length)return;kind=k;position=0;shown=false;attempt='';render()};
})();

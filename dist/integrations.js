'use strict';
(() => {
 const byId=id=>document.getElementById(id), get=id=>byId('aster-int-'+id);
 if(!byId('integrations'))return;
 const subject=get('subject'), text=get('text'), md=get('md'), txt=get('txt'), copy=get('copy'), draftStatus=get('draft-status');
 const school=get('school'), portal=get('portal'), linkStatus=get('link-status'), canvasStatus=get('canvas-status');
 const path=document.querySelector('.fn-handoff-path');
 path?.addEventListener('click',()=>{path.classList.remove('is-active');requestAnimationFrame(()=>path.classList.add('is-active'))});
 const template='## Big idea\n\n## Key terms\n- \n\n## Practice question\n\n## Source links\n- ';
 function draft(){
  const title=subject.value.replace(/[\r\n\t]+/g,' ').trim()||'Fieldnote study notes';
  const content=text.value.trim();
  return {title,content};
 }
 function state(){
  const has=Boolean(draft().content);md.disabled=!has;txt.disabled=!has;copy.disabled=!has;get('template').disabled=has;
 }
 subject.addEventListener('input',state);
 text.addEventListener('input',state);
 state();
 get('template').addEventListener('click',()=>{
  if(text.value.trim())return;
  text.value=template;state();text.focus();draftStatus.textContent='Template added. Replace the headings or fill them in.';
 });
 get('cornell')?.addEventListener('click',()=>{
  if(text.value.trim()){draftStatus.textContent='There’s already a draft. Copy it or clear it before pulling in your notes.';return}
  const read=(id)=>byId(id)?.value.trim()||'';
  const content=[['Questions and cues',read('cn-cues')],['Notes',read('cn-notes')],['Summary',read('cn-summary')]].filter(x=>x[1]);
  if(!content.length){draftStatus.textContent='Write a Cornell note first, then come back to prepare your handoff.';return}
  if(!subject.value.trim())subject.value=read('cn-title')||'Cornell study notes';
  text.value=content.map(([title,value])=>'## '+title+'\n'+value).join('\n\n').slice(0,18000);
  state();text.focus();draftStatus.textContent='Cornell notes loaded into this draft. Review before copying or downloading.';
 });
 md.addEventListener('click',()=>{
  const {title,content}=draft();if(!content)return;
  const filename=title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,56)||'aster-study-notes';
  const url=URL.createObjectURL(new Blob(['# '+title+'\n\n'+content+'\n'],{type:'text/markdown;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=filename+'.md';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
  draftStatus.textContent='Markdown download started. In Notion use Settings → Import → Text & Markdown.';
 });
 txt.addEventListener('click',()=>{
  const {title,content}=draft();if(!content)return;
  const url=URL.createObjectURL(new Blob([title+'\n\n'+content+'\n'],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='fieldnote-notebooklm-source.txt';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
  draftStatus.textContent='Text download started. Add the file as a source in your NotebookLM notebook.';
 });
 copy.addEventListener('click',async()=>{
  const {title,content}=draft();if(!content)return;
  try{
   await navigator.clipboard.writeText(title+'\n\n'+content);
   draftStatus.textContent='Copied. Open Canva Docs, start a new Doc, and paste.';
  }catch{
   text.focus();text.select();
   draftStatus.textContent='Clipboard access wasn’t available. The draft body is selected so you can copy it manually.';
  }
 });
 function canvasOrigin(value){
  const raw=value.trim();if(!raw||raw.length>120||/[\\\s%]/.test(raw))return '';
  try{
   const u=new URL(raw.includes('://')?raw:'https://'+raw);
   if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash)return '';
   if(!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+instructure\.com$/i.test(u.hostname))return '';
   if(!['/','/dashboard','/courses','/calendar'].includes(u.pathname.replace(/\/$/,'')||'/'))return '';
   return u.origin+'/';
  }catch{return '';}
 }
 school.addEventListener('input',()=>{
  const url=canvasOrigin(school.value);portal.hidden=!url;
  if(url)portal.href=url;else portal.removeAttribute('href');
  linkStatus.textContent=url?'Opens '+new URL(url).hostname+' in a new tab. This address isn’t saved.':school.value.trim()?'Use only a school instructure.com dashboard address, not a feed, token, or sign-in link.':'Use an instructure.com school address. For a custom school address, open Canvas from your school portal.';
 });
 get('load').addEventListener('click',()=>{
  const coach=byId('coachOpen'), coachPanel=byId('coachPanel'), file=byId('coachFile'), kind=byId('coachKind');
  if(!coach||!coachPanel||!file||!kind){location.assign('study.html#ask-aster');return;}
  if(coachPanel.hidden)coach.click();
  if(coachPanel.hidden){coach.focus();canvasStatus.textContent='Open Ask Fieldnote, select Schedule, and choose the downloaded .ics file.';return;}
  const documents=byId('coachDocuments');if(documents)documents.open=true;
  kind.value='schedule';kind.dispatchEvent(new Event('change'));
  canvasStatus.textContent='Choose the downloaded .ics file. Ask Fieldnote shows what it found and only remembers the schedule if you ask.';
  file.focus();
  file.click();
 });
})();

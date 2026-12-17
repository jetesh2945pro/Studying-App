'use strict';
(() => {
 const groups={
  'Notebook':['aster-note','aster-notebook-vault-v1'],
  'Cornell notes':['aster-cornell-v1'],
  'To-do':['aster-tasks-v1'],
  'Flashcards and reviews':['aster-study-decks-v1','aster-srs-v1','aster-sprint-v1','fieldnote-focus-recall-v1'],
  'Study check-ins':['aster-study-checkin-v1'],
  'Study diary':['fieldnote-diary-v1','fieldnote-diary-done-v1','fieldnote-diary-next-v1','fieldnote-diary-timeline-v1'],
  'Desk and widgets':['fieldnote-desk-v1','fieldnote.diary.widgets.v1']
 };
 const keys=Object.values(groups).flat(), max=1800000;
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const text=(x,n)=>typeof x==='string'&&x.length<=n;
 const date=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x);
 const base64=(x,n)=>text(x,n)&&x.length>0&&x.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(x);
 const id=x=>text(x,130)&&/^[A-Za-z0-9:_-]+$/.test(x)&&!['constructor','prototype','__proto__'].includes(x);
 const array=(x,n,fn)=>Array.isArray(x)&&x.length<=n&&x.every(fn);
 const ownKeys=(x,allowed)=>Object.keys(x).every(k=>allowed.includes(k));
 const records=(x,max,key,value)=>object(x)&&Object.entries(x).length<=max&&Object.entries(x).every(([k,v])=>key(k)&&value(v));
 const widget=x=>object(x)&&ownKeys(x,['pinned','notes','goal','areas','sent'])&&array(x.pinned,6,v=>['focus','review','capture','day','goals','notes'].includes(v))&&array(x.notes,30,v=>object(v)&&ownKeys(v,['id','text'])&&id(v.id)&&text(v.text,2000))&&text(x.goal,160)&&array(x.areas,8,v=>object(v)&&ownKeys(v,['name','actions'])&&text(v.name,90)&&array(v.actions,8,t=>text(t,160)))&&array(x.sent,80,v=>object(v)&&ownKeys(v,['text','day'])&&text(v.text,160)&&text(v.day,32));
 const expected={
  'fieldnote-diary-timeline-v1':x=>records(x,400,date,v=>text(v,1200)),
  'fieldnote-diary-v1':x=>records(x,400,date,v=>object(v)&&ownKeys(v,['note','next'])&&text(v.note,12000)&&text(v.next,280)),
  'fieldnote-diary-done-v1':x=>records(x,400,date,v=>array(v,200,t=>object(t)&&ownKeys(t,['id','title'])&&id(t.id)&&text(t.title,140))),
  'fieldnote-diary-next-v1':x=>object(x)&&ownKeys(x,['override','difficulty'])&&(x.override==null||text(x.override,135))&&(x.difficulty==null||records(x.difficulty,500,id,v=>['normal','easy','hard'].includes(v))),
  'fieldnote-desk-v1':x=>array(x,4,v=>v===null||(Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&n>=0&&n<=100))),
  'fieldnote.diary.widgets.v1':widget,
  'aster-note':x=>object(x)&&ownKeys(x,['title','body'])&&text(x.title,100)&&text(x.body,220000),
  'aster-notebook-vault-v1':x=>object(x)&&ownKeys(x,['salt','iv','cipher'])&&base64(x.salt,40)&&x.salt.length===24&&base64(x.iv,16)&&x.iv.length===16&&base64(x.cipher,1400000),
  'aster-cornell-v1':x=>object(x)&&ownKeys(x,['cn-title','cn-cues','cn-notes','cn-summary'])&&['cn-title','cn-cues','cn-notes','cn-summary'].every(k=>text(x[k],12000)),
  'aster-tasks-v1':x=>array(x,200,t=>object(t)&&ownKeys(t,['id','title','due','done','remindAt','reminderCleared','sourceDay'])&&(t.sourceDay==null||date(t.sourceDay))&&id(t.id)&&text(t.title,140)&&(t.due===''||date(t.due))&&typeof t.done==='boolean'&&(t.remindAt==null||text(t.remindAt,40))&&(t.reminderCleared==null||typeof t.reminderCleared==='boolean')),
  'aster-study-decks-v1':x=>array(x,30,d=>object(d)&&ownKeys(d,['id','name','cards'])&&id(d.id)&&text(d.name,80)&&array(d.cards,100,c=>object(c)&&ownKeys(c,['id','q','a','sourceDay'])&&(c.sourceDay==null||date(c.sourceDay))&&id(c.id)&&text(c.q,600)&&text(c.a,1800))),
  'aster-srs-v1':x=>object(x)&&Object.entries(x).length<=2500&&Object.entries(x).every(([k,v])=>id(k)&&object(v)&&ownKeys(v,['at','days'])&&Number.isFinite(v.at)&&Number.isFinite(v.days)),
  'aster-sprint-v1':x=>object(x)&&Object.entries(x).length<=300&&Object.entries(x).every(([k,v])=>id(k)&&object(v)&&ownKeys(v,['at'])&&Number.isFinite(v.at)),
  'fieldnote-focus-recall-v1':x=>array(x,30,v=>object(v)&&ownKeys(v,['id','q','a','due'])&&id(v.id)&&text(v.q,160)&&text(v.a,600)&&date(v.due)),
  'aster-study-checkin-v1':x=>array(x,120,v=>object(v)&&ownKeys(v,['topic','minutes','date','learned','next','started','focusId','sourceDay'])&&(v.started==null||text(v.started,40)&&Number.isFinite(Date.parse(v.started)))&&(v.focusId==null||id(v.focusId))&&(v.sourceDay==null||date(v.sourceDay))&&text(v.topic,160)&&Number.isFinite(v.minutes)&&v.minutes>=1&&v.minutes<=1440&&date(v.date)&&text(v.learned,600)&&text(v.next,600))
 };
 function checked(input){
  if(typeof input!=='string'||input.length>max)throw Error('Choose a Fieldnote JSON backup smaller than 1.8 MB.');
  let file;try{file=JSON.parse(input)}catch{throw Error('This isn’t valid JSON.')};
  if(!object(file)||file.format!=='fieldnote-study-backup'||file.version!==1||!object(file.data))throw Error('This isn’t a Fieldnote study backup.');
  const names=Object.keys(file.data);
  if(!names.length||!names.every(key=>keys.includes(key)&&expected[key](file.data[key])))throw Error('The backup contains unsupported or invalid study data.');
  if(names.includes('aster-notebook-vault-v1')&&names.includes('aster-note'))throw Error('The backup contains two notebook versions.');
  return file.data;
 }
 function plan(data,storage){
  return Object.entries(groups).map(([label,ks])=>{
   const provided=ks.filter(k=>Object.hasOwn(data,k));
   if(!provided.length)return null;
   const exists=ks.some(k=>storage.getItem(k)!==null);
   return {label,provided,exists};
  }).filter(Boolean);
 }
 function restore(data,storage){
  const list=plan(data,storage), inserted=[];
  try{
   for(const row of list)if(!row.exists)for(const key of row.provided){
    if(storage.getItem(key)!==null)throw Error('A category changed during restore. Preview again.');
    storage.setItem(key,JSON.stringify(data[key]));inserted.push(key);
   }
  }catch(e){for(const key of inserted)try{storage.removeItem(key)}catch{}throw e}
  return inserted.length;
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={checked,plan,restore};return}
 const $=id=>document.getElementById('backup-'+id);
 if(!$('tools'))return;
 let staged=null, sequence=0;
 const msg=t=>$('status').textContent=t;
 function preview(raw){
  staged=null;$('summary').replaceChildren();$('restore').hidden=true;
  try{
   const backup=checked(raw), changes=plan(backup,localStorage);
   staged=backup;for(const change of changes){const li=document.createElement('li');li.textContent=change.label+(change.exists?' · already here, will skip':' · ready to restore');$('summary').append(li)}
   $('restore').hidden=!changes.some(x=>!x.exists);msg($('restore').hidden?'Nothing will be replaced.':'Review what will be restored.');
  }catch(e){msg(e.message);}
 }
 $('download').onclick=()=>{
  try{
   const data={};
   for(const key of keys){const raw=localStorage.getItem(key);if(raw!==null){
    const value=JSON.parse(raw);if(expected[key](value))data[key]=value;
   }}
   if(data['aster-notebook-vault-v1'])delete data['aster-note'];
   if(!Object.keys(data).length){msg('No supported study data is saved in this browser yet.');return}
   const serialized=JSON.stringify({format:'fieldnote-study-backup',version:1,data});checked(serialized);
   const url=URL.createObjectURL(new Blob([serialized],{type:'application/json'})), a=document.createElement('a');
   a.href=url;a.download='Fieldnote-study-backup.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2500);msg('Backup downloaded. Keep the file private.');
  }catch(e){msg('Could not download this backup: '+e.message)}
 };
 $('file').onchange=async()=>{
  const ticket=++sequence, f=$('file').files?.[0];staged=null;$('restore').hidden=true;$('summary').replaceChildren();
  if(!f)return;if(f.size>max){msg('Choose a Fieldnote JSON backup smaller than 1.8 MB.');return}
  try{const raw=await f.text();if(ticket===sequence)preview(raw)}catch{if(ticket===sequence)msg('Could not read the selected file.')}
 };
 $('preview').onclick=()=>{sequence++;preview($('paste').value)};
 $('restore').onclick=()=>{
  if(!staged)return;
  try{
   if(!restore(staged,localStorage)){preview(JSON.stringify({format:'fieldnote-study-backup',version:1,data:staged}));return}
   staged=null;$('restore').hidden=true;$('summary').replaceChildren();
   msg('Study data restored. Refreshing Fieldnote…');location.reload();
  }catch{msg('Could not restore the backup. Existing study data was left alone.')}
 };
})();

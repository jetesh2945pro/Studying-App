'use strict';
(() => {
 const groups={
  'Ask · explicitly remembered schedule only':['aster-coach-schedule-v1'],
  'Grade Lab':['aster-grade-lab-v1'],'Saved research and plans':['prism-shelf','prism-plan'],
  'Mistakes and progress':['fn-progress-v3'],'Pinned tools':['fn-pins-v3'],'Recovery copies':['fn-copies-v3'],
  'Notebook':['aster-note','aster-notebook-vault-v1'],
  'Cornell notes':['aster-cornell-v1'],
  'To-do':['aster-tasks-v1'],
  'Flashcards and reviews':['aster-study-decks-v1','aster-srs-v1','aster-sprint-v1','fieldnote-focus-recall-v1'],
  'Study check-ins':['aster-study-checkin-v1'],
  'Study diary':['fieldnote-diary-v1','fieldnote-diary-done-v1','fieldnote-diary-next-v1','fieldnote-diary-timeline-v1'],
  'Desk and widgets':['fieldnote-desk-v1','fieldnote.diary.widgets.v1','fieldnote-mat-v1','fieldnote-desk-scale-v1','fieldnote-desk-object-sizes-v1','fieldnote-desk-rotation-v1','fieldnote-mat-size-v1'],
  'Syllabus':['fieldnote-syllabus-v1'],
  'Focus timer and receipts':['aster-timer','fieldnote-focus-receipts-v1'],
  'Whiteboards and pins':['fieldnote.whiteboard.v1'],
  'Globe':['fieldnote-globe-pins-v1','fieldnote-globe-points-v1'],
  'Upcoming sessions':['fieldnote-plan-v2','fn-session-v1'],
  'Practice progress':['fieldnote-practice-v2'],
  'Preferences':['fieldnote-preferences-v2','fieldnote-return-v2','fieldnote-study-skills-v1','study-app-appearance-v1','study-app-dock-v1']
 };
 const keys=Object.values(groups).flat(), max=6500000;
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const text=(x,n)=>typeof x==='string'&&x.length<=n;
 const date=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
 const base64=(x,n)=>text(x,n)&&x.length>0&&x.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(x);
 const id=x=>text(x,130)&&/^[A-Za-z0-9:_-]+$/.test(x)&&!['constructor','prototype','__proto__'].includes(x);
 const array=(x,n,fn)=>Array.isArray(x)&&x.length<=n&&x.every(fn);
 const ownKeys=(x,allowed)=>Object.keys(x).every(k=>allowed.includes(k));
 const records=(x,max,key,value)=>object(x)&&Object.entries(x).length<=max&&Object.entries(x).every(([k,v])=>key(k)&&value(v));
 const widget=x=>object(x)&&ownKeys(x,['pinned','notes','goal','areas','sent'])&&array(x.pinned,6,v=>['focus','review','capture','day','goals','notes'].includes(v))&&array(x.notes,30,v=>object(v)&&ownKeys(v,['id','text','color','height'])&&optional(v.height,h=>Number.isInteger(h)&&h>=144&&h<=480)&&(!v.color||['yellow','blue','pink','green'].includes(v.color))&&id(v.id)&&text(v.text,2000))&&text(x.goal,160)&&array(x.areas,8,v=>object(v)&&ownKeys(v,['name','actions'])&&text(v.name,90)&&array(v.actions,8,t=>text(t,160)))&&array(x.sent,80,v=>object(v)&&ownKeys(v,['text','day'])&&text(v.text,160)&&text(v.day,32));
 const unique=list=>new Set(list.map(x=>x.id)).size===list.length;
 const optional=(v,fn)=>v===undefined||fn(v);
 const steps=x=>array(x.steps,100,s=>text(s,4000))&&array(x.done,100,d=>typeof d==='boolean')&&x.steps.length===x.done.length&&text(x.scope,100);
 const expected={
  'study-app-appearance-v1':x=>object(x)&&ownKeys(x,['theme','logo','motion'])&&['graphite','ember','aurora','glacier','ultraviolet','solar','midnight','starlight','ocean','rose'].includes(x.theme)&&['coral','silver','mint','blue','violet','gold','pink'].includes(x.logo)&&typeof x.motion==='boolean',
  'aster-coach-schedule-v1':v=>docCoachCore.validSchedule(v),
  'prism-shelf':v=>array(v,30,x=>object(x)&&['plan','brief','source'].includes(x.kind)&&text(x.title,5000)&&(id(x.id)||Number.isSafeInteger(x.id)||text(x.id,500))&&(x.kind!=='plan'||steps(x))&&(!x.url||/^https?:[/][/]/i.test(x.url))),
  'prism-plan':x=>object(x)&&text(x.goal,4000)&&steps(x),
  'aster-grade-lab-v1':x=>object(x)&&array(x.rows,300,object)&&array(x.categories,12,object)&&x.categories.length>0,
  'fn-progress-v3':x=>array(x,500,r=>object(r)&&id(r.id)&&text(r.term,600)&&text(r.q,1000)&&text(r.answer,2000)&&date(r.due)&&Number.isInteger(r.misses)&&Number.isInteger(r.streak)&&Number.isInteger(r.attempts)),
  'fn-session-v1':x=>object(x)&&id(x.course)&&id(x.id)&&text(x.target,160)&&Number.isInteger(x.at)&&x.at>=0&&array(x.steps,5,s=>object(s)&&text(s.t,60)&&text(s.tip,480)&&['notebook','study-sprint','focus','reviews','planning'].includes(s.k)&&Number.isInteger(s.m)&&s.m>=1&&s.m<=90)&&x.at<=x.steps.length,
  'fn-pins-v3':x=>array(x,4,id),
  'fn-copies-v3':x=>array(x,150,r=>object(r)&&keys.includes(r.key)&&r.key!=='fn-copies-v3'&&Object.hasOwn(r,'value')&&(r.key!=='aster-coach-schedule-v1'||docCoachCore.validSchedule(r.value))),
  'fieldnote-syllabus-v1':x=>object(x)&&text(x.name,180)&&text(x.text,160000)&&x.text.length>=12&&Number.isFinite(x.addedAt),
  'aster-timer':x=>object(x)&&Number.isInteger(x.min)&&x.min>=1&&x.min<=360&&Number.isFinite(x.end)&&Number.isFinite(x.remaining)&&x.remaining>=0&&x.remaining<=x.min*60&&optional(x.goal,g=>text(g,120))&&optional(x.sessionId,id),
  'fieldnote-focus-receipts-v1':x=>array(x,240,id),
  'fieldnote-mat-v1':x=>array(x,2,Number.isFinite)&&x.length===2,
  'fieldnote-desk-object-sizes-v1':x=>array(x,4,v=>v===null||Number.isFinite(v)&&v>=75&&v<=130),
  'fieldnote-desk-rotation-v1':x=>array(x,4,v=>v===null||Number.isFinite(v)&&v>=-180&&v<=180),
  'fieldnote-mat-size-v1':x=>array(x,2,Number.isFinite)&&x.length===2&&x[0]>=76&&x[0]<=90&&x[1]>=68&&x[1]<=86,
  'study-app-dock-v1':x=>object(x)&&ownKeys(x,['width','x'])&&Number.isFinite(x.width)&&x.width>=76&&x.width<=100&&Number.isFinite(x.x)&&Math.abs(x.x)<=1000,

  'fieldnote-desk-scale-v1':x=>Number.isFinite(x)&&x>=85&&x<=120,
  'fieldnote-globe-pins-v1':x=>array(x,150,name=>text(name,120)),
  'fieldnote-globe-points-v1':x=>array(x,120,p=>array(p,2,Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90),
  'fieldnote.whiteboard.v1':x=>object(x)&&id(x.id)&&array(x.boards,8,b=>object(b)&&id(b.id)&&text(b.title,100)&&array(b.objects,500,o=>object(o)&&id(o.id)&&['text','line','rect','ellipse','sticky','index','flash','stroke'].includes(o.type)&&optional(o.points,ps=>array(ps,1200,p=>object(p)&&Number.isFinite(p.x)&&Number.isFinite(p.y))))&&unique(b.objects))&&unique(x.boards)&&x.boards.some(b=>b.id===x.id)&&optional(x.meta,m=>records(m,20,id,object)),
  'fieldnote-plan-v2':x=>array(x,240,s=>object(s)&&id(s.id)&&text(s.title,160)&&date(s.date)&&Number.isInteger(s.minutes)&&s.minutes>0&&s.minutes<=240&&typeof s.locked==='boolean'&&typeof s.done==='boolean')&&unique(x),
  'fieldnote-practice-v2':x=>object(x)&&id(x.source)&&['adaptive','recall','exam','tutor','written'].includes(x.mode)&&array(x.order,60,id)&&x.order.length>0&&array(x.answers,60,a=>object(a)&&id(a.id)&&typeof a.right==='boolean'&&text(a.text,1200))&&x.answers.every((a,i)=>a.id===x.order[i])&&array(x.misses,60,i=>x.order.includes(i))&&Number.isInteger(x.at)&&x.at>=0&&x.at<=x.order.length&&Number.isFinite(x.deadline)&&optional(x.draft,d=>text(d,1200))&&optional(x.reverse,items=>array(items,500,id)),
  'fieldnote-preferences-v2':x=>object(x)&&ownKeys(x,['mode','home','minutes','days','quiet','breakMinutes'])&&optional(x.breakMinutes,n=>[3,5,10,15].includes(n))&&optional(x.days,d=>array(d,7,n=>Number.isInteger(n)&&n>=0&&n<=6))&&optional(x.minutes,n=>Number.isInteger(n)&&n>=5&&n<=240)&&optional(x.quiet,q=>typeof q==='boolean')&&optional(x.home,v=>['resume','today','desk','adaptive'].includes(v))&&optional(x.mode,v=>['assisted','adaptive','manual'].includes(v)),
  'fieldnote-return-v2':id,
  'fieldnote-study-skills-v1':x=>object(x)&&ownKeys(x,['calibration','contrast']),

  'fieldnote-diary-timeline-v1':x=>records(x,400,date,v=>text(v,1200)),
  'fieldnote-diary-v1':x=>records(x,400,date,v=>object(v)&&ownKeys(v,['note','next'])&&text(v.note,12000)&&text(v.next,280)),
  'fieldnote-diary-done-v1':x=>records(x,400,date,v=>array(v,200,t=>object(t)&&ownKeys(t,['id','title'])&&id(t.id)&&text(t.title,140))),
  'fieldnote-diary-next-v1':x=>object(x)&&ownKeys(x,['override','difficulty'])&&(x.override==null||text(x.override,135))&&(x.difficulty==null||records(x.difficulty,500,id,v=>['normal','easy','hard'].includes(v))),
  'fieldnote-desk-v1':x=>array(x,4,v=>v===null||(Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&n>=0&&n<=100))),
  'fieldnote.diary.widgets.v1':widget,
  'aster-note':x=>object(x)&&ownKeys(x,['title','body'])&&text(x.title,100)&&text(x.body,220000),
  'aster-notebook-vault-v1':x=>object(x)&&ownKeys(x,['salt','iv','cipher'])&&base64(x.salt,40)&&x.salt.length===24&&base64(x.iv,16)&&x.iv.length===16&&base64(x.cipher,1400000),
  'aster-cornell-v1':x=>object(x)&&ownKeys(x,['cn-title','cn-cues','cn-notes','cn-summary'])&&['cn-title','cn-cues','cn-notes','cn-summary'].every(k=>text(x[k],12000)),
  'aster-tasks-v1':x=>array(x,200,t=>object(t)&&ownKeys(t,['id','title','due','done','remindAt','reminderCleared','sourceDay','noteSource'])&&optional(t.noteSource,v=>v===true)&&(t.sourceDay==null||date(t.sourceDay))&&id(t.id)&&text(t.title,140)&&(t.due===''||date(t.due))&&typeof t.done==='boolean'&&(t.remindAt==null||text(t.remindAt,40))&&(t.reminderCleared==null||typeof t.reminderCleared==='boolean')),
  'aster-study-decks-v1':x=>array(x,30,d=>object(d)&&ownKeys(d,['id','name','cards'])&&id(d.id)&&text(d.name,80)&&array(d.cards,100,c=>object(c)&&ownKeys(c,['id','q','a','sourceDay','origin'])&&optional(c.origin,v=>object(v)&&text(v.label,180)&&text(v.excerpt,800))&&(c.sourceDay==null||date(c.sourceDay))&&id(c.id)&&text(c.q,600)&&text(c.a,1800))),
  'aster-srs-v1':x=>object(x)&&Object.entries(x).length<=2500&&Object.entries(x).every(([k,v])=>id(k)&&object(v)&&ownKeys(v,['at','days'])&&Number.isFinite(v.at)&&Number.isFinite(v.days)),
  'aster-sprint-v1':x=>object(x)&&Object.entries(x).length<=300&&Object.entries(x).every(([k,v])=>id(k)&&object(v)&&ownKeys(v,['at'])&&Number.isFinite(v.at)),
  'fieldnote-focus-recall-v1':x=>array(x,30,v=>object(v)&&ownKeys(v,['id','q','a','due'])&&id(v.id)&&text(v.q,160)&&text(v.a,600)&&date(v.due)),
  'aster-study-checkin-v1':x=>array(x,120,v=>object(v)&&ownKeys(v,['topic','minutes','date','learned','next','started','focusId','sourceDay'])&&(v.started==null||text(v.started,40)&&Number.isFinite(Date.parse(v.started)))&&(v.focusId==null||id(v.focusId))&&(v.sourceDay==null||date(v.sourceDay))&&text(v.topic,160)&&Number.isFinite(v.minutes)&&v.minutes>=1&&v.minutes<=1440&&date(v.date)&&text(v.learned,600)&&text(v.next,600))
 };
 function checked(input){
  if(typeof input!=='string'||input.length>max)throw Error('Choose a Study App JSON backup smaller than 6.5 MB.');
  let file;try{file=JSON.parse(input)}catch{throw Error('This isn’t valid JSON.')};
  if(!object(file)||file.format!=='fieldnote-study-backup'||![1,2].includes(file.version)||!object(file.data))throw Error('This isn’t a Study App study backup.');
  const names=Object.keys(file.data);
  if(/"(?:__proto__|constructor|prototype)"\s*:/.test(JSON.stringify(file.data)))throw Error('Unsupported record name.');
  if(!names.length||!names.every(key=>keys.includes(key)&&expected[key](file.data[key])))throw Error('The backup contains unsupported or invalid study data.');
  if(names.includes('aster-notebook-vault-v1')&&names.includes('aster-note'))throw Error('The backup contains two notebook versions.');
  for(const key of ['aster-tasks-v1','aster-study-decks-v1','fieldnote-focus-recall-v1']){
   if(file.data[key]&&!unique(file.data[key]))throw Error('Duplicate record IDs. Check the backup.');
  }
  for(const d of file.data['aster-study-decks-v1']||[])if(!unique(d.cards))throw Error('Duplicate card IDs.');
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
    let item=data[key];
    if(key==='aster-timer'&&item.end>0){
     const remaining=Math.max(0,Math.min(item.min*60,Math.ceil((item.end-Date.now())/1000)));
     item={...item,end:0,remaining,paused:remaining>0};
    }
    storage.setItem(key,JSON.stringify(item));inserted.push(key);
   }
  }catch(e){for(const key of inserted)try{storage.removeItem(key)}catch{}throw e}
  return inserted.length;
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={checked,plan,restore};return}
 const $=id=>document.getElementById('backup-'+id);
 if(!$('tools'))return;
 let staged=null, sequence=0;
 const msg=t=>$('status').textContent=t;
 const copies='fn-copies-v3',json=JSON.stringify,make=(tag,s)=>{const n=document.createElement(tag);n.textContent=s;return n};
 const review=make('button','Open recovery workspace');review.type='button';$('download').after(review);
 function inspect(data){
  const d=make('dialog','');d.className='fn-recovery';const close=make('button','Close');close.onclick=()=>d.close();d.append(close,make('h2','Recovery workspace'),make('p','Read-only copies. Nothing here changes your current study data.'));
  for(const [k,v] of Object.entries(data)){
   const label=Object.keys(groups).find(g=>groups[g].includes(k))||k;
   const block=make('pre',JSON.stringify(v,null,2));
   if(k!==copies&&localStorage.getItem(k)!==null){
    const local=make('pre',JSON.stringify(JSON.parse(localStorage.getItem(k)),null,2));local.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';
    d.append(make('h3',label+' · On this device'),local)
   }block.style.whiteSpace='pre-wrap';block.style.overflowWrap='anywhere';
   d.append(make('h3',label+' · '+(k===copies?'Preserved versions':'Incoming')+' · '+k),block);
  }
  d.onclose=()=>d.remove();($('tools').closest('dialog')||document.body).append(d);d.showModal()
 }
 review.onclick=()=>inspect(staged?.data||{[copies]:JSON.parse(localStorage.getItem(copies)||'[]')});
 const identity=v=>object(v)?v.id!=null?[v.kind,v.id]:v.focusId||json(v):json(v);
 function combine(k,a,b,conflict){
  if(json(a)===json(b))return a;
  if(k==='aster-coach-schedule-v1'){conflict();return a}
  if(Array.isArray(a)&&Array.isArray(b)&&!['fieldnote-desk-v1','fieldnote-mat-v1','fieldnote-mat-size-v1','fieldnote-desk-object-sizes-v1','fieldnote-desk-rotation-v1','fn-pins-v3'].includes(k)){
   const list=a.slice();
   for(const item of b){
    const index=list.findIndex(x=>json(identity(x))===json(identity(item))||k==='aster-tasks-v1'&&x.title===item.title&&x.due===item.due&&x.done===item.done);
    if(index<0)list.push(item);
    else if(json(list[index])!==json(item)){
     if(k==='aster-study-decks-v1'&&list[index].name===item.name)list[index]={...list[index],cards:combine('cards',list[index].cards,item.cards,conflict)};
     else conflict();
    }
   }return list;
  }
  if(k==='fieldnote.diary.widgets.v1'||k==='fieldnote.whiteboard.v1'||['aster-srs-v1','aster-sprint-v1','fieldnote-diary-v1','fieldnote-diary-timeline-v1','fieldnote-diary-done-v1'].includes(k)){
   const next={...a};
   for(const [field,v] of Object.entries(b)){
    if(!Object.hasOwn(a,field))next[field]=v;
    else if(json(a[field])!==json(v)){
     if(['notes','boards','sent','pinned'].includes(field))next[field]=combine(field,a[field],v,conflict);
     else conflict();
    }
   }return next;
  }
  conflict();return a
 }
 function preview(raw){
  staged=null;$('summary').replaceChildren();$('restore').hidden=true;
  try{
   const data=checked(raw), changes=[], snapshot=Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]));
   for(const [label,ks] of Object.entries(groups))for(const k of ks){
    if(!Object.hasOwn(data,k))continue;
    const incoming=data[k],old=snapshot[k];let conflict=false;
    let next=old===null?incoming:combine(k,JSON.parse(old),incoming,()=>conflict=true);
    if(label==='Notebook'&&ks.some(o=>o!==k&&snapshot[o]!==null)||!expected[k](next)){conflict=true;next=JSON.parse(old)}
    if(k==='aster-timer'&&next?.end>0&&old===null){let remaining=Math.max(0,Math.min(next.min*60,Math.ceil((next.end-Date.now())/1000)));next={...next,remaining,end:0,paused:remaining>0}}
    const changed=next!==null&&json(next)!==old;
    const li=make('li',''),l=make('label',label+' · '+k+' · '+(changed?'Add missing work':'Already here')+(conflict?' · keep separate copy':''));
    const box=make('input','');box.type='checkbox';box.checked=changed||conflict;box.disabled=!box.checked;l.prepend(box);li.append(l);$('summary').append(li);
    changes.push({box,k,changed,conflict,next});
   }
   staged={data,changes,snapshot};$('restore').hidden=!changes.some(x=>x.box.checked);
   $('restore').textContent='Merge selected';msg($('restore').hidden?'Already restored.':'Smart merge keeps local edits. Uncheck any record group to skip it or inspect recovery copies first.');
  }catch(e){msg(e.message);}
 }
 $('download').onclick=()=>{
  try{
   const data={},skipped=[];
   for(const key of keys){const raw=localStorage.getItem(key);if(raw!==null){
    const value=JSON.parse(raw);
    if(expected[key](value)){
     if(key==='aster-timer'&&value.end>0){
      value.remaining=Math.max(0,Math.min(value.min*60,Math.ceil((value.end-Date.now())/1000)));
      value.paused=value.remaining>0;value.end=0;
     }
     data[key]=value;
    }else skipped.push(key);
   }}
   if(data['aster-notebook-vault-v1'])delete data['aster-note'];
   if(!Object.keys(data).length){msg('No supported study data is saved in this browser yet.');return}
   const serialized=JSON.stringify({format:'fieldnote-study-backup',version:2,data});checked(serialized);
   const url=URL.createObjectURL(new Blob([serialized],{type:'application/json'})), a=document.createElement('a');
   a.href=url;a.download='Study App-study-backup.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2500);msg('Backup downloaded. Keep it private. '+(skipped.length?'Skipped invalid data: '+skipped.join(', '):'Only the listed categories move.'));
  }catch(e){msg('Could not download this backup: '+e.message)}
 };
 $('file').onchange=async()=>{
  const ticket=++sequence, f=$('file').files?.[0];staged=null;$('restore').hidden=true;$('summary').replaceChildren();
  if(!f)return;if(f.size>max){msg('Choose a Study App JSON backup smaller than 6.5 MB.');return}
  try{const raw=await f.text();if(ticket===sequence)preview(raw)}catch{if(ticket===sequence)msg('Could not read the selected file.')}
 };
 $('preview').onclick=()=>{sequence++;preview($('paste').value)};
 $('restore').onclick=()=>{
  if(!staged)return;
  try{
   const {snapshot,changes,data}=staged,pending=new Map(),archive=JSON.parse(snapshot[copies]||'[]');
   for(const {box,k,changed,conflict,next} of changes)if(box.checked){
    if(changed)pending.set(k,next);
    if(conflict&&k!==copies)archive.push({key:k,value:data[k]});
   }
   if(!pending.size&&!changes.some(x=>x.box.checked))return msg('Select what to merge.');
   if(archive.length){const all=combine(copies,pending.get(copies)||[],archive,()=>{});if(!expected[copies](all))return msg('Recovery limit reached. Export your copies first.');pending.set(copies,all)}
   const touched=[];
   try{
    for(const k of keys)if((pending.has(k)||changes.some(c=>c.k===k&&c.box.checked)||['aster-note','aster-notebook-vault-v1'].includes(k))&&localStorage.getItem(k)!==snapshot[k])throw Error();
    for(const [k,value] of pending){localStorage.setItem(k,json(value));touched.push(k)}
   }catch(e){for(const k of touched.reverse())if(snapshot[k]===null)localStorage.removeItem(k);else localStorage.setItem(k,snapshot[k]);throw e}
   staged=null;$('restore').hidden=true;$('summary').replaceChildren();
   msg('Study data restored. Refreshing Study App…');location.reload();
  }catch{msg('Could not restore the backup. Existing study data was left alone.')}
 };
})();

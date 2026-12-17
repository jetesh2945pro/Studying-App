/* Browser-independent course rules. No network and no inferred dates. */
((root,make)=>{
 const api=make();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.FieldnoteCourse=api;
})(globalThis,()=>{
'use strict';
const pad=n=>String(n).padStart(2,'0');
const day=(d=new Date())=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
const add=(key,n)=>{const d=new Date(key+'T12:00:00');d.setDate(d.getDate()+n);return day(d)};
const valid=s=>/^[12]\d{3}-\d\d-\d\d$/.test(s)&&day(new Date(s+'T12:00:00'))===s;
function hash(s){
 let a=2166136261,b=5381;
 for(const ch of s){a=Math.imul(a^ch.codePointAt(0),16777619);b=Math.imul(b,33)^ch.codePointAt(0)}
 return (a>>>0).toString(36)+'-'+(b>>>0).toString(36);
}
const clean=s=>s.toLowerCase().replace(/\s+/g,' ').trim();
const months='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const month='(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
const named=new RegExp('\\b(?:('+month+')\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?|(\\d{1,2})(?:st|nd|rd|th)?\\s+('+month+'))(?:,?\\s+(\\d{4}))?\\b','ig');
const iso=/\b\d{4}-\d{2}-\d{2}\b/g;
const uncertain=/\b(?:\d{1,2}[./-]\d{1,2}(?:[./-]\d{2,4})?|TBD|TBA|to be announced|to be determined|next (?:week|month|\w+day)|today|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day|week \d+)\b/i;
const assessment=/\b(?:due|submit|submission|deadline|quiz(?:zes)?|exam(?:ination)?|test|final|reflection|midterm|assignment|paper|report|essay|homework|project|presentation|worksheet|lab|problem set|portfolio|deliverable|reading|discussion|proposal)\b/i;
function sentences(text){
 return text.slice(0,160000).split(/\r?\n|;\s*|(?<=[.!?])\s+(?!\d)/).map(s=>s.trim()).filter(Boolean);
}
function deadlines(text){
 const list=new Map(), sourceId=hash(clean(text));
 for(const raw of sentences(text)){
  if(!assessment.test(raw)||raw.length>800)continue;
  const hits=[...raw.matchAll(iso),...raw.matchAll(named)],hint=raw.match(uncertain);
  if(!hits.length&&!hint&&!/\b(?:due|deadline|submit|midterm|final exam)\b/i.test(raw))continue;
  let due='',match=hits[0]||hint;
  if(hits.length===1){
   const m=hits[0];
   if(m.length===1)due=m[0];
   else if(m[5])due=[m[5],pad(months.indexOf((m[1]||m[4]).slice(0,3).toLowerCase())+1),pad(Number(m[2]||m[3]))].join('-');
   if(!valid(due)||/\b(?:except|cancelled|canceled|instead|postponed|tentative|optional|TBD|TBA|or|until further notice)\b/i.test(raw)||/\d\s*[-–]\s*\d{1,2}\b/.test(raw.replace(m[0],'')))due='';
  }
  const title=(match?raw.replace(match[0],' '):raw).replace(/^[\s#•,*:–-]+|[\s,.:\-–]+$/g,'').replace(/\b(?:due|date|on|by)\s*$/i,'').replace(/[\s,.:\-–]+$/g,'').trim().slice(0,140);
  const id='deadline-'+hash(clean(raw).replace(/\.$/,''));
  list.set(id,{id,sourceId,title:title||'Review deadline',due,raw,reason:due?'Date found':!match||/TBD|TBA|determined|announced/i.test(raw)?'Undated':'Confirm date'});
  if(list.size===200)break;
 }
 return [...list.values()];
}
function extract(text,label='Syllabus'){
 const cards=[],examples=[],objectives=[],seen=new Set();
 for(const excerpt of sentences(text)){
  const line=excerpt.replace(/^(?:[-*#•\s]+|\d+[.)]\s*)/,'').replace(/[.!]$/,'').trim();
  if(!line||line.length>650)continue;
  if(/^(?:objective|learn(?:ing objective)?|explain|describe|identify|compare|understand|distinguish|students will)\b/i.test(line)){objectives.push(excerpt);continue}
  if(/^(?:example|for example|e\.g\.)/i.test(line)){examples.push(excerpt);continue}
  if(assessment.test(line)&&(/\d|due|TBD|TBA|next |submit|deadline/i.test(line)))continue;
  if(/\b(?:schedule|syllabus|readings?|week|polic(?:y|ies)|credits|office hours|grading|attendance|https?|prerequisites?)\b/i.test(line)||uncertain.test(line)||line.match(named)||line.match(iso))continue;
  const m=/^([^:;!?=]{2,80}?)\s*(?:\s+(means|refers to|is defined as|is|are|describes|associates|concerns|involves|occurs when|requires|helps|stores|explains|measures)\s+|\s*[:=–—]\s*|\s+-\s+)(.{5,500})$/i.exec(line);
  if(!m)continue;
  const term=m[1].trim(),verb=m[2]||'',answer=(/^(?:associates|concerns|involves|occurs when|requires|helps|stores|explains|measures)$/i.test(verb)?verb+' ':'')+m[3].trim();
  if(!/\p{L}/u.test(term)||!/\p{L}{3}/u.test(answer)||seen.has(clean(term))||/^(?:the course|this course|topic|module|unit|chapter|email|instructor|contact|class|teacher|lesson|course|student|name|address)\b/i.test(term))continue;
  seen.add(clean(term));
  cards.push({id:hash(clean(line)),term,answer,q:'How would you explain “'+term+'”?',source:excerpt,label});
  if(cards.length>=60)break;
 }
 return {cards,examples:examples.slice(0,8),objectives:objectives.slice(0,12)};
}
function recommend(tasks,pref={},now=day(),hasReview=false){
 const weight={hard:0,normal:1,easy:2},rank=t=>weight[pref.difficulty?.[t.id]]??1;
 const sorted=tasks.filter(t=>t&&!t.done).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')||rank(a)-rank(b));
 const pinned=sorted.find(t=>pref.override==='t:'+t.id);
 if(pinned)return {task:pinned,why:'You pinned this'};
 const t=sorted[0];
 if(t?.due&&t.due<=add(now,2))return {task:t,why:t.due<now?'Overdue':t.due===now?'Due today':t.due===add(now,1)?'Due tomorrow':'Due in two days'};
 if(hasReview)return {review:true,why:'Ready for review'};
 return t?{task:t,why:t.due?'Next deadline':'No due date'}:{};
}
function accept(existing,selected){
 const items=existing.slice();
 for(const t of selected){
  if(!t.title.trim()||t.due&&!valid(t.due))throw Error('Check the selected titles and dates.');
  if(items.some(x=>x.id===t.id||clean(x.title)===clean(t.title)&&x.due===t.due))continue;
  items.push({id:t.id,title:t.title.trim().slice(0,140),due:t.due,done:false});
 }
 if(items.length>200)throw Error('Your task list is full. Select fewer deadlines.');
 return items;
}
// Suggestions only. Dates on student work are never changed here.
function propose(task,options,booked=[],now=day(),weak=''){
 const days=options.days||[0,1,2,3,4,5,6], budget=Math.max(5,Math.min(240,Number(options.minutes)||25));
 const steps=/quiz|test|exam|midterm|final/i.test(task.title)?
 ['List topics',weak?'Recall '+weak:'Recall key ideas','Practice under time','Review errors and leave a buffer']:
 ['Read the requirements','Outline a response','Make a first draft','Check and leave a buffer'];
 let slots=[];
 for(let i=0;i<120;i++){
  const date=add(now,i);
  if(task.due&&date>task.due)break;
  if(!days.includes(new Date(date+'T12:00').getDay()))continue;
  const available=budget-booked.filter(s=>s.date===date&&!s.done).reduce((n,s)=>n+s.minutes,0);
  if(available>=5)slots.push({date,minutes:Math.min(available,25)});
  if(slots.length>=5)break;
 }
 return steps.slice(0,slots.length).map((step,i)=>({...slots[i],title:(step+' · '+task.title).slice(0,160),task:task.id}));
}
return {clean,hash,day,add,valid,deadlines,extract,recommend,accept,propose};
});

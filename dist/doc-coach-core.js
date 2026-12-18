'use strict';
const docCoachCore=(()=>{
 const PATHS={
  grade:['Grade Lab','study.html#grade-lab','Enter completed work and points for missing or upcoming work. Set a target and match your teacher’s grading method.'],
  sprint:['Study Sprint','study.html#study-sprint','Try a short round. Recall before revealing choices, then explain what clue pointed to the answer.'],
  drills:['Practice Lab','study.html#study-drills','Create a deck using Question | Answer, then practice with Flashcards, Practice test, or Spaced review.'],
  cornell:['Cornell notes','study.html#cornell','Put questions in the cue column, then hide your notes and use Recall Coach.'],
  audio:['Study Studio','study.html#listen-lab','Download your notes and upload them to NotebookLM yourself for an Audio Overview. Local read-aloud uses your device voice, if available.'],
  research:['Fieldnote Search','./#lab','Search Wikipedia, Crossref, and Open Library. Use the source filters and open originals before citing them.'],
  citation:['Citation builder','study.html#citations','Use Cite this on a search result to fill in a draft, then check the author and formatting.'],
  math:['Math tools','study.html#study-math','Open the grapher, scientific calculator, unit converter, or GPA tool.'],
  connect:['Connected tools','study.html#integrations','Move a draft into Notion or Canva, or import a Canvas calendar file. These are manual handoffs, not live accounts.'],
  today:['Today dashboard','study.html#study-today','Check due reviews, exam sessions, and saved calendar items in one place. Use Study check-in to record where to pick up next time.'],
  exam:['Exam Prep','study.html#exam-prep','Set your test date, list topics, and build a countdown plan. Use the timed room with your own practice test.'],
  plan:['Reading planner','study.html#reading','Split your reading up over several days, then keep a day to review without notes.']
 };
 const words=s=>new Set((String(s).toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).filter(w=>w.length>2&&!/^(the|how|what|for|does|this|that|can|with|from|about|are|you|my|should|need|was|were|have|file|document|show|please)$/.test(w)));
 function passages(text,query){
  const kw=words(query), parts=String(text).split(/\n+/).map((line,i)=>({line:i+1,text:line.trim().slice(0,900)})).filter(x=>x.text);
  if(!kw.size)return [];
  return parts.map(x=>{const set=words(x.text);return {...x,hit:[...kw].filter(w=>set.has(w)).length}}).filter(x=>x.hit).sort((a,b)=>b.hit-a.hit||a.line-b.line).slice(0,4);
 }
 function parseGrades(text){
  const raw=String(text).slice(0,100000);
  try{
   if(/^[^\r\n]*(?:assignment|title|name)[^\r\n]*(?:possible|totalpoints)/i.test(raw)&&typeof gradeEngine!=='undefined'){
    return gradeEngine.parsedCSV(raw);
   }
  }catch{}
  const rows=[];
  for(const [i,line0] of raw.split(/\r?\n/).entries()){
   const line=line0.trim().slice(0,400);
   const m=line.match(/^(.*?)\s+(?:(\d+(?:\.\d+)?)|(missing zero|missing|upcoming|submitted))\s*\/\s*(\d+(?:\.\d+)?)(?:\s*(?:pts?|points))?$/i);
   if(!m||!m[1].trim())continue;
   const possible=+m[4],earned=m[2]==null?null:+m[2];
   if(!possible||possible>100000||earned!==null&&earned>2*possible)continue;
   const statuses={'missing zero':'zero',missing:'missing',upcoming:'upcoming',submitted:'unposted'};
   rows.push({name:m[1].trim(),earned,points:possible,status:earned===null?statuses[m[3].toLowerCase()]:'graded',line:i+1});
   if(rows.length===300)break;
  }
  return rows;
 }
 function targetFrom(q){
  const match=String(q).match(/(?:to|target(?: grade)?(?: of)?|reach|want(?: a)?|get(?: to| a)?)\s+(\d{1,3}(?:\.\d+)?)\s*(?:%|percent\b|$)|\b(\d{1,3}(?:\.\d+)?)\s*(?:%|percent\b)/i);
  const n=match?+(match[1]||match[2]):NaN;
  return Number.isFinite(n)&&n>=0&&n<=100?n:null;
 }
 function gradeAnswer(rows,target){
  const graded=rows.filter(r=>r.status==='graded'), zero=rows.filter(r=>r.status==='zero');
  const remaining=rows.filter(r=>['zero','missing','upcoming','unposted'].includes(r.status));
  const earned=graded.reduce((a,r)=>a+ +r.earned,0), counted=[...graded,...zero].reduce((a,r)=>a+ +r.points,0);
  const left=remaining.reduce((a,r)=>a+ +r.points,0), final=graded.reduce((a,r)=>a+ +r.points,0)+left;
  const current=counted?100*earned/counted:null, best=final?100*(earned+left)/final:null;
  const required=target===null||!left?null:Math.max(0,((target/100)*final-earned)/left*100);
  const ordered=[...remaining].filter(x=>x.status!=='unposted').sort((a,b)=>b.points-a.points);
  return {graded:graded.length,remaining:remaining.length,left,current,best,required,top:ordered.slice(0,3),submitted:remaining.filter(x=>x.status==='unposted').length};
 }
 function validSchedule(events){
  if(!Array.isArray(events)||!events.length||events.length>60)return false;
  return events.every(e=>{
   if(!e||typeof e!=='object'||Object.keys(e).length!==5||!['date','time','title','zone','instant'].every(k=>Object.hasOwn(e,k)))return false;
   const {date,time,title,zone,instant}=e;
   if(typeof title!=='string'||!title.trim()||title.length>100||/[\u0000-\u001f\u007f]/.test(title))return false;
   if(typeof date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)return false;
   if(typeof time!=='string'||time&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))return false;
   if(typeof zone!=='string'||zone.length>80||zone&&!/^[A-Za-z][A-Za-z0-9_+/-]*$/.test(zone))return false;
   try{if(zone)new Intl.DateTimeFormat('en',{timeZone:zone})}catch{return false}
   if(instant===null)return true;
   const start=Date.parse(date+'T'+time+':00Z');
   return zone==='UTC'&&Number.isSafeInteger(instant)&&instant>=start&&instant<start+60000
  })
 }
 function schedule(text){
  const result=[];
  function date(y,m,d){
   const at=new Date(+y,+m-1,+d,12);
   return at.getFullYear()===+y&&at.getMonth()===+m-1&&at.getDate()===+d?y+'-'+m+'-'+d:null;
  }
  function push(d,time,title,zone='',instant=null){
   if(!d)return;result.push({date:d,time,title:(title.trim()||'Untitled event').slice(0,100),zone,instant});
  }
  const input=String(text).slice(0,120000).replace(/\r?\n[ \t]/g,'');
  if(/BEGIN:VCALENDAR/i.test(input)){
   for(const item of input.split(/BEGIN:VEVENT/i).slice(1,61)){
    const ve=item.split(/END:VEVENT/i)[0], st=ve.match(/^DTSTART([^:\r\n]*):(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?\s*$/mi);
    if(!st)continue;
    const title=(ve.match(/^SUMMARY[^:\r\n]*:(.*)$/mi)?.[1]||'').replace(/\\[nN]/g,' ').replace(/\\([,;\\])/g,'$1');
    const day=date(st[2],st[3],st[4]), time=st[5]?st[5]+':'+st[6]:'';
    const zone=st[8]?'UTC':st[1].match(/TZID=([^;]+)/i)?.[1]||'';
    const instant=st[8]&&day?Date.parse(day+'T'+time+':'+(st[7]||'00')+'Z'):null;
    push(day,time,title,zone,Number.isFinite(instant)?instant:null);
   }
  }else{
   for(const line of String(text).slice(0,120000).split(/\r?\n/).slice(0,500)){
    const m=line.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}:\d{2}))?\s*[,|–—]?\s+(.+)$/);
    if(m)push(date(m[1],m[2],m[3]),m[4]||'',m[5]);
   }
  }
  return result.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,60);
 }
 return {PATHS,passages,parseGrades,targetFrom,gradeAnswer,schedule,validSchedule};
})();
if(typeof module!=='undefined')module.exports=docCoachCore;

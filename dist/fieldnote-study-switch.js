'use strict';
(()=>{
const T='aster-timer',S='fieldnote-study-mode-v1', preferences='fieldnote-preferences-v2';
const read=(k)=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const write=(k,v)=>{try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const sw=document.querySelector('[data-study-switch]'), countdown=document.querySelector('[data-study-countdown]'), live=document.querySelector('[data-study-announcement]');
if(!sw||!countdown)return;
let ticker=0,breakClock,breakStart,breakEnd,breakInfo;
const now=()=>Date.now(), timed=s=>s&&Number.isFinite(s.end)&&s.end>now(), usable=s=>s&&Number.isInteger(s.min)&&s.min>=1&&s.min<=360;
function changeClock(s){if(!write(T,s))return false;window.dispatchEvent(new CustomEvent('fieldnote-timer-set'));window.FieldnoteStudyLoop?.schedule();return true}
function mark(phase,deadline,id=''){return write(S,{phase,deadline,id})}
function announce(s){if(live)live.textContent=s}
const breakLength=()=>{const b=read(preferences)?.breakMinutes;return [3,5,10,15].includes(b)?b:5};
function sync(){
 const BREAK=breakLength()*60000;
 const t=read(T), p=read(S), time=now(), running=timed(t);
 let end=0, phase='idle';
 if(running){phase='study';end=t.end;if(p?.phase!=='study'||p?.deadline!==end||p?.id!==t.sessionId)mark('study',end,t.sessionId)}
 else if(p?.phase==='break'&&timed({end:p.deadline})){phase='break';end=p.deadline}
 else if(p?.phase==='study'&&p.id===t?.sessionId&&!t.paused&&Number.isFinite(p.deadline)&&p.deadline<=time){
  const lastEnd=Number(t.end)||p.deadline;
  if(lastEnd+BREAK>time){phase='break';end=lastEnd+BREAK;if(mark('break',end))announce('Focus complete. '+breakLength()+' minute break started.')}
  else write(S,null);
 }else if(p?.phase==='break'&&p.deadline<=time){if(write(S,null))announce('Break complete. Turn Study on when ready.')}
 if(!running&&phase==='idle'&&p?.phase==='study'&&(p.id!==t?.sessionId||t?.paused))write(S,null);
 const sec=Math.max(0,Math.ceil((end-time)/1000));
 const display=(phase==='break'?'Break ':'')+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
 sw.setAttribute('aria-checked',String(running));sw.dataset.phase=phase;document.body.dataset.studyPhase=phase;
 countdown.textContent=phase==='idle'?'':display;
 countdown.hidden=phase==='idle';
 if(breakClock){
  const bsec=phase==='break'?sec:breakLength()*60;
  breakClock.textContent=Math.floor(bsec/60)+':'+String(bsec%60).padStart(2,'0');
  breakClock.dataset.active=String(phase==='break');
  breakStart.disabled=phase==='break';breakStart.textContent=running?'Pause & take break':'Start break';
  breakEnd.disabled=phase!=='break';breakInfo.textContent=phase==='break'?'Break in progress · Study turns back on when you choose.':'Take a short break before your next focused session.';
 }

 if(end&&!ticker)ticker=setInterval(sync,1000);
 if(!end&&ticker){clearInterval(ticker);ticker=0;}
}
function toggle(){
 const BREAK=breakLength()*60000;
 const t=read(T), time=now();
 if(timed(t)){
  const remain=Math.max(1,Math.ceil((t.end-time)/1000));if(!changeClock({...t,end:0,remaining:remain,paused:true})){announce('Could not pause. Browser storage is unavailable.');return}
  if(mark('break',time+BREAK))announce('Focus paused. '+breakLength()+' minute break started.');
  else announce('Focus paused, but the break could not be saved.');
 }else{
  if(usable(t)&&t.end&&t.end<=time)window.FieldnoteStudyLoop?.report(t);
  const resume=usable(t)&&t.paused&&t.remaining>0;
  const goal=document.getElementById('fn-focus-goal')?.value.trim().slice(0,120)||'';
  const duration=usable(t)?t.min:25;
  const next=resume?{...t,sessionId:t.sessionId||crypto.randomUUID(),paused:false,end:time+t.remaining*1000}:{min:duration,remaining:duration*60,end:time+duration*60000,paused:false,sessionId:crypto.randomUUID(),started:time,goal};
  if(!changeClock(next)){announce('Could not start. Browser storage is unavailable.');return}
  mark('study',next.end,next.sessionId);
  announce(resume?'Focus resumed.':duration+' minute Focus session started.');
 }
 sync();
}
const picker=document.getElementById('fn-clock-picker');
if(picker){
 const choices=document.createElement('fieldset');choices.className='j-break';
 const legend=document.createElement('legend');legend.textContent='Break after focus';choices.append(legend);
 const paint=()=>choices.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.value===breakLength())));
 for(const n of [3,5,10,15]){
  const b=document.createElement('button');b.type='button';b.textContent=n+' min';b.value=n;
  b.onclick=()=>{if(write(preferences,{...read(preferences),breakMinutes:n})){paint();sync();announce('Next break set to '+n+' minutes.')}else announce('Could not save break.')};choices.append(b)
 }
 const panel=document.createElement('section');panel.className='sa-break-timer';panel.setAttribute('aria-labelledby','sa-break-title');
 const title=document.createElement('h3');title.id='sa-break-title';title.textContent='Break timer';
 breakClock=document.createElement('output');breakClock.className='sa-break-clock';breakClock.setAttribute('role','timer');breakClock.setAttribute('aria-label','Break time remaining');
 breakStart=document.createElement('button');breakStart.type='button';breakStart.textContent='Start break';
 breakEnd=document.createElement('button');breakEnd.type='button';breakEnd.textContent='End break';
 breakInfo=document.createElement('p');breakInfo.className='sa-break-info';
 breakStart.onclick=()=>{
  if(timed(read(T))){toggle();return}
  if(mark('break',now()+breakLength()*60000)){announce('Break started.');sync()}else announce('Could not save break.')
 };
 breakEnd.onclick=()=>{if(write(S,null)){announce('Break ended. Resume when you are ready.');sync()}};
 const buttons=document.createElement('div');buttons.className='sa-break-buttons';buttons.append(breakStart,breakEnd);
 panel.append(title,breakClock,breakInfo,buttons);
 picker.after(choices,panel);paint();window.addEventListener('storage',paint);sync();
}
sw.addEventListener('click',toggle);
window.addEventListener('storage',e=>{if(e.key===T||e.key===S)sync()});
window.addEventListener('fieldnote-timer-change',sync);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
sync();
})();

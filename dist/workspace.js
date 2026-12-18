'use strict';
const el=id=>document.getElementById(id),body=el('noteBody'),title=el('noteTitle'),input=el('checkBody'),output=el('fixedText');
function show(name){const planner=name==='plan';document.body.dataset.fnTaskView=String(name==='tasks'||planner);window.fnWorkspace?.(name==='goal-plan'?'plan':name);if(planner)name='tasks';const extra=['notes','check','focus','tasks','calendar'].includes(name);el('baseWork').hidden=extra;el('extraWork').hidden=!extra;document.querySelectorAll('[data-pane]').forEach(n=>n.hidden=n.dataset.pane!==(name==='tasks'?'notes':name));document.querySelectorAll('[data-extra]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.extra===name)));if(extra){document.querySelectorAll('[data-mode]').forEach(n=>n.setAttribute('aria-pressed','false'));document.dispatchEvent(new Event('aster-research-hidden'))}}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>show(b.dataset.mode));
document.querySelectorAll('[data-extra]').forEach(b=>b.onclick=()=>{if(b.dataset.extra==='tasks'&&typeof taskJump==='function'){taskJump();return}show(b.dataset.extra)});
el('fn-goal-planner').onclick=()=>{show('goal-plan');setMode('plan');el('query').focus()};
el('openCheck').onclick=()=>show('check');
const note=read('aster-note',{title:'',body:''});title.value=note.title;body.value=note.body;
function stats(){const n=(body.value.trim().match(/\S+/g)||[]).length;el('words').textContent=n+' '+(n===1?'word':'words')}
for(const field of [title,body])field.oninput=()=>{save('aster-note',{title:title.value,body:body.value});stats()};stats();
el('export').onclick=()=>{const file=URL.createObjectURL(new Blob(['# '+(title.value||'Untitled note')+'\n\n'+body.value+'\n'],{type:'text/markdown'}));const a=document.createElement('a');a.href=file;a.download=(title.value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'aster-note')+'.md';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(file),1200)};
function clearCheck(){output.hidden=true;el('copy').disabled=true;el('fixes').textContent=''}
input.oninput=clearCheck;el('sendCheck').onclick=()=>{input.value=body.value;clearCheck();show('check');input.focus()};
const words={busines:'business',definately:'definitely',teh:'the',occured:'occurred',seperate:'separate',recieve:'receive',becuase:'because',enviroment:'environment',wierd:'weird',tommorow:'tomorrow',remeber:'remember',rembering:'remembering',grammer:'grammar',thier:'their',untill:'until',succesful:'successful',acommodate:'accommodate',dosen:'doesn'};
el('runCheck').onclick=()=>{if(!input.value.trim()){input.focus();return}let n=0;
const result=input.value.replace(/(?:https?:\/\/[^\s]+|[\w.+-]+@[\w.-]+\.[a-z]{2,})|\b(busines|definately|teh|occured|seperate|recieve|becuase|enviroment|wierd|tommorow|remeber|rembering|grammer|thier|untill|succesful|acommodate|dosen(?=['’]t\b))\b/gi,(raw,word)=>{if(!word)return raw;n++;let x=words[word.toLowerCase()];return raw===raw.toUpperCase()?x.toUpperCase():/^[A-Z]/.test(raw)?x[0].toUpperCase()+x.slice(1):x}).replace(/^([ \t]*)(.*)$/gm,(_,indent,line)=>indent+line.replace(/([\p{L}\p{N}])[ \t]+([,;!?])/gu,(_m,a,b)=>{n++;return a+b}).replace(/([^\t ]) {2,}(?=[^\t ])/g,(_m,a)=>{n++;return a+' '}));
output.value=result;output.hidden=false;el('copy').disabled=false;el('fixes').textContent=n?n+' '+(n===1?'fix':'fixes')+' applied. Review before copying.':'No issues found by this basic pass.'};
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(output.value);el('fixes').textContent='Copied.'}catch{output.focus();output.select();el('fixes').textContent='Result selected. Use your copy shortcut.'}};
let timer=read('aster-timer',{min:25,remaining:1500,end:0});
let timerTick=null;const clockChoices=document.querySelectorAll('[data-min]'),
 clockHours=el('fn-clock-hours'),clockMinutes=el('fn-clock-minutes'),clockPicker=el('fn-clock-picker');
for(let i=0;i<=4;i++)clockHours.add(new Option(String(i),String(i)));
for(let i=0;i<60;i++)clockMinutes.add(new Option(String(i).padStart(2,'0'),String(i)));
function applyClockDuration(){if(timer.end||timer.paused)return;newTimer(Math.min(240,Math.max(1,Number(clockHours.value)*60+Number(clockMinutes.value))));}
clockHours.onchange=clockMinutes.onchange=applyClockDuration;
// One continuous volume-style duration control; preserve the old selects internally.
clockHours.closest('label').hidden=true;clockMinutes.closest('label').hidden=true;
const durationSlider=document.createElement('input'),durationLabel=document.createElement('label'),durationValue=document.createElement('output');
durationLabel.className='sa-duration-control';durationSlider.type='range';durationSlider.min=1;durationSlider.max=240;durationSlider.step=1;durationSlider.setAttribute('aria-label','Focus duration minutes');durationValue.className='sa-duration-value';
durationLabel.append(durationValue,durationSlider);clockPicker.append(durationLabel);
durationSlider.oninput=()=>{if(!timer.end&&!timer.paused)newTimer(Number(durationSlider.value))};

const endFmt=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'});
function setClockText(node,value){if(node.textContent!==value)node.textContent=value}
function renderClock(){
 const seconds=timer.end?Math.max(0,Math.ceil((timer.end-Date.now())/1000)):timer.remaining;
 if(timer.end&&!seconds){const completed={...timer};timer.end=0;timer.remaining=0;timer.paused=false;save('aster-timer',timer);window.dispatchEvent(new CustomEvent('fieldnote-timer-change'));setClockText(el('timerStatus'),'Session complete.');
 window.FieldnoteStudyLoop?.report(completed,result=>{
  if(timer.sessionId!==completed.sessionId||timer.end)return;
  const messages={logged:'Session complete. Time saved to your study log.',already:'Session complete. Time is in your study log.',full:'Session complete. The study log is full.',unavailable:'Session complete. Browser storage could not save the time.'};
  if(messages[result.kind])setClockText(el('timerStatus'),messages[result.kind]);
 });
 }
 const hours=Math.floor(seconds/3600), mm=hours?Math.floor(seconds/60)%60:Math.floor(seconds/60);
 setClockText(el('clock'),(hours?hours+':':'')+String(mm).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'));
 const phase=timer.end?'running':timer.paused?'paused':seconds===0?'done':'ready';
 durationSlider.value=String(timer.min);durationSlider.setAttribute('aria-valuetext',timer.min+' minutes');durationSlider.style.setProperty('--sa-volume',((timer.min-1)/239*100)+'%');durationValue.textContent=timer.min+' min';
 el('focus').dataset.clockState=phase;clockPicker.disabled=phase==='running'||phase==='paused';
 clockChoices.forEach(b=>b.disabled=clockPicker.disabled);
 if(!clockPicker.disabled){const h=String(Math.floor(timer.min/60)),m=String(timer.min%60);if(clockHours.value!==h)clockHours.value=h;if(clockMinutes.value!==m)clockMinutes.value=m;}
 setClockText(el('resetTimer'),phase==='running'||phase==='paused'?'Cancel':'Reset');
 setClockText(el('fn-clock-label'),phase==='running'?'Ends '+endFmt.format(new Date(timer.end)):phase==='paused'?'Paused':phase==='done'?'Complete':'Ready');
 const face=el('clock').parentElement, arc=Math.max(0,Math.min(1,seconds/(timer.min*60)))*360;const turn=arc+'deg';if(face.style.getPropertyValue('--clock-arc')!==turn)face.style.setProperty('--clock-arc',turn);
 el('fn-focus-end').hidden=seconds!==0;
 const focusLaunch=el('fn-focus-launch'), focusLabel=timer.end?'Open active focus session':seconds>0&&(timer.paused||seconds<timer.min*60)?'Open paused focus session':'Focus for 15 minutes';focusLaunch.setAttribute('aria-label',focusLabel);focusLaunch.title=focusLabel;
 setClockText(el('start'),timer.end?'Pause':seconds===0?'Start again':(timer.paused||seconds<timer.min*60)?'Resume':'Start');
 clockChoices.forEach(b=>{const state=String(Number(b.dataset.min)===timer.min);if(b.getAttribute('aria-pressed')!==state)b.setAttribute('aria-pressed',state)});
 if(timer.end&&!document.hidden){if(timerTick===null)timerTick=setInterval(renderClock,500);}
 else if(timerTick!==null){clearInterval(timerTick);timerTick=null;}
}
function newTimer(min){timer={min,remaining:min*60,end:0};el('timerStatus').textContent='';save('aster-timer',timer);window.FieldnoteStudyLoop?.schedule();renderClock();window.dispatchEvent(new CustomEvent('fieldnote-timer-change'))}
document.querySelectorAll('[data-min]').forEach(b=>b.onclick=()=>newTimer(Number(b.dataset.min)));
el('resetTimer').onclick=()=>newTimer(timer.min);
el('start').onclick=()=>{if(timer.end){if(timer.end<=Date.now()){renderClock();return}timer.remaining=Math.max(0,Math.ceil((timer.end-Date.now())/1000));timer.end=0;timer.paused=true;el('timerStatus').textContent='Paused.'}else{if(!timer.paused||!timer.sessionId){
 const goal=el('fn-focus-goal').value.trim(), task=window.fieldnotePendingFocus;
 timer.sessionId=crypto.randomUUID();timer.started=Date.now();timer.goal=goal;
 if(task&&task.title===goal&&task.sourceDay)timer.sourceDay=task.sourceDay;else delete timer.sourceDay;
 window.fieldnotePendingFocus=null;
 }timer.remaining=timer.remaining||timer.min*60;timer.end=Date.now()+timer.remaining*1000;timer.paused=false;el('timerStatus').textContent='Focus session running.'}save('aster-timer',timer);window.FieldnoteStudyLoop?.schedule();renderClock();window.dispatchEvent(new CustomEvent('fieldnote-timer-change'))};
window.addEventListener('storage',e=>{if(e.key==='aster-timer'&&e.newValue){try{const next=JSON.parse(e.newValue);if(next&&Number.isInteger(next.min)&&Number.isFinite(next.remaining)&&Number.isFinite(next.end)){timer=next;renderClock()}}catch{}}});
window.addEventListener('fieldnote-timer-set',()=>{timer=read('aster-timer',timer);setClockText(el('timerStatus'),timer.end?'Focus session running.':timer.paused?'Paused.':'');renderClock()});
document.addEventListener('visibilitychange',renderClock);renderClock();


function openWorkspaceHash(){
 if(location.hash==='#outlineTasks'){show('tasks');el('outlineTasks').scrollIntoView({block:'start'})}
 if(location.hash==='#notebook'){show('notes');el('noteTitle').closest('.notebook-paper').scrollIntoView({block:'start'})}
}
window.addEventListener('hashchange',openWorkspaceHash);
if(['#notebook','#outlineTasks'].includes(location.hash))requestAnimationFrame(openWorkspaceHash);

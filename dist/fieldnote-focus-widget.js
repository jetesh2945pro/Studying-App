/* A desk control surface for the existing Study App clock, not a second timer. */
'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const focusGoal=$('fn-focus-goal');
 if(focusGoal){try{focusGoal.value=(localStorage.getItem('fieldnote-focus-goal-v1')||'').slice(0,120)}catch{}
  focusGoal.addEventListener('input',()=>{try{localStorage.setItem('fieldnote-focus-goal-v1',focusGoal.value.slice(0,120))}catch{}})}
 const make=(tag,txt)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;return n};
 function mount(host){
  const nativeGoal=$('fn-focus-goal'), primary=$('start'), clock=$('clock'), status=$('timerStatus');
  if(!nativeGoal||!primary||!clock||typeof newTimer!=='function'||typeof renderClock!=='function')return null;
  host.classList.add('fn-desk-focus');
  const face=make('div');face.className='fn-dial-face';face.setAttribute('aria-hidden','true');
  const digits=make('strong'),dialLabel=make('small');face.append(digits,dialLabel);
  const controls=make('div');controls.className='fn-dial-controls';
  const goalLabel=make('label','Session goal'), goal=make('input');goal.placeholder='What will you finish?';goal.maxLength=nativeGoal.maxLength>0?nativeGoal.maxLength:140;goalLabel.append(goal);
  const set=make('label','Minutes'), minutes=make('input');minutes.type='range';minutes.min='1';minutes.max='90';minutes.step='1';const amount=make('output');set.append(minutes,amount);set.className='fn-dial-duration';
  const options=make('div');options.className='fn-dial-options';
  const actions=make('div');actions.className='fn-dial-actions';
  const btn=(label,action)=>{const b=make('button',label);b.type='button';b.onclick=action;return b};
  const adjust=v=>{if(timer.end||timer.paused)return;newTimer(Number(v));paint()};
  const presets=[5,15,25,45].map(value=>{
   const b=btn(value+' min',()=>adjust(value));b.dataset.minutes=value;b.setAttribute('aria-pressed','false');options.append(b);return b;
  });
  const run=btn('Start Focus',()=>{primary.click();paint()});
  const reset=btn('Reset',()=>{$('resetTimer').click();paint()});
  const timerStatus=make('p');timerStatus.setAttribute('role','status');timerStatus.className='fn-dial-status';
  const full=make('a','Open full timer and recall');full.href='./#focus';actions.append(reset,run,full);
  controls.append(goalLabel,set,options,actions,timerStatus);host.replaceChildren(face,controls);
  const setText=(n,v)=>{if(n.textContent!==v)n.textContent=v};
  function paint(){
   host.dataset.clockState=$('focus')?.dataset.clockState||'ready';
   setText(dialLabel,$('fn-clock-label')?.textContent||'Ready');
   const duration=Number(timer.min)||25;minutes.value=String(Math.min(90,duration));
   minutes.disabled=Boolean(timer.end||timer.paused);reset.disabled=false;setText(reset,timer.end||timer.paused?'Cancel':'Reset');
   amount.value=duration+' min';minutes.setAttribute('aria-valuetext',duration+' minutes');setText(digits,clock.textContent);
   face.style.setProperty('--turn',clock.parentElement.style.getPropertyValue('--clock-arc')||'360deg');
   setText(run,({Start:'Start Focus','Start again':'Start again',Pause:'Pause',Resume:'Resume'})[primary.textContent]||'Start Focus');
   setText(timerStatus,status.textContent||'Ready for one focused session.');
   for(const b of presets){b.disabled=minutes.disabled;b.setAttribute('aria-pressed',String(Number(b.dataset.minutes)===duration))}
   if(document.activeElement!==goal&&goal.value!==nativeGoal.value)goal.value=nativeGoal.value;
  }
  minutes.addEventListener('input',()=>adjust(minutes.value));
  goal.addEventListener('input',()=>{
   nativeGoal.value=goal.value;nativeGoal.dispatchEvent(new Event('input',{bubbles:true}));
  });
  nativeGoal.addEventListener('input',paint);
  const watch=new MutationObserver(paint);
  for(const node of [clock,primary,status,clock.parentElement])watch.observe(node,{childList:true,attributes:node===clock.parentElement,attributeFilter:node===clock.parentElement?['style']:undefined});
  paint();return ()=>{watch.disconnect();nativeGoal.removeEventListener('input',paint)};
 }
 window.FieldnoteFocusUI={mount};
})();

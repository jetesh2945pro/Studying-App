'use strict';
const el=id=>document.getElementById(id),body=el('noteBody'),title=el('noteTitle'),input=el('checkBody'),output=el('fixedText');
function show(name){window.fnWorkspace?.(name);const extra=['notes','check','focus','spotify','tasks'].includes(name);el('baseWork').hidden=extra;el('extraWork').hidden=!extra;document.querySelectorAll('[data-pane]').forEach(n=>n.hidden=n.dataset.pane!==(name==='tasks'?'notes':name));document.querySelectorAll('[data-extra]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.extra===name)));if(extra){document.querySelectorAll('[data-mode]').forEach(n=>n.setAttribute('aria-pressed','false'));document.dispatchEvent(new Event('aster-research-hidden'))}}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>show(b.dataset.mode));
document.querySelectorAll('[data-extra]').forEach(b=>b.onclick=()=>{if(b.dataset.extra==='tasks'&&typeof taskJump==='function'){taskJump();return}show(b.dataset.extra)});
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
let timerTick=null;const clockChoices=document.querySelectorAll('[data-min]');
function setClockText(node,value){if(node.textContent!==value)node.textContent=value}
function renderClock(){
 const seconds=timer.end?Math.max(0,Math.ceil((timer.end-Date.now())/1000)):timer.remaining;
 if(timer.end&&!seconds){timer.end=0;timer.remaining=0;timer.paused=false;save('aster-timer',timer);setClockText(el('timerStatus'),'Session complete.');}
 setClockText(el('clock'),String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'));
 el('fn-focus-end').hidden=seconds!==0;
 const focusLaunch=el('fn-focus-launch'), focusLabel=timer.end?'Open active focus session':seconds>0&&(timer.paused||seconds<timer.min*60)?'Open paused focus session':'Focus for 15 minutes';focusLaunch.setAttribute('aria-label',focusLabel);focusLaunch.title=focusLabel;
 setClockText(el('start'),timer.end?'Pause':seconds===0?'Start again':(timer.paused||seconds<timer.min*60)?'Resume':'Start');
 clockChoices.forEach(b=>{const state=String(Number(b.dataset.min)===timer.min);if(b.getAttribute('aria-pressed')!==state)b.setAttribute('aria-pressed',state)});
 if(timer.end&&!document.hidden){if(timerTick===null)timerTick=setInterval(renderClock,500);}
 else if(timerTick!==null){clearInterval(timerTick);timerTick=null;}
}
function newTimer(min){timer={min,remaining:min*60,end:0};el('timerStatus').textContent='';save('aster-timer',timer);renderClock()}
document.querySelectorAll('[data-min]').forEach(b=>b.onclick=()=>newTimer(Number(b.dataset.min)));
el('resetTimer').onclick=()=>newTimer(timer.min);
el('start').onclick=()=>{if(timer.end){timer.remaining=Math.max(0,Math.ceil((timer.end-Date.now())/1000));timer.end=0;timer.paused=true;el('timerStatus').textContent='Paused.'}else{timer.remaining=timer.remaining||timer.min*60;timer.end=Date.now()+timer.remaining*1000;timer.paused=false;el('timerStatus').textContent='Focus session running.'}save('aster-timer',timer);renderClock()};
document.addEventListener('visibilitychange',renderClock);renderClock();
el('spotifyForm').onsubmit=e=>{e.preventDefault();let u;try{u=new URL(el('spotifyUrl').value)}catch{}const m=u&&u.origin==='https://open.spotify.com'&&!u.username&&!u.password&&u.pathname.match(/^\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:embed\/)?(track|album|playlist|episode|show)\/([A-Za-z0-9]{22})\/?$/i);if(!m){el('spotStatus').textContent='Use a full open.spotify.com link for a track, playlist, album, or podcast.';return}const key=m[1].toLowerCase()+'/'+m[2],frame=document.createElement('iframe'),link=document.createElement('a');frame.src='https://open.spotify.com/embed/'+key;frame.height=m[1]==='track'?152:352;frame.title='Spotify embedded player';frame.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';frame.referrerPolicy='strict-origin-when-cross-origin';link.href='https://open.spotify.com/'+key;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Open this item in Spotify';el('embed').replaceChildren(frame,link);el('spotStatus').textContent='Player added. If Spotify limits playback here, open the item directly.'};


function openWorkspaceHash(){
 if(location.hash==='#spotify'){show('spotify');el('spotify').scrollIntoView({block:'start'})}
 if(location.hash==='#outlineTasks'){show('tasks');el('outlineTasks').scrollIntoView({block:'start'})}
 if(location.hash==='#notebook'){show('notes');el('noteTitle').closest('.notebook-paper').scrollIntoView({block:'start'})}
}
window.addEventListener('hashchange',openWorkspaceHash);
if(['#spotify','#notebook','#outlineTasks'].includes(location.hash))requestAnimationFrame(openWorkspaceHash);

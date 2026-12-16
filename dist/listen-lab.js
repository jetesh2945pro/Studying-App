'use strict';
(() => {
const $=name=>document.getElementById(name), area=$('listen-text');if(!area)return;
const status=$('listen-status'), play=$('listen-play'), pause=$('listen-pause'), stop=$('listen-stop');let generation=0, playing=false;
const synth=globalThis.speechSynthesis;
const set=s=>{status.textContent=s};
const cut=s=>s.trim().slice(0,18000);
function ready(active){
 playing=active;pause.disabled=stop.disabled=!active;play.disabled=active;
 if(!active)pause.textContent='Pause';
}
function end(message){
 ++generation;if(playing){try{synth?.cancel()}catch{}}
 ready(false);if(message)set(message);
}
function put(text){end('');area.value=cut(text);set(area.value?'Study script ready. Read it aloud here or download a copy.':'Write something in Cornell Notes first.')}
$('listen-load').onclick=()=>{
 const entries=[['cn-title',''],['cn-cues','Questions'],['cn-notes','Notes'],['cn-summary','Summary']];
 put(entries.map(([key,name])=>{const value=$(key)?.value.trim();return value?(name?name+':\n':'')+value:''}).filter(Boolean).join('\n\n'));
};
$('listen-example').onclick=()=>put('Try retrieval practice. Close your notes and explain an idea from memory. Pause to check what you missed, then try it again.\n\nTry spacing. Spread practice across different study sessions rather than doing all of it at once. Start the next session by recalling yesterday’s key idea.');
$('listen-deck').onclick=()=>{
 const rows=$('cn-cues').value.split(/\r?\n/).map(s=>s.trim()).filter(s=>{
  const i=s.indexOf('|');return i>0&&s.slice(i+1).trim();
 }).slice(0,100);
 if(!rows.length){set('In Cornell notes, enter a cue and answer like “Question | Expected answer” first.');return}
 const author=$('aster-drill-author'),open=document.querySelector('#study-drills [data-ad-action=author]'), lines=$('aster-drill-lines'), title=$('aster-drill-title');
 if(!author||!open||!lines||!title){set('Open Practice Lab to start a deck.');return}
 if(!author.hidden&&(lines.value.trim()||title.value.trim())){set('You already have a draft deck open. Save or close it before sending your cues.');return}
 if(author.hidden)open.click();
 title.value=($('cn-title').value.trim()||'Cornell recall').slice(0,80);lines.value=rows.join('\n').slice(0,24000);
 if(location.hash!=='#study-drills')location.hash='study-drills';$('study-drills').scrollIntoView({block:'start'});title.focus({preventScroll:true});
 set('Cue pairs loaded into the deck editor. Review them, then select Create deck to use flashcards and quizzes.');
};
function chunks(text){
 const out=[];
 for(const p of text.split(/\n+/)){
  let remaining=p.trim();
  while(remaining.length>190){
   const last=remaining.slice(0,191).lastIndexOf(' '), at=last>62?last:190;
   out.push(remaining.slice(0,at));remaining=remaining.slice(at).trimStart();
  }
  if(remaining)out.push(remaining);
 }
 return out;
}
play.onclick=()=>{
 const script=cut(area.value);
 if(!script){set('Add a study script or use the sample.');area.focus();return}
 if(!synth||!globalThis.SpeechSynthesisUtterance){set('This browser does not support read-aloud. You can still download your script.');return}
 const available=synth.getVoices().filter(x=>x.localService), voice=available.find(x=>/^en(?:-|$)/i.test(x.lang))||available[0];
 if(!voice){set('No local speech voice is available here. You can still download the script or use your device’s read-aloud feature.');return}
 const queue=chunks(script), speed=Number($('listen-rate').value), run=++generation;
 ready(true);synth.cancel();
 function say(i){
  if(run!==generation)return;
  if(i>=queue.length){ready(false);set('Read-aloud finished. Try saying one key idea from memory.');return}
  const word=new SpeechSynthesisUtterance(queue[i]);word.voice=voice;word.rate=speed;
  word.onend=()=>say(i+1);word.onerror=()=>{if(run===generation)end('Your browser stopped reading. Select Read aloud to try again.')};
  set('Reading section '+(i+1)+' of '+queue.length+'.');synth.speak(word);
 }
 say(0);
};
pause.onclick=()=>{
 if(!playing||!synth)return;
 if(synth.paused){synth.resume();pause.textContent='Pause';set('Read-aloud resumed.')}
 else{synth.pause();pause.textContent='Resume';set('Read-aloud paused.')}
};
stop.onclick=()=>end('Read-aloud stopped.');
window.addEventListener('pagehide',()=>end(''));
$('listen-download').onclick=()=>{
 const script=cut(area.value);
 if(!script){set('Add text before downloading.');area.focus();return}
 const href=URL.createObjectURL(new Blob([script+'\n'],{type:'text/plain;charset=utf-8'})),link=document.createElement('a');
 link.href=href;link.download='Fieldnote-study-notes.txt';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(href),3000);set('Notes file created. Review it and upload it in NotebookLM if you want to share it with Google.');
};
})();

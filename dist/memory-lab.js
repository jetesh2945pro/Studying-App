'use strict';
const memoryCore=(()=>{
 function lines(raw){
  const parsed=[], errors=[], seen=new Set();
  for(const [i,line] of String(raw).split(/\r?\n/).entries()){
   if(!line.trim())continue;
   const [cue,answer,image,...extra]=line.split('|').map(x=>x.trim());
   if(!cue||!answer||extra.length||cue.length>110||answer.length>420||(image||'').length>150||seen.has(cue.toLowerCase())){errors.push(i+1);continue}
   seen.add(cue.toLowerCase());parsed.push({cue,answer,image:image||''});
  }
  return {parsed,errors};
 }
 return {lines};
})();
if(typeof module!=='undefined')module.exports=memoryCore;
if(typeof document!=='undefined')(()=>{
const $=x=>document.getElementById('memory-'+x), stage=$('stage');if(!stage)return;
const key='aster-memory-lab-v1';let storage={};
try{storage=JSON.parse(localStorage.getItem(key))||{}}catch{}
const setup={
 palace:{help:'Pick stops on a familiar route. Enter each as Place | Term to remember | Optional vivid image. Keep the stops in the order you would pass them.', sample:'Front door | Sensation detects input | Doorbell flashes like a camera\nHallway | Perception interprets input | Two portraits argue about what the flash meant\nKitchen | Sensory adaptation reduces sensitivity | A ticking timer fades into the background'},
 groups:{help:'Group related terms under a short name. Enter each line as Category | Terms, separated with semicolons. Then try to recall the terms from the category name alone.',sample:'Study design | Experiment; survey; case study\nTypes of memory | Sensory memory; working memory; long-term memory\nWays to retrieve | Recall; recognition; relearning'}
};
let round=null;const say=x=>{$('status').textContent=x};
const element=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n};
const button=(label,action)=>{const b=element('button',label);b.type='button';b.onclick=action;return b};
function persist(){try{localStorage.setItem(key,JSON.stringify(storage));return true}catch{return false}}
function pick(){
 const selected=$('mode').value;round=null;stage.hidden=true;$('editor').hidden=false;stage.replaceChildren();
 $('instructions').textContent=setup[selected].help;$('input').value=storage[selected]||'';say('');
}
$('mode').onchange=pick;
$('input').oninput=()=>{storage[$('mode').value]=$('input').value;if(!persist())say('Could not save; cues will be available for this visit only.')};
$('sample').onclick=()=>{
 if($('input').value.trim()){say('A draft already exists. Clear it before loading the sample.');return}
 $('input').value=setup[$('mode').value].sample;$('input').dispatchEvent(new Event('input'));say('Sample loaded. Read it once before starting.');
};
$('clear').onclick=()=>{
 if(!$('input').value.trim()||!window.confirm('Clear the cues for this method?'))return;
 delete storage[$('mode').value];pick();say(persist()?'Cues cleared.':'Could not clear the saved cues.');
};
$('start').onclick=()=>{
 const {parsed,errors}=memoryCore.lines($('input').value);
 if(errors.length||parsed.length<2||parsed.length>18){say(errors.length?'Check cue lines '+errors.slice(0,5).join(', ')+'. Each needs a unique cue and an answer.':'Enter 2–18 valid cues to start.');return}
 round={rows:parsed,i:0,right:0,shown:false,draft:''};stage.hidden=false;$('editor').hidden=true;draw(true);say('Answer from memory before showing the original.');
};
function draw(focus){
 stage.replaceChildren();
 if(!round)return;
 const {rows,i,right,shown,draft}=round;
 const h=element('h3',i===rows.length?'Round complete':'Cue '+(i+1)+' of '+rows.length+': '+rows[i].cue);h.tabIndex=-1;stage.append(h);
 if(i===rows.length){stage.append(element('p',right+' of '+rows.length+' recalled by your own rating.'),button('Finish',()=>{pick();$('start').focus()}));if(focus)h.focus({preventScroll:true});return;}
 const lab=element('label','Your recall (optional)'), input=element('textarea');input.rows=2;input.maxLength=700;input.value=draft;input.disabled=shown;input.oninput=()=>{round.draft=input.value};lab.append(input);stage.append(lab);
 if(shown){
  const content=element('p','Answer: '+rows[i].answer);content.className='memory-answer';stage.append(content);
  if(rows[i].image)stage.append(element('p','Your image: '+rows[i].image));
  const next=correct=>{if(correct)round.right++;round.i++;round.shown=false;round.draft='';draw(true)};
  const actions=element('div');actions.className='sh-actions';actions.append(button('Missed something',()=>next(false)),button('I recalled it',()=>next(true)));stage.append(actions);
 }else stage.append(button('Reveal answer',()=>{round.shown=true;draw(true)}));
 const stop=button('End round',()=>{pick();$('start').focus()});stage.append(stop);
 if(focus)h.focus({preventScroll:true});
}
pick();
})();

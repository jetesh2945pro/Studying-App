'use strict';
const sprintCore=(()=>{
 const decks={
  psych:[
   {id:'psy1',q:'You buckle up and the annoying alarm stops. You buckle up faster next time. Which learning principle fits?',a:'Negative reinforcement',d:['Positive punishment','Classical conditioning'],why:'The alarm is removed, and buckling happens more often. Removal is negative; more of a behavior is reinforcement.'},
   {id:'psy2',q:'A survey finds students who sleep more tend to score higher. What can it establish by itself?',a:'An association, not causation',d:['Sleep caused all of the score difference','The study eliminated confounding variables'],why:'A survey measures a relationship. Stress, study habits, or another factor could influence both sleep and scores.'},
   {id:'psy3',q:'An old password keeps coming to mind when you try to remember a new one. What is this called?',a:'Proactive interference',d:['Retroactive interference','Sensory adaptation'],why:'Old information interferes with new information. Retroactive interference goes in the opposite direction.'}
  ],
  algebra:[
   {id:'alg1',q:'A pass costs $7 upfront plus $4 per visit. What is the slope of total cost against number of visits?',a:'4 dollars per visit',d:['7 dollars','11 dollars per visit'],why:'Slope is change in cost per extra visit. $7 is the starting value, not the rate.'},
   {id:'alg2',q:'For y = (x − 2)(x + 5), which x-values make y equal zero?',a:'2 and −5',d:['−2 and 5','2 and 5'],why:'A product is zero when either factor is zero. Solve x − 2 = 0 and x + 5 = 0 separately.'},
   {id:'alg3',q:'One equation is y = 2x + 1, and another is y = x + 4. What can you set equal to start finding their intersection?',a:'2x + 1 = x + 4',d:['2x = x','1 = 4'],why:'At the intersection both equations have the same x and y, so the full expressions for y must be equal.'}
  ],
  biology:[
   {id:'bio1',q:'A cell is placed in a solution with more dissolved salt than the cell. If the membrane allows water but not salt through, which direction does water move overall?',a:'Out of the cell',d:['Into the cell','No net movement'],why:'In osmosis, water moves overall toward the side with higher solute concentration in this setup.'},
   {id:'bio2',q:'A plant cell needs to move a substance from a lower concentration to a higher one. What type of transport is required?',a:'Active transport',d:['Simple diffusion','Osmosis'],why:'Movement against a concentration gradient uses energy. Diffusion moves down a gradient.'},
   {id:'bio3',q:'What process directly produces a new RNA strand using DNA as a template?',a:'Transcription',d:['Translation','DNA replication'],why:'Transcription copies DNA information into RNA. Translation uses RNA to build a protein.'}
  ]
 };
 function shuffled(values,random=Math.random){
  const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;
 }
 function nextReview(correct,now){
  const d=new Date(now);d.setDate(d.getDate()+(correct?3:1));return +d;
 }
 function due(deck,progress,now){return deck.filter(q=>Number.isFinite(progress[q.id]?.at)&&progress[q.id].at<=now)}
 return {decks,shuffled,nextReview,due};
})();
if(typeof module!=='undefined')module.exports=sprintCore;
if(typeof document!=='undefined')(()=>{
 const $=id=>document.getElementById('sprint-'+id), stage=$('stage');if(!stage)return;
 const {decks,shuffled,nextReview,due}=sprintCore,key='aster-sprint-v1';
 let record={};try{record=JSON.parse(localStorage.getItem(key))||{}}catch{}
 const subjects=$('subject');
 const chosenDeck=()=>decks[subjects.querySelector('input:checked')?.value]||decks.psych;
 let round=null;
 const say=text=>{$('status').textContent=text};
 const make=(tag,text,css)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(css)e.className=css;return e};
 const action=(text,fn)=>{const e=make('button',text);e.type='button';e.onclick=fn;return e};
 let sprintTimer=null;
 function clock(){
  if(sprintTimer!==null){clearTimeout(sprintTimer);sprintTimer=null;}
  const deck=chosenDeck();if(!deck)return;
  const now=Date.now(), pending=due(deck,record,now);
  const caption='Review due cards ('+pending.length+')';
  if($('due').textContent!==caption)$('due').textContent=caption;
  $('due').disabled=!pending.length;
  const next=deck.reduce((time,q)=>{const at=Number(record[q.id]?.at);return at>now&&at<time?at:time},Infinity);
  if(!document.hidden&&Number.isFinite(next))sprintTimer=setTimeout(overview,Math.min(2147483000,next-now+100));
 }
 function overview(){
  const deck=chosenDeck(), stamped=deck.map(q=>record[q.id]?.at).filter(Number.isFinite);
  const ready=due(deck,record,Date.now()).length;
  say(ready?ready+' '+(ready===1?'card ready':'cards ready')+' to review.':stamped.length?'Next review: '+new Date(Math.min(...stamped)).toLocaleString()+'.':'No sign-in. Your review schedule stays in this browser.');
  clock();
 }
 function reset(){round=null;stage.hidden=true;stage.replaceChildren();overview()}
 function start(onlyDue){
  const deck=chosenDeck(), cards=shuffled(onlyDue?due(deck,record,Date.now()):deck);
  if(!cards.length){overview();return}
  round={cards,i:0,correct:0,phase:'recall',unsaved:false,picked:null,certainty:'',certainWrong:0,certainCount:0};
  stage.hidden=false;show(true);
 }
 function show(focus=false){
  const r=round;stage.replaceChildren();if(!r)return;
  const top=make('h3',r.i===r.cards.length?'Sprint finished':'Question '+(r.i+1)+' of '+r.cards.length);top.tabIndex=-1;
  stage.append(top);
  if(r.i===r.cards.length){
   stage.append(make('p',r.correct+' of '+r.cards.length+' answered correctly. '+(r.unsaved?'Reviews are scheduled for this visit only.':'Reviews were scheduled in this browser.')));
   if(r.certainCount)stage.append(make('p',r.certainWrong?'You felt sure but missed '+r.certainWrong+' of '+r.certainCount+' marked answers. Start the next review there.':'You got all '+r.certainCount+' answers you marked as sure.'));
   stage.append(make('p','Teach it back: in one sentence, name the clue that separates two ideas you mixed up.'),action('Finish',()=>{reset();$('start').focus()}));
   overview();if(focus)top.focus({preventScroll:true});return;
  }
  const q=r.cards[r.i], bar=make('progress');bar.max=r.cards.length;bar.value=r.i;bar.setAttribute('aria-label','Sprint progress');
  const prompt=make('p',q.q,'sprint-question');stage.append(bar,prompt);
  if(r.phase==='recall'){
   const conf=make('fieldset',null,'sprint-confidence');conf.append(make('legend','Before you check: how sure are you? (optional)'));
   for(const [value,label] of [['sure','Pretty sure'],['unsure','Not sure yet']]){
    const l=make('label'), radio=make('input');radio.type='radio';radio.name='sprint-certainty';radio.value=value;radio.checked=r.certainty===value;radio.onchange=()=>{r.certainty=value};l.append(radio,document.createTextNode(label));conf.append(l);
   }
   stage.append(make('p','Try to answer from memory before opening the choices. You can say it aloud.'),conf,action('Show choices',()=>{r.phase='choices';r.options=shuffled([q.a,...q.d]);show(true)}));
  }else if(r.phase==='choices'){
   const list=make('div',null,'sprint-options');list.setAttribute('role','group');list.setAttribute('aria-label','Answer choices');
   for(const value of r.options)list.append(action(value,()=>answer(value)));
   stage.append(list,action('I’m not sure',()=>answer(null)));
  }else{
   const right=r.picked===q.a;
   const status=make('p',right?'Correct.':r.picked?'Not quite.':'Here’s the answer.','sprint-feedback');
   stage.append(status,make('p',q.a,'sprint-answer'),make('p',q.why),make('p',right?'Review again in three days.':'Try again tomorrow.'));
   const teach=make('div',null,'sprint-explain sh-form'), l=make('label','Optional: What clue tells you which idea applies?'), field=make('textarea');field.rows=2;field.maxLength=500;field.placeholder='Explain it like you’re teaching a friend…';l.append(field);teach.append(l,make('p','Compare your explanation with the feedback above. This draft is not saved.'));stage.append(teach);
   stage.append(action(r.i+1===r.cards.length?'See results':'Next question',()=>{r.i++;r.phase='recall';r.picked=null;r.certainty='';show(true)}));
  }
  stage.append(action('End sprint',()=>{reset();$('start').focus()}));
  if(focus)top.focus({preventScroll:true});
 }
 function answer(value){
  if(!round||round.phase!=='choices')return;
  const q=round.cards[round.i],right=value===q.a;
  if(right)round.correct++;
  if(round.certainty==='sure'){round.certainCount++;if(!right)round.certainWrong++}
  round.picked=value;round.phase='feedback';
  record[q.id]={at:nextReview(right,Date.now())};
  try{localStorage.setItem(key,JSON.stringify(record))}catch{round.unsaved=true}
  clock();show(true);
 }
 subjects.addEventListener('change',reset);
 $('start').onclick=()=>start(false);
 $('due').onclick=()=>start(true);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)clock()});
 window.addEventListener('focus',clock);overview();
})();

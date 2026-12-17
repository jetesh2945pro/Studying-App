(()=> {
'use strict';
const root=document.getElementById('study-drills');
if(!root)return;
const find=id=>root.querySelector('#aster-drill-'+id);
const deckSelect=find('deck'),stage=find('stage'),author=find('author'),form=find('form'),title=find('title'),lines=find('lines'),status=find('author-status'),live=find('live');
const day=86400000, minute=60000, reviewKey='aster-srs-v1', deckKey='aster-study-decks-v1', scoreKey='aster-study-scores-v1';
const example={
 id:'mod1-psyc',
 name:'CLEP Intro Psychology · Research methods',
 cards:[
  ['What does an independent variable tell you?','It is the factor the researcher changes to test its effect.'],
  ['What is a dependent variable?','The outcome the researcher measures.'],
  ['What is a confound?','A factor that varies with the independent variable and gives an alternative explanation for the result.'],
  ['What is the purpose of random assignment?','To make groups more comparable before a treatment by assigning each participant by chance.'],
  ['What is the purpose of random sampling?','To give members of a population a chance to be selected, helping the sample represent that population.'],
  ['Can a correlation by itself establish causation?','No. Another variable might affect both, or the direction of influence may be unclear.'],
  ['When is a case study useful?','When you want an in-depth look at one person, group, or situation, often something rare.'],
  ['What is an operational definition?','A specific description of how a variable will be measured or manipulated in a study.'],
  ['What does a control group do?','It gives researchers a comparison against which to judge the effect of the treatment.'],
  ['When is there a negative correlation?','When higher values of one variable tend to occur with lower values of the other.'],
  ['What is informed consent?','A voluntary agreement to participate after receiving relevant information about the research.'],
  ['Why might researchers debrief participants?','To explain the study after participation, including any deception, and address questions or concerns.']
 ].map(([q,a],i)=>({id:'seed'+i,q,a}))
};
function read(key,fallback){try{const raw=localStorage.getItem(key);return raw===null?fallback:JSON.parse(raw)}catch{return fallback}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
const validCard=x=>x&&typeof x.id==='string'&&typeof x.q==='string'&&typeof x.a==='string';
let storedDecks=read(deckKey,[]);
let custom=Array.isArray(storedDecks)?storedDecks.filter(d=>d&&typeof d.id==='string'&&typeof d.name==='string'&&Array.isArray(d.cards)&&d.cards.length&&d.cards.every(validCard)).slice(0,30):[];
let rawReview=read(reviewKey,{}), rawScores=read(scoreKey,{});
let reviews=Object.assign(Object.create(null),rawReview&&typeof rawReview==='object'?rawReview:{});
let scores=Object.assign(Object.create(null),rawScores&&typeof rawScores==='object'?rawScores:{});
let deck=example,mode='cards',cardIndex=0,flip=false, test=null,review=null,recall=null,editId=null;
const cardKey=c=>deck.id+':'+c.id;
const due=(c,time=Date.now())=>!(Number(reviews[cardKey(c)]?.at)>time);
const countDue=()=>deck.cards.filter(c=>due(c)).length;
const tag=(name,content,cls)=>{const out=document.createElement(name);if(content!==undefined)out.textContent=content;if(cls)out.className=cls;return out};
const btn=(name,action,primary=false)=>{const out=tag('button',name,primary?'ad-primary':'');out.type='button';out.dataset.adAction=action;return out};
const row=(...children)=>{const out=tag('div',undefined,'ad-actions');out.append(...children);return out};
const muted=text=>tag('p',text,'ad-muted');
const answer=text=>tag('p',text,'ad-answer');
const heading=text=>{const h=tag('h3',text);h.tabIndex=-1;return h};
const kicker=text=>tag('p',text,'ad-kicker');
const speak=text=>{live.textContent=text};
const publish=(nodes,focus)=>{stage.replaceChildren(...nodes);if(focus==='heading')stage.querySelector('h3')?.focus();else if(focus)stage.querySelector('[data-ad-action="'+focus+'"]')?.focus()};
const link=(text,url)=>{const a=tag('a',text);a.href=url;a.target='_blank';a.rel='noopener';return a};
let nextReviewTimer=null;
function updateCounts(){
 const badge=find('due'), description='('+countDue()+' due)';
 if(badge.textContent!==description)badge.textContent=description;
 if(nextReviewTimer!==null){clearTimeout(nextReviewTimer);nextReviewTimer=null;}
 if(document.hidden)return;
 const now=Date.now(), next=deck.cards.reduce((t,c)=>{const at=Number(reviews[cardKey(c)]?.at);return at>now&&at<t?at:t},Infinity);
 if(Number.isFinite(next))nextReviewTimer=setTimeout(()=>{
  if(mode==='review'&&(!review||review.index>=review.queue.length))render();else updateCounts();
 },Math.min(2147483000,next-now+100));
}
function rebuildDeckSelect(){
 deckSelect.replaceChildren(...[example,...custom].map(d=>{const o=tag('option',d.name+' · '+d.cards.length+(d.cards.length===1?' card':' cards'));o.value=d.id;return o}));
 deckSelect.value=deck.id;
}
function setDeck(id){
 deck=[example,...custom].find(d=>d.id===id)||example;
 cardIndex=0;flip=false;test=review=recall=null;rebuildDeckSelect();render();
}
function switchMode(next){
 if(!['cards','quiz','review','recall'].includes(next))return;
 mode=next;render();speak(({cards:'Flashcards',quiz:'Practice test',review:'Spaced review',recall:'Active recall'})[mode]);
}
function cardsUI(focus){
 const current=deck.cards[cardIndex], card=btn('','flip');
 card.classList.add('ad-card');
 card.setAttribute('aria-label',(flip?'Answer: ':'Question: ')+(flip?current.a:current.q)+'; activate to '+(flip?'show question':'reveal answer'));
 card.append(tag('span',flip?'Answer · Click to see question':'Question · Click to reveal answer'),tag('strong',flip?current.a:current.q));
 const prev=btn('Previous card','prev'),next=btn('Next card','next');prev.disabled=next.disabled=deck.cards.length<2;
 const pieces=[heading('Flashcards'),kicker('Card '+(cardIndex+1)+' of '+deck.cards.length),card,row(prev,next)];
 if(deck.id===example.id){const ref=muted('Read more: ');ref.append(link('OpenStax Psychology: Approaches to Research','https://openstax.org/books/psychology-2e/pages/2-2-approaches-to-research'));pieces.push(ref)}
 else if(custom.some(d=>d.id===deck.id)){
  pieces.push(row(btn('Edit deck','edit-deck'),btn('Delete this deck','delete-deck')));
  if(/^\d{4}-\d\d-\d\d$/.test(current.sourceDay||'')){const a=tag('a','Open source diary entry');a.href='./?diary='+current.sourceDay+'#diary-entry-title';pieces.push(a)}
 }
 publish(pieces,focus);
}
function shuffle(list){
 const copy=[...list];
 for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}
 return copy;
}
function startTest(cards=deck.cards){
 const chosen=shuffle(cards).slice(0,12);
 test={index:0,results:[],selected:null,finish:false,questions:chosen.map(c=>{
  const entries=shuffle(deck.cards), others=[];
  for(const x of entries){if(x.a.toLowerCase()!==c.a.toLowerCase()&&!others.some(a=>a.toLowerCase()===x.a.toLowerCase()))others.push(x.a);if(others.length===3)break}
  return {c,options:shuffle([c.a,...others])};
 })};
}
function quizUI(focus){
 if(!test){
  const enough=new Set(deck.cards.map(c=>c.a.toLowerCase())).size>1;
  const start=btn('Start practice test','test-start',true);start.disabled=!enough;
  const bits=[heading('Practice test'),muted(enough?'Take up to 12 shuffled multiple-choice questions. You’ll see missed items at the end.':'Add a deck with at least two different answers to make a practice test.'),start];
  const last=scores[deck.id];
  if(last&&Number.isFinite(last.points)&&Number.isFinite(last.total))bits.push(tag('p','Last score: '+last.points+' / '+last.total));
  publish(bits,focus);return;
 }
 if(test.finish){
  const misses=test.results.filter(r=>!r.correct);
  const points=test.results.length-misses.length;
  const parts=[heading('Practice test complete'),tag('p',points+' of '+test.results.length+' correct ('+Math.round(points/test.results.length*100)+'%).','ad-status')];
  if(misses.length){
   const list=tag('ul',undefined,'ad-review-misses');
   for(const miss of misses){const li=tag('li');li.append(tag('strong',miss.c.q),document.createElement('br'),document.createTextNode('Correct: '+miss.c.a));list.append(li)}
   parts.push(list,row(btn('Retry missed questions','test-missed',true),btn('New test','test-start')));
  }else parts.push(btn('New test','test-start',true));
  if(test.saveNotice)parts.push(muted(test.saveNotice));
  publish(parts,focus);return;
 }
 const current=test.questions[test.index], choices=tag('div',undefined,'ad-choices'), decided=test.selected!==null;
 current.options.forEach((item,i)=>{
  const b=btn(item,'choice');b.dataset.adItem=String(i);b.disabled=decided;
  if(decided&&item===current.c.a)b.dataset.result='correct';
  else if(decided&&i===test.selected)b.dataset.result='incorrect';
  choices.append(b);
 });
 const parts=[heading(current.c.q),kicker('Question '+(test.index+1)+' of '+test.questions.length),choices];
 if(decided){
  const ok=current.options[test.selected]===current.c.a;
  parts.push(tag('p',ok?'Correct.':'Not quite. Correct answer: '+current.c.a,ok?'ad-status':'ad-warning'),btn(test.index+1===test.questions.length?'See results':'Next question','test-next',true));
 }
 publish(parts,focus);
}
function startReview(){review={queue:deck.cards.filter(c=>due(c)),index:0,revealed:false,updated:0,saveNotice:''}}
function reviewUI(focus){
 const pending=countDue();
 if(!review){
  const intro=pending?pending+' '+(pending===1?'card is':'cards are')+' ready to practice now.':'Nothing is due right now. Your next review is scheduled automatically.';
  const parts=[heading('Spaced review'),tag('p',intro),muted('Rate how well you remembered, and Fieldnote schedules the next review. This works without an account.')];
  if(pending)parts.push(btn('Start due review','review-start',true));else parts.push(muted('You can still browse the entire deck in Flashcards.'));
  publish(parts,focus);return;
 }
 if(review.index>=review.queue.length){
  const summary=tag('p',review.updated+' '+(review.updated===1?'card reviewed.':'cards reviewed.'),'ad-status');
  const parts=[heading('Review complete'),summary,muted('Due dates update as time passes. Come back on the same browser to continue.')];
  if(review.saveNotice)parts.push(tag('p',review.saveNotice,'ad-warning'));
  const next=btn('Review newly due cards','review-start',true);next.disabled=!pending;parts.push(next);
  publish(parts,focus);return;
 }
 const c=review.queue[review.index], parts=[heading(c.q),kicker('Due review · '+(review.index+1)+' of '+review.queue.length)];
 if(review.revealed)parts.push(answer(c.a),muted('How well did you recall it before seeing the answer?'),row(btn('Again · 10 minutes','review-again'),btn('Good · '+nextLabel(c,'good'),'review-good',true),btn('Easy · '+nextLabel(c,'easy'),'review-easy')));
 else parts.push(muted('Try to say or write your answer first.'),btn('Reveal answer','review-reveal',true));
 if(review.saveNotice)parts.push(tag('p',review.saveNotice,'ad-warning'));
 publish(parts,focus);
}
function schedule(c,rating){
 const prev=Math.max(0,Math.min(60,Number(reviews[cardKey(c)]?.days)||0));
 const days=rating==='again'?0:rating==='good'?Math.min(60,Math.max(1,Math.round(prev*2))):Math.min(60,Math.max(3,Math.round(prev*3)));
 return {days,at:Date.now()+(days?days*day:10*minute)};
}
function nextLabel(c,rating){const days=schedule(c,rating).days;return days+' '+(days===1?'day':'days')}
function recallUI(focus){
 if(!recall){
  publish([heading('Active recall'),muted('Explain the answer from memory first. Then compare it with the reference and judge yourself. You can write or say your response.'),btn('Start recall round','recall-start',true)],focus);return;
 }
 if(recall.i>=recall.cards.length){
  publish([heading('Recall round complete'),tag('p',recall.known+' of '+recall.cards.length+' recalled confidently.','ad-status'),muted('Try spaced review to schedule when to come back. Written recall responses are not stored.'),btn('Start another recall round','recall-start',true)],focus);return;
 }
 const c=recall.cards[recall.i], pieces=[heading(c.q),kicker('Recall '+(recall.i+1)+' of '+recall.cards.length)];
 const text=tag('textarea');text.id='aster-drill-recall-text';text.rows=4;text.maxLength=3500;text.placeholder='Explain it without looking…';text.value=recall.draft;text.readOnly=recall.revealed;
 text.addEventListener('input',()=>{recall.draft=text.value});
 const label=tag('label','Your recall (optional)','ad-recall-label');label.htmlFor=text.id;
 pieces.push(label,text);
 if(recall.revealed)pieces.push(tag('strong','Reference answer'),answer(c.a),row(btn('Still learning','recall-missed'),btn('I recalled it','recall-good',true)));
 else pieces.push(tag('p'),btn('Compare with reference','recall-reveal',true));
 publish(pieces,focus);
}
function render(focus){
 updateCounts();
 for(const control of root.querySelectorAll('[data-ad-mode]'))control.setAttribute('aria-pressed',String(control.dataset.adMode===mode));
 if(mode==='cards')cardsUI(focus);
 if(mode==='quiz')quizUI(focus);
 if(mode==='review')reviewUI(focus);
 if(mode==='recall')recallUI(focus);
}
function editor(existing=null,restoreFocus=false){
 const open=document.querySelector('#study-drills [data-ad-action="author"]');
 form.reset();status.textContent='';status.classList.remove('ad-warning');
 editId=existing?.id||null;find('save-deck').textContent=existing?'Save deck changes':'Create deck';
 if(existing){title.value=existing.name;lines.value=existing.cards.map(c=>c.q+'\t'+c.a).join('\n')}
 author.hidden=restoreFocus;open?.setAttribute('aria-expanded',String(!restoreFocus));
 if(restoreFocus)open?.focus();else title.focus();
}
const newId=()=>typeof globalThis.crypto?.randomUUID==='function'?globalThis.crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
function parseCards(text){
 const out=[], seen=new Set(), invalid=[];
 text.split(/\r?\n/).forEach((line,i)=>{
  const trimmed=line.trim();
  if(!trimmed)return;
  const cut=trimmed.includes('\t')?trimmed.indexOf('\t'):trimmed.indexOf('|');
  if(cut<1){invalid.push(i+1);return}
  const q=trimmed.slice(0,cut).trim(),a=trimmed.slice(cut+1).trim();
  if(!q||!a||q.length>500||a.length>1400){invalid.push(i+1);return}
  const key=JSON.stringify([q.toLowerCase(),a.toLowerCase()]);
  if(seen.has(key))return;
  seen.add(key);out.push({id:'c'+out.length,q,a});
 });
 return {out,invalid};
}
const initialDeck=new URLSearchParams(location.search).get('deck');
if(initialDeck&&custom.some(d=>d.id===initialDeck))setDeck(initialDeck);else{rebuildDeckSelect();render()}
window.addEventListener('pageshow',()=>{if(!document.hidden)updateCounts()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(mode==='review'&&(!review||review.index>=review.queue.length))render();else updateCounts()}});

deckSelect.addEventListener('change',()=>{setDeck(deckSelect.value);speak('Selected '+deck.name)});
form.addEventListener('submit',e=>{
 e.preventDefault();
 const name=title.value.trim(), {out,invalid}=parseCards(lines.value);
 const warn=message=>{status.classList.add('ad-warning');status.textContent=message};
 if(!name){warn('Enter a deck name.');title.focus();return}
 if(custom.some(x=>x.id!==editId&&x.name.toLowerCase()===name.toLowerCase())||example.name.toLowerCase()===name.toLowerCase()){warn('That deck name is already in use.');title.focus();return}
 if(invalid.length){warn('Check '+(invalid.length===1?'line ':'lines ')+invalid.slice(0,6).join(', ')+'. Every line needs a question and answer separated by | or Tab.');return}
 if(!out.length||out.length>100){warn('Enter 1 to 100 distinct cards.');return}
 const editing=custom.find(d=>d.id===editId);
 if(!editing&&custom.length>=30){warn('This browser already has 30 custom decks. Delete one to make room.');return}
 const sig=c=>JSON.stringify([c.q,c.a]), prior=new Map((editing?.cards||[]).map(c=>[sig(c),c]));
 const id=editing?.id||newId(), cards=out.map(c=>{const old=prior.get(sig(c));return {...c,id:old?.id||newId(),...(old?.sourceDay?{sourceDay:old.sourceDay}:{})}});
 const fresh={id,name,cards};
 const next=editing?custom.map(d=>d.id===id?fresh:d):[...custom,fresh];
 const saved=write(deckKey,next);
 if(editing&&!saved){warn('Could not save these deck changes in this browser.');return}
 custom=next;
 if(editing){
  const kept=new Set(cards.map(c=>c.id));
  const removed=editing.cards.filter(c=>!kept.has(c.id));
  for(const c of removed)delete reviews[id+':'+c.id];
  if(removed.length||cards.length!==editing.cards.length)delete scores[id];
  write(reviewKey,reviews);write(scoreKey,scores);
 }
 setDeck(id);mode='cards';render();
 form.reset();editId=null;find('save-deck').textContent='Create deck';status.classList.toggle('ad-warning',!saved);
 status.textContent=editing?'Saved changes to “'+name+'”.':saved?'Created “'+name+'” with '+out.length+' cards.':'Created for this visit only. Browser storage is unavailable.';
 speak(status.textContent);
});
root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||!root.contains(b))return;
 if(b.dataset.adMode){switchMode(b.dataset.adMode);return}
 const action=b.dataset.adAction;
 switch(action){
 case 'author': editor(null,!author.hidden&&!editId);break;
 case 'author-close': editor(null,true);break;
 case 'edit-deck': if(deck.id!==example.id)editor(deck);break;
 case 'flip':
  flip=!flip;render('flip');speak(flip?'Answer revealed.':'Question shown.');break;
 case 'prev': case 'next':
  cardIndex=(cardIndex+(action==='prev'?-1:1)+deck.cards.length)%deck.cards.length;flip=false;render(action);speak('Card '+(cardIndex+1)+' of '+deck.cards.length);break;
 case 'test-start': startTest();render('heading');break;
 case 'choice': {
  if(!test||test.selected!==null||test.finish)break;
  const selected=Number(b.dataset.adItem);
  const question=test.questions[test.index];
  if(!Number.isInteger(selected)||!question.options[selected])break;
  test.selected=selected;
  const correct=question.options[selected]===question.c.a;
  test.results.push({c:question.c,correct});
  render('test-next');speak(correct?'Correct.':'Not quite. Correct answer: '+question.c.a);break;
 }
 case 'test-next':
  if(!test||test.selected===null||test.finish)break;
  if(test.index+1===test.questions.length){
   test.finish=true;
   scores[deck.id]={points:test.results.filter(x=>x.correct).length,total:test.results.length};
   if(!write(scoreKey,scores))test.saveNotice='This score could not be saved in your browser.';
  }else{test.index++;test.selected=null}
  render('heading');break;
 case 'test-missed':
  if(test?.finish){startTest(test.results.filter(x=>!x.correct).map(x=>x.c));render('heading')}
  break;
 case 'review-start': startReview();render('heading');break;
 case 'review-reveal': if(review){review.revealed=true;render('review-good');speak('Reference answer shown.')}break;
 case 'review-again': case 'review-good': case 'review-easy': {
  if(!review?.revealed||review.index>=review.queue.length)break;
  const c=review.queue[review.index];
  reviews[cardKey(c)]=schedule(c,action.slice(7));
  if(!write(reviewKey,reviews))review.saveNotice='Browser storage is unavailable. Next review dates will not survive reload.';
  review.revealed=false;review.index++;review.updated++;render('heading');break;
 }
 case 'recall-start': recall={i:0,cards:shuffle(deck.cards).slice(0,8),draft:'',revealed:false,known:0};render('heading');break;
 case 'recall-reveal': if(recall){recall.revealed=true;render('recall-good');speak('Reference answer shown.')}break;
 case 'recall-good': case 'recall-missed':
  if(!recall?.revealed||recall.i>=recall.cards.length)break;
  if(action==='recall-good')recall.known++;
  recall.i++;recall.revealed=false;recall.draft='';render('heading');break;
 case 'delete-deck':
  if(deck.id!==example.id&&window.confirm('Delete “'+deck.name+'” and its review history from this browser?')){
   const keep=custom.filter(d=>d.id!==deck.id);
   if(!write(deckKey,keep)){speak('Could not delete the deck from browser storage.');break}
   custom=keep;
   for(const c of deck.cards)delete reviews[cardKey(c)];
   delete scores[deck.id];write(reviewKey,reviews);write(scoreKey,scores);
   if(editId===deck.id)editor(null,true);
   setDeck(example.id);deckSelect.focus();speak('Deck deleted.');
  }
  break;
 }
});
})();

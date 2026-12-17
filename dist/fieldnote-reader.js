/* The reader uses existing routes, task records, cards, clock and study log. */
(()=>{
'use strict';
const S=window.FieldnoteSyllabus,C=window.FieldnoteCourse;
const {read,write,settings,recent,route}=S;
const $=id=>document.getElementById(id);
const PREF='fieldnote-preferences-v2', PLAN='fieldnote-plan-v2', RUN='fieldnote-practice-v2', TASK='aster-tasks-v1', NEXT='fieldnote-diary-next-v1', DECK='aster-study-decks-v1', SRS='aster-srs-v1', LOG='aster-study-checkin-v1', ID='fieldnote-reading';
const el=(tag,txt='',cls='')=>{const n=document.createElement(tag);if(txt!=='')n.textContent=txt;if(cls)n.className=cls;return n};
const p=t=>el('p',t), sub=t=>el('p',t,'fn-meta'),title=t=>el('h2',t), head=t=>el('h3',t),line=()=>el('div','','fn-row');
const actions=(...kids)=>{const n=el('div','','fn-buttons');n.append(...kids);return n};
const button=(label,fn,primary=false)=>{const b=el('button',label,primary?'fn-solid':'');b.type='button';b.onclick=fn;return b};
const link=(key,label,primary=false)=>{const a=el('a',label||S.pages[key][0],primary?'fn-solid':'');a.href=S.pages[key][1];return a};
const field=(label,input)=>{const l=el('label',label);l.append(input);return l};
const input=(value='',type='text',max=160)=>{const i=el('input');i.type=type;i.value=value;i.maxLength=max;return i};
function select(options,initial,fn){
 const s=el('select');
 for(const [id,name] of options)s.add(new Option(name,id,false,initial===id));
 s.onchange=()=>fn?.(s.value);return s;
}
function more(label,...children){const d=el('details');d.append(el('summary',label),...children);return d}
function notify(text){
 let n=$('fn-notice');
 if(!n){n=el('div');n.id='fn-notice';n.setAttribute('role','status');document.body.append(n)}
 n.textContent=text;n.hidden=false;clearTimeout(notify.clock);notify.clock=setTimeout(()=>n.hidden=true,4200);
}
function put(k,v){if(write(k,v))return true;notify('Could not save. Check available storage before leaving.');return false}
const pref=patch=>put(PREF,{...settings(),...patch});
const rows=k=>{const v=read(k,[]);return Array.isArray(v)?v:[]};
const fmt=s=>s?new Date(s+'T12:00:00').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'Undated';
const when=d=>!d?'Undated':d<C.day()?'Overdue · '+fmt(d):d===C.day()?'Today':d===C.add(C.day(),1)?'Tomorrow':fmt(d);
const sessions=()=>rows(PLAN).filter(s=>s&&!s.done).sort((a,b)=>a.date.localeCompare(b.date));
const savedCards=()=>rows(DECK).find(d=>d.id===ID)?.cards||[];
const isDue=c=>!(read(SRS,{})[ID+':'+c.id]?.at>Date.now());
const openTasks=()=>rows(TASK).filter(t=>t&&!t.done).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'));
const notes=()=>read('aster-notebook-vault-v1')?null:read('aster-note');
const syllabus=()=>S.get();
let cache=null;
function material(){
 const s=syllabus(),note=notes(),body=note?.body||'';
 if(cache&&cache.text===s.text&&cache.body===body&&cache.name===s.name)return cache;
 const source=C.extract(s.text,s.name),extra=C.extract(body,note?.title||'Notebook');
 const cards=[...source.cards,...extra.cards.filter(c=>!source.cards.some(x=>x.id===c.id))];
 cache={text:s.text,name:s.name,body,cards,dates:C.deadlines(s.text),id:C.hash(s.text+'\n'+body),examples:source.examples.concat(extra.examples),objectives:source.objectives.concat(extra.objectives)};
 return cache;
}
function run(){const r=read(RUN);return r?.source===material().id&&Array.isArray(r.order)&&Array.isArray(r.answers)&&r.order.every(id=>material().cards.some(c=>c.id===id))?r:null}
function deckSave(q,a,origin){
 q=q.trim();a=a.trim();
 if(!q||!a||q.length>600||a.length>1800){notify('Add a question and answer within the character limits.');return false}
 const decks=rows(DECK),old=decks.find(d=>d.id===ID),cards=old?.cards||[];
 if(cards.some(c=>C.clean(c.q)===C.clean(q)&&C.clean(c.a)===C.clean(a))){notify('Already in your review deck.');return true}
 if(cards.length>=100||(!old&&decks.length>=30)){notify('Deck full. Your draft is still here.');return false}
 const card={id:C.hash(q+'\n'+a),q,a};
 if(origin)card.origin=origin;
 const deck={name:'Course review',id:ID,cards:[card,...cards]};
 if(!put(DECK,[...decks.filter(d=>d.id!==ID),deck]))return false;
 document.dispatchEvent(new Event('fieldnote-decks-change'));notify('Saved to Course review.');return true;
}
function cardEditor(c,after){
 const q=input(c.q||'','text',600),a=el('textarea');a.value=c.answer||'';a.maxLength=1800;a.rows=3;
 const save=button('Save a review card',()=>{
  if(!deckSave(q.value,a.value,c.origin||{label:c.label||'Manual card',excerpt:c.source||''}))return;
  save.textContent='Saved';save.disabled=true;after?.();
 });
 const edit=more('Edit card before saving',field('Question',q),field('Checked answer',a));
 const box=el('div','','fn-card-editor');box.append(edit,actions(save,link('reviews','Open review')));return box;
}
function receipt(item){
 if(!item||settings().quiet||!syllabus())return;
 $('fn-receipt')?.remove();
 const aside=el('aside','','fn-reader');aside.id='fn-receipt';aside.setAttribute('aria-label','Focus receipt');
 const next=sessions()[0]?.title||openTasks()[0]?.title||'Recall one key idea';
 const echo=el('div');echo.setAttribute('role','status');
 echo.append(sub('Focus receipt'),head(item.minutes+' min focused'));
 if(item.topic&&item.topic!=='Focus session')echo.append(p('Goal · '+item.topic));
 echo.append(p('Next · '+next));
 const close=button('Dismiss',()=>aside.remove());
 const q=input('','text',160),a=input('','text',600);
 const recall=more('Save a recall prompt',field('Question',q),field('Answer',a),button('Save for later',()=>{
  const list=rows('fieldnote-focus-recall-v1');
  if(!q.value.trim()||!a.value.trim()||list.length>=30){notify('Enter both fields and check you have space for a prompt.');return}
  if(put('fieldnote-focus-recall-v1',[...list,{id:crypto.randomUUID(),q:q.value.trim(),a:a.value.trim(),due:C.add(C.day(),1)}])){recall.remove();notify('Recall saved for tomorrow.')}
 }));
 aside.append(echo,recall,actions(close,link('planning','Edit next step')));document.body.append(aside);
}
document.addEventListener('fieldnote-study-log-change',e=>{if(e.detail?.focusId)receipt(e.detail);if(route()==='study-today')today()});
function prefs(){
 const out=$('fn-preferences');if(!out)return;
 const cfg=settings(),home=select([['adaptive','Today with Resume'],['today','Newspaper Today'],['desk','Interactive Desk'],['resume','Last workspace']],cfg.home||'adaptive',v=>pref({home:v}));
 const quiet=input('','checkbox');quiet.checked=!!cfg.quiet;quiet.onchange=()=>pref({quiet:quiet.checked});
 out.replaceChildren(actions(link('diary'),link('board'),link('lab'),link('backup-tools','Move my data'),link('motion')),more('Workspace preferences',field('Open Fieldnote to',home),field('Quiet Focus receipts',quiet),link('planning','Study availability')));
}
function today(){
 const out=$('fn-daily');if(!out||!syllabus())return;
 const now=C.day(),m=material(),tasks=openTasks(),daily=sessions(),last=recent(),logs=rows(LOG),todayLogs=logs.filter(x=>x.date===now);
 const cards=savedCards(),due=cards.filter(isDue),practice=run(),ready=!!practice&&!practice.finished;
 const other=rows('fieldnote-focus-recall-v1').filter(x=>x.due<=now).length;
 const legacy=Object.entries(read(SRS,{})).filter(([id,v])=>!id.startsWith(ID+':')&&!id.startsWith('mod1-psyc:seed')&&v?.at<=Date.now()).length;
 const next=C.recommend(tasks,read(NEXT,{}),now,due.length+other+legacy);
 const pending=m.dates.filter(x=>!rows(TASK).some(t=>t.id===x.id));
 const bar=el('div','','fn-datebar');
 const todayDate=new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
 bar.append(el('time',todayDate),el('span',m.name));
 const mast=el('h1','The Fieldnote Daily','fn-mast');mast.tabIndex=-1;
 const front=el('div','','fn-front'),story=el('article'),side=el('aside');
 let heading,reason,cta;
 if(next.task&&(!daily.length||daily[0].date>now||next.task.due&&next.task.due<=C.add(now,2)||next.why==='You pinned this')){
  heading=next.task.title;reason=next.why+(next.task.due?' · '+fmt(next.task.due):'');
  cta=button('Focus on this',()=>focusGoal(heading),true);
 }else if(next.review){
  heading='Bring it back to mind.';reason=(due.length+other+legacy)+' prompts ready to revisit.';
  cta=due.length?link('reviews','Review now',true):other?button('Resume recall',()=>openLog('focus-reviews'),true):link('study-drills','Study cards',true);
 }else if(daily.length&&daily[0].date<=now){
  heading=daily[0].title;reason='Planned session · '+daily[0].minutes+' min';cta=button('Start focus',()=>focusGoal(heading),true);
 }else if(pending.length){
  heading='Set your first deadlines.';reason=pending.length+' suggestions from your syllabus. Add only the ones you want.';cta=link('planning','Review deadlines',true);
 }else if(m.cards.length){
  heading=ready?'Pick up your practice.':'Test what you remember.';reason=ready?practice.answers.length+' answers saved. Your next question is ready.':m.cards.length+' questions drawn from your material.';cta=link('study-sprint',ready?'Resume practice':'Start quick practice',true);
 }else{
  heading='Start with one idea.';reason='No deadlines need attention. Add a definition to your notes to start practicing.';cta=link('notebook','Open Notes',true);
 }
 const kicker=sub('Next up');story.append(kicker,title(heading),p(reason),actions(cta,link('planning','Choose next')));
 side.append(sub('On the record'),head(todayLogs.reduce((n,x)=>n+x.minutes,0)+' min'),p('Focused today'),el('hr'),sub('Up next'));
 if(daily.length)side.append(p(daily[0].title+' · '+when(daily[0].date)),link('planning','Edit session'));
 else side.append(p('No sessions planned.'),link('planning','Plan a session'));
 front.append(story,side);
 const columns=el('div','','fn-columns'),dates=el('article'),practiceCol=el('article'),journal=el('article');
 dates.append(head('Deadlines'));
 const dated=tasks.filter(t=>t.due);
 for(const t of dated.slice(0,4)){const row=el('p',t.title);row.append(el('small',when(t.due),t.due<now?'fn-overdue':''));dates.append(row)}
 if(!dated.length)dates.append(p('No confirmed dates yet.'));
 dates.append(link('planning',pending.length?'Review suggestions':'Open planner'));
 practiceCol.append(head('Practice'),p(m.cards.length?m.cards.length+' source questions · '+due.length+' course cards due.':'Add notes with terms and explanations to make a quiz.'),link('study-sprint','Quick practice'),el('br'),link('guide','Study guide'));
 if(cards.length)practiceCol.append(el('br'),link('reviews','Review cards'));
 journal.append(head('Last session'));
 if(logs[0])journal.append(p(logs[0].topic+' · '+logs[0].minutes+' min'),sub(fmt(logs[0].date)),p(logs[0].next||logs[0].learned||''));
 else journal.append(p('Your study log will appear here after a Focus session or check-in.'));
 journal.append(button('Study check-in',()=>openLog('study-log')));
 columns.append(dates,practiceCol,journal);
 out.replaceChildren(mast,bar);
 if(settings().home!=='today'&&Object.hasOwn(S.pages,last)&&last!=='study-today'){
  const back=link(last,'Resume '+S.pages[last][0]);back.className='fn-resume-link';out.append(back);
 }
 out.append(front,columns);
}
function openLog(k){
 $('fn-log-tools').open=true;location.hash=k;
 requestAnimationFrame(()=>$ (k)?.scrollIntoView({block:'start'}));
}
function focusGoal(goal){
 const clock=read('aster-timer');
 if(clock?.paused||clock?.end>Date.now()){location.href='index.html#focus';return}
 try{localStorage.setItem('fieldnote-focus-goal-v1',goal.slice(0,120))}catch{notify('Goal could not be saved.');return}
 location.href='index.html#focus';
}
function scheduleForm(session={},done=()=>{},parent=null){
 const date=input(session.date||C.add(C.day(),1),'date'),titleField=input(session.title||'Recall two ideas from memory'),mins=input(session.minutes||settings().minutes||25,'number');
 date.required=true;mins.min=1;mins.max=240;mins.required=true;titleField.required=true;
 const lock=input('','checkbox');lock.checked=!!session.locked;
 const form=el('form','','fn-schedule');
 const submit=el('button',session.id?'Save changes':'Save session','fn-solid');submit.type='submit';
 form.append(field('What to work on',titleField),field('Date',date),field('Minutes',mins),field('Lock session',lock),submit);
 form.onsubmit=e=>{
  e.preventDefault();if(!titleField.value.trim()||!C.valid(date.value))return;
  const all=rows(PLAN);
  const s={...session,id:session.id||crypto.randomUUID(),title:titleField.value.trim(),date:date.value,minutes:Number(mins.value),locked:lock.checked,done:false};
  if(!session.id&&all.some(x=>x.title===s.title&&x.date===s.date&&!x.done)){notify('Already planned for that date.');return}
  if(!session.id&&all.length>=240){notify('Session list full. Finish or remove an old plan.');return}
  if(put(PLAN,[...all.filter(x=>x.id!==s.id),s])){notify('Next session saved.');if(parent)parent.remove();done(s)}
 };
 return form;
}
function plannerChoices(label,name,options,initial,change){
 const group=el('fieldset','','fn-planner-options');
 group.append(el('legend',label));
 for(const [id,text] of options){
  const i=input('','radio');i.name=name;i.value=id;i.checked=id===initial;
  i.addEventListener('change',()=>{if(i.checked)change(i.value)});
  group.append(field(text,i));
 }
 return group;
}
function planner(){
 const out=$('planning');if(!out||!syllabus())return;
 const m=material(),all=rows(TASK),tasks=openTasks(),cfg=settings(),pending=m.dates.filter(d=>!all.some(t=>t.id===d.id)),sched=sessions(),mode=cfg.mode||'adaptive';
 out.replaceChildren(sub('Planner · '+m.name),title('Make a plan.'));
 const panel=window.FieldnotePlannerPanel?.({tasks:all.filter(Boolean),sessions:sched,rows,read,put,taskKey:TASK,refresh:planner,notify,today:C.day(),valid:C.valid});
 if(panel)out.append(panel);
 out.append(head('Syllabus deadlines'),p('Only checked items are added. Edit a date or leave it blank for an undated task.'));
 const choices=[];
 for(const t of pending){
  const row=el('div','','fn-import'),check=input('','checkbox'),name=input(t.title,'text',140),date=input(t.due,'date');
  check.setAttribute('aria-label','Approve '+t.title);row.append(check,field('Task',name),field(t.reason,date),el('blockquote',t.raw));
  choices.push({check,name,date,t});out.append(row);
 }
 if(choices.length){
  out.append(actions(button('Approve selected',()=>{
   const list=choices.filter(x=>x.check.checked).map(({name,date,t})=>({...t,title:name.value,due:date.value}));
   if(!list.length){notify('Select at least one suggestion.');return}
   try{
    const current=rows(TASK),next=C.accept(current,list);
    if(put(TASK,next)){notify((next.length-current.length)+' added · duplicates skipped');planner()}
   }catch(e){notify(e.message)}
  },true),button('Clear selection',()=>choices.forEach(x=>x.check.checked=false)),link('study-sprint','Skip to practice'),link('study-today','Today')));
 }else out.append(p(m.dates.length?'All suggestions have been reviewed.':'No clear deadlines found. Add one yourself when you know the date.'),actions(link('outlineTasks','Add a task',true),link('study-today','Today')));
 if(tasks.length)out.append(head('Break work into study sessions'));
 for(const t of tasks){
  const state=read(NEXT,{}),row=line(),copy=el('div'),id='t:'+t.id,pinned=state.override===id;
  const source=m.dates.find(x=>x.id===t.id);
  copy.append(el('strong',t.title),sub(when(t.due)));if(source){const quote=el('blockquote',source.raw);quote.setAttribute('aria-label','Source from the syllabus');copy.append(quote)}
  const difficulty=plannerChoices('Difficulty for '+t.title,'difficulty-'+t.id,[['normal','Normal'],['hard','Hard'],['easy','Easy']],state.difficulty?.[t.id]||'normal',v=>{
   const pre=read(NEXT,{});put(NEXT,{...pre,difficulty:{...pre.difficulty,[t.id]:v}});
  });
  const plans=el('div');
  const act=actions(difficulty,button(pinned?'Unpin':'Make next',()=>{if(put(NEXT,{...read(NEXT,{}),override:pinned?null:id}))planner()}),button('Break into steps',()=>{
   if(plans.childElementCount){plans.replaceChildren();return}
   const weak=run()?.misses?.[0],term=m.cards.find(c=>c.id===weak)?.term;
   const drafts=C.propose(t,settings(),sessions(),C.day(),mode==='adaptive'?term:'');
   plans.append(p('Suggested steps only. Review each date and save the ones that fit.'));
   if(drafts.length<4)plans.append(p('There is limited time left. Adjust your availability or schedule a step manually.'));
   for(const draft of drafts)plans.append(scheduleForm(draft,s=>{notify('Saved '+s.title);planner()},null));
   if(!drafts.length)plans.append(scheduleForm({title:'Review · '+t.title},()=>planner()));
  }));
  row.append(copy,act);out.append(row,plans);
 }
 out.append(head('Study sessions'));
 const help=plannerChoices('Planning mode','fn-planning-mode',[['manual','Manual'],['assisted','Assisted'],['adaptive','Adaptive']],mode,v=>{if(pref({mode:v})){planner();document.querySelector('#planning input[name=fn-planning-mode]:checked')?.focus({preventScroll:true})}});
 const mins=input(cfg.minutes||25,'number');mins.min=5;mins.max=240;
 const days=el('fieldset');days.append(el('legend','Available days'));
 const ticks=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day,i)=>{const t=input('','checkbox');t.checked=cfg.days?.includes(i)??true;days.append(field(day,t));return t});
 const controls=el('section','','fn-planner-settings');controls.append(head('Availability & planning mode'),actions(help,field('Minutes per day',mins)),days,button('Save availability',()=>{
  const available=ticks.flatMap((t,i)=>t.checked?[i]:[]);
  if(!available.length||!Number.isInteger(+mins.value)||+mins.value<5||+mins.value>240){notify('Choose a day and 5–240 whole minutes.');return}
  if(pref({minutes:+mins.value,days:available})){planner();notify('Availability saved.')}
 }));
 out.append(controls,sub(mode==='adaptive'?'Adaptive · Proposals use available time, missed practice and deadlines. Locked sessions stay put.':mode==='assisted'?'Assisted · Get a suggested session based on deadlines.':'Manual · Choose every session yourself.'));
 const list=el('div');out.append(list);
 function renderSessions(){
  list.replaceChildren();
  for(const s of sessions()){
   const row=line(),info=el('div');info.append(el('strong',s.title),sub(when(s.date)+' · '+s.minutes+' min'+(s.locked?' · Locked':'')));
   const update=patch=>{if(put(PLAN,rows(PLAN).map(x=>x.id===s.id?{...x,...patch}:x)))planner()};
   row.append(info,actions(button('Edit',()=>row.replaceWith(scheduleForm(s,()=>planner()))),button(s.locked?'Unlock':'Lock',()=>update({locked:!s.locked})),button('Done',()=>update({done:true}))));
   list.append(row);
  }
 }
 renderSessions();
 const selected=C.recommend(tasks,read(NEXT,{})).task;
 if(mode!=='manual'){
  const missed=mode==='adaptive'&&sched.find(s=>!s.locked&&s.date<C.day());
  const weak=m.cards.find(c=>run()?.misses?.includes(c.id));
  const idea=missed||selected||{title:weak?'Retry '+weak.term:'Review two ideas',id:'general'};
  const slot=C.propose(idea,cfg,sched)[0];
  if(slot){
   const suggested={...(missed||{}),title:missed?missed.title:weak&&mode==='adaptive'?'Retry '+weak.term:slot.task==='general'?idea.title:slot.title,date:slot.date,minutes:slot.minutes};
   out.append(head(missed?'Reschedule a missed session':'Suggested session'),p('Check the details before saving to your local plan.'),scheduleForm(suggested,()=>planner()));
  }
 }
 out.append(head('Add a session'),scheduleForm({},()=>planner()));
}

function noMaterial(out){
 out.append(title('Bring in a few notes.'),p('A timetable can plan your week. To practice, add a few lines like “Term: explanation” to Notes. Protected notes stay private.'),actions(link('notebook','Add notes',true),link('planning','Plan deadlines')));
 const editor=cardEditor({});editor.querySelector('details').open=true;
 out.append(head('Or write your own card'),editor);
}
function guide(){
 const out=$('guide');if(!out||!syllabus())return;
 const m=material();
 out.replaceChildren(sub('Study guide · '+m.name),title('Ideas to remember.'),p('Built locally from the syllabus and unprotected Notes. Check each excerpt against its source. No AI grading.'));
 if(m.objectives.length){out.append(head('Objectives'));m.objectives.forEach(t=>out.append(p(t)))}
 if(!m.cards.length){noMaterial(out);return}
 out.append(actions(link('study-sprint','Start quick practice',true),link('reviews','Review saved cards'),link('notebook','Edit Notes')));
 if(!m.objectives.length)out.append(sub('Suggested objective · Explain each term in your own words.'));
 if(m.examples.length){out.append(head('Examples in the material'));m.examples.forEach(t=>out.append(p(t)))}
 if(m.cards.length>1){
  const [a,b]=m.cards;
  out.append(more('Tell two ideas apart',p('How is '+a.term+' different from '+b.term+'? Name the clue that separates them.'),el('blockquote',a.source),el('blockquote',b.source),link('study-today','Open study skills on Today')));
 }
 out.append(head('Core terms & questions'));
 for(const c of m.cards){
  const d=more(c.term,p(c.q),el('blockquote',c.source),sub(c.label),cardEditor(c));out.append(d);
 }
 out.append(more('Why recall before checking?',p('Try to retrieve an answer before looking. Revisit it on another day. The intervals here are adjustable suggestions.'),...[
  ['Research on retrieval practice','16507066'],['Research on distributed practice','16719566']
 ].map(([name,id])=>{const a=el('a',name);a.href='https://pubmed.ncbi.nlm.nih.gov/'+id+'/';a.target='_blank';a.rel='noopener noreferrer';return a})));
}
function reviews(){
 const out=$('reviews');if(!out)return;
 const cards=savedCards(),due=cards.filter(isDue);
 out.replaceChildren(sub('Course review'),title(due.length?due.length+' ready now.':'All caught up.'),actions(link('study-sprint','Practice'),link('study-drills','All decks'),link('planning','Plan next review')));
 if(!cards.length){out.append(p('No cards saved here yet. Save one after a question or add your own.'),cardEditor({}));return}
 for(const c of [...due,...cards.filter(c=>!isDue(c))]){
  const k=ID+':'+c.id,prior=read(SRS,{})[k],days=Math.min(60,Math.max(2,(prior?.days||1)*2));
  const row=el('article','','fn-review');
  function reschedule(n){const date=C.add(C.day(),n);if(put(SRS,{...read(SRS,{}),[k]:{at:+new Date(date+'T00:00:00'),days:n}})){reviews();notify('Next review · '+fmt(date));document.dispatchEvent(new Event('fieldnote-decks-change'))}}
  row.append(sub(isDue(c)?'Due now':'Next · '+fmt(C.day(new Date(prior.at)))),head(c.q));
  const reveal=more('Reveal answer',p(c.a),actions(button('Again tomorrow',()=>reschedule(1)),button('Remembered · '+days+' days',()=>reschedule(days),true)));
  if(c.origin){reveal.append(sub(c.origin.label),el('blockquote',c.origin.excerpt));if(c.origin.label==='Notebook')reveal.append(link('notebook','Open source note'))}
  row.append(reveal,button('Postpone one day',()=>reschedule(1)));out.append(row);
 }
}
const modes=[['adaptive','Adaptive'],['tutor','Tutor'],['recall','Flashcards'],['written','Short answer'],['exam','Mock exam']];
let clock;
function practice(){
 const out=$('fn-quiz');if(!out||!syllabus())return;
 clearInterval(clock);
 const m=material(),cards=m.cards;
 out.replaceChildren(sub('Practice · '+m.name));
 if(!cards.length){noMaterial(out);return}
 const byId=id=>cards.find(c=>c.id===id);
 const prior=run();
 function begin(mode='adaptive',retry=null){
  const ids=retry||cards.map(c=>c.id);
  const order=ids.slice(0,mode==='adaptive'?4:20);
  const r={source:m.id,mode,order,answers:[],at:0,misses:[],retry:!!retry,finished:false,deadline:mode==='exam'?Date.now()+order.length*60000:0};
  if(put(RUN,r))practice();
 }
 if(!prior){begin();return}
 const state=prior;
 const persist=()=>{if(put(RUN,state))practice()};
 const mode=state.mode,exam=mode==='exam';
 const nav=el('div','','fn-modes');nav.setAttribute('role','group');nav.setAttribute('aria-label','Practice mode');
 for(const [key,name] of modes){
  const b=button(name,()=>{
   if(key===mode)return;
   if(!state.finished&&(state.answers.length||state.draft)&&!confirm('Switch mode and start a new round? Your saved review cards and plans will stay.'))return;
   begin(key);
  });b.setAttribute('aria-pressed',String(key===mode));nav.append(b);
 }
 out.append(nav);
 const queue=state.order,correct=state.answers.filter(a=>a.right).length;
 const feedback=(c,response)=>{
  const section=el('div','','fn-feedback');
  const reverse=!!state.retry,solution=reverse?c.term:c.answer;
  section.append(sub(response.self?'Self-check':'Source check'),head(response.right?'That fits.':'Worth another look.'));
  if(!response.right){
   const wrong=byId(response.choice);
   section.append(p('Your answer · '+(response.text||'Skipped')));
   if(wrong) section.append(p('That answer belongs to '+wrong.term+'. '+wrong.source));
   else section.append(p('Compare your wording with the highlighted idea. Which part was missing?'));
  }
  section.append(p('Expected · '+solution),el('blockquote',c.source),sub(c.label));
  if(!response.right) section.append(p('Try explaining why “'+c.term+'” fits this excerpt before you move on.'));
  section.append(cardEditor(c));return section;
 };
 if(state.finished){
  out.append(title(correct+' of '+state.answers.length+' recalled.'),p(state.answers.length+' attempted · '+(queue.length-state.answers.length)+' unanswered'+(state.answers.some(a=>a.self)?' · Includes self-checks':'')));
  const missing=[...new Set(state.misses.concat(queue.slice(state.answers.length)))];
  const next=missing.length?'Retry '+byId(missing[0]).term:'Recall '+byId(queue[0]).term+' without notes';
  out.append(actions(missing.length?button('Retry misses',()=>begin('tutor',missing),true):button('Practice again',()=>begin(mode),true),link('reviews','Review cards'),link('guide','Study guide')));
  out.append(head('Plan my next review'),scheduleForm({title:next},s=>{notify('Planned for '+fmt(s.date));location.hash='planning'}));
  if(mode==='adaptive')out.append(p(missing.length?'Try a reversed question for each missed idea, then test yourself under time.':'Ready for a timed round?'),button('Start mock exam',()=>begin('exam')));
  for(const a of state.answers){const c=byId(a.id);out.append(more((a.right?'Recalled · ':'Missed · ')+c.term,feedback(c,a)))}
  return;
 }
 const i=state.at,c=byId(queue[i]);
 if(!c){state.finished=true;persist();return}
 const advance=()=>{state.at++;delete state.draft;delete state.revealed;if(state.at>=queue.length)state.finished=true;persist()};
 const answer=(right,text,choice='',self=false)=>{
  if(state.answers[i])return;
  state.answers.push({id:c.id,right,text,choice,self});
  if(!right&&!state.misses.includes(c.id))state.misses.push(c.id);
  if(exam)advance();else persist();
 };
 const bar=line(),counter=sub((state.retry?'Retry':'Question')+' '+(i+1)+' of '+queue.length);
 bar.append(counter,link('guide','Study guide'),link('reviews','Saved cards'));
 out.append(bar);
 const progress=el('progress');progress.max=queue.length;progress.value=i;progress.setAttribute('aria-label','Questions completed');out.append(progress);
 if(exam){
  const time=el('output');time.setAttribute('role','timer');bar.append(time);
  function tick(){
   const left=Math.max(0,Math.ceil((state.deadline-Date.now())/1000));
   time.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
   if(!left){clearInterval(clock);state.finished=true;persist()}
  }
  if(state.deadline<=Date.now()){state.finished=true;persist();return}
  clock=setInterval(tick,500);tick();
 }
 const reverse=state.retry;
 const question=title(reverse?'Which term fits “'+c.answer+'”?':c.q);question.tabIndex=-1;out.append(question);
 const response=state.answers[i];
 if(response){
  out.append(feedback(c,response),actions(button(i+1===queue.length?'Finish & plan':'Next question',advance,true),button('Finish now',()=>{state.finished=true;persist()})));
 }else if(mode==='written'||mode==='recall'||cards.length<2){
  const answerField=el('textarea');answerField.rows=3;answerField.maxLength=1200;answerField.value=state.draft||'';
  answerField.oninput=()=>{state.draft=answerField.value;put(RUN,state)};
  if(mode!=='recall')out.append(field(exam?'Type the exact term':'Your answer · self-check',answerField));
  else out.append(p('Say the answer to yourself before you turn the card over.'));
  if(exam){
   question.textContent='Name the term for “'+c.answer+'”.';
   out.append(button('Submit answer',()=>answer(C.clean(answerField.value)===C.clean(c.term),answerField.value),true));
  }else if(state.revealed){
   answerField.readOnly=true;
   out.append(el('blockquote',c.source),sub('Check your own answer against the source.'),actions(button('I missed it',()=>answer(false,answerField.value,'',true)),button('I got it',()=>answer(true,answerField.value,'',true),true)));
  }else out.append(button('Reveal answer',()=>{state.revealed=true;persist()},true));
 }else{
  const options=[c,...cards.filter(x=>x.id!==c.id&&C.clean(x.answer)!==C.clean(c.answer)&&C.clean(x.term)!==C.clean(c.term)).slice(0,3)];
  const spot=parseInt(C.hash(c.id+i).slice(0,4),36)%options.length;options.splice(spot,0,options.shift());
  const group=el('div','','fn-options');
  options.forEach((item,j)=>{
   const label=reverse?item.term:item.answer;
   const opt=button('',()=>answer(item.id===c.id,label,item.id));
   opt.append(el('span',String.fromCharCode(65+j)),el('span',label));group.append(opt);
  });
  out.append(group);
  if(!exam)out.append(sub(mode==='adaptive'?'Quick diagnostic · Review missed ideas before a timed round.':'Tutor · Compare each answer with your source.'));
 }
 if(!response){
  out.append(actions(button('Skip',()=>answer(false,'')),button('Finish early',()=>{state.finished=true;persist()})));
 }
 out.append(more('How this works',p('Questions and answer choices come from your own text. Flashcards and written responses use honest self-checks. A mock exam allows one minute per question and shows feedback at the end. No AI or upload required.')));
}
function noteCard(){
 const body=$('noteBody'),text=body.value.slice(body.selectionStart,body.selectionEnd).trim();
 if(!text||body.disabled){notify('Select a line in your note first.');return}
 const d=el('dialog','','fn-reader fn-card-dialog');
 const c=C.extract(text,'Notebook').cards[0];
 const q=input(c?.q||'','text',600),a=el('textarea');a.maxLength=1800;a.rows=4;a.value=(c?.answer||text).slice(0,1800);
 d.append(head('Review this note'),p('The question and answer are stored outside the protected notebook.'),field('Question',q),field('Answer',a),actions(button('Save a review card',()=>{
  if(deckSave(q.value,a.value,{label:'Notebook',excerpt:read('aster-notebook-vault-v1')?'Protected selection':text.slice(0,650)}))d.close();
 },true),button('Cancel',()=>d.close())));
 document.body.append(d);d.onclose=()=>d.remove();d.showModal();
}
if($('fn-note-card'))$('fn-note-card').onclick=noteCard;
const quiet=$('fn-quiet');
if(quiet){quiet.checked=!!settings().quiet;quiet.onchange=()=>{pref({quiet:quiet.checked});if(quiet.checked)$('fn-receipt')?.remove()}}
function render(){
 clearInterval(clock);
 if(!syllabus())return;
 switch(route()){
  case 'study-today':today();break;
  case 'study-sprint':practice();break;
  case 'planning':planner();break;
  case 'reviews':reviews();break;
  case 'guide':guide();break;
  case 'focus-reviews':case 'study-log':case 'today-share':case 'study-strategy-title':if($('fn-log-tools')){$('fn-log-tools').open=true;today()}break;
  case 'tools':case '':prefs();break;
 }
}
window.addEventListener('hashchange',render);
window.addEventListener('pageshow',render);
window.addEventListener('storage',e=>{if(route()==='study-today')today();if(e.key===PREF&&quiet)quiet.checked=!!settings().quiet});
document.addEventListener('fieldnote-syllabus-change',render);
render();
})();

'use strict';
(() => {
const get=id=>document.getElementById(id), host=get('cornell'), cue=get('cn-cues'), notes=get('cn-notes'), summary=get('cn-summary');
if(!host||!cue||!notes||!summary||get('cornell-coach'))return;
const make=(tag,text,style)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(style)n.className=style;return n};
const button=(label,f,primary=false)=>{const b=make('button',label,primary?'cnp-primary':null);b.type='button';b.addEventListener('click',f);return b};
const row=(...nodes)=>{const n=make('div',undefined,'cnp-actions');n.append(...nodes);return n};
const heading=text=>{const n=make('h4',text);n.tabIndex=-1;return n};
const reference=(text,url)=>{const a=make('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const panel=make('section',undefined,'cnp-panel'), title=make('h3','Recall Coach'), tally=make('p'), body=make('div'), status=make('p',undefined,'cnp-sr');
panel.id='cornell-coach';title.id='cornell-coach-title';panel.setAttribute('aria-labelledby',title.id);
status.setAttribute('role','status');status.setAttribute('aria-atomic','true');
tally.className='cnp-count';tally.hidden=true;
const evidence=make('details',undefined,'cnp-evidence');
evidence.append(make('summary','Why this works'),make('p','Cornell notes separate cues, notes, and a summary. Bring the answer to mind before reopening the notes, then revisit missed cues on another day instead of cramming.'));
const sources=make('ul');
for(const [label,url] of [
 ['Harvard Academic Resource Center: Note-taking','https://academicresourcecenter.harvard.edu/2023/10/02/note-taking/'],
 ['Harvard Academic Resource Center: Effective learning','https://academicresourcecenter.harvard.edu/2023/09/27/effective-learning/'],
 ['Roediger & Karpicke: Retrieval practice experiment','https://pubmed.ncbi.nlm.nih.gov/16507066/'],
 ['Cepeda and colleagues: Spaced practice research review','https://pubmed.ncbi.nlm.nih.gov/16719566/']
]){const li=make('li');li.append(reference(label,url));sources.append(li)}
evidence.append(sources);panel.append(title,tally,body,status,evidence);host.append(panel);
const example=[
 {q:'What is the independent variable in an experiment comparing two study methods?',a:'The study method assigned by the experimenter.'},
 {q:'If sleep and test scores are correlated, why can’t we conclude that sleep caused the difference?',a:'Another factor could affect both, or the evidence may not establish the direction of influence.'},
 {q:'In your own words, what is a confound?',a:'A factor that varies with the independent variable and offers another explanation for the result.'}
];
let round=null;
function parse(value){
 const set=new Set(),items=[];
 for(const line of String(value).split(/\r?\n/)){
  const cleaned=line.replace(/^\s*(?:[-*•]\s+|\d+[.)]\s+)/,'').trim();if(!cleaned)continue;
  const cut=cleaned.indexOf('|');const q=(cut<0?cleaned:cleaned.slice(0,cut)).trim();
  if(!q||set.has(q.toLowerCase()))continue;
  set.add(q.toLowerCase());items.push({q,a:cut<0?'':cleaned.slice(cut+1).trim()});
 }
 return items;
}
function showItems(nodes,focus){
 body.replaceChildren(...nodes);
 if(focus)body.querySelector(focus)?.focus();
}
function speak(text){status.textContent=text}
function updateReadiness(){
 if(round)return;
 const count=parse(cue.value).length;
 tally.hidden=false;
 tally.textContent=(count?count+' '+(count===1?'cue':'cues')+' ready':'No cues yet')+' · '+(notes.value.trim()?'notes ready':'no notes yet')+' · '+(summary.value.trim()?'summary ready':'no summary yet');
}
function overview(focus=false){
 round=null;host.classList.remove('cnp-running');
 const main=button('Practice my cues',()=>{
  const items=parse(cue.value);
  if(!items.length){speak('Add at least one question in Questions and cues.');cue.focus();return}
  start(items.slice(0,30),[notes.value.trim(),summary.value.trim()].filter(Boolean).join('\n\nSummary: '),false,items.length);
 },true);
 showItems([make('p','Put one question per line in Questions and cues. For a cue-specific answer, write Question | Expected answer. Otherwise, compare your recall with your notes.'),row(main,button('Try a psychology example',()=>start(example,'',true,example.length)))],focus?'button':null);
 updateReadiness();
}
function start(items,backup,demo,originalLength){
 round={items:[...items],backup,demo,originalLength,cursor:0,response:'',revealed:false,marks:[]};
 host.classList.add('cnp-running');tally.hidden=true;showCue();speak('Recall round started. Notes hidden.');
}
function showCue(){
 const r=round, item=r.items[r.cursor];
 if(!item){complete();return}
 const h=heading(item.q), total=r.items.length;
 const count=make('p','Cue '+(r.cursor+1)+' of '+total,'cnp-count');
 const meter=make('progress');meter.max=total;meter.value=r.cursor;meter.setAttribute('aria-label','Cues completed');
 const input=make('textarea');input.id='cnp-response';input.rows=3;input.maxLength=4000;input.value=r.response;input.readOnly=r.revealed;input.placeholder='Write it from memory, or answer aloud.';
 const label=make('label','Your answer (optional)');label.htmlFor=input.id;
 input.addEventListener('input',()=>{if(round)round.response=input.value});
 const nodes=[count,meter,h,label,input];
 if(!r.revealed){
  const reveal=button('Reveal reference',()=>{r.revealed=true;showCue();speak('Reference shown. Compare it with your answer.');body.querySelector('.cnp-reference')?.focus()},true);
  nodes.push(row(reveal,button('Skip for now',()=>grade(false)),button('Exit practice',()=>overview(true))));
 }else{
  const ref=make('div',undefined,'cnp-reference');ref.tabIndex=-1;
  ref.append(make('strong',item.a?'Expected answer':r.backup?'Your notes and summary':'No reference saved for this cue'),make('p',item.a||r.backup||'Compare your answer with the textbook or source before you mark it.'));
  nodes.push(ref,row(button('I recalled it',()=>grade(true),true),button('Needs another pass',()=>grade(false)),button('Exit practice',()=>overview(true))));
 }
 if(r.originalLength>30&&r.cursor===0)nodes.push(make('p','This round covers the first 30 cues.','cnp-count'));
 showItems(nodes,'h4');
}
function grade(sure){
 if(!round||round.cursor>=round.items.length)return;
 round.marks.push(sure);round.cursor++;round.revealed=false;round.response='';showCue();
}
function complete(){
 const r=round, total=r.items.length, confident=r.marks.filter(Boolean).length;
 const missed=r.items.filter((_,i)=>!r.marks[i]);
 const display=heading('Round complete');
 const progress=make('progress');progress.value=total;progress.max=total;progress.setAttribute('aria-label','All cues completed');
 const actions=row(button('Return to notes',()=>overview(true)),button('Review all cues again',()=>start(r.items,r.backup,r.demo,r.originalLength)));
 if(missed.length)actions.prepend(button('Retry '+missed.length+' missed '+(missed.length===1?'cue':'cues'),()=>start(missed,r.backup,r.demo,missed.length),true));
 showItems([display,progress,make('p',confident+' of '+total+' recalled confidently. This is your own rating, not an AI grade.'),make('p',missed.length?'Revisit the missed cues tomorrow, then try them again later this week.':'Try another closed-notes pass on a later day to check what stuck.'),actions],'h4');speak('Round complete. '+confident+' of '+total+' recalled confidently.');
}
for(const field of [cue,notes,summary])field.addEventListener('input',updateReadiness);
overview();
})();

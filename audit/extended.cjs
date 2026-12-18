const {chromium}=require('playwright-core'),fs=require('node:fs');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true}),base='http://127.0.0.1:8251/';
console.log('Chrome',b.version())
for(const width of [1440,390]){
const options={viewport:{width,height:width===390?844:900},hasTouch:width===390,reducedMotion:width===390?'reduce':'no-preference',timezoneId:'America/New_York'};
const fresh=async()=>{let p=await b.newPage(options); p.setDefaultTimeout(2200);p.setDefaultNavigationTimeout(12000);await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());p.on('pageerror',e=>console.log('JS error',e.message.slice(0,100)));return p}
for(const test of []){
let p=await fresh();await p.goto(base+'preview-tests.html?case='+test+'&width='+width);
await p.locator('pre').filter({hasText:/PASS |FAIL /}).waitFor({timeout:32000}).catch(()=>{});
let report=await p.locator('pre').textContent();fs.writeFileSync('evidence/'+test+width+'.txt',report);console.log(width,test,report.split('\n').slice(-2).join(' '));await p.context().close()
}
const p=await fresh(),L=s=>p.locator(s).first(),click=s=>L(s).click(),txt=t=>p.getByText(t,{exact:true}).filter({visible:true}).first().click();
const visit=async path=>{await p.goto(base+path);await p.waitForTimeout(420)};
const report=async name=>{
let data=await p.evaluate(()=>{
let a=[...document.querySelectorAll('button,a,input,select,textarea,summary')].filter(e=>e.checkVisibility()&&e.getBoundingClientRect().width>0&&!e.closest('[inert]')&&(!document.querySelector('dialog:modal')||e.closest('dialog:modal')));
let n=e=>(e.innerText||e.getAttribute('aria-label')||e.placeholder||e.id||e.tagName).trim().slice(0,32);
return {w:document.documentElement.scrollWidth,selects:a.filter(e=>e.tagName=='SELECT').map(n),small:a.filter(e=>e.offsetHeight<24||e.offsetWidth<24).length,unnamed:a.filter(e=>!e.textContent.trim()&&!e.labels?.length&&!e.title&&!e.ariaLabel&&!e.getAttribute('aria-labelledby')&&!e.querySelector('img[alt]')).map(n),actions:a.map(n),text:document.body.innerText.slice(0,3000),load:Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd),resources:performance.getEntriesByType('resource').length}
});fs.writeFileSync('evidence/'+name+width+'.json',JSON.stringify(data,null,2));console.log('INFO',width,name,data.w,data.small,data.selects.join(','),data.unnamed.slice(0,3),data.load,data.actions.slice(10,20).join('|'),data.text.replace(/\s+/g,' ').slice(0,190));
await p.screenshot({path:'evidence/'+name+width+'.png',timeout:4500})
}
async function attempt(name,f){try{await f()}catch(e){console.log('ISSUE',width,name,e.message.slice(0,175))}}
await visit('index.html');await report('setup');await click('#syllabus-paste');await L('#syllabus-text').fill('Learning & Memory. Quiz 1: Jan 14, 2027. Reflection: Jan 22, 2027. Midterm next Tuesday. Final: date TBD. Retrieval practice means trying to recall information before checking it. Rereading means looking at the notes again. Spaced practice means revisiting material across sessions.');await click('#syllabus-write .fn-solid');await report('starter');
await attempt('approve',async()=>{await txt('Plan deadlines');await click('.fn-import input[type=checkbox]');await txt('Approve selected')});
const routes={today:'study.html#study-today',practice:'study.html#study-sprint',review:'study.html#reviews',plan:'study.html#planning',guide:'study.html#guide',home:'index.html#diary',notes:'index.html#notebook',desk:'index.html#desk',focus:'index.html#focus',search:'index.html#lab',check:'index.html#check',grade:'study.html#grade-lab',cards:'study.html#study-drills',exam:'study.html#exam-prep',board:'whiteboard.html',motion:'motion-studio.html'};
p.on('dialog',d=>d.accept());
const probe=async(name,f)=>attempt(name,async()=>{await f();console.log('PROBE',width,name,'complete')});
await probe('keyboard',async()=>{await visit(routes.notes);const seq=[];for(let i=0;i<50;i++){await p.keyboard.press('Tab');let x=await p.evaluate(()=>document.activeElement.id||document.activeElement.innerText?.slice(0,12));seq.push(x);if(x==='noteBody')break}console.log('KEYS',width,seq.join('|').slice(0,450))});
await probe('history',async()=>{await visit(routes.today);await p.getByRole('link',{name:'Practice',exact:true}).first().click();console.log('HISTORY',p.url());await p.goBack();console.log('BACK',p.url());await p.goForward();console.log('FORWARD',p.url())});
await probe('modes',async()=>{await visit(routes.practice);
for(const mode of ['Flashcards','Short answer','Mock exam']){
await clickMode(mode);
async function clickMode(m){await p.locator('.fn-modes button').filter({hasText:m}).click()}
if(mode==='Mock exam'){for(let i=0;i<3;i++)await click('.fn-options button');await report('mock');break}
if(mode==='Short answer'){await L('#fn-quiz textarea').fill('Think without looking.');await p.reload();console.log('DRAFT',await L('#fn-quiz textarea').inputValue())}
await txt('Reveal answer');await txt('I missed it');await report(mode.replace(' ',''))
}});
await probe('widgets',async()=>{for(const path of [routes.home,routes.desk,routes.today]){await visit(path);if(await L('.fn-widget-head button').isVisible())break}
await txt('Choose widgets');for(const label of ['Sticky Notes','Goal Map'])await p.getByLabel(label,{exact:true}).check();
await txt('New sticky');await L('.fn-sticky-paper textarea').fill('Recall 3 ideas');await click('.fn-sticky-colors button[data-color=pink]');await p.reload();await report('widgets');console.log('WIDGET',await p.evaluate(()=>localStorage.getItem('fieldnote.diary.widgets.v1')?.slice(0,250)))});
await probe('grade',async()=>{await visit(routes.grade);await click('#gl-plain-example');await click('#gl-plain-review');await report('previewGrade')});
await probe('backup',async()=>{await visit('index.html#backup-tools');await report('backup');await click('#backup-download');console.log('BACKUP',await L('#backup-status').innerText())});
for(const path of ['study.html#tools','index.html#outlineTasks','index.html#lab','study.html#study-sprint','index.html#focus'])await probe(path,async()=>{await visit(path);console.log('PATH',width,path,p.url(),await p.evaluate(()=>[...document.querySelectorAll('button,a')].filter(e=>e.checkVisibility()&&e.offsetWidth>0).map(e=>e.innerText).slice(0,42).join('|').slice(0,460)))});

await p.context().close()
}
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
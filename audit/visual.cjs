const {chromium}=require('playwright-core'),fs=require('node:fs');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true}),base='http://127.0.0.1:8251/';
console.log('Chrome',b.version())
for(const width of [1440,390]){
const options={viewport:{width,height:width===390?844:900},hasTouch:width===390,reducedMotion:width===390?'reduce':'no-preference',timezoneId:'America/New_York'};
const fresh=async()=>{let p=await b.newPage(options); p.setDefaultTimeout(2200);await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());p.on('pageerror',e=>console.log('JS error',e.message.slice(0,100)));return p}
for(const test of []){
let p=await fresh();await p.goto(base+'preview-tests.html?case='+test+'&width='+width);
await p.locator('pre').filter({hasText:/PASS |FAIL /}).waitFor({timeout:32000}).catch(()=>{});
let report=await p.locator('pre').textContent();fs.writeFileSync('evidence/'+test+width+'.txt',report);console.log(width,test,report.split('\n').slice(-2).join(' '));await attempt('offline',async()=>{await visit(routes.today);await p.context().setOffline(true);await p.reload({timeout:4500});console.log('OFFLINE',await p.title())});await p.context().close()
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
for(const [name,path] of Object.entries(routes))await attempt(name,async()=>{
if(!['today','practice','plan','home','desk','focus','search','check','motion'].includes(name))continue;await visit(path);await report(name);if(['search','check','motion','focus'].includes(name))console.log('DETAIL',width,name,(await L('body').innerText()).replace(/\s+/g,' ').slice(0,510));
if(name==='practice'){await p.locator('.fn-options button').filter({hasText:'looking at the notes'}).first().click();await report('mistake');await txt('Save a review card');await txt('Open review');await report('handoff');await p.waitForTimeout(330);console.log('SPOILER',width,await L('#reviews').innerText(),await p.locator('#reviews details[open]').count());await report('beforeReveal');await txt('Reveal answer');await report('answer');await txt('Again tomorrow');await report('afterReview')}
if(name==='notes'){await p.keyboard.press('Tab');console.log('TAB',await p.evaluate(()=>document.activeElement.outerHTML.slice(0,130)))}
if(await L('.fn-capture-form').isVisible()){await L('.fn-capture-form input:not([type=date])').fill('Vocabulary practice');await L('.fn-capture-form input[type=date]').fill('2027-01-09');await click('.fn-capture-form button');await visit(routes.plan);console.log('CAPTURE',await p.evaluate(()=>localStorage.getItem('aster-tasks-v1')?.slice(0,380)))}
});
await p.context().close()
}
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
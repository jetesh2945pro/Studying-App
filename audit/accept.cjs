const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
const b=await chromium.launch({channel:'chrome'}),host='http://127.0.0.1:8251/',course={name:'Fictional course',text:'Quiz: 2027-01-14. Test: 2027-02-30. Recall means remembering without hints. Spacing means separating sessions in time. Practice means doing sample exercises.',addedAt:1};
let failures=0;
for(const width of [390,1440]){
const fresh=async()=>{const ctx=await b.newContext({viewport:{width,height:width===390?844:900},timezoneId:width===390?'America/Los_Angeles':'Asia/Kolkata',reducedMotion:width===390?'reduce':'no-preference'});const p=await ctx.newPage();p.setDefaultTimeout(4500);await p.route('**/*',r=>r.request().url().startsWith(host)||r.request().url().startsWith('http://127.0.0.1:8252/')||r.request().url().startsWith('http://127.0.0.1:8253/')||r.request().url().startsWith('http://127.0.0.1:8255/')||r.request().url().startsWith('file:')?r.continue():r.abort());p.on('pageerror',e=>console.log('JS error',e.message.slice(0,140)));return p};
async function test(name,fn){
const p=await fresh(),go=async url=>{await p.goto(host+url);await p.waitForTimeout(350)},get=k=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k),seed=async(data={})=>{await go('index.html');await p.evaluate(obj=>{for(const [k,v] of Object.entries(obj))localStorage.setItem(k,JSON.stringify(v))},{'fieldnote-syllabus-v1':course,...data});await p.goto('about:blank')},L=s=>p.locator(s).first(),click=s=>L(s).click(),txt=t=>p.getByText(t,{exact:true}).filter({visible:true}).first().click();
try{await fn({p,go,get,seed,L,click,txt});console.log('TEST PASS',width,name)}
catch(e){console.log('TEST FAIL',width,name,e.message.slice(0,350),e.stack.split('\n').find(x=>x.includes('accept.cjs')));failures++;await p.screenshot({path:'evidence/fail-'+name+width+'.png'}).catch(()=>{})}finally{await p.context().close()}}
await test('portable',async({p,txt,click,L})=>{
await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('Fieldnote-Graphite.html')).href);
await click('#syllabus-paste');await L('#syllabus-text').fill(course.text);await click('#syllabus-write .fn-solid');await txt('Start quick practice');await L('.fn-options button').waitFor();await txt('Today');await L('#fn-daily .fn-mast').waitFor();await click('#fn-daily .j-build');await txt('Start this plan');await txt('Open Notes →');await L('#noteBody').waitFor();await click('.fn-brand');await click('#fn-resume');await L('#noteBody').waitFor();await click('.j-return');await txt('Finish step');await p.keyboard.press('Escape');await txt('Workspace');await L('#diary-open-globe').click();await L('.fn-globe-dialog canvas').waitFor()
});
await test('recovery',async({p,go,seed,L,click,get,txt})=>{
const task='aster-tasks-v1',widgets='fieldnote.diary.widgets.v1',grades='aster-grade-lab-v1',notes='aster-note';
const shelf=[{id:14,kind:'source',title:'Fictional test source',summary:'An excerpt.'}],plan={id:'one',steps:['Write'],done:[false],scope:'15 min',goal:'Test plan'};
const data={[task]:[{id:'un',title:'Undated',due:'',done:false}],[notes]:{title:'My notes',body:'Earlier version'},[widgets]:{notes:[{id:'blue',text:'Review terms',color:'blue'}],goal:'Mastery',pinned:['notes'],areas:[],sent:[]},[grades]:{course:'Fiction',categories:[{name:'Tests',id:'t',weight:100}],rows:[]},'prism-plan':plan,'prism-shelf':shelf};
await seed(data);await go('index.html#backup-tools');
const download=p.waitForEvent('download',{timeout:9000}).catch(()=>null);await click('#backup-download');console.log('CHECK backup',await L('#backup-status').innerText());const raw=fs.readFileSync(await (await download).path(),'utf8');const obj=JSON.parse(raw);for(const k of Object.keys(data))assert.deepEqual(obj.data[k],data[k]);
await p.evaluate(({task,notes})=>{localStorage.setItem(task,JSON.stringify([{id:'current',title:'Existing',due:'2026-02-01',done:true}]));localStorage.setItem(notes,JSON.stringify({title:'Newer',body:'Keep me'}))},{task,notes});
const preview=async text=>{await L('#backup-paste').fill(text);await click('#backup-preview')};
await preview('{"format":"fieldnote-study-backup"}');assert(await L('#backup-restore').isHidden());await preview(raw);await txt('Open recovery workspace');await click('.fn-recovery button');await click('#backup-restore');await p.waitForTimeout(850);
assert.equal((await get(task)).length,2);assert.equal((await get(notes)).body,'Keep me');assert.equal((await get('fn-copies-v3'))[0].value.body,'Earlier version');
await go('index.html#backup-tools');await preview(raw);if(await L('#backup-restore').isVisible()){await click('#backup-restore');await p.waitForTimeout(900)}
assert.equal((await get(task)).length,2);assert.equal((await get('fn-copies-v3')).length,1);await go('index.html#saved-tool');await p.getByText('Fictional test source',{exact:false}).first().waitFor()
});
await test('schedule',async({p,go,get,seed,L,click,txt})=>{
const locked={id:'fixed',date:'2020-01-03',minutes:20,title:'Locked work',locked:true,done:false};
await seed({'fieldnote-plan-v2':[locked,{...locked,id:'missed',title:'Catch up',locked:false}]});await go('study.html#planning');
assert.deepEqual(await p.locator('.fn-import input[type=date]').evaluateAll(a=>a.map(x=>x.value)),['2027-01-14','']);
await click('.week-plan button');assert.equal((await get('fieldnote-plan-v2')).length,2);await txt('Approve selected sessions');
const sessions=await get('fieldnote-plan-v2');assert.deepEqual(sessions[0],locked);assert.notEqual(sessions[1].date,locked.date);
await go('index.html#diary');
for(let i=0;i<2;i++){await L('.fn-capture-form input:not([type=date])').fill('Chapter 3');await L('.fn-capture-form input[type=date]').fill('2026-03-08');await click('.fn-capture-form button')}
assert.equal((await get('aster-tasks-v1')).length,1);await go('study.html#planning');
assert.match(await L('.fn-reminders-list').innerText(),/Mar 8, 2026/);
await click('.fn-reminder-label');assert((await get('aster-tasks-v1'))[0].done);assert(JSON.stringify(await get('fieldnote-diary-done-v1')).includes('Chapter 3'));await txt('Completed');await click('.fn-reminder-label');assert(!(await get('aster-tasks-v1'))[0].done);assert(!JSON.stringify(await get('fieldnote-diary-done-v1')).includes('Chapter 3'))
});
await test('learn',async({p,go,seed,L,click,txt,get})=>{
await seed();await go('study.html#study-sprint');await txt('Short answer');await L('#fn-quiz textarea').fill('Keep this thought');await go('study.html#study-today');await click('.daily-resume .fn-solid');await L('#fn-quiz textarea').waitFor();assert.equal(await L('#fn-quiz textarea').inputValue(),'Keep this thought');
await txt('Reveal answer');await txt('I missed it');await txt('Review mistakes →');await L('.fn-review').waitFor();assert.doesNotMatch(await L('.fn-review').innerText(),/without hints/);await txt('Reveal answer');assert.match(await L('.fn-review').innerText(),/without hints/);await txt('Again tomorrow');await txt('Plan next review');await click('#reviews .fn-schedule button');await L('.fn-planner-panel').waitFor();assert((await get('fieldnote-plan-v2'))[0].title.startsWith('Retry'));await p.keyboard.press('Control+k');await p.getByRole('button',{name:'Pin Whiteboard',exact:true}).click();await p.keyboard.press('Escape');await p.reload();await L('.jump-pins a').waitFor();await click('.jump-pins a');await L('.wb-header').waitFor()
});
await test('check-and-clock',async({p,go,seed,get,click,L})=>{
await seed();await go('index.html#check');await L('#checkBody').fill('I definately want this  to work , without a rewrite.');await click('#runCheck');assert.match(await L('#fixedText').inputValue(),/definitely/);
await go('index.html#focus');await click('#start');await click('#start');const t=await get('aster-timer');assert(t.paused);await p.reload();await click('#start');assert.equal((await get('aster-timer')).sessionId,t.sessionId);
const second=await p.context().newPage();await second.goto(host+'study.html#study-today');await second.bringToFront();await second.waitForTimeout(500);assert.equal(await second.evaluate(()=>JSON.parse(localStorage.getItem('aster-timer')).sessionId),t.sessionId);
await p.bringToFront();await click('#resetTimer');assert(!(await get('aster-timer')).end);await second.close()
});
await test('offline',async({p,go,seed,L,txt,click})=>{
await seed();await go('study.html#study-today');await p.context().setOffline(true);await p.getByRole('link',{name:'Practice',exact:true}).first().click();await L('.fn-options button').waitFor();await click('.fn-options button');await L('.fn-feedback').waitFor();await p.context().setOffline(false)
});
await test('research',async({p,go,seed,click,L,get})=>{
 await seed();await go('index.html#lab');await L('#query').fill('fictional learning');await click('#run');
 await p.getByText(/No results in this view/).first().waitFor();
 await p.route(/wikipedia[.]org[/]/,r=>r.fulfill({json:{query:{pages:[{pageid:12,title:'Mock learning source',extract:'A fictional excerpt.'}]}}}));
 await L('#query').fill('fictional learning again');await click('#run');await click('#results [data-book]');await go('index.html#saved-tool');assert.equal((await get('prism-shelf'))[0].title,'Mock learning source');await p.getByText('Mock learning source',{exact:true}).first().waitFor()
});
await test('continuous-day',async({p,go,click,L,txt,get})=>{
 await go('index.html');await click('#syllabus-paste');
 await L('#syllabus-text').fill('Learning and memory.\nQuiz Alpha: 2027-03-18.\nExam Beta: 2027-03-18.\nLab: 2027-04-02.\nReflection due TBD.\nRecall means remembering without hints.\nSpacing means separating sessions in time.\nPractice means doing sample exercises.');
 await click('#syllabus-write .fn-solid');await txt('Plan deadlines');
 await L('.fn-import').waitFor();for(const box of await p.locator('.fn-import input[type=checkbox]').all())await box.check();
 await txt('Approve selected');const all=await get('aster-tasks-v1');assert(all.length>=3);
 const groups=p.locator('.fn-planner-options').filter({hasText:'Difficulty for'});
 await groups.filter({hasText:'Quiz Alpha'}).getByLabel('Easy',{exact:true}).check();await groups.filter({hasText:'Exam Beta'}).getByLabel('Hard',{exact:true}).check();
 await click('.fn-navlinks [data-fn-route=study-today]:visible');assert.match(await L('.fn-front h2').innerText(),/Exam Beta/);
 await txt('Focus on this');await click('#start');assert.match((await get('aster-timer')).goal,/Exam Beta/);
 await click('#start');await click('.fn-navlinks [data-fn-route=study-sprint]:visible');await txt('Short answer');await L('#fn-quiz textarea').fill('Incorrect');await txt('Reveal answer');await txt('I missed it');await txt('Forgot a detail');await txt('Review mistakes →');await txt('Reveal answer');await txt('Again tomorrow');await txt('Plan next review');await click('#reviews .fn-schedule button');await L('.fn-planner-panel').waitFor();
 assert((await get('fieldnote-plan-v2')).some(x=>x.title.startsWith('Retry')));
 await click('.fn-reminder-label');await go('index.html#diary');await L('#diary-next-title').waitFor();assert(JSON.stringify(await get('fieldnote-diary-done-v1')).includes('id'));
 await click('.fn-navlinks [data-fn-route=study-today]:visible');await click('.daily-resume .fn-solid');await L('#start').waitFor();assert((await get('aster-timer')).paused);await click('#resetTimer')
});
await test('cancel-import',async({p,go,click,L,get})=>{
 await go('index.html');
 await p.route('**/pdfjs/**',async r=>{await new Promise(resolve=>setTimeout(resolve,800));await r.abort().catch(()=>{})});
 await L('#syllabus-file').setInputFiles({name:'delay.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.5')});
 await click('#syllabus-cancel-file');await click('#syllabus-paste');await L('#syllabus-text').fill(course.text);await click('#syllabus-write .fn-solid');await p.waitForTimeout(850);
 assert.equal((await get('fieldnote-syllabus-v1')).text,course.text);assert.doesNotMatch(await L('#syllabus-status').innerText(),/lacks the optional/);
});
await test('pdf-failure',async({p,go,L})=>{
await go('index.html');await p.route('**/pdfjs/**',r=>r.abort());await L('#syllabus-file').setInputFiles({name:'failed.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.5')});await p.getByText(/lacks the optional PDF/).first().waitFor()
});
await test('workspace-settings',async({p,go,seed,L,click,get})=>{
 await seed();await go('study.html#tools');assert.equal(await p.locator('#fn-preferences').count(),0);
 assert.equal(await p.locator('#tools .fn-tool-group').first().locator('small').count(),9);await p.getByRole('searchbox',{name:'Search study tools'}).fill('Whiteboard');assert.equal(await p.locator('#tools .fn-tool-group li:visible').count(),1);await p.getByRole('searchbox',{name:'Search study tools'}).fill('');
 await click('.sa-settings-open');await p.getByRole('dialog',{name:'Settings'}).getByRole('button',{name:'Workspace',exact:true}).click();
 await p.getByRole('button',{name:/Today \+ resume last activity/}).click();
 assert.equal((await get('fieldnote-preferences-v2')).home,'adaptive');
 await p.getByRole('button',{name:/Reopen last workspace/}).click();assert.equal((await get('fieldnote-preferences-v2')).home,'resume');
 await p.getByRole('button',{name:'Close',exact:true}).last().click();
});
await test('layout',async({go,seed,p,L,click,get})=>{
 await seed();
 for(const url of ['study.html#study-today','study.html#study-sprint','study.html#reviews','study.html#planning','index.html#check','index.html#desk','motion-studio.html']){
  await go(url);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),url+' width');
  assert.equal(await p.locator('select:visible').count(),0,url+' dropdowns');
  if(url==='index.html#desk'){
    await L('.fn-object .fn-open').waitFor();
    assert.equal(await p.locator('.fn-grip,.sa-dock-move').count(),0);
    const object=L('.fn-object-0');
    assert.equal(await object.locator('.fn-object-resize').count(),4);
    assert.equal(await p.locator('.fn-mat-resize').count(),4);
    const corner=object.locator('.fn-corner-se'),rotate=object.locator('.fn-object-rotate');
    await corner.focus();await corner.press('ArrowRight');
    assert.equal((await get('fieldnote-desk-object-sizes-v1'))[0],105);
    await rotate.focus();await rotate.press('ArrowRight');
    assert.equal((await get('fieldnote-desk-rotation-v1'))[0],15);
    await p.reload();await rotate.waitFor();assert.equal(await object.evaluate(e=>e.style.getPropertyValue('--object-angle')),'15deg');
    await rotate.focus();await rotate.press('Home');
    assert.equal(await object.evaluate(e=>e.style.getPropertyValue('--object-angle')),'0deg');
    await L('.fn-reset').click();await L('.fn-object .fn-open').waitFor();

    const pile=L('.fn-object-2 .fn-open');assert.equal(await pile.innerText(),'Study pile');assert(await pile.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    assert(await p.evaluate(()=>[...document.querySelectorAll('.fn-object .fn-open,.fn-object .fn-grip')].every(a=>{const r=a.getBoundingClientRect();const n=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.top>innerHeight||r.bottom>innerHeight||!!(n&&a.contains(n))})), 'Desk controls')
  }
 }
});
for(const version of ['migration','graphite-transfer'])await test(version,async({p,go,click,L,get,seed})=>{
const old=version==='migration'?'http://127.0.0.1:8252/':'http://127.0.0.1:8253/';
await p.goto(old+'index.html');
await p.evaluate(c=>{localStorage.setItem('fieldnote-syllabus-v1',JSON.stringify(c));localStorage.setItem('aster-tasks-v1',JSON.stringify([{id:'prev',title:'Draft',due:'2026-12-20',done:false}]))},course);await p.goto('about:blank');
await p.goto(old+'index.html#notebook');await L('#noteTitle').fill('Earlier Graphite');await L('#noteBody').fill('Practice long division.');await p.waitForTimeout(750);
await p.goto(old+'index.html#backup-tools');let dl=p.waitForEvent('download',{timeout:9000}).catch(()=>null);await click('#backup-download');const raw=fs.readFileSync(await (await dl).path(),'utf8');await go('index.html');
await p.getByText('Restore a backup',{exact:true}).click();await L('#backup-paste').fill(raw);await click('#backup-preview');await click('#backup-restore');await p.waitForTimeout(900);
assert.equal((await get('aster-note')).body,'Practice long division.');assert.equal((await get('aster-tasks-v1'))[0].due,'2026-12-20');
await go('index.html#notebook');assert.equal(await L('#noteTitle').inputValue(),'Earlier Graphite')
});
await test('midnight',async({p,go,seed,get,click,L})=>{
 await seed();await p.clock.setFixedTime(new Date(width===390?'2027-01-01T07:59:58Z':'2026-12-31T18:29:58Z'));
 await go('study.html#planning');
 await L('#fn-reminder-input').fill('Midnight test');await L('.fn-reminder-form input[type=date]').fill('2027-01-01');await click('.fn-reminder-form button');
 assert.equal((await get('aster-tasks-v1'))[0].due,'2027-01-01');
 await p.clock.setFixedTime(new Date(width===390?'2027-01-01T08:00:02Z':'2026-12-31T18:30:02Z'));
 await p.reload();await click('.fn-reminder-label');assert((await get('fieldnote-diary-done-v1'))['2027-01-01']);assert.equal((await get('aster-tasks-v1'))[0].due,'2027-01-01')
});
await test('footer and boards',async({p,go,seed,L})=>{
 await seed();await go('study.html#study-today');assert.equal(await p.locator('#fn-wispr-footer').count(),0);
 assert.equal(await p.locator('.sa-status-board').count(),4);
 for(const b of await p.locator('.sa-status-board').all())assert(await b.getAttribute('aria-label'))
});
await test('performance',async({p,go,seed,L})=>{
await p.addInitScript(()=>{
  const m=window.fieldMetrics={lcp:0,cls:0};
  new PerformanceObserver(list=>{for(const e of list.getEntries())m.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});
  new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)m.cls+=e.value}).observe({type:'layout-shift',buffered:true});
 });
for(const origin of ['http://127.0.0.1:8255/',host]){
 await p.goto(origin+'index.html');await p.evaluate(c=>localStorage.setItem('fieldnote-syllabus-v1',JSON.stringify(c)),course);
 const timings=[],metrics=[];
 for(let i=0;i<7;i++){
  await p.goto('about:blank');await p.goto(origin+'study.html#study-today');await L('#fn-daily .fn-mast').waitFor();
  await p.waitForTimeout(450);
  if(i)metrics.push(await p.evaluate(()=>[Math.round(window.fieldMetrics.lcp),+window.fieldMetrics.cls.toFixed(4),performance.getEntriesByType('resource').length,Math.round(performance.memory.usedJSHeapSize/1024)]));
  const result=await p.evaluate(async()=>{let load=performance.getEntriesByType('navigation')[0].loadEventEnd;
   const a=[...document.querySelectorAll('.fn-navlinks [data-fn-route="study-sprint"]')].find(x=>x.offsetWidth);const t=performance.now();a.click();
   for(let i=0;i<120;i++){await new Promise(requestAnimationFrame);if(document.querySelector('.fn-options button')?.offsetWidth)break}
   return [Math.round(load),Math.round(performance.now()-t),!!document.querySelector('.fn-options button')?.offsetWidth]});
  assert(result[2]);if(i)timings.push(result.slice(0,2))
 }
 console.log('METRICS',width,origin===host?'new':'old',JSON.stringify(metrics));
 console.log('PERF',width,origin===host?'new':'old',JSON.stringify(timings))
}
});
await test('pdf',async({p,go,L,get})=>{
 function pdf(text){
 let buf='%PDF-1.4\n',offsets=[],stream='BT /F1 13 Tf 30 690 Td ('+text+') Tj ET';
 for(const obj of ['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count 1 /Kids [3 0 R] >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream']){offsets.push(buf.length);buf+=offsets.length+' 0 obj\n'+obj+'\nendobj\n'}
 return Buffer.from(buf+'xref\n0 6\n0000000000 65535 f \n'+offsets.map(i=>String(i).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+buf.length+'\n%%EOF')
 }
 await go('index.html');const send=text=>L('#syllabus-file').setInputFiles({name:'demo.pdf',mimeType:'application/pdf',buffer:pdf(text)});
 await send('');await p.getByText(/scan needs text recognition/).first().waitFor();assert(!await get('fieldnote-syllabus-v1'));
 await send('Learning and memory. Quiz due 2027-01-03.');await L('#syllabus-actions .fn-solid').waitFor();assert.match((await get('fieldnote-syllabus-v1')).text,/Learning and memory/)
});
}
await b.close();if(failures)process.exitCode=1
})().catch(e=>{console.error(e);process.exit(1)})
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 let failed=0;
 for(const width of [1440,390,320]){
  const origin='http://127.0.0.1:8251/';
  const p=await browser.newPage({viewport:{width,height:width===1440?900:844},hasTouch:width<500,reducedMotion:width===390?'reduce':'no-preference',timezoneId:'America/New_York'});
  p.setDefaultTimeout(3500);
  p.on('pageerror',e=>{console.log('JS error',e.message);failed++});
  await p.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  const go=path=>p.goto(origin+path), L=s=>p.locator(s).first(), click=s=>L(s).click(), txt=t=>p.getByText(t,{exact:true}).filter({visible:true}).first().click();
  const read=k=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),k);
  async function test(name,fn){
   try{await fn();console.log('JOURNAL',width,'PASS',name)}
   catch(e){console.log('TEST FAIL',width,name,e.stack.slice(0,1400));failed++;await p.screenshot({path:'evidence/problem'+name+width+'.png'}).catch(()=>{});await p.keyboard.press('Escape')}
  }
  await go('index.html');
  await p.evaluate(()=>{
   const data={'fieldnote-syllabus-v1':{name:'Learning & memory',addedAt:1,text:'Retrieval means remembering without hints. Spacing means separating sessions in time. Rehearsal means repeating something to keep it active.'},'aster-tasks-v1':[{title:'Prepare for the memory quiz',due:'2025-10-20',done:false,id:'test'},{title:'Outline lab report',id:'lab',due:'',done:false}],'aster-note':{title:'Storms',body:'Cirrus observations'}};
   for(const [k,v] of Object.entries(data))localStorage.setItem(k,JSON.stringify(v))
  });
  const daily='study.html#study-today';
  await test('time-plan',async()=>{
   await go(daily);await click('#fn-daily .j-build');await txt('30 min');
   assert.equal(await L('.j-budget').innerText(),'30 min');
   assert.equal(await L('.j-target').inputValue(),'Prepare for the memory quiz');
   await txt('Outline lab report');await click('.j-move');await txt('Start this plan');
   await p.reload();await click('#fn-daily .j-build');assert.match(await L('.j-sheet').innerText(),/Outline lab report/);
   await txt('Finish step');await txt('Undo step');await txt('Finish step');
   await p.screenshot({path:'evidence/session'+width+'.png'});await p.keyboard.press('Escape');
   assert.equal((await read('fn-session-v1')).at,1)
  });
  await test('capture-edit-search',async()=>{
   await go(daily);await click('#fn-daily .j-add');await L('#j-what').fill('Sketch heat map');await L('#j-date').fill('2027-03-14');await txt('Save reminder');
   await click('.j-sheet .j-go');await click('[aria-label="Edit Sketch heat map"]');await L('.j-edit input[type=date]').fill('2027-03-15');await txt('Save edit');
   assert.equal((await read('aster-tasks-v1')).find(x=>x.title==='Sketch heat map').due,'2027-03-15');
   await p.keyboard.press('Control+k');await L('.jump-palette input').fill('Cirrus');await L('.jump-items a').click();await L('#noteBody').waitFor();assert.equal(await L('#noteBody').inputValue(),'Cirrus observations')
  });
  await test('mistake-undo',async()=>{
   await go('study.html#study-sprint');await txt('Short answer');await L('#fn-quiz textarea').fill('No idea');await txt('Reveal answer');await txt('I missed it');await txt('Mixed concepts');await txt('Review mistakes →');await txt('Reveal answer');await txt('Again tomorrow');await txt('Undo rating');assert.equal((await read('fn-progress-v3'))[0].attempts,1);assert.equal((await read('fn-progress-v3'))[0].cause,'Mixed concepts')
  });
  await test('workspace',async()=>{
   await go(daily);await txt('Workspace');await L('#diary-open-globe').waitFor();await click('#desk .j-add');await p.keyboard.press('Escape');await p.goBack();await L('#fn-daily .j-build').waitFor();
   for(const path of [daily,'index.html#diary','index.html#desk','study.html#planning','index.html#focus','index.html#notebook','study.html#reviews','study.html#study-sprint','whiteboard.html','motion-studio.html']){
    await go(path);await p.waitForTimeout(320);
    const metrics=await p.evaluate(()=>[document.documentElement.scrollWidth,[...document.querySelectorAll('select')].filter(s=>s.offsetWidth).length,!![...document.querySelectorAll('a')].find(a=>a.textContent==='Workspace'&&a.offsetWidth)]);
    console.log('LAYOUT',width,path,metrics.join(','));
    if(width===390)console.log('TARGETS',path,await p.evaluate(()=>[...document.querySelectorAll('a,button,input,summary')].filter(x=>x.offsetWidth&&x.checkVisibility()&&(x.offsetWidth<24||x.offsetHeight<24)).map(x=>(x.id||x.className||x.textContent||x.type).toString().trim().slice(0,25)+':'+x.offsetWidth+'x'+x.offsetHeight).join('|').slice(0,250)));assert.deepEqual(metrics,[width,0,true],path)
   }
  });
  await test('cycle-and-log',async()=>{
   await go('index.html#focus');
   await click('.j-break [value="10"]');await click('[data-min="15"]');await click('[data-study-switch]');
   assert.equal((await read('aster-timer')).min,15);
   await click('[data-study-switch]');const pause=await read('fieldnote-study-mode-v1');
   assert(Math.abs(pause.deadline-await p.evaluate(()=>Date.now())-600000)<5000);
   await click('#resetTimer');
   await p.evaluate(()=>localStorage.setItem('aster-study-checkin-v1',JSON.stringify([{topic:'Thermal maps',minutes:8,date:'2026-12-01',learned:'',next:'',focusId:'sample-id'}])));
   await go(daily);await txt('Edit entry');await L('.j-sheet input[type=number]').fill('12');await txt('Save correction');
   assert.equal((await read('aster-study-checkin-v1'))[0].minutes,12)
  });
  await test('transfer',async()=>{
   await go('index.html#backup-tools');
   const dl=p.waitForEvent('download',{timeout:4000}).catch(()=>null);
   await click('#backup-download');
   const file=await dl;assert(file,await L('#backup-status').innerText());
   const raw=require('fs').readFileSync(await file.path(),'utf8'),data=JSON.parse(raw).data;
   const keys=['fn-session-v1','fn-progress-v3','fieldnote-preferences-v2','aster-study-checkin-v1','aster-note','aster-tasks-v1'];
   for(const k of keys)assert(data[k],k);
   const dest=await browser.newPage({viewport:{width,height:844}});
   dest.setDefaultTimeout(4000);await dest.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
   await dest.goto(origin+'index.html');
   await dest.getByText('Restore a backup',{exact:true}).click();
   await dest.locator('#backup-paste').fill(raw);await dest.locator('#backup-preview').click();await dest.locator('#backup-restore').click();await dest.waitForTimeout(950);
   for(const k of keys)assert.deepEqual(await dest.evaluate(key=>JSON.parse(localStorage.getItem(key)),k),data[k],k);
   await dest.goto(origin+daily);await dest.locator('#fn-daily .j-build').click();assert.match(await dest.locator('.j-body').innerText(),/STEP 2/);
   await dest.context().close()
  });
  await test('grade-and-stickies',async()=>{
   await go('study.html#grade-lab');await L('#gl-plain').fill('Memory quiz 17/20');await click('#gl-plain-review');await click('#gl-plain-add');
   await p.waitForTimeout(550);assert.match(await L('#gl-current').innerText(),/85/);await p.reload();assert.match(await L('#gl-current').innerText(),/85/);
   await go('index.html#diary');await txt('Choose widgets');await p.getByLabel('Sticky Notes',{exact:true}).check();
   await txt('New sticky');await L('.fn-sticky-paper textarea').fill('Return to spacing');await click('.fn-sticky-colors button[data-color=pink]');await txt('Taller');await p.reload();
   const note=(await read('fieldnote.diary.widgets.v1')).notes[0];assert.equal(note.color,'pink');assert.equal(note.height,228);assert.equal(note.text,'Return to spacing')
  });
  await test('follow-through',async()=>{
   await go(daily);await click('#fn-daily .j-build');
   for(let i=0;i<6&&!await L('.j-sheet .fn-schedule').isVisible();i++)await txt('Finish step');
   await L('.j-sheet .fn-schedule input[type=text]').fill('Try recall without hints');await click('.j-sheet .fn-schedule button');
   assert((await read('fieldnote-plan-v2')).some(t=>t.title==='Try recall without hints'));await txt('Finish step');await txt('View Plan');await L('.fn-planner-panel').waitFor()
  });
  await test('local-search',async()=>{
   await go(daily);await p.evaluate(()=>localStorage.setItem('fieldnote.whiteboard.v1',JSON.stringify({id:'a',boards:[{id:'a',title:'Thermodynamics',objects:[]}]})));
   await click('.jump-key');await L('.jump-palette input').fill('Thermodyn');assert.match(await L('.jump-items a').innerText(),/Thermodynamics/);await p.keyboard.press('Escape');
   await p.evaluate(()=>localStorage.setItem('aster-notebook-vault-v1','{}'));
   await click('.jump-key');await L('.jump-palette input').fill('Cirrus');assert.equal(await p.locator('.jump-items a').count(),0);await p.keyboard.press('Escape')
  });
  await p.context().close()
 }
 await browser.close();if(failed)process.exitCode=1
})().catch(e=>{console.error(e);process.exit(1)})
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),host='http://127.0.0.1:8251/',key='aster-coach-schedule-v1';
 let failures=0;
 for(const width of [390,1440,320,1280,1920]){
 const ctx=await b.newContext({viewport:{width,height:width<500?844:900},hasTouch:width<500,timezoneId:'America/New_York',reducedMotion:'reduce'});
 await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:825')||r.request().url().startsWith('file:')?r.continue():r.abort());
 const p=await ctx.newPage();p.setDefaultTimeout(3500);p.on('pageerror',e=>{failures++;console.log('JS error',e.message)});
 const L=s=>p.locator(s).first(),click=s=>L(s).click(),txt=t=>p.getByText(t,{exact:true}).filter({visible:true}).first().click(),go=async(path,base=host)=>{await p.goto(base+path);await p.waitForTimeout(280)},get=k=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k),snap=name=>p.screenshot({path:'evidence/'+name+width+'.png'});
 const test=async(name,fn)=>{try{await fn();console.log('RC PASS',width,name)}catch(e){failures++;console.log('RC FAIL',width,name,e.stack.slice(0,1100));await snap('error'+name);await p.keyboard.press('Escape')}};
 await go('index.html');await p.evaluate(()=>localStorage.setItem('fieldnote-syllabus-v1',JSON.stringify({name:'Memory',text:'Recall means remembering without hints. Repetition means practicing repeatedly.',addedAt:1})));await p.goto('about:blank');
 await test('navigation polish',async()=>{
  await go('study.html#study-today');
  await p.getByRole('button',{name:'Expand Today newspaper'}).click();assert(await L('#study-today').evaluate(e=>e.classList.contains('sa-paper-expanded')));
  await p.getByRole('button',{name:'Resize Today newspaper with arrow keys or drag'}).press('ArrowDown');assert.equal(await L('#study-today').evaluate(e=>e.style.getPropertyValue('--sa-paper-extra')),'60px');
  await p.getByRole('button',{name:'Resize Today newspaper with arrow keys or drag'}).press('Home');
  const nav=p.getByRole('navigation',{name:'Main'}), find=p.getByRole('button',{name:'Search',exact:true});
  assert.equal(await nav.getByRole('link',{name:'Home',exact:true}).count(),0);
  for(const name of ['Today','Practice','Review','Plan','Notes','Workspace','Focus','Tools']){
   const a=nav.getByRole('link',{name,exact:true});assert(await a.isVisible());
   assert.equal(await a.evaluate(e=>getComputedStyle(e).textDecorationLine),'none');
   assert.equal(await a.evaluate(e=>getComputedStyle(e).borderTopStyle),'none')
  }
  const size=await find.boundingBox();assert(size.width>=108&&size.height>=44&&size.x+size.width<=width+1);
  await find.click();await p.getByRole('searchbox',{name:'Search your Study App'}).fill('practice');
  assert(await L('.jump-items').getByText('Practice',{exact:true}).isVisible());await p.keyboard.press('Escape');
  await nav.getByRole('link',{name:'Practice',exact:true}).click();await p.waitForURL('**/study.html#study-sprint');
  await nav.getByRole('link',{name:'Study App Home'}).click();await p.waitForURL('**/index.html#diary');
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 });
 await test('appearance and branding',async()=>{
  await go('study.html#study-today');assert.match(await p.title(),/Study App/);
  assert.equal(await p.locator('#fn-wispr-footer').count(),0);
  assert.equal(await p.locator('.sa-status-board').count(),4);
  assert.equal(await p.locator('.fn-nav [data-syllabus-open]:visible').count(),0);assert.equal(await p.locator('.sa-logo svg').count(),1);assert(await p.getByRole('switch',{name:'Study mode'}).isVisible());
  const trigger=p.getByRole('button',{name:'Settings',exact:true});await trigger.click();
  const settings=p.getByRole('dialog',{name:'Settings'});await settings.waitFor();assert.equal(await trigger.locator('svg').count(),1);await settings.getByRole('button',{name:'Study',exact:true}).click();
  await settings.getByRole('group',{name:'Default study plan'}).getByRole('button',{name:'45 min',exact:true}).click();await settings.getByRole('group',{name:'Break duration'}).getByRole('button',{name:'10 min',exact:true}).click();assert.equal((await get('fieldnote-preferences-v2')).minutes,45);assert.equal((await get('fieldnote-preferences-v2')).breakMinutes,10);
  await settings.getByRole('button',{name:'Appearance',exact:true}).click();await settings.getByRole('button',{name:'Glacier',exact:true}).click();
  await settings.getByRole('button',{name:'Mint',exact:true}).click();
  assert.equal(await settings.getByRole('button',{name:'Mint',exact:true}).getAttribute('aria-pressed'),'true');
  await settings.getByRole('button',{name:'Close',exact:true}).click();await p.reload();
  assert.equal(await p.locator('html').getAttribute('data-sa-theme'),'glacier');
  assert.equal(await p.locator('.sa-logo').evaluate(x=>getComputedStyle(x).backgroundColor),'rgb(145, 219, 189)');
  await trigger.click();await settings.getByRole('button',{name:'Appearance',exact:true}).click();await settings.getByRole('button',{name:'Reset appearance'}).click();await settings.getByRole('button',{name:'Study',exact:true}).click();await settings.getByRole('group',{name:'Default study plan'}).getByRole('button',{name:'30 min',exact:true}).click();await settings.getByRole('group',{name:'Break duration'}).getByRole('button',{name:'5 min',exact:true}).click();await settings.getByRole('button',{name:'Shortcuts',exact:true}).click();assert(await settings.getByText('Alt + Shift + R',{exact:true}).isVisible());await settings.getByRole('button',{name:'Close',exact:true}).click();await trigger.press('Alt+Shift+r');await p.waitForURL('**/study.html#reviews');
 });
 await test('focus, break and index card',async()=>{
  await go('index.html#focus');assert.equal(await p.locator('#fn-quiet').count(),0);assert.equal(await p.locator('.sa-hidden-focus-extras:visible').count(),0);
  const slider=p.getByRole('slider',{name:'Focus duration minutes'});await slider.focus();await p.keyboard.press('Home');await p.keyboard.press('ArrowRight');assert.equal((await get('aster-timer')).min,2);
  const start=p.getByRole('button',{name:'Start break',exact:true});await start.click();assert.equal(await p.locator('.sa-break-clock').getAttribute('data-active'),'true');
  await p.getByRole('button',{name:'End break',exact:true}).click();assert.equal(await p.locator('.sa-break-clock').getAttribute('data-active'),'false');
  await p.getByRole('button',{name:'25 min',exact:true}).first().click();
  await go('study.html#study-sprint');await p.getByRole('button',{name:'Short answer',exact:true}).click();await p.locator('.sa-answer-card textarea').fill('Remembering without looking.');
  await p.getByRole('button',{name:'Reveal answer',exact:true}).click();assert.equal(await p.locator('.sa-answer-card textarea').inputValue(),'Remembering without looking.');
  assert(await p.locator('.sa-answer-back blockquote').isVisible());await p.evaluate(()=>localStorage.removeItem('fieldnote-practice-v2'))
 });
 await test('resume',async()=>{
 await go('index.html#notebook');await p.getByRole('button',{name:'Expand Notebook'}).click();assert(await L('#notebook').evaluate(e=>e.classList.contains('sa-paper-expanded')));await p.getByRole('button',{name:'Restore Notebook'}).click();await p.getByRole('button',{name:'Bullet list',exact:true}).waitFor();const note='Memory 🧠 · hello 分析\n'.repeat(140);
 await L('#noteBody').fill(note);await p.waitForTimeout(650);
 await click('.fn-brand');await L('#fn-resume').waitFor();await p.waitForTimeout(450);const card=L('#fn-resume');
 assert.match(await card.innerText(),/Continue Notebook/);const r=await card.boundingBox();console.log('DIM',width,JSON.stringify(r));assert(r.width>=Math.min(300,width-72)&&r.height>=58);
 await snap('resume');await card.focus();assert(await card.evaluate(x=>getComputedStyle(x).outlineStyle!=='none'));
 await p.keyboard.press('Enter');await L('#noteBody').waitFor();assert.equal(await L('#noteBody').inputValue(),note);
 assert.equal(new URL(p.url()).hash,'#notebook');await p.waitForLoadState('load');await click('.fn-brand');await p.waitForURL('**/index.html#diary');await card.click({position:{x:r.width-9,y:12}});await L('#noteBody').waitFor();await p.reload();assert.equal(await L('#noteBody').inputValue(),note);
 await go('index.html#focus');await p.waitForFunction(()=>localStorage.getItem('fieldnote-recent-tool-v1')==='focus');await click('.fn-brand');await p.waitForURL('**/index.html#diary');await card.filter({hasText:'Continue Focus'}).waitFor();assert.match(await card.innerText(),/Focus/);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 });
 if(width===1440)await test('direct desk handles',async()=>{
  await go('index.html#desk');const opener=p.getByRole('button',{name:'Open the desk',exact:true});if(await opener.isVisible())await opener.click();const object=p.locator('.fn-object-0 .fn-open');await object.waitFor();
  const before=await object.boundingBox();await p.mouse.move(before.x+before.width/2,before.y+before.height/2);await p.mouse.down();await p.mouse.move(before.x+before.width/2+35,before.y+before.height/2+25,{steps:6});await p.mouse.up();
  const after=await object.boundingBox();assert(after.x>before.x+5||after.y>before.y+5);assert.equal(new URL(p.url()).hash,'#desk');
  const resize=p.locator('.fn-object-0 .fn-corner-se');await resize.focus();await p.keyboard.press('ArrowRight');assert((await get('fieldnote-desk-object-sizes-v1'))[0]>100);
  const rotate=p.locator('.fn-object-0 .fn-object-rotate');await rotate.focus();const h=await rotate.boundingBox(),o=await object.boundingBox();
  await p.mouse.move(h.x+h.width/2,h.y+h.height/2);await p.mouse.down();await p.mouse.move(o.x+o.width+15,o.y+o.height/2,{steps:8});await p.mouse.up();
  assert(Math.abs((await get('fieldnote-desk-rotation-v1'))[0])>10);await rotate.press('Home');assert.equal((await get('fieldnote-desk-rotation-v1'))[0],0);

  assert(await object.evaluate(e=>{const a=e.getBoundingClientRect(),b=e.closest('.fn-mat').getBoundingClientRect();return a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1}));
  const prior=await object.boundingBox();await p.locator('.fn-mat').press('ArrowRight');const moved=await object.boundingBox();assert(moved.x>prior.x);
  await p.locator('.fn-mat > .fn-corner-se').press('ArrowRight');assert((await get('fieldnote-mat-size-v1'))[0]>86);
  await p.getByRole('button',{name:'Resize toolbar · Home resets'}).press('ArrowLeft');assert((await get('study-app-dock-v1')).width<100);
  await p.getByRole('navigation',{name:'Main'}).press('ArrowRight');assert((await get('study-app-dock-v1')).x>0);
  await p.getByRole('button',{name:'Resize toolbar · Home resets'}).press('Home');

 });
 if(width>1500||width===1280){await ctx.close();continue}
 await test('composer',async()=>{
 await go('study.html#study-today');await click('#fn-daily .j-build');await L('.rc-dial').focus();await p.keyboard.press('Home');await p.keyboard.press('ArrowRight');assert.equal(await L('.j-budget').innerText(),'11 min');await txt('30 min');await snap('budget');await p.keyboard.press('Escape');
 await click('#fn-daily .j-add');await L('#j-what').fill('Read chapter 3 tomorrow');await p.getByRole('button',{name:/Use .* as the due date/}).click();assert.equal(await L('#j-what').inputValue(),'Read chapter 3');await txt('Save reminder');assert.equal((await get('aster-tasks-v1'))[0].due,await p.evaluate(()=>FieldnoteCourse.add(FieldnoteCourse.day(),1)));await txt('Undo');assert.equal((await get('aster-tasks-v1')).length,0)
 });
 await test('schedule',async()=>{
 await go('index.html#diary');await click('.jump-key');await click('#rc-schedule');
 await L('#coachFile').setInputFiles({name:'class.ics',mimeType:'text/calendar',buffer:Buffer.from('BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:Memory workshop\nDTSTART;TZID=America/New_York:20350116T093000\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:Earlier lab\nDTSTART:20350116T130000Z\nEND:VEVENT\nEND:VCALENDAR')});
 await L('#coachSaveSchedule').waitFor();assert.equal(await get(key),null);await click('#coachSaveSchedule');const schedule=await get(key);assert.equal(schedule.length,2);
 await click('#coachForgetDocument');await click('#coachAttach');
 const ask=async()=>{await L('#coachQuestion').fill('What is my next event?');await p.keyboard.press('Enter');await L('#coachHistory').getByText(/Earlier lab/).first().waitFor();let s=await L('#coachHistory').innerText();assert(s.indexOf('Earlier lab')<s.indexOf('Memory workshop'))};await ask();await snap('ask');
 await p.evaluate(()=>localStorage.setItem('aster-coach-history-v1','["private-chat-canary"]'));await click('#coachClose');await go('index.html#backup-tools');
 const done=p.waitForEvent('download',{timeout:4800}).catch(()=>null);await click('#backup-download');const raw=fs.readFileSync(await (await done).path(),'utf8');assert(!raw.includes('private-chat-canary'));assert.deepEqual(JSON.parse(raw).data[key],schedule);
 await go('index.html','http://127.0.0.1:8254/');assert.equal(await get(key),null);await txt('Restore a backup');
 const preview=async raw=>{await L('#backup-paste').fill(raw);await click('#backup-preview')};
 const restore=async()=>{await click('#backup-restore');await p.waitForTimeout(1050)};
 await preview(raw);await restore();assert.deepEqual(await get(key),schedule);
 await go('index.html#diary','http://127.0.0.1:8254/');await click('.jump-key');await click('#rc-ask');await ask();await click('#coachClose');
 await go('index.html#backup-tools','http://127.0.0.1:8254/');
 const incoming=items=>JSON.stringify({format:'fieldnote-study-backup',version:2,data:{[key]:items}});
 for(const bad of [{date:'2035-02-31'},{zone:'Bad/Zone'},{time:'25:70'},{instant:'wrong'},{history:'secret'},{title:'x'.repeat(101)}]){
 await preview(incoming([{...schedule[0],...bad}]));assert(await L('#backup-restore').isHidden())}
 await preview(incoming(Array(61).fill(schedule[0])));assert(await L('#backup-restore').isHidden());
 const conflict=[{...schedule[0],title:'Local physics'}];await preview(incoming(conflict));await restore();assert.deepEqual(await get(key),schedule);assert((await get('fn-copies-v3')).some(x=>x.key===key&&x.value[0].title==='Local physics'))
 });
 await test('reminder-undo',async()=>{
 await go('study.html#planning');await L('#fn-reminder-input').fill('Check rubric');await click('.fn-reminder-form button');await click('.fn-reminder-label');assert((await get('aster-tasks-v1'))[0].done);await click('.rc-undo');assert(!(await get('aster-tasks-v1'))[0].done);assert(!JSON.stringify(await get('fieldnote-diary-done-v1')).includes('Check rubric'))
 });
 await test('calendar-file',async()=>{
 await go('index.html#focus');assert(await L('#calForm').isHidden());await go('index.html#notebook');assert(await L('#calForm').isHidden());await go('index.html#calendar-export');await L('#calTitle').fill('Memory, workshop');await L('#calStart').fill('2035-01-16T09:30');const event=p.waitForEvent('download',{timeout:4000}).catch(()=>null);await click('#calForm button[type=submit]');const data=fs.readFileSync(await (await event).path(),'utf8');assert(data.includes('DTSTART:20350116T143000Z')&&data.includes('SUMMARY:Memory\\, workshop'))
 });
 await test('notebook-vault',async()=>{
 await go('index.html#notebook');await L('#noteBody').fill('Private rehearsal');await L('#noteBody').press('Control+a');await L('.rc-selection').waitFor();await click('.rc-selection button');await L('.fn-card-dialog').waitFor();await p.keyboard.press('Escape');
 await p.waitForTimeout(700);p.once('dialog',d=>d.accept());await L('#vaultPass').fill('fake test only 998');await click('#vaultAction');await p.waitForFunction(()=>!!localStorage.getItem('aster-notebook-vault-v1'),null,{timeout:4000});assert(!await get('aster-note'));
 await p.reload();await L('#vaultPass').fill('fake test only 998');await click('#vaultAction');await p.waitForFunction(()=>document.getElementById('noteBody').value==='Private rehearsal',null,{timeout:4000})
 });
 await ctx.close()
 }
 await b.close();if(failures)process.exitCode=1
})().catch(e=>{console.error(e);process.exit(1)})
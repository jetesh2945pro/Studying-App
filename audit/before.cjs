const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:'chrome'});for(const width of [1440,390]){
const p=await b.newPage({viewport:{width,height:width===390?844:900},reducedMotion:'reduce'});
await p.goto('http://127.0.0.1:8251/index.html');
await p.evaluate(()=>localStorage.setItem('fieldnote-syllabus-v1',JSON.stringify({name:'Memory',text:'Recall means remembering without hints. Repetition means practicing repeatedly.',addedAt:1})));
await p.reload();await p.goto('http://127.0.0.1:8251/index.html#notebook');await p.locator('#noteBody').fill('Retrieval notes');await p.waitForTimeout(700);await p.goto('http://127.0.0.1:8251/index.html#diary');await p.waitForTimeout(500);
console.log('BASE',width,await p.locator('#fn-resume').innerText(),await p.locator('#fn-resume').boundingBox(),await p.locator('#coachOpen').isVisible());
await p.screenshot({path:'evidence/resume'+width+'.png'});await p.close()
}await b.close()})().catch(e=>{console.error(e);process.exit(1)})
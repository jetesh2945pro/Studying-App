import {readFileSync,writeFileSync} from 'node:fs';
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
let page=read('../student/study-template.html');
for(const [marker,name] of [['DRILLS_MODULE','drills'],['MATH_MODULE','math'],['GRADE_MODULE','grade-fragment'],['LISTEN_MODULE','listen-fragment'],['SPRINT_MODULE','sprint-fragment'],['METHODS_MODULE','methods'],['MEMORY_MODULE','memory-fragment'],['EXAM_MODULE','exam-fragment'],['TODAY_MODULE','today-fragment'],['INTEGRATIONS_MODULE','integrations'],['GRADE_EASY','grade-easy'],['COACH_MODULE','doc-coach']]){
 const flag='<!-- '+marker+' -->';
 if(!page.includes(flag))throw new Error('Missing placeholder '+flag);
 page=page.replace(flag,()=>read('../student/'+name+'.html'));
}
writeFileSync(new URL('../dist/study.html', import.meta.url),page);

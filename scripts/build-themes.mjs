import { readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
const dist=new URL('../dist/',import.meta.url), css=new URL('../styles/',import.meta.url), load=(root,name)=>readFileSync(new URL(name,root),'utf8');
const scopes={
 core:['style','aster','observatory','fieldnote-glass'],
 home:['outline','paper-notebook','doc-coach','fieldnote-home','fieldnote-diary','fieldnote-widgets'],
 study:['study','drills','math','grade-lab','notes-plus','methods','exam-prep','today','integrations','grade-easy','memory','doc-coach','fieldnote-study','fieldnote-diary','fieldnote-study-polish']
};
const bundles={};
const historyFile=new URL('theme-history.json',import.meta.url);
const bundleName=/^theme-(core|home|study)\.[a-f0-9]{12}\.css$/;
let prior;try{prior=JSON.parse(readFileSync(historyFile,'utf8'))}catch{prior=[readdirSync(dist).filter(f=>bundleName.test(f)).sort()]};
for(const [group,names] of Object.entries(scopes)){
 const content=names.map(name=>'/* '+name+' */\n'+load(css,name+'.css')).join('\n');
 const hash=createHash('sha256').update(content).digest('hex').slice(0,12);
 const file='theme-'+group+'.'+hash+'.css';bundles[group]=file;
 writeFileSync(new URL(file,dist),content);
}
for(const [page,group] of [['index.html','home'],['study.html','study']]){
 const clean=load(dist,page).replace(/<link\s+rel="stylesheet"\s+href="theme-(?:core|home|study)\.[a-f0-9]{12}\.css"\s*\/?>/g,'');
 const links=[bundles.core,bundles[group]].map(f=>'<link rel="stylesheet" href="'+f+'">').join('');
 if(!clean.includes('</head>'))throw Error('Missing head in '+page);
 const typography='<link rel="stylesheet" href="antonio-ink.css">';
 const motion='<link rel="stylesheet" href="fieldnote-interactions.css">';
 writeFileSync(new URL(page,dist),clean.replace(typography,'').replace(motion,'').replace('</head>',links+typography+motion+'</head>'));
}
const current=Object.values(bundles).sort();
const history=[current,...prior.filter(set=>Array.isArray(set)&&set.join(',')!==current.join(','))].slice(0,3);
const keep=new Set(history.flat());
writeFileSync(historyFile,JSON.stringify(history,null,2)+'\n');
for(const old of readdirSync(dist))if(bundleName.test(old)&&!keep.has(old))unlinkSync(new URL(old,dist));
console.log('Themes: one shared core and one page-specific stylesheet.');

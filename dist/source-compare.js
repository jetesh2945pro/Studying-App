'use strict';
const compareList=[];
function onCompareList(x){return compareList.some(y=>y.provider===x.provider&&y.id===x.id)}
function paintCompare(){
 const shelf=byId('compareShelf'),out=byId('compareRows');
 shelf.hidden=!compareList.length||mode!=='research';
 if(shelf.hidden)return;
 out.replaceChildren();byId('compareTitle').textContent='Source comparison · '+compareList.length+' of 4';
 for(const x of compareList){
  const card=document.createElement('article'),h=document.createElement('h4'),a=document.createElement('a'),type=document.createElement('p'),detail=document.createElement('p');
  a.href=sourceLink(x);a.textContent=x.title;a.target='_blank';a.rel='noopener noreferrer';h.append(a);
  type.textContent=x.provider==='book'?'Book · check editions and availability':x.provider==='paper'?'Journal record · open for research methods and findings':'Overview · start with definitions and references';
  detail.textContent=x.summary||'Open the source for more details.';
  const remove=document.createElement('button');remove.type='button';remove.className='mini';remove.textContent='Remove';remove.setAttribute('aria-label','Remove '+x.title+' from comparison');
  remove.onclick=()=>{compareList.splice(compareList.indexOf(x),1);render();(byId('compareShelf').hidden?byId('query'):byId('compareTitle')).focus()};
  card.append(h,type,detail,remove);out.append(card);
 }
}
byId('results').addEventListener('click',e=>{
 const b=e.target.closest('[data-compare]');if(!b)return;
 const x=current[Number(b.dataset.compare)];if(!x)return;
 const n=compareList.findIndex(y=>y.id===x.id&&y.provider===x.provider);
 if(n>=0){compareList.splice(n,1);announce('Removed from comparison')}
 else if(compareList.length>=4){announce('Compare up to four at a time.');byId('compareTitle').textContent='Source comparison · limit of 4';return}
 else{compareList.push(x);byId('compareShelf').open=true;announce('Added to comparison')}
 render();
 byId('results').querySelector('[data-compare="'+b.dataset.compare+'"]')?.focus({preventScroll:true});
});
byId('compareClear').onclick=()=>{compareList.length=0;render();announce('Comparison cleared');byId('query').focus()};

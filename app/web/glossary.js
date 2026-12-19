import {subject,$,C,ls,params,esc,icon,main,head,hooks,screens,empty} from './core.js';
import {getConcepts,mountConcepts,searchConcepts} from './concepts.js';

export const glossary=subject.counts.concepts?await getConcepts(subject.id):null;
const linkTo=(term,owner,view='knowledge/l')=>`${view}/${owner}?${new URLSearchParams({term})}`;
export function conceptHits(){
 return (glossary?.terms||[]).map(([term,english,meaning,owner,aliases])=>[
   term,`Khái niệm · ${english||ls.get(owner).title}`,linkTo(term,owner),[english,...aliases,meaning].join(' '),'book-open', [english,...aliases]
 ]);
}

let scope;
hooks.glossary=()=>scope?.abort();
export function linkTerms(id,prose,tab,rail){
 if(!glossary?.lessons[id]||!prose||!tab)return;
 scope?.abort();
 scope=new AbortController();
 mountConcepts({id,meta:glossary.lessons,tab,prose,rail,signal:scope.signal,
    lessonHref:owner=>'#lesson/'+owner,examples:false});
}

if(glossary)screens.concepts=()=>{
 const query=params();
 const all=[...glossary.terms].sort(([a],[b])=>a.localeCompare(b,'vi',{numeric:true}));
 main(head('Khái niệm',`${all.length} định nghĩa trong ${C.length} chương. Tìm tên tiếng Việt, tiếng Anh hoặc chữ viết tắt.`)+`
 <div class="panel term-index">
  <div class="term-filters">
   <label class="term-search">${icon('search',18)}
    <input type="search" id="term-search" autocomplete="off" spellcheck="false" aria-label="Tìm khái niệm" placeholder="Tìm khái niệm…" value="${esc(query.get('q')||'')}">
   </label>
   <select id="term-chapter" aria-label="Lọc khái niệm theo chương"><option value="">Tất cả các chương</option>
    ${C.map(ch=>`<option value="${ch.id}" ${query.get('ch')===String(ch.id)?'selected':''}>${ch.id}. ${esc(ch.title)}</option>`).join('')}
   </select>
  </div>
  <div class="block-head term-bar"><span class="caption" id="term-stats" role="status"></span>
    <div class="actions"><button id="term-prev" class="btn sm" aria-label="Trang trước">${icon('chevron-left',16)}</button>
    <span id="term-page"></span><button id="term-next" class="btn sm" aria-label="Trang sau">${icon('chevron-right',16)}</button></div>
  </div>
  <div id="term-results"></div>
 </div>`);
 const search=$('#term-search'),ch=$('#term-chapter'),size=12;
 let page=Number.parseInt(query.get('page'),10)||1;
 function render(){
   const filtered=ch.value?all.filter(r=>ls.get(r[3]).ch===Number(ch.value)):all;
   const matches=searchConcepts(filtered,search.value);
   const pages=Math.max(1,Math.ceil(matches.length/size));
   page=Math.max(1,Math.min(pages,page));
   const p=new URLSearchParams();
   if(search.value.trim())p.set('q',search.value.trim());
   if(ch.value)p.set('ch',ch.value);
   if(page!==1)p.set('page',page);
   history.replaceState(history.state,'','#concepts'+(p.size?'?'+p:''));
   $('#term-stats').textContent=matches.length+' khái niệm';
   $('#term-page').textContent=page+' / '+pages;
   $('#term-prev').disabled=page===1;
   $('#term-next').disabled=page===pages;
   $('#term-results').innerHTML=matches.slice((page-1)*size,page*size).map(([term,full,meaning,owner])=>{
    const lesson=ls.get(owner);
    return `<article class="term-item"><div class="term-name"><h2>${esc(term)}</h2><span>${esc(full)}</span></div>
      <div class="term-def"><p>${esc(meaning)}</p><div class="actions">
        <a class="inline" href="#${linkTo(term,owner)}">${icon('book-open',16)} Chương ${lesson.ch} · ${esc(lesson.title)}</a>
        <a class="inline" href="#${linkTo(term,owner,'lesson')}">Tóm tắt ${icon('arrow-up-right',15)}</a>
      </div></div></article>`;
   }).join('')||empty('search','Chưa tìm thấy khái niệm','Thử từ khóa ngắn hơn hoặc chọn tất cả các chương.');
 }
 search.oninput=ch.onchange=()=>{page=1;render()};
 for(const [selector,delta] of [['#term-prev',-1],['#term-next',1]]){
   $(selector).onclick=()=>{page+=delta;render()};
 }
 search.onkeydown=e=>{if(e.key==='Enter')$('#term-results a')?.click()};
 render();
};

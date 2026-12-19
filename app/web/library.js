import {$,$$,esc,txt,icon,norm,sources,C,groups,bookMark,smallBtn,action,state,save,toast,main,dialog,head,empty,params,go,act,screens,srcName,refBtn,getJSON,pad,route} from './core.js';

const docs=new Map();
let engine;
function acquire(api,id){
 let entry=docs.get(id);
 if(!entry){
   const task=api.getDocument({url:'/pdf/'+id,isEvalSupported:false,standardFontDataUrl:'/assets/standard_fonts/',wasmUrl:'/assets/wasm/',useSystemFonts:true,verbosity:0});
   entry={id,task,users:0};
 }
 docs.delete(id);
 docs.set(id,entry);
 entry.users++;
 return entry;
}
function release(entry,failed){
 if(!entry)return;
 entry.users--;
 if(failed)entry.stale=true;
 for(const [id,cached] of docs){
   if(cached.users||(!cached.stale&&docs.size<=4))continue;
   docs.delete(id);
   cached.task.destroy().catch(()=>{});
 }
}
export async function renderPage(root,id,n,crop=null,width=1300,plain=false){
 const token=Symbol();root.job=token;
 for(let attempt=0;attempt<2;attempt++){
  let entry,failed=false;
  try{
    if(!engine)engine=import('./assets/pdf.min.mjs').then(api=>{api.GlobalWorkerOptions.workerSrc='/assets/pdf.worker.min.mjs';return api});
    const api=await engine;
    if(!root.isConnected||root.job!==token)return;
    entry=acquire(api,id);
    const d=await entry.task.promise;
    if(!root.isConnected||root.job!==token)return;
    if(d.numPages!==sources[id].pages)console.error('Độ dài PDF',id,d.numPages,sources[id].pages,d.fingerprints[0]);
    // PDF.js 5.4 shares the page-count guard between documents. Switch it
    // synchronously with getPage when reusing a cached longer document.
    if(api.PagesMapper?.instance)api.PagesMapper.instance.pagesNumber=d.numPages;
    const page=await d.getPage(+n);
    if(!root.isConnected||root.job!==token)return;
    const natural=page.getViewport({scale:1});
    const [x,y,x2,y2]=crop||[0,0,1,1];
    const scale=Math.min(5,Math.max(.6,width/(natural.width*(x2-x))));
    const viewport=page.getViewport({scale});
    const cv=document.createElement('canvas');
    cv.width=Math.round(viewport.width*(x2-x));cv.height=Math.round(viewport.height*(y2-y));
    cv.setAttribute('role','img');
    cv.setAttribute('aria-label',sources[id].title+' · Trang '+n);
    await page.render({canvasContext:cv.getContext('2d'),viewport,annotationMode:plain?0:1,transform:[1,0,0,1,-x*viewport.width,-y*viewport.height]}).promise;
    if(root.job!==token||!root.isConnected)return;
    if(plain&&id==='a7'){
      // The archive uses pure red ink for the key. Its green channel preserves glyph antialiasing.
      const ctx=cv.getContext('2d'),pixels=ctx.getImageData(0,0,cv.width,cv.height);
      const data=pixels.data;
      for(let j=0;j<data.length;j+=4)data[j]=data[j+2]=data[j+1];
      ctx.putImageData(pixels,0,0);
    }
    root.replaceChildren(cv);
    return;
  }catch(err){
    failed=true;
    if(root.job!==token||!root.isConnected)return;
    if(attempt===0){
      await new Promise(resolve=>setTimeout(resolve,160));
      if(root.job!==token||!root.isConnected)return;
      continue;
    }
    root.innerHTML=`<div class="fail">Không hiện được bản xem trước. <a target="_blank" rel="noopener" href="/pdf/${id}#page=${n}">Mở PDF gốc</a></div>`;
    console.error('PDF '+id+' tr. '+n+' '+location.hash,err);
  }finally{release(entry,failed)}
 }
}
const crops={
  lab1:[1,.29,.23,.71,.48],lab2:[1,.10,.53,.90,.82],
  lab3:[2,.10,.12,.89,.51],lab4:[2,.19,.55,.81,.89],
  lab5:[3,.17,.12,.83,.49],lab6:[3,.18,.54,.83,.91],
  lab7:[4,.11,.12,.9,.74],lab8:[5,.11,.13,.9,.72],
  lab9:[6,.19,.12,.81,.57],lab10:[7,.10,.12,.89,.57]
};
function shapes(fig){
 const line=(x,y,a,b)=>`<path d="M${x} ${y} L${a} ${b}" stroke="#9386d7" stroke-width="2.5" ${fig!=='bt'?'marker-end="url(#marker'+fig+')"':''}/>`;
 const box=(x,y,t,w=80)=>`<rect x="${x-w/2}" y="${y-16}" width="${w}" height="32" rx="7" fill="#f2efff" stroke="#9076f6" stroke-width="1.4"/><text x="${x}" y="${y+5}" font-weight="650">${t}</text>`;
 const label=(x,y,t)=>`<text x="${x}" y="${y}" fill="#625797" font-size="14">${t}</text>`;
 let svg='';
 if(fig==='bt'){
   svg=line(310,42,155,80)+line(310,42,465,80)+[0,1,2,3].map((i)=>line(i<2?155:465,99,80+i*153,150)).join('')+box(310,30,'40')+box(155,90,'20')+box(465,90,'65');
   svg+=['5 · 12','20 · 25 · 31','40 · 42','65 · 77'].map((s,i)=>box(80+i*153,160,s,136)+label(80+i*153,200,'L'+(i+1))).join('');
 }
 if(fig==='grant'){
   svg=line(103,101,262,49)+line(105,110,486,67)+line(323,47,482,61)+line(323,56,486,164)+box(70,105,'O',60)+box(293,44,'A',60)+box(520,65,'B',60)+box(520,167,'C',60);
   svg+=label(159,51,'SELECT + GO')+label(413,40,'SELECT')+label(229,136,'SELECT')+label(397,147,'SELECT')+label(215,197,'GO = WITH GRANT OPTION');
 }
 if(fig==='graph'){
   svg=line(155,52,454,52)+line(155,61,454,147)+line(155,160,454,160)+box(115,52,'A')+box(115,160,'B')+box(500,52,'X')+box(500,160,'Y');
   svg+=label(307,41,'HOC')+label(312,95,'HOC')+label(307,150,'HOC');
 }
 return `<svg viewBox="0 0 620 216" role="img" aria-label="${fig==='bt'?'Cây B+':fig==='grant'?'Sơ đồ cấp quyền':'Đồ thị học môn'}" class="diagram" text-anchor="middle" font-size="16" fill="#2c2256"><defs><marker id="marker${fig}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4 0 8Z" fill="#9386d7"/></marker></defs>${svg}</svg>`;
}
export function figure(id){
 if(!id)return '';
 const crop=crops[id], custom=['bt','grant','graph'].includes(id);
 const ref=crop?'lab:'+crop[0]:id;
 const title=crop?'Lab 2 · Hình '+id.slice(3):custom?{bt:'Cây B+',grant:'Sơ đồ cấp quyền',graph:'Đồ thị HOC'}[id]:srcName(id.split(':')[0])+' · tr. '+id.split(':')[1];
 return `<figure class="figure">
 <button class="figure-body" data-do="enlarge" data-id="${id}" aria-label="Phóng to ${title}">${custom?shapes(id):`<span data-fig="${id}" class="canvas-holder"><span class="loading">Đang tải hình…</span></span>`}</button>
 <figcaption><span>${title}</span><button class="inline" data-do="enlarge" data-id="${id}">${icon('maximize-2',15)} Phóng to</button></figcaption></figure>`;
}
function figLoad(el){
 const id=el.dataset.fig,c=crops[id], [doc,p]=c?['lab',c[0]]:id.split(':');
 renderPage(el,doc,p,c?.slice(1),el.closest('dialog')?2100:1250);
}
const lazy=new IntersectionObserver(list=>{
 for(const item of list)if(item.isIntersecting){lazy.unobserve(item.target);if(item.target.isConnected)figLoad(item.target)}
},{rootMargin:'260px'});
new MutationObserver(list=>{
 for(const item of list){
   for(const node of item.removedNodes){
     if(node.nodeType!==1)continue;
     lazy.unobserve(node);
     $$('[data-fig]',node).forEach(el=>lazy.unobserve(el));
   }
   for(const node of item.addedNodes){
     if(node.nodeType!==1||!node.isConnected)continue;
     if(node.matches('[data-fig]'))lazy.observe(node);
     $$('[data-fig]',node).forEach(el=>lazy.observe(el));
   }
 }
}).observe(document.body,{childList:true,subtree:true});
act.enlarge=(el,id)=>{
 const d=dialog(`<div class="modal-top"><h2>Hình minh họa</h2><div class="actions">${smallBtn('zoom-out','Thu nhỏ','zoom-out')}${smallBtn('zoom-in','Phóng to','zoom-in')}${smallBtn('close','Đóng','x')}</div></div><div class="figure-zoom">${figure(id)}</div>`,'large-figure');
 const f=$('.figure',d);$('.figure-body',d).removeAttribute('data-do');
 let zoom=1;
 for(const [k,v] of [['out',-.25],['in',.25]])$('[data-do="zoom-'+k+'"]',d).onclick=()=>{zoom=Math.max(.5,Math.min(3,zoom+v));f.style.width=100*zoom+'%'};
};

export function openDoc(ref){
 const [id,num]=ref.split(':');
 const src=sources[id];if(!src)return;
 const clamp=p=>Math.max(1,Math.min(src.pages,Math.round(Number(p)||1)));
 let page=clamp(num||state.pages[id]),zoom=1,docText=null;
 const d=dialog(`<div class="modal-top"><h2>${esc(src.title)}</h2><div class="actions">
   ${bookMark(id)}<a class="icon-btn" id="native" target="_blank" rel="noopener" title="Mở PDF gốc" aria-label="Mở PDF gốc">${icon('external-link')}</a>${smallBtn('close','Đóng','x')}</div></div>
   <div class="reader-controls">
     <div class="group">${smallBtn('prev-doc','Trang trước','chevron-left')}<input aria-label="Trang PDF" id="doc-page" type="number" min="1" max="${src.pages}"><span>/ ${src.pages}</span>${smallBtn('next-doc','Trang sau','chevron-right')}</div>
     <div class="group">${smallBtn('shrink','Thu nhỏ','minus')}<button class="inline" title="Vừa khung" id="fit">100%</button>${smallBtn('grow','Phóng to','plus')}</div>
     ${action('find-page','<span>Tìm trong tài liệu</span>','search','','btn sm')}
     ${src.toc.length?action('toc','<span>Mục lục</span>','list','','btn sm'):''}
   </div>
   <div class="read-wrap"><div class="read-menu" hidden></div>
   <div class="reader-document"><div id="pdf-view"><div class="loading">Đang tải PDF…</div></div></div></div>`,'reader');
 const btn = name=>$('[data-do="'+name+'"]',d);
 const panel=$('.read-menu',d), pageField=$('#doc-page',d),paper=$('#pdf-view',d);
 const resize=()=>{paper.style.width=zoom*100+'%';$('#fit',d).textContent=Math.round(zoom*100)+'%';btn('grow').disabled=zoom>=3;btn('shrink').disabled=zoom<=.5};
 const turn=n=>{
   page=clamp(n);pageField.value=page;state.pages[id]=page;save();
   $('#native',d).href='/pdf/'+id+'#page='+page;
   btn('prev-doc').disabled=page<=1;btn('next-doc').disabled=page>=src.pages;
   paper.innerHTML='<div class="loading">Đang mở trang '+page+'…</div>';
   renderPage(paper,id,page,null,2050);resize();$('.reader-document',d).scrollTo(0,0);
 };
 function panelList(toc){
   panel.hidden=false;
   panel.innerHTML=`<div class="panel-lookup">${toc?'<b>Mục lục</b>':'<input id="doc-query" aria-label="Tìm trong tài liệu" type="search" placeholder="Tìm chữ trong PDF…">'}${smallBtn('hide-menu','Đóng bảng','x')}</div><div class="doc-hits"></div>`;
   btn('hide-menu').onclick=()=>panel.hidden=true;
   const hits=$('.doc-hits',d);
   hits.onclick=e=>{const b=e.target.closest('[data-page]');if(b){turn(b.dataset.page);if(innerWidth<=760)panel.hidden=true}};
   const jump=(p,t,level=0)=>`<button class="tocrow level${level}" data-page="${p}"><span>${esc(t)}</span><b>${p}</b></button>`;
   if(toc){hits.innerHTML=src.toc.map(([level,t,p])=>jump(p,t,level)).join('');return}
   const input=$('#doc-query',d);
   function show(){
     if(!docText)return;
     const q=norm(input.value);
     if(!q){hits.innerHTML='<p>Nhập từ khóa tiếng Việt có hoặc không dấu. Chữ nằm trong ảnh quét có thể không tìm thấy.</p>';return}
     const found=[];
     docText.forEach((s,i)=>{const at=norm(s).indexOf(q);if(at>=0)found.push(jump(i+1,(at>28?'…':'')+s.slice(Math.max(0,at-28),at+84)))});
     hits.innerHTML='<p>'+found.length+' trang phù hợp</p>'+found.join('');
   }
   hits.innerHTML='<p>Đang tải chỉ mục chữ…</p>';
   input.oninput=()=>{clearTimeout(input.timer);input.timer=setTimeout(show,150)};input.focus();
   if(docText)show();else getJSON('/text/'+id).then(x=>{docText=x;show()}).catch(()=>hits.textContent='Không đọc được chỉ mục.');
 }
 btn('prev-doc').onclick=()=>turn(page-1);
 btn('next-doc').onclick=()=>turn(page+1);
 pageField.onchange=()=>turn(pageField.value);
 pageField.onkeydown=e=>{if(e.key==='Enter'){turn(pageField.value);pageField.blur()}};
 btn('grow').onclick=()=>{zoom=Math.min(3,zoom+.25);resize()};
 btn('shrink').onclick=()=>{zoom=Math.max(.5,zoom-.25);resize()};
 $('#fit',d).onclick=()=>{zoom=1;resize()};
 btn('find-page').onclick=()=>panelList(false);
 if(btn('toc'))btn('toc').onclick=()=>panelList(true);
 d.onkeydown=e=>{
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){e.preventDefault();panelList(false);return}
   if(e.key==='Escape'&&!panel.hidden){e.preventDefault();panel.hidden=true;return}
   if(e.target.matches('input'))return;
   if(e.key==='ArrowRight')turn(page+1);
   if(e.key==='ArrowLeft')turn(page-1);
   if(e.key==='+'||e.key==='=')btn('grow').click();
   if(e.key==='-')btn('shrink').click();
   if(e.key==='0')$('#fit',d).click();
 };
 turn(page);
}
act.doc=(el,ref)=>openDoc(ref);

const format={official:'presentation',book:'book-marked',exam:'clipboard-list',quiz:'list-checks',past:'presentation',extra:'file-pen-line'};
export function sourceRow(id,sub=true){
 const s=sources[id];if(!s)return '';
 const p=state.pages[id];
 return `<div class="source-row">
  <button class="open-source" data-do="doc" data-id="${id}"><span class="tile small color${Object.keys(groups).indexOf(s.group)+1}">${icon(format[s.group],19)}</span>
  <span class="source-text"><strong>${esc(s.title)}</strong>
    ${sub?`<span>${esc(s.info)}</span>`:''}<small>${groups[s.group]} · ${s.pages} trang ${s.source.startsWith('ZIP')?' · '+s.source.slice(0,5):''}${p?' · Đang đọc tr. '+Number(p):''}</small>
  </span></button><div class="actions">${bookMark(id)}${smallBtn('doc','Mở tài liệu','chevron-right',id)}</div></div>`;
}
const bookChapters=[[34,1],[62,2],[90,3],[138,4],[180,5],[208,6],[238,7],[270,8],[320,9],[340,10],[490,14],[534,15],[572,16],[632,17],[914,24],[942,25],[1152,30]];
screens.library=(filter='official')=>{
 if(!groups[filter]&&filter!=='all')filter='official';
 const entries=Object.entries(sources);
 const ch=Number(params().get('ch'))||0;
 main(head('Thư viện','Tài liệu HK261, giáo trình và học liệu chọn lọc từ hai tệp ZIP.',action('origins','Cách chọn nguồn','info'))+`
 <div class="tabs library-tabs">${Object.entries({official:groups.official,book:groups.book,exam:groups.exam,quiz:groups.quiz,past:groups.past,extra:groups.extra,all:'Tất cả'}).map(([key,t])=>`<a href="#library/${key}${ch?'?ch='+ch:''}" class="${key===filter?'selected':''}">${t}<small>${entries.filter(([_,s])=>key==='all'||s.group===key).length}</small></a>`).join('')}</div>
 <div class="row-filters"><label class="text-search">${icon('search',17)}<input id="source-search" type="search" placeholder="Tìm tên hoặc nội dung mô tả…" aria-label="Tìm tài liệu"></label>
 <select id="source-ch" aria-label="Lọc theo chương"><option value="0">Tất cả chương</option>${C.map(c=>`<option value="${c.id}" ${ch===c.id?'selected':''}>Ch. ${c.id} · ${c.title}</option>`).join('')}</select></div>
 ${filter==='book'?`<section class="panel padded flow"><h2>Đọc theo chương giáo trình</h2><p>Chọn số chương trong ấn bản 7. Nút sẽ mở đúng trang PDF bắt đầu chương.</p><div class="refs">${bookChapters.map(([p,n])=>refBtn('book:'+p,'Chương '+n)).join('')}</div></section>`:''}
 ${filter==='exam'?'<p class="notice">Đề cũ có thể khác HK261 về thời lượng, cách chấm và quy định tài liệu. Một số bản xem lại có sẵn đáp án. <a href="#exam">Làm bài có đồng hồ</a></p>':''}
 <div id="source-list" class="panel rowlist"></div>`);
 function show(){
   const term=norm($('#source-search').value);
   const found=entries.filter(([id,s])=>(filter==='all'||s.group===filter)&&(!ch||s.chapters.includes(ch))&&norm(s.title+' '+s.info+' '+s.source).includes(term));
   $('#source-list').innerHTML=found.length?found.map(([id])=>sourceRow(id)).join(''):empty('search','Không tìm thấy tài liệu','Thử đổi chương hoặc từ khóa.');
 }
 $('#source-search').oninput=show;
 $('#source-ch').onchange=e=>go('library/'+filter+(Number(e.target.value)?'?ch='+e.target.value:''));
 show();
};
act.origins=()=>dialog(`<div class="modal-top"><h2>Nguồn học liệu</h2>${smallBtn('close','Đóng','x')}</div>
 <div class="modal-body flow"><p><b>Ưu tiên HK261.</b> Đề cương, slide từ 1 đến 8 gồm các phần A và B, cùng Lab 2 lấy từ PDF bên ngoài hai tệp ZIP. Số trang liên kết là vị trí trong PDF.</p>
 <p><b>Giáo trình chính.</b> Fundamentals of Database Systems, ấn bản 7 của Elmasri và Navathe, tương ứng tên và ấn bản ở trang 3 đề cương.</p>
 <p><b>ZIP 1</b> là bộ “CO2013 - Hệ cơ sở Dữ liệu”, gồm các đề, quiz và bài lab CO2013. <b>ZIP 2</b> là bộ “HỆ CƠ SỞ DỮ LIỆU [CO2013]”, gồm đề HK142, lab và các slide bổ trợ có cả tài liệu KHTN.</p>
 <p>Các bản lưu bài làm cũ có thể chứa lựa chọn sai. Không xem điểm hoặc đáp án người học đã chọn như đáp án chính thức. Đã lược các bản lặp và chủ đề ngoài phạm vi. Tài liệu chỉ phục vụ tự học trên máy.</p>
 ${refBtn('sy:3')}</div>`);

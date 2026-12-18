import {$,$$,esc,txt,icon,norm,course,sources,lab,C,L,Q,ls,qs,ts,state,initState,save,toast,wrong,savedCount,countRead,themeKey,
  action,smallBtn,empty,head,dialog,confirmBox,route,go,act,screens,hooks,redraw,refreshNav,main,resultTitle,datestr,key} from './core.js';
import './library.js';
import {syncFromLearnPack,exportLearnPackData,restoreLearnPackData,clearLearnPackData} from './knowledge.js';
import './study.js';
import './quiz.js';
import './lab.js';
import './tools.js';

const menu=[
  ['Học tập',['home','Tổng quan','layout-dashboard'],['knowledge','Tổng hợp kiến thức','sparkles'],['chapters','Tóm tắt Zstudy','book-marked'],['practice','Luyện tập','pencil-line'],['sql','Phòng SQL','square-terminal'],['exam','Thi thử','clipboard-list']],
  ['Tài nguyên',['tools','Công cụ','calculator'],['library','Thư viện','library-big'],['notes','Sổ ôn tập','notebook-text'],['history','Lịch sử thi','history']]
];
const names=Object.fromEntries(menu.flatMap(([, ...items])=>items.map(([id,title])=>[id,title])));
names.settings='Cài đặt';
const parent={single:'practice',chapter:'chapters',lesson:'chapters',run:'practice',test:'exam',result:'history',cards:'chapters'};
function nav(){
  const [key='home',part]=route();
  const active=(key==='run'&&part==='exam')?'exam':parent[key]||key;
  $('#sidebar').innerHTML=`
    <div class="sidebrand"><a href="#home" class="brand"><img alt="" src="/assets/mark.svg" width="37" height="37">Zstudy</a><button class="icon-btn mobile" data-do="menu" aria-label="Đóng menu">${icon('x')}</button></div>
    <nav>${menu.map(([group,...links])=>`<section><div class="nav-label">${group}</div>${links.map(([id,title,ic])=>`<a class="nav-link ${active===id?'active':''}" ${active===id?'aria-current="page"':''} href="#${id}">${icon(ic,20)}<span>${title}</span>${id==='notes'&&wrong().length?`<small>${wrong().length}</small>`:''}${id==='exam'&&state.sessions.exam?'<i class="pulse"></i>':''}</a>`).join('')}</section>`).join('')}</nav>
    <div class="side-foot">
      <a class="nav-link ${active==='settings'?'active':''}" href="#settings">${icon('settings',20)}<span>Cài đặt</span></a>
      <div class="side-course"><span class="school-icon">${icon('graduation-cap',22)}</span><div><strong>CO2013</strong><span>Học kỳ 261</span></div><button data-do="doc" data-id="sy:1" title="Đề cương môn học" aria-label="Đề cương môn học" class="icon-btn">${icon('arrow-up-right',17)}</button></div>
    </div>`;
  const sub={single:'Câu hỏi',chapter:'Chương '+Number(part),lesson:ls.get(part)?.title,run:'Làm bài',result:'Kết quả',cards:'Thẻ ghi nhớ',knowledge:window.__zsKnowledgeTitle||'LearnPack'}[key];
  const dark=document.documentElement.dataset.theme==='dark';
  $('#topbar').innerHTML=`<div class="breadcrumbs">
    <button class="icon-btn mobile" data-do="menu" aria-label="Mở menu">${icon('menu',23)}</button>
    <button class="icon-btn desktop" data-do="collapse" title="Thu gọn thanh bên" aria-label="Thu gọn thanh bên">${icon('panel-left',20)}</button>
    <i class="vr desktop"></i>
    <a href="#${esc(active)}">${names[active]||'Tổng quan'}</a>
    ${sub?`<span class="subcrumb">${icon('chevron-right',15)}<span>${esc(sub)}</span></span>`:''}
    </div><div class="top-actions">
    <button class="finder" data-do="search" aria-label="Tìm kiếm">${icon('search',17)}<span>Tìm bài học, câu hỏi…</span><kbd>Ctrl K</kbd></button>
    ${smallBtn('theme',dark?'Chế độ sáng':'Chế độ tối',dark?'sun':'moon')}
    ${smallBtn('help','Hướng dẫn sử dụng','circle-help')}
    </div>`;
  document.title=(sub||names[active]||'Tổng quan')+' · Zstudy CO2013';
}
let renderSeq=0;
function render(keep=false){
  const [key='home',...parts]=route();
  if(key==='main')return;
  if(!keep)for(const d of $$('dialog'))d.close();
  document.body.classList.remove('menu-open');
  document.body.classList.toggle('collapsed',!!state.prefs.collapsed);
  document.body.dataset.view=key;
  document.body.dataset.render=String(++renderSeq);
  if(key==='knowledge')window.__zsKnowledgeTitle=parts[0]==='l'&&ls.has(parts[1])?ls.get(parts[1]).title:parts[0]==='review'?'Ôn lại':'LearnPack';
  nav();
  for(const fn of Object.values(hooks))fn();
  (screens[key]||screens.home)(...parts);
  if(!keep)window.scrollTo(0,0);
}
window.addEventListener('db-render',e=>render(e.detail));
window.addEventListener('db-nav',nav);
let navSeq=0;
window.addEventListener('hashchange',async()=>{
  const seq=++navSeq;
  // LearnPack debounces its save by 300 ms; only when leaving #knowledge do we need to wait for it.
  // Other routes render synchronously so fast clicks never see a stale body view.
  const leaving=document.body.dataset.view==='knowledge'&&!location.hash.startsWith('#knowledge');
  if(leaving){
    await new Promise(r=>setTimeout(r,420));
    if(seq!==navSeq)return;
    await syncFromLearnPack().catch(()=>{});
    if(seq!==navSeq)return;
  }
  render();
});
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-do]');
  if(el&&!el.disabled&&act[el.dataset.do]){e.preventDefault();act[el.dataset.do](el,el.dataset.id,e)}
  const a=e.target.closest('a[href^="#"]');
  if(a){
    if(a.classList.contains('skip')){e.preventDefault();$('#main').focus();return}
    document.body.classList.remove('menu-open');
    a.closest('dialog')?.close();
    if(a.hash===location.hash){e.preventDefault();render()}
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dialog[open]'))document.body.classList.remove('menu-open');
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
    e.preventDefault(); if(!$('dialog[open]'))act.search();
  }
});
act.menu=()=>document.body.classList.toggle('menu-open');
act.collapse=()=>{state.prefs.collapsed=!state.prefs.collapsed;document.body.classList.toggle('collapsed',state.prefs.collapsed);save()};
act.theme=()=>{
  const mode=document.documentElement.dataset.theme==='dark'?'light':'dark';
  document.documentElement.dataset.theme=mode;
  try{localStorage.setItem(themeKey,mode)}catch{}
  window.dispatchEvent(new CustomEvent('zstudy-theme-change',{detail:mode}));
  nav();
};
act['save-item']=(el,id)=>{
  if(state.saved[id])delete state.saved[id];else state.saved[id]=Date.now();
  save();refreshNav();
  const active=!!state.saved[id];
  for(const b of $$('.starbtn').filter(b=>b.dataset.id===id)){
    b.classList.toggle('marked',active);b.innerHTML=icon(active?'bookmark-check':'bookmark');
    b.title=active?'Bỏ lưu':'Lưu vào sổ ôn';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(active));
  }
  if(route()[0]==='notes')redraw(true);
  toast(active?'Đã lưu vào sổ ôn tập':'Đã bỏ lưu');
};
act.note=(el,id)=>{
  const d=dialog(`<div class="modal-top"><h2>Ghi chú cá nhân</h2>${smallBtn('close','Đóng','x')}</div>
  <div class="modal-body"><p>${esc(resultTitle(id).slice(0,130))}</p>
  <textarea class="note-input" autofocus maxlength="8000" rows="7" aria-label="Nội dung ghi chú" placeholder="Ghi cách làm hoặc điều dễ nhầm…">${esc(state.notes[id]||'')}</textarea></div>
  <div class="modal-foot">${state.notes[id]?action('erase-note','Xóa ghi chú','trash-2',id,'btn ghost red'):''}<button class="btn primary" id="write-note">Lưu ghi chú</button></div>`);
  $('#write-note',d).onclick=()=>{
    const v=$('textarea',d).value.trim();
    if(v)state.notes[id]=v;else delete state.notes[id];
    save();d.close();el.classList.toggle('marked',!!v);toast(v?'Đã lưu ghi chú':'Đã xóa ghi chú');if(route()[0]==='notes')redraw(true);
  };
};
act['erase-note']=(el,id)=>confirmBox('Xóa ghi chú?','Nội dung ghi chú này sẽ được xóa khỏi sổ ôn.','Xóa',()=>{
  delete state.notes[id];save();el.closest('dialog')?.close();redraw(true);
},true);
act.help=()=>dialog(`<div class="modal-top"><h2>Học với Zstudy</h2>${smallBtn('close','Đóng','x')}</div>
<div class="modal-body flow"><p><b>Bắt đầu với <a href="#knowledge">Tổng hợp kiến thức</a>.</b> Zstudy mở LearnPack làm giao diện mặc định: đọc bài, luyện trắc nghiệm và ôn lại câu sai. Tiến độ LearnPack tự đồng bộ về Zstudy, giao diện sáng/tối cũng theo Zstudy. Nút “Mở tab mới” đưa LearnPack ra toàn màn hình.</p>
<p><b><a href="#chapters">Tóm tắt Zstudy</a></b> là bản tóm tắt nhanh từng bài, kèm liên kết slide, giáo trình và hình minh họa. Dùng khi cần tra nhanh hoặc đối chiếu trang PDF.</p>
<p><b><a href="#practice">Luyện tập</a></b> cho phép lọc dạng bài. Bấm Kiểm tra để xem lời giải. Câu chưa đúng vào <a href="#notes">Sổ ôn tập</a>. Bấm biểu tượng dấu trang để giữ một câu kể cả khi đã làm đúng.</p>
<p><b><a href="#sql">Phòng SQL</a></b> dùng SQLite. Chạy thử với <kbd>Ctrl Enter</kbd>, chấm bài với <kbd>Shift Enter</kbd>. Các bài viết T-SQL có lời giải riêng trong phần luyện tập.</p>
<p><b><a href="#exam">Thi thử</a></b> lưu bài sau mỗi thay đổi. Đồng hồ tiếp tục chạy khi đóng tab. Nộp bài để xem đáp án và tự chấm từng ý tự luận.</p>
<p><kbd>Ctrl K</kbd> tìm kiếm không dấu. Khi xem PDF, dùng <kbd>←</kbd> <kbd>→</kbd> để lật trang, <kbd>Ctrl F</kbd> để tìm chữ và <kbd>Esc</kbd> để đóng.</p>
<p>Tiến độ Zstudy và LearnPack lưu trong trình duyệt tại địa chỉ hiện tại. <a href="#settings">Xuất bản sao</a> trước khi đổi trình duyệt hoặc xóa dữ liệu web.</p></div>`);
act.search=()=>{
 const d=dialog(`<div class="searchbar">${icon('search',21)}<input id="lookup" type="search" placeholder="Tìm bài, khái niệm, câu hỏi, SQL, tài liệu…" aria-label="Nhập nội dung tìm kiếm" autofocus>${smallBtn('close','Đóng','x')}</div><div id="hits"></div>`,'lookup');
 const items=[
   ...Object.entries(names).map(([id,n])=>[n,'Điều hướng',id,'','compass']),
   ...L.map(l=>[l.title,'LearnPack · Chương '+l.ch,'knowledge/l/'+l.id,l.points.flat().join(' ')+' '+l.case,'sparkles']),
   ...L.map(l=>[l.title,'Tóm tắt Zstudy · Chương '+l.ch,'lesson/'+l.id,l.points.flat().join(' ')+' '+l.case,'book-marked']),
   ...lab.tasks.map(t=>[t.title,'SQL · '+t.id.toUpperCase(),'sql/'+t.id,t.prompt,'square-terminal']),
   ...[...qs.values()].map(q=>[q.title||q.prompt,'Câu hỏi · Chương '+q.ch,'single/'+q.id,q.prompt+' '+q.why,'pencil-line']),
   ...Object.entries(sources).map(([id,s])=>[s.title,'Tài liệu','@'+id+':1',s.info,'file-text'])
 ];
 const input=$('#lookup',d),hits=$('#hits',d);
 function find(){
   const v=norm(input.value), terms=v.split(' ');
   const ranked=items.map((item,i)=>{
     const title=norm(item[0]),full=title+' '+norm(item[1]+' '+item[3]);
     const score=!v?(i<8?1:0):title===v?10:title.includes(v)?6:terms.every(x=>title.includes(x))?4:terms.every(x=>full.includes(x))?1:0;
     return {item,score};
   }).filter(x=>x.score).sort((a,b)=>b.score-a.score);
   hits.innerHTML=`<div class="tiny-label">${v?ranked.length+' kết quả':'Truy cập nhanh'}</div>`+ranked.slice(0,65).map(({item:[label,kind,link,_,ic]})=>{
     let inner=`${icon(ic,18)}<span><b>${esc(label.slice(0,145))}</b><small>${kind}</small></span>${icon('chevron-right',16)}`;
     return link[0]==='@'?`<button class="hit" data-do="doc" data-id="${link.slice(1)}">${inner}</button>`:`<a class="hit" href="#${link}">${inner}</a>`;
   }).join('')+(ranked.length?'':'<p class="muted">Thử tìm “bao đóng”, “JOIN” hoặc “HK191”.</p>');
 }
 input.oninput=find;input.onkeydown=e=>{if(e.key==='Enter')$('.hit',hits)?.click();if(e.key==='ArrowDown'){e.preventDefault();$('.hit',hits)?.focus()}};
 hits.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();(e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling)?.focus()}};
 find();
};

screens.settings=()=>{
  main(head('Cài đặt','Dữ liệu Zstudy và LearnPack được lưu riêng trong trình duyệt trên máy này.')+`
  <div class="settings-list">
    <section class="panel padded flow"><h2>Tiến độ và ghi chú</h2>
    <p>${countRead()}/${L.length} bài đã học · ${Object.keys(state.track).length} câu đã luyện · ${state.history.length} bài thi · ${Object.keys(state.notes).length} ghi chú · ${savedCount()} mục đã lưu</p>
    <div class="actions">${action('export','Xuất bản sao','download','','btn primary')}${action('import','Nhập bản sao','upload')}<input type="file" accept=".json,application/json" id="restore" hidden></div>
    <p class="caption">Bản sao JSON chứa tiến độ, câu trả lời, mã SQL, bài thi, ghi chú và dữ liệu LearnPack (tiến độ, ghi chú, lịch ôn). Thời hạn của đề đang chạy vẫn được giữ khi chuyển máy.</p></section>
    <section class="panel padded flow"><h2>Giao diện &amp; lối học</h2><div class="actions"><a class="btn" href="#knowledge">${icon('sparkles',17)} Mở LearnPack</a><a class="btn" href="#chapters">${icon('book-marked',17)} Tóm tắt Zstudy</a>${action('theme','Đổi sáng / tối','moon')}${action('help','Hướng dẫn','circle-help')}</div></section>
    <section class="panel padded flow"><h2>Về học liệu CO2013</h2>
      <p>Dựa trên đề cương HK261, 11 bộ slide chính, Lab 2 và giáo trình Elmasri &amp; Navathe ấn bản 7. Các đề, quiz và slide cũ được phân nhóm trong <a href="#library">Thư viện</a>.</p>
      <p><a href="#knowledge">Tổng hợp kiến thức</a> dùng LearnPack để trình bày 48 bài, câu hỏi luyện tập, ghi chú và lịch ôn lại. <a href="#chapters">Tóm tắt Zstudy</a> giữ bản tóm tắt nhanh và liên kết trực tiếp tới slide, giáo trình.</p>
      <p>Đề luyện, câu hỏi biên soạn và lời giải tiếng Việt hỗ trợ tự học. Khi đối chiếu, ưu tiên đề cương và slide hiện hành. Không nộp lời giải mẫu thay cho bài tự làm.</p>
      <p class="caption">Zstudy chạy cục bộ. Sử dụng Inter, Lucide, CodeMirror, PDF.js, SQLite và LearnPack (MIT). Thông tin giấy phép kèm trong thư mục <code>web/assets</code> và <code>web/learnpack</code>.</p>
    </section>
    <section class="panel padded flow"><h2>Đặt lại dữ liệu</h2><p>Xóa tiến độ Zstudy và dữ liệu LearnPack (tiến độ, ghi chú, lịch ôn) tại địa chỉ hiện tại. Các tệp học liệu vẫn được giữ.</p>${action('reset','Xóa tiến độ','trash-2','','btn red')}</section>
  </div>`);
  $('#restore').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    try{
      if(f.size>15000000)throw Error();
      const next=JSON.parse(await f.text(),(k,v)=>{if(['__proto__','constructor','prototype'].includes(k))throw Error();return v});
      if(next.schema!==1||!Array.isArray(next.history)||!next.sessions)throw Error();
      for(const [k,v] of Object.entries(initState()))if(typeof next[k]!==typeof v||!next[k]&&typeof v==='object'||Array.isArray(v)!==Array.isArray(next[k]))throw Error();
      if(!Object.keys({...next.read,...next.track,...next.notes,...next.saved,...next.drafts,...next.passed,...next.pages}).every(k=>/^[\w-]+$/.test(k)))throw Error();
      if(![next.lastLesson,next.lastSql,...Object.values(next.notes),...Object.values(next.drafts)].every(x=>typeof x==='string'))throw Error();
      if(![...next.history,...Object.values(next.sessions)].every(s=>s&&/^[\w-]+$/.test(s.id)&&Array.isArray(s.ids)&&s.ids.every(x=>typeof x==='string'&&/^[\w-]+$/.test(x))&&s.answers&&s.marks))throw Error();
      const lp=next.learnpack;delete next.learnpack;
      if(lp!=null){
        if(typeof lp!=='object'||Array.isArray(lp))throw Error();
        for(const [k,v] of Object.entries(lp)){
          if(!k.startsWith('co2013:'))throw Error();
          if(k.startsWith('co2013:code:')){if(typeof v!=='string')throw Error()}
          else if(!v||typeof v!=='object'||Array.isArray(v))throw Error();
        }
      }
      confirmBox('Nhập bản sao?',`Thay thế dữ liệu hiện tại bằng bản sao gồm ${next.history.length} lượt thi, ${Object.keys(next.track).length} câu đã luyện${lp?' và dữ liệu LearnPack':''}.`,'Nhập dữ liệu',async()=>{
        try{
          if(lp)await restoreLearnPackData(lp);
          localStorage.setItem(key,JSON.stringify(next));location.reload();
        }catch{toast('Không đủ dung lượng hoặc không khôi phục được dữ liệu LearnPack.')}
      });
    }catch{toast('Tệp không phải bản sao Zstudy hợp lệ.')}finally{e.target.value=''}
  };
};
act.export=async()=>{
 await syncFromLearnPack().catch(()=>{});
 let lp=null;
 try{lp=await exportLearnPackData()}catch{}
 const payload=lp?{...state,learnpack:lp}:state;
 const url=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='Zstudy-CO2013-'+new Date().toISOString().slice(0,10)+'.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),2000);
};
act.import=()=>$('#restore').click();
act.reset=()=>confirmBox('Xóa tiến độ trên máy này?','Lịch sử, ghi chú, bài đang làm, mã SQL, tiến độ và ghi chú LearnPack sẽ bị xóa. Hãy xuất bản sao nếu bạn muốn giữ lại.','Xóa tiến độ',async()=>{
  Object.assign(state,initState());save();
  try{await clearLearnPackData()}catch{}
  redraw();toast('Đã đặt lại tiến độ');
},true);
await syncFromLearnPack();
render();

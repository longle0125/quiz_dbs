import {glossary,conceptHits} from './glossary.js';
import {activeCourse} from './subjects.js';
import {subject,catalog,has,$,$$,esc,txt,icon,norm,course,sources,lab,C,L,Q,ls,qs,ts,state,initState,save,toast,wrong,savedCount,countRead,themeKey,
  action,smallBtn,empty,head,dialog,confirmBox,route,go,act,screens,hooks,redraw,refreshNav,main,resultTitle,datestr,key} from './core.js';
import './library.js';
import {syncFromLearnPack,leaveLearnPack,exportLearnPackData,restoreLearnPackData,clearLearnPackData} from './knowledge.js';
import './study.js';
import './quiz.js';
if(has('sqlLab'))await import('./lab.js');
if(has('databaseTools'))await import('./tools.js');

const menu=[
  ['Học tập',['home','Tổng quan','layout-dashboard'],['knowledge','Tổng hợp kiến thức','sparkles'],['chapters','Tóm tắt Zstudy','book-marked'],['practice','Luyện tập','pencil-line'],...(has('sqlLab')?[['sql','Phòng SQL','square-terminal']]:[]),...(has('pythonLab')?[['coding','Phòng Python','square-terminal']]:[]),['exam','Thi thử','clipboard-list']],
  ['Tài nguyên',...(glossary?[['concepts','Khái niệm','book-open']]:[]),...(screens.tools?[['tools','Công cụ','calculator']]:[]),...(has('library')?[['library','Thư viện','library-big']]:[]),['notes','Sổ ôn tập','notebook-text'],['history','Lịch sử thi','history']]
];
const names=Object.fromEntries(menu.flatMap(([, ...items])=>items.map(([id,title])=>[id,title])));
names.settings='Cài đặt';names.subjects='Chọn môn học';
const parent={single:'practice',chapter:'chapters',lesson:'chapters',run:'practice',test:'exam',result:'history',cards:'chapters'};
function nav(){
  const [key='home',part]=route();
  const active=(key==='run'&&part==='exam')?'exam':parent[key]||key;
  $('#sidebar').innerHTML=`
    <div class="sidebrand"><a href="#home" class="brand"><img alt="" src="/assets/mark.svg" width="37" height="37">Zstudy</a><button class="icon-btn mobile" data-do="menu" aria-label="Đóng menu">${icon('x')}</button></div>
    <nav>${menu.map(([group,...links])=>`<section><div class="nav-label">${group}</div>${links.map(([id,title,ic])=>`<a class="nav-link ${active===id?'active':''}" ${active===id?'aria-current="page"':''} href="#${id}">${icon(ic,20)}<span>${title}</span>${id==='notes'&&wrong().length?`<small>${wrong().length}</small>`:''}${id==='exam'&&state.sessions.exam?'<i class="pulse"></i>':''}</a>`).join('')}</section>`).join('')}</nav>
    <div class="side-foot">
      <a class="nav-link ${active==='settings'?'active':''}" href="#settings">${icon('settings',20)}<span>Cài đặt</span></a>
      <div class="side-course"><span class="school-icon">${icon(subject.icon,22)}</span><div><strong>${esc(subject.code)}</strong><span>${esc(subject.term.replace('HK','Học kỳ '))}</span></div>
      ${has('library')?smallBtn('doc','Đề cương môn học','arrow-up-right','sy:1'):smallBtn('choose-subject','Đổi môn học','chevrons-up-down')}</div>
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
    ${activeCourse()}
    <button class="finder" data-do="search" aria-label="Tìm kiếm">${icon('search',17)}<span>Tìm bài học, câu hỏi…</span><kbd>Ctrl K</kbd></button>
    ${smallBtn('theme',dark?'Chế độ sáng':'Chế độ tối',dark?'sun':'moon')}
    ${smallBtn('help','Hướng dẫn sử dụng','circle-help')}
    </div>`;
  document.title=(sub||names[active]||'Tổng quan')+' · Zstudy '+subject.code;
}
let renderSeq=0;
function render(keep=false){
  const [key='home',...parts]=route();
  if(key==='main'||key==='s'&&/^#s\/[a-z]/.test(location.hash))return;
  if(!Object.hasOwn(screens,key)||key==='library'&&!has('library')){
    history.replaceState(null,'','#home');return render();
  }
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
window.addEventListener('hashchange',async event=>{
  if($('#lesson-glossary')?.syncHash?.(event))return;
  const seq=++navSeq;
  if(document.body.dataset.view==='knowledge'){
    await leaveLearnPack().catch(()=>{});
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
<p>Dùng nút <b>${esc(subject.code)}</b> ở thanh trên để đổi môn. Mỗi môn có tiến độ, lịch sử thi và ghi chú riêng.</p>
<p><b><a href="#chapters">Tóm tắt Zstudy</a></b> giúp tra nhanh từng bài và luyện thẻ ghi nhớ.</p>
<p><b><a href="#practice">Luyện tập</a></b> cho phép lọc dạng bài. Bấm Kiểm tra để xem lời giải. Câu chưa đúng vào <a href="#notes">Sổ ôn tập</a>. Bấm biểu tượng dấu trang để giữ một câu kể cả khi đã làm đúng.</p>
${has('sqlLab')?'<p><b><a href="#sql">Phòng SQL</a></b> dùng SQLite. Chạy thử với <kbd>Ctrl Enter</kbd>, chấm bài với <kbd>Shift Enter</kbd>. Các bài viết T-SQL có lời giải riêng trong phần luyện tập.</p>':''}
${has('pythonLab')?'<p><a href="#coding">Phòng Python</a> mở từng bài trong LearnPack. Viết mã, chạy thử và dùng kiểm thử của bài để chấm.</p>':''}
<p><b><a href="#exam">Thi thử</a></b> lưu bài sau mỗi thay đổi. Đồng hồ tiếp tục chạy khi đóng tab. Nộp bài để xem đáp án và lời giải.</p>
<p><kbd>Ctrl K</kbd> tìm kiếm không dấu. Khi xem PDF, dùng <kbd>←</kbd> <kbd>→</kbd> để lật trang, <kbd>Ctrl F</kbd> để tìm chữ và <kbd>Esc</kbd> để đóng.</p>
<p>Tiến độ Zstudy và LearnPack lưu trong trình duyệt tại địa chỉ hiện tại. <a href="#settings">Xuất bản sao</a> trước khi đổi trình duyệt hoặc xóa dữ liệu web.</p></div>`);
act.search=()=>{
 const d=dialog(`<div class="searchbar">${icon('search',21)}<input id="lookup" type="search" placeholder="Tìm bài, khái niệm, câu hỏi, bài thực hành…" aria-label="Nhập nội dung tìm kiếm" autofocus>${smallBtn('close','Đóng','x')}</div><div id="hits"></div>`,'lookup');
 const items=[
   ...Object.entries(names).map(([id,n])=>[n,'Điều hướng',id,'','compass']),
   ...conceptHits(),
   ...L.map(l=>[l.title,'LearnPack · Chương '+l.ch,'knowledge/l/'+l.id,l.points.flat().join(' ')+' '+l.case,'sparkles']),
   ...L.map(l=>[l.title,'Tóm tắt Zstudy · Chương '+l.ch,'lesson/'+l.id,l.points.flat().join(' ')+' '+l.case,'book-marked']),
   ...(course.code||[]).map(t=>[t.title,'Python · Chương '+t.ch,'knowledge/l/'+t.lesson+'?exercise='+t.id,t.prompt,'square-terminal']),
   ...lab.tasks.map(t=>[t.title,'SQL · '+t.id.toUpperCase(),'sql/'+t.id,t.prompt,'square-terminal']),
   ...[...qs.values()].map(q=>[q.title||q.prompt,'Câu hỏi · Chương '+q.ch,'single/'+q.id,q.prompt+' '+q.why,'pencil-line']),
   ...Object.entries(sources).map(([id,s])=>[s.title,'Tài liệu','@'+id+':1',s.info,'file-text'])
 ];
 const input=$('#lookup',d),hits=$('#hits',d);
 function find(){
   const v=norm(input.value), terms=v.split(' ');
   const ranked=items.map((item,i)=>{
     const title=norm(item[0]),full=title+' '+norm(item[1]+' '+item[3]);
     const score=!v?(i<8?1:0):title===v?10:item[5]?.some(alias=>norm(alias)===v)?9:title.includes(v)?6:terms.every(x=>title.includes(x))?4:terms.every(x=>full.includes(x))?1:0;
     return {item,score};
   }).filter(x=>x.score).sort((a,b)=>b.score-a.score);
   hits.innerHTML=`<div class="tiny-label">${v?ranked.length+' kết quả':'Truy cập nhanh'}</div>`+ranked.slice(0,65).map(({item:[label,kind,link,_,ic]})=>{
     let inner=`${icon(ic,18)}<span><b>${esc(label.slice(0,145))}</b><small>${esc(kind)}</small></span>${icon('chevron-right',16)}`;
     return link[0]==='@'?`<button class="hit" data-do="doc" data-id="${link.slice(1)}">${inner}</button>`:`<a class="hit" href="#${link}">${inner}</a>`;
   }).join('')+(ranked.length?'':'<p class="muted">Thử tìm “bao đóng”, “JOIN” hoặc “HK191”.</p>');
 }
 input.oninput=find;input.onkeydown=e=>{if(e.key==='Enter')$('.hit',hits)?.click();if(e.key==='ArrowDown'){e.preventDefault();$('.hit',hits)?.focus()}};
 hits.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();(e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling)?.focus()}};
 find();
};

screens.settings=()=>{
  main(head('Cài đặt',`Dữ liệu ${esc(subject.code)} được lưu trong trình duyệt trên máy này.`)+`
  <div class="settings-list">
    <section class="panel padded flow"><h2>Tiến độ và ghi chú</h2>
    <p>${countRead()}/${L.length} bài đã học · ${Object.keys(state.track).length} câu đã luyện · ${state.history.length} bài thi · ${Object.keys(state.notes).length} ghi chú · ${savedCount()} mục đã lưu</p>
    <div class="actions">${action('export','Xuất bản sao','download','','btn primary')}${action('import','Nhập bản sao','upload')}<input type="file" accept=".json,application/json" id="restore" hidden></div>
    <p class="caption">Bản sao JSON chỉ chứa dữ liệu môn ${esc(subject.code)}, gồm tiến độ, câu trả lời, mã bài tập, lịch sử thi, ghi chú và lịch ôn LearnPack. Thời hạn của đề đang chạy vẫn được giữ khi chuyển máy.</p></section>
    <section class="panel padded flow"><h2>Giao diện &amp; lối học</h2><div class="actions"><a class="btn" href="#knowledge">${icon('sparkles',17)} Mở LearnPack</a><a class="btn" href="#chapters">${icon('book-marked',17)} Tóm tắt Zstudy</a>${action('theme','Đổi sáng / tối','moon')}${action('help','Hướng dẫn','circle-help')}</div></section>
    <section class="panel padded flow"><h2>Về học liệu ${esc(subject.code)}</h2>
      <p>${esc(subject.material)}</p>
      <p><a href="#knowledge">Tổng hợp kiến thức</a> gồm ${L.length} bài đọc trong LearnPack, bài tập, ghi chú và lịch ôn. <a href="#chapters">Tóm tắt Zstudy</a> giúp tra cứu nhanh.</p>
      <p>Đề luyện, câu hỏi biên soạn và lời giải tiếng Việt hỗ trợ tự học. Khi đối chiếu, ưu tiên đề cương và slide hiện hành. Không nộp lời giải mẫu thay cho bài tự làm.</p>
      <p class="caption">Zstudy chạy cục bộ. Sử dụng Inter, Lucide, CodeMirror, PDF.js, SQLite và LearnPack (MIT). Thông tin giấy phép kèm trong thư mục <code>web/assets</code> và <code>web/learnpack</code>.</p>
    </section>
    <section class="panel padded flow"><h2>Đặt lại dữ liệu</h2><p>Chỉ xóa tiến độ ${esc(subject.code)} tại địa chỉ hiện tại. Các tệp học liệu vẫn được giữ.</p>${action('reset','Xóa tiến độ','trash-2','','btn red')}</section>
  </div>`);
  $('#restore').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    try{
      if(f.size>15000000)throw Error();
      const next=JSON.parse(await f.text(),(k,v)=>{if(['__proto__','constructor','prototype'].includes(k))throw Error();return v});
      if((next.subjectId??catalog.default)!==subject.id){toast('Bản sao thuộc môn khác. Hãy đổi môn trước khi nhập.');return}
      delete next.subjectId;
      if(next.schema!==1||!Array.isArray(next.history)||!next.sessions)throw Error();
      for(const [k,v] of Object.entries(initState()))if(typeof next[k]!==typeof v||!next[k]&&typeof v==='object'||Array.isArray(v)!==Array.isArray(next[k]))throw Error();
      if(!Object.keys({...next.read,...next.track,...next.notes,...next.saved,...next.drafts,...next.passed,...next.pages}).every(k=>/^[\w-]+$/.test(k)))throw Error();
      if(![next.lastLesson,next.lastSql,...Object.values(next.notes),...Object.values(next.drafts)].every(x=>typeof x==='string'))throw Error();
      const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
      if(has('sqlLab')&&!(await import('./sql-exam.js')).validSQLPrefs(next.prefs))throw Error();
      const tracker=next.prefs.learnpack;
      if(tracker&&(!record(tracker.read)||!record(tracker.quiz)))throw Error();
      if(next.prefs.fd&&!Array.isArray(next.prefs.fd))throw Error();
      for(const s of [...next.history,...Object.values(next.sessions)]){
        if(!record(s)||!/^[\w-]+$/.test(s.id)||!['single','practice','exam'].includes(s.kind)||
          typeof s.title!=='string'||!Array.isArray(s.ids)||!s.ids.length||!s.ids.every(id=>qs.has(id))||
          !Number.isInteger(s.pos)||s.pos<0||s.pos>=s.ids.length||
          ![s.start,s.end,s.deadline].every(Number.isFinite)||
          ![s.answers,s.marks,s.strokes,s.checked,s.rubrics,s.recorded].every(record))throw Error();
        for(const [id,value] of Object.entries(s.answers)){
          const q=qs.get(id);
          if(!q||!s.ids.includes(id)||(q.kind==='choice'?!Number.isInteger(value)||value<0||value>=q.options.length:typeof value!=='string'))throw Error();
        }
        for(const lines of Object.values(s.strokes))if(!Array.isArray(lines)||!lines.every(Array.isArray))throw Error();
        for(const row of Object.values(s.rubrics))if(!Array.isArray(row?.ticks))throw Error();
      }
      const lp=next.learnpack;delete next.learnpack;
      if(lp!=null){
        if(typeof lp!=='object'||Array.isArray(lp))throw Error();
        for(const [k,v] of Object.entries(lp)){
          if(!k.startsWith(subject.pack+':'))throw Error();
          const suffix=k.slice(subject.pack.length+1);
          if(suffix.startsWith('code:')){if(typeof v!=='string')throw Error()}
          else if(suffix==='state'){
            if(!record(v)||!Array.isArray(v.done)||!v.done.every(id=>ls.has(id)))throw Error();
            if(v.passed&&!Array.isArray(v.passed))throw Error();
            for(const name of ['study','pomodoros','quizAttempts','review'])if(v[name]&&!record(v[name]))throw Error();
          }else if(!/^(note|trash):/.test(suffix)||typeof v?.html!=='string')throw Error();
        }
      }
      confirmBox('Nhập bản sao?',`Thay thế dữ liệu hiện tại bằng bản sao gồm ${next.history.length} lượt thi, ${Object.keys(next.track).length} câu đã luyện${lp?' và dữ liệu LearnPack':''}.`,'Nhập dữ liệu',async()=>{
        try{
          const before=localStorage.getItem(key);
          localStorage.setItem(key,JSON.stringify(next));
          if(lp&&!await restoreLearnPackData(lp)){
            if(before===null)localStorage.removeItem(key);else localStorage.setItem(key,before);
            throw Error();
          }
          location.reload();
        }catch{toast('Không đủ dung lượng hoặc không khôi phục được dữ liệu LearnPack.')}
      });
    }catch{toast('Tệp không phải bản sao Zstudy hợp lệ.')}finally{e.target.value=''}
  };
};
act.export=async()=>{
 await syncFromLearnPack().catch(()=>{});
 let lp=null;
 try{lp=await exportLearnPackData()}catch{}
 const payload={...state,subjectId:subject.id,...(lp?{learnpack:lp}:{})};
 const url=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='Zstudy-'+subject.code+'-'+new Date().toISOString().slice(0,10)+'.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),2000);
};
act.import=()=>$('#restore').click();
act.reset=()=>confirmBox('Xóa tiến độ '+esc(subject.code)+'?','Lịch sử, ghi chú, bài đang làm, mã bài tập và dữ liệu LearnPack của môn này sẽ bị xóa. Các môn khác vẫn được giữ.','Xóa tiến độ',async()=>{
  if(!await clearLearnPackData()){toast('Không xóa được dữ liệu LearnPack. Tiến độ vẫn được giữ.');return}
  Object.assign(state,initState());save();
  redraw();toast('Đã đặt lại tiến độ');
},true);
await syncFromLearnPack();
render();

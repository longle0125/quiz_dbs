import {$,esc,icon,mark,link,cmd,only,empty,bar,pct,heading,closeDialog,toast,on,emit,route,go,view,roman,icons,data,KEY,state,save,init,readProgress,progress,known,wrong,saved,cname,refs} from './core.js'
import './quiz.js'
import './library.js'
import './labs.js'
import './paths.js'
import './guide.js'
import './progress.js'

 const pages={home:'Tổng quan',chapters:'Chương học',guide:'Ôn nhanh',lesson:'Bài học',quiz:'Luyện trắc nghiệm',exam:'Thi thử',play:'Làm bài',result:'Kết quả',cards:'Thẻ ghi nhớ',labs:'Thực hành',book:'Học liệu',saved:'Sổ ôn tập',history:'Lịch sử',progress:'Tiến độ ôn thi',settings:'Dữ liệu cá nhân',tools:'Công cụ mở'}
 function navItem(id,ic,label=pages[id],count=''){
  let current=route()[0]||'home'
  if(current==='lesson')current='chapters'
  if(current==='play')current=state.session?.exam?'exam':'quiz'
  if(current==='result'||current==='history')current='progress'
  return `<a href="#${id}" class="nav ${current===id?'selected':''}" ${current===id?'aria-current="page"':''}>${icon(ic,20)}${label}${count?`<span class="counter">${count}</span>`:''}</a>`
 }
 function frame(){
  const [p,sub]=route()
  const n=p==='lesson'?data.l[sub]?.n:p==='chapters'?Number(sub):0
  document.documentElement.dataset.theme=state.theme
  document.title=(p==='lesson'?data.l[sub]?.title:pages[p])||'Quản trị mạng'
  document.title+=' · NetStudy CO3151'
  $('#sidebar').innerHTML=`<a class="brand" href="#home"><img src="/mark.svg" alt="" width="37" height="37"><b>Net<span>Study</span></b></a>
  <nav><span class="nav-label">Học tập</span>
  ${navItem('home','layout-dashboard')}
  ${navItem('chapters','book-open')}
  ${navItem('guide','zap')}
  ${navItem('quiz','list-checks')}
  ${navItem('cards','layers')}
  ${navItem('labs','square-terminal')}
  ${navItem('exam','timer')}
  <span class="nav-label">Cá nhân</span>
  ${navItem('saved','bookmark',pages.saved,wrong().length)}
  ${navItem('progress','chart-no-axes-combined','Tiến độ & lịch sử')}
  <span class="nav-label">Tài nguyên</span>
  ${navItem('book','library-big','Thư viện PDF')}
  ${navItem('tools','puzzle')}
  </nav>
  <div class="sidefoot">${navItem('settings','settings-2','Lưu & khôi phục')}<a href="#book/intro" class="classid"><b>CO</b><span>Quản trị mạng<small>CO3151 · HK261</small></span>${icon('info',16)}</a></div>`
  $('#bar').innerHTML=`<div class="crumb">${only('menu','Mở trình đơn','menu','icon-btn menu')}<span>${n?link('chapters','Chương học','','plain')+(icon('chevron-right',16))+cname(n):pages[p]||'Tổng quan'}</span></div><div class="top-actions">
  ${state.session&&p!=='play'?link('play',state.session.exam?'Đang thi':'Tiếp tục',state.session.exam?'timer':'play','btn small tint live'):''}
  <button type="button" data-act="search" class="searchbar" aria-label="Tìm kiếm">${icon('search',17)}<span>Tìm kiến thức, câu hỏi...</span><kbd>Ctrl K</kbd></button>
  ${only('theme',state.theme==='dark'?'Giao diện sáng':'Giao diện tối',state.theme==='dark'?'sun':'moon')}
  </div>`
 }
 on('frame',frame)
 function chapterRow(c){
  const done=progress(c.lessons),all=c.lessons.length
  return `<a class="chapterrow" href="#chapters/${c.n}">${mark(icons[c.n],c.n)}
  <div class="grow"><div class="tiny">Chương ${roman[c.n]}</div><h3>${esc(c.title)}</h3>
  <span class="smalltext">${all} bài học <i>·</i> ${c.questions.length} câu hỏi</span></div>
  <div class="row-progress"><span>${done}/${all} bài</span>${bar(done,all)}</div>${icon('chevron-right',18)}</a>`
 }
 function lessonRows(c){
  return c.lessons.map((l,i)=>`<a class="lessonrow" href="#lesson/${l.id}"><span class="index ${state.done[l.id]?'isdone':''}">${state.done[l.id]?icon('check',18):String(i+1).padStart(2,'0')}</span>
  <div class="grow"><h3>${esc(l.title)}</h3><p>${esc(l.lead)}</p><div class="meta">${icon('file-text',14)} ${l.refs[0][0]} · tr. ${l.refs[0][1]}–${l.refs[0][2]} <i>·</i> ${l.questions.length} câu hỏi ${l.labs.length?`<i>·</i> ${icon('code-xml',16)} ${l.labs.length} bài lập trình`:''}</div></div>${icon('chevron-right')}</a>`).join('')
 }
 function progressPanel(){
  const total=data.lessons.length,done=progress(),per=pct(done,total)
  const answered=data.questions.filter(q=>state.record[q.id]).length,correct=data.questions.filter(known).length
  return `<section class="panel pad progresscard"><div class="rowtitle"><h2>Tiến độ ôn tập</h2>${link('progress','Chi tiết','chart-column','textlink')}</div><div class="progressbody">
    <div class="ring" style="--fill:${per}%" role="img" aria-label="${per}% số bài học"><div><strong>${per}<small>%</small></strong><span>Hoàn thành</span></div></div>
    <div class="stats">
    <span>${icon('book-open',17)} Bài đã học <b>${done}<small> / ${total}</small></b></span>
    <span>${icon('circle-check',17)} Câu đã làm <b>${answered}<small> / ${data.questions.length}</small></b></span>
    <span>${icon('target',17)} Tỷ lệ đúng <b title="Theo lần trả lời gần nhất">${answered?pct(correct,answered)+'%':'—'}</b></span>
    </div></div>
    ${wrong().length?link('quiz/wrong',`Ôn lại ${wrong().length} câu sai`,'refresh-cw','btn tint full'):''}
  </section>`
 }
 function resume(){
  const next=state.done[state.last]?data.lessons.find(l=>!state.done[l.id]):data.l[state.last]
  if(!next)return link('exam','Làm đề tổng hợp','timer','btn primary full')
  return `<section class="panel pad continue"><div class="eyebrow">${icon('book-marked',16)}${state.last==='oamp'&&!progress()?'Gợi ý bắt đầu':'Bài tiếp theo'}</div>
   <h3>${esc(next.title)}</h3><p>${cname(next.n)} · ${next.terms.length} ý chính</p>${link('lesson/'+next.id,'Mở bài học '+icon('arrow-right',16),'','textlink')}</section>`
 }
 function home(){
  const start=state.done[state.last]?data.lessons.find(l=>!state.done[l.id])||data.lessons[0]:data.l[state.last]
  view(`<section class="hero"><div class="hero-inner">
   <span class="hero-tag"><span class="dot"></span>CO3151 <i></i> Học kỳ 261</span>
   <h1>Quản trị mạng</h1>
   <div class="hero-meta"><span>${icon('book-open',17)}9 chương</span><span>${icon('list-checks',18)}${data.questions.length} câu hỏi</span><span>${icon('square-terminal',17)}${data.labs.length} bài Python</span></div>
   <div class="actions">${link(state.session?'play':'lesson/'+start.id,(state.session?'Tiếp tục làm bài':progress()||state.last!=='oamp'?'Tiếp tục học':'Bắt đầu học')+icon('arrow-right',17),'','btn white')}${link('exam','Thi thử 90 phút','timer','btn ghost')}</div></div></section>
   <div class="quickgrid">${[['quiz','list-checks','Luyện trắc nghiệm','Chọn chương và số câu',1],['cards','layers','Thẻ ghi nhớ',data.cards.length+' khái niệm',2],['labs','square-terminal','Thực hành','CLI, Python và tính toán',3]].map(([p,ic,t,d,c])=>`<a class="quick panel" href="#${p}">${mark(ic,c)}<div class="grow"><h3>${t}</h3><p>${d}</p></div>${icon('chevron-right',17)}</a>`).join('')}</div>
   <div class="twocol"><section><div class="rowtitle"><h2>Nội dung học phần</h2>${link('chapters','Xem tất cả '+icon('arrow-right',15),'','textlink')}</div>
   <div class="panel chapterlist">${data.chapters.map(chapterRow).join('')}</div></section>
   <aside class="stack">${progressPanel()}${resume()}
   <section class="panel pad"><h2>Thông tin kỳ thi</h2><div class="stats"><span>Hình thức<b>Trắc nghiệm</b></span><span>Thời gian<b>90 phút</b></span><span>Trọng số cuối kỳ<b>50%</b></span></div>
   ${link('book/intro','Xem đề cương '+icon('arrow-right',16),'','textlink')}</section></aside></div>`)
 }
 on('home',home)
 on('chapters',n=>{
  const c=data.chapters[n-1]
  if(!c)return view(heading('CO3151 · Học kỳ 261','Chương học','Học theo thứ tự slide hoặc chọn một chương để ôn riêng.',link('book/intro','Đề cương','file-text'))+
   `<div class="chaptergrid">${data.chapters.map(c=>`<a class="panel pad chaptertile" href="#chapters/${c.n}"><div class="rowtitle">${mark(icons[c.n],c.n)}<span class="tiny">${cname(c.n)}</span>${icon('arrow-right')}</div><h2>${esc(c.title)}</h2><p>${esc(c.summary)}</p><div class="meta">${progress(c.lessons)}/${c.lessons.length} bài <i>·</i> ${c.questions.length} câu hỏi <i>·</i> ${c.cards.length} thẻ</div>${bar(progress(c.lessons),c.lessons.length)}</a>`).join('')}</div>`)
  view(`<div class="rowtitle">${link('chapters','Tất cả chương','arrow-left','plain')}${mark(icons[c.n],c.n)}</div>`+heading(cname(c.n),esc(c.title),esc(c.summary))+
    `<div class="actions gapbelow">${link('quiz/ch/'+n,'Luyện '+c.questions.length+' câu','list-checks','btn primary')}${link('guide/'+n,'Ôn nhanh','zap')}${link('cards/'+n,'Ôn thẻ','layers')}${link('labs/ch/'+n,'Thực hành','square-terminal')}${data.status.addons.quizdown?link('tools/quizdown/'+n,'Quizdown','puzzle'):''}</div>
    <div class="rowtitle"><h2>${c.lessons.length} bài học</h2><span class="muted">${progress(c.lessons)} bài đã học</span></div><div class="panel">${lessonRows(c)}</div>`)
 })
 on('lesson',id=>{
  const l=data.l[id]
  if(!l||!Object.hasOwn(data.l,id))return go('chapters')
  if(state.last!==l.id){state.last=l.id;save()}
  const c=data.chapters[l.n-1],pos=c.lessons.indexOf(l)
  const before=data.lessons[l.idx-1],after=data.lessons[l.idx+1]
  const [src,a,b]=l.refs[0]
  const ll=link('chapters/'+l.n,esc(c.title),'arrow-left','plain')
  view(`<div class="rowtitle">${ll}${only('print','In bài học','file-down')}</div>
    <div class="twocol reading"><article>
    <div class="eyebrow">${cname(c.n)} · Bài ${pos+1} / ${c.lessons.length}</div>
    <h1>${esc(l.title)}</h1><p class="lead">${esc(l.lead)}</p>
    <div class="panel pad content">
    ${l.terms.map(([t,d])=>`<section><h3>${esc(t)}</h3><p>${esc(d)}</p></section>`).join('')}
    ${l.code?`<pre>${esc(l.code)}</pre>`:''}
    <details class="case"><summary>${icon('lightbulb',20)}<span><span class="tiny">Tự giải tình huống</span>${esc(l.case)}</span>${icon('chevron-down',16)}</summary><p>${esc(l.answer)}</p></details>
    <div class="notice">${icon('triangle-alert',19)}<div><b>Dễ nhầm</b><p>${esc(l.warn)}</p></div></div>
    <h3>Đọc đối chiếu</h3>${refs(l)}
    </div>
    <div class="panel pad note"><label for="note">${icon('notebook-pen',18)} Ghi chú của bạn</label><textarea id="note" rows="3" maxlength="6000" placeholder="Ghi công thức, ví dụ hoặc điều còn vướng...">${esc(state.notes[id])}</textarea><small id="note-state">Tự lưu trong trình duyệt</small></div>
    <div class="rowtitle bottomnav">${before?link('lesson/'+before.id,'Bài trước','chevron-left','btn small'):'<span></span>'}
    ${cmd('done:'+id,state.done[id]?'Đã học':'Đánh dấu đã học',state.done[id]?'circle-check':'check','btn small '+(state.done[id]?'success':'tint'))}
    ${after?link('lesson/'+after.id,'Bài tiếp '+icon('chevron-right',16),'','btn primary small'):link('exam','Thi thử','timer','btn primary small')}</div></article>
    <aside class="stack"><div class="panel slidecard"><button class="slidepreview" data-act="slide:${src}:${a}:${a}:${b}"><img src="/slides/${src}-${a}.webp" alt="Slide ${src} trang ${a}"><span>${icon('expand',18)}</span></button><div class="pad"><h3>Slide ${src} · trang ${a}–${b}</h3>
    ${cmd('slide:'+src+':'+a+':'+a+':'+b,'Đọc slide tại đây','panels-top-left','btn full')}</div></div>
    <div class="panel pad stack-sm"><h3>Kiểm tra kiến thức</h3>
    ${link('quiz/lesson/'+id,'Luyện '+l.questions.length+' câu','list-checks','btn primary full')}
    ${link('cards/lesson/'+id,'Ôn '+l.terms.length+' thẻ','layers','btn full')}
    ${l.labs.map(lab=>link('labs/code/'+lab.name,esc(lab.title),'code-xml','btn full')).join('')}
    ${emit('lesson-extras',l)}${link('labs/ch/'+l.n,'Lab chương '+roman[l.n],'list','btn full')}</div>
    <section class="panel pad"><div class="tiny">Trong chương ${roman[l.n]}</div><div class="outline">${c.lessons.map(other=>link('lesson/'+other.id,esc(other.title),state.done[other.id]?'circle-check':'book-open','outline-link '+(other===l?'active':''))).join('')}</div></section></aside></div>`)
  $('#note').oninput=e=>{
   if(e.target.value.trim())state.notes[id]=e.target.value
   else delete state.notes[id]
   $('#note-state').textContent=save()?'Đã lưu trong trình duyệt':'Chưa lưu'
  }
 })
 on('done',id=>{
  state.done[id]=!state.done[id];save()
  const btn=$('[data-act="done:'+id+'"]')
  btn.classList.toggle('success',state.done[id]);btn.classList.toggle('tint',!state.done[id])
  btn.innerHTML=icon(state.done[id]?'circle-check':'check')+(state.done[id]?'Đã học':'Đánh dấu đã học')
  toast(state.done[id]?'Đã lưu tiến độ bài học':'Đã bỏ đánh dấu')
 })
 on('print',()=>window.print())
 on('menu',()=>{document.body.classList.toggle('menuopen');$('#shade').hidden=!document.body.classList.contains('menuopen')})
 function hideMenu(){document.body.classList.remove('menuopen');$('#shade').hidden=true}
 $('#shade').onclick=hideMenu
 on('theme',()=>{state.theme=state.theme==='dark'?'light':'dark';save();frame()})
 on('close',closeDialog)
 on('render',()=>{
  if(!data.course)return
  hideMenu();closeDialog();emit('leave-editor')
  const [page,...args]=route()
  frame()
  if(Object.hasOwn(pages,page)) emit(page,...args)
  else home()
  window.scrollTo(0,0)
  $('#view').focus({preventScroll:true})
 })
 document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-act]')
  if(btn&&!btn.disabled){
   const [event,...args]=btn.dataset.act.split(':')
   emit(event,...args)
  }
  const a=e.target.closest('a[href^="#"]')
  if(a){
   closeDialog();hideMenu()
   if(a.hash===location.hash)emit('render')
  }
  if(e.target===$('#overlay')){
   const r=e.target.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog()
  }
 })
 document.addEventListener('keydown',e=>{
  if(!data.course)return
  if(e.key==='Escape')hideMenu()
  if($('#overlay').open){emit('modalkey',e);return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();emit('search');return}
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.closest('textarea,input,select,[contenteditable]'))return
  emit('keys-'+route()[0],e)
 })
 window.addEventListener('hashchange',()=>emit('render'))
 window.addEventListener('storage',e=>{
  if(e.key!==KEY||!data.course)return
  try{
   if(e.newValue!==localStorage.getItem(KEY))return
   const was=state.session,prev=JSON.stringify(was)
   readProgress(e.newValue)
   const [page,id]=route(),changed=prev!==JSON.stringify(state.session)
   if(page==='play'&&changed){
    const finished=was&&state.history.find(h=>h.id===String(was.start))
    if(finished&&!state.session)return go('result/'+finished.id)
    return emit('render')
   }
   if(['home','chapters','history','progress','saved'].includes(page)&&!$('#overlay').open)return emit('render')
   if(['quiz','exam'].includes(page)&&changed)return emit('render')
   if(page==='lesson'){
    const note=$('#note')
    if(note&&document.activeElement!==note)note.value=state.notes[id]||''
    const done=$('[data-act^="done:"]')
    if(done&&done.classList.contains('success')!==!!state.done[id]){
     done.classList.toggle('success',!!state.done[id]);done.classList.toggle('tint',!state.done[id])
     done.innerHTML=icon(state.done[id]?'circle-check':'check')+(state.done[id]?'Đã học':'Đánh dấu đã học')
    }
   }
   frame()
  }catch{toast('Chưa thể đồng bộ dữ liệu với thẻ trình duyệt khác.')}
 })
 Promise.all(['course.json','study.json','sources.json','examples.json','api/status'].map(async file=>{
  const res=await fetch('/'+file)
  if(!res.ok)throw Error(file+' · '+res.status)
  return res.json()
 })).then(items=>{
  init(items);emit('render');emit('tick')
  setInterval(()=>emit('tick'),1000)
 }).catch(err=>{
  view(empty('circle-alert','Không mở được khóa học',esc(err.message),'Kiểm tra máy chủ localhost rồi tải lại trang.'))
  console.error(err)
 })

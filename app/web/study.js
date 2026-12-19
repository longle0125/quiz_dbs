import {sqlLink} from './sql-links.js';
import {linkTerms} from './glossary.js';
import {subject,course,has,$,$$,esc,txt,norm,icon,go,state,save,main,screens,act,route,redraw,smallBtn,action,empty,head,titleIcon,
  C,L,Q,ls,qs,ts,sources,lab,chapter,chLessons,chQuestions,progress,pct,countRead,done,correct,wrong,refs,refBtn,
  srcName,bookMark,noteBtn,resultTitle,datestr,pad,shuffle,labels,isCode,toast} from './core.js';
import {figure,sourceRow} from './library.js';
import {getLearnPackSnapshot} from './knowledge.js';

const lessonCount=id=>chLessons(id).length;
function nextLesson(){
 return (ls.get(state.lastLesson)&&!state.read[state.lastLesson]?ls.get(state.lastLesson):L.find(l=>!state.read[l.id]))||L[0];
}
function chapterRows(){
 return C.map(c=>{
   const n=lessonCount(c.id),read=countRead(c.id),p=pct(read,n);
   return `<a class="chapter-row" href="#chapter/${c.id}">
    ${titleIcon(c)}<div class="ch-name"><b>${esc(c.title)}</b>
    <span>Chương ${pad(c.id)} <em></em> ${n} bài học <em></em> ${chQuestions(c.id).length} câu</span></div>
    <div class="ch-progress ${p===100?'complete':''}"><span>${p}%</span>${progress(p)}</div>${icon('chevron-right',17,'ch-arrow')}</a>`;
 }).join('');
}
function dailyPanel(){
 const d=done(Q),r=correct(Q),cnt=countRead(),passed=lab.tasks.filter(t=>state.passed[t.id]).length,
 p=pct(d,Q.length);
 return `<section class="panel progress-card"><div class="block-head"><h2>Tiến độ của bạn</h2><a class="icon-btn" href="#notes" title="Mở sổ ôn" aria-label="Mở sổ ôn">${icon('arrow-up-right',18)}</a></div>
  <div class="ring-area"><div class="ring" style="--part:${p*3.6}deg"><div><strong>${p}<small>%</small></strong><span>Đã luyện</span></div></div>
    <div class="ring-info"><div><i></i><span>Đã làm</span><b>${d}/${Q.length}</b></div><div><i></i><span>Đã đúng</span><b>${r}</b></div><div><i></i><span>Cần ôn lại</span><b>${d-r}</b></div></div>
  </div>
  <div class="mini-prog"><div><span>${icon('book-open',16)}Bài đã học</span><b>${cnt}/${L.length}</b></div>${progress(pct(cnt,L.length))}</div>
  ${has('sqlLab')?`<div class="mini-prog"><div><span>${icon('square-terminal',16)}Bài SQL đã đạt</span><b>${passed}/${lab.tasks.length}</b></div>${progress(pct(passed,lab.tasks.length),'teal')}</div>`:''}</section>`;
}
const quick=[
 ['practice?type=choice','Trắc nghiệm','list-checks',1,Q.filter(q=>q.kind==='choice').length],
 ['practice?type=diagram','Đọc sơ đồ','workflow',2,Q.filter(q=>q.fig).length],
 ['sql','Viết SQL','square-terminal',4,lab.tasks.length],
 ['coding','Viết Python','square-terminal',3,course.code?.length||0],
 ['cards','Thẻ ghi nhớ','book-copy',5,has('sqlLab')?0:L.reduce((n,l)=>n+l.points.length,0)],
 ['practice?status=wrong','Cần ôn lại','rotate-ccw',4,has('sqlLab')?0:wrong().length],
 ['practice?type=short','Trả lời ngắn','text-cursor-input',5,Q.filter(q=>q.kind==='short').length],
 ['practice?type=write','Tự luận','file-pen-line',3,Q.filter(q=>q.kind==='write').length]
];
function quickPanel(){
 return `<section class="panel quick-panel"><h2>Luyện theo dạng</h2>${quick.filter(item=>item[4]>0).map(([link,name,ic,n,num])=>
  `<a href="#${link}"><span class="tile small color${n}">${icon(ic,17)}</span><b>${name}</b><span>${num} ${link==='cards'?'thẻ':link==='sql'||link==='coding'?'bài':'câu'}</span>${icon('chevron-right',15)}</a>`).join('')}</section>`;
}
screens.home=()=>{
 const next=nextLesson(), readCount=countRead(), allRead=readCount>=L.length, started=!!state.lastLesson||readCount>0, exam=state.sessions.exam, practice=state.sessions.practice;
 const lp=getLearnPackSnapshot(), lpMin=Math.floor(lp.todaySeconds/60), lpDone=lp.todaySeconds>=lp.goal*60;
 const knowledgeHref=started&&!allRead?'knowledge/l/'+next.id:'knowledge';
 main(`<section class="hero">
   <div class="hero-content">
    <div class="eyebrow">${icon('graduation-cap',18)} ÔN THI CUỐI KỲ <i></i> ${esc(subject.code)} <span class="hero-lp">${icon('sparkles',12)} LearnPack</span></div>
    <h1>${esc(subject.title)}</h1>
    <div class="hero-stats"><span>${icon('book-open',17)} ${C.length} chương</span><i></i><span>${icon('list-checks',18)} ${Q.length} câu hỏi</span>${lab.tasks.length||course.code?.length?`<i></i><span>${icon('square-terminal',17)} ${lab.tasks.length?lab.tasks.length+' bài SQL':course.code.length+' bài Python'}</span>`:''}</div>
    <div class="actions"><a class="btn primary" href="#${practice?'run/practice':knowledgeHref}">${practice?'Tiếp tục luyện':allRead?'Ôn lại trong LearnPack':started?'Học tiếp trong LearnPack':'Bắt đầu với LearnPack'}${icon('arrow-right',18)}</a>
    <a class="btn hero-btn" href="#${exam?'run/exam':'exam'}">${icon('timer',18)} ${exam?'Tiếp tục thi':'Thi thử '+subject.exam.minutes+' phút'}</a></div>
   </div>
   <img class="hero-art" src="/assets/${esc(subject.art||'database')}.svg" alt="" fetchpriority="high">
  </section>
  <div class="dashboard">
   <div class="dash-left">
   ${started&&!allRead?`<a class="resume panel" href="#knowledge/l/${next.id}">${titleIcon(chapter(next.ch),true)}<span><small>LearnPack · Bài tiếp theo</small><strong>${esc(next.title)}</strong></span>${icon('arrow-right',18)}</a>`:''}
   <div class="block-head chapters-head"><h2>Ôn tập theo chương</h2><a href="#chapters" class="inline">Tóm tắt tất cả ${icon('arrow-right',16)}</a></div>
   <div class="panel chapter-rows">${chapterRows()}</div>
   </div>
   <div class="dash-right">
   <a class="panel learnpack-card" href="#knowledge">
    <div class="lp-top"><span class="lp-mark">${icon('sparkles',21)}</span><span class="lp-copy"><small>LearnPack · Mặc định</small><strong>Tổng hợp kiến thức</strong><span>Đọc, luyện và ôn lại ${L.length} bài trong một giao diện.</span></span><span class="lp-go">${icon('arrow-up-right',17)}</span></div>
    <div class="lp-today" aria-label="Học tập hôm nay"><span class="${lpDone?'done':''}"><b>${lpMin}/${lp.goal}</b> phút hôm nay</span><span class="${lp.reviewDue?'hot':''}"><b>${lp.reviewDue}</b> câu đến hạn</span><span><b>${lp.streak}</b> ngày liên tiếp</span></div>
    <div class="lp-bottom">${progress(pct(readCount,L.length))}<small>${readCount}/${L.length} bài đã học</small></div>
   </a>
   ${dailyPanel()}${quickPanel()}
   ${has('library')?`<a href="#library/official" class="panel resource-link">${icon('library-big',21)}<span><strong>Thư viện tài liệu</strong><small>${Object.keys(sources).length} tài liệu PDF</small></span>${icon('arrow-right',17)}</a>`:
   `<a href="#exam" class="panel resource-link">${icon('clipboard-list',21)}<span><strong>Thi thử cuối kỳ</strong><small>${subject.counts.exams} đề · ${subject.exam.minutes} phút</small></span>${icon('arrow-right',17)}</a>`}</div>
  </div>`);
};
function lessonRow(l,index){
 const read=!!state.read[l.id],n=done(l.qs.map(x=>qs.get(x)));
 return `<div class="lesson-row"><a href="#knowledge/l/${l.id}"><span class="lesson-num ${read?'done':''}">${read?icon('check',16):pad(index+1)}</span><span><strong>${esc(l.title)}</strong><small>LearnPack · ${l.refs.length?srcName(l.refs[0].split(':')[0]):'Chương '+l.ch} · ${n}/${l.qs.length} câu đã luyện</small></span></a><div class="actions"><a class="summary-link" href="#lesson/${l.id}" title="Mở bản tóm tắt Zstudy" aria-label="Tóm tắt ${esc(l.title)}">${icon('notebook-text',16)}<span>Tóm tắt</span></a>${bookMark(l.id)}<a aria-label="Mở trong LearnPack" class="icon-btn" href="#knowledge/l/${l.id}">${icon('chevron-right',17)}</a></div></div>`;
}
screens.chapters=()=>{
 main(head('Tóm tắt Zstudy',`Bản tóm tắt nhanh ${L.length} bài theo ${C.length} chương của ${esc(subject.term)}. Đã hoàn thành ${countRead()}/${L.length} bài.`,`<div class="actions"><a href="#knowledge" class="btn primary">${icon('sparkles',17)} Học trong LearnPack</a><a href="#cards" class="btn">${icon('book-copy',17)} Thẻ ghi nhớ</a></div>`)+`
 <div class="chapter-grid">${C.map(c=>`<div class="panel chapter-card">
  <div class="card-top">${titleIcon(c)}<div><div class="tiny-label">Chương ${pad(c.id)}</div><h2><a href="#chapter/${c.id}">${esc(c.title)}</a></h2></div></div>
  <p>${esc(c.desc)}</p>${progress(pct(countRead(c.id),lessonCount(c.id)))}
  <div class="card-bottom"><span>${countRead(c.id)}/${lessonCount(c.id)} bài · ${chQuestions(c.id).length} câu</span><a class="inline" href="#chapter/${c.id}">Mở chương ${icon('arrow-right',15)}</a></div></div>`).join('')}</div>`);
};
screens.chapter=id=>{
 const c=chapter(id);if(!c)return screens.chapters();
 const lessons=chLessons(id),p=pct(countRead(+id),lessons.length),pool=chQuestions(id);
 const first=lessons.find(l=>!state.read[l.id])||lessons[0];
 main(`<a href="#chapters" class="back">${icon('arrow-left',16)} Tất cả chương</a>`+
 head(c.title,'Chương '+pad(id)+' · '+c.desc)+`
 <div class="split"><div class="flow"><div class="panel rowlist"><div class="block-head list-title"><h2>${lessons.length} bài học</h2><span class="muted">${countRead(+id)}/${lessons.length} đã học</span></div>
 ${lessons.map(lessonRow).join('')}</div>
 ${has('library')?`<div class="panel padded"><div class="block-head"><h2>Tài liệu chương ${id}</h2><a href="#library/all?ch=${id}" class="inline">Tất cả ${icon('arrow-right',16)}</a></div>
 ${Object.keys(sources).filter(k=>sources[k].group==='official'&&k!=='sy'&&sources[k].chapters.includes(+id)).map(k=>sourceRow(k,false)).join('')}
 ${refs([...new Set(lessons.map(l=>l.refs[1]))])}</div>`:''}</div>
 <aside class="flow"><div class="panel padded flow"><h2>Tiến độ chương</h2>${progress(p)}
 <p>${p}% bài đã học · ${done(pool)}/${pool.length} câu đã luyện</p>
 <a href="#knowledge/l/${first.id}" class="btn primary full">${icon('sparkles',17)} ${p===100?'Học lại trong LearnPack':p?'Học tiếp trong LearnPack':'Học trong LearnPack'}</a>
 <a href="#lesson/${first.id}" class="btn full">${icon('notebook-text',17)} Tóm tắt chương</a>
 <a href="#practice?ch=${id}" class="btn full">${icon('pencil-line',17)} Luyện chương ${id}</a>
 <a href="#cards/${id}" class="btn full">${icon('book-copy',17)} Thẻ ghi nhớ</a></div>
 ${c.lo&&sources.sy?`<div class="panel padded flow"><h3>Chuẩn đầu ra</h3><p>L.O. ${esc(c.lo)}</p>${refBtn('sy:'+(id<=3?8:id<=5?9:10))}</div>`:''}</aside></div>`);
};
screens.lesson=id=>{
 const l=ls.get(id);if(!l)return screens.chapters();
 const list=chLessons(l.ch),i=L.indexOf(l),n=list.indexOf(l),read=!!state.read[id];
 state.lastLesson=id;save();
 const extras=subject.shortcuts?.[l.ch];
 const code=(course.code||[]).filter(item=>item.lesson===id);
 const sql=has('sqlLab')&&sqlLink(id);
 main(`<div class="block-head back-row"><a class="back" href="#chapter/${l.ch}">${icon('arrow-left',16)} Chương ${l.ch} · ${chapter(l.ch).title}</a><div class="actions">${noteBtn(id)}${bookMark(id)}</div></div>
 <a class="summary-banner" href="#knowledge/l/${l.id}">${icon('sparkles',18)}<span><strong>Học đầy đủ trong LearnPack</strong><small>Bài đọc – luyện – ôn lại, có ghi chú và đồng bộ tiến độ về Zstudy.</small></span>${icon('arrow-right',17)}</a>
 <div class="split lesson-split"><article class="panel article">
 <div class="tiny-label">Tóm tắt Zstudy · Bài ${n+1} / ${list.length} · Chương ${pad(l.ch)}</div><h1>${esc(l.title)}</h1>
 <div class="term-toolbar"><button type="button" class="cd-tab" id="lesson-concepts" hidden>Khái niệm</button>${refs(l.refs)}</div>
 <div class="lesson-points">${l.points.map(([t,v])=>`<section><h3>${esc(t)}</h3><p>${esc(v)}</p></section>`).join('')}</div>
 ${figure(l.figure)}
 ${l.case&&l.solution?`<section class="example"><div class="call-label">${icon('lightbulb',18)} Ví dụ có lời giải</div><h3>${esc(l.case)}</h3>
 ${/^(CREATE|SELECT|UPDATE|MATCH) /.test(l.solution)?`<pre class="code">${esc(l.solution)}</pre>`:`<p>${txt(l.solution)}</p>`}</section>
 `:''}
 ${l.trap?`<div class="warning"><div class="call-label">${icon('triangle-alert',17)} Chỗ dễ nhầm</div><p>${esc(l.trap)}</p></div>`:''}
 ${code.map(t=>`<a class="summary-banner" href="#knowledge/l/${l.id}?exercise=${t.id}">${icon('square-terminal',17)}<span><strong>Luyện Python</strong><small>${esc(t.title)}</small></span>${icon('arrow-right',17)}</a>`).join('')}
 ${sql?`<a class="summary-banner" href="${sql.hash}">${icon('square-terminal',17)}<span><strong>${sql.label}</strong><small>${sql.name}</small></span>${icon('arrow-right',17)}</a>`:''}
 <div class="actions lesson-actions">${action('start-lesson','Luyện '+l.qs.length+' câu','pencil-line',id,'btn primary')}${action('toggle-lesson',read?'Đã học xong':'Đánh dấu đã học',read?'circle-check':'check',id,read?'btn success':'btn')}</div>
 <div class="lesson-next">${i?`<a href="#lesson/${L[i-1].id}">${icon('arrow-left',17)} Bài trước</a>`:'<span></span>'}${i<L.length-1?`<a href="#lesson/${L[i+1].id}">Bài tiếp theo ${icon('arrow-right',17)}</a>`:'<a href="#exam">Đến thi thử</a>'}</div>
 </article>
 <aside class="flow lesson-aside"><section class="panel padded flow"><h3>Trong chương ${l.ch}</h3>${progress(pct(countRead(l.ch),list.length))}
 <div class="lesson-nav">${list.map((x,k)=>`<a href="#lesson/${x.id}" class="${x===l?'active':''}">${state.read[x.id]?icon('circle-check',15):`<span>${k+1}</span>`}${x.title}</a>`).join('')}</div>
 ${action('start-lesson','Luyện '+l.qs.length+' câu','pencil-line',id,'btn primary full')}
 ${extras?`<a class="btn full" href="#${extras[0]}">${icon('arrow-up-right',16)}${extras[1]}</a>`:''}</section>
 ${l.refs.length?`<section class="panel padded flow"><h3>Tra cứu</h3><p class="caption">Các liên kết dùng số trang PDF. Tài liệu từ học kỳ cũ dùng để luyện thêm.</p>${refs(l.refs)}</section>`:''}
 ${l.reading?.length?`<section class="panel padded flow"><h3>Đọc thêm</h3><p class="caption">Đối chiếu trên bản PDF môn ${esc(subject.code)} của bạn.</p>${l.reading.map(t=>`<p>${esc(t)}</p>`).join('')}</section>`:''}
 </aside></div>`);
 linkTerms(id,$('.lesson-split .article'),$('#lesson-concepts'),$('.lesson-aside'));
};
act['toggle-lesson']=(_,id)=>{
 if(state.read[id])delete state.read[id];else state.read[id]=Date.now();
 save();redraw(true);toast(state.read[id]?'Đã đánh dấu hoàn thành':'Đã bỏ đánh dấu');
};
let cards=[];
screens.cards=id=>{
 const ch=chapter(id);
 cards=shuffle(L.filter(l=>!ch||l.ch===ch.id).flatMap(l=>l.points.map(([term,meaning])=>({term,meaning,l}))));
 main(head('Thẻ ghi nhớ',ch?.title||'Ôn thuật ngữ và cách làm của cả '+C.length+' chương.',`<a href="#${ch?'chapter/'+ch.id:'chapters'}" class="btn">${icon('arrow-left',16)} Bài học</a>`)+`<section id="deck" class="panel padded"></section>`);
 let pos=0,known=0;
 function draw(){
   const card=cards[pos];
   const deck=$('#deck');
   if(!card){deck.innerHTML=empty('circle-check','Đã xem hết '+cards.length+' thẻ',`Bạn đã nhớ ${known} thẻ. Các thẻ chưa nhớ có thể được ôn lại ngay.`,action('again','Ôn lại thẻ khó','rotate-ccw'));$('[data-do=again]',deck).onclick=()=>{const hard=cards.filter(c=>!c.ok);cards=shuffle(hard.length?hard:cards);pos=known=0;draw()};return}
   const {term,meaning,l}=card;
   deck.innerHTML=`<div class="block-head"><span>Thẻ ${pos+1} / ${cards.length}</span><span class="muted">Đã nhớ ${known}</span></div>${progress(pct(pos,cards.length))}
    <button class="flash" aria-label="Lật thẻ"><span class="tiny-label">Chương ${l.ch}</span><strong>${esc(term)}</strong><span id="meaning">Nhấn để xem lời giải</span></button>
    <a class="inline" href="#lesson/${l.id}">${esc(l.title)} ${icon('arrow-right',15)}</a>
    <div class="actions">${action('hard','Cần xem lại','rotate-ccw')}${action('known','Đã nhớ','check','','btn primary')}</div>`;
   $('.flash',deck).onclick=()=>{$('#meaning',deck).textContent=meaning;$('.flash',deck).classList.add('flipped')};
   for(const [n,ok] of [['known',true],['hard',false]])$('[data-do='+n+']',deck).onclick=()=>{card.ok=ok;known+=+ok;pos++;draw()};
 }
 draw();
};

function savedRow(id){
 if(sources[id])return sourceRow(id,false);
 const q=qs.get(id),l=ls.get(id),t=ts.get(id);if(!q&&!l&&!t)return '';
 const url=q?'single/':l?'lesson/':'sql/';
 return `<div class="source-row"><a class="open-source" href="#${url+id}">${q||l?titleIcon(chapter((q||l).ch),true):icon('square-terminal')}
 <span class="source-text"><small>${q?'Chương '+q.ch+' · '+labels[q.kind]:l?'Bài học · Chương '+l.ch:'Phòng SQL'}</small><strong>${esc(resultTitle(id).slice(0,160))}</strong>
 ${state.notes[id]?`<span class="saved-note">${txt(state.notes[id])}</span>`:''}</span></a><div class="actions">${noteBtn(id)}${bookMark(id)}</div></div>`;
}
screens.notes=(tab='wrong')=>{
 const bad=wrong().map(q=>q.id),saved=Object.keys(state.saved).filter(id=>state.saved[id]),notes=Object.keys(state.notes);
 const tabs=[['wrong','Cần ôn lại',bad],['saved','Đã lưu',saved],['mine','Ghi chú',notes]];
 const ids=tabs.find(t=>t[0]===tab)?.[2]||bad;
 const eligible=ids.filter(id=>qs.has(id));
 main(head('Sổ ôn tập','Câu chưa đúng sẽ rời danh sách cần ôn lại khi bạn giải đúng.',eligible.length?action('redo-set','Luyện '+eligible.length+' câu','rotate-ccw',tab,'btn primary'):'')+`
 <div class="tabs">${tabs.map(([k,n,list])=>`<a href="#notes/${k}" class="${tab===k?'selected':''}">${n}<small>${list.length}</small></a>`).join('')}</div>
 <section class="panel rowlist">${ids.map(savedRow).join('')||empty(tab==='wrong'?'circle-check':'notebook-pen',tab==='wrong'?'Chưa có câu cần ôn lại':'Chưa có mục nào',tab==='wrong'?'Sau khi bạn kiểm tra hoặc nộp bài, các câu chưa đúng sẽ xuất hiện ở đây.':'Dùng biểu tượng dấu trang hoặc ghi chú khi đang học.', '<a class="btn primary" href="#practice">Luyện tập</a>')}</section>`);
};

import {$,$$,C,Q,subject,course,lab,has,qs,ls,state,chapter,act,screens,save,esc,icon,empty,head,action,main,refBtn,refs,smallBtn,
  norm,params,route,go,redraw,refreshNav,wrong,bookMark,resultTitle,category,labels,isCode,pad,shuffle,confirmBox,toast,
  pct,progress,datestr} from './core.js';
import {exams,newSession,countAnswers,timeLeft,summary,timeFmt} from './assessment.js';

const types=[['all','layout-grid'],['choice','list-checks'],['short','text-cursor-input'],['diagram','workflow'],['code','code-xml'],['write','file-pen-line']];
const filterStatus={any:'Mọi trạng thái',new:'Chưa làm',wrong:'Cần ôn lại',saved:'Đã lưu',correct:'Đã đúng'};
const option=(id,name,value)=>`<option ${String(id)===String(value)?'selected':''} value="${id}">${esc(name)}</option>`;
const byType=(q,t)=>!t||t==='all'||t==='diagram'&&(q.fig||q.paper&&['entity','weak','cardinality','traps','mapping','special','map-eer'].includes(q.lesson))||t==='code'&&(isCode(q)||q.paper&&q.ch===4)||q.kind===t;
function statusOK(q,t){
 const d=state.track[q.id];
 return t==='new'?!d:t==='wrong'?d&&d.last<1:t==='saved'?state.saved[q.id]:t==='correct'?d?.last===1:true;
}
function resume(s){
 if(!s)return '';
 const exam=s.kind==='exam';
 return `<a href="#run/${s.kind}" class="resume panel"><span class="tile">${icon(exam?'timer':'pencil-line')}</span>
 <span><small>${exam?'Đang thi':'Đang luyện'} · ${countAnswers(s)}/${s.ids.length} câu đã làm</small><strong>${esc(s.title)}</strong></span>
 ${exam?`<b class="clock" data-clock>${timeLeft(s)}</b>`:''}${icon('arrow-right',19)}</a>`;
}
export function startPractice(ids,title){
 if(!ids.length){toast('Không có câu phù hợp.');return}
 const begin=()=>{state.sessions.practice=newSession('practice',title,ids);save();go('run/practice')};
 if(!state.sessions.practice)begin();
 else confirmBox('Bắt đầu lượt luyện mới?','Lượt đang làm sẽ được thay thế. Kết quả những câu đã kiểm tra vẫn được giữ trong tiến độ.','Luyện lượt mới',begin);
}
act['start-lesson']=(_,id)=>{
 const l=ls.get(id);if(l)startPractice(l.qs,l.title);
};
act['redo-set']=(_,tab)=>{
 const ids=(tab==='wrong'?wrong().map(q=>q.id):Object.keys(tab==='saved'?state.saved:state.notes)).filter(id=>qs.has(id));
 startPractice(shuffle(ids),tab==='wrong'?'Ôn lại câu chưa đúng':tab==='saved'?'Câu đã lưu':'Câu có ghi chú');
};
screens.practice=()=>{
 const p=params();
 const hasLevels=Q.some(q=>q.hard===true);
 const typeList=types.filter(([id])=>[...qs.values()].some(q=>byType(q,id)));
 const onlyMC=Q.every(q=>q.kind==='choice')&&!has('papers');
 let type=typeList.some(([t])=>t===p.get('type'))?p.get('type'):'all';
 const saved=state.sessions.last;
 main(head('Luyện tập',`${Q.length} câu theo ${C.length} chương. Chọn một bộ câu hoặc mở từng câu để luyện riêng.`,
 has('sqlLab')?'<a href="#sql" class="btn">'+icon('square-terminal',17)+' Viết SQL · '+lab.tasks.length+' bài</a>':has('pythonLab')?'<a href="#coding" class="btn">'+icon('square-terminal',17)+' Luyện Python</a>':'')+resume(state.sessions.practice)+`
 <div class="practice-config panel padded flow">
   <div class="block-head"><h2>Tạo bộ câu hỏi</h2><a class="inline" href="#practice">${icon('rotate-ccw',15)} Đặt lại</a></div>
   <div class="type-options" ${onlyMC?'hidden':''}>${typeList.map(([id,ic])=>`<button class="pick" data-type="${id}" aria-pressed="${type===id}">${icon(ic,17)}${labels[id]} <span></span></button>`).join('')}</div>
   <div class="practice-grid ${onlyMC?'compact':''}">
   <label>Phạm vi <select id="choose-chapter">${option('','Tất cả các chương',p.get('ch'))}${C.map(c=>option(c.id,c.id+'. '+c.title,p.get('ch'))).join('')}</select></label>
   <label ${has('papers')?'':'hidden'}>Nguồn câu hỏi <select id="choose-source">${option('custom','Theo bài học',p.get('src'))}${exams.filter(x=>x.source).map(x=>option(x.source,x.title,p.get('src'))).join('')}</select></label>
   ${onlyMC?'<label>Bài học<select id="choose-lesson"></select></label>':''}
   <label ${hasLevels?'':'hidden'}>Mức độ <select id="choose-level">${option('','Tất cả',p.get('level'))}${option('base','Cơ bản',p.get('level'))}${option('hard','Vận dụng',p.get('level'))}</select></label>
   <label>Tiến độ <select id="choose-status">${Object.entries(filterStatus).map(([k,v])=>option(k,v,p.get('status'))).join('')}</select></label>
   </div>
   <div class="start-row"><div class="actions"><label class="small-select">Số câu <select id="choose-n">${[5,10,15,20,35,50,0].map(n=>option(n,n||'Tất cả',p.get('n')||10)).join('')}</select></label>
   <label class="inline-check"><input type="checkbox" id="random" checked> Trộn câu</label></div>
   <button class="btn primary" id="create-set">${icon('play',17)}<span>Bắt đầu luyện</span></button></div>
 </div>
 <section class="practice-bank">
  <div class="row-filters"><h2>Ngân hàng câu hỏi <span id="bank-size"></span></h2>
  <label class="text-search">${icon('search',17)}<input id="find-question" type="search" aria-label="Lọc theo từ khóa" placeholder="Tìm trong bộ câu hỏi…" value="${esc(p.get('q')||'')}"></label></div>
  <div id="bank-list" class="panel rowlist"></div>
  <div id="bank-paging" class="block-head"></div>
 </section>
 ${saved?`<a href="#result/${saved.id}" class="resume panel"><span>${icon('history',17)}</span> Kết quả lượt luyện gần nhất ${icon('arrow-right',17)}</a>`:''}`);
 const ch=$('#choose-chapter'),source=$('#choose-source'),level=$('#choose-level'),status=$('#choose-status'),n=$('#choose-n'),
    keyword=$('#find-question'),start=$('#create-set'),pager=$('#bank-paging');
 const lesson=$('#choose-lesson');
 function lessonsInChapter(target){
   if(!lesson)return;
   lesson.innerHTML=option('','Tất cả bài học',target)+course.lessons.filter(l=>!ch.value||l.ch===+ch.value)
      .map(l=>option(l.id,l.title,target)).join('');
 }
 lessonsInChapter(p.get('lesson'));
 if(!hasLevels)level.value='';
 let pool=[],page=0,amount=0;
 function update(){
   const old=source.value!=='custom';
   level.disabled=old;if(old)level.value='';
   const tokens=norm(keyword.value).split(' ');
   const available=[...qs.values()].filter(q=>(old?q.paper===source.value:!q.paper)&&(!ch.value||q.ch===+ch.value)&&
     (!lesson?.value||lesson.value===q.lesson)&&(!level.value||(level.value==='hard')===!!q.hard)&&statusOK(q,status.value)&&
     tokens.every(t=>norm([q.title||'',q.prompt,ls.get(q.lesson)?.title,q.tag||'',q.id,q.options?.join(' ')||''].join(' ')).includes(t)));
   for(const b of $$('.pick')){
     const t=b.dataset.type;b.setAttribute('aria-pressed',String(type===t));
     $('span',b).textContent=available.filter(q=>byType(q,t)).length;
   }
   pool=available.filter(q=>byType(q,type));amount=Math.min(+n.value||Infinity,pool.length);
   start.disabled=!amount;$('span',start).textContent=amount?'Luyện '+amount+' câu':'Chưa có câu';
   $('#bank-size').textContent=pool.length;
   const next=new URLSearchParams();
   for(const [key,v,def] of [['type',type,'all'],['lesson',lesson?.value||'',''],['ch',ch.value,''],['src',source.value,'custom'],['level',level.value,''],['status',status.value,'any'],['n',n.value,'10'],['q',keyword.value,'']])if(v!==def)next.set(key,v);
   history.replaceState(null,'','#practice'+(next.size?'?'+next:''));
   page=0;draw();
 }
 function draw(){
   const rows=pool.slice(page*12,(page+1)*12);
   $('#bank-list').innerHTML=rows.map(q=>{
     const done=state.track[q.id];
     return `<div class="source-row bank-item"><a class="open-source" href="#single/${q.id}"><span class="tile small color${q.ch}">${icon(q.fig?'workflow':q.paper?'file-text':isCode(q)?'code-xml':q.kind==='write'?'file-pen-line':q.kind==='short'?'text-cursor-input':'list-checks',17)}</span>
     <span class="source-text"><small>Chương ${q.ch} · ${category(q)} · ${esc(q.paper?ls.get(q.lesson).title:hasLevels?q.hard?'Vận dụng':'Cơ bản':ls.get(q.lesson).title)}</small>
     <strong>${esc(resultTitle(q.id).split('\n')[0].slice(0,190))}</strong></span></a>
     <div class="group">${done?`<span title="${done.last===1?'Đã đúng':'Cần ôn lại'}" class="${done.last===1?'passed':'red'}">${icon(done.last===1?'circle-check':'rotate-ccw',17)}</span>`:''}${bookMark(q.id)}<a class="icon-btn" href="#single/${q.id}" aria-label="Làm câu này">${icon('chevron-right',17)}</a></div></div>`;
   }).join('')||empty('list-filter','Không có câu phù hợp','Thử bỏ một bộ lọc hoặc đổi phạm vi.','<a href="#practice" class="btn">Đặt lại bộ lọc</a>');
   pager.innerHTML=pool.length<=12?'':`<button class="btn sm" id="prev-bank" ${!page?'disabled':''}>${icon('chevron-left',16)} Trang trước</button><span class="caption">${page+1} / ${Math.ceil(pool.length/12)}</span><button class="btn sm" id="next-bank" ${(page+1)*12>=pool.length?'disabled':''}>Trang sau ${icon('chevron-right',16)}</button>`;
   if($('#prev-bank')){
     for(const [id,dir] of [['prev',-1],['next',1]])$('#'+id+'-bank').onclick=()=>{page+=dir;draw();$('.practice-bank').scrollIntoView()};
   }
 }
 for(const item of [ch,source,level,status,n])item.onchange=update;
 if(lesson){lesson.onchange=update;ch.onchange=()=>{lessonsInChapter('');update()}}
 keyword.oninput=update;
 for(const b of $$('.pick'))b.onclick=()=>{type=b.dataset.type;update()};
 start.onclick=()=>startPractice(($('#random').checked?shuffle(pool):pool).slice(0,amount).map(q=>q.id),
   [ch.value?'Chương '+ch.value:source.value==='custom'?'Tổng hợp':source.selectedOptions[0].textContent,labels[type]].join(' · '));
 update();
};
function examRow(x,i){
 const last=state.history.find(s=>s.paper===x.id);
 return `<div class="exam-row"><span class="tile color${x.source?5:i+1}">${icon(x.icon,22)}</span>
 <div class="exam-name"><div class="actions"><h3>${x.title}</h3>${last?`<span class="badge">${summary(last).display}${summary(last).waiting?' · Tạm tính':''}</span>`:''}</div>
 <p>${x.desc}</p><div class="exam-meta">${icon('clock-3',15)} ${x.minutes} phút <i></i> ${x.detail}</div></div>
 <div class="exam-cta">${x.source?`<a class="inline" href="#practice?src=${x.source}">Luyện từng câu</a>`:''}
 ${action('begin-exam',last?'Thi lại':'Vào thi','arrow-right',x.id,'btn '+(!i?'primary':''))}</div></div>`;
}
screens.exam=()=>{
 main(head('Thi thử cuối kỳ','Làm bài có bấm giờ, lưu tự động và xem lời giải sau khi nộp.',
 '<a href="#history" class="btn">'+icon('history',17)+' Lịch sử thi</a>')+resume(state.sessions.exam)+`
 ${lab.exams?.length?`<a class="sql-resume panel" href="#sql/exams">${icon('square-terminal',18)}<b>${lab.exams.length} đề thực hành SQL</b><span>${state.prefs.sqlRun?'Tiếp tục làm bài':'Viết và chạy mã · 30–60 phút'}</span>${icon('arrow-right',17)}</a>`:''}
 <div class="split exam-sets"><div class="flow">
 <div class="block-head"><h2>Đề mô phỏng ${esc(subject.term)}</h2><span class="badge">${C.length} chương</span></div>
 <section class="panel rowlist">${exams.filter(x=>!x.auto&&!x.source).map(examRow).join('')}</section>
 ${exams.some(x=>x.auto)?`<div class="block-head"><h2>Đề có trả lời ngắn</h2><span class="badge correct">Chấm tự động</span></div>
 <section class="panel rowlist">${exams.filter(x=>x.auto).map(examRow).join('')}</section>
 ` :''}
 ${has('papers')?`<div class="block-head"><h2>Đề các kỳ trước</h2><a href="#library/exam" class="inline">Thư viện ${icon('arrow-right',16)}</a></div>
 <section class="panel rowlist">${exams.filter(x=>x.source).map(examRow).join('')}</section>
 <p class="caption">Đề cũ giữ nguyên hình và câu hỏi. Đáp án tô màu đã được ẩn khi làm. Lời giải và tiêu chí tự chấm do Zstudy biên soạn.</p>`:''}
 </div><aside class="flow">
 <section class="panel padded flow"><span class="tile color1">${icon('graduation-cap',24)}</span><h2>Theo đề cương</h2>
 <div class="exam-facts"><div><strong>${subject.exam.minutes}</strong> phút</div>${subject.exam.percent?`<div><strong>${subject.exam.percent}%</strong> điểm môn</div>`:''}</div>
 <p>${esc(subject.exam.description)}</p>
 ${refs(subject.exam.ref||[])}</section>
 <section class="panel padded flow"><h3>Cách tính điểm mô phỏng</h3>
 ${subject.exam.forms==='choice'?`<p>Mỗi câu có cùng trọng số. Điểm bằng 10 nhân với số câu đúng chia tổng số câu. Bỏ trống tính 0 điểm.</p>
 <p>Các đề dùng những câu khác nhau. Sau mỗi lần thi, xem kết quả theo chương để luyện lại phần chưa vững.</p>
 <a class="inline" href="#practice?status=wrong">Luyện câu chưa đúng ${icon('arrow-right',16)}</a>`:`
 <p>Các đề mô phỏng lấy cấu trúc F2.2 làm mẫu. Mỗi đề có 35 câu trắc nghiệm × 0,2 điểm và 2 câu tự luận lần lượt 2 và 1 điểm.</p>
 <p>Sau khi nộp, tích từng ý đã đạt trong bài tự luận để hoàn tất điểm trên thang 10.</p>
 <p>Các đề trả lời ngắn dùng 30 câu × 0,2 điểm và 10 câu × 0,4 điểm. Nhập số hoặc tập thuộc tính theo yêu cầu. Đây là cấu trúc tự luyện.</p>
 <a class="inline" href="#practice?type=short">Luyện trả lời ngắn ${icon('arrow-right',16)}</a>`}</section>
 </aside></div>`);
};
act['begin-exam']=(_,id)=>{
 const x=exams.find(x=>x.id===id);if(!x)return;
 if(state.sessions.exam){
   confirmBox('Bạn đang có một bài thi','Nộp bài đang làm trước khi vào đề khác. Đồng hồ vẫn chạy.','Tiếp tục bài thi',()=>go('run/exam'));return;
 }
 const detail=x.scheme==='equal'?'Mỗi câu có cùng trọng số. Toàn bộ bài được chấm tự động trên thang 10.':x.auto?'Mỗi câu trắc nghiệm 0,2 điểm. Mỗi câu trả lời ngắn 0,4 điểm. Toàn bộ bài được chấm tự động.':'Phần trắc nghiệm 7 điểm. Tự chấm 3 điểm phần viết sau khi nộp.';
 confirmBox('Bắt đầu '+x.title+'?',`<b>${x.minutes} phút · ${x.detail}.</b> ${detail}${id==='f22'?'<br><br>Hai câu có đánh dấu khác nhau giữa đề và bảng đáp án. Việc chấm có tính đến cả hai cách đánh dấu.':''}<br><br>Đồng hồ bắt đầu ngay khi bấm “Bắt đầu thi” và vẫn chạy khi đóng tab. Khi hết giờ, bài sẽ được nộp tự động.`, 'Bắt đầu thi',()=>{
    state.sessions.exam=newSession('exam',x.title,x.ids,x);save();go('run/exam');
 });
};
screens.history=()=>{
 const h=state.history;
 main(head('Lịch sử thi','Mở từng lượt thi để xem lại bài làm, chữa câu sai hoặc hoàn thành tự chấm.',
 '<a href="#exam" class="btn primary">'+icon('clipboard-list',17)+' Chọn đề thi</a>')+
 resume(state.sessions.exam)+`${lab.exams?.length?`<a href="#sql/exams" class="inline sql-history-link">${icon('square-terminal',16)} Lịch sử đề SQL (${state.prefs.sqlHistory?.length||0}) ${icon('arrow-right',16)}</a>`:''}<section class="panel rowlist">${h.map(s=>{
   const t=summary(s);
   return `<a href="#result/${s.id}" class="history-item"><span class="tile color1">${icon('clipboard-check',20)}</span>
   <div><h3>${esc(s.title)}</h3><div class="exam-meta">${datestr(s.end)} · ${timeFmt((s.end-s.start)/1000)} · ${s.ids.length} câu</div>
   ${s.timeout?'<span class="caption">Tự nộp khi hết giờ</span>':''}</div>
   <div class="last-score"><b>${t.display}</b><small>${t.waiting?'Còn '+t.waiting+' câu tự chấm':t.right+' câu đúng trọn vẹn'}</small></div>${icon('chevron-right',18)}</a>`;
 }).join('')||empty('history','Chưa có lượt thi nào','Kết quả thi thử và bài tự luận của bạn sẽ xuất hiện tại đây.','<a class="btn primary" href="#exam">Xem các đề</a>')}</section>`);
};

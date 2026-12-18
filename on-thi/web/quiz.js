import {$,$$,state,qs,ls,save,esc,txt,icon,action,head,smallBtn,empty,progress,pct,shuffle,main,dialog,confirmBox,
  toast,act,route,screens,hooks,params,go,redraw,refreshNav,chapter,datestr} from './core.js';
import {exams,newSession,countAnswers,answered,pending,fraction,recordOnce,timeFmt,timeLeft,finish,summary,findResult} from './assessment.js';
import {question,mountQuestion} from './question.js';
import {startPractice} from './sets.js';

function grid(s,active,review=false){
 return `<div class="q-grid">${s.ids.map((id,i)=>{
    const q=qs.get(id),marked=!!s.marks[id],did=answered(s,id),checked=review||s.checked[id];
    let css=did?'filled':'',desc=did?'Đã làm':'Chưa làm';
    if(checked&&did){
      if(pending(s,q)){css='awaiting';desc='Cần tự chấm'}
      else if(fraction(s,q)===1){css='right';desc='Đã đúng'}
      else{css='failed';desc='Chưa đúng'}
    }
    const label='Câu '+(i+1)+' · '+desc+(marked?' · Đã đánh dấu':'');
    return `<button class="q-index ${css} ${active===i?'current':''}" title="${label}" aria-label="${label}" ${active===i?'aria-current="step"':''} data-jump="${i}">${i+1}${marked?'<i></i>':''}</button>`;
 }).join('')}</div>`;
}
function wires(root,cb){
 for(const b of $$('[data-jump]',root))b.onclick=()=>{b.closest('dialog')?.close();cb(+b.dataset.jump)};
}
function legend(test=false){
 return `<div class="legend"><span><i class="filled"></i>Đã làm</span><span><i></i>Chưa làm</span><span><i class="flagged"></i>Đánh dấu</span>
 ${test?'':'<span><i class="right"></i>Đúng</span><span><i class="failed"></i>Chưa đúng</span><span><i class="awaiting"></i>Tự chấm</span>'}</div>`;
}
function boardPanel(s){
 const n=countAnswers(s),m=s.ids.length,test=s.kind==='exam';
 return `<div class="block-head"><h3>Danh sách câu</h3><small>${n} / ${m}</small></div>${progress(pct(n,m))}
 ${grid(s,s.pos)}${legend(test)}
 <div class="flag-count">${icon('flag',15)} ${Object.keys(s.marks).length} câu đánh dấu</div>`;
}
const submitBtn=(s,cls='')=>action('submit-set',s.kind==='exam'?'Nộp bài':'Kết thúc',s.kind==='exam'?'send':'circle-check','','btn '+cls);
function showCurrent(s){
 const test=s.kind==='exam',one=s.kind==='single',index=s.pos,id=s.ids[index],q=qs.get(id);
 const locked=!!s.checked[id],end=index===s.ids.length-1;
 const bottom=one?locked?`<a href="#lesson/${q.lesson}" class="btn">${icon('book-open',17)} Xem bài học</a>${action('try-single','Làm lại','rotate-ccw',id,'btn primary')}`:
 `<span></span><button class="btn primary" id="check-q">Kiểm tra ${icon('check',18)}</button>`:
 `<button class="btn" id="prev-q" ${!index?'disabled':''}>${icon('chevron-left',17)} Trước</button>
 <div class="actions">
 ${!test&&!locked?`<button class="btn primary" id="check-q">Kiểm tra ${icon('check',17)}</button>`:''}
 ${!end?`<button class="btn ${test||locked?'primary':''}" id="next-q">${!test&&!locked?'Bỏ qua':'Tiếp'} ${icon('chevron-right',17)}</button>`:submitBtn(s,test||locked?'primary':'')}</div>`;
 main(`<div class="run-bar ${test?'timed':''}">
 <a class="back" href="#${test?'exam':'practice'}">${icon('arrow-left',18)}<span>${esc(s.title)}</span></a>
 ${test?`<div class="clock-wrap">${icon('timer',19)} <b class="clock" data-clock>${timeLeft(s)}</b></div>`:''}
 ${one?'':`<div class="actions">${action('open-palette','<span>'+(index+1)+' / '+s.ids.length+'</span>','layout-grid','','btn sm')}${submitBtn(s,test?'primary sm':'sm')}</div>`}</div>
 <div class="run-body ${one?'one':'split'}">
 <div class="work-area">${question(s,q,index,locked)}
 <div class="question-bottom">${bottom}</div>
 <p class="caption key-tips">${q.kind==='choice'?`<kbd>1</kbd> – <kbd>${q.options.length}</kbd> chọn đáp án`:q.kind==='write'?'Bài làm lưu theo từng thay đổi':'Nhập câu trả lời'} ${one?'':' · <kbd>←</kbd> <kbd>→</kbd> chuyển câu'} ${test?'':' · <kbd>Enter</kbd> kiểm tra'}</p>
 </div>
 ${one?'':`<aside class="run-aside panel padded flow"><div class="palette flow">${boardPanel(s)}</div><div class="saved-line">${icon('save',15)} Đang lưu trên máy</div></aside>`}
 </div>`);
 function jump(pos){
   if(s.end||pos<0||pos>=s.ids.length)return;
   s.pos=pos;save();redraw();
 }
 function update(){
   if(one)return;
   const palette=$('.palette');
   if(!palette||s.end)return;
   const pos=$('.q-grid',palette).scrollTop;
   palette.innerHTML=boardPanel(s);wires(palette,jump);
   $('.q-grid',palette).scrollTop=pos;
 }
 function changed(){
   if(s.end)return;
   if(test&&Date.now()>=s.deadline){timer();return}
   save();
   if(!one&&!locked&&!test&&$('#next-q'))$('#next-q').innerHTML=(answered(s,id)?'Tiếp':'Bỏ qua')+' '+icon('chevron-right',17);
   update();
 }
 const current=$('.question');
 mountQuestion(current,s,q,locked,changed,update);
 if(!one){
    wires($('.palette'),jump);
    $('.q-grid .current')?.scrollIntoView({block:'nearest'});
    $('#prev-q').onclick=()=>jump(index-1);
    if($('#next-q'))$('#next-q').onclick=()=>jump(index+1);
    $('[data-do=open-palette]').onclick=()=>{
      const d=dialog(`<div class="modal-top"><h2>Chuyển đến câu</h2>${smallBtn('close','Đóng','x')}</div><div class="modal-body flow">${boardPanel(s)}</div>`,'palette-modal');
      wires(d,jump);$('.q-grid .current',d)?.scrollIntoView({block:'nearest'});
    };
 }
 if($('#check-q'))$('#check-q').onclick=()=>{
    if(!answered(s,id)){toast(q.kind==='choice'?'Hãy chọn một phương án.':'Hãy nhập câu trả lời trước khi kiểm tra.');$('#answer')?.focus();return}
    s.checked[id]=true;recordOnce(s,q);save();redraw(true);
    requestAnimationFrame(()=>$('#explanation')?.scrollIntoView({block:'nearest'}));
 };
 if(locked&&one)$('[data-do=try-single]').onclick=()=>{delete state.sessions.single;save();redraw()};
}
screens.single=id=>{
 if(!qs.has(id))return screens.practice();
 if(state.sessions.single?.ids[0]!==id){
   state.sessions.single=newSession('single','Luyện từng câu',[id]);save();
 }
 showCurrent(state.sessions.single);
};
screens.run=kind=>{
 const session=['exam','practice'].includes(kind)?state.sessions[kind]:null;
 if(!session)return kind==='exam'?screens.exam():screens.practice();
 if(session.deadline&&Date.now()>=session.deadline){timer();return}
 showCurrent(session);
};
act['submit-set']=()=>{
 const s=state.sessions[route()[1]];
 if(!s||s.end)return;
 const test=s.kind==='exam',count=countAnswers(s),blank=s.ids.length-count,marks=Object.keys(s.marks).length;
 confirmBox(test?'Nộp bài thi?':'Kết thúc lượt luyện?',`Đã trả lời <b>${count}/${s.ids.length}</b> câu${marks?', đánh dấu '+marks+' câu':''}. ${blank?`Còn <b>${blank} câu trống</b> sẽ tính 0 điểm. `:''}Bạn có thể xem lại từng câu và tự chấm phần viết sau khi ${test?'nộp bài':'kết thúc'}.`,test?'Nộp bài':'Xem kết quả',()=>{
   if(s.end)return;
   finish(s,!!s.deadline&&Date.now()>=s.deadline);go('result/'+s.id);
 });
};
function timer(){
 const s=state.sessions.exam;
 if(!s||s.end)return;
 if(Date.now()>=s.deadline){
   finish(s,true);refreshNav();
   if(route()[0]==='run'&&route()[1]==='exam')go('result/'+s.id);
   else {
      if(['exam','home','history'].includes(route()[0]||'home'))redraw(true);
      toast('Hết giờ thi. Bài đã nộp, xem kết quả trong Lịch sử thi.');
   }
   return;
 }
 for(const el of $$('[data-clock]')){
   const value=timeLeft(s);
   if(el.textContent!==value)el.textContent=value;
   el.classList.toggle('red',s.deadline-Date.now()<=300000);
 }
}
setInterval(timer,500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)timer()});
window.addEventListener('pageshow',timer);
document.addEventListener('keydown',e=>{
 if(!['run','single','result'].includes(route()[0])||$('dialog[open]')||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.isComposing)return;
 if(e.target.closest('textarea,select,input,[contenteditable]')){
    if(e.target.matches('input#answer')&&e.key==='Enter'){e.preventDefault();($('#check-q')||$('#next-q'))?.click()}
    return;
 }
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();$(e.key==='ArrowRight'?'#next-q':'#prev-q')?.click();
 }else if(e.key==='Enter'&&!e.target.closest('button,a,summary')){
    e.preventDefault();($('#check-q')||$('#next-q'))?.click();
 }else if(/^[1-5]$/.test(e.key)&&!e.repeat){
    $(`.choice[data-value="${+e.key-1}"]:not(:disabled)`)?.click();
 }
});

function scoreCard(s,t){
 const exam=s.kind==='exam';
 return `<div class="score-block panel padded">
 <div class="score-board"><span class="score-title">${t.waiting?'Điểm tạm tính':exam?'Điểm bài thi':'Điểm luyện tập'}</span>
 <div class="score-display">${t.display}</div>
 <span class="score-time">${icon('timer',16)} ${timeFmt((s.end-s.start)/1000)} ${s.timeout?'· Hết giờ':''}</span></div>
 <div class="score-side">
 <div class="score-stats">${[[t.right,'Đúng','right'],[t.wrong,'Sai','failed'],[t.blank,'Bỏ trống',''],[t.partial,'Đúng một phần',''],[t.waiting,'Chờ tự chấm','awaiting']].filter(([n,_,c])=>c==='right'||c==='failed'||n).map(([n,label,c])=>`<div class="${c}"><strong>${n}</strong><small>${label}</small></div>`).join('')}</div>
 <div class="actions">
 ${t.waiting?action('pending-essay','Tự chấm '+t.waiting+' câu','list-checks','','btn primary sm'):''}
 ${t.missed.length?action('repeat-missed','Luyện lại '+t.missed.length+' câu','rotate-ccw','','btn sm'+(t.waiting?'':' primary')):''}
 ${action('repeat-all','Luyện lại cả bộ','refresh-cw','','btn sm')}
 </div>
 </div></div>`;
}
function breakdown(t){
 return `<h3>Kết quả theo chương</h3><p class="caption">Số câu đúng trọn vẹn trên tổng số câu trong chương.</p>
 <div class="chapter-scores">${t.by.map(item=>`<a href="#chapter/${item.ch}" title="Mở chương ${item.ch}"><div class="block-head"><span>${item.ch}. ${chapter(item.ch).title}</span><b>${item.right}/${item.n}</b></div>${progress(pct(item.right,item.n),item.right===item.n?'teal':'')}</a>`).join('')}</div>`;
}
screens.result=id=>{
 const s=findResult(id);
 if(!s){main(empty('history','Không tìm thấy lượt làm bài','Trang này chỉ lưu lượt luyện gần nhất và lịch sử các đề thi.','<a class="btn primary" href="#history">Lịch sử thi</a>'));return}
 const exam=s.kind==='exam',initial=summary(s);
 let index=params().has('i')?Number(params().get('i')):s.ids.indexOf(initial.pending[0]||initial.missed[0]);
 if(!Number.isInteger(index)||index<0||index>=s.ids.length)index=0;
 main(head(exam?'Kết quả thi thử':'Kết quả luyện tập',esc(s.title)+' · '+datestr(s.end),`<a href="#${exam?'exam':'practice'}" class="btn">${icon('arrow-left',17)} ${exam?'Chọn đề khác':'Luyện tập'}</a>`)+`
 <div id="score"></div><div class="split review-area">
 <div class="flow">
 <div class="block-head" id="review-anchor"><h2>Chữa từng câu</h2>
 <div class="group">${smallBtn('prev-review','Câu trước','chevron-left')}<b id="review-n"></b>${smallBtn('next-review','Câu tiếp','chevron-right')}</div></div>
 <div id="review-question"></div>
 <div class="question-bottom"><button class="btn" id="prev-q">${icon('chevron-left',17)} Trước</button>
 <a class="inline" id="fix-one" href="#practice">Làm lại câu này</a>
 <button class="btn primary" id="next-q">Tiếp ${icon('chevron-right',17)}</button></div>
 </div>
 <aside class="flow review-nav"><section class="panel padded flow"><h3>Danh sách câu</h3>
 <div id="review-grid"></div><div class="legend"><span><i class="right"></i>Đúng</span><span><i class="failed"></i>Chưa đúng</span><span><i></i>Trống</span><span><i class="flagged"></i>Đánh dấu</span><span><i class="awaiting"></i>Tự chấm</span></div>
 <div class="actions" id="review-links"></div></section>
 <section class="panel padded flow" id="by-chapter"></section></aside>
 </div>`);
 const prev=$('[data-do=prev-review]'),next=$('[data-do=next-review]');
 const target=$('#review-question');
 function jump(i,scroll=true){
    if(i<0||i>=s.ids.length)return;
    index=i;
    const q=qs.get(s.ids[i]);
    history.replaceState(null,'','#result/'+s.id+'?i='+i);
    $('#review-n').textContent=(i+1)+' / '+s.ids.length;
    $('#prev-q').disabled=prev.disabled=i===0;
    $('#next-q').disabled=next.disabled=i===s.ids.length-1;
    $('#fix-one').href='#single/'+q.id;
    target.innerHTML=question(s,q,i,true,true);
    mountQuestion(target,s,q,true,()=>{},update);
    update();
    if(scroll)$('#review-anchor').scrollIntoView();
 }
 function update(){
    const t=summary(s);
    $('#score').innerHTML=scoreCard(s,t);
    $('#by-chapter').innerHTML=breakdown(t);
    if(t.missed.length)$('[data-do=repeat-missed]').onclick=()=>startPractice(t.missed,'Ôn câu chưa đúng · '+s.title);
    if(t.waiting)$('[data-do=pending-essay]').onclick=()=>jump(s.ids.indexOf(t.pending[0]));
    $('[data-do=repeat-all]').onclick=()=>startPractice(s.ids,s.title);
    const g=$('#review-grid'),top=$('.q-grid',g)?.scrollTop||0;
    g.innerHTML=grid(s,index,true);wires(g,jump);$('.q-grid',g).scrollTop=top;
    const links=$('#review-links');
    links.innerHTML='';
    for(const [name,ids] of [['Chưa đúng',t.missed],['Đánh dấu',t.marked],['Tự chấm',t.pending]]){
      if(!ids.length)continue;
      const b=document.createElement('button');
      b.className='btn sm soft';b.innerHTML=name+' ('+ids.length+') '+icon('chevron-right',13);
      b.onclick=()=>jump(s.ids.indexOf(ids.find(id=>s.ids.indexOf(id)>index)||ids[0]));links.appendChild(b);
    }
 }
 prev.onclick=$('#prev-q').onclick=()=>jump(index-1);
 next.onclick=$('#next-q').onclick=()=>jump(index+1);
 jump(index,false);
};

import {$,esc,link,heading,on,view,roman,data,state,progress,known,wrong,cname} from './core.js'


 function stats(list){
  const total=list.length,right=list.filter(known).length
  const errors=list.filter(q=>known(q)===false).length
  const done=right+errors,unseen=total-done
  return {total,right,errors,done,unseen}
 }
 function stripe({total,right,errors,unseen}){
  return `<div class="progress-stripe" role="img" aria-label="${right} đúng, ${errors} sai, ${unseen} chưa làm">
    <i style="width:${100*right/total}%"></i><i style="width:${100*errors/total}%"></i></div>`
 }
 function chapter(c){
  const s=stats(c.questions)
  return `<article class="progress-row">
   <div class="rowtitle">${link('chapters/'+c.n,roman[c.n]+'. '+esc(c.title),'','progress-title')}<span class="tiny">${progress(c.lessons)}/${c.lessons.length} bài đã học</span></div>
   ${stripe(s)}
   <div class="rowtitle"><div class="progress-labels"><span class="green">${s.right} đúng</span><span class="${s.errors?'red':''}">${s.errors} sai</span><span>${s.unseen} chưa làm</span></div>
    <div class="actions">${s.errors?link('quiz/wrong/'+c.n,'Sửa câu sai','refresh-cw','textlink'):''}
    ${s.unseen?link('quiz/unseen/'+c.n,'Luyện câu mới','play','textlink'):link('quiz/ch/'+c.n,'Luyện chương','play','textlink')}</div></div>
   </article>`
 }
 function recommend(){
  const weak=data.lessons.map(l=>({l,...stats(l.questions)})).filter(s=>s.errors)
   .sort((a,b)=>b.errors-a.errors||a.right/a.done-b.right/b.done)
  const due=data.cards.filter(c=>state.flash[c.id]?.next<=Date.now()).length
  const available=data.questions.filter(q=>!state.record[q.id]).length
  const remaining=wrong().length
  const next=state.session?link('play','Tiếp tục làm bài','play','btn primary full'):
   remaining?link('quiz/wrong','Sửa '+remaining+' câu sai','refresh-cw','btn primary full'):
   available?link('quiz/unseen','Luyện câu chưa làm','play','btn primary full'):
   link('exam','Làm đề tổng hợp','timer','btn primary full')
  const top=weak.slice(0,5).map(({l,errors})=>`<div class="target-lesson">
   <div class="tiny">${cname(l.n)} · <span class="red">${errors} câu sai</span></div>
   <h3>${esc(l.title)}</h3><div class="actions">${link('lesson/'+l.id,'Xem bài','book-open','textlink')}${link('quiz/lesson/'+l.id,'Luyện lại','play','textlink')}</div></div>`).join('')
  return `<div class="panel pad stack-sm"><h2>Ôn tiếp</h2>${next}
   ${due?link('cards/due',due+' thẻ đến hạn','layers','btn full'):link('cards','Ôn thẻ ghi nhớ','layers','btn full')}
   ${link('guide','Xem 65 ý chính','zap','btn full')}</div>
   <section class="panel pad"><h2>${weak.length?'Bài cần xem lại':'Gợi ý ôn tập'}</h2>
   ${top?`<p class="smalltext">Ưu tiên tối đa 5 bài có nhiều câu sai nhất ở lần trả lời gần đây.</p>${top}`:
    available?`<p>Thử một lượt câu hỏi trải đều cả 9 chương. Các bài có câu sai sẽ xuất hiện ở đây để bạn xem lại.</p>${link('quiz','Luyện tổng hợp','list-checks','textlink gapabove')}`:
    `<p>Bạn đã trả lời đúng cả ngân hàng ở lần làm gần nhất. Thử làm các tình huống có giới hạn thời gian.</p>${link('exam/applied','Thi câu vận dụng','timer','textlink gapabove')}`}</section>`
 }
 on('progress',()=>{
  const s=stats(data.questions)
  const applied=stats(data.questions.filter(q=>q.applied))
  const exams=state.history.filter(h=>h.exam)
  view(heading('Cá nhân','Tiến độ ôn thi','Biểu đồ dùng lần trả lời đã chấm gần nhất của từng câu. Câu bỏ trống không thay đổi kết quả cũ.',link('history','Lịch sử làm bài','history'))+
   `<div class="twocol"><section class="stack">
    <div class="panel pad"><div class="rowtitle"><h2>Ngân hàng câu hỏi</h2><span class="badge">${s.done} / ${s.total} đã làm</span></div>
     ${stripe(s)}<div class="rowtitle progress-summary">
     <span class="green"><b>${s.right}</b> đúng</span><span class="red"><b>${s.errors}</b> sai</span>
     <span><b>${s.unseen}</b> chưa làm</span></div>
     <p class="smalltext">Bạn đã làm ${applied.done}/${applied.total} câu vận dụng${applied.done?', đúng '+applied.right+' câu':''}. ${exams.length?'Đã lưu '+exams.length+' lượt thi thử.':'Chưa có lượt thi thử.'}</p>
    </div>
    <div class="panel">${data.chapters.map(chapter).join('')}</div></section>
    <aside class="stack">${recommend()}</aside></div>`)
 })

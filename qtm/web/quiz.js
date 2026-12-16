import {$,$$,esc,icon,mark,link,cmd,only,empty,bar,pct,heading,shuffle,openDialog,closeDialog,dialogHead,toast,on,emit,route,go,view,roman,data,state,save,wrong,saved,cname,chapOptions,refs,when,score,duration} from './core.js'


 const poolFor=(source,id)=>{
  switch(source){
   case 'lesson':return data.l[id]?.questions||[]
   case 'ch':return data.chapters[id-1]?.questions||[]
   case 'wrong':return wrong().filter(q=>!id||q.n===+id)
   case 'saved':return saved()
   case 'unseen':return data.questions.filter(q=>!state.record[q.id]&&(!id||q.n===+id))
   case 'retry':return (state.history.find(h=>h.id===id)?.items||[]).filter(r=>!r.ok).map(r=>data.q[r.id]).filter(Boolean)
   default:return data.questions
  }
 }
 function config(exam,source='all',id=''){
  const pool=poolFor(source,id)
  const label=({lesson:data.l[id]?.title,ch:data.chapters[id-1]?.title,wrong:'Câu còn sai'+(id?' · '+cname(+id):''),saved:'Câu đã lưu',unseen:'Câu chưa làm'+(id?' · '+cname(+id):''),retry:'Câu sai và bỏ trống trong lượt đã chọn'})[source]||'Toàn bộ học phần'
  const filters=['all','ch','applied'].includes(source)
  const resume=state.session
  const count=filters&&source!=='ch'||source==='unseen'?Math.min(pool.length,exam?60:10):pool.length
  view(heading('Ngân hàng · '+data.questions.length+' câu',exam?'Thi thử':'Luyện trắc nghiệm',exam?'Chấm điểm và xem lời giải sau khi nộp bài.':'Chọn một đáp án rồi xem ngay lời giải và nguồn đối chiếu.')+
    (resume?`<div class="panel pad resume-alert">${mark('timer',4)}<div class="grow"><h3>${resume.exam?'Bài thi':'Bài luyện'} đang làm</h3><p>${resume.items.filter(x=>x.choice!=null).length}/${resume.items.length} câu đã trả lời ${resume.exam?'· Đồng hồ vẫn chạy':''}</p></div>${link('play','Tiếp tục','play','btn primary')}${cmd('abandon','Bỏ bài','','btn small')}</div>`:'')+
    (!pool.length?empty('circle-check','Chưa có câu phù hợp','Hãy thử một bộ câu khác.',link('quiz','Luyện tất cả','list-checks','btn primary')):
    `<div class="twocol"><section class="panel pad config">
      <div class="rowtitle"><h2 id="scope-label">${esc(label)}</h2><strong class="badge" id="available">${pool.length} câu</strong></div>
      ${filters?`<label class="question-type">Bộ câu hỏi<select id="question-set">
       <option value="all">Trộn hai bộ · ${data.questions.length} câu</option>
       <option value="lessons">Theo bài học · ${data.questions.filter(q=>!q.applied).length} câu</option>
       <option value="applied" ${source==='applied'?'selected':''}>Tình huống vận dụng · ${data.questions.filter(q=>q.applied).length} câu</option>
       </select></label>
       <div class="rowtitle tinyline"><label>Phạm vi ôn tập</label><div class="actions">${cmd('no-ch','Bỏ chọn','','textlink')}${cmd('all-ch','Chọn tất cả','','textlink')}</div></div>
       <div class="checks">${data.chapters.map(c=>`<label><input type="checkbox" name="chap" value="${c.n}" ${source!=='ch'||c.n===+id?'checked':''}><span><b>${roman[c.n]}.</b> ${esc(c.title)}</span><small>${c.questions.length}</small></label>`).join('')}</div>`:`<p>Chọn ngẫu nhiên từ ${pool.length} câu trong bộ này.</p>`}
      <div class="fields"><label>Số câu<input id="quantity" type="number" min="1" max="${pool.length}" value="${count}"></label>
      ${exam?'<label>Thời gian (phút)<input type="number" id="minutes" min="1" max="240" value="90"></label>':`<label>Thứ tự<select id="order"><option value="mixed">Trộn đều các chương</option><option value="linear">Theo thứ tự bài</option></select></label>`}
      </div>
      <div class="actions">${[10,20,30,45,60].map(v=>cmd('qty:'+v,v+' câu','','btn small')).join('')}${cmd('qty:all','Tất cả','','btn small')}</div>
      <p class="muted" id="cfgmessage" aria-live="polite">${resume?'Tiếp tục hoặc bỏ bài đang làm trước khi bắt đầu bài mới.':''}</p>
      ${cmd('start',exam?'Bắt đầu thi thử':'Bắt đầu luyện','play','btn primary full',resume?'disabled':'')}
     </section><aside class="stack">
      <div class="panel pad"><h2>${exam?'Quy ước đề thử':'Luyện theo nhu cầu'}</h2>
      ${exam?`<p>Đề cương ghi <b>90 phút</b>, hình thức trắc nghiệm, trọng số 50%. Số câu và phân bố chương dưới đây do website tự chọn để luyện.</p>
      <p>Mặc định 60 câu trong 90 phút, trung bình 1 phút 30 giây/câu. Khi chọn đủ 9 chương, mỗi chương có 6 hoặc 7 câu. Một đáp án đúng mỗi câu, không trừ điểm. Rời trang không dừng thời gian.</p>${link('book/intro','Đọc đề cương','file-text','textlink')}`:
      `<div class="stack-sm">${link('quiz/wrong','Làm lại câu sai · '+wrong().length,'refresh-cw','btn full')}${link('quiz/saved','Câu đã lưu · '+saved().length,'bookmark','btn full')}${link('quiz/unseen','Câu chưa làm · '+poolFor('unseen').length,'circle-help','btn full')}${link('quiz','Tất cả các chương','list','btn full')}${link('progress','Tiến độ theo chương','chart-column','btn full')}</div>`}
      </div>
      <div class="panel pad"><h3>${icon('keyboard')} Phím tắt</h3><p>Nhấn 1–4 hoặc A–D để chọn. Dùng ← và → để chuyển câu. Nhấn F để đánh dấu xem lại.</p>${link('history','Lịch sử làm bài','history','textlink')}</div>
     </aside></div>`))
  if(!pool.length)return
  const available=c=>{
   const kind=$('#question-set')?.value
   return c.questions.filter(q=>kind==='applied'?q.applied:kind==='lessons'?!q.applied:true)
  }
  const chosen=()=>filters?$$('input[name="chap"]:checked').flatMap(el=>available(data.chapters[+el.value-1])):pool
  const refresh=()=>{
   const max=chosen().length
   $('#quantity').max=max;$('#available').textContent=max+' câu'
   if(filters){
    const selected=$$('input[name="chap"]:checked')
    $('#scope-label').textContent=selected.length===1?data.chapters[+selected[0].value-1].title:selected.length===data.chapters.length?'Toàn bộ học phần':selected.length?'Đã chọn '+selected.length+' chương':'Chọn chương'
    $$('.checks small').forEach((el,i)=>el.textContent=available(data.chapters[i]).length)
   }
   if(max && +$('#quantity').value>max)$('#quantity').value=max
   if(!resume)$('#cfgmessage').textContent=max?'':'Chọn ít nhất một chương.'
   $('[data-act="start"]').disabled=!!resume||!max
  }
  for(const b of $$('[name="chap"]')) b.onchange=refresh
  on('all-ch',()=>{$$('[name="chap"]').forEach(b=>b.checked=true);refresh()})
  on('no-ch',()=>{$$('[name="chap"]').forEach(b=>b.checked=false);refresh()})
  if(filters){$('#question-set').onchange=refresh;refresh()}
  on('qty',v=>{const max=chosen().length;if(max)$('#quantity').value=Math.min(max,v==='all'?Infinity:+v)})
  on('start',()=>{
   if(state.session||!$('#quantity'))return
   const qty=+$('#quantity').value,mins=exam?+$('#minutes').value:0,candidates=chosen()
   if(!Number.isInteger(qty)||qty<1||qty>candidates.length){$('#cfgmessage').textContent='Nhập số câu từ 1 đến '+candidates.length+'.';return}
   if(exam&&(!Number.isInteger(mins)||mins<1||mins>240)){$('#cfgmessage').textContent='Nhập số phút từ 1 đến 240.';return}
   const qs=(!exam&&$('#order').value==='linear')?candidates.slice(0,qty):balanced(candidates,qty)
   const start=Date.now()
   state.session={exam,start,end:exam?start+mins*60000:0,i:0,items:qs.map(q=>({id:q.id,order:shuffle([0,1,2,3]),choice:null,flag:false}))}
   save();go('play')
  })
 }
 function balanced(qs,n){
  let groups=shuffle(data.chapters.map(c=>shuffle(qs.filter(q=>q.n===c.n))).filter(a=>a.length))
  const result=[]
  while(result.length<n&&groups.length){
   const a=groups.shift();result.push(a.pop())
   if(a.length)groups.push(a)
  }
  return shuffle(result)
 }
 on('quiz',(src,id)=>config(false,src,id))
 on('exam',(src,id)=>config(true,src,id))
 on('abandon',()=>openDialog(dialogHead('Bỏ bài hiện tại?')+`<p>Câu trả lời trong lượt này sẽ bị bỏ. Các câu đã chấm trong chế độ luyện vẫn nằm trong sổ ôn tập.</p><div class="actions">${cmd('close','Quay lại')}${cmd('discard','Bỏ bài','','btn danger')}</div>`))
 on('discard',()=>{state.session=null;save();closeDialog();if(route()[0]==='play')go('quiz');else emit('render')})
 function record(q,choice){
  const ok=choice===q.answer,old=state.record[q.id]
  state.record[q.id]={ok,choice,count:(old?.count||0)+1,time:Date.now()}
  return ok
 }
 const bookmark=q=>only('star:'+q.id,state.saved[q.id]?'Bỏ lưu câu hỏi':'Lưu câu hỏi',state.saved[q.id]?'bookmark-check':'bookmark','icon-btn '+(state.saved[q.id]?'starred':''))
 on('star',id=>{
  state.saved[id]=!state.saved[id];save()
  $$('[data-act="star:'+id+'"]').forEach(b=>{b.outerHTML=bookmark(data.q[id])})
  toast(state.saved[id]?'Đã lưu vào sổ ôn tập':'Đã bỏ lưu câu hỏi')
  if(route()[0]==='saved'&&route()[1]==='stars')emit('render')
 })
 const letters='ABCD'
 function reviewOptions(q,r){
  const order=r.order||[0,1,2,3]
  return '<div class="options reviewitems">'+order.map((idx,j)=>{
   const picked=idx===r.choice,correct=idx===q.answer
   return `<div class="option ${correct?'correct':picked?'incorrect':''}">${r.order?'<span class="letter">'+letters[j]+'</span>':''}<span class="grow">${esc(q.options[idx])}${picked?' <b>· Bạn chọn</b>':''}</span>${picked||correct?icon(correct?'circle-check':'circle-x'):''}</div>`
  }).join('')+'</div>'
 }
 function feedback(q,choice){
  const good=choice===q.answer
  return `<div class="feedback ${good?'ok':'bad'}"><h3>${icon(good?'circle-check':'circle-x')}${choice==null?'Chưa trả lời':good?'Chính xác':'Chưa đúng'}</h3>
   ${!good&&choice!=null?`<p>Bạn chọn <b>${esc(q.options[choice])}</b></p>`:''}
   <p>Đáp án đúng <b>${esc(q.options[q.answer])}</b></p><p>${esc(q.explanation)}</p></div>
   <div class="refs">${link('lesson/'+q.lesson,esc(data.l[q.lesson].title),'book-open','btn small')}${refs(data.l[q.lesson])}</div>`
 }
 function play(){
  const s=state.session
  if(!s)return view(empty('clipboard-check','Không có bài đang làm','Mở lượt luyện mới hoặc xem lại lịch sử.',link('history','Lịch sử','history')+' '+link('quiz','Luyện tập','play','btn primary')))
  const cur=s.items[s.i],q=data.q[cur.id],total=s.items.length,done=s.items.filter(r=>r.choice!=null).length
  const marked=cur.choice!=null&&!s.exam
  view(`<div class="rowtitle examstrip"><div class="actions">${link(s.exam?'exam':'quiz','Tạm rời bài','arrow-left','plain')}<span class="badge">${s.exam?'Thi thử':'Luyện tập'}</span></div>
    <strong class="clock">${icon('timer')} <span id="clock">${clockText(s)}</span></strong></div>
    <div class="twocol work"><section class="panel pad question">
     <div class="rowtitle"><div class="eyebrow">Câu ${s.i+1} / ${total}${s.exam?'':` · ${cname(q.n)}${q.applied?' · Vận dụng':''}`}</div><div class="actions">
      ${only('flag',cur.flag?'Bỏ cờ':'Đánh dấu xem lại','flag','icon-btn '+(cur.flag?'starred':''))}${bookmark(q)}</div></div>
     <h2>${esc(q.question)}</h2>
     <div class="options">${cur.order.map((idx,j)=>{
      const picked=cur.choice===idx,correct=idx===q.answer
      const cl=marked?(correct?'correct':picked?'incorrect':''):(picked?'chosen':'')
      return cmd('answer:'+j,`<span class="letter">${letters[j]}</span><span class="grow">${esc(q.options[idx])}</span>${marked&&(picked||correct)?icon(correct?'circle-check':'circle-x'):picked?icon('check'):''}`,'','option '+cl,(marked?'disabled ':'')+'aria-pressed="'+picked+'"')
     }).join('')}</div>
     ${marked?feedback(q,cur.choice):''}
     <div class="rowtitle qnav">${cmd('jump:'+(s.i-1),'Trước','chevron-left','btn',s.i===0?'disabled':'')}
     ${s.i===total-1?cmd('finish',s.exam?'Nộp bài':'Kết thúc','check','btn primary'):cmd('jump:'+(s.i+1),'Câu tiếp '+icon('chevron-right',16),'','btn primary')}</div></section>
    <aside class="panel pad navq"><div class="rowtitle"><h3>Phiếu trả lời</h3><b>${done}/${total}</b></div>${bar(done,total)}
    <div class="jumpgrid">${s.items.map((r,i)=>cmd('jump:'+i,String(i+1),'','jump '+(i===s.i?'current ':'')+(r.flag?'flagged ':'')+(r.choice!=null?(s.exam?'filled':r.choice===data.q[r.id].answer?'right':'fail'):''),'aria-label="Câu '+(i+1)+(r.choice!=null?', đã chọn':'')+(r.flag?', đã đánh dấu':'')+'"')).join('')}</div>
    <div class="meta">${icon('flag',15)} ${s.items.filter(r=>r.flag).length} đánh dấu · ${total-done} chưa chọn</div>
    ${cmd('finish',s.exam?'Nộp bài':'Kết thúc luyện tập','clipboard-check','btn primary full')}
    <p class="smalltext">${s.exam?'Hết giờ sẽ tự nộp. Đổi đáp án được trước khi nộp.':'Chấm ngay khi chọn. Câu đã chấm được giữ nguyên.'}</p></aside></div>`)
  const curr=$('.jump.current'),parent=$('.jumpgrid')
  if(curr&&parent)parent.scrollTop=Math.max(0,curr.offsetTop-parent.clientHeight/2)
 }
 on('play',play)
 function clockText(s){return duration(Math.max(0,s.exam?Math.ceil((s.end-Date.now())/1000):Math.floor((Date.now()-s.start)/1000)))}
 on('tick',()=>{
  const s=state.session
  if(!s)return
  if(s.exam&&s.end<=Date.now()){submit(true);return}
  if($('#clock')){$('#clock').textContent=clockText(s);$('#clock').classList.toggle('red',s.exam&&s.end-Date.now()<60000)}
 })
 on('jump',num=>{
  const s=state.session
  if(!s||!s.items[+num])return
  s.i=+num;save();play();window.scrollTo(0,0)
 })
 on('flag',()=>{const s=state.session,r=s.items[s.i];r.flag=!r.flag;save();play()})
 on('answer',num=>{
  const s=state.session
  if(!s)return
  if(s.exam&&s.end<=Date.now()){submit(true);return}
  const r=s.items[s.i]
  if(r.choice!=null&&!s.exam)return
  r.choice=r.order[+num]
  if(!s.exam)record(data.q[r.id],r.choice)
  save();play();emit('frame')
 })
 on('keys-play',e=>{
  const s=state.session
  if(!s)return
  const char=e.key.toUpperCase()
  const pick=/^[1-4]$/.test(char)?+char-1:letters.indexOf(char)
  if(pick>=0&&char.length===1)emit('answer',pick)
  else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();emit('jump',s.i+(e.key==='ArrowRight'?1:-1))}
  else if(char==='F')emit('flag')
 })
 on('finish',()=>{
  const s=state.session
  if(!s)return
  const left=s.items.filter(r=>r.choice==null).length,flags=s.items.filter(r=>r.flag).length
  openDialog(dialogHead(s.exam?'Nộp bài thi?':'Kết thúc lượt luyện?')+`<p>Đã trả lời <b>${s.items.length-left}/${s.items.length}</b> câu, còn ${flags} câu đánh dấu. ${left?`Có <b>${left} câu trống</b> sẽ tính 0 điểm.`:''}</p>
  <div class="actions">${cmd('close','Quay lại')}${left?cmd('blank','Đến câu trống'):''}${cmd('submit','Chấm điểm','check','btn primary')}</div>`)
 })
 on('blank',()=>{closeDialog();emit('jump',state.session.items.findIndex(r=>r.choice==null))})
 on('submit',()=>submit(false))
 function submit(expired){
  const s=state.session
  if(!s)return
  const finish=s.exam?Math.min(Date.now(),s.end):Date.now()
  if(s.exam&&finish>=s.end)expired=true
  const h={id:String(s.start),exam:s.exam,finish,expired,time:Math.max(0,Math.floor((finish-s.start)/1000)),items:s.items.map(r=>{
   const q=data.q[r.id]
   if(s.exam&&r.choice!=null)record(q,r.choice)
   return {id:r.id,choice:r.choice,flag:r.flag,order:r.order,ok:q.answer===r.choice}
  })}
  state.history.unshift(h);state.history=state.history.slice(0,60)
  state.session=null;save();closeDialog()
  go('result/'+h.id)
 }
 function reviewRows(items){
  on('review',id=>{
   const target=$('#reveal-'+id),r=items.find(a=>a.id===id)
   if(!target||!r)return
   if(!target.firstElementChild)target.innerHTML=reviewOptions(data.q[id],r)+feedback(data.q[id],r.choice)
   target.hidden=!target.hidden
   $('[data-act="review:'+id+'"]').setAttribute('aria-expanded',String(!target.hidden))
  })
  return items.map((r,i)=>{
   const q=data.q[r.id]
   return `<div class="panel review"><div class="reviewtop"><button data-act="review:${q.id}" aria-expanded="false" aria-controls="reveal-${q.id}">${icon(r.ok?'circle-check':'circle-x',18)}<span class="${r.ok?'green':'red'}">${r.num||i+1}.</span><b>${esc(q.question)}</b>${r.flag?icon('flag',16):''}${icon('chevron-down',15)}</button>${bookmark(q)}</div>
   <div class="reveal" id="reveal-${q.id}" hidden></div></div>`
  }).join('')
 }
 on('result',(id,which='all')=>{
  const h=state.history.find(x=>x.id===id)
  if(!h)return go('history')
  const total=h.items.length,right=h.items.filter(r=>r.ok).length
  const items=h.items.map((r,i)=>({...r,num:i+1})).filter(r=>which==='wrong'?!r.ok:which==='flag'?r.flag:which==='blank'?r.choice==null:true)
  view(heading(h.exam?'Thi thử':'Lượt luyện',h.expired?'Đã tự nộp khi hết giờ':'Kết quả làm bài',when(h.finish),`<div class="actions">${link('progress','Bài cần ôn','chart-column')}${link('history','Lịch sử','history')}</div>`)+
   `<div class="panel pad resulthead"><div class="resultnum">${score(right,total)}<small> / 10</small></div>
    <div class="grow"><h2>${right}/${total} câu đúng · ${pct(right,total)}%</h2><p>${duration(h.time)} (phút:giây) · ${h.items.filter(r=>r.choice==null).length} bỏ trống</p>${bar(right,total)}</div>
    ${total>right?link('quiz/retry/'+id,'Luyện '+(total-right)+' câu chưa đúng','refresh-cw','btn primary'):link('exam','Thi thử','timer','btn primary')}</div>
    <div class="breakdown">${data.chapters.map(c=>{
     const a=h.items.filter(r=>data.q[r.id].n===c.n)
     return a.length?`<a class="panel" href="#chapters/${c.n}" title="${esc(c.title)}">${cname(c.n)}<b>${a.filter(r=>r.ok).length}/${a.length}</b>${bar(a.filter(r=>r.ok).length,a.length)}</a>`:''
    }).join('')}</div>
    <div class="rowtitle"><h2>Chữa bài</h2><div class="tabs">${[['all','Tất cả'],['wrong','Chưa đúng'],['blank','Bỏ trống'],['flag','Có cờ']].map(([m,t])=>link('result/'+id+'/'+m,t,'','tab '+(which===m?'active':''))).join('')}</div></div>
    <div class="stack-sm">${items.length?reviewRows(items):empty('circle-check','Không có câu trong nhóm này')}</div>`)
 })
 on('history',()=>{
  view(heading('Cá nhân','Lịch sử làm bài','Lưu 60 lượt gần nhất trên trình duyệt này.',`<div class="actions">${link('progress','Tiến độ','chart-column')}${link('exam','Đề mới','timer','btn primary')}</div>`)+
   (state.history.length?`<div class="panel">${state.history.map(h=>{
    const right=h.items.filter(r=>r.ok).length
    return `<a class="chapterrow" href="#result/${h.id}">${mark(h.exam?'timer':'clipboard-check',h.exam?2:1)}
     <div class="grow"><h3>${h.exam?'Thi thử':'Luyện tập'} · ${right}/${h.items.length} đúng</h3><p>${when(h.finish)} · ${duration(h.time)} (phút:giây)</p></div><strong>${score(right,h.items.length)} / 10</strong>${icon('chevron-right')}</a>`
   }).join('')}</div>`:empty('history','Chưa có bài đã nộp','Kết quả và lời giải sẽ xuất hiện tại đây sau khi bạn hoàn thành một lượt.',link('quiz','Bắt đầu luyện','play','btn primary'))))
 })
 on('saved',(mode='wrong')=>{
  const qs=mode==='stars'?saved():wrong()
  const notes=data.lessons.filter(l=>state.notes[l.id])
  view(heading('Cá nhân','Sổ ôn tập','Khi bạn trả lời đúng ở lần tiếp theo, câu đó sẽ rời danh sách câu sai.')+
   `<div class="rowtitle gapbelow"><div class="tabs">${[['wrong','Câu sai',wrong().length],['stars','Đã lưu',saved().length],['notes','Ghi chú',notes.length]].map(([k,t,n])=>link('saved/'+k,t+' · '+n,'','tab '+(k===mode?'active':''))).join('')}</div>${mode!=='notes'&&qs.length?link('quiz/'+(mode==='stars'?'saved':'wrong'),'Luyện bộ này','play','btn primary small'):''}</div>`+
   (mode==='notes'?(notes.length?notes.map(l=>`<section class="panel pad gapbelow"><h3>${esc(l.title)}</h3><p class="preserve">${esc(state.notes[l.id])}</p>${link('lesson/'+l.id,'Xem và sửa','pencil','textlink')}</section>`).join(''):empty('notebook-pen','Chưa có ghi chú','Ô ghi chú nằm cuối mỗi bài học.',link('chapters','Mở bài học','book-open'))):
    (qs.length?`<div class="stack-sm">${reviewRows(qs.map(q=>({id:q.id,...state.record[q.id]})))}</div>`:empty('bookmark',mode==='stars'?'Chưa lưu câu nào':'Chưa có câu cần sửa','Bạn có thể lưu câu hỏi bằng biểu tượng dấu trang.',link('quiz','Luyện trắc nghiệm','list-checks','btn primary')))))
 })
 let deck=[],revealed=false,index=0,reviewMode=false
 on('cards',(key,id)=>{
  const lesson=key==='lesson'?data.l[id]:null
  const n=lesson?.n||Number(key)||0
  const cards=lesson?data.cards.filter(c=>c.lesson===id):n?data.chapters[n-1]?.cards||[]:data.cards
  reviewMode=key==='due'
  deck=shuffle(reviewMode?cards.filter(c=>state.flash[c.id]?.next<=Date.now()):cards)
  revealed=false;index=0
  view(heading('Ôn chủ động','Thẻ ghi nhớ',lesson?esc(lesson.title):'Tự trả lời trước khi lật thẻ. Thẻ chưa nhớ sẽ quay lại cuối lượt.')+
    `<div class="rowtitle gapbelow"><select id="deck" aria-label="Chương ôn thẻ">${chapOptions(n)}</select><div class="actions">${link('cards/due','Đến hạn · '+data.cards.filter(c=>state.flash[c.id]?.next<=Date.now()).length,'history','btn '+(reviewMode?'tint':''))}${cmd('reshuffle','Trộn lại','shuffle','btn')}</div></div><div id="flash"></div>`)
  $('#deck').onchange=e=>go('cards/'+e.target.value)
  showCard()
 })
 function showCard(){
  const c=deck[index]
  if(!c){$('#flash').innerHTML=empty('circle-check',index?'Hoàn thành lượt ôn':'Chưa có thẻ đến hạn','Thẻ đã nhớ được hẹn lại sau 1, 3, 7 rồi 14 ngày.',link('cards','Ôn tất cả','layers','btn primary'));return}
  $('#flash').innerHTML=`<section class="deck panel pad"><div class="rowtitle"><span class="badge">${cname(c.n)}</span><b>${index+1} / ${deck.length}</b></div>
   ${bar(index+1,deck.length)}
   <button class="flashcard" data-act="flip"><span class="tiny">${revealed?'Giải thích':'Khái niệm'}</span><strong>${esc(c.term)}</strong>${revealed?`<span class="def">${esc(c.desc)}</span>`:''}<small>${icon('rotate-ccw',16)} Nhấn để lật thẻ · Phím cách</small></button>
   <div class="actions center">${revealed?cmd('rate:0','Chưa nhớ','refresh-cw','btn')+cmd('rate:1','Đã nhớ','check','btn primary'):cmd('flip','Xem đáp án','eye','btn primary')}${cmd('skipcard','Bỏ qua','arrow-right','btn plain')}</div></section>
   <div class="center actions gapabove">${link('lesson/'+c.lesson,esc(data.l[c.lesson].title),'book-open','textlink')}</div>`
 }
 on('reshuffle',()=>emit('render'))
 on('flip',()=>{revealed=!revealed;showCard()})
 on('skipcard',()=>{index++;revealed=false;showCard()})
 on('rate',ok=>{
  const c=deck[index],level=+ok?Math.min((state.flash[c.id]?.level||0)+1,4):0
  state.flash[c.id]={level,next:Date.now()+[0,1,3,7,14][level]*86400000}
  if(!level)deck.push(c)
  save();emit('skipcard')
 })
 on('keys-cards',e=>{if(e.code==='Space'&&deck[index]){e.preventDefault();emit('flip')}})

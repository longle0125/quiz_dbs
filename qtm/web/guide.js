import {$,esc,norm,mark,link,cmd,empty,heading,on,go,view,roman,icons,data,chapOptions,refs} from './core.js'


 on('guide',unit=>{
  const n=data.chapters[+unit-1]?.n||0
  view(heading('Sổ tay CO3151','Ôn nhanh',data.lessons.length+' điểm cần nhớ. Chọn chương hoặc tra từ khóa, rồi mở bài liên quan nếu cần đọc kỹ.',cmd('print','In phần đang xem','file-down'))+
   `<div class="panel pad guidefilter gapbelow"><label>Tìm ý chính<input id="quick-key" type="search" placeholder="Ví dụ MTTR, preempt, wildcard…"></label>
    <label>Phạm vi<select id="quick-unit">${chapOptions(n)}</select></label>
    ${link('quiz/applied','Luyện vận dụng','list-checks','btn primary')}</div>
    <div id="guideitems"></div>`)
  const filter=$('#quick-key'),selector=$('#quick-unit')
  function show(){
   const terms=norm(filter.value).trim().split(/\s+/)
   const parts=data.chapters.filter(c=>!n||c.n===n).map(c=>{
    const ls=c.lessons.filter(l=>terms.every(t=>norm([l.title,...l.terms[l.essential]].join(' ')).includes(t)))
    if(!ls.length)return ''
    return `<section class="guidegroup gapbelow"><div class="rowtitle"><div class="actions">${mark(icons[c.n],c.n)}<h2>${roman[c.n]}. ${esc(c.title)}</h2></div>${link('quiz/ch/'+c.n,'Luyện chương','play','textlink')}</div>
    <div class="panel">${ls.map(l=>{
     const [head,body]=l.terms[l.essential]
     const [src,a,b]=l.refs[0]
     return `<article class="guideitem"><div class="grow"><h3>${esc(head)}</h3><p>${esc(body)}</p>
     <div class="actions">${link('lesson/'+l.id,esc(l.title),'book-open','textlink')}${cmd('slide:'+src+':'+a+':'+a+':'+b,'Slide '+src+' · '+a+(b===a?'':'–'+b),'panels-top-left','plain')}</div></div>
     ${link('quiz/lesson/'+l.id,l.questions.length+' câu','list-checks','btn small tint')}</article>`
    }).join('')}</div></section>`
   }).join('')
   $('#guideitems').innerHTML=parts||empty('search','Chưa tìm thấy ý phù hợp','Thử từ ngắn hơn hoặc tìm trong toàn khóa học.',cmd('search','Tìm toàn khóa','search','btn primary'))
  }
  selector.onchange=()=>go('guide/'+selector.value)
  filter.oninput=show;show()
 })

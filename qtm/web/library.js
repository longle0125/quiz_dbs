import {$,esc,norm,icon,mark,link,cmd,only,heading,openDialog,closeDialog,dialogHead,on,emit,go,view,roman,data,cname,sourceLabel,pdf,refs} from './core.js'


import './slide-search.js'
import './syllabus.js'
 const authors={man:'Mani Subramanian · Ấn bản 2, © 2010',cc1:'Wendell Odom · Cisco Press, © 2020',cc2:'Wendell Odom · Cisco Press, © 2020',tan:'A. S. Tanenbaum & D. J. Wetherall · Ấn bản 5',py:'Syed Asif · Release 2.0'}
 const descriptions={man:'Kiến trúc quản lý, MIB, SNMP, RMON, thiết kế NMS và ứng dụng quản trị.',tan:'Nền tảng Ethernet, chuyển mạch, định tuyến, TCP, QoS và an ninh mạng.',cc1:'CLI, switching, STP, EtherChannel, subnetting, IPv4, IPv6 và định tuyến.',cc2:'ACL, dịch vụ IP, bảo mật, FHRP, QoS, hạ tầng đám mây và tự động hóa.',py:'Kiểu dữ liệu, tệp, ngoại lệ, Paramiko, Netmiko, NAPALM và Nornir.'}
 const books=Object.keys(authors)
 const tabs=which=>`<div class="tabs gapbelow">${[['intro','Đề cương'],['slides','Slide bài giảng'],['books','Sách & tra cứu']].map(([id,t])=>link('book/'+id,t,'','tab '+(id===which?'active':''))).join('')}</div>`
 let slide=null,indexPromise
 function showSlide(){
  const {id,p,a,b}=slide
  const l=data.lessons.find(l=>l.refs.some(([f,x,y])=>id===f&&x<=p&&p<=y))
  openDialog(dialogHead(esc(sourceLabel(id)),only('zoom',slide.zoom?'Thu nhỏ':'Phóng to',slide.zoom?'minimize-2':'maximize-2')+pdf(id,p))+
   `<div class="viewer ${slide.zoom?'zoomed':''}"><img alt="Trang ${p}" src="/slides/${id}-${p}.webp" data-act="zoom"></div>
    <div class="slidefoot">${only('step:-1','Trang trước','chevron-left')}<label>Trang <input id="page" type="number" value="${p}" min="${a}" max="${b}"> / ${b}</label>${only('step:1','Trang sau','chevron-right')}
     ${a>1||b!==data.sources[id].pages?cmd('whole','Toàn tập','expand','btn small'):''}${l?link('lesson/'+l.id,'Đến bài học','book-open','btn small tint'):''}</div>`,'viewer-dialog')
  $('#page').onchange=e=>{const page=Number(e.target.value);if(Number.isInteger(page)&&page>=a&&page<=b){slide.p=page;showSlide()}else e.target.value=p}
  $('[data-act="step:-1"]').disabled=p===a;$('[data-act="step:1"]').disabled=p===b
 }
 on('slide',(id,p='1',a='1',b)=>{slide={id,p:+p,a:+a,b:+b||data.sources[id].pages};showSlide()})
 on('zoom',()=>{slide.zoom=!slide.zoom;showSlide()})
 on('step',dir=>{slide.p=Math.max(slide.a,Math.min(slide.b,slide.p+(+dir)));showSlide()})
 on('whole',()=>{slide.a=1;slide.b=data.sources[slide.id].pages;showSlide()})
 on('modalkey',e=>{
  if($('#page')&&e.target.id!=='page'&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();emit('step',e.key==='ArrowLeft'?-1:1)
  }
  if($('#search')&&e.key==='Enter'&&e.target.id==='search')$('#matches a,#matches button')?.click()
 })
 const titleFor=(k,p)=>{
  const path=[]
  for(const [lv,t,page] of data.sources[k].toc){
   if(page>p)break
   path[lv-1]=t;path.length=lv
  }
  return path.filter(Boolean).slice(-2).join(' · ')||sourceLabel(k)
 }
 function bookLink(k,p,title,sub=''){
  return `<a class="tocline" rel="noopener" target="_blank" href="/pdf/${k}#page=${p}"><span>${esc(title)}${sub?`<small>${esc(sub)}</small>`:''}</span><b>tr. ${p} ${icon('external-link',14)}</b></a>`
 }
 async function bookResults(){
  const input=$('#bookq'),select=$('#booksel'),target=$('#bookres')
  if(!input||!select)return
  const terms=Array.from(new Set(norm(input.value).match(/[a-z0-9_]{2,32}/g)||[]))
  if(!terms.length){target.innerHTML='';return}
  const ids=select.value?[select.value]:books
  target.innerHTML='<p>Đang dò chỉ mục trên máy…</p>'
  try{
   indexPromise??=fetch('/book-index.json').then(r=>r.json())
   const index=await indexPromise
   let n=0
   const html=ids.map(k=>{
    const hits=terms.map(t=>Object.hasOwn(index[k],t)?index[k][t]:[]).sort((a,b)=>a.length-b.length)
    const pages=hits[0].filter(p=>hits.every(h=>h.includes(p)))
    n+=pages.length
    return !pages.length?'':`<details class="tocblock" open><summary>${esc(sourceLabel(k))} · ${pages.length} trang</summary><div class="toc">${pages.map(p=>bookLink(k,p,titleFor(k,p))).join('')}</div></details>`
   }).join('')
   target.innerHTML=html||'<p>Không tìm thấy trang có đủ các từ. Thử từ khóa tiếng Anh ngắn hơn.</p>'
  }catch{target.textContent='Không mở được chỉ mục. Bạn vẫn có thể tra mục lục hoặc PDF.';indexPromise=null}
 }
 on('book',(which='intro')=>{
  const head=heading('Tài liệu trên máy','Thư viện PDF',''+data.status.pdfs.length+' / '+Object.keys(data.sources).length+' tài liệu gốc · Số trang hiển thị theo thứ tự trong tệp PDF.')
  if(which==='intro'){
   view(head+tabs(which)+`<div class="twocol reading"><section class="panel pad content"><h2>CO3151 · Quản trị mạng</h2><p>Học kỳ 1 năm học 2026–2027 · 3 tín chỉ. Syllabus và chương giới thiệu nêu 30 tiết lý thuyết, 20 tiết thí nghiệm và tổng thời lượng 150 giờ học tập.</p>
   <div class="breakdown intro">${[['20%','Thực hành'],['30%','Bài tập lớn'],['50%','Thi cuối kỳ']].map(([p,t])=>`<div class="soft">${t}<b>${p}</b></div>`).join('')}</div>
   <p>Thi trắc nghiệm 90 phút. Tỷ trọng trên theo hướng dẫn ở trang 3 và slide 0 trang 6. Dòng cấu hình bài tập lớn trên trang 2 hiển thị 0, khác phần hướng dẫn. Hãy đối chiếu thông báo của lớp khi cần tính điểm.</p>
   <h3>Ba nhóm chuẩn đầu ra</h3><ul><li>LO1 · Thiết kế dự phòng lớp 2 và 3, quy hoạch IP và VLAN.</li><li>LO2 · Xây dựng NMS, giám sát, phân tích lưu lượng và xử lý sự cố.</li><li>LO3 · Quản lý quyền, bảo vệ cấu hình và tự động hóa với Python, Ansible.</li></ul>
   <h3>Lộ trình 15 tuần</h3>${[['1–4','Nền tảng, dự phòng và IPAM',1],['5–9','SNMP, RMON, NetFlow, NMS và phân tích gói',5],['10–13','Bảo mật, dự phòng cấu hình, Python và Ansible',7],['14–15','Cloud, SDN và ôn tập tổng hợp',9]].map(([w,t,c])=>link('chapters/'+c,`<b>Tuần ${w}</b> ${t}`,'chevron-right','outline-link')).join('')}
   <h3>Phạm vi tự học</h3><p>Ưu tiên nội dung slide và mục tiêu đề cương. Các bài tóm lược có ví dụ và câu hỏi tự soạn để ôn tập. Các sách được liên kết theo chủ đề liên quan, có mục lục đầy đủ để đọc rộng hơn. Đề thi thử không phải đề thi của trường.</p>
   <p>Quy định liêm chính ở trang 3 yêu cầu tự thực hiện bài nộp và ghi nhận việc dùng AI. Dùng ví dụ để học và tự kiểm tra.</p>${emit('source-matrix')}</section>
   <aside class="stack">${['sy','0'].map(k=>`<article class="panel pad"><h3>${esc(sourceLabel(k))}</h3><p>${data.sources[k].pages} trang</p><div class="actions">${cmd('slide:'+k,'Xem nhanh','eye','btn tint small')}${pdf(k)}</div></article>`).join('')}
   <section class="panel pad"><h3>Khác biệt giữa các nguồn</h3><p>Thư mục có ấn bản Mani © 2010, CCNA © 2020, Tanenbaum bản 5 và sách Python của Syed Asif. Một số năm và tác giả khác danh mục đề cương.</p><p>Không có tệp riêng của Kurose & Ross, Limoncelli và cộng sự, Edelman và cộng sự hay cuốn ghi tên Michael Bridgen trên slide 0. Các bài không dẫn nguồn tới những sách đó.</p>${link('book/books','Xem 5 sách','library-big','textlink')}</section></aside></div>`)
   return
  }
  if(which==='slides'){
   const ids=['0',...roman.slice(1).flatMap(r=>Object.keys(data.sources).filter(k=>k.split('.')[0]===r))]
   view(head+tabs(which)+emit('slide-filter')+`<div class="chaptergrid">${ids.map(id=>{
    const ls=data.lessons.filter(l=>l.refs.some(([k])=>k===id))
    return `<article class="panel slidecard"><button class="slidepreview" data-act="slide:${id}"><img loading="lazy" src="/slides/${id}-1.webp" alt="Trang đầu ${id}"><span>${icon('expand')}</span></button>
    <div class="pad"><h3>${esc(sourceLabel(id))}</h3><p>${data.sources[id].pages} trang · ${ls.length?ls.length+' bài ôn tập':'Tổng quan học phần'}</p><div class="actions">${cmd('slide:'+id,'Đọc slide','eye','btn small tint')}${pdf(id)}</div>
    ${ls.length?`<details class="tocblock"><summary>Bản đồ bài học</summary>${ls.map(l=>link('lesson/'+l.id,`Tr. ${l.refs.filter(r=>r[0]===id).map(([f,a,b])=>a===b?a:a+'–'+b).join(', ')} · ${esc(l.title)}`,'','outline-link')).join('')}</details>`:''}</div></article>`
   }).join('')}</div>`)
   emit('slide-ready')
   return
  }
  view(head+tabs('books')+`<section class="panel pad gapbelow"><h2>Tra từ khóa trong sách</h2><p>Nhập từ tiếng Anh như <b>spanning tree</b> hoặc <b>GetBulk</b>. Kết quả là trang có đủ các từ trong lớp văn bản, không nhất thiết liền nhau. Mục lục giúp xác định phần gần nhất.</p><div class="fields"><input id="bookq" aria-label="Từ khóa trong sách" type="search" placeholder="Nhập từ khóa..."><select id="booksel" aria-label="Chọn sách"><option value="">Cả 5 sách</option>${books.map(k=>`<option value="${k}">${esc(sourceLabel(k))}</option>`).join('')}</select></div><div id="bookres" aria-live="polite"></div></section>
   <div class="stack">${books.map((k,i)=>{
    const s=data.sources[k]
    return `<section class="panel pad"><div class="rowtitle"><div class="actions">${mark('book-open',i+1)}<h2>${esc(s.title)}</h2></div>${pdf(k,1,'Mở sách')}</div><p>${esc(authors[k])} · ${s.pages} trang</p><p>${esc(descriptions[k])}</p>
    <details class="tocblock" id="toc-${k}"><summary>Mục lục · ${s.toc.length} mục</summary><div class="toc booktoc"></div></details></section>`
   }).join('')}</div>`)
  let wait
  $('#bookq').oninput=()=>{clearTimeout(wait);wait=setTimeout(bookResults,200)}
  $('#booksel').onchange=bookResults
  for(const k of books)$('#toc-'+k).ontoggle=e=>{
   const t=$('.booktoc',e.target)
   if(!t.children.length&&e.target.open)t.innerHTML=data.sources[k].toc.map(([lv,name,p])=>`<div style="margin-left:${Math.min(4,lv-1)*12}px">${bookLink(k,p,name)}</div>`).join('')
  }
 })
 on('search',()=>{
  openDialog(dialogHead('Tìm trong khóa học')+`<input id="search" type="search" placeholder="VD: du phong, HSRP, VLAN, jitter..." autocomplete="off" aria-label="Từ khóa"><div id="matches"></div>`)
  const el=$('#search')
  el.oninput=()=>{
   const query=norm(el.value.trim()),terms=query.split(/\s+/)
   const hit=s=>terms.every(t=>norm(s).includes(t))
   const lessons=data.lessons.filter(l=>hit(l.search)).sort((a,b)=>Number(hit(b.title))-Number(hit(a.title)))
   const qs=query?data.questions.filter(q=>hit(q.question+' '+q.explanation)):[]
   const termsFound=query?data.cards.filter(c=>hit(c.term)):[]
   $('#matches').innerHTML=`<div class="tiny">${query?'Bài học · '+lessons.length:'Gợi ý bài học'}</div>${lessons.slice(0,8).map(l=>link('lesson/'+l.id,`${roman[l.n]} · ${esc(l.title)}`,'book-open','outline-link')).join('')}
   ${termsFound.length?`<div class="tiny">Khái niệm · ${termsFound.length}</div>`+termsFound.slice(0,5).map(c=>link('lesson/'+c.lesson,esc(c.term),'layers','outline-link')).join(''):''}
   ${qs.length?`<div class="tiny">Câu hỏi · ${qs.length}</div>`+qs.slice(0,6).map(q=>cmd('lookup:'+q.id,esc(q.question),'circle-help','outline-link')).join(''):''}
   <div class="tiny">Slide và đề cương</div><div id="quickslides"></div><div class="tiny">Giáo trình</div>${cmd('bookfind','Tìm trong 5 sách','file-search','outline-link')}`
   emit('quickslides',query)
  }
  el.oninput();el.focus()
 })
 on('bookfind',()=>{
  const q=$('#search').value
  closeDialog();go('book/books')
  setTimeout(()=>{if($('#bookq')){$('#bookq').value=q;bookResults()}},80)
 })
 on('lookup',id=>{
  const q=data.q[id]
  openDialog(dialogHead(cname(q.n))+`<h3>${esc(q.question)}</h3><ol type="A">${q.options.map(a=>`<li>${esc(a)}</li>`).join('')}</ol><details class="case"><summary>Xem đáp án ${icon('chevron-down')}</summary><p>${esc(q.options[q.answer])} · ${esc(q.explanation)}</p></details>${link('lesson/'+q.lesson,'Đọc bài liên quan','book-open','btn small tint')}`)
 })

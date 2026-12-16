import {$,esc,icon,mark,link,cmd,heading,openDialog,closeDialog,dialogHead,toast,on,emit,view,roman,data,fresh,state,save,progress,saved,fileDownload,localDate} from './core.js'

 const OSS=[
  ['learnpack','LearnPack','theolodocoder/learnpack','book-open','Học 65 bài CO3151 với ghi chú, ôn cách quãng, đồng hồ tập trung và các bài lập trình chạy bằng Pyodide.','/co3151.learnpack.json','Gói học web','https://theolodocoder.github.io/learnpack/'],
  ['ccna','CCNA Simulator','Onesayi/ccna-simulator','network','Mở mô hình có sẵn, gõ lệnh IOS và nhận điểm theo từng mục tiêu. Có phòng lab STP, LACP, HSRP, VLAN, SNMP, ACL và Ansible.','','','https://onesayi.github.io/ccna-simulator/'],
  ['one-file','One File Quiz','lokthok/one-file-quiz','clipboard-check','Bản tiếng Việt gói toàn bộ câu hỏi trong một tệp HTML. Tải về để tự luyện ở máy khác mà không cần máy chủ.','/co3151-one-file.html','Tải HTML',''],
  ['quizdown','Quizdown','bonartm/quizdown-js','layers','Luyện từng chương bằng Quizdown, xem lại câu hỏi và tải bản Markdown để chỉnh sửa.','/quizdown.json','Dữ liệu 9 chương','https://bonartm.github.io/quizdown-live-editor/'],
  ['thson','Quiz App','ThSonDev/quiz-app','file-code-2','Bộ trắc nghiệm CO3151 đã nạp sẵn. Dùng trình tạo quiz để soạn thêm, chỉnh câu hỏi và kiểm tra kết quả từng lượt.','/quiz-app.json','Tải JSON','https://open-quiz-application.vercel.app/']
 ]
 const external=(url,t,cl='btn small')=>`<a class="${cl}" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${icon('external-link',15)}${t}</a>`
 const local=key=>data.status.addons[key]
 const dl=(url,t)=>`<a class="btn small tint" href="${url}" download>${icon('download',15)}${t}</a>`
 const downloads=(key,file,btn)=>(file?dl(file,btn):'')+(key==='learnpack'?dl('/co3151-learnpack.zip','Gói học ZIP'):key==='one-file'?dl('/one-file.json','Tải JSON'):'')
 function srcFor(key,demo,slug){
  return local(key)?local(key)+emit('lab-catalog',slug,key):key==='quizdown'?data.status.previews?.quizdown:demo
 }
 on('tools',(part,slug)=>{
  const selected=OSS.find(r=>r[0]===part)
  if(selected){
   const [key,t,repo,ic,desc,file,btn,demo]=selected
   const src=srcFor(key,demo,slug)
   if(!src||!local(key)&&key==='thson'){
    return view(heading('Công cụ mở',t,'Chưa kết nối được máy chủ phụ. Đóng lần chạy cũ, kiểm tra cổng rồi mở lại website.',link('tools','Quay lại','arrow-left'))+`<div class="actions">${downloads(key,file,btn)}${demo?external(demo,'Mở demo'):''}</div>`)
   }
   const item=key==='learnpack'&&slug&&Object.hasOwn(data.l,slug)?slug:key==='ccna'&&slug?data.lessons.find(l=>emit('lab-for',l.id)===slug)?.id:null
   view(`<div class="immersive"><div class="rowtitle">
    <div class="actions">${link('tools','Công cụ mở','arrow-left','plain')}<h2>${t}</h2>${local(key)?'<span class="badge">Cục bộ</span>':''}</div>
    <div class="actions">${item?link('lesson/'+item,'Lý thuyết','book-open','btn small'):''}${cmd('fulltool','Toàn màn hình','maximize-2','btn small')}${external(src,'Mở tab mới')}</div></div>
    ${!local(key)?`<p class="notice gapbelow">${key==='learnpack'?'Demo công khai của LearnPack. Bạn có thể nhập tệp .learnpack.json ở mục Công cụ mở.':key==='quizdown'?'Đang thử tải Quizdown từ jsDelivr. Khi mất kết nối, trình đọc Markdown cục bộ sẽ mở thay thế.':'Demo công khai cần Internet. Có thể mở trong tab mới nếu trình duyệt không cho nhúng.'}</p>`:''}
    <iframe title="${t}" class="toolframe" src="${esc(src)}" referrerpolicy="no-referrer" allowfullscreen></iframe>
    <div class="rowtitle gapabove"><small>Tiến độ trong ${t} lưu riêng với NetStudy.</small><div class="actions">${downloads(key,file,btn)}${external('https://github.com/'+repo,'GitHub')}</div></div></div>`)
   on('fulltool',async()=>{
    const f=$('.toolframe')
    try{await f.requestFullscreen()}catch{toast('Trình duyệt chưa cho phép toàn màn hình. Chọn Mở tab mới.')}
   })
   return
  }
  const n=OSS.filter(([key])=>local(key)).length
  view(heading('Tích hợp · '+n+'/'+OSS.length+' đang chạy','Công cụ mở','Dùng các ứng dụng nguồn mở tại máy hoặc tải gói học về. Tiến độ của mỗi ứng dụng được lưu riêng.')+
   `<div class="stack">${OSS.map(([key,t,repo,ic,desc,file,btn,demo],i)=>`<article class="panel pad toolcard">${mark(ic,i+1)}
   <div class="grow"><div class="rowtitle"><h2>${t}</h2><span class="tiny ${local(key)?'green':''}">${local(key)?'Đang chạy · '+new URL(local(key)).port:'Chưa mở cổng'}</span></div><p>${desc}</p><div class="actions">
   ${local(key)?link('tools/'+key,'Mở '+t,'play','btn primary small'):['ccna','learnpack','quizdown'].includes(key)?link('tools/'+key,key==='quizdown'?'Mở quiz trực tuyến':'Mở demo trực tuyến','external-link','btn small'):demo?external(demo,'Demo trực tuyến'):''}
   ${key==='ccna'&&local(key)?link('tools/ccna/sandbox','Tự dựng mạng','cable','btn small'):''}
   ${downloads(key,file,btn)}${external('https://github.com/'+repo,'GitHub')}
   </div>
   ${key==='quizdown'?`<div class="actions gapabove"><select id="mdchapter" aria-label="Chương Markdown">${data.chapters.map(c=>`<option value="${c.n}">${roman[c.n]} · ${esc(c.title)}</option>`).join('')}</select>${cmd('openmd','Luyện chương','play','btn small')}${cmd('downloadmd','Tải .md','download','btn small')}</div>`:''}
   </div></article>`).join('')}
   <section class="panel pad content"><h2>Chạy tại máy</h2>
   <p>Máy chủ chính lắng nghe ở địa chỉ hiện tại. Các ứng dụng dùng cổng riêng từ 3152 đến 3156. Hãy giữ cửa sổ máy chủ trong lúc ôn. Khi một cổng bị ứng dụng khác chiếm, ứng dụng tương ứng sẽ không khởi động.</p>
   <details class="tocblock"><summary>Đóng gói và quyền riêng tư</summary><p>Nội dung xuất chỉ gồm dữ liệu học, không kèm PDF hoặc ghi chú. Các nút GitHub và demo trực tuyến mở trang ngoài. Bản cài chỉ phục vụ học tại máy, không có dịch vụ chia sẻ bằng liên kết của Quiz App.</p>
   <p>Các bản dựng sẵn nằm trong thư mục qtm. Tệp <code>Cai-cong-cu-mo.cmd</code> dùng để dựng lại từ các phiên bản đã chọn. Khi dựng lại cần Git, Node.js 20 trở lên, npm, Python và Internet.</p></details></section></div>`)
 })
 on('openmd',()=>{location.hash='tools/quizdown/'+$('#mdchapter').value})
 on('downloadmd',async()=>{
  const n=+$('#mdchapter').value
  const markdown=await fetch('/quizdown.json').then(r=>r.json())
  fileDownload('co3151-'+roman[n]+'.md',markdown[n-1])
 })
 function validOrder(order){
  return Array.isArray(order)&&order.length===4&&[0,1,2,3].every(n=>order.includes(n))
 }
 function validSessionItem(r){
  return r&&typeof r.id==='string'&&Object.hasOwn(data.q,r.id)&&[null,0,1,2,3].includes(r.choice)&&(!Object.hasOwn(r,'order')||validOrder(r.order))
 }
 function validItems(items){
  return Array.isArray(items)&&items.length>0&&items.length<=data.questions.length&&items.every(validSessionItem)&&new Set(items.map(r=>r.id)).size===items.length
 }
 function restore(obj){
  if(!obj||obj.version!==1||obj.course!=='co3151'||!obj.state)throw Error()
  const clean=fresh(),s=obj.state
  if(!Array.isArray(s.history))throw Error()
  const value=(field,id)=>Object.hasOwn(s[field]||{},id)?s[field][id]:undefined
  for(const l of data.lessons){
   if(value('done',l.id)===true)clean.done[l.id]=true
   const note=value('notes',l.id)
   if(typeof note==='string')clean.notes[l.id]=note.slice(0,6000)
  }
  for(const q of data.questions){
   if(value('saved',q.id)===true)clean.saved[q.id]=true
   const r=value('record',q.id)
   if(r&&validSessionItem({id:q.id,choice:r.choice}))clean.record[q.id]={choice:r.choice,ok:r.choice===q.answer,count:Number(r.count)||1,time:Number(r.time)||0}
  }
  for(const c of data.cards){
   const f=value('flash',c.id)
   if(f&&[0,1,2,3,4].includes(f.level)&&Number.isFinite(f.next))clean.flash[c.id]={level:f.level,next:f.next}
  }
  for(const l of data.labs){
   const code=value('draft',l.name)
   if(typeof code==='string')clean.draft[l.name]=code.slice(0,4000)
  }
  const scratch=value('draft','scratch')
  if(typeof scratch==='string')clean.draft.scratch=scratch.slice(0,12000)
  for(const k of Object.keys(s.passed||{}))if(/^[a-z0-9_-]{1,45}$/.test(k)&&s.passed[k]===true)clean.passed[k]=true
  if(Object.hasOwn(data.l,s.last))clean.last=s.last
  if(s.theme==='dark')clean.theme='dark'
  for(const h of s.history.slice(0,60)){
   if(!/^\d{1,16}$/.test(h.id)||!Number.isFinite(h.finish)||!Number.isFinite(h.time)||!validItems(h.items))throw Error()
   clean.history.push({id:String(h.id),finish:h.finish,time:h.time,exam:!!h.exam,expired:!!h.expired,items:h.items.map(r=>({id:r.id,choice:r.choice,flag:!!r.flag,order:r.order,ok:r.choice===data.q[r.id].answer}))})
  }
  if(s.session){
   const a=s.session
   if(!Number.isInteger(a.i)||!validItems(a.items)||!a.items[a.i]||!Number.isFinite(a.start)||!Number.isFinite(a.end))throw Error()
   clean.session={i:a.i,exam:!!a.exam,start:a.start,end:a.end,items:a.items.map(r=>{
    if(!validOrder(r.order))throw Error()
    return {id:r.id,choice:r.choice,flag:!!r.flag,order:r.order}
   })}
  }
  return clean
 }
 on('validate-progress',s=>restore({version:1,course:'co3151',state:s}))
 on('settings',()=>{
  view(heading('Cá nhân','Lưu & khôi phục','Dữ liệu học được lưu trong trình duyệt tại địa chỉ này. Mở bằng địa chỉ hoặc hồ sơ khác có thể thấy tiến độ riêng.')+
   `<div class="twocol"><section class="panel pad content"><h2>Sao lưu tiến độ</h2>
    <p>Tệp JSON gồm ${progress()} bài đã học, ${Object.keys(state.notes).length} ghi chú, thẻ, lịch sử làm bài, mã đã viết và lượt đang làm. Bài thi đang chạy giữ nguyên hạn nộp. Không nhập thông tin bí mật vào ghi chú hoặc mã.</p>
    <div class="actions">${cmd('export','Xuất tiến độ','download','btn primary')}${cmd('import','Nhập bản sao','upload')}<input hidden id="restore" type="file" accept=".json,application/json"></div>
    <hr><h3>Xóa tiến độ ở trình duyệt này</h3><p>Tác vụ chỉ xóa dữ liệu học của NetStudy, không xóa tài liệu.</p>${cmd('reset','Xóa tiến độ','trash-2','btn small')}</section>
    <aside class="panel pad"><h3>${icon('hard-drive')} Lưu cục bộ</h3><p>${esc(location.origin)}</p><p>Nếu thường xóa dữ liệu duyệt web, hãy xuất tệp sau buổi học để tránh mất lịch sử.</p>${link('tools','Xuất bộ câu hỏi','puzzle','textlink')}</aside></div>`)
  $('#restore').onchange=async e=>{
   const file=e.target.files[0]
   if(!file)return
   try{
    if(file.size>5000000)throw Error()
    const clean=restore(JSON.parse(await file.text()))
    confirmChange('Khôi phục bản sao?',clean,'Ghi đè tiến độ hiện tại bằng dữ liệu trong tệp đã chọn.')
   }catch{toast('Tệp không đúng định dạng bản sao NetStudy CO3151.')}
   e.target.value=''
  }
 })
 function confirmChange(t,clean,message){
  openDialog(dialogHead(t)+`<p>${message}</p><div class="actions">${cmd('close','Hủy')}${cmd('replace','Xác nhận','','btn danger')}</div>`)
  on('replace',()=>{
   const before={...state}
   Object.assign(state,clean)
   if(!save()){Object.assign(state,before);return}
   closeDialog();emit('render');toast('Đã cập nhật dữ liệu học.')
  })
 }
 on('export',()=>fileDownload('netstudy-'+localDate()+'.json',{version:1,course:'co3151',state}))
 on('import',()=>$('#restore').click())
 on('reset',()=>confirmChange('Xóa dữ liệu học?',fresh(),'Hãy xuất bản sao nếu cần giữ lại. Bạn sẽ mất các bài đã lưu, điểm thi, tiến độ và ghi chú trong trình duyệt này.'))

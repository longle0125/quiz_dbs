import {$,esc,icon,mark,link,cmd,heading,openDialog,closeDialog,dialogHead,on,emit,route,go,view,roman,data,state,save,cname,chapOptions} from './core.js'
import './cli.js'
import './sim.js'
import './noc.js'
import './tools.js'
import './runtime.js'

 const basics=[
  ['stp',2,'Bầu root và tính cost','root','Di chuyển root giữa ba switch và xem vai trò từng cổng.','network'],
  ['fail',3,'Chuyển vai HSRP','track','Ngắt uplink, đổi priority và thử bật preempt.','route'],
  ['ip',4,'Tính subnet IPv4','subnet','Tìm network, mask, broadcast và dải host của một IPv4/CIDR.','calculator'],
  ['plan',4,'Quy hoạch VLSM','vlsm','Cấp phát từ mạng lớn xuống nhỏ, kiểm tra phần còn lại.','binary'],
  ['rate',5,'Đo lưu lượng từ SNMP','counter','Đổi mẫu octet sang tốc độ và mức dùng.','activity'],
  ['trace',5,'Đọc bản bắt TCP','pcap','Lọc trace mẫu để phân tích kết nối và cờ TCP.','file-search'],
  ['dashboard',6,'Ca trực NOC','rca','Đọc KPI, đặt ngưỡng cảnh báo và xử lý ba tình huống tại NOC.','chart-no-axes-combined'],
  ['sla',6,'Ngân sách SLA','sla','Đổi số 9 thành thời gian có thể ngừng dịch vụ.','clock'],
  ['policy',7,'Duyệt từng dòng ACL','acl','Thử địa chỉ nguồn, giao thức và đích trên chính sách mẫu.','shield-check'],
  ['rest',9,'REST API giả lập','api','Gửi GET, POST, PATCH, PUT và DELETE cho inventory trong bộ nhớ.','cloud']
 ]
 let cliList=[]
 on('cli-list',items=>{cliList=items})
 const tabs=[['all','Tất cả'],['python','Python'],['cli','Cisco CLI'],['sim','Mô phỏng']]
 function labs(mode='all',id){
  emit('load-cli')
  if(mode==='playground')return emit('playground')
  if(mode==='code')return codeLab(id)
  if(mode==='terminal')return emit('cli-open',id)
  if(mode==='interactive')return emit('sim-open',id)
  const n=mode==='ch'?+id:0
  const rows=[
   ...basics.map(([key,n,t,l,d,ic])=>({id:key,n,t,l,d,ic,type:'sim',kind:'Mô phỏng',href:'interactive'})),
   ...cliList.map(([id,n,title,l,desc])=>({id,n,t:title,l,d:desc,ic:'terminal',type:'cli',kind:'Cisco CLI',href:'terminal'})),
   ...data.labs.map(l=>({id:l.name,n:l.n,t:l.title,l:l.lesson,d:l.prompt,ic:'code-xml',type:'python',kind:'Python',href:'code'}))
  ].sort((a,b)=>a.n-b.n)
  const list=rows.filter(l=>n?l.n===n:['all','ch'].includes(mode)||l.type===mode)
  view(heading('Phòng thực hành','Thực hành',rows.length+' hoạt động trên dữ liệu mẫu. Không yêu cầu router, tài khoản hoặc API key.',`<div class="actions">${emit('has-python')?link('labs/playground','Python tự do','code-xml','btn primary'):''}${link('tools/ccna','CCNA Simulator','network')}</div>`)+
   `<div class="rowtitle gapbelow"><div class="tabs">${tabs.map(([t,label])=>link('labs/'+t,label,'','tab '+(mode===t?'active':''))).join('')}</div><select id="labsel" aria-label="Lọc theo chương">${chapOptions(n)}</select></div>
   <div class="chaptergrid">${list.map(l=>`<a class="panel pad chaptertile" href="#labs/${l.href}/${l.id}">
    <div class="rowtitle">${mark(l.ic,l.n)}<span class="tiny">${l.kind} · ${roman[l.n]}</span>${icon(state.passed[l.type+'-'+l.id]?'circle-check':'arrow-right')}</div>
    <h2>${esc(l.t)}</h2><p class="clamp">${esc(l.d)}</p>
    <span class="textlink">${state.passed[l.type+'-'+l.id]?'Đã giải · Làm lại':'Mở bài'} ${icon('chevron-right',16)}</span></a>`).join('')}</div>`)
  $('#labsel').onchange=e=>go(+e.target.value?'labs/ch/'+e.target.value:'labs')
 }
 on('labs',labs)
 on('lab-head',(title,n,l,type)=>`<div class="rowtitle gapbelow">${link('labs','Phòng thực hành','arrow-left','plain')}${link('lesson/'+l,'Đọc lý thuyết','book-open','btn small')}</div>`+heading(cname(n)+' · '+type,esc(title)))
 on('sim-open',id=>{
  const obj=basics.find(x=>x[0]===id)
  if(!obj)return go('labs')
  const [k,n,t,l]=obj
  view(emit('lab-head',t,n,l,'Mô phỏng')+`<div id="canvas"></div>`)
  emit('sim-'+k)
 })
 function codeLab(name){
  const lab=data.labs.find(x=>x.name===name)
  if(!lab)return go('labs')
  const [input,output]=data.examples[name]
  const py=emit('has-python')
  const repr=x=>x===null?'None':x===true?'True':x===false?'False':Array.isArray(x)?'['+x.map(repr).join(', ')+']':typeof x==='object'?'{'+Object.entries(x).map(([k,v])=>repr(k)+': '+repr(v)).join(', ')+'}':JSON.stringify(x)
  view(emit('lab-head',lab.title,lab.n,lab.lesson,'Python')+
  `<div class="two-lab"><article class="panel pad content"><h2>Yêu cầu</h2><p>${esc(lab.prompt)}</p>
   <h3>Ví dụ</h3><pre>${esc(name+'('+input.map(repr).join(', ')+')')}\n→ ${esc(repr(output))}</pre>
   ${py?`<details class="tocblock"><summary>Python 3.13 · LearnPack</summary><p>Chạy bằng Pyodide trên máy. Có thể dùng thư viện chuẩn như math và ipaddress. Giữ nguyên tên hàm và trả kết quả bằng return. Các test gọi hàm với dữ liệu mẫu.</p><p>Mã tối đa 4.000 ký tự. Mỗi lượt có 18 giây. Không cần cài thêm gói Python.</p>${link('labs/playground','Python tự do','code-xml','textlink')}</details>`:
   `<details class="tocblock"><summary>Trình chấm Python rút gọn</summary><p>Trình chạy đầy đủ ở cổng 3152 chưa sẵn sàng. Máy chủ vẫn chấm được một hàm với chuỗi, số, list, dict, if, for, while, return, comprehension đơn, print, len, int, round, range, sorted, split, append, items và get.</p>
   <p>Không hỗ trợ import, tệp, mạng, đệ quy hay hàm phụ. Giới hạn 4.000 ký tự và 18.000 bước mỗi test.</p></details>`}
   <details class="tocblock"><summary>Xem lời giải mẫu</summary><pre>${esc(lab.solution)}</pre></details>
   ${link('tools/learnpack/'+lab.lesson,'Mở bài trong LearnPack','puzzle','textlink')}</article>
   <section class="stack"><div class="editor"><div class="rowtitle"><b>${icon('code-xml')} ${esc(name)}.py</b>${cmd('restart-code','Đặt lại','rotate-ccw','textlink')}</div>
   <textarea id="source" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="4000" aria-label="Mã Python">${esc(state.draft[name]??lab.starter)}</textarea>
   <div class="rowtitle"><small>Tự lưu · Ctrl + Enter</small><div class="actions">${py?cmd('stop-python','Dừng','pause','btn small ghost','hidden'):''}${cmd('runcode:0','Chạy mẫu','play','btn small ghost')}${cmd('runcode:1','Chấm bài','check','btn small primary')}</div></div></div>
   <div id="feedback" role="status" class="panel pad"><h3>${icon('terminal')} Kết quả</h3><p>${state.passed['python-'+name]?'Đã vượt qua bộ kiểm thử ở lần trước.':'Chạy ví dụ hoặc chấm toàn bộ ca kiểm thử.'}</p></div></section></div>`)
  const source=$('#source'),target=$('#feedback')
  source.oninput=()=>{state.draft[name]=source.value;save()}
  const editor=emit('editor',source,source.oninput,()=>emit('runcode','1'))
  source.onkeydown=e=>{
   if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();source.setRangeText('    ',source.selectionStart,source.selectionEnd,'end');source.oninput()}
   if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();emit('runcode','1')}
  }
  on('restart-code',()=>{
   openDialog(dialogHead('Đặt lại mã?')+`<p>Bản nháp hiện tại sẽ được thay bằng khai báo hàm ban đầu.</p><div class="actions">${cmd('close','Hủy')}${cmd('clear-draft','Đặt lại','','btn primary')}</div>`)
   on('clear-draft',()=>{delete state.draft[name];save();closeDialog();codeLab(name)})
  })
  on('runcode',async full=>{
   if(source.readOnly)return
   source.readOnly=true;editor?.setOption('readOnly',true)
   target.textContent='Đang chạy trên dữ liệu mẫu…'
   const stop=$('[data-act="stop-python"]')
   if(stop)stop.hidden=false
   try{
    if(py){
     const tests=(full==='1'?lab.tests:lab.tests.split('def test_case_2')[0]).replace(/^    assert (.+) == (.+)$/gm,'    got = $1\n    assert got == $2, "Nhận được " + repr(got)[:500]')
     const cases=Array.from((full==='1'?lab.tests:lab.tests.split('def test_case_2')[0]).matchAll(/^    assert (.+) == (.+)$/gm))
     const res=await emit('py-exec','check',editor?.getValue()??source.value,tests)
     const correct=res.results.filter(x=>x.passed).length
     const passed=full==='1'&&correct===cases.length&&correct>0&&res.exit_code===0
     if(passed){state.passed['python-'+name]=true;save()}
     target.innerHTML=`<h3>${passed?'Hoàn thành':full==='1'?'Bộ kiểm thử':'Chạy mẫu'} · ${correct}/${cases.length} đạt</h3>`+
      (res.stderr?`<pre>${esc(res.stderr)}</pre>`:'')+(res.stdout?`<pre>${esc(res.stdout)}</pre>`:'')+
      res.results.map((x,i)=>`<details class="tocblock" ${!x.passed||i===0?'open':''}><summary class="${x.passed?'green':'red'}">${x.passed?'Đạt':'Chưa đúng'} · ${x.name.startsWith('test_case_')?'Mẫu '+(i+1):'Nạp hàm'}</summary>
      <pre>${cases[i]?esc(cases[i][1]+'\nMong đợi → '+cases[i][2]):''}${x.error?'\n'+esc(x.error):''}</pre></details>`).join('')
     return
    }
    const r=await fetch('/api/check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,code:source.value,full:full==='1'})})
    const result=await r.json()
    if(!r.ok){target.innerHTML='<div class="red">'+esc(result.error||'Không nhận được kết quả')+'</div>';return}
    if(result.passed){state.passed['python-'+name]=true;save()}
    target.innerHTML=`<h3>${result.passed?'Hoàn thành · ':full==='1'?'Bộ kiểm thử · ':'Chạy ví dụ · '}${result.results.filter(x=>x.ok).length}/${result.results.length} đạt</h3>`+
    result.results.map((x,i)=>`<details class="tocblock" ${!x.ok||i===0?'open':''}><summary class="${x.ok?'green':'red'}">${x.ok?'Đạt':'Chưa đúng'} · Mẫu ${i+1}</summary>
     <pre>${esc(name+'('+x.inputs+')')}\n${x.output.length?'In ra → '+esc(x.output.join('\n'))+'\n':''}Nhận được → ${esc(x.got)}\nMong đợi  → ${esc(x.want)}</pre></details>`).join('')
   }catch(e){target.textContent=e.message||'Không liên lạc được với trình chấm. Kiểm tra máy chủ localhost.'}
   finally{source.readOnly=false;editor?.setOption('readOnly',false);if(stop)stop.hidden=true}
  })
 }

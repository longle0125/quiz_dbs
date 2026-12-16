import {$,esc,icon,link,cmd,heading,toast,on,emit,view,data,state,save} from './core.js'


 const tag='netstudy-python'
 let frame,seq=0,active=null,ready,loadingAbort,busy=false,runID=0
 const origin=()=>data.status?.addons?.learnpack?.replace(/\/$/,'')
 on('has-python',()=>Boolean(origin()&&window.CodeMirror))
 function release(){
  runID++;busy=false
  if(loadingAbort)loadingAbort()
  loadingAbort=null
  if(frame)frame.remove()
  frame=null;ready=null
  if(active){clearTimeout(active.timer);active.reject(Error('Đã dừng phiên Python.'));active=null}
 }
 on('stop-python',release)
 on('leave-editor',()=>{if(busy)release()})
 window.addEventListener('message',e=>{
  if(!active||e.source!==frame?.contentWindow||e.origin!==origin()||e.data?.tag!==tag||e.data.seq!==active.seq)return
  const {resolve,reject,timer}=active
  active=null;clearTimeout(timer)
  if(e.data.error)reject(Error(e.data.error));else resolve(e.data)
 })
 function request(mode,code,tests='',ms=18000){
  return new Promise((resolve,reject)=>{
   if(active)return reject(Error('Python đang bận. Hãy đợi lượt trước kết thúc.'))
   const current=++seq
   const timer=setTimeout(()=>{
    if(active?.seq!==current)return
    active=null;release()
    reject(Error('Đã dừng vì quá thời gian. Hãy kiểm tra vòng lặp hoặc khởi động lại máy chủ.'))
   },ms)
   active={resolve,reject,timer,seq:current}
   frame.contentWindow.postMessage({tag,seq:current,mode,code,tests},origin())
  })
 }
 async function prepare(){
  if(!origin())throw Error('Bản LearnPack cục bộ chưa sẵn sàng ở cổng 3152.')
  if(!frame){
   frame=document.createElement('iframe')
   frame.src=origin()+'/bridge.html'
   frame.title='LearnPack · Python'
   frame.hidden=true
   const owner=frame
   ready=new Promise((resolve,reject)=>{
    const t=setTimeout(()=>reject(Error('Không kết nối được LearnPack trên cổng 3152.')),8000)
    loadingAbort=()=>{clearTimeout(t);reject(Error('Đã dừng phiên Python.'))}
    frame.onload=()=>{clearTimeout(t);if(owner===frame)loadingAbort=null;resolve()}
    frame.onerror=()=>{clearTimeout(t);reject(Error('Hãy kiểm tra máy chủ LearnPack.'))}
   }).then(()=>{
    if(owner!==frame)throw Error('Đã dừng phiên Python.')
    return request('hello','',null,4000)
   }).then(res=>{if(!res.ready)throw Error('Chưa nạp được trình chạy LearnPack.')})
   document.body.append(frame)
  }
  await ready
 }
 on('py-exec',async(mode,code,tests='')=>{
  if(busy)throw Error('Python đang bận. Hãy đợi lượt trước kết thúc.')
  const id=++runID
  busy=true
  try{
   await prepare()
   if(id!==runID)throw Error('Đã dừng phiên Python.')
   const r=await request(mode,code,tests)
   return r.result
  }catch(e){if(id===runID)release();throw e}
  finally{if(id===runID)busy=false}
 })
 on('editor',(source,commit,run)=>{
  if(!window.CodeMirror)return null
  const editor=window.CodeMirror.fromTextArea(source,{
   mode:{name:'python',version:3},theme:'net',indentUnit:4,tabSize:4,indentWithTabs:false,
   matchBrackets:true,lineNumbers:true,lineWrapping:false,viewportMargin:50,
   extraKeys:{'Ctrl-Enter':run,'Cmd-Enter':run,Tab(cm){if(cm.somethingSelected())cm.indentSelection('add');else cm.replaceSelection('    ','end')}},
   screenReaderLabel:'Mã Python'
  })
  editor.on('beforeChange',(cm,change)=>{
   if(change.origin==='undo'||change.origin==='redo')return
   const length=cm.getValue().length+change.text.join('\n').length-cm.getRange(change.from,change.to).length
   if(length>source.maxLength){change.cancel();toast('Tối đa '+source.maxLength+' ký tự.')}
  })
  editor.on('change',cm=>{source.value=cm.getValue();commit()})
  requestAnimationFrame(()=>editor.refresh())
  return editor
 })
 const starter=`from ipaddress import ip_network

mang = ip_network("192.0.2.0/24")
for net in mang.subnets(new_prefix=26):
    print(net, net[1], net[-2], net.broadcast_address)
`
 const snippets=[
  ['Chia subnet',starter],
  ['Bộ đếm SNMP',`truoc = 4_200_000_000
sau = 55_032_704
giay = 60
delta = (sau - truoc) % (2 ** 32)
print("Chênh lệch octet", delta)
print("Mb/s", round(delta * 8 / giay / 1e6, 3))
`],
  ['Đọc JSON',`import json

du_lieu = '{"devices":[{"name":"SW1","up":true},{"name":"R1","up":false}]}'
for device in json.loads(du_lieu)["devices"]:
    if not device["up"]:
        print(device["name"], "cần kiểm tra")
`],
  ['Chọn root',`switches = [
    (32768, "00:aa:00:00:00:02", "SW2"),
    (8192,  "00:aa:00:00:00:03", "SW3"),
    (8192,  "00:aa:00:00:00:01", "SW1"),
]
root = min(switches)
print("Root Bridge", root[2])
`]
 ]
 on('playground',()=>{
  if(!emit('has-python'))return view(heading('Python','Cần trình chạy LearnPack','Bản Python tự do cần cổng 3152 và trình duyệt có WebAssembly.',link('labs/python','Bài có chấm điểm','code-xml')))
  view(`<div class="rowtitle gapbelow">${link('labs','Phòng thực hành','arrow-left','plain')}${link('lesson/python','Đọc lý thuyết','book-open','btn small')}</div>`+heading('LearnPack · Pyodide','Python tự do','Chạy Python 3.13 trong trình duyệt. Có thư viện chuẩn như ipaddress, json, re và math. Không kết nối thiết bị thật.')+
  `<div class="two-lab playground"><section class="editor"><div class="rowtitle"><b>${icon('code-xml')} scratch.py</b>${cmd('reset-python','Đặt lại phiên','rotate-ccw','textlink')}</div>
   <textarea rows="16" id="source" maxlength="12000" aria-label="Mã Python">${esc(state.draft.scratch??starter)}</textarea>
   <div class="rowtitle"><small>Tự lưu · Ctrl + Enter</small><div class="actions">${cmd('cancel-python','Dừng','pause','btn small ghost','disabled')}${cmd('scratch-run','Chạy mã','play','btn small primary')}</div></div></section>
   <aside class="stack"><div id="feedback" role="status" class="panel pad"><h3>${icon('terminal')} Kết quả</h3><p>Dùng print() để xuất giá trị. Mỗi lượt chạy có tối đa 18 giây.</p></div>
   <div class="panel pad stack-sm"><h3>Thử ví dụ</h3>${snippets.map(([t],i)=>cmd('snippet:'+i,t,'code-xml','btn full')).join('')}<small>Chọn ví dụ để thay nội dung đang viết. Có thể dùng Ctrl + Z để quay lại.</small></div></aside></div>`)
  const source=$('#source'),feedback=$('#feedback')
  const commit=()=>{state.draft.scratch=source.value;save()}
  source.oninput=commit
  const editor=emit('editor',source,commit,()=>emit('scratch-run'))
  const start=$('[data-act="scratch-run"]'),stop=$('[data-act="cancel-python"]')
  on('snippet',i=>{if(!start.disabled){editor.setValue(snippets[+i][1]);editor.focus()}})
  on('cancel-python',release)
  on('reset-python',()=>{release();toast('Đã đặt lại trình chạy. Mã đang viết vẫn được giữ.')})
  on('scratch-run',async()=>{
   if(start.disabled)return
   start.disabled=true;stop.disabled=false
   feedback.innerHTML='<h3>Đang chạy…</h3><p>Python tải từ máy ở lần chạy đầu.</p>'
   try{
    const res=await emit('py-exec','run',editor.getValue())
    feedback.innerHTML=`<h3 class="${res.exit_code?'red':'green'}">${res.exit_code?'Có lỗi':'Đã chạy xong'}</h3>`+(res.stdout?`<pre>${esc(res.stdout)}</pre>`:'')+(res.stderr?`<pre>${esc(res.stderr)}</pre>`:'')+(!res.stdout&&!res.stderr?'<p>Không có dữ liệu in ra.</p>':'')
   }catch(e){feedback.textContent=e.message}
   finally{start.disabled=false;stop.disabled=true}
  })
 })

import {$,cmd,on,state,save} from './core.js'


 const steps=[
  {
   name:'Mất liên lạc cả tầng',focus:'Tầng 3 · Phòng máy',q:'Nhiều máy cùng không truy cập được. Giả thuyết nào nên xác minh đầu tiên?',
   a:['Uplink chung SW3 ↔ D1 gặp sự cố','Cả ba access point hỏng phần cứng cùng lúc','Server sao lưu chiếm hết đường WAN'],
   b:'Bản tin đầu tiên đến từ phía D1, ngay trước khi mất liên lạc với SW3 và ba AP. Kiểm tra liên kết, nguồn và log ở hai đầu bằng kênh quản lý hợp lệ. Bảo toàn cả bản ghi của các thiết bị con.',
   path:['NMS','D1','SW3','AP1 · AP2 · AP3'],
   rows:[[22,4,0],[28,5,0],[33,4,0],[32,5,0],[36,4,0],[34,4,0],[null,null,100],[null,null,100],[null,null,100],[null,null,100],[null,null,100],[null,null,100]],
   events:[[6,'D1','Gi0/3 linkDown','f3'],[6,'SW3','Không phản hồi SNMP','f3'],[7,'AP1','Không phản hồi ICMP','f3'],[7,'AP2','Không phản hồi ICMP','f3'],[7,'AP3','Không phản hồi ICMP','f3'],[8,'SW3','Không phản hồi SNMP','f3'],[9,'SW3','Không phản hồi SNMP','f3'],[10,'AP1','Không phản hồi ICMP','f3']],
   clues:'Trạm NMS vẫn thấy D1 và các tầng khác. D1 Gi0/3 là đường duy nhất tới SW3. Ba AP nhận nguồn từ SW3. Mỗi phút NMS gửi 100 probe tới tầng 3. Mất mẫu tải được đánh dấu bằng khoảng trống.'
  },
  {
   name:'Trễ tăng theo tải',focus:'Chi nhánh · WAN 100 Mb/s',q:'Khi đường truyền chậm, dữ kiện nào hỗ trợ một hành động có thể kiểm chứng?',
   a:['Khởi động lại tất cả switch ở chi nhánh','Đổi máy chủ DNS vì RTT cao chứng minh lỗi tên miền','Đối chiếu lịch backup và thử giới hạn tải sao lưu'],
   b:'Bản ghi flow của backup trùng với giờ tải và trễ tăng. Đề nghị dời lịch hoặc giới hạn tác vụ, rồi so RTT, mất gói và thông lượng ứng dụng trước và sau. Tương quan chưa đủ chứng minh quan hệ nhân quả.',
   path:['Máy trạm','SW1','WAN','DC'],
   rows:[[24,19,0],[29,20,0],[35,22,0],[45,23,0],[78,37,0],[88,60,1],[95,105,2],[97,147,4],[94,121,3],[96,136,3],[93,112,2],[91,105,2]],
   events:[[5,'WAN','Tác vụ backup bắt đầu','flow'],[6,'WAN','Flow Backup → DC đạt 68 Mb/s','flow'],[7,'WAN','Flow Backup → DC đạt 75 Mb/s','flow'],[7,'WAN','Tăng queue drop','queue'],[8,'WAN','Tăng queue drop','queue'],[9,'WAN','Tăng queue drop','queue'],[10,'WAN','Tăng queue drop','queue']],
   clues:'Mẫu từ một cổng WAN, mỗi phút 100 probe. Không có thay đổi route hoặc linkDown. Trước 09:05 tổng lưu lượng ứng dụng thường ở mức 20–45 Mb/s. Nhóm vận hành có thể thay đổi lịch sao lưu.'
  },
  {
   name:'Cảnh báo lặp',focus:'Core · Cổng tổng hợp',q:'Muốn hạn chế cảnh báo tải bật tắt quanh 80% mà vẫn ghi nhận khi thiết bị hoạt động bình thường trở lại. Chọn cặp ngưỡng nào?',
   a:['Bật 80%, xóa 79%','Bật 80%, xóa 60%','Bật 99%, xóa 98%'],
   b:'Với 80/60, sự kiện lên xuất hiện lúc 09:02 và 09:10, sau khi đã hạ về 58% lúc 09:08. Ngưỡng xóa sát ngưỡng bật làm phát sinh cảnh báo lặp. Đổi các giá trị rồi đối chiếu nhật ký.',
   path:['Tòa A','D2','Core','DC'],
   rows:[[51,12,0],[68,12,0],[81,13,0],[78,12,0],[82,13,0],[79,13,0],[83,12,0],[77,12,0],[58,11,0],[71,12,0],[84,14,0],[56,11,0]],
   events:[[3,'Core','Trạng thái cổng up','ok'],[8,'Core','Trạng thái cổng up','ok']],
   clues:'Không có mất gói hoặc thay đổi topology. Event engine khởi đầu ở trạng thái bình thường. Mở khi tải ≥ ngưỡng lên, xóa khi tải ≤ ngưỡng xuống. So hai bộ 80/79 và 80/60.'
  }
 ]
 const tm=i=>'09:'+String(i).padStart(2,'0')
 const timeAxis=Array.from({length:12},(_,i)=>i)
 const gauge=(tag,x,unit)=>`<div class="statbox"><div class="tiny">${tag}</div><strong>${x===null?'Không có mẫu':x+' '+unit}</strong></div>`
 function plot(values,hi,lo,t){
  const x=i=>38+i*46,y=v=>172-v*1.48
  let last=false
  const line=values.map(([v],i)=>{
   if(v===null||i>t){last=false;return ''}
   const point=(last?'L':'M')+x(i)+' '+y(v)
   last=true;return point
  }).join(' ')
  return `<svg class="noc-chart" viewBox="0 0 568 209" role="img" aria-label="Đồ thị phần trăm tải từ 09 giờ đến ${tm(t)}">
   ${[0,25,50,75,100].map(v=>`<text x="29" y="${y(v)+4}" text-anchor="end">${v}</text><path d="M38 ${y(v)} H544" stroke="var(--line)"/>`).join('')}
   ${timeAxis.filter(i=>i%2===0||i===11).map(i=>`<text x="${x(i)}" y="195" text-anchor="middle">${tm(i)}</text>`).join('')}
   <path d="M38 ${y(hi)} H544" stroke="var(--red)" stroke-width="1.6" stroke-dasharray="7 5"/>
   <path d="M38 ${y(lo)} H544" stroke="var(--green)" stroke-width="1.6" stroke-dasharray="7 5"/>
   <path d="M${x(t)} 16 V173" stroke="var(--muted)" stroke-dasharray="3 5"/>
   <path d="${line}" fill="none" stroke="var(--brand)" stroke-width="3" stroke-linejoin="round"/>
   ${values.map(([v],i)=>i<=t&&v!==null?`<circle cx="${x(i)}" cy="${y(v)}" r="4.5" fill="${v>=hi?'var(--red)':'var(--brand)'}" stroke="var(--paper)" stroke-width="1.5"><title>${tm(i)} · ${v}%</title></circle>`:'').join('')}
   </svg>`
 }
 on('sim-dashboard',()=>{
  let active=0,high=80,low=60,at=11,group='raw',answer=-1
  const host=$('#canvas')
  function draw(){
   const scenario=steps[active]
   host.innerHTML=`<div class="rowtitle gapbelow"><div class="tabs">${steps.map((s,i)=>cmd('noc-scene:'+i,String(i+1)+'. '+s.name,'','tab '+(active===i?'active':''))).join('')}</div><span id="noc-progress" class="badge"></span></div>
    <div class="twocol"><section class="stack"><div class="panel pad">
    <div class="rowtitle"><h2>${scenario.focus}</h2><span class="badge" id="ts"></span></div>
    <div class="pathviz">${scenario.path.join(' → ')}</div>
    <div id="simout"></div>
    <label>Thời điểm quan sát<input id="noc-time" type="range" value="${at}" min="0" max="11" step="1"></label>
    <p class="smalltext">Kéo để xem diễn biến từng phút. Dữ liệu do website mô phỏng.</p>
    <details class="tocblock"><summary>Đọc bảng số liệu</summary><div class="tabwrap"><table><thead><tr><th>Phút</th><th>Tải %</th><th>RTT ms</th><th>Mất %</th></tr></thead><tbody>${scenario.rows.map((r,i)=>`<tr><td>${tm(i)}</td>${r.map(v=>`<td>${v??'—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>
    </div>
    <div class="panel pad"><div class="rowtitle"><h2>Nhật ký sự kiện</h2><select id="grouping" aria-label="Cách gộp cảnh báo">${[['raw','Tất cả'],['dedup','Gộp trùng'],['topology','Theo phụ thuộc']].map(([v,t])=>`<option value="${v}" ${group===v?'selected':''}>${t}</option>`).join('')}</select></div>
    <div id="eventlog"></div><p class="smalltext">Gộp trùng dùng cùng thiết bị và nội dung trong cửa sổ đang xem. Gộp phụ thuộc nhóm các sự kiện liên quan theo sơ đồ mẫu, giữ thời điểm đầu và số lần ghi nhận.</p></div></section>
    <aside class="stack"><section class="panel pad"><h3>Ngưỡng cảnh báo tải</h3>
     <div class="fields"><label>Bật (%)<input id="hi" type="number" min="1" max="100" value="${high}"></label><label>Xóa (%)<input id="lo" type="number" min="0" max="99" value="${low}"></label></div>
     <div class="actions">${cmd('levels:80:60','80 / 60','','btn small')}${cmd('levels:80:79','80 / 79','','btn small')}</div><div id="noc-alert" role="status"></div></section>
     <section class="panel pad"><div class="tiny">Bàn giao ca</div><p>${scenario.clues}</p>
     <h3 class="gapabove">${scenario.q}</h3>
     <div id="diagnosis"></div></section></aside></div>`
   $('#noc-time').oninput=e=>{at=+e.target.value;refresh()}
   $('#grouping').onchange=e=>{group=e.target.value;refresh()}
   $('#hi').oninput=$('#lo').oninput=refresh
   refresh();assess()
  }
  function refresh(){
   const s=steps[active],rows=s.rows.slice(0,at+1)
   const hi=Number($('#hi').value),lo=Number($('#lo').value)
   const valid=Number.isInteger(hi)&&Number.isInteger(lo)&&hi<=100&&lo>=0&&hi>lo&&$('#lo').value!==''
   if(valid){high=hi;low=lo}
   let alert=false,raises=0,events=s.events.filter(([i])=>i<=at)
   for(const [i,[load]] of rows.entries()){
    if(load===null)continue
    if(!alert&&load>=high){
     alert=true;raises++;events.push([i,'NMS','Bật cảnh báo tải '+load+'%','load-'+i])
    }else if(alert&&load<=low){
     alert=false;events.push([i,'NMS','Xóa cảnh báo tải '+load+'%','load-'+i])
    }
   }
   const [load,rtt,lost]=s.rows[at]
   $('#ts').textContent=tm(at)
   $('#simout').innerHTML=`<h2 class="tiny">KPI trong phút</h2><div class="statgrid noc-stats">${gauge('Tải',load,'%')}${gauge('RTT',rtt,'ms')}${gauge('Mất gói',lost,'%')}</div>
    <div class="meta"><b>Tải (%)</b><i>·</i><span class="red">Bật ≥ ${high}%</span><span class="green">Xóa ≤ ${low}%</span></div>`+plot(s.rows,high,low,at)
   $('#noc-alert').innerHTML=valid?`<div class="pathviz">${raises} lần bật · ${load===null?'Mất dữ liệu':alert?'Đang cảnh báo':'Bình thường'}</div>`:'<p class="red gapabove">Nhập số nguyên từ 0 đến 100. Ngưỡng xóa phải thấp hơn ngưỡng bật. Biểu đồ giữ bộ ngưỡng hợp lệ gần nhất.</p>'
   const groups=new Map()
   for(const [i,node,msg,family] of events.sort((a,b)=>a[0]-b[0])){
    const key=group==='raw'?groups.size:group==='dedup'?node+msg:family
    if(!groups.has(key))groups.set(key,{i,node,msg,count:0})
    groups.get(key).count++
   }
   $('#eventlog').innerHTML=`<div class="meta">${groups.size} dòng · ${events.length} bản ghi</div>`+(groups.size?`<div class="tabwrap"><table><thead><tr><th>Đầu</th><th>Nguồn</th><th>Sự kiện đầu tiên</th><th>Lần</th></tr></thead><tbody>${Array.from(groups.values(),r=>`<tr><td>${tm(r.i)}</td><td>${r.node}</td><td>${r.msg}</td><td>${r.count}</td></tr>`).join('')}</tbody></table></div>`:'<p>Chưa có bản ghi ở thời điểm này.</p>')
  }
  function assess(){
   const s=steps[active],key=[0,2,1][active],pass=answer===key
   if(pass){
    state.passed['noc-'+active]=true
    if(steps.every((_,i)=>state.passed['noc-'+i]))state.passed['sim-dashboard']=true
    save()
   }
   $('#noc-progress').textContent=steps.filter((_,i)=>state.passed['noc-'+i]).length+' / 3 tình huống'
   $('#diagnosis').innerHTML=`<div class="options">${s.a.map((a,i)=>cmd('diagnose:'+i,a,'','option '+(answer===i?pass?'correct':'incorrect':''))).join('')}</div>`+(answer<0?'':`<div class="feedback ${pass?'ok':'bad'}"><h3>${pass?'Chính xác':'Thử lại'}</h3><p>${pass?s.b:'Kéo tới 09:11, đối chiếu thứ tự sự kiện và KPI với thông tin bàn giao.'}</p></div>`)+
   (pass?cmd('noc-scene:'+((active+1)%3),active===2?'Quay lại ca đầu':'Ca tiếp theo','arrow-right','btn primary full gapabove'):'')
  }
  on('noc-scene',i=>{active=+i;answer=-1;at=11;high=80;low=60;group='raw';draw()})
  on('levels',(hi,lo)=>{$('#hi').value=hi;$('#lo').value=lo;refresh()})
  on('diagnose',i=>{answer=+i;assess()})
  draw()
 })

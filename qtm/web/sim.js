import {$,esc,icon,cmd,on,emit,data} from './core.js'


 const number=(key,title,value,min=0,max=4294967295,step='any')=>`<label>${title}<input id="${key}" type="number" value="${value}" min="${min}" max="${max}" step="${step}" required></label>`
 const text=(key,title,value)=>`<label>${title}<input id="${key}" value="${esc(value)}" required></label>`
 const choose=(key,title,values)=>`<label>${title}<select id="${key}">${values.map(v=>`<option>${esc(v)}</option>`).join('')}</select></label>`
 const val=k=>$('#'+k).value.trim(),num=k=>Number(val(k))
 const desc=(t,result)=>`<div class="statbox"><div class="tiny">${t}</div><strong>${result}</strong></div>`
 const table=(cols,rows)=>`<div class="tabwrap"><table><thead><tr>${cols.map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
 const hint=x=>`<p class="hint">${icon('lightbulb',18)}<span>${x}</span></p>`
 function bind(inputs,explain,render,title='Thông số',act='Cập nhật'){
  $('#canvas').innerHTML=`<div class="two-lab"><form id="simform" class="panel pad stack-sm"><h2>${title}</h2>${inputs}<button class="btn primary" type="submit">${icon('play',16)}${act}</button>${hint(explain)}</form><div class="panel pad simout" id="simout" role="status"></div></div>`
  const update=()=>{
   try{
    if(!$('#simform').checkValidity())throw Error('Kiểm tra giá trị và giới hạn của các ô nhập.')
    $('#simout').innerHTML=render()
   }catch(e){$('#simout').innerHTML='<p class="red">'+esc(e.message)+'</p>'}
  }
  $('#simform').onsubmit=e=>{e.preventDefault();update()}
  $('#simform').onchange=update;update()
 }
 const ipstr=x=>[24,16,8,0].map(s=>(x>>>s)&255).join('.')
 const parseIP=s=>{
  const arr=s.split('.')
  if(arr.length!==4||arr.some(x=>!/^\d{1,3}$/.test(x)||+x>255))throw Error('IPv4 cần bốn octet thập phân, mỗi octet từ 0 đến 255.')
  return arr.reduce((a,b)=>a*256+Number(b),0)
 }
 function parseCIDR(s){
  const [addr,p,...other]=s.split('/')
  if(!/^\d{1,2}$/.test(p)||+p>32||other.length)throw Error('Dùng dạng địa chỉ/prefix, prefix từ 0 đến 32.')
  const ip=parseIP(addr),size=2**(32-p),base=Math.floor(ip/size)*size,end=base+size-1
  return {ip,p:+p,size,base,end}
 }
 on('sim-ip',()=>{
  bind(text('ip','Địa chỉ IPv4 / prefix','172.16.37.203/20'),'Thử /24, /30, /31 và /32. Với /31, công cụ giả định hai đầu liên kết point-to-point hỗ trợ RFC 3021.',()=>{
   const {ip,p,size,base,end}=parseCIDR(val('ip'))
   const off=p<=30?1:0
   const bits=ip.toString(2).padStart(32,'0')
   return `<h2>${ipstr(base)}/${p}</h2><div class="statgrid">${desc('Subnet mask',ipstr(2**32-size))}${desc('Wildcard',ipstr(size-1))}${desc('Tổng địa chỉ',size.toLocaleString('vi-VN'))}${desc('Dùng được',(size-2*off).toLocaleString('vi-VN'))}${desc('Network',ipstr(base))}${desc('Broadcast',off?ipstr(end):'Không có')}</div>
   <h3>Dải địa chỉ dùng được</h3><p>${ipstr(base+off)} → ${ipstr(end-off)}</p>
   <h3>Ranh giới mạng và host</h3><code class="bits"><b>${bits.slice(0,p)}</b>${bits.slice(p)}</code><p>${p} bit mạng · ${32-p} bit host. Kích thước khối 2^${32-p} = ${size}. ${off?'Bỏ địa chỉ đầu và cuối khi cấp cho host.':p===31?'Hai đầu liên kết đều dùng được.':'Một địa chỉ duy nhất.'}</p>`},'Giải bài IPv4','Tính subnet')
 })
 on('sim-plan',()=>{
  bind(text('base','Mạng gốc','192.168.1.0/24')+text('teams','Số IP cần cho từng mạng','100, 50, 12, 2'),'Nhập số IP khả dụng, đã tính gateway. Mỗi LAN chừa network và broadcast. Khối nhỏ nhất là /30.',()=>{
   const {ip,base,p,size,end}=parseCIDR(val('base'))
   if(ip!==base)throw Error('Địa chỉ mạng gốc phải là '+ipstr(base)+'/'+p+'.')
   const hosts=val('teams').split(/[,;\s]+/).map((v,i)=>({v:+v,i:i+1}))
   if(hosts.length>64||hosts.some(o=>!Number.isInteger(o.v)||o.v<1||o.v>4294967294))throw Error('Dùng 1–64 nhu cầu là số nguyên dương, cách nhau bằng dấu phẩy.')
   let next=base
   const rows=hosts.sort((a,b)=>b.v-a.v).map(({i,v})=>{
    const bits=Math.ceil(Math.log2(v+2)),step=2**bits
    const a=Math.ceil(next/step)*step
    if(a+step-1>end)throw Error('Không đủ không gian cho mạng '+i+' ('+v+' host, cần /'+(32-bits)+'). Hãy dùng khối gốc lớn hơn hoặc giảm nhu cầu.')
    next=a+step
    return [i,v,ipstr(a)+'/'+(32-bits),ipstr(a+1)+' – '+ipstr(next-2),ipstr(next-1),step-2-v]
   })
   return `<h2>Kế hoạch cho ${ipstr(base)}/${p}</h2>`+table(['Mạng','Cần','Network','Dải host','Broadcast','Dư host'],rows)+`<p>Đã cấp ${next-base}/${size} địa chỉ. Còn ${end-next+1} địa chỉ chưa cấp${next<=end?', từ '+ipstr(next)+' tới '+ipstr(end):''}.</p>`+hint('Xếp nhu cầu giảm dần. Chọn h nhỏ nhất với 2^h ≥ số host + 2. Dựng mỗi subnet trên biên là bội của 2^h.')
  },'Quy hoạch LAN','Chia mạng')
 })
 on('sim-sla',()=>{
  bind(number('days','Số ngày trong kỳ',30,1,366,1)+number('target','Mức sẵn sàng (%)',99.9,0,100)+number('used','Đã gián đoạn (phút)',21,0,527040),'Đổi mục tiêu thành 99,999% với kỳ 365 ngày để xem ngân sách năm số 9.',()=>{
   const t=num('days')*1440,allowed=t*(1-num('target')/100),used=num('used')
   if(used>t)throw Error('Thời gian gián đoạn không thể lớn hơn kỳ đánh giá.')
   const left=allowed-used,mins=x=>x.toLocaleString('vi-VN',{maximumFractionDigits:5})+' phút'
   return `<h2 class="${left< -1e-8?'red':'green'}">${left< -1e-8?'Vượt':'Còn'} ${mins(Math.abs(left))}</h2><div class="statgrid">${desc('Ngân sách',mins(allowed))}${desc('Tương đương',+(allowed*60).toFixed(4)+' giây')}${desc('Kỳ đo',mins(t))}${desc('Thực tế đạt',+(100*(1-used/t)).toFixed(6)+'%')}</div>`+hint('Ngân sách = '+t+' × (1 − '+num('target')+' / 100). Thời gian gián đoạn đã dùng được trừ một lần, kể cả khi nhiều lỗi xảy ra đồng thời.')
  },'Cửa sổ SLA','Tính ngân sách')
 })
 on('sim-rate',()=>{
  bind(number('old','Counter32 trước (octet)',100000000,0,4294967295,1)+number('now','Counter32 sau (octet)',475000000,0,4294967295,1)+number('secs','Khoảng đo (s)',60,0.001,86400)+number('cap','Tốc độ cổng (Mb/s)',100,0.001,1000000),'Giả sử không reset. Hiển thị hiệu nhỏ nhất theo modulo 2³². Nếu có thể quay thêm vòng, cặp mẫu không cho tốc độ duy nhất.',()=>{
   const mod=2**32,delta=(num('now')-num('old')+mod)%mod,t=num('secs'),speed=delta*8/1e6/t,capacity=num('cap'),wrap=mod*8/1e6/capacity
   return `<h2>${+speed.toFixed(6)} Mb/s</h2><div class="statgrid">${desc('Hiệu octet',delta)}${desc('Mức sử dụng',+(speed/capacity*100).toFixed(4)+'%')}${desc('Vòng đếm khi chạy đầy tải',+wrap.toFixed(3)+' s')}${desc('Số vòng tối thiểu',num('now')<num('old')?1:0)}</div><p>${delta} × 8 / ${t} / 10⁶ = ${+speed.toFixed(6)} Mb/s.</p>`+hint(speed>capacity?'Tốc độ vượt khả năng cổng. Kiểm tra reset, đơn vị và khoảng đo.':(delta+mod)*8/1e6/t<=capacity?'Nhiều hiệu khác cũng phù hợp. Rút ngắn chu kỳ hoặc dùng Counter64.':'Giá trị phù hợp dung lượng cổng dưới giả định không có reset.')
  })
 })
 on('sim-stp',()=>{
  const ps=[0,4096,8192,16384,24576,28672,32768,36864,40960,49152,57344,61440]
  const pri=(i,v)=>choose('p'+i,'Priority '+i,[v,...ps.filter(p=>p!==v)])
  bind(`<div class="fields">${pri('A',4096)}${pri('B',32768)}</div>${pri('C',32768)}<div class="fields">${number('AB','Cost AB',4,1,99999,1)}${number('AC','Cost AC',19,1,99999,1)}</div>${number('BC','Cost BC',4,1,99999,1)}`,
  'MAC tăng dần A < B < C. Giá mỗi liên kết đối xứng. Cùng VLAN, ưu tiên BID nhỏ hơn. Không có đường song song.',()=>{
   const sw=['A','B','C'],bid=k=>num('p'+k)*10+sw.indexOf(k)
   const root=sw.slice().sort((x,y)=>bid(x)-bid(y))[0]
   const cost=(a,b)=>num([a,b].sort().join(''))
   const dist={[root]:0},parent={}
   for(const x of sw.filter(x=>x!==root)){
    const y=sw.find(z=>z!==root&&z!==x)
    const direct=cost(x,root),via=cost(x,y)+cost(y,root)
    dist[x]=Math.min(direct,via);parent[x]=direct<=via?root:y
   }
   const edges=['AB','AC','BC']
   const role=(a,b)=>parent[a]===b?'RP':dist[a]<dist[b]||dist[a]===dist[b]&&bid(a)<bid(b)?'DP':'ALT'
   const points={A:[180,34],B:[55,190],C:[305,190]}
   const lines=edges.map(([x,y])=>{
    const [a,b]=points[x],[c,d]=points[y],blocked=[role(x,y),role(y,x)].includes('ALT')
    return `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${blocked?'#ed9656':'#3e83ee'}" stroke-width="3" ${blocked?'stroke-dasharray="7 5"':''}/><text x="${(a+c)/2+(x==='A'?(y==='B'?-18:18):0)}" y="${(b+d)/2-8}">${cost(x,y)}</text>`
   }).join('')
   return `<h2>Root Bridge · ${root}</h2><svg class="diagram" viewBox="0 0 360 230">${lines}${sw.map(k=>`<g transform="translate(${points[k]})"><rect x="-29" y="-19" width="58" height="38" rx="10" fill="${root===k?'#159975':'#2453cb'}"/><text fill="white" y="5">SW${k}</text></g>`).join('')}</svg>`+
    table(['Link','Đầu thứ nhất','Đầu thứ hai'],edges.map(([a,b])=>[a+'–'+b,a+' · '+role(a,b),b+' · '+role(b,a)]))+hint('Tổng cost về root: '+sw.map(k=>k+' = '+dist[k]).join(', ')+'. RP hướng về gốc, DP đại diện cho segment, ALT không chuyển tiếp dữ liệu.')
  })
 })
 on('sim-fail',()=>{
  let up=true,alive=true,active=1
  bind(number('p1','Priority R1',110,1,255,1)+number('p2','Priority R2',100,1,255,1)+number('dec','Decrement khi WAN R1 mất',20,0,255,1)+
  `<label class="flex"><input type="checkbox" id="pre1" checked>Preempt R1</label><label class="flex"><input type="checkbox" id="pre2" checked>Preempt R2</label><div class="actions">${cmd('uplink','Ngắt WAN R1','cable','btn small')}${cmd('power','Tắt R1','server','btn small')}</div>`,
  'Bắt đầu với R1 Active. Hai router vẫn thấy Hello khi chỉ mất WAN. Không chuyển chỉ do hòa priority. Giả lập sau khi timer đã hội tụ.',()=>{
   const a=Math.max(0,num('p1')-(up?0:num('dec'))),b=num('p2'),old=active
   if(!alive)active=2
   else if(active===1&&b>a&&$('#pre2').checked)active=2
   else if(active===2&&a>b&&$('#pre1').checked)active=1
   const ok=active===2||up
   return `<h2>R${active} đang Active</h2><div class="statgrid">${desc('R1 · '+(alive?'LAN up':'Down'),alive?a:'—')}${desc('R2 · LAN up',b)}</div>
    <div class="pathviz">PC → VIP → R${active} → <b class="${ok?'green':'red'}">${ok?'WAN hoạt động':'Mất đường ra'}</b></div>`+
   hint(!alive?'R1 không còn Hello. R2 tiếp quản sau khi phát hiện lỗi.':!ok?'R1 còn sống nhưng mất WAN. Kiểm tra mức giảm priority và preempt trên R2.':old!==active?'Router có priority cao hơn đã tái chiếm khi đủ điều kiện.':'Đang giữ vai trò. Thử tắt preempt ở một bên rồi thay đổi trạng thái uplink để so sánh.')
  },'HSRP nhóm 1','Áp dụng')
  on('uplink',()=>{up=!up;$('[data-act="uplink"]').textContent=up?'Ngắt WAN R1':'Nối lại WAN R1';$('#simform').onchange()})
  on('power',()=>{alive=!alive;$('[data-act="power"]').textContent=alive?'Tắt R1':'Bật R1';$('#simform').onchange()})
 })
 on('sim-trace',()=>{
  const rows=[[0,'C → S',443,'SYN',100,0,0],[32,'S → C',443,'SYN, ACK',400,101,0],[33,'C → S',443,'ACK',101,401,0],[40,'C → S',443,'PSH, ACK',101,401,160],[72,'S → C',443,'ACK',401,261,0],[854,'S → C',443,'PSH, ACK',401,261,450],[855,'C → S',443,'ACK',261,851,0],[930,'S → C',443,'RST, ACK',851,261,0],[950,'C → D',53,'UDP',null,null,32]]
  const filters={'(mọi gói)':()=>true,'tcp.port == 443':r=>r[2]===443,'tcp.flags.reset == 1':r=>r[3].includes('RST'),'tcp.flags.syn == 1':r=>r[3].includes('SYN'),'udp.port == 53':r=>r[2]===53}
  bind(choose('filter','Display filter mẫu',Object.keys(filters))+number('ack','ACK sau dữ liệu client tại 40 ms',0,0,99999,1)+number('rtt','RTT bắt tay ước tính (ms)',0,0,10000,1),
  'Dữ liệu tổng hợp tại client, Seq/ACK tuyệt đối. Cổng dịch vụ được ghi cho cả hai chiều. Chọn bộ lọc để so với bản đầy đủ.',()=>{
   const selected=rows.filter(filters[val('filter')])
   return `<h2>${selected.length} / ${rows.length} gói</h2>`+table(['ms','Chiều','Port','Cờ','Seq','Ack','Len'],selected.map(r=>r.map(x=>x??'—')))+
   hint(num('ack')===261&&num('rtt')===32?'Đúng cả hai. Dữ liệu bắt đầu 101 dài 160 byte. Mẫu phản hồi 854 ms cách yêu cầu 814 ms, lớn hơn nhiều so với RTT. Cần kiểm tra thời gian xử lý máy chủ.':(num('ack')===261?'ACK đúng. ':'ACK bằng Seq cộng số byte dữ liệu. ')+(num('rtt')===32?'RTT đúng.':'So hai bản tin SYN và SYN+ACK.'))
  },'Bản bắt gói mẫu','Kiểm tra')
 })
 on('sim-policy',()=>{
  bind(text('src','IP nguồn','192.0.2.30')+choose('protocol','Giao thức',['TCP','UDP'])+text('dst','IP đích','198.51.100.4')+number('port','Cổng đích',443,1,65535,1)+
  '<label class="flex"><input id="top" type="checkbox">Đưa permit ip any any lên đầu</label>',
  'Wildcard 0.0.0.31 khớp dải 192.0.2.0–31 của ví dụ. Thử .32 rồi đưa dòng cho phép rộng lên đầu.',()=>{
   const src=parseIP(val('src')),dst=parseIP(val('dst')),tcp=val('protocol')==='TCP',port=num('port')
   const rules=[
    ['10 permit tcp 192.0.2.0 0.0.0.31 host 198.51.100.4 eq 443',tcp&&Math.floor(src/32)===Math.floor(parseIP('192.0.2.0')/32)&&dst===parseIP('198.51.100.4')&&port===443],
    ['20 deny ip any host 198.51.100.4',dst===parseIP('198.51.100.4')],
    ['30 permit udp any host 192.0.2.53 eq 53',!tcp&&dst===parseIP('192.0.2.53')&&port===53],
    ['Implicit deny ip any any',true]]
   if($('#top').checked)rules.unshift(['5 permit ip any any',true])
   const i=rules.findIndex(r=>r[1]),ok=rules[i][0].includes('permit')
   return `<h2 class="${ok?'green':'red'}">${ok?'PERMIT':'DENY'}</h2>`+rules.map(([t],j)=>`<div class="rule ${i===j?'selected':''}"><code>${t}</code><small>${j===i?'Khớp, dừng':j<i?'Không khớp':'Không xét'}</small></div>`).join('')+hint('Đọc từ trên xuống và dừng ở dòng đầu khớp tất cả điều kiện. Đổi thứ tự có thể làm một dòng không bao giờ được xét.')
  },'Gói tin mẫu','Chạy ACL')
 })
 on('sim-rest',()=>{
  const registry=new Map([[1,{id:1,name:'SW1',role:'ACCESS'}],[2,{id:2,name:'SW2',role:'CORE'}]])
  let next=3
  $('#canvas').innerHTML=`<div class="two-lab"><div class="panel pad stack-sm">${choose('verb','HTTP method',['GET','POST','PUT','PATCH','DELETE'])}${text('uri','Đường dẫn','/devices')}<label>JSON body<textarea id="payload" spellcheck="false" rows="5">{"name":"SW3","role":"ACCESS"}</textarea></label>
  ${cmd('request','Gửi yêu cầu','play','btn primary')}${hint('Dùng /devices cho GET hoặc POST, /devices/1 cho một đối tượng. PUT cần cả name và role. PATCH có thể chỉ gửi một trường. Mạng giả lập sẽ đặt lại khi rời bài.')}</div>
   <section id="resp" class="panel pad" aria-live="polite"></section></div>`
  const display=(code,body)=>{$('#resp').innerHTML=`<h2>${esc(code)}</h2><pre>${esc(JSON.stringify(body,null,2)??'')}</pre><h3>Inventory sau yêu cầu</h3>`+table(['ID','Tên','Vai trò'],[...registry.values()].map(o=>[o.id,esc(o.name),esc(o.role)]))}
  on('request',()=>{
   const m=val('uri').match(/^\/devices(?:\/([1-9]\d*))?$/),method=val('verb')
   if(!m)return display('404 Not Found',{})
   const id=Number(m[1]||0)
   if(id&&!registry.has(id))return display('404 Not Found',{})
   if(method==='GET')return display('200 OK',{response:id?registry.get(id):[...registry.values()]})
   if(method==='DELETE'&&id){registry.delete(id);return display('204 No Content')}
   if((method==='POST')===!!id)return display('405 Method Not Allowed',{})
   let obj
   try{obj=JSON.parse(val('payload'))}catch{return display('400 Bad Request','JSON không hợp lệ')}
   if(!obj||Array.isArray(obj)||typeof obj!=='object'||!Object.keys(obj).length||Object.keys(obj).some(k=>!['name','role'].includes(k)||typeof obj[k]!=='string'||!obj[k].trim()||obj[k].length>50))return display('400 Bad Request','Chỉ nhận name và role là chuỗi khác rỗng, tối đa 50 ký tự.')
   if(method!=='PATCH'&&!(obj.name&&obj.role))return display('400 Bad Request','Cần name và role')
   const key=id||next++
   registry.set(key,{...registry.get(key),...obj,id:key})
   display(id?'200 OK':'201 Created',registry.get(key))
  })
  emit('request')
 })

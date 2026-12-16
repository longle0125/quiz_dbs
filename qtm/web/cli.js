import {$,esc,icon,link,cmd,toast,on,emit,go,view,state,save,saved} from './core.js'


 // These tasks describe a small simulated switch, never an OS shell.
 const units=[
  ['rapid',2,'Chọn root cho VLAN 10','rstp','SW2 có priority 8192. Cấu hình Rapid PVST+ trên SW1 với priority 4096 cho VLAN 10. Xác minh vai trò root.',
   ['Chọn Rapid PVST+','Đặt priority đúng cho VLAN 10','Kiểm tra thông tin STP'],
   ['spanning-tree mode rapid-pvst','spanning-tree vlan 10 priority 4096'],'show spanning-tree vlan 10',
   s=>[s.rapid,s.priority===4096,s.seen], 'SW1 ─── SW2 (8192)'],
  ['edge',2,'Bảo vệ cổng người dùng','guards','Gi0/1 nối trực tiếp một máy trạm. Đặt cổng access, bật PortFast và BPDU Guard rồi xem cấu hình.',
   ['Gi0/1 ở chế độ access','Bật PortFast','Bật BPDU Guard','Xem running-config'],
   ['interface gi0/1','switchport mode access','spanning-tree portfast','spanning-tree bpduguard enable'],'show running-config',
   s=>[s.p[1].mode==='access',s.p[1].fast,s.p[1].guard,s.seen], 'PC ─── Gi0/1  SW1'],
  ['bundle',2,'Ghép hai cổng LACP','lacp','SW2 chạy LACP passive. Trên SW1, cấu hình đồng nhất Gi0/2 và Gi0/3 làm trunk, ghép vào group 1 với mode active. Kiểm tra trạng thái bundle.',
   ['Gi0/2 và Gi0/3 là trunk','Hai cổng cùng LACP active, nhóm 1','Kiểm tra EtherChannel'],
   ['interface range gi0/2 - 3','switchport mode trunk','channel-group 1 mode active'],'show etherchannel summary',
   s=>[both(s,p=>p.mode==='trunk'),both(s,p=>p.group==='active'),s.seen], 'SW1  Gi0/2–3 ═══ SW2 (passive)'],
  ['gateway',3,'Tạo gateway ảo HSRP','hsrp','Vlan10 trên SW1 đã có 192.0.2.2/24. SW2 có priority 100. Đặt VIP 192.0.2.1 nhóm 1 trên SW1, priority 110, bật preempt và xác minh.',
   ['VIP của nhóm 1 chính xác','Priority = 110','Preempt đã bật','Xem vai trò HSRP'],
   ['interface vlan 10','standby 1 ip 192.0.2.1','standby 1 priority 110','standby 1 preempt'],'show standby brief',
   s=>[s.vip==='192.0.2.1',s.hpri===110,s.preempt,s.seen], 'SW1 ── VLAN 10 ── SW2 (Active)'],
  ['voice',4,'VLAN dữ liệu và thoại','vlan','SW1 có sẵn VLAN dữ liệu 10. Tạo VLAN 20, đặt tên VOICE. Cấu hình Gi0/1 cho máy trạm dùng VLAN 10 và điện thoại dùng VLAN 20. Kiểm tra cổng.',
   ['Đã tạo VLAN 20 tên VOICE','Gi0/1 access VLAN 10','Voice VLAN 20','Kiểm tra switchport'],
   ['vlan 20','name VOICE','exit','interface gi0/1','switchport mode access','switchport access vlan 10','switchport voice vlan 20'],'show interfaces gi0/1 switchport',
   s=>[s.vlans[20]==='VOICE',s.p[1].mode==='access'&&s.p[1].access===10,s.p[1].voice===20,s.seen], 'PC ── Phone ── Gi0/1  SW1'],
  ['trunk',4,'Giới hạn VLAN trên trunk','vlan','VLAN 10 và 20 đã có trên hai switch. Đặt Gi0/3 ở chế độ trunk 802.1Q, chỉ cho hai VLAN này đi qua và xác minh. Giả định switch tự chọn dot1q.',
   ['Gi0/3 là trunk','Danh sách allowed đúng 10,20','Xem trạng thái trunk'],
   ['interface gi0/3','switchport mode trunk','switchport trunk allowed vlan 10,20'],'show interfaces trunk',
   s=>[s.p[3].mode==='trunk',s.p[3].allowed==='10,20',s.seen], 'SW1  Gi0/3 ── trunk ── SW2'],
  ['svi',4,'Gateway trên switch lớp 3','roas','VLAN 10 đã có cổng hoạt động. Bật định tuyến lớp 3 và cấu hình SVI Vlan10 với IP 192.0.2.1/24, mở interface và kiểm tra.',
   ['Bật ip routing','Vlan10 dùng đúng địa chỉ/mask','SVI đã mở','Kiểm tra IP và trạng thái'],
   ['ip routing','interface vlan 10','ip address 192.0.2.1 255.255.255.0','no shutdown'],'show ip interface brief',
   s=>[s.routing,s.ip==='192.0.2.1 255.255.255.0',s.up,s.seen], 'PC ─── VLAN 10 ─── SVI  SW1'],
  ['mirror',5,'Quan sát lưu lượng bằng SPAN','span','Dùng session 1 để sao chép cả hai chiều trên Gi0/1 sang máy phân tích riêng tại Gi0/3. Xác minh hướng và cổng đích.',
   ['Nguồn là Gi0/1, cả hai chiều','Đích là Gi0/3','Xem cấu hình phiên SPAN'],
   ['monitor session 1 source interface gi0/1 both','monitor session 1 destination interface gi0/3'],'show monitor session 1',
   s=>[s.src==='Gi0/1 both',s.dest==='Gi0/3',s.seen], 'PC ── Gi0/1  SW1  Gi0/3 ── Analyzer'],
  ['secure',7,'Giới hạn MAC trên cổng access','portsec','Gi0/1 phục vụ tối đa 2 MAC. Bật port security, đặt số lượng, học sticky và chọn restrict để loại frame vi phạm nhưng giữ cổng. Kiểm tra lại.',
   ['Cổng access, bật port security','Tối đa 2 MAC','Học sticky','Chế độ restrict','Kiểm tra port security'],
   ['interface gi0/1','switchport mode access','switchport port-security','switchport port-security maximum 2','switchport port-security mac-address sticky','switchport port-security violation restrict'],'show port-security interface gi0/1',
   s=>[s.p[1].mode==='access'&&s.p[1].security,s.p[1].max===2,s.p[1].sticky,s.p[1].violation==='restrict',s.seen], 'PC ── Gi0/1  SW1'],
  ['persist',8,'Lưu thay đổi qua lần khởi động','states','Đổi hostname thành CORE1. Lưu running-config sang startup-config, sau đó xem bản cấu hình khởi động để kiểm tra.',
   ['Tên đang chạy là CORE1','Đã lưu bản thay đổi','Kiểm tra cấu hình khởi động'],
   ['hostname CORE1','end','copy running-config startup-config'],'show startup-config',
   s=>[s.hostname==='CORE1',s.saved===config(s)&&s.hostname==='CORE1',s.seen], 'Running config ──► Startup config']
 ]
 const both=(s,f)=>f(s.p[2])&&f(s.p[3])
 const factory=id=>{
  const s={mode:'user',hostname:'SW1',rapid:false,priority:32768,hpri:100,preempt:false,vip:'',routing:false,ip:id==='gateway'?'192.0.2.2 255.255.255.0':'',up:id==='gateway',src:'',dest:'',vlans:{1:'default',10:'DATA'},p:{},seen:false}
  for(let i=1;i<=3;i++)s.p[i]={mode:'dynamic auto',access:1,voice:0,allowed:'all',fast:false,guard:false,group:'',security:false,max:1,sticky:false,violation:'shutdown'}
  if(id==='trunk')s.vlans[20]='VOICE'
  s.saved=config(s)
  return s
 }
 function config(s){
  const out=['hostname '+s.hostname,s.routing?'ip routing':'',s.rapid?'spanning-tree mode rapid-pvst':'',s.priority!==32768?'spanning-tree vlan 10 priority '+s.priority:'']
  for(const [k,v] of Object.entries(s.vlans))if(k!=='1')out.push('vlan '+k,' name '+v)
  for(const [k,p] of Object.entries(s.p)){
   out.push('interface GigabitEthernet0/'+k,' switchport mode '+p.mode)
   if(p.access!==1)out.push(' switchport access vlan '+p.access)
   if(p.voice)out.push(' switchport voice vlan '+p.voice)
   if(p.allowed!=='all')out.push(' switchport trunk allowed vlan '+p.allowed)
   if(p.fast)out.push(' spanning-tree portfast')
   if(p.guard)out.push(' spanning-tree bpduguard enable')
   if(p.group)out.push(' channel-group 1 mode '+p.group)
   if(p.security)out.push(' switchport port-security',' switchport port-security maximum '+p.max,' switchport port-security violation '+p.violation)
   if(p.sticky)out.push(' switchport port-security mac-address sticky')
  }
  if(s.ip||s.vip)out.push('interface Vlan10',s.ip?' ip address '+s.ip:'',s.up?' no shutdown':' shutdown')
  if(s.vip)out.push(' standby 1 ip '+s.vip,' standby 1 priority '+s.hpri,s.preempt?' standby 1 preempt':'')
  if(s.src)out.push('monitor session 1 source interface '+s.src)
  if(s.dest)out.push('monitor session 1 destination interface '+s.dest)
  return [...out,'end'].filter(Boolean).join('\n')
 }
 const suffix={user:'>',exec:'#',global:'(config)#',vlan:'(config-vlan)#',port:'(config-if)#',multi:'(config-if-range)#',svi:'(config-if)#'}
 const prompt=s=>s.hostname+suffix[s.mode]
 const solution=l=>['enable','configure terminal',...l[6],...(l[6].includes('end')?[]:['end']),l[7]]
 const showlist=['show running-config','show startup-config','show spanning-tree vlan 10','show vlan brief','show interfaces gi0/1 switchport','show interfaces trunk','show etherchannel summary','show standby brief','show ip interface brief','show monitor session 1','show port-security interface gi0/1']
 function help(s){
  const mode=s.mode
  if(mode==='user')return 'enable'
  if(mode==='exec')return ['configure terminal','copy running-config startup-config','disable',...showlist].join('\n')
  const port=['switchport mode access | trunk','switchport access vlan <vlan>','switchport voice vlan <vlan>','switchport trunk allowed vlan 10,20','spanning-tree portfast','spanning-tree bpduguard enable','channel-group 1 mode active | passive','switchport port-security','switchport port-security maximum <n>','switchport port-security mac-address sticky','switchport port-security violation protect | restrict | shutdown']
  const modes={
   global:['interface gi0/1 ... gi0/3','interface range gi0/2 - 3','interface vlan 10','vlan <2–1005>','hostname <tên>','spanning-tree mode rapid-pvst','spanning-tree vlan 10 priority <bội số 4096>','ip routing','monitor session 1 source interface gi0/1 both','monitor session 1 destination interface gi0/3'],
   vlan:['name <tên>'],port,multi:port,
   svi:['ip address 192.0.2.<1–254> 255.255.255.0','no shutdown','standby 1 ip 192.0.2.<1–254>','standby 1 priority <1–255>','standby 1 preempt']
  }
  return [...modes[mode],'do show ...','exit','end'].join('\n')
 }
 const rootOK=s=>s.priority<8192
 const bundled=s=>both(s,p=>p.mode==='trunk'&&p.group==='active')&&s.p[2].allowed===s.p[3].allowed
 function show(s,c,l){
  if(c===l[7]&&l[8](s).slice(0,-1).every(Boolean))s.seen=true
  const p=s.p[1]
  switch(c){
   case 'show running-config':return config(s)
   case 'show startup-config':return s.saved
   case 'show spanning-tree vlan 10':return `VLAN0010 · ${s.rapid?'rstp':'ieee'}\nRoot priority ${Math.min(s.priority,8192)+10}\nBridge priority ${s.priority+10} (priority ${s.priority} sys-id-ext 10)\n${rootOK(s)?'This bridge is the root':'Root bridge is SW2 (lower MAC if tied)'}`
   case 'show etherchannel summary':return 'Group  Port-channel  Protocol  Ports\n1      '+(bundled(s)?'Po1(SU)       LACP      Gi0/2(P) Gi0/3(P)':'Po1(SD)       LACP      No active bundle')+'\nS = Layer2, U = in use, P = bundled, D = down'
   case 'show standby brief':return s.vip?`Vlan10  Group 1  Pri ${s.hpri}  Preempt ${s.preempt?'Y':'N'}\nVirtual IP ${s.vip}  State ${!s.up?'Init':s.hpri>100&&s.preempt&&s.vip==='192.0.2.1'?'Active':'Standby'}`:'No HSRP group configured'
   case 'show vlan brief':return Object.keys(s.vlans).map(k=>`${k}  ${s.vlans[k]}   active   `+Object.keys(s.p).filter(i=>s.p[i].access==k&&s.p[i].mode==='access').map(i=>'Gi0/'+i).join(' ')).join('\n')
   case 'show interfaces trunk':return 'Port   Status    Vlans allowed\n'+Object.keys(s.p).filter(k=>s.p[k].mode==='trunk').map(k=>'Gi0/'+k+'  trunking  '+s.p[k].allowed).join('\n')
   case 'show interfaces gi0/1 switchport':return `Gi0/1\nAdministrative Mode: ${p.mode}\nAccess Mode VLAN: ${p.access}\nVoice VLAN: ${p.voice||'none'}`
   case 'show ip interface brief':return `Vlan10   ${s.ip.split(' ')[0]||'unassigned'}   ${s.up?'up   up':'administratively down   down'}`
   case 'show monitor session 1':return `Session 1 (Local)\nSource ${s.src||'none'}\nDestination ${s.dest||'none'}`
   case 'show port-security interface gi0/1':return `Port security: ${p.security?'Enabled':'Disabled'}\nMaximum MAC addresses: ${p.max}\nSticky learning: ${p.sticky?'Yes':'No'}\nViolation mode: ${p.violation}`
   default:return '% Lệnh show ngoài mô hình. Dùng ? để xem danh sách.'
  }
 }
 function run(s,raw,l){
  const line=raw.trim().replace(/\s+/g,' ')
  let c=line.toLowerCase().replace(/^en$/,'enable').replace(/^conf t$/,'configure terminal').replace(/^int /,'interface ').replace(/gigabitethernet\s*0\//g,'gi0/').replace(/gi 0\//g,'gi0/').replace(/^sh /,'show ').replace(/^show run$/,'show running-config').replace(/^show start$/,'show startup-config').replace(/^interface vlan10$/,'interface vlan 10').replace(/^no shut$/,'no shutdown').replace(/^copy run start$|^wr(?:ite)?(?: memory)?$/,'copy running-config startup-config').replace(/^show ip int br(?:ief)?$/,'show ip interface brief')
  if(c.endsWith('?')||c==='help')return help(s)
  if(c==='enable'&&s.mode==='user'){s.mode='exec';return}
  if(c==='exit'){s.mode=({exec:'user',user:'user',global:'exec'})[s.mode]||'global';return}
  if(s.mode==='user')return '% Gõ enable để vào privileged EXEC.'
  if(c==='end'){s.mode='exec';return}
  if(s.mode==='exec'){
   if(c==='disable'){s.mode='user';return}
   if(c==='configure terminal'){s.mode='global';return 'Enter configuration commands. End with CNTL/Z.'}
   if(c==='copy running-config startup-config'){s.saved=config(s);s.seen=false;return 'Building configuration...\n[OK]'}
   if(c.startsWith('show '))return show(s,c,l)
   return '% Chưa hỗ trợ lệnh ở chế độ EXEC. Dùng configure terminal hoặc ?.'
  }
  if(c.startsWith('do show '))return show(s,c.slice(3),l)
  if(c.startsWith('show '))return '% Trong chế độ cấu hình, thêm do trước show hoặc gõ end.'
  let m
  if(m=c.match(/^interface gi0\/([123])$/)){s.mode='port';s.ports=[+m[1]];return}
  if(/^interface range gi0\/2\s*-\s*(?:gi0\/)?3$/.test(c)){s.mode='multi';s.ports=[2,3];return}
  if(c==='interface vlan 10'){s.mode='svi';return}
  if((m=c.match(/^vlan (\d+)$/))&&+m[1]>=2&&+m[1]<=1005){s.mode='vlan';s.v=+m[1];s.vlans[s.v]??='VLAN'+String(s.v).padStart(4,'0');return}
  const invalid='% Chưa hỗ trợ lệnh hoặc giá trị trong chế độ này. Gõ ? để xem gợi ý.'
  const before=config(s)
  if(s.mode==='global'){
   if(/^hostname [a-z][a-z0-9-]{0,29}$/.test(c))s.hostname=line.split(' ')[1]
   else if(c==='spanning-tree mode rapid-pvst')s.rapid=true
   else if(m=c.match(/^spanning-tree vlan 10 priority (\d+)$/)){
    if(+m[1]>61440||+m[1]%4096!==0)return '% Priority phải từ 0 đến 61440, bước 4096.'
    s.priority=+m[1]
   }
   else if(c==='ip routing')s.routing=true
   else if(m=c.match(/^monitor session 1 source interface gi0\/([123])(?: (both|rx|tx))?$/)){
    if('Gi0/'+m[1]===s.dest)return '% Cổng nguồn phải khác cổng đích.'
    s.src='Gi0/'+m[1]+' '+(m[2]||'both')
   }else if(m=c.match(/^monitor session 1 destination interface gi0\/([123])$/)){
    if(s.src.startsWith('Gi0/'+m[1]+' '))return '% Cổng đích phải khác cổng nguồn.'
    s.dest='Gi0/'+m[1]
   }else return invalid
  }else if(s.mode==='vlan'&&/^name [a-z0-9_-]{1,32}$/.test(c))s.vlans[s.v]=line.slice(5)
  else if(s.mode==='svi'){
   if(c==='no shutdown')s.up=true
   else if(c==='shutdown')s.up=false
   else if((m=c.match(/^ip address 192\.0\.2\.(\d+) 255\.255\.255\.0$/))&&+m[1]>0&&+m[1]<255)s.ip=c.slice(11)
   else if((m=c.match(/^standby 1 ip 192\.0\.2\.(\d+)$/))&&+m[1]>0&&+m[1]<255)s.vip=c.slice(13)
   else if((m=c.match(/^standby 1 priority (\d+)$/))&&+m[1]>0&&+m[1]<256)s.hpri=+m[1]
   else if(c==='standby 1 preempt')s.preempt=true
   else return invalid
  }else if(['port','multi'].includes(s.mode)){
   let prop
   if(m=c.match(/^switchport mode (access|trunk)$/))prop={mode:m[1]}
   else if(m=c.match(/^switchport (access|voice) vlan (\d+)$/)){
    if(!s.vlans[+m[2]])return '% Cần tạo VLAN này trong bài mô phỏng.'
    prop={[m[1]]:+m[2]}
   }else if(m=c.match(/^switchport trunk allowed vlan (\d+(?:,\d+){0,10})$/)){
    const list=Array.from(new Set(m[1].split(',').map(Number))).sort((a,b)=>a-b)
    if(list.some(v=>v<1||v>4094))return invalid
    prop={allowed:list.join(',')}
   }else if(c==='spanning-tree portfast')prop={fast:true}
   else if(c==='spanning-tree bpduguard enable')prop={guard:true}
   else if(m=c.match(/^channel-group 1 mode (active|passive)$/))prop={group:m[1]}
   else if(c==='switchport port-security')prop={security:true}
   else if((m=c.match(/^switchport port-security maximum (\d+)$/))&&+m[1]>0&&+m[1]<133)prop={max:+m[1]}
   else if(c==='switchport port-security mac-address sticky')prop={sticky:true}
   else if(m=c.match(/^switchport port-security violation (protect|restrict|shutdown)$/))prop={violation:m[1]}
   else return invalid
   for(const i of s.ports)Object.assign(s.p[i],prop)
  }else return invalid
  if(before!==config(s))s.seen=false
 }
 on('load-cli',()=>emit('cli-list',units.map(v=>v.slice(0,5))))
 on('cli-open',id=>{
  const l=units.find(x=>x[0]===id)
  if(!l)return go('labs')
  const [,n,t,lesson,task,checks,,,check,net]=l
  const s=factory(id)
  view(emit('lab-head',t,n,lesson,'Cisco CLI')+
   `<div class="two-lab"><article class="panel pad content"><h2>Nhiệm vụ</h2><p>${esc(task)}</p><div class="pathviz">${esc(net)}</div>
    <div id="checklist" aria-live="polite"></div>
    <details class="tocblock"><summary>Xem chuỗi lệnh gợi ý</summary><pre>${solution(l).map(esc).join('\n')}</pre></details>
    <p class="smalltext">Mô phỏng tập lệnh rút gọn, mỗi bài có cấu hình ban đầu riêng. Gõ lệnh từng dòng. Mô hình đặt lại khi rời bài.</p>${link('tools/ccna/'+emit('lab-for',lesson),'Mở CCNA Simulator','external-link','textlink')}</article>
   <section class="editor"><div class="rowtitle"><b>${icon('terminal')} SW1 · Console</b>${cmd('reset-cli','Làm lại','rotate-ccw','textlink')}</div>
    <div class="cliwrap"><pre id="log" role="log">NetStudy · CLI mô phỏng tại chỗ\nGõ ? để xem các lệnh ở chế độ hiện tại.\n</pre>
     <form id="console"><span id="prompt"></span><input id="cline" aria-label="Nhập lệnh" spellcheck="false" autocomplete="off" autocapitalize="off" maxlength="160"><button type="submit" class="btn small ghost">Enter</button></form></div>
    <div class="rowtitle"><small>↑ ↓ Lịch sử · Ctrl + Z kết thúc cấu hình</small>${cmd('clihelp','Trợ giúp','circle-help','textlink')}</div>
   </section></div>`)
  const log=$('#log'),input=$('#cline'),history=[]
  let pos=0,solved=false
  const paint=()=>{
   $('#prompt').textContent=prompt(s)
   const ok=check(s),pass=ok.every(Boolean)
   if(pass&&!solved){
    state.passed['cli-'+id]=true;save()
    toast('Đã hoàn thành '+t)
   }
   solved=pass
   $('#checklist').innerHTML=`<h3>${pass?'Hoàn thành':ok.filter(Boolean).length+' / '+ok.length+' bước'}</h3>`+checks.map((t,i)=>`<div class="hint ${ok[i]?'green':''}">${icon(ok[i]?'circle-check':'circle-help',17)}<span>${esc(t)}</span></div>`).join('')
  }
  const send=line=>{
   line=line.trim()
   if(!line)return
   history.push(line);pos=history.length
   const p=prompt(s),out=run(s,line,l)
   log.textContent=(log.textContent+p+line+'\n'+(out?out+'\n':'')).slice(-22000)
   paint();input.value='';input.focus();log.scrollTop=log.scrollHeight
  }
  $('#console').onsubmit=e=>{e.preventDefault();send(input.value)}
  input.onkeydown=e=>{
   if(e.key==='ArrowUp'||e.key==='ArrowDown'){
    e.preventDefault();pos=Math.max(0,Math.min(history.length,pos+(e.key==='ArrowUp'?-1:1)))
    input.value=history[pos]||''
   }
   if(e.ctrlKey&&e.key.toLowerCase()==='z'&&!input.value){e.preventDefault();send('end')}
  }
  on('clihelp',()=>send('?'));on('reset-cli',()=>emit('cli-open',id))
  paint()
 })

import {link,on,data} from './core.js'


 const practice={
  noc:'interactive/dashboard',nms:'interactive/dashboard',rca:'interactive/dashboard',kpi:'interactive/dashboard',alarm:'interactive/dashboard',
  root:'interactive/stp',rstp:'terminal/rapid',guards:'terminal/edge',lacp:'terminal/bundle',
  hsrp:'terminal/gateway',track:'interactive/fail',address:'interactive/ip',subnet:'interactive/ip',vlsm:'interactive/plan',
  vlan:'terminal/voice',roas:'terminal/svi',counter:'interactive/rate',span:'terminal/mirror',pcap:'interactive/trace',tcp:'interactive/trace',
  sla:'interactive/sla',acl:'interactive/policy',wildcard:'interactive/policy',portsec:'terminal/secure',
  states:'terminal/persist',python:'playground',api:'interactive/rest',json:'interactive/rest'
 }
 const labs={
  oamp:'router-basics',agent:'snmp-v2c-traps',fcaps:'config-archive',noc:'fix-the-office',
  loop:'storm-control',root:'stp-root-bridge',rstp:'stp-root-bridge',guards:'stp-portfast-bpduguard',
  lacp:'etherchannel-lacp',campus:'etherchannel-troubleshoot',firsthop:'floating-static',hsrp:'hsrp-basic',vrrp:'vrrp-basic',
  track:'hsrp-troubleshoot',cross:'glbp-load-balancing',address:'subnetting-hosts',subnet:'subnetting-hosts',vlsm:'subnetting-hosts',
  vlan:'vlans-basic',roas:'router-on-a-stick',snmp:'snmp-v2c-traps',snmpv3:'snmpv3-secure',sampling:'qos-marking',
  span:'capture-the-fault',pcap:'capture-the-fault',tcp:'tcp-handshake',nms:'snmpv3-secure',rca:'syslog-read',kpi:'qos-congestion',
  sla:'qos-shaping',planes:'switch-management',depth:'dhcp-snooping',ssh:'ssh-remote-access',portsec:'port-security',
  l2trust:'dynamic-arp-inspection',acl:'acl-standard',wildcard:'acl-extended',zones:'acl-established',
  aaa:'aaa-tacacs',radius:'aaa-radius-troubleshoot',states:'reload-startup-config',backup:'config-backup',ssot:'config-archive',
  recovery:'config-replace-rollback',ansible:'ansible-playbook',sdn:'netconf-yang',api:'restconf-api',json:'restconf-api'
 }
 on('lab-for',l=>labs[l]||'')
 on('lesson-extras',l=>{
  const list=[]
  if(practice[l.id])list.push(link('labs/'+practice[l.id],practice[l.id].startsWith('interactive')?'Thử mô phỏng':practice[l.id]==='playground'?'Python tự do':'Luyện lệnh CLI','square-terminal','btn full'))
  if(data.status.addons.ccna&&labs[l.id])list.push(link('tools/ccna/'+labs[l.id],'Lab CCNA Simulator','network','btn full'))
  if(data.status.addons.learnpack)list.push(link('tools/learnpack/'+l.id,'Học trong LearnPack','book-open','btn full'))
  return list.join('')
 })
 on('lab-catalog',(slug,part)=>{
  if(part==='ccna')return Object.values(labs).includes(slug)?'#/labs/'+slug:slug==='exam'?'#/exam':slug==='sandbox'?'#/':'#/labs'
  if(part==='learnpack')return '#/co3151'+(slug&&Object.hasOwn(data.l,slug)?'/l/'+slug:'')
  if(part==='quizdown'&&Number.isInteger(+slug)&&+slug>=1&&+slug<=9)return '&ch='+(+slug)
  return ''
 })

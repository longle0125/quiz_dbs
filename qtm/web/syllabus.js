import {$,esc,link,cmd,on,data,sourceLabel,pdf,refs} from './core.js'


 const items=[
  ['Network Management · Principles and Practice','Mani Subramanian','Slide 0 và đề cương [1]','Có bản thứ 2, © 2010. Đề cương ghi 2012.','man'],
  ['Computer Networks','Andrew S. Tanenbaum, David J. Wetherall','Slide 0','Có bản thứ 5.','tan'],
  ['CCNA 200-301 Official Cert Guide','Wendell Odom','Slide 0 và đề cương [4]','Có tập 1 và 2, © 2020. Đề cương ghi 2023.','cc1','cc2'],
  ['Automating Network Administration with Python','Michael Bridgen, theo tên ghi trên slide','Slide 0','Chưa có đúng đầu sách. Tệp của Syed Asif là sách khác, được dùng để đọc bổ sung.','py'],
  ['Computer Networking · A Top-Down Approach','Jim Kurose, Keith Ross','Đề cương [2]','Thiếu ấn bản quốc tế thứ 9, 2025.'],
  ['The Practice of System and Network Administration','Thomas A. Limoncelli, Christina J. Hogan, Strata R. Chalup','Đề cương [3]','Thiếu tập 1, bản thứ 3, 2016.'],
  ['Network Programmability and Automation','Jason Edelman, Scott S. Lowe, Matt Oswalt','Đề cương [5]','Chưa có tệp của các tác giả này.']
 ]
 on('source-matrix',()=>`<h3>Đối chiếu tài liệu với thư mục slides</h3>
  <p>Slide giới thiệu liệt kê bốn đầu sách. Thư mục có ba đầu sách trùng tên, trong đó CCNA có hai tập. Sách Python hiện có là tài liệu bổ sung. Đề cương có thêm các đầu sách khác.</p>
  <div class="refs">${cmd('slide:0:5','Slide 0 · tr. 5','eye','btn tint small')}${cmd('slide:sy:2','Đề cương · tr. 2','eye','btn tint small')}</div>
  <div class="bibliography">${items.map(([title,author,source,desc,...keys])=>{
    const files=keys.filter(k=>data.status.pdfs.includes(k))
    return `<div class="bookrow"><div class="tiny ${files.length&&files[0]!=='py'?'green':''}">${esc(source)}</div>
    <b>${esc(title)}</b><p class="smalltext">${esc(author)}</p>
    <p>${keys.length&&!files.length?'Không thấy tệp trong thư mục hiện tại.':esc(desc)}</p>
    ${files.length?`<div class="refs">${files.map(k=>pdf(k,1,k==='py'?'Bản bổ sung · Syed Asif':esc(sourceLabel(k)))).join('')}</div>`:''}</div>`
  }).join('')}</div>
  <h3>Công cụ nhắc ở slide 0</h3><p>Cisco IOS, SNMP, NetFlow, Wireshark, Python, Netmiko và Ansible. Website có bài học và dữ liệu giả lập. Các lab Cisco và bản ghi gói tin chỉ dùng cho thực hành tại máy.</p>
  <div class="actions">${link('labs/cli','Cisco CLI','terminal','btn small')}${link('labs/interactive/trace','Đọc TCP','activity','btn small')}${link('labs/python','Python','code-xml','btn small')}${link('tools/ccna/ansible-playbook','Lab Ansible','network','btn small')}</div>`)

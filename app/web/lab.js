import {subjectAPI,$,$$,icon,esc,norm,act,screens,hooks,main,state,save,toast,head,action,dialog,confirmBox,smallBtn,refs,lab,ts,difficulty,go,pad,empty,bookMark,noteBtn} from './core.js';
import {bank,topic,bankSuffix,matches,markSQL} from './sql-bank.js';
import {papers,mockHead,mockContext,setupMock,review} from './sql-exam.js';

let active=null;
hooks.sql=()=>{clearInterval(active?.timer);if(active?.editor)active.editor.toTextArea();active=null};
const samples={
 school:"SELECT *\nFROM SinhVien\nORDER BY MaSV;",
 shop:"SELECT *\nFROM DonHang\nORDER BY Ngay, MaDon;",
 retake:"SELECT *\nFROM Thi\nORDER BY MaHV, MaMon, Lan;",
 company:"SELECT *\nFROM NhanVien\nORDER BY MaNV;"
};
function table(data){
 if(!data.columns.length)return `<p class="notice">Câu lệnh đã thực hiện. Số dòng tác động trực tiếp là ${Number(data.changes)||0}.</p>`;
 return `<div class="scroll-table"><table><thead><tr>${data.columns.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead>
 <tbody>${data.rows.map(r=>'<tr>'+r.map(v=>`<td>${v===null?'<i class="null">NULL</i>':esc(v)}</td>`).join('')+'</tr>').join('')}</tbody></table></div>
 <div class="row-qty">${data.rows.length} dòng · ${data.columns.length} cột</div>`;
}
function taskList(t){
 const d=dialog(`<div class="modal-top"><h2>Chọn bài SQL</h2>${smallBtn('close','Đóng','x')}</div>
 <div class="modal-body"><label class="text-search">${icon('search',17)}<input type="search" placeholder="Tìm bài SQL…" aria-label="Tìm bài SQL" autofocus></label>
 <div id="task-list"></div></div>`,'task-modal');
 const input=$('input',d);
 function show(){
   const match=norm(input.value);
   $('#task-list',d).innerHTML=Object.entries(lab.sets).map(([id,s])=>{
      const tasks=lab.tasks.filter(q=>q.db===id&&norm(q.title+' '+q.prompt+' '+q.id).includes(match));
      if(!tasks.length)return '';
      return `<h3>${s.name}</h3>`+tasks.map(q=>`<a href="#sql/${q.id}" class="task-link ${q.id===t.id?'active':''}">
         <span class="task-num">${q.id.toUpperCase()}</span><strong>${q.title}</strong><small>${difficulty[q.level]}</small>
         ${icon(state.passed[q.id]?'circle-check':'chevron-right',17,state.passed[q.id]?'passed':'')}</a>`).join('');
   }).join('')||empty('search','Không có bài phù hợp');
 }
 input.oninput=show;show();
}
function schema(set){
 return set.tables.map(t=>`<details class="db-table"><summary>${icon('table-2',16)}<strong>${t.name}</strong><small>${t.rows.length} dòng</small>${icon('chevron-down',15)}</summary>
 <div class="table-preview">${table(t)}</div></details><div class="colnames">${t.columns.map(x=>esc(x)).join(' · ')}</div>`).join('');
}
function showDataset(set){
 const d=dialog(`<div class="modal-top"><h2>${set.name}</h2>${smallBtn('close','Đóng','x')}</div>
 <div class="modal-body flow"><pre class="code">${esc(set.ddl)}</pre>
 ${set.tables.map(t=>`<section><h3>${t.name}</h3>${table(t)}</section>`).join('')}</div>`,'data-modal');
}
function dataset(t,i=0){
 const set=lab.sets[t.db];
 return i?{...set,tables:set.otherTables[i-1],name:set.name+' · Bộ '+(i+1)}:set;
}
const caseName=n=>Number(n)===0?'Bộ mẫu':'Bộ '+(Number(n)+1);
async function query(id,code,check,variant=0){
 const r=await fetch(subjectAPI+'/sql',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({id,code,check,variant}),signal:AbortSignal.timeout(25000)});
 if(!r.ok&&r.status!==400)throw Error('SQL server unavailable');
 return r.json();
}
function failures(data,t){
 const f=data.failure;
 if(!f)return '';
 const diff=(side,label)=>side?.count?`<h4>${label} ${side.count} dòng${side.count>4?' · hiện 4 dòng đầu':''}</h4>${table(side)}`:'';
 return `<section class="sql-failcase">
  <div class="block-head"><b>${caseName(f.variant)} · ${esc(f.message)}</b>
   ${f.variant&&f.result?action('test-case','Thử bộ này','play',f.variant,'btn sm'):''}</div>
   ${diff(f.missing,'Thiếu')}${diff(f.extra,'Thừa')}
   ${f.variant&&f.result?`<details class="expected"><summary>So sánh kết quả trên bộ ${f.variant+1}</summary>
      <h4>Bài của bạn</h4>${table(f.result)}<h4>Mong đợi</h4>${table(f.expected)}</details>`:''}
   <details class="expected"><summary>Điểm dễ nhầm</summary><p>${esc(t.trap||t.hint)}</p></details>
  </section>`;
}
function tests(data,t){
 const n=data.tests.filter(x=>x.ok).length;
 return `<div class="test-summary ${data.passed?'ok':'bad'}"><b>${icon(data.passed?'circle-check':'circle-alert',18)} ${data.passed?'Đạt tất cả kiểm thử':'Cần điều chỉnh'}</b><strong>${n}/${data.tests.length}</strong></div>
   <div class="test-list">${data.tests.map((x,i)=>`<span class="badge ${x.ok?'correct':'incorrect'}" title="${esc(x.message)}">${icon(x.ok?'check':'x',13)}${caseName(i)}</span>`).join('')}</div>
   ${data.passed?`<p class="caption">${esc(t.trap||'')}</p>`:failures(data,t)}`;
}
async function execute(check){
 const current=active;if(!current||current.busy)return;
 const {t,free,editor,mock}=current,code=editor?editor.getValue():$('#sql-text').value;
 if(mock&&(mock.run.locked||Date.now()>=mock.run.deadline))return;
 if(mock||free)check=false;
 if(check&&current.variant)changeCase(0);
 const out=$('#sql-out');
 const buttons=$$('.run-actions button,#sql-case');buttons.forEach(b=>b.disabled=true);
 current.busy=true;out.innerHTML='<div class="loading">Đang chạy SQLite…</div>';
 try{
   const data=await query(t.id,code,check,current.variant);
   if(active!==current)return;
   if(check&&code.trim())markSQL(t.id,!!data.passed);
   if(data.error){
     let extra='';
     if(/no such column/.test(data.error))extra='Kiểm tra tên cột và bí danh ở phần dữ liệu.';
     if(/no such table/.test(data.error))extra='Kiểm tra tên bảng hoặc cơ sở dữ liệu đang chọn.';
     if(/syntax error/.test(data.error))extra='Kiểm tra dấu phẩy, dấu nháy và cú pháp SQLite.';
     if(/ambiguous/.test(data.error))extra='Có nhiều bảng chứa cột cùng tên. Hãy thêm bí danh bảng.';
     if(/one statement/.test(data.error))extra='Bài chấm chỉ nhận một câu lệnh. Dùng chế độ tự do nếu cần chạy nhiều lệnh.';
     out.innerHTML=`<div class="sql-error"><b>${icon('circle-alert',18)} Chưa chạy được</b><code>${esc(data.error)}</code><p>${extra}</p></div>`;
   }else{
     if(data.passed&&!free){
       $('#passed-state').innerHTML='<span class="badge correct">Đã đạt</span>';
       $('#sql-progress').textContent=progressLabel();
     }
     const label=current.variant?`bộ ${current.variant+1}`:'bộ mẫu';
     out.innerHTML=(check?tests(data,t):'')+ (data.notice?`<p class="notice">${esc(data.notice)}</p>`:'')+
        `<h4>${!free&&t.mode!=='select'?'Sau khi thực thi':'Kết quả'} trên ${label}</h4>${table(data.result)}`+
        (data.expected&&!data.passed?`<details class="expected" open><summary>Kết quả mong đợi trên bộ mẫu</summary>${table(data.expected)}</details>`:'');
   }
   if(innerWidth<=820)out.scrollIntoView({block:'start'});
 }catch{
   if(active===current)out.innerHTML='<p class="notice red">Không kết nối được máy chủ SQL. Hãy kiểm tra cửa sổ Zstudy rồi chạy lại.</p>';
 }finally{
   if(!mock?.run.locked)buttons.forEach(b=>b.disabled=false);
   current.busy=false;
 }
}
function changeCase(n){
 const {t}=active;
 active.variant=n;
 const set=dataset(t,n);
 $('#sql-case').value=n;
 $('#sql-schema').innerHTML=schema(set);
 $('#sql-data-title').textContent=set.name;
 $('#sql-out').innerHTML=`<p class="caption">Đã chọn ${caseName(n).toLowerCase()}. Chạy thử để xem kết quả.</p>`;
}
const progressLabel=()=>lab.tasks.filter(q=>state.passed[q.id]).length+'/'+lab.tasks.length+' bài đã đạt';

screens.sql=(id,part)=>{
 if(!id)return bank();
 if(id==='exams')return papers();
 if(id==='review')return review(part);
 const mock=id==='mock'?mockContext(part):null;
 if(id==='mock'&&!mock)return papers();
 const free=id.startsWith('free-')&&Object.hasOwn(lab.sets,id.slice(5));
 const t=mock?.task||(free?{id,db:id.slice(5),title:'Soạn truy vấn tự do'}:ts.get(id));
 if(!t)return bank();
 const set=lab.sets[t.db],variants=set.variants||4;
 const subset=matches(),list=subset.includes(t)?subset:lab.tasks,index=list.indexOf(t),suffix=bankSuffix();
 const starter=free?samples[t.db]:'';
 if(!free&&!mock){state.lastSql=t.id;save()}
 const switchLink=free?'#sql/'+(ts.get(state.lastSql)?.id||'s01'):'#sql/free-'+t.db;
 const current={t,free,mock,editor:null,busy:false,variant:0};active=current;
 const nav=(inc,name,ic)=>!list[index+inc]?'<span></span>':`<a href="#sql/${list[index+inc].id}${esc(suffix)}" class="icon-btn" aria-label="${name}">${icon(ic)}</a>`;
 const header=mock?mockHead(mock):
   head('Phòng SQL',`<a href="#sql${esc(suffix)}">${icon('arrow-left',14)} ${suffix?'Về danh sách đã lọc':'Tất cả '+lab.tasks.length+' bài SQL'}</a>`,
   `<div class="actions"><a href="${switchLink}" class="btn">${icon(free?'list-checks':'square-terminal',17)}${free?'Quay lại bài tập':'Viết tự do'}</a>${action('choose-task','Chọn bài','list',t.id,'btn primary')}</div>`);
 main(header+`
 <div class="sql-layout"><aside class="flow sql-side">
  <section class="panel padded task-box">
   <div class="block-head">${free?'<span class="badge">Tự do</span>':`<div class="group"><span class="badge">${mock?'Bài '+(mock.run.pos+1)+'/5':t.id.toUpperCase()}</span><small>${difficulty[t.level]}</small></div>`}
    ${mock?'<small>2 điểm</small>':`<div class="group"><span id="passed-state">${state.passed[t.id]?'<span class="badge correct">Đã đạt</span>':''}</span>${free?'':noteBtn(t.id)+bookMark(t.id)}</div>`}</div>
   <h2>${esc(t.title)}</h2>
   ${free?`<p>Chạy tối đa 10 câu lệnh trong một lượt. Nếu tạo hoặc sửa dữ liệu, thêm SELECT cuối để xem kết quả.</p><label class="field"><span>Chọn CSDL</span><select id="free-db">${Object.entries(lab.sets).map(([k,v])=>`<option value="${k}" ${t.db===k?'selected':''}>${esc(v.name)}</option>`).join('')}</select></label>`:`
     <p>${esc(t.prompt)}</p>
     ${mock?`<p class="caption">Chạy thử trên bộ mẫu. Chấm cả đề khi nộp bài.</p>`:`
      <div class="task-tools">${action('hint','Gợi ý','lightbulb',t.id,'inline')}${action('solution','Lời giải','eye',t.id,'inline')}</div>
      ${refs(t.source)}
      <div class="block-head task-pager">${nav(-1,'Bài SQL trước','chevron-left')}<small id="sql-progress">${progressLabel()}</small>${nav(1,'Bài SQL tiếp theo','chevron-right')}</div>`}`}
  </section>
  <section class="panel padded schema-box"><div class="block-head"><h3 id="sql-data-title">${esc(set.name)}</h3>${smallBtn('dataset','Xem dữ liệu và DDL','maximize-2')}</div>
   <p class="caption">Chọn tên bảng để xem dữ liệu.</p><div id="sql-schema">${schema(set)}</div></section>
 </aside>
 <div class="flow code-side">
   <section class="panel editor-panel">
   <div class="editor-head"><span>${icon('code-xml',17)} ${free?'scratch':mock?'bai-'+(mock.run.pos+1):t.id}.sql</span><span>SQLite ${smallBtn('reset-code','Đặt lại mã','rotate-ccw')}</span></div>
   <div class="editor"><textarea id="sql-text" aria-label="Mã SQL" spellcheck="false" placeholder="Nhập lệnh SQL tại đây…"></textarea></div>
   <div class="run-actions">
    ${!mock&&set.otherTables?`<select id="sql-case" aria-label="Bộ dữ liệu chạy thử">${Array.from({length:variants},(_,i)=>`<option value="${i}">${caseName(i)}</option>`).join('')}</select>`:''}
    ${action('dataset','Dữ liệu','database','','btn sql-show-data')}
    ${action('run','Chạy thử','play','','btn')}${free?'':mock?(mock.run.pos===4?action('sql-submit','Nộp bài','send','','btn primary'):action('sql-jump','Bài sau','arrow-right',mock.run.pos+1,'btn primary')):action('grade','Chấm bài','circle-check','','btn primary')}</div>
   </section>
   <div class="shortcuts"><span><kbd>Ctrl Enter</kbd> Chạy thử</span>${free||mock?'':'<span><kbd>Shift Enter</kbd> Chấm bài</span>'}<span>Lưu tự động</span></div>
   <section class="panel padded output-panel"><h3>${icon('table-2',17)} Kết quả</h3><div id="sql-out" aria-live="polite">${empty('square-terminal','Sẵn sàng chạy',free?'Kết quả của câu lệnh cuối sẽ hiện ở đây.':mock?'Bài thi được lưu tự động.':`Chạy thử trên bộ đã chọn hoặc chấm bài với ${variants} bộ dữ liệu.`)}</div></section>
   ${mock?'':`<div class="sql-note">${icon('info',16)}<div>Mỗi lượt chạy bắt đầu từ dữ liệu gốc. ${free?'':'Mỗi bài nhận một câu lệnh SQLite. '}Để ôn thủ tục, hàm và trigger SQL Server, <a href="#practice?type=write&ch=4&q=T-SQL">luyện viết T-SQL</a>.</div></div>`}
 </div></div>`);
 const area=$('#sql-text');
 area.value=mock?(mock.run.answers[t.id]||''):(state.drafts[t.id]??starter);
 const persist=value=>{
  if(mock){
    if(mock.run.locked||Date.now()>=mock.run.deadline)return;
    mock.run.answers[t.id]=value;
  }else state.drafts[t.id]=value;
  save();
 };
 if(window.CodeMirror){
    const editor=CodeMirror.fromTextArea(area,{mode:'text/x-sqlite',theme:'default',lineNumbers:true,lineWrapping:true,tabSize:2,indentUnit:2,
        screenReaderLabel:'Mã SQL',extraKeys:{'Ctrl-Enter':()=>execute(false),'Cmd-Enter':()=>execute(false),'Shift-Enter':()=>execute(!free&&!mock),Tab:cm=>cm.replaceSelection('  ')}});
    editor.setSize('100%',268);editor.on('change',()=>persist(editor.getValue()));current.editor=editor;
    document.fonts.ready.then(()=>{if(active===current)editor.refresh()});
 }else{
    area.oninput=()=>persist(area.value);
    area.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey||e.shiftKey)){e.preventDefault();execute(e.shiftKey&&!free&&!mock)}};
 }
 if(free)$('#free-db').onchange=e=>go('sql/free-'+e.target.value);
 if($('#sql-case'))$('#sql-case').onchange=e=>changeCase(Number(e.target.value));
 act['test-case']=(_,i)=>{changeCase(Number(i));execute(false)};
 act['choose-task']=()=>taskList(t);
 act.dataset=()=>showDataset(dataset(t,current.variant));
 act.hint=()=>dialog(`<div class="modal-top"><h2>Gợi ý · ${esc(topic(t))}</h2>${smallBtn('close','Đóng','x')}</div><div class="modal-body flow"><p>${esc(t.hint)}</p>${refs(t.source)}</div>`,'mini-modal');
 act.solution=()=>dialog(`<div class="modal-top"><h2>Một cách giải</h2>${smallBtn('close','Đóng','x')}</div><div class="modal-body flow"><p>${esc(t.hint)}</p><pre class="code">${esc(t.solution)}</pre>${t.trap?`<h3>Điểm dễ nhầm</h3><p>${esc(t.trap)}</p>`:''}${refs(t.source)}<p class="caption">Bạn có thể viết cách khác nếu kết quả và các ràng buộc vẫn đúng.</p></div>`);
 act['reset-code']=()=>confirmBox('Đặt lại mã SQL?','Nội dung đang soạn của bài này sẽ được thay bằng mã ban đầu.','Đặt lại',()=>{if(current.editor)current.editor.setValue(starter);else{area.value=starter;persist(starter)}});
 act.run=()=>execute(false);
 act.grade=()=>execute(true);
 if(mock)setupMock(current,query);
};

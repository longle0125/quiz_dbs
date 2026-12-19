import {subjectAPI,$,$$,icon,esc,norm,act,screens,hooks,main,state,save,toast,head,action,dialog,confirmBox,smallBtn,refs,lab,ts,difficulty,go,pad,empty,bookMark,noteBtn} from './core.js';
let active=null;
hooks.sql=()=>{if(active?.editor)active.editor.toTextArea();active=null};
const samples={
 school:"SELECT *\nFROM SinhVien\nORDER BY MaSV;",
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
async function execute(check){
 const current=active;if(!current||current.busy)return;
 const {t,free,editor}=current,code=editor?editor.getValue():$('#sql-text').value;
 const out=$('#sql-out');
 const buttons=$$('.run-actions button');buttons.forEach(b=>b.disabled=true);
 current.busy=true;out.innerHTML='<div class="loading">Đang chạy SQLite…</div>';
 try{
   const r=await fetch(subjectAPI+'/sql',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:t.id,code,check})});
   const data=await r.json();
   if(active!==current)return;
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
       state.passed[t.id]=Date.now();save();
       $('#passed-state').innerHTML='<span class="badge correct">Đã đạt</span>';
       $('#sql-progress').textContent=lab.tasks.filter(q=>state.passed[q.id]).length+'/'+lab.tasks.length+' bài đã đạt';
     }
     const score=check?`<div class="test-summary ${data.passed?'ok':'bad'}"><b>${icon(data.passed?'circle-check':'circle-alert',18)} ${data.passed?'Đạt tất cả kiểm thử':'Cần điều chỉnh'}</b><strong>${data.tests.filter(x=>x.ok).length}/${data.tests.length}</strong></div>
      <div class="test-list">${data.tests.map((x,i)=>`<span class="badge ${x.ok?'correct':'incorrect'}" title="${esc(x.message)}">${icon(x.ok?'check':'x',13)}${i?'Bộ '+(i+1):'Bộ mẫu'}</span>`).join('')}</div>
      ${data.passed?'':`<p class="caption">${esc(data.tests.find(x=>!x.ok).message)} Bộ kiểm thử có thể có dữ liệu trống, đồng hạng hoặc NULL.</p>`}`:'';
     out.innerHTML=score+`<h4>${!free&&t.mode!=='select'?'Sau khi thực thi':'Kết quả trên bộ mẫu'}</h4>${table(data.result)}`+
        (data.expected&&!data.passed?`<details class="expected" open><summary>Kết quả mong đợi trên bộ mẫu</summary>${table(data.expected)}</details>`:'');
   }
   if(innerWidth<=820)out.scrollIntoView({block:'nearest'});
 }catch(err){
   if(active===current)out.innerHTML='<p class="notice red">Không kết nối được máy chủ SQL. Hãy kiểm tra cửa sổ Zstudy rồi chạy lại.</p>';
 }finally{buttons.forEach(b=>b.disabled=false);current.busy=false}
}

screens.sql=id=>{
 const selected=id||state.lastSql||'s01',free=['free-school','free-company'].includes(selected);
 const t=free?{id:selected,db:selected.slice(5),title:'Soạn truy vấn tự do'}:ts.get(selected)||lab.tasks[0];
 const set=lab.sets[t.db],index=lab.tasks.indexOf(t);
 const starter=free?samples[t.db]:'';
 if(!free){state.lastSql=t.id;save()}
 const switchLink=free?'#sql/'+(state.lastSql||'s01'):'#sql/free-'+t.db;
 const current={t,free,editor:null,busy:false};active=current;
 main(head('Phòng SQL','Chạy SQLite trên máy. Mỗi lượt bắt đầu với dữ liệu mẫu ban đầu.',`<div class="actions"><a href="${switchLink}" class="btn">${icon(free?'list-checks':'square-terminal',17)}${free?'Quay lại bài tập':'Chế độ tự do'}</a>${action('choose-task','Chọn bài','list',t.id,'btn primary')}</div>`)+`
 <div class="sql-layout"><aside class="flow sql-side">
  <section class="panel padded task-box">
   <div class="block-head">${free?'<span class="badge">Tự do</span>':`<div class="group"><span class="badge">${t.id.toUpperCase()}</span><small>${difficulty[t.level]}</small></div>`}
    <div class="group"><span id="passed-state">${state.passed[t.id]?'<span class="badge correct">Đã đạt</span>':''}</span>${free?'':noteBtn(t.id)+bookMark(t.id)}</div></div>
   <h2>${t.title}</h2>
   ${free?`<p>Chạy tối đa 10 câu lệnh trong một lượt. Nếu tạo hoặc sửa dữ liệu, thêm SELECT cuối để xem kết quả.</p><label class="field"><span>Chọn CSDL</span><select id="free-db">${Object.entries(lab.sets).map(([k,v])=>`<option value="${k}" ${t.db===k?'selected':''}>${v.name}</option>`).join('')}</select></label>`:`
     <p>${esc(t.prompt)}</p>
     <div class="task-tools">${action('hint','Gợi ý','lightbulb',t.id,'inline')}${action('solution','Lời giải','eye',t.id,'inline')}</div>
     ${refs(t.source)}
     <div class="block-head task-pager">${index===0?'<span></span>':`<a href="#sql/${lab.tasks[index-1].id}" class="icon-btn" aria-label="Bài SQL trước">${icon('chevron-left')}</a>`}<small id="sql-progress">${lab.tasks.filter(q=>state.passed[q.id]).length}/${lab.tasks.length} bài đã đạt</small>${index===lab.tasks.length-1?'<span></span>':`<a href="#sql/${lab.tasks[index+1].id}" class="icon-btn" aria-label="Bài SQL tiếp theo">${icon('chevron-right')}</a>`}</div>`}
  </section>
  <section class="panel padded schema-box"><div class="block-head"><h3>${set.name}</h3>${smallBtn('dataset','Xem dữ liệu và DDL','maximize-2')}</div>
   <p class="caption">Chọn tên bảng để xem dữ liệu.</p>${schema(set)}</section>
 </aside>
 <div class="flow code-side">
   <section class="panel editor-panel">
   <div class="editor-head"><span>${icon('code-xml',17)} ${free?'scratch':t.id}.sql</span><span>SQLite ${smallBtn('reset-code','Đặt lại mã','rotate-ccw')}</span></div>
   <div class="editor"><textarea id="sql-text" aria-label="Mã SQL" spellcheck="false" placeholder="Nhập lệnh SQL tại đây…"></textarea></div>
   <div class="run-actions">${action('run','Chạy thử','play','','btn')}${free?'':action('grade','Chấm bài','circle-check','','btn primary')}</div>
   </section>
   <div class="shortcuts"><span><kbd>Ctrl Enter</kbd> Chạy thử</span>${free?'':'<span><kbd>Shift Enter</kbd> Chấm bài</span>'}<span>Lưu tự động</span></div>
   <section class="panel padded output-panel"><h3>${icon('table-2',17)} Kết quả</h3><div id="sql-out" aria-live="polite">${empty('square-terminal','Sẵn sàng chạy',free?'Kết quả của câu lệnh cuối sẽ hiện ở đây.':'Chạy thử trên dữ liệu mẫu hoặc chấm bài với 4 bộ dữ liệu.')}</div></section>
   <div class="sql-note">${icon('info',16)}<div>SQLite dùng cú pháp riêng cho trigger. Để ôn thủ tục, hàm và trigger SQL Server, <a href="#practice?type=write&ch=4">luyện viết T-SQL</a>.</div></div>
 </div></div>`);
 const area=$('#sql-text');
 area.value=state.drafts[t.id]??starter;
 const persist=value=>{state.drafts[t.id]=value;save()};
 if(window.CodeMirror){
    const editor=CodeMirror.fromTextArea(area,{mode:'text/x-sqlite',theme:'default',lineNumbers:true,lineWrapping:true,tabSize:2,indentUnit:2,
        screenReaderLabel:'Mã SQL',extraKeys:{'Ctrl-Enter':()=>execute(false),'Cmd-Enter':()=>execute(false),'Shift-Enter':()=>execute(!free),Tab:cm=>cm.replaceSelection('  ')}});
    editor.setSize('100%',268);editor.on('change',()=>persist(editor.getValue()));current.editor=editor;
    document.fonts.ready.then(()=>{if(active===current)editor.refresh()});
 }else{
    area.oninput=()=>persist(area.value);
    area.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey||e.shiftKey)){e.preventDefault();execute(e.shiftKey&&!free)}};
 }
 if(free)$('#free-db').onchange=e=>go('sql/free-'+e.target.value);
 act['choose-task']=()=>taskList(t);
 act.dataset=()=>showDataset(set);
 act.hint=()=>dialog(`<div class="modal-top"><h2>Gợi ý</h2>${smallBtn('close','Đóng','x')}</div><div class="modal-body flow"><p>${esc(t.hint)}</p>${refs(t.source)}</div>`,'mini-modal');
 act.solution=()=>dialog(`<div class="modal-top"><h2>Một cách giải</h2>${smallBtn('close','Đóng','x')}</div><div class="modal-body flow"><p>${esc(t.hint)}</p><pre class="code">${esc(t.solution)}</pre>${refs(t.source)}<p class="caption">Đây là cú pháp SQLite. Bạn có thể viết cách khác nếu kết quả và các ràng buộc vẫn đúng.</p></div>`);
 act['reset-code']=()=>confirmBox('Đặt lại mã SQL?','Nội dung đang soạn của bài này sẽ được thay bằng mã ban đầu.','Đặt lại',()=>{if(current.editor)current.editor.setValue(starter);else{area.value=starter;persist(starter)}});
 act.run=()=>execute(false);
 act.grade=()=>execute(true);
};

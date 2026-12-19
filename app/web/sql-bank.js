import {$,$$,esc,icon,head,params,action,progress,pct,difficulty,main,empty,norm,lab,ts,state,save,act,go} from './core.js';

const topics=lab.topics||{};
const sets=Object.fromEntries(Object.entries(lab.sets).map(([key,set])=>[key,set.name]));
const statuses={new:'Chưa làm',draft:'Đang viết',wrong:'Cần sửa',done:'Đã đạt',saved:'Đã lưu',extended:'Bài bổ sung'};
const failure=id=>state.prefs.sqlFailures?.[id];
const draft=id=>Boolean(state.drafts[id]?.trim());
const status=id=>failure(id)?'wrong':state.passed[id]?'done':draft(id)?'draft':'new';

export function markSQL(id,ok){
 const failed=state.prefs.sqlFailures??={};
 if(ok){state.passed[id]=Date.now();delete failed[id]}
 else failed[id]=Date.now();
 save();
}
export const topic=q=>topics[q.topic]||q.mode.toUpperCase();
export const bankSuffix=()=>{
 const p=params(), clean=new URLSearchParams();
 for(const key of ['q','topic','level','db','status'])if(p.get(key))clean.set(key,p.get(key).slice(0,140));
 return clean.size?'?'+clean:'';
};
export function matches(p=params()){
 const terms=norm(p.get('q')||'').split(' '),filter=p.get('status');
 return lab.tasks.filter(t=>
  ['db','topic','level'].every(key=>!p.get(key)||String(t[key])===p.get(key))&&
  (!filter||(filter==='saved'?state.saved[t.id]:filter==='extended'?t.extended:filter===status(t.id)))&&
  terms.every(w=>norm([t.id,t.title,t.prompt,t.mode,topic(t),sets[t.db]].join(' ')).includes(w)));
}

export function bank(){
 const count=lab.tasks.length,done=lab.tasks.filter(q=>state.passed[q.id]).length;
 const hard=lab.tasks.filter(q=>q.level===3).length,wrong=lab.tasks.filter(q=>failure(q.id)).length;
 const p=params(),run=state.prefs.sqlRun,form=lab.exams?.find(f=>f.id===run?.form);
 const last=ts.get(state.lastSql);
 const next=last&&!state.passed[last.id]?last:lab.tasks.find(t=>failure(t.id)||!state.passed[t.id])||last||lab.tasks[0];
 const select=(field,label,opts)=>`<select name="${field}" aria-label="${label}"><option value="">${label}</option>
  ${Object.entries(opts).map(([id,name])=>`<option value="${id}" ${id===p.get(field)?'selected':''}>${esc(name)}</option>`).join('')}</select>`;
 main(head('Phòng SQL',`${count} bài viết và chạy trực tiếp trên SQLite · ${Object.keys(sets).length} cơ sở dữ liệu`,
   `<div class="actions"><a class="btn" href="#sql/free-${last?.db||'school'}">${icon('square-terminal',17)}Viết tự do</a>
   ${lab.exams?.length?`<a class="btn primary" href="#sql/exams">${icon('timer',17)}${lab.exams.length} đề SQL</a>`:''}</div>`)+`
  <div class="flow sql-bank">
   ${form?`<a class="sql-resume panel" href="#sql/mock/${form.id}">${icon('alarm-clock')}<b>${esc(form.title)}</b>
     <span>${Date.now()>=run.deadline?'Đã hết giờ · Xem kết quả':'Tiếp tục thi'}</span>${icon('arrow-right',17)}</a>`:''}
   <section class="sql-overview panel">
    <div class="sql-total"><div class="block-head"><strong>${done}<small> / ${count} bài đã đạt</small></strong><b>${pct(done,count)}%</b></div>${progress(pct(done,count),'teal')}</div>
    <a class="sql-continue" href="#sql/${next.id}"><span>${icon('circle-play',23)}</span><div><small>${state.lastSql===next.id?'Viết tiếp':'Bài gợi ý'} · ${next.id.toUpperCase()}</small><strong>${esc(next.title)}</strong></div>${icon('arrow-right',18)}</a>
   </section>
   <section class="panel sql-library">
    <div class="sql-quick">
     <a href="#sql?level=3">${icon('flame',16)}${hard} bài nâng cao</a>
     <a href="#sql?topic=division">Phép chia</a><a href="#sql?topic=trigger">Trigger</a>
     ${wrong?`<a href="#sql?status=wrong">${icon('rotate-ccw',15)}Cần sửa (${wrong})</a>`:''}
     <a href="#sql?status=extended">Bài bổ sung</a>
     <a href="#practice?type=write&ch=4&q=T-SQL">Viết T-SQL ${icon('arrow-up-right',15)}</a>
    </div>
    <form id="sql-filter">
     <label class="text-search">${icon('search',17)}<input type="search" name="q" maxlength="140" placeholder="Tìm mã bài, từ khóa…" aria-label="Tìm bài SQL" value="${esc(p.get('q')||'')}"></label>
     ${select('db','Mọi CSDL',sets)}
     ${select('topic','Mọi chủ đề',topics)}
     ${select('level','Mọi độ khó',difficulty.slice(1).reduce((r,x,i)=>({...r,[i+1]:x}),{}))}
     ${select('status','Trạng thái',statuses)}
    </form>
    <div class="sql-count block-head"><b id="sql-count" aria-live="polite"></b><div class="actions"><a class="inline" href="#sql">Đặt lại</a>${action('sql-random','Ngẫu nhiên','shuffle','','btn sm')}</div></div>
    <div id="sql-bank-list"></div>
   </section>
   <p class="caption">Các bài có gợi ý, lời giải và trang tài liệu liên quan. Chọn bộ dữ liệu khác trong trình soạn để kiểm tra các trường hợp biên. Mỗi lượt chạy bắt đầu từ dữ liệu gốc.</p>
  </div>`);
 const filters=$('#sql-filter');
 filters.onsubmit=e=>e.preventDefault();
 function update(){
  const values=new URLSearchParams();
  for(const [k,v] of new FormData(filters))if(v)values.set(k,v);
  const suffix=values.size?'?'+values:'';
  history.replaceState(null,'','#sql'+suffix);
  const selected=matches(values);
  $('#sql-count').textContent=selected.length+' bài'+(values.size?' phù hợp':' luyện tập');
  const random=$('[data-do=sql-random]');random.disabled=!selected.length;
  act['sql-random']=()=>{if(selected.length)go('sql/'+selected[Math.floor(Math.random()*selected.length)].id+suffix)};
  $('#sql-bank-list').innerHTML=Object.entries(sets).map(([key,name])=>{
   const list=selected.filter(q=>q.db===key);
   if(!list.length)return '';
   return `<section><h2>${icon('database',16)}${name}<small>${list.filter(t=>state.passed[t.id]).length} / ${list.length} đạt</small></h2>
    ${list.map(t=>{
       const id=t.id,st=status(id);
       return `<a class="sql-row" href="#sql/${id}${esc(suffix)}">
        <span class="task-num">${id.toUpperCase()}</span>
        <div><strong>${esc(t.title)}${state.saved[id]?icon('bookmark',14):''}</strong><small>${esc(topic(t))}</small></div>
        <span class="sql-level l${t.level}">${difficulty[t.level]}</span>
        <span class="sql-state ${st}">${icon(({done:'circle-check',draft:'pencil',wrong:'circle-alert',new:'circle-dashed'})[st],16)}<span>${statuses[st]}</span></span>
        ${icon('chevron-right',16)}</a>`;
     }).join('')}</section>`;
  }).join('')||empty('search','Không có bài phù hợp','Thử bỏ bớt điều kiện hoặc tìm theo mã bài.','<a class="btn sm" href="#sql">Xem tất cả</a>');
 }
 filters.oninput=update;
 update();
}

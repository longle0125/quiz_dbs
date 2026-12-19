import {$,$$,esc,icon,head,action,main,empty,lab,ts,state,save,act,go,route,redraw,confirmBox,datestr,refs,toast} from './core.js';
import {markSQL} from './sql-bank.js';

const forms=lab.exams||[];
const formById=id=>forms.find(f=>f.id===id);
const completed=()=>state.prefs.sqlHistory||[];
const answered=run=>formById(run.form).ids.filter(id=>run.answers[id]?.trim()).length;
const score=run=>Object.values(run.results).filter(r=>r.ok).length;
const back='<a href="#sql" class="btn">'+icon('list-checks',17)+' Ngân hàng SQL</a>';

export function validSQLPrefs(prefs){
 const record=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const validRun=(r,ended)=>{
  const form=formById(r?.form);
  if(!form||!/^\d{1,16}$/.test(r.id)||!Number.isInteger(r.pos)||!form.ids[r.pos]||
    !Number.isFinite(r.start)||!Number.isFinite(r.deadline)||!record(r.answers)||
    !Object.entries(r.answers).every(([k,v])=>form.ids.includes(k)&&typeof v==='string'))return false;
  if(!ended)return !r.results;
  return Number.isFinite(r.end)&&record(r.results)&&Object.keys(r.results).length===form.ids.length&&
    form.ids.every(k=>typeof r.results[k]?.ok==='boolean'&&typeof r.results[k]?.message==='string');
 };
 return (!prefs.sqlRun||validRun(prefs.sqlRun,false))&&
  (!prefs.sqlHistory||Array.isArray(prefs.sqlHistory)&&prefs.sqlHistory.every(r=>validRun(r,true)))&&
  (!prefs.sqlFailures||record(prefs.sqlFailures)&&Object.values(prefs.sqlFailures).every(Number.isFinite));
}

export function papers(){
 const run=state.prefs.sqlRun,active=formById(run?.form);
 main(head('Đề thực hành SQL','Mỗi đề gồm 5 bài tự viết, 2 điểm mỗi bài qua toàn bộ kiểm thử.',back)+`
 <div class="flow sql-papers">
 ${active?`<a class="sql-resume panel" href="#sql/mock/${active.id}">${icon('alarm-clock')}<b>${esc(active.title)}</b><span>${Date.now()>=run.deadline?'Hết giờ · Xem kết quả':'Tiếp tục · '+answered(run)+'/5'}</span>${icon('arrow-right',17)}</a>`:''}
 <section class="sql-paper-grid">${forms.map((f,i)=>{
  const results=completed().filter(r=>r.form===f.id);
  const result=results[0];
  return `<article class="panel sql-paper">
    <div class="block-head"><span class="badge">SQL ${i+1}</span><small>${icon('clock',15)}${f.minutes} phút</small></div>
    <h2>${esc(f.title)}</h2><p>${esc(f.desc)}</p>
    <div class="block-head">${result?`<a class="inline" href="#sql/review/${result.id}">Lần cuối ${score(result)*2}/10</a>`:'<small>5 bài viết mã</small>'}
    ${run?.form===f.id?`<a class="btn primary sm" href="#sql/mock/${f.id}">Tiếp tục</a>`:action('sql-start',result?'Thi lại':'Bắt đầu','play',f.id,'btn sm'+(run?'':' primary'))}</div>
  </article>`;
 }).join('')}</section>
 <div class="sql-note">${icon('info',16)}<div>Bộ đề tự luyện trên SQLite. Bạn được chạy thử trên bộ mẫu. Khi nộp, mỗi bài được chấm trên ${lab.sets.school?.variants||6} bộ dữ liệu. Đáp án và giải thích hiện sau khi nộp. Đề thi thử theo cấu trúc cuối kỳ nằm ở <a href="#exam">Thi thử</a>.</div></div>
 <div class="block-head"><h2>Lịch sử làm đề SQL</h2><small>20 lượt gần nhất</small></div>
 <section class="panel">${completed().map(r=>`<a class="sql-attempt" href="#sql/review/${r.id}">
   ${icon('clipboard-check',18)}<div><strong>${esc(formById(r.form).title)}</strong><small>${datestr(r.end)}${r.timeout?' · Hết giờ':''}</small></div>
   <b>${score(r)*2}/10</b>${icon('chevron-right',16)}</a>`).join('')||empty('history','Chưa nộp đề SQL','Lượt thi được lưu riêng với các bài luyện lẻ.')}</section>
 </div>`);
}

act['sql-start']=(_,id)=>{
 const form=formById(id);
 if(!form)return;
 const old=state.prefs.sqlRun;
 if(old){
  if(old.form===id)return go('sql/mock/'+old.form);
  confirmBox('Bạn còn một đề đang làm','Tiếp tục hoặc nộp đề '+esc(formById(old.form).title)+' trước khi mở đề khác.','Mở đề đang làm',()=>go('sql/mock/'+old.form));
  return;
 }
 confirmBox(esc(form.title),`Bạn có ${form.minutes} phút để viết 5 câu SQL. Đồng hồ vẫn chạy khi rời trang. Mã luyện tập đã lưu được giữ riêng. Hết giờ, bài làm sẽ khóa và được chấm khi kết nối được với Zstudy.`,'Bắt đầu làm bài',()=>{
  const start=Date.now();
  state.prefs.sqlRun={id:String(start),form:id,pos:0,start,deadline:start+form.minutes*60000,answers:{}};
  save();go('sql/mock/'+id);
 });
};

export function mockContext(id){
 const run=state.prefs.sqlRun,form=formById(id);
 if(!form||run?.form!==id)return null;
 return {run,form,task:ts.get(form.ids[run.pos])};
}
export function mockHead({run,form}){
 return `<section class="panel sql-test-head">
  <div class="block-head"><a href="#sql/exams" aria-label="Về danh sách đề SQL" class="back">${icon('arrow-left',17)} Đề SQL</a>
   <span class="sql-clock">${icon('timer',18)}<b id="sql-clock"></b></span></div>
  <h1>${esc(form.title)}</h1>
  <div class="block-head"><div class="actions">${form.ids.map((id,i)=>`<button class="btn sm ${i===run.pos?'primary':run.answers[id]?.trim()?'success':''}" data-do="sql-jump" data-id="${i}" aria-label="Bài ${i+1}" aria-pressed="${i===run.pos}">${i+1}</button>`).join('')}</div>
  ${action('sql-submit','Nộp bài','send','','btn sm primary')}</div>
  <div id="sql-submit-status" role="status"></div></section>`;
}
let grading=null;
export function setupMock(current,query){
 const {run,form}=current.mock;
 function isHere(){
  return state.prefs.sqlRun===run&&route()[0]==='sql'&&route()[1]==='mock'&&route()[2]===run.form;
 }
 const tick=()=>{
  if(!isHere())return;
  const seconds=Math.max(0,Math.ceil((run.deadline-Date.now())/1000)),clock=$('#sql-clock');
  if(!clock)return;
  clock.textContent=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
  clock.parentNode.classList.toggle('urgent',seconds<=300);
  if(!seconds&&!run.locked){$('dialog[open]')?.close();submit()}
 };
 act['sql-jump']=(_,pos)=>{
  if(!isHere()||run.locked||!form.ids[Number(pos)])return;
  if(Date.now()>=run.deadline)return submit();
  run.pos=Number(pos);save();redraw();
 };
 act['sql-submit']=()=>{
  if(!isHere())return;
  if(run.locked||Date.now()>=run.deadline)return submit();
  confirmBox('Nộp đề SQL?',`Bạn đã nhập mã cho ${answered(run)}/${form.ids.length} bài. Mỗi bài được chấm độc lập. Sau khi nộp bạn có thể xem lời giải và luyện lại.`,'Nộp và xem điểm',submit);
 };
 function lock(){
  current.editor?.setOption('readOnly',true);
  $('#sql-text').readOnly=true;
  for(const el of $$('.sql-test-head button,.run-actions button,[data-do=reset-code]'))el.disabled=true;
  $('#sql-submit-status').textContent=(run.timeout?'Đã hết giờ. ':'')+'Đang chấm 5 bài…';
 }
 async function submit(){
  if(!isHere())return;
  if(!run.locked){
   run.timeout=Date.now()>=run.deadline;
   run.locked=run.timeout?run.deadline:Date.now();save();
  }
  lock();
  if(grading===run)return;
  grading=run;
  try{
   const results={};
   for(const id of form.ids){
    const code=run.answers[id]||'';
    if(!code.trim()){results[id]={ok:false,message:'Để trống.'};continue}
    const data=await query(id,code,true);
    const bad=data.tests?.findIndex(t=>!t.ok);
    const message=data.error||(data.passed?'Qua toàn bộ kiểm thử.':`Bộ ${bad+1} · ${data.tests[bad].message}`);
    results[id]={ok:!!data.passed,message};
   }
   if(state.prefs.sqlRun!==run)return;
   const here=isHere();
   for(const id of form.ids)if(run.answers[id]?.trim())markSQL(id,results[id].ok);
   delete state.prefs.sqlRun;
   const recent=[{...run,end:run.locked,results},...completed()].slice(0,20);
   // Keep snapshots bounded even when a learner writes very long scripts.
   while(recent.length>1&&JSON.stringify(recent).length>750000)recent.pop();
   state.prefs.sqlHistory=recent;
   save();
   if(here)go('sql/review/'+run.id);
   else toast('Đã chấm xong. Xem kết quả trong Đề SQL.');
  }catch{
   if(isHere()){
    $('#sql-submit-status').innerHTML='Chưa chấm được. Bài đã được khóa và lưu. Kiểm tra kết nối rồi bấm Nộp bài lần nữa.';
    $('[data-do=sql-submit]').disabled=false;
   }
  }finally{if(grading===run)grading=null}
 }
 current.timer=setInterval(tick,500);
 if(run.locked)submit();else tick();
}

export function review(id){
 const r=completed().find(x=>x.id===id);
 if(!r)return papers();
 const f=formById(r.form),n=score(r);
 main(head(f.title,`${datestr(r.end)} · ${r.timeout?'Tự nộp khi hết giờ':'Đã nộp'} · ${n}/${f.ids.length} bài đạt`,
  `<a href="#sql/exams" class="btn">${icon('arrow-left',17)} Đề SQL</a>`)+`
  <div class="flow sql-review">
   <section class="panel padded block-head"><h2>${n*2}/10 điểm</h2>${action('sql-start','Làm lại','rotate-ccw',f.id,'btn primary')}</section>
   ${f.ids.map((tid,i)=>{
     const t=ts.get(tid),result=r.results[tid];
     return `<details class="panel padded" ${!result.ok?'open':''}><summary>
      <span class="badge ${result.ok?'correct':'incorrect'}">${result.ok?'2/2':'0/2'}</span>
      <strong>${i+1}. ${esc(t.title)}</strong>${icon('chevron-down',18)}</summary>
      <div class="flow"><p>${esc(t.prompt)}</p>
       <h3>Bài nộp</h3>${r.answers[tid]?`<pre class="code">${esc(r.answers[tid])}</pre>`:''}
       <p class="notice ${result.ok?'':'red'}">${esc(result.message)}</p>
       <h3>Một cách giải</h3><pre class="code">${esc(t.solution)}</pre>
       <p>${esc(t.trap)}</p>${refs(t.source)}
       <a class="btn sm" href="#sql/${tid}">${icon('square-terminal',16)}Luyện lại ${tid.toUpperCase()}</a>
      </div></details>`;
    }).join('')}
  </div>`);
}

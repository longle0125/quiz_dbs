import {$,$$,qs,ls,state,save,esc,txt,icon,action,bookMark,noteBtn,chapter,smallBtn,category,labels,refs,prompt,toast,refreshNav} from './core.js';
import {linkTerms} from './glossary.js';
import {paperViews} from './assessment.js';
import {has} from './core.js';
import {figure} from './library.js';
import {letters,acceptable,answered,pending,weight,fraction,points,recordOnce} from './assessment.js';
const sketch=has('erdDraw')?await import('./sketch.js'):null;

const flagIcon=(s,id)=>`<button class="icon-btn flag-btn ${s.marks[id]?'on':''}" title="Đánh dấu xem lại" aria-label="Đánh dấu xem lại" aria-pressed="${!!s.marks[id]}" id="mark">${icon('flag',18)}</button>`;
function choices(s,q,locked){
 const v=s.answers[q.id];
 return `<div class="choices ${q.paper?'letters':''}" role="group" aria-label="Chọn đáp án">${q.options.map((t,i)=>{
   const active=i===v,ok=locked&&[q.answer,q.also].includes(i),bad=locked&&active&&!ok;
   return `<button class="choice ${ok?'correct':bad?'incorrect':active?'picked':''}" data-value="${i}" aria-pressed="${active}" aria-label="${letters(i)}${q.paper?'':'. '+esc(t)}" ${locked?'disabled':''}>
    <span class="letter">${letters(i)}</span>${q.paper?'':`<span>${txt(t)}</span>`}
    ${locked&&(active||ok)?icon(ok?'circle-check':'circle-x',18):''}</button>`;
 }).join('')}</div>`;
}
function fields(s,q,locked){
 const v=s.answers[q.id]??'';
 if(q.kind==='choice')return choices(s,q,locked);
 if(q.kind==='short'){
   const number=/^\d+$/.test(q.accept[0]);
   return `<div class="short-wrap"><label for="answer">Câu trả lời của bạn</label>
   <input type="text" id="answer" inputmode="${number?'numeric':'text'}" maxlength="120" autocomplete="off" spellcheck="false" placeholder="${locked?'Chưa trả lời':number?'Nhập số nguyên':'Ví dụ ABC hoặc {A, B, C}'}" value="${esc(v)}" ${locked?'readonly':''}>
   ${!number&&!locked?'<span class="caption">Thứ tự thuộc tính không ảnh hưởng kết quả.</span>':''}</div>`;
 }
 const code=q.tag?.includes('SQL');
 return `<div class="essay"><label for="answer">Bài làm của bạn</label>
 ${locked?`<div class="written-answer ${code?'mono':''}">${txt(v)||`<span class="muted">${answered(s,q.id)?'Xem hình bên dưới.':'Chưa trả lời.'}</span>`}</div>`:
 `<textarea id="answer" rows="${code?9:6}" maxlength="18000" ${code?'class="mono"':''} spellcheck="false" placeholder="${code?'Viết câu lệnh và giải thích nếu cần…':'Trình bày từng ý hoặc sử dụng bảng vẽ bên dưới…'}">${esc(v)}</textarea><span class="caption">${code?'Bài viết tự chấm theo tiêu chí. Chạy truy vấn SQLite trong Phòng SQL.':'Sau khi làm xong, đối chiếu lời giải để tự chấm từng ý.'}</span>`}
 ${sketch?.board(s,q,locked)||''}</div>`;
}
function rubric(s,q){
 const status=s.rubrics[q.id]||{ticks:[]},w=weight(s,q);
 return `<section class="rubric flow"><h3>${icon('list-checks',19)} Tự chấm từng ý</h3>
 <p class="caption">Chỉ tích những ý có trong bài làm trước khi xem đáp án. Nếu chưa đạt ý nào, chọn “Ghi 0 điểm”.</p>
 <div class="criteria">${q.rubric.map((t,i)=>`<label><input type="checkbox" data-crit="${i}" ${status.ticks[i]?'checked':''}>
 <span>${esc(t)}</span><b>+${points(q.weights?w*q.weights[i]/q.weights.reduce((a,b)=>a+b):w/q.rubric.length)}</b></label>`).join('')}</div>
 <div class="block-head"><strong id="essay-score">${status.graded?points(fraction(s,q)*w)+' / '+points(w)+' điểm':'Chờ tự chấm'}</strong>
 <button class="btn sm" data-score-zero>Ghi 0 điểm</button></div></section>`;
}
function explanation(s,q){
 const yes=answered(s,q.id),ok=fraction(s,q)===1,essay=q.kind==='write';
 const lesson=ls.get(q.lesson),source=[...new Set([...q.ref,lesson.refs[0],lesson.refs[1]])];
 const label=!yes?'Chưa trả lời':essay?'Lời giải tham khảo':ok?'Chính xác':'Chưa đúng';
 const ic=essay?'book-open-check':ok?'circle-check':!yes?'circle-dashed':'circle-x';
 const auto=!essay&&yes&&q.kind==='choice'?` · Bạn chọn ${letters(s.answers[q.id])}`:'';
 return `<section class="explain ${!yes||essay?'neutral':ok?'right':'failed'}" id="explanation">
 <h3>${icon(ic,20)} ${label}${auto}</h3>
 ${essay?'':`<strong>Đáp án ${esc(acceptable(q))}${q.paper?'':q.kind==='choice'?' · '+esc(q.options[q.answer]):''}</strong>`}
 <div class="why">${q.why.split('\n').map(line=>`<div class="${/^(?:SELECT|INSERT|WITH|FROM|DELETE|ALTER|(?:CREATE|RETURN|DECLARE|SET|UPDATE|JOIN|WHERE|GROUP|ORDER|AND|HAVING|BEGIN|END)\b|  )/i.test(line)?'mono':''}">${esc(line)||'<br>'}</div>`).join('')}</div></section>
 ${essay&&yes?rubric(s,q):''}
 <div class="answer-refs"><button type="button" class="cd-tab" hidden>Khái niệm</button><a href="#lesson/${q.lesson}" class="inline">${icon('book-open',17)} ${esc(lesson.title)} ${icon('arrow-right',16)}</a>
 ${refs(source)}</div>`;
}
export function question(s,q,index,locked,review=false){
 const test=s.kind==='exam';
 const showMeta=!test||locked;
 return `<article class="panel question ${locked?'is-locked':''}" data-q="${q.id}">
 <div class="q-head"><div class="q-tags"><b>Câu ${index+1}</b><span class="badge">${labels[q.kind]}</span>${test?`<small>${points(weight(s,q))} điểm</small>`:''}
 ${showMeta?`<small>Chương ${q.ch}${q.paper?' · '+esc(q.title):q.tag?' · '+esc(q.tag):''}</small>`:''}</div>
 <div class="group">${review||s.kind==='single'?'':flagIcon(s,q.id)}${bookMark(q.id)}${showMeta?noteBtn(q.id):''}</div></div>
 ${q.paper?paperViews.fragment(q):`<div class="question-prompt">${prompt(q.prompt)}</div>${q.fig?figure(q.fig):''}`}
 ${fields(s,q,locked)}
 ${locked?explanation(s,q):''}
 </article>`;
}
export function mountQuestion(root,s,q,locked,changed,graded){
 const id=q.id;
 if(q.paper)paperViews.attachPaper(root,q);
 const mark=$('#mark',root);
 if(mark)mark.onclick=()=>{
   if(s.marks[id])delete s.marks[id];else s.marks[id]=true;
   mark.classList.toggle('on',!!s.marks[id]);mark.setAttribute('aria-pressed',String(!!s.marks[id]));changed();
 };
 if(!locked){
   const answer=$('#answer',root);
   if(answer)answer.oninput=()=>{s.answers[id]=answer.value;changed()};
   for(const btn of $$('.choice',root))btn.onclick=()=>{
     const i=Number(btn.dataset.value);
     if(s.answers[id]===i)delete s.answers[id];else s.answers[id]=i;
     for(const b of $$('.choice',root)){
       const active=+b.dataset.value===s.answers[id];b.classList.toggle('picked',active);b.setAttribute('aria-pressed',String(active));
     }
     changed();
   };
   if(q.kind==='write')sketch?.enableBoard(root,s,q,changed);
 }
 if(locked)linkTerms(q.lesson,$('.explain .why',root),$('.answer-refs .cd-tab',root));
 const criteria=$$('[data-crit]',root);
 if(!criteria.length)return;
 const score=()=>{
   s.rubrics[id]={ticks:criteria.map(b=>b.checked),graded:true};
   recordOnce(s,q);save();refreshNav();
   $('#essay-score',root).textContent=points(fraction(s,q)*weight(s,q))+' / '+points(weight(s,q))+' điểm';
   graded();
 };
 for(const b of criteria)b.onchange=score;
 $('[data-score-zero]',root).onclick=()=>{for(const b of criteria)b.checked=false;score();toast('Đã ghi 0 điểm')};
}

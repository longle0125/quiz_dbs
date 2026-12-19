import {$,$$,catalog,subject,subjectLink,has,state,ls,course,act,screens,dialog,main,action,smallBtn,icon,head,esc,progress,pct} from './core.js';

export const activeCourse=()=>catalog.subjects.length<2?'':`<button class="subject-picker" data-do="choose-subject" aria-label="Đổi môn học · ${esc(subject.title)}" title="Đổi môn học">${icon(subject.icon,16)}<span>${esc(subject.code)}</span>${icon('chevron-down',15)}</button>`;

function personalStats(item){
 let stored={};
 try{stored=JSON.parse(localStorage.getItem(item.storage))||{}}catch{}
 const st=item===subject?state:stored;
 const count=Math.min(item.counts.lessons,Object.values(st.read||{}).filter(Boolean).length);
 const exam=st.sessions?.exam;
 const live=exam&&exam.deadline>Date.now();
 return {count,live,expired:!!exam&&!live,practice:!!st.sessions?.practice};
}
function courses(asDialog){
 return `<div class="subject-list">${catalog.subjects.map(item=>{
   const active=subject.id===item.id,{count,live,practice,expired}=personalStats(item);
   const href=subjectLink(item.id,live||expired?'run/exam':'home');
   return `<a class="subject-card ${active?'active':''}" href="${href}" data-subject="${item.id}" style="--accent-item:${item.accent}">
    <div class="subject-line"><span class="tile">${icon(item.icon,23)}</span><span><small>${esc(item.code)} · ${esc(item.term)}</small>
    <strong>${esc(item.title)}</strong></span>${active?'<span class="badge">Đang mở</span>':icon('arrow-up-right',18)}</div>
    <p>${esc(item.description)}</p>
    <div class="subject-counts"><span>${item.counts.chapters} chương</span><span>${item.counts.questions} câu</span><span>${item.counts.exams} đề</span>${item.counts.code?`<span>${item.counts.code} bài Python</span>`:''}</div>
    ${progress(pct(count,item.counts.lessons))}
    <div class="block-head"><span>${count}/${item.counts.lessons} bài đã học</span><b>${live?'Tiếp tục thi':expired?'Xem bài hết giờ':practice?'Có lượt đang luyện':'Mở môn học'} ${icon('arrow-right',14)}</b></div>
   </a>`;
 }).join('')}</div>`;
}
const guidance=()=>state.sessions.exam?'<p class="notice">Đồng hồ thi vẫn chạy khi chuyển môn. Bạn có thể trở lại đây để tiếp tục làm bài.</p>':'<p class="caption">Mỗi môn có tiến độ, sổ ôn, lịch sử và bản sao riêng trong trình duyệt này.</p>';
act['choose-subject']=()=>dialog(`<div class="modal-top"><h2>Chọn môn học</h2>${smallBtn('close','Đóng','x')}</div><div class="modal-body flow">${courses(true)}${guidance()}</div>`,'subjects-modal');
screens.subjects=()=>main(head('Môn học của bạn','Chọn môn để mở bài học, luyện tập và đề thi tương ứng.')+`<div class="flow">${courses(false)}${guidance()}</div>`);
if(has('pythonLab')){
 screens.coding=()=>{
   const list=course.code;
   main(head('Phòng Python',`${list.length} bài xử lý dữ liệu ${esc(subject.title.toLowerCase())}. Chạy và chấm trực tiếp trong LearnPack.`)+`
   <div class="row-filters"><div class="notice">Chọn bài để đến ô viết mã. Lần chạy đầu tiên cần tải trình Python từ máy này.</div></div>
   <section class="panel rowlist">${list.map((q,i)=>`<div class="source-row"><a class="open-source" href="#knowledge/l/${q.lesson}?exercise=${q.id}">
   <span class="tile small color${q.ch%8+1}">${icon('square-terminal',18)}</span>
   <span class="source-text"><small>Chương ${q.ch} · ${esc(ls.get(q.lesson).title)}</small><strong>${i+1}. ${esc(q.title)}</strong><span>${esc(q.prompt)}</span></span>
   ${icon('chevron-right',17)}</a></div>`).join('')}</section>`);
 };
}

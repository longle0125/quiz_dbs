import {Q,qs,shuffle,rnd,state,record,save,pad,decimal} from './core.js';
import {papers} from './papers.js';

// The five custom forms have disjoint pools. Retaking a form keeps a stable order.
const distribution=[3,6,6,6,5,4,3,2];
const byChapter=distribution.map((n,i)=>shuffle(Q.filter(q=>q.ch===i+1&&q.kind==='choice'),rnd('co2013-'+i)));
const written=[
 ['erd-club','sql-group','Thiết kế ERD và truy vấn tổng hợp'],
 ['fd-design','ts-function','Chuẩn hóa và viết hàm T-SQL'],
 ['map-air','sql-division','Ánh xạ sơ đồ và phép chia trong SQL']
];
export const exams=written.map(([a,b,desc],i)=>{
 const pool=byChapter.flatMap((list,j)=>list.slice(i*distribution[j],(i+1)*distribution[j]));
 const ids=[...shuffle(pool.map(q=>q.id),rnd(i+'-db')),a,b];
 return {id:'test'+(i+1),title:'Đề mô phỏng '+pad(i+1),desc,ids,minutes:90,detail:'35 trắc nghiệm · 2 tự luận',icon:['workflow','git-fork','table-2'][i]};
});
const autoDistribution=[3,4,5,6,5,0,4,3];
const shortForms=[
 ['cardinality-6','special-6','join-5','sqljoin-3','procedures-5','closure-2','blocks-4','index-6','btree-7','multisec-5'],
 ['weak-3','bridge-6','join-4','group-6','trigger-2','keys-4','blocks-7','multilevel-3','btree-5','graph-4']
];
for(const [i,short] of shortForms.entries()){
 const choice=byChapter.flatMap((list,j)=>{
   const start=3*distribution[j]+i*autoDistribution[j];
   return list.slice(start,start+autoDistribution[j]).map(q=>q.id);
 });
 const ids=[...shuffle(choice,rnd('written-'+i)),...short];
 exams.push({id:'mix'+(i+1),title:'Đề trả lời ngắn '+pad(i+1),
   desc:i?'Ánh xạ ERD, khóa, chi phí đọc và dữ liệu đồ thị':'Đọc mã, tính bao đóng và tìm kiếm trên cây B+',
   ids,minutes:90,detail:'30 trắc nghiệm · 10 trả lời ngắn',icon:i?'calculator':'text-cursor-input',auto:true});
}
exams.push(
 {id:'f22',title:'Cuối kỳ F2.2',desc:'Ngày 25/05/2024 · Đề có sơ đồ và mã MySQL',ids:papers.f22,minutes:90,detail:'35 trắc nghiệm · 2 tự luận',icon:'file-text',source:'a7'},
 {id:'hk191',title:'Cuối kỳ HK191',desc:'Mã đề 0001 · Đọc hình, đại số, SQL và lý thuyết',ids:papers.hk191,minutes:80,detail:'40 trắc nghiệm',icon:'file-text',source:'a87'}
);
export const newSession=(kind,title,ids,exam=null,now=Date.now())=>({
  id:kind+'-'+now.toString(36)+'-'+Math.random().toString(36).slice(2,8),
  kind,title,ids:[...ids],pos:0,start:now,end:0,paper:exam?.id||'',
  deadline:exam?now+exam.minutes*60000:0,
  answers:{},marks:{},strokes:{},checked:{},rubrics:{},recorded:{}
});
export const answered=(s,id)=>typeof s.answers[id]==='number'||!!s.answers[id]?.trim()||!!s.strokes[id]?.length;
export const countAnswers=s=>s.ids.filter(id=>answered(s,id)).length;
export const pending=(s,q)=>q.kind==='write'&&answered(s,q.id)&&!s.rubrics[q.id]?.graded;
const normShort=v=>{
 let t=String(v).trim().toUpperCase();
 if(/^[A-Z,{}\s]+$/.test(t))return t.replace(/[{},\s]/g,'').split('').sort().join('');
 return t.replace(/^0+(?=\d)/,'');
};
export function fraction(s,q){
 if(!answered(s,q.id))return 0;
 const a=s.answers[q.id];
 if(q.kind==='choice')return +(a===q.answer||q.also!=null&&a===q.also);
 if(q.kind==='short')return +q.accept.some(v=>normShort(v)===normShort(a));
 const marked=s.rubrics[q.id]?.ticks||[];
 const weights=q.weights||q.rubric.map(()=>1);
 return weights.reduce((sum,v,i)=>sum+(marked[i]?v:0),0)/weights.reduce((a,b)=>a+b,0);
}
export function weight(s,q){
 if(s.kind!=='exam')return 1;
 if(s.paper==='hk191')return .25;
 if(q.kind==='short')return .4;
 if(q.kind==='choice')return .2;
 return s.ids.at(-1)===q.id?1:2;
}
export const letters=i=>'ABCDE'[i];
export const acceptable=q=>q.kind==='short'?q.accept.join(' / '):[q.answer,q.also].filter(i=>i!=null).map(letters).join(' hoặc ');
export const timeFmt=seconds=>{
 const s=Math.max(0,Math.floor(seconds));return pad(Math.floor(s/60))+':'+pad(s%60);
};
export const timeLeft=s=>timeFmt(Math.ceil((s.deadline-Date.now())/1000));
export const points=x=>x.toLocaleString('vi-VN',{maximumFractionDigits:3});
export function summary(s){
 const totals={score:0,max:0,right:0,partial:0,wrong:0,blank:0,waiting:0,by:[],missed:[],pending:[],marked:[]};
 for(const id of s.ids){
   const q=qs.get(id),v=fraction(s,q),w=weight(s,q),ok=answered(s,id);
   const group=totals.by[q.ch]??={ch:q.ch,n:0,right:0,waiting:0};
   group.n++;totals.score+=v*w;totals.max+=w;
   if(s.marks[id])totals.marked.push(id);
   if(pending(s,q)){totals.waiting++;group.waiting++;totals.pending.push(id);continue}
   if(v===1){totals.right++;group.right++;continue}
   totals.missed.push(id);
   if(!ok)totals.blank++;
   else if(!v)totals.wrong++;
   else totals.partial++;
 }
 totals.by=totals.by.filter(Boolean);
 totals.display=decimal(totals.score)+' / '+decimal(totals.max);
 return totals;
}
export function recordOnce(s,q){
 if(!answered(s,q.id)||pending(s,q))return;
 const v=fraction(s,q),old=s.recorded[q.id];
 if(old){
   // Revising an old essay must not replace a newer attempt.
   const track=state.track[q.id];
   if(track){
     track.right=Math.max(0,track.right+Number(v===1)-Number(old.value===1));
     if(track.n===old.attempt)track.last=v;
   }
   old.value=v;
 }else{
   record(q,v);
   s.recorded[q.id]={value:v,attempt:state.track[q.id].n};
 }
}
export const findResult=id=>state.history.find(x=>x.id===id)||(state.sessions.last?.id===id?state.sessions.last:null);
export function finish(s,timeout=false){
 if(!s||s.end)return;
 s.end=timeout?s.deadline:Date.now();s.timeout=timeout;
 for(const id of s.ids)recordOnce(s,qs.get(id));
 if(s.kind==='exam')state.history.unshift(s);
 else state.sessions.last=s;
 delete state.sessions[s.kind];save();
}

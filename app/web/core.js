export const $ = (s,root=document) => root.querySelector(s);
export const $$ = (s,root=document) => [...root.querySelectorAll(s)];
export const esc = (s='') => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const txt = s => esc(s).replaceAll('\n','<br>');
export const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').replace(/\s+/g,' ').trim();
export const icon=(name,size=19,cls='')=>`<svg class="ic ${cls}" width="${size}" height="${size}" aria-hidden="true"><use href="/assets/icons.svg#${name}"></use></svg>`;
export const nfmt = n=>n.toLocaleString('vi-VN');
export const decimal = n=>n.toLocaleString('vi-VN',{maximumFractionDigits:2});
export const pct = (a,b)=>b?Math.round(100*a/b):0;
export const datestr = t=>new Date(t).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'});
export const pad = n=>String(n).padStart(2,'0');
export const getJSON = async(url,opts)=>{const r=await fetch(url,opts);if(!r.ok)throw new Error(url);return r.json()};
export const catalog=await getJSON('/api/subjects');
export const subject=catalog.subjects.find(s=>s.id===location.pathname.split('/')[2])
  ||catalog.subjects.find(s=>s.id===catalog.default);
export const has=name=>subject.features.includes(name);
export const subjectLink=(id,where='home')=>(id===catalog.default?'/':'/s/'+id+'/')+'#'+where;
export const subjectAPI='/api/subjects/'+subject.id;
export const [course,sources,lab,blueprints]=await Promise.all([
  getJSON(subjectAPI+'/course'),has('library')?getJSON(subjectAPI+'/sources'):{},
  has('sqlLab')?getJSON(subjectAPI+'/lab'):{tasks:[],sets:{}},getJSON(subjectAPI+'/exams')
]);
document.documentElement.dataset.subject=subject.id;
document.documentElement.style.setProperty('--course-accent',subject.accent);
document.querySelector('meta[name="theme-color"]').content=subject.accent;
export const {chapters:C,lessons:L,questions:Q}=course;
export const qs=new Map(Q.map(q=>[q.id,q])),ls=new Map(L.map(l=>[l.id,l])),ts=new Map(lab.tasks.map(t=>[t.id,t]));
export const chapter = id => C[Number(id)-1];
export const chLessons = id=>L.filter(l=>l.ch===Number(id));
export const chQuestions = id=>Q.filter(q=>q.ch===Number(id));
export const color = n => 'color'+((n-1)%8+1);
export const groups = {official:'HK261',book:'Giáo trình',exam:'Đề các kỳ',quiz:'Quiz cũ',past:'Slide cũ',extra:'Bài tập bổ sung'};
export const labels = {choice:'Trắc nghiệm',short:'Trả lời ngắn',write:'Tự luận',diagram:'Đọc hình',code:'Đọc mã',all:'Mọi dạng'};
export const difficulty = ['','Cơ bản','Vận dụng','Nâng cao'];
export const key=subject.storage;
export const legacyKey='dbstudy.CO2013.v1';
export const themeKey='zstudy.theme';
export const legacyThemeKey='dbstudy.theme';
export const initState=()=>({schema:1,read:{},track:{},saved:{},notes:{},drafts:{},passed:{},sessions:{},history:[],lastLesson:'',lastSql:'',pages:{},prefs:{},recent:[]});
function initial(){
  try {
    const data=JSON.parse(localStorage.getItem(key));
    if(data?.schema===1)return {...initState(),...data};
  } catch {}
  try {
    // Keep progress made under the old DBStudy name instead of starting from zero.
    const old=JSON.parse(localStorage.getItem(legacyKey));
    if(subject.id===catalog.default&&old?.schema===1){
      const data={...initState(),...old};
      try{localStorage.setItem(key,JSON.stringify(data))}catch{}
      return data;
    }
  } catch {}
  return initState();
}
export const state=initial();
export function save(){
  try {localStorage.setItem(key,JSON.stringify(state));return true}
  catch {toast('Trình duyệt không lưu được. Hãy xuất bản sao tiến độ trong Cài đặt.');return false}
}
export function toast(message){
  const area=$('#alerts');clearTimeout(area.delay);area.textContent=message;area.classList.add('visible');
  area.delay=setTimeout(()=>area.classList.remove('visible'),3500);
}
export const countRead=id=>L.filter(l=>(!id||l.ch===id)&&state.read[l.id]).length;
export const done = qsList=>qsList.filter(q=>state.track[q.id]?.n).length;
export const correct = qsList=>qsList.filter(q=>state.track[q.id]?.last===1).length;
export const wrong = ()=>[...qs.values()].filter(q=>state.track[q.id] && state.track[q.id].last<1);
export const savedCount=()=>Object.values(state.saved).filter(Boolean).length;
export function record(q,v){
  if(!qs.has(q.id))return;
  const prev=state.track[q.id]||{n:0,right:0};
  state.track[q.id]={n:prev.n+1,right:prev.right+(v===1?1:0),last:v,time:Date.now()};
}
export const progress = (p,cls='')=>`<span class="bar ${cls}" role="progressbar" aria-label="Tiến độ" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></span>`;
export function bookMark(id){
  const on=!!state.saved[id];
  return `<button class="icon-btn starbtn ${on?'marked':''}" data-do="save-item" data-id="${id}" aria-label="${on?'Bỏ lưu':'Lưu vào sổ ôn'}" title="${on?'Bỏ lưu':'Lưu vào sổ ôn'}" aria-pressed="${on}">${icon(on?'bookmark-check':'bookmark')}</button>`;
}
export const noteBtn=id=>`<button class="icon-btn ${state.notes[id]?'marked':''}" data-do="note" data-id="${id}" title="Ghi chú" aria-label="Ghi chú">${icon('sticky-note')}</button>`;
export const action=(name,text,ic='',id='',cls='btn')=>`<button class="${cls}" data-do="${name}" data-id="${esc(id)}">${ic?icon(ic,17):''}${text}</button>`;
export const smallBtn=(name,title,ic,id='')=>`<button type="button" class="icon-btn" aria-label="${esc(title)}" title="${esc(title)}" data-do="${name}" data-id="${esc(id)}">${icon(ic)}</button>`;
export function srcName(id){
  const src=sources[id];
  if(id==='sy')return 'Đề cương';
  if(id==='book')return 'Giáo trình';
  if(id==='lab')return 'Lab 2';
  if(src.group==='official')return 'Slide '+id;
  return src.title.split(' · ')[0];
}
export function refBtn(ref,label=''){
  const [id,p]=ref.split(':');
  return `<button class="ref" data-do="doc" data-id="${ref}" title="${esc(sources[id].title)} · Trang PDF ${p}">${icon(id==='book'?'book-open':'file-text',15)}${esc(label||srcName(id))} · tr. ${p}${icon('arrow-up-right',13)}</button>`;
}
export const refs=list=>{
 const valid=list.filter(r=>r&&sources[r.split(':')[0]]);
 return valid.length?`<div class="refs">${valid.map(r=>refBtn(r)).join('')}</div>`:'';
};
export const head=(title,desc='',end='')=>`<div class="page-head"><div><h1>${title}</h1>${desc?`<p>${desc}</p>`:''}</div>${end}</div>`;
export const empty=(ic,title,desc='',other='')=>`<div class="empty"><span class="tile">${icon(ic,25)}</span><h3>${title}</h3><p>${desc}</p>${other}</div>`;
export const isCode = q=>/\b(SELECT|INSERT|DELETE|UPDATE|WHILE|GRANT|CREATE|WITH|MATCH|CHECK)\b/.test(q.prompt)||q.tag?.includes('SQL');
export const category=q=>q.fig?'Đọc hình':q.tag||labels[q.kind];
export function prompt(s){
  const [title,...rest]=s.split('\n');
  const code=rest.length && /^(SELECT|DECLARE|MATCH|CREATE|UPDATE|INSERT|DELETE|WITH|GRANT|EXEC)\b/i.test(rest[0]);
  return code?`${esc(title)}<pre class="code">${esc(rest.join('\n'))}</pre>`:txt(s);
}
export function dialog(html,cls=''){
  const d=document.createElement('dialog');
  d.className='modal '+cls;
  d.innerHTML=html;
  d.addEventListener('click',e=>{
    if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}
  });
  d.addEventListener('close',()=>d.remove(),{once:true});
  document.body.appendChild(d);
  d.showModal();
  return d;
}
export function confirmBox(title,desc,label,cb,danger=false){
  const d=dialog(`<div class="modal-top"><h2>${title}</h2>${smallBtn('close','Đóng','x')}</div><div class="modal-body"><p>${desc}</p></div><div class="modal-foot">${action('close','Quay lại')}<button class="btn ${danger?'danger':'primary'}" id="ok">${label}</button></div>`,'mini-modal');
  $('#ok',d).onclick=()=>{d.close();cb()};
}
export const route=()=>location.hash.slice(1).split('?')[0].split('/').filter(Boolean);
export const params=()=>new URLSearchParams(location.hash.split('?')[1]);
export const go=hash=>{if(location.hash==='#'+hash)redraw();else location.hash=hash};
export const act={close:el=>el.closest('dialog')?.close()};
export const screens={};
export const hooks={};
export const redraw=(keep=false)=>window.dispatchEvent(new CustomEvent('db-render',{detail:keep}));
export const refreshNav=()=>window.dispatchEvent(new CustomEvent('db-nav'));
export function main(html){$('#main').innerHTML=html}
export function rnd(seed){
  let h=0;
  for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);
  return ()=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296}
}
export function shuffle(list,rand=Math.random){
  const out=[...list];
  for(let i=out.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[out[i],out[j]]=[out[j],out[i]]}
  return out;
}
export function titleIcon(ch,sm=false){
  return `<span class="tile ${sm?'small':''} ${color(ch.id)}">${icon(ch.icon,sm?18:23)}</span>`;
}
export const resultTitle= id=>ls.get(id)?.title||qs.get(id)?.title||qs.get(id)?.prompt||ts.get(id)?.title||sources[id]?.title||'Ghi chú';

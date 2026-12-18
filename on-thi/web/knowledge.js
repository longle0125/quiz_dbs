// Zstudy × LearnPack: the knowledge view is the default way to read and practise CO2013.
import {$,esc,icon,state,save,main,screens,act,go,toast,route,refreshNav,countRead,L,Q,sources,ls} from './core.js';
import {openDoc} from './library.js';

const CID='co2013';
const LP_APP='/learnpack/index.html';
const LP_DB='learnpack';
const LP_STORE='kv';
const LP_PREFIX=CID+':';

let activeFrame=null;
let frameReady=false;
let lastRoute={hash:'#/'+CID,view:'dashboard',lessonId:null,title:''};
window.__zsKnowledgeTitle=window.__zsKnowledgeTitle||'LearnPack';

/* A small snapshot of LearnPack's daily state so the Zstudy home can show today's pulse. */
const pad2=n=>String(n).padStart(2,'0');
const dayKey=(d=new Date())=>`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
function addDays(key,n){const [y,m,d]=key.split('-').map(Number);return dayKey(new Date(y,m-1,d+n))}
function studySnapshot(st){
  const today=dayKey(),study=st?.study||{},goal=Math.max(1,Math.round(+st?.goal||60));
  const todaySeconds=Math.max(0,+study[today]||0),min=15*60;
  let day=todaySeconds>=min?today:addDays(today,-1),streak=0;
  while((+study[day]||0)>=min){streak++;day=addDays(day,-1)}
  const review=st?.review&&typeof st.review==='object'?st.review:{};
  const reviewDue=Object.values(review).filter(c=>c&&typeof c==='object'&&!c.learned&&String(c.due||'')<=today).length;
  const done=Array.isArray(st?.done)?new Set(st.done).size:0;
  return {done,last:typeof st?.last==='string'?st.last:'',goal,todaySeconds,reviewDue,streak,pomodorosToday:Math.max(0,+st?.pomodoros?.[today]||0)};
}
const EMPTY_SNAPSHOT={done:0,last:'',goal:60,todaySeconds:0,reviewDue:0,streak:0,pomodorosToday:0};
let snapshot={...EMPTY_SNAPSHOT};
export function getLearnPackSnapshot(){return snapshot}

/* ---------- tiny IndexedDB bridge: LearnPack keeps its own state in the same origin ---------- */
function idbOpen(){
  return new Promise(resolve=>{
    if(typeof indexedDB==='undefined')return resolve(null);
    let req;
    try{req=indexedDB.open(LP_DB,1)}catch{return resolve(null)}
    req.onupgradeneeded=()=>{
      const db=req.result;
      if(!db.objectStoreNames.contains(LP_STORE))db.createObjectStore(LP_STORE);
    };
    req.onerror=()=>resolve(null);
    req.onblocked=()=>resolve(null);
    req.onsuccess=()=>resolve(req.result);
  });
}
async function idbRead(key){
  const db=await idbOpen();if(!db)return null;
  return new Promise(resolve=>{
    let done=false;const finish=v=>{if(done)return;done=true;try{db.close()}catch{};resolve(v)};
    try{
      const tx=db.transaction(LP_STORE,'readonly');
      const req=tx.objectStore(LP_STORE).get(key);
      req.onsuccess=()=>finish(req.result??null);
      req.onerror=()=>finish(null);
      tx.onerror=()=>finish(null);
      tx.onabort=()=>finish(null);
    }catch{finish(null)}
  });
}
async function idbEntries(prefix){
  const db=await idbOpen();if(!db)return [];
  return new Promise(resolve=>{
    let done=false;const out=[];
    const finish=()=>{if(done)return;done=true;try{db.close()}catch{};resolve(out)};
    try{
      const tx=db.transaction(LP_STORE,'readonly');
      const req=tx.objectStore(LP_STORE).openCursor(IDBKeyRange.bound(prefix,prefix+'\uffff'));
      req.onsuccess=()=>{const cur=req.result;if(cur){out.push([cur.key,cur.value]);cur.continue()}else finish()};
      req.onerror=()=>finish();
      tx.onerror=()=>finish();
      tx.onabort=()=>finish();
    }catch{finish()}
  });
}
async function idbClearPrefix(prefix){
  const db=await idbOpen();if(!db)return false;
  return new Promise(resolve=>{
    let done=false;const finish=v=>{if(done)return;done=true;try{db.close()}catch{};resolve(v)};
    try{
      const tx=db.transaction(LP_STORE,'readwrite');
      const req=tx.objectStore(LP_STORE).openCursor(IDBKeyRange.bound(prefix,prefix+'\uffff'));
      req.onsuccess=()=>{const cur=req.result;if(cur){cur.delete();cur.continue()}};
      req.onerror=()=>finish(false);
      tx.oncomplete=()=>finish(true);
      tx.onerror=()=>finish(false);
      tx.onabort=()=>finish(false);
    }catch{finish(false)}
  });
}
async function idbPutMany(map){
  const db=await idbOpen();if(!db)return false;
  return new Promise(resolve=>{
    let done=false;const finish=v=>{if(done)return;done=true;try{db.close()}catch{};resolve(v)};
    try{
      const tx=db.transaction(LP_STORE,'readwrite');
      const store=tx.objectStore(LP_STORE);
      for(const [k,v] of Object.entries(map))store.put(v,k);
      tx.oncomplete=()=>finish(true);
      tx.onerror=()=>finish(false);
      tx.onabort=()=>finish(false);
    }catch{finish(false)}
  });
}

/* ---------- progress, backup and reset shared with the Zstudy shell ---------- */
export async function syncFromLearnPack(){
  const st=await idbRead(LP_PREFIX+'state');
  snapshot=st&&typeof st==='object'?studySnapshot(st):{...EMPTY_SNAPSHOT};
  let changed=false;
  const done=Array.isArray(st?.done)?st.done.filter(id=>typeof id==='string'&&ls.has(id)):[];
  for(const id of done){
    if(!state.read[id]){state.read[id]=Date.now();changed=true}
  }
  if(st?.last&&ls.has(st.last)&&state.lastLesson!==st.last){
    state.lastLesson=st.last;changed=true;
  }
  if(changed)save();
  return {changed,done,snapshot};
}
export async function exportLearnPackData(){
  const entries=await idbEntries(LP_PREFIX);
  return entries.length?Object.fromEntries(entries):null;
}
export async function restoreLearnPackData(data){
  if(!data||typeof data!=='object'||Array.isArray(data))return false;
  const map={};
  for(const [k,v] of Object.entries(data)){
    if(!k.startsWith(LP_PREFIX))continue;
    if(k.startsWith(LP_PREFIX+'code:')&&typeof v==='string'){map[k]=v;continue}
    if(v&&typeof v==='object'&&!Array.isArray(v))map[k]=v;
  }
  await idbClearPrefix(LP_PREFIX);
  if(Object.keys(map).length)await idbPutMany(map);
  return true;
}
export async function clearLearnPackData(){
  return idbClearPrefix(LP_PREFIX);
}

/* ---------- parent side of the iframe bridge ---------- */
function cleanHash(hash=''){
  return String(hash||'').split('?')[0]||('#/'+CID);
}
function lessonTitle(id){
  const lesson=id&&ls.get(id);
  return lesson?lesson.title:'';
}
function syncParentRoute(msg){
  const hash=cleanHash(msg.hash);
  const suffix=hash.startsWith('#/'+CID)?hash.slice(('#/'+CID).length):'';
  const parentHash='#knowledge'+suffix;
  const view=['dashboard','lesson','review'].includes(msg.view)?msg.view:(suffix.startsWith('/l/')?'lesson':suffix==='/review'?'review':'dashboard');
  const lessonId=typeof msg.lessonId==='string'?msg.lessonId:(view==='lesson'&&suffix.startsWith('/l/')?suffix.slice(3).split('/')[0]:null);
  lastRoute={hash,view,lessonId,title:typeof msg.title==='string'?msg.title:''};
  if(view==='lesson'&&lessonId&&ls.has(lessonId)&&state.lastLesson!==lessonId){
    state.lastLesson=lessonId;save();
  }
  if(location.hash!==parentHash)history.replaceState(history.state,'',parentHash);
  const title=view==='lesson'?lessonTitle(lessonId):view==='review'?'Ôn lại':'LearnPack';
  window.__zsKnowledgeTitle=title||'LearnPack';
  const tab=$('#open-knowledge-tab');
  if(tab)tab.href=LP_APP+hash;
  refreshNav();
  updateMeta();
  syncFromLearnPack().then(r=>{if(r?.changed)updateMeta()});
}
function updateMeta(){
  const el=$('#knowledge-progress');
  if(el)el.textContent=countRead()+'/'+L.length;
}
function postTheme(){
  if(!activeFrame?.contentWindow)return;
  const theme=document.documentElement.dataset.theme==='dark'?'dark':'light';
  try{activeFrame.contentWindow.postMessage({type:'zstudy-theme',theme},location.origin)}catch{}
}
function handleMessage(e){
  if(!activeFrame||e.source!==activeFrame.contentWindow||e.origin!==location.origin)return;
  const msg=e.data;
  if(!msg||typeof msg!=='object')return;
  if(msg.type==='zstudy-route'){syncParentRoute(msg);return}
  if(msg.type==='zstudy-ready'||msg.type==='zstudy-loaded'){
    frameReady=true;postTheme();hideLoader();syncFromLearnPack().then(r=>{if(r?.changed)updateMeta()});return;
  }
  if(msg.type==='zstudy-open-doc'){
    const ref=parsePdfRef(msg.href,msg.ref);
    if(ref){openDoc(ref);return}
    if(typeof msg.href==='string'&&/^https?:\/\//.test(msg.href))window.open(msg.href,'_blank','noopener');
    return;
  }
  if(msg.type==='zstudy-home'){go('home')}
}
function parsePdfRef(href,ref){
  if(typeof ref==='string'&&/^[A-Za-z0-9_.-]+:\d+$/.test(ref))return ref;
  try{
    const u=new URL(href,location.origin);
    const m=u.pathname.match(/^\/pdf\/([^/]+)$/);
    if(!m||!sources[m[1]])return '';
    const page=(u.hash.match(/(?:^#|&)page=(\d+)/)||[])[1];
    return m[1]+':'+(page||1);
  }catch{return ''}
}
function hideLoader(){
  const node=$('#knowledge-loading');
  if(node)node.hidden=true;
}
function postRouteRequest(){postTheme()}
window.addEventListener('message',handleMessage);
window.addEventListener('zstudy-theme-change',postTheme);
document.addEventListener('fullscreenchange',paintFullscreen);

function paintFullscreen(){
  const btn=$('[data-do="knowledge-fullscreen"]');
  if(!btn)return;
  const on=!!document.fullscreenElement;
  btn.innerHTML=`${icon(on?'minimize-2':'maximize-2',17)}<span>${on?'Thoát toàn màn hình':'Toàn màn hình'}</span>`;
  btn.setAttribute('aria-pressed',String(on));
}
act['knowledge-fullscreen']=async()=>{
  const shell=$('#knowledge-shell');
  if(!shell)return;
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await shell.requestFullscreen();
  }catch{toast('Trình duyệt chưa cho phép toàn màn hình. Hãy dùng “Mở tab mới”.')}
};

screens.knowledge=(...parts)=>{
  const sub=parts.length?'/'+parts.join('/'):'';
  const lpHash='#/'+CID+sub;
  const lessonId=parts[0]==='l'?parts[1]:null;
  if(lessonId&&ls.has(lessonId)){
    window.__zsKnowledgeTitle=lessonTitle(lessonId);
    if(state.lastLesson!==lessonId){state.lastLesson=lessonId;save()}
  }else if(parts[0]==='review')window.__zsKnowledgeTitle='Ôn lại';
  else window.__zsKnowledgeTitle='LearnPack';
  const choiceCount=Q.filter(q=>q.kind==='choice').length;
  main(`<section class="knowledge-page" id="knowledge-shell">
    <div class="knowledge-head">
      <div class="knowledge-heading">
        <div class="knowledge-eyebrow"><span class="lp-pill">${icon('sparkles',14)} LearnPack</span><span class="knowledge-eyebrow-text">ĐỌC · LUYỆN · ÔN LẠI</span></div>
        <h1>Tổng hợp kiến thức</h1>
        <p>Toàn bộ ${L.length} bài của 8 chương được biên soạn lại trong giao diện LearnPack, kèm ${choiceCount} câu trắc nghiệm, ôn lại theo lịch và ghi chú ngay trong bài.</p>
      </div>
      <div class="knowledge-actions">
        <a class="btn primary" id="open-knowledge-tab" href="/learnpack/index.html${esc(lpHash)}" target="_blank" rel="noopener">${icon('external-link',17)}<span>Mở tab mới</span></a>
        <button class="btn" data-do="knowledge-fullscreen" aria-pressed="false">${icon('maximize-2',17)}<span>Toàn màn hình</span></button>
      </div>
    </div>
    <div class="knowledge-bar">
      <nav class="tabs knowledge-tabs" aria-label="Chế độ học kiến thức">
        <a href="#knowledge" class="selected">${icon('sparkles',16)} LearnPack <small>mặc định</small></a>
        <a href="#chapters">${icon('book-marked',16)} Tóm tắt Zstudy</a>
        <a href="#cards">${icon('book-copy',16)} Thẻ ghi nhớ</a>
      </nav>
      <div class="knowledge-progress-chip">${icon('book-open',15)}<span><b id="knowledge-progress">${countRead()}/${L.length}</b> bài đã học</span></div>
    </div>
    <div class="knowledge-frame">
      <iframe id="knowledge-frame" title="Zstudy · Tổng hợp kiến thức trong LearnPack" src="/learnpack/index.html${esc(lpHash)}" referrerpolicy="same-origin" allow="fullscreen"></iframe>
      <div class="knowledge-loading" id="knowledge-loading" role="status"><span class="spinner"></span>Đang mở LearnPack…</div>
    </div>
    <div class="knowledge-foot">
      <span>${icon('shield-check',15)} Tiến độ LearnPack được đồng bộ về Zstudy.</span>
      <span>${icon('notebook-text',15)} Ghi chú, lịch ôn lại và đồng hồ tập trung nằm trong LearnPack.</span>
      <span>${icon('book-marked',15)} Cần bản tóm tắt nhanh? <a href="#chapters">Mở Tóm tắt Zstudy</a>.</span>
      <a href="/co2013-learnpack.zip" download title="Tải gói LearnPack để dùng ở nơi khác">${icon('download',15)} Gói học LearnPack (.zip)</a>
    </div>
  </section>`);
  activeFrame=$('#knowledge-frame');
  frameReady=false;
  lastRoute={hash:lpHash,view:lessonId?'lesson':parts[0]==='review'?'review':'dashboard',lessonId:lessonId||null,title:''};
  const loading=$('#knowledge-loading');
  activeFrame.addEventListener('load',()=>{
    hideLoader();
    postTheme();
    syncFromLearnPack().then(r=>{if(r?.changed)updateMeta()});
  });
  // A safety valve so a failed app load doesn't leave a spinner forever.
  setTimeout(()=>{if(!frameReady)hideLoader()},4500);
  paintFullscreen();
  refreshNav();
  updateMeta();
};

/* Keep the shell in step while the learner moves inside the app. */
setInterval(async()=>{
  if(route()[0]!=='knowledge'||!activeFrame?.isConnected)return;
  const r=await syncFromLearnPack();
  if(r?.changed)updateMeta();
  postRouteRequest();
},3000);
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'&&route()[0]==='knowledge')syncFromLearnPack().then(r=>{if(r?.changed)updateMeta()});
});

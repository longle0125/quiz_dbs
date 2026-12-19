// Shared by Zstudy and LearnPack. Every term has a single canonical lesson.
const banks=new Map()
export async function getConcepts(cid){
 if(!banks.has(cid)){
  const request=fetch('/api/subjects/'+encodeURIComponent(cid)+'/concepts').then(async response=>{
   if(!response.ok)return null
   const {terms,lessons}=await response.json()
   if(!terms?.length)return null
   const index=new Map(terms.map(r=>[r[0],r]))
   for(const info of Object.values(lessons)){
    for(const group of ['concepts','related'])info[group]=info[group].map(name=>index.get(name))
   }
   return {terms,lessons,index}
  }).catch(()=>{banks.delete(cid);return null})
  banks.set(cid,request)
 }
 return banks.get(cid)
}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const fold=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d')
const localTerms=d=>[...d.concepts,...d.related]
export function searchConcepts(rows,query){
 const q=fold(query.trim()).replace(/\s+/g,' ')
 if(!q)return rows
 const words=q.split(' ')
 return rows.map(row=>{
  const [name,full,meaning,,aliases]=row
  const names=[name,full,...aliases].filter(Boolean).map(fold)
  const text=names.join(' ')+' '+fold(meaning)
  const rank=names.includes(q)?0:names.some(s=>s.startsWith(q))?1:names.some(s=>s.includes(q))?2:
    text.includes(q)?3:words.every(w=>text.split(/[^\p{L}\p{N}]+/u).some(t=>t.startsWith(w)))?4:5
  return {row,rank}
 }).filter(x=>x.rank<5).sort((a,b)=>a.rank-b.rank).map(x=>x.row)
}
const behavior=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'

// Use only text nodes. Never change Markdown links, option labels, Python source or form controls.
function termLinker(entries){
 const lookup=new Map(entries.map(row=>[fold(row[0]),row]))
 const keys=entries.map(row=>row[0])
 // Match translated names and expansions as aliases. A local term always has priority.
 for(const row of entries){
  for(const alias of [row[1],...row[4]]){
   if(!alias||lookup.has(fold(alias)))continue
   keys.push(alias)
   lookup.set(fold(alias),row)
  }
 }
 const names=keys.map(key=>key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).sort((a,b)=>b.length-a.length)
 const pattern=new RegExp(`(^|[^\\p{L}\\p{N}_])(${names.join('|')})(?=$|[^\\p{L}\\p{N}_])`,'giu')
 return root=>{
  if(!root||!window.NodeFilter||!document.createTreeWalker||!entries.length)return
  const walker=document.createTreeWalker(root,window.NodeFilter.SHOW_TEXT)
  const nodes=[],linked=new Set()
  while(walker.nextNode()){
   const n=walker.currentNode
   if(!n.parentElement.closest('a,button,input,textarea,select,pre,code,summary,script,style,label,svg,.mono,.CodeMirror,[contenteditable]'))nodes.push(n)
  }
  for(const node of nodes){
   const text=node.data,parts=[]
   let prev=0
   for(const match of text.matchAll(pattern)){
    const name=match[2],row=lookup.get(fold(name))
    if(!row||linked.has(row[0]))continue
    // Distinguish common prose such as "ai" from capitalized abbreviations.
    if(/^[A-Z]{2,}$/.test(row[0])&&name!==row[0]&&name.toUpperCase()===row[0])continue
    linked.add(row[0])
    const start=match.index+match[1].length
    const b=document.createElement('button')
    b.className='concept-word'
    b.type='button'
    b.dataset.word=row[0]
    b.textContent=name
    b.title='Tra khái niệm '+row[0]+(row[1]?' · '+row[1]:'')
    b.setAttribute('aria-label','Tra nghĩa của '+name)
    b.setAttribute('aria-haspopup','dialog')
    parts.push(text.slice(prev,start),b)
    prev=start+name.length
   }
   if(parts.length){
    const fragment=document.createDocumentFragment()
    for(const p of [...parts,text.slice(prev)])fragment.appendChild(typeof p==='string'?document.createTextNode(p):p)
    node.parentNode.replaceChild(fragment,node)
   }
  }
 }
}

function mountConcepts({id,meta,tab,prose,lead,rail,practice,signal,notify=()=>{},lessonHref,examples=true}){
 const whole=!id
 const d=whole?{concepts:[],related:[]}:meta[id]
 if((!whole&&!d?.concepts?.length)||!tab||!prose)return
 // Keep the worked example near the problem, outside the list of definitions.
 if(d.example&&examples){
  const example=document.createElement('div')
  example.className='concept-example'
  example.innerHTML='<strong>Ví dụ</strong> '+escape(d.example)
  const problem=prose.querySelector('.case')||prose.querySelector('h3')
  if(problem)problem.before(example)
  else prose.appendChild(example)
 }
 const list=localTerms(d)
 tab.hidden=false
 if(!whole)tab.textContent='Khái niệm · '+list.length
 const annotate=termLinker(list)
 annotate(prose)
 annotate(lead)
 if(practice){
  for(const part of practice.querySelectorAll('.practice>.prose,.explain'))annotate(part)
  const changed=new MutationObserver(records=>{
   for(const record of records)if(record.target.matches?.('.explain'))annotate(record.target)
  })
  changed.observe(practice,{childList:true,subtree:true})
  signal.addEventListener('abort',()=>changed.disconnect())
 }
 if(!window.NodeFilter||!document.createTreeWalker)return
 const dictionary=new Map()
 for(const part of Object.values(meta)){
  for(const row of localTerms(part))dictionary.set(row[0],row)
 }
 const all=Array.from(dictionary.values()).sort(([a],[b])=>a.localeCompare(b,'vi',{numeric:true}))
 if(whole)tab.textContent='Khái niệm · '+all.length
 const main=new Set(d.concepts.map(([k])=>k))
 const inLesson=new Set(list.map(([k])=>k))
 const dialog=document.createElement('dialog')
 if(!dialog.showModal)return
 dialog.className='concept-dict'
 dialog.id='lesson-glossary'
 dialog.setAttribute('aria-labelledby','cd-heading')
 dialog.innerHTML=`<div class="cd-head">
    <h2 id="cd-heading">Khái niệm</h2>
    <button type="button" data-close title="Quay lại (Esc)" aria-label="Đóng khái niệm">Quay lại <span aria-hidden="true">×</span></button>
  </div>
  <input type="search" autocomplete="off" spellcheck="false" placeholder="Tên viết tắt, tên đầy đủ hoặc ý nghĩa" aria-label="Tìm khái niệm">
  <div class="cd-controls">
    <button type="button" data-scope="lesson">Trong bài · ${list.length}</button>
    <button type="button" data-scope="all">Toàn khóa · ${all.length}</button>
  </div>
  <div class="cd-count" role="status"></div>
  <dl class="concept-list" tabindex="0" aria-label="Các khái niệm"></dl>`
 if(whole)dialog.querySelector('.cd-controls').remove()
 document.body.appendChild(dialog)
 tab.setAttribute('aria-haspopup','dialog')
 tab.setAttribute('aria-controls',dialog.id)
 tab.setAttribute('aria-expanded','false')
 const box=dialog.querySelector('input'),rows=dialog.querySelector('dl'),count=dialog.querySelector('.cd-count')
 const withoutTerm=hash=>{
  const [route,query]=hash.split('?'),p=new URLSearchParams(query)
  p.delete('term')
  return route+(p.size?'?'+p:'')
 }
 const base=withoutTerm(location.hash)
 let scope='lesson',selected='',origin,pending,activeWord,frame,flashTimer,closing=false
 function anchors(){
  const links=new Map()
  for(const region of [prose,lead,practice]){
   for(const b of region?.querySelectorAll('.concept-word')||[]){
    if(!links.has(b.dataset.word))links.set(b.dataset.word,b)
   }
  }
  return links
 }

 function render(){
  const q=fold(box.value.trim())
  let items=scope==='all'?all:list
  if(q)items=searchConcepts(items,q)
  else if(selected){
   items=[dictionary.get(selected),...items.filter(r=>r[0]!==selected)]
  }
  const links=anchors()
  for(const b of dialog.querySelectorAll('[data-scope]'))b.setAttribute('aria-pressed',String(b.dataset.scope===scope))
  rows.innerHTML=items.map(([term,name,meaning,owner])=>{
   const target=links.get(term)
   const label=target&&practice?.contains(target)?'Xem trong bài tập':'Xem trong bài'
   const isMain=scope==='lesson'&&main.has(term)
   const lesson=meta[owner]
   const link=lessonHref&&lesson&&owner!==id?
    `<a href="${escape(lessonHref(owner))}" ${whole?'':'target="_blank" rel="noopener"'}>Chương ${lesson.ch} · ${escape(lesson.title)} ${whole?'→':'↗'}</a>`:''
   return `<div class="cd-entry"${term===selected?' data-active':''}>
    <dt>${escape(term)}${isMain?' <small>Trọng tâm</small>':''}${name?`<span>${escape(name)}</span>`:''}</dt>
    <dd>${escape(meaning)}${target?`<button type="button" data-locate="${escape(term)}">${label} <span aria-hidden="true">↗</span></button>`:''}${link}</dd></div>`
  }).join('')
  rows.scrollTop=0
  count.textContent=items.length?(q?`${items.length} kết quả`:selected?`Đang tra ${selected}`:''):
   scope==='lesson'?'Chưa có trong bài này. Thử tìm trong Toàn khóa.':'Chưa tìm thấy. Hãy thử một từ ngắn hơn.'
 }
 // Reuse the illustration column on wide screens without shifting the text.
 // On a narrow screen or in the quiz, show a sheet over the current position.
 function dockable(){
  if(!rail||innerHeight<490||practice?.contains(origin))return false
  const bounds=rail.getBoundingClientRect(),text=prose.getBoundingClientRect()
  return bounds.width>=290&&bounds.left>=text.right&&text.bottom>180
 }
 function place(){
  frame=0
  if(!dialog.open||!dialog.classList.contains('cd-dock'))return
  const bounds=rail.getBoundingClientRect()
  const bar=tab.parentElement.getBoundingClientRect().bottom+12
  const top=Math.min(practice?bar:Math.max(80,Math.min(bounds.top,bar)),innerHeight-360)
  dialog.style.setProperty('--cd-top',`${Math.max(8,top)}px`)
  dialog.style.setProperty('--cd-left',bounds.left+'px')
  dialog.style.setProperty('--cd-width',bounds.width+'px')
 }
 function layout(){
  const dock=dockable()
  if(dialog.open&&dock===dialog.classList.contains('cd-dock'))return place()
  if(dialog.open)dialog.close()
  dialog.classList.toggle('cd-dock',dock)
  rail?.classList.toggle('concept-behind',dock)
  if(dock){
   dialog.show()
   place()
  }else dialog.showModal()
 }
 function mark(b){
  activeWord?.classList.remove('concept-selected')
  activeWord=b
  activeWord?.classList.add('concept-selected')
 }
 function focusWord(b,jump){
  if(!b?.isConnected)return
  if(jump){
   const detail=b.closest('details')
   if(detail)detail.open=true
   b.scrollIntoView({behavior:behavior(),block:'center'})
   mark(b)
   clearTimeout(flashTimer)
   flashTimer=setTimeout(()=>mark(null),1800)
  }
  b.focus({preventScroll:true})
 }
 function hide(){
  closing=false
  mark(null)
  if(!dialog.open)return
  dialog.close()
  rail?.classList.remove('concept-behind')
  tab.setAttribute('aria-expanded','false')
  const done=pending
  pending=null
  if(done)done()
  else focusWord(origin,false)
 }
 function sync(){
  const params=new URLSearchParams(location.hash.split('?')[1])
  const name=params.get('term')
  if(name===null||!dictionary.has(name)&&name!=='')return hide()
  if(!origin?.isConnected)origin=tab
  clearTimeout(flashTimer)
  selected=name
  scope=!whole&&(!name||inLesson.has(name))?'lesson':'all'
  box.value=''
  mark(origin.dataset.word===name?origin:anchors().get(name))
  render()
  tab.setAttribute('aria-expanded','true')
  layout()
  if(name)rows.focus({preventScroll:true})
  else if(matchMedia('(pointer:fine)').matches)box.focus({preventScroll:true})
  rows.scrollTop=0
 }
 function open(b){
  if(closing)return
  origin=b
  const q=new URLSearchParams(base.split('?')[1])
  q.set('term',b.dataset.word||'')
  if(dialog.open)history.replaceState(history.state,'',base.split('?')[0]+'?'+q)
  else history.pushState({...history.state,nsTerms:true},'',base.split('?')[0]+'?'+q)
  sync()
  notify()
 }
 function close(after){
  if(!dialog.open)return after?.()
  if(closing)return
  closing=true
  pending=after
  // One entry per lookup session. Switching words never adds another Back step.
  if(history.state?.nsTerms)history.back()
  else{
   history.replaceState(history.state,'',base)
   hide()
   notify()
  }
 }
 for(const region of [prose,lead,practice]){
  region?.addEventListener('click',e=>{
   const b=e.target.closest('button[data-word]')
   if(b)open(b)
  },{signal})
 }
 tab.addEventListener('click',()=>dialog.open?close():open(tab),{signal})
 box.oninput=render
 dialog.addEventListener('click',e=>{
  const scopeButton=e.target.closest('[data-scope]')
  if(scopeButton){
   scope=scopeButton.dataset.scope
   if(scope==='lesson'&&!inLesson.has(selected))selected=''
   render()
   return
  }
  const link=e.target.closest('[data-locate]')
  if(link){
   const target=origin?.dataset.word===link.dataset.locate?origin:anchors().get(link.dataset.locate)
   close(()=>focusWord(target,true))
   return
  }
  if(e.target.closest('[data-close]'))return close()
  if(e.target===dialog){
   const r=dialog.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
  }
 })
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
 document.addEventListener('keydown',e=>{
  if(!dialog.open||e.isComposing||document.querySelector('dialog[open]:not(.concept-dict):modal'))return
  if(e.key==='Escape'){
   e.preventDefault()
   e.stopImmediatePropagation()
   close()
  }else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
   e.preventDefault()
   e.stopImmediatePropagation()
   box.focus()
   box.select()
  }
 },{capture:true,signal})
 dialog.addEventListener('keydown',e=>e.stopPropagation())
 window.addEventListener('scroll',()=>{
  if(dialog.open&&!frame)frame=requestAnimationFrame(place)
 },{passive:true,signal})
 const adjust=()=>{if(dialog.open)layout()}
 window.addEventListener('resize',adjust,{signal})
 const resize=window.ResizeObserver&&rail?new ResizeObserver(adjust):null
 if(resize)resize.observe(rail)
 signal.addEventListener('abort',()=>{
  clearTimeout(flashTimer)
  if(frame)cancelAnimationFrame(frame)
  resize?.disconnect()
  dialog.parentNode?.removeChild(dialog)
 })
 // Window listeners run in registration order here. The host router asks
 // the open glossary first so Back never remounts a quiz or an editor.
 dialog.syncHash=e=>{
  const before=new URL(e.oldURL).hash,after=new URL(e.newURL).hash
  if(withoutTerm(before)!==base||withoutTerm(after)!==base||before===after)return
  sync()
  notify()
  return true
 }
 sync()
 return {sync,close,annotate,get visible(){return dialog.open}}
}

export {mountConcepts}
export async function attachLesson(cid,id,signal){
 const tab=document.querySelector('#lp-concepts')
 if(!tab||!cid||!(/^[a-z][a-z0-9-]{0,47}$/).test(cid))return
 const bank=await getConcepts(cid)
 if(signal.aborted||!tab.isConnected||!bank||(id&&!bank.lessons[id]))return
 const prose=document.querySelector(id?'#step-read .prose':'#main .hero')
 const practice=document.querySelector('#practice')
 return mountConcepts({id,meta:bank.lessons,tab,prose,practice,signal,
   lessonHref:lesson=>'#/'+cid+'/l/'+lesson,
   notify:()=>window.ZstudyBridge?.announce()})
}

import {$,esc,norm,icon,link,cmd,closeDialog,on,go,roman,data,sourceLabel,refs} from './core.js'


 let catalog
 const meta=id=>data.sources[id]
 const slideKeys=()=>['sy','0',...roman.slice(1).flatMap(n=>Object.keys(data.sources).filter(k=>k.split('.')[0]===n))]
 function lookup(input){
  const queries=Array.from(new Set(norm(input).match(/[a-z0-9_]{2,42}/g)||[]))
  if(!queries.length)return []
  return slideKeys().flatMap(k=>{
   const list=[]
   for(let p=1;p<=meta(k).pages;p++){
    const t=catalog[k+'-'+p]
    if(!t||!queries.every(term=>t.includes(term)))continue
    const l=data.lessons.find(l=>l.refs.some(([key,a,b])=>key===k&&a<=p&&p<=b))
    const title=l?.title||(k==='sy'?'Đề cương học phần':k==='0'?'Tổng quan môn học':sourceLabel(k))
    const priority=queries.filter(term=>t.split(' ').slice(0,14).includes(term)).length
    list.push({k,p,title,priority})
   }
   return list
  }).sort((a,b)=>b.priority-a.priority)
 }
 async function readIndex(){
  if(!catalog){
   const response=await fetch('/slide-index.json')
   if(!response.ok)throw Error('slide-index')
   catalog=await response.json()
  }
 }
 const result=({k,p,title})=>cmd('slide:'+k+':'+p,`<span class="badge">${esc(k==='sy'?'ĐC':k)} · tr. ${p}</span><span class="grow">${esc(title)}</span>${icon('chevron-right',16)}`,'','outline-link hit-slide')
 on('slide-filter',()=>`<div class="panel pad gapbelow"><h2>Tìm trong slide và đề cương</h2>
  <p>Nhập từ khóa như <b>Root Port</b>, <b>SNMPv3</b> hoặc <b>dự phòng</b>. Các trang ảnh đã được nhận dạng chữ trên máy. Hãy xem bản gốc vì kết quả có thể thiếu hoặc sai ký tự.</p>
  <div class="fields"><input type="search" id="slideq" aria-label="Từ khóa trong slide" placeholder="Tìm có dấu hoặc không dấu…">
  <select aria-label="Chọn bộ slide" id="slidechoose"><option value="">Tất cả bộ slide và đề cương</option>${slideKeys().map(k=>`<option value="${k}">${esc(sourceLabel(k))}</option>`).join('')}</select></div>
  <div id="slidematches" aria-live="polite"></div></div>`)
 let initial=''
 on('slide-ready',()=>{
  const input=$('#slideq'),filter=$('#slidechoose'),out=$('#slidematches')
  let timer
  const update=async()=>{
   const q=input.value.trim()
   const id=filter.value
   if(!q){out.innerHTML='';return}
   try{
    await readIndex()
    if(input.value.trim()!==q||filter.value!==id)return
    const rows=lookup(q).filter(r=>!id||r.k===id)
    out.innerHTML=`<p class="smalltext">${rows.length} trang khớp từ khóa · Sắp xếp theo từ ở đầu trang</p><div class="toc">${rows.map(result).join('')}</div>`
   }catch{out.textContent='Không tải được chỉ mục slide. Bạn vẫn có thể mở từng bộ ở bên dưới.'}
  }
  input.oninput=()=>{clearTimeout(timer);timer=setTimeout(update,140)}
  filter.onchange=update
  if(initial){input.value=initial;initial='';update()}
 })
 on('slidefind',()=>{initial=$('#search').value;closeDialog();go('book/slides')})
 on('quickslides',async q=>{
  const el=$('#quickslides')
  if(!el)return
  const all=cmd('slidefind','Tra trong slide và đề cương','panels-top-left','outline-link')
  el.innerHTML=all
  if(q.length<2)return
  try{
   await readIndex()
   if(!el.isConnected)return
   const hits=lookup(q)
   el.innerHTML=hits.slice(0,3).map(result).join('')+cmd('slidefind',hits.length?'Xem cả '+hits.length+' trang':'Tìm trong slide và đề cương','panels-top-left','outline-link')
  }catch{}
 })

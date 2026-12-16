// The upstream Quizdown engine runs on an isolated localhost port.
const pick=s=>document.querySelector(s)
const names=['Tổng quan','Dự phòng lớp 2','Dự phòng lớp 3','IP và VLAN','Giám sát và phân tích','NMS','Bảo mật','Cấu hình và tự động hóa','SDN và đám mây']
const params=new URLSearchParams(location.search)
const chapter=Math.min(9,Math.max(1,parseInt(params.get('ch'),10)||1))
const select=pick('#unit'),notice=pick('#notice'),deck=pick('#deck')
names.forEach((s,i)=>select.add(new Option((i+1)+'. '+s,String(i+1),false,i+1===chapter)))
select.onchange=()=>{params.set('ch',select.value);location.search=params}
const load=async()=>{
 const md=await fetch('/quizdown.json').then(r=>r.json()).then(list=>list[chapter-1])
 pick('#md').textContent=md
 const script=document.createElement('script')
 const local=params.get('engine')==='local'
 script.src=local?'/quizdown.js':'https://cdn.jsdelivr.net/npm/quizdown@latest/public/build/quizdown.js'
 script.referrerPolicy='no-referrer'
 let offline=false
 const fallback=()=>{
  if(offline)return
  offline=true
  notice.textContent='Không tải được Quizdown gốc. Đang dùng trình luyện Markdown của NetStudy trên máy. Kết quả chỉ giữ trong lượt này.'
  simpleReader(md)
 }
 const timeout=setTimeout(fallback,6000)
 script.onerror=()=>{clearTimeout(timeout);fallback()}
 script.onload=()=>{
  if(offline)return
  clearTimeout(timeout)
  try{
   const target=document.createElement('div')
   target.className='quizdown'
   target.textContent=md
   deck.replaceChildren(target)
   const app=window.quizdown.createApp(md,target,{primaryColor:'#275be1',secondaryColor:'#eef3ff',textColor:'#142445'})
   if(!app){fallback();return}
   notice.textContent='Quizdown · '+(local?'Bản cài trên máy':'Bản trực tuyến')+' · Câu hỏi chương '+chapter
   setTimeout(()=>{if(!target.shadowRoot?.querySelector('button,input,form'))fallback()},2200)
  }catch{fallback()}
 }
 notice.textContent='Đang mở Quizdown '+(local?'cục bộ…':'từ jsDelivr…')
 document.head.append(script)
}
function simpleReader(md){
 const list=md.split(/^### /m).slice(1).map(s=>{
  const [text,...lines]=s.trim().split('\n')
  return {text,opts:lines.filter(x=>x.startsWith('1. [')).map(x=>({text:x.slice(7),good:x.startsWith('1. [x]')}))}
 })
 let i=0,ok=0
 function draw(){
  const current=list[i]
  deck.innerHTML='<article class="offline"><small></small><h2></h2><div></div><p role="status"></p><button id="next" disabled></button></article>'
  const next=pick('#next')
  pick('small').textContent='Câu '+(i+1)+' / '+list.length
  pick('h2').textContent=current.text
  for(const opt of current.opts){
   const btn=document.createElement('button')
   btn.textContent=opt.text
   btn.dataset.key=String(opt.good)
   btn.onclick=()=>{
    for(const b of deck.querySelectorAll('div button')){
     b.disabled=true
     if(b.dataset.key==='true')b.className='good'
    }
    if(opt.good)ok++
    else btn.className='bad'
    pick('.offline p').textContent=(opt.good?'Chính xác':'Chưa đúng')+' · '+ok+' / '+(i+1)+' câu đúng'
    next.disabled=false
   }
   pick('.offline div').append(btn)
  }
  next.textContent=i+1===list.length?'Làm lại chương':'Câu tiếp'
  next.onclick=()=>{i++;if(i===list.length){i=0;ok=0}draw()}
 }
 draw()
}
load().catch(()=>notice.textContent='Không mở được bộ Markdown. Kiểm tra máy chủ rồi tải lại trang.')

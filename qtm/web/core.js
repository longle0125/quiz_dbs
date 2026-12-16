export const $=(sel,el=document)=>el.querySelector(sel)
export const $$=(sel,el=document)=>Array.from(el.querySelectorAll(sel))
export const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
export const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d')
export const icon=(n,size=19)=>'<svg aria-hidden="true" class="ico" width="'+size+'" height="'+size+'"><use href="/icons.svg#'+n+'"></use></svg>'
export const mark=(n,c=1)=>'<span class="stamp c'+c+'">'+icon(n,22)+'</span>'
export const link=(to,label,ic='',cl='btn')=>'<a class="'+cl+'" href="#'+esc(to)+'">'+(ic?icon(ic):'')+label+'</a>'
export const cmd=(action,label,ic='',cl='btn',extra='')=>'<button type="button" class="'+cl+'" data-act="'+esc(action)+'" '+extra+'>'+(ic?icon(ic):'')+label+'</button>'
export const only=(action,title,ic,cl='icon-btn')=>cmd(action,'',ic,cl,'aria-label="'+esc(title)+'" title="'+esc(title)+'"')
export const empty=(ic,title,desc='',more='')=>'<div class="empty panel">'+mark(ic)+'<h2>'+title+'</h2><p>'+desc+'</p>'+more+'</div>'
export const bar=(a,b)=>'<div class="meter" aria-hidden="true"><i style="width:'+pct(a,b)+'%"></i></div>'
export const pct=(a,b)=>b?Math.round(a/b*100):0
export const heading=(label,title,sub='',extra='')=>'<div class="pagehead"><div><div class="eyebrow">'+label+'</div><h1>'+title+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</div>'+extra+'</div>'
export const shuffle=arr=>{
 const a=arr.slice()
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
export const openDialog=(s,cl='')=>{
 const d=$('#overlay'); d.className=cl; d.innerHTML=s
 if(!d.open)d.showModal()
 d.scrollTop=0
}
export const closeDialog=()=>{const d=$('#overlay');if(d.open)d.close();d.innerHTML=''}
export const dialogHead=(name,extra='')=>'<div class="dialoghead"><h2>'+name+'</h2><div class="actions">'+extra+only('close','Đóng','x')+'</div></div>'
let toastTimer
export const toast=s=>{
 const t=$('#toast');t.textContent=s;t.classList.add('visible')
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),3200)
}
export const events={}
export const on=(name,fn)=>events[name]=fn
export const emit=(name,...args)=>events[name]?.(...args)
export const route=()=>location.hash.slice(1).split('/')
export const go=to=>{if(location.hash==='#'+to)emit('render');else location.hash=to}
export const view=html=>{$('#view').innerHTML=html}
export const roman='0 I II III IV V VI VII VIII IX'.split(' ')
export const icons=['','network','layers','route','binary','activity','monitor-cog','shield-check','square-terminal','cloud']
export const data={chapters:[],lessons:[],questions:[],q:{},l:{},cards:[],labs:[]}
export const KEY='netstudy-co3151-v1'
export const fresh=()=>({done:{},saved:{},notes:{},record:{},history:[],flash:{},draft:{},passed:{},theme:'light',last:'oamp',session:null})
export const state=fresh()
// Read only after the catalog is available so question and lesson IDs can be validated.
export function readProgress(raw){
 const next=raw?emit('validate-progress',JSON.parse(raw)):fresh()
 if(!next)throw Error('Dữ liệu không hợp lệ.')
 Object.assign(state,next)
}
export function save(){
 try{localStorage.setItem(KEY,JSON.stringify(state));return true}
 catch{toast('Không thể lưu vào trình duyệt. Hãy xuất tiến độ để giữ bản sao.');return false}
}
export function init([course,meta,sources,examples,status]){
 Object.assign(data,{sources,examples,status,course})
 course.sections.forEach((s,i)=>{
  const ch={n:i+1,title:s.title.split('. ').slice(1).join('. '),summary:s.summary,lessons:[],questions:[],cards:[]}
  data.chapters.push(ch)
  for(const item of s.lessons){
   const l={...item,...meta[item.id],n:i+1,idx:data.lessons.length,questions:[],labs:[]}
   data.l[l.id]=l;data.lessons.push(l); ch.lessons.push(l)
   for(const p of item.practice){
    const obj={...p,n:i+1,lesson:item.id}
    if(p.type==='quiz'){
     obj.applied=l.applied?.includes(p.id)??false
     data.questions.push(obj);data.q[p.id]=obj;l.questions.push(obj);ch.questions.push(obj)
    }else{
     obj.name=p.id.slice(4).replaceAll('-','_')
     data.labs.push(obj);l.labs.push(obj)
    }
   }
   l.terms.forEach(([term,desc],j)=>{
    const card={id:l.id+'-'+j,lesson:l.id,term,desc,n:l.n}
    data.cards.push(card);ch.cards.push(card)
   })
   l.search=norm([l.title,l.lead,...l.terms.flat(),l.case,l.answer,l.code,l.warn,...l.questions.map(q=>q.question)].join(' '))
  }
 })
 try{readProgress(localStorage.getItem(KEY))}
 catch{toast('Không đọc được tiến độ cũ. Nếu có bản sao, hãy nhập lại từ Lưu & khôi phục.')}
}
export const progress=(list=data.lessons)=>list.filter(l=>state.done[l.id]).length
export const known=q=>state.record[q.id]?.ok
export const wrong=()=>data.questions.filter(q=>known(q)===false)
export const saved=()=>data.questions.filter(q=>state.saved[q.id])
export const cname=n=>'Chương '+roman[n]
export const chapOptions=(n,all='Tất cả chương')=>'<option value="0">'+all+'</option>'+data.chapters.map(c=>'<option value="'+c.n+'" '+(c.n===+n?'selected':'')+'>'+roman[c.n]+'. '+esc(c.title)+'</option>').join('')
export const sourceLabel=id=>id==='0'?'Giới thiệu':id==='sy'?'Syllabus':data.sources[id]?.title||id
export const pdf=(id,p=1,title='PDF gốc')=>'<a class="btn small" target="_blank" rel="noopener" href="/pdf/'+id+'#page='+p+'">'+icon('external-link',15)+esc(title)+'</a>'
export const refs=(l)=>'<div class="refs">'+l.refs.map(([id,a,b])=>{
 const label=esc(sourceLabel(id))+' · tr. '+a+(a===b?'':'–'+b)
 return data.sources[id].toc?pdf(id,a,label):cmd('slide:'+id+':'+a+':'+a+':'+b,label,'panels-top-left','btn small tint')
}).join('')+'</div>'
export const fileDownload=(name,obj)=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([typeof obj==='string'?obj:JSON.stringify(obj,null,2)],{type:'application/octet-stream'}))
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
export const when=stamp=>new Date(stamp).toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})
export const score=(a,b)=>b?(a*10/b).toFixed(2).replace('.',','):'0'
export const duration=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
export const localDate=()=>new Date().toLocaleDateString('sv-SE')

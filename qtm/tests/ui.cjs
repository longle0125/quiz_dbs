'use strict'
// Integration smoke test for Node 22+ using @mixmark-io/domino 2.2.0 and a live local server.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const dom=require(process.env.DOMINO_PATH?path.resolve(process.env.DOMINO_PATH):'@mixmark-io/domino')
const address=process.env.NETSTUDY_ADDRESS||'http://127.0.0.1:3151'
const page=fs.readFileSync(path.join(__dirname,'../web/index.html'),'utf8')
const window=global.window=dom.createWindow(page,address+'/')
global.document=window.document
let hash=''
global.location={origin:address,get hash(){return hash},set hash(s){hash='#'+s.replace(/^#/,'')}}
const local=new Map()
global.localStorage={getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v)}
const fetch=global.fetch
global.fetch=(p,opts={})=>fetch(new URL(p,address),{...opts,headers:{Origin:address,...opts.headers}})
window.scrollTo=()=>{}
global.setInterval=()=>0
const el=window.HTMLElement.prototype
for(const attr of ['scrollTop','clientHeight','offsetTop'])Object.defineProperty(el,attr,{value:0,writable:true})
Object.defineProperty(el,'dataset',{get(){
 const e=this
 return new Proxy({},{get:(_,k)=>e.getAttribute('data-'+k),set:(_,k,v)=>{e.setAttribute('data-'+k,v);return true}})
}})
Object.defineProperty(window.HTMLSelectElement.prototype,'value',{get(){
 const option=this.querySelector('option[selected]')||this.querySelector('option')
 return this._val??option?.getAttribute('value')??option?.textContent
},set(x){this._val=String(x)}})
Object.defineProperties(document.querySelector('dialog'),{showModal:{value(){this.open=true}},close:{value(){this.open=false}}})
window.HTMLFormElement.prototype.checkValidity=()=>true
async function waitFor(test){
 for(let n=0;n<200;n++){if(test())return;await new Promise(r=>setTimeout(r,25))}
 throw Error('Timed out: '+test.toString())
}
;(async()=>{
 const {emit,data,state,$,$$,KEY,wrong}=await import('../web/core.js')
 await import('../web/app.js')
 await waitFor(()=>data.course)
 const click=action=>{
  const b=$(`[data-act="${action}"]`);assert(b,`Missing action ${action}`)
  assert(!b.disabled,`Disabled button: ${action}`)
  b.dispatchEvent(new window.Event('click',{bubbles:true,cancelable:true}))
 }
 const render=(to)=>{
  if(to!=null)location.hash=to
  emit('render')
  assert($('#view').textContent.trim().length>10,'Empty '+location.hash)
  assert(!$('#view').innerHTML.includes('undefined'),`undefined in ${location.hash}`)
  assert(!$('#view').textContent.includes('Không mở được khóa học'))
  const ids=$$('[id]').map(e=>e.id)
  assert.equal(ids.length,new Set(ids).size,`Duplicate IDs at ${location.hash}`)
 }
 assert.equal(data.chapters.length,9)
 assert($('.hero'),'Home loaded')
 console.log('Home',data.lessons.length,data.cards.length,data.questions.length)
 for(const t of ['home','chapters','quiz','exam','cards','cards/due','book/intro','book/slides','book/books','history','saved','saved/stars','saved/notes','labs','labs/cli','labs/python','labs/sim','tools','tools/ccna','tools/learnpack','tools/quizdown','settings']) render(t)
 for(const c of data.chapters){
  render('chapters/'+c.n);assert.equal($$('.lessonrow').length,c.lessons.length)
  render('quiz/ch/'+c.n);assert.equal(+$('#quantity').value,c.questions.length)
  render('cards/'+c.n);assert($('.flashcard'))
  render('labs/ch/'+c.n);assert($('.chaptertile'),'Empty lab chapter '+c.n)
 }
 for(const l of data.lessons){
  render('lesson/'+l.id)
  const [k,a,b]=l.refs[0]
  assert.equal($$('.content section').length,l.terms.length)
  click('slide:'+k+':'+a+':'+a+':'+b)
  assert($('#overlay').open)
  assert.equal(+$('#page').value,a)
  if(b>a){click('step:1');assert.equal(+$('#page').value,a+1)}
  click('close')
  click('done:'+l.id);assert(state.done[l.id])
 }
 $('#note').value='a <p> & \n🔬';$('#note').oninput({target:$('#note')});render('saved/notes');assert.equal($('.preserve').textContent,'a <p> & \n🔬')
 click('theme');assert.equal(document.documentElement.dataset.theme,'dark');click('theme')
 click('search');$('#search').value='du phong';$('#search').oninput();assert($('#matches a'));click('close')
 render('book/books')
 $('#bookq').value='GetBulk';$('#bookq').oninput()
 await waitFor(()=>$('#bookres .tocline'));assert($('#bookres').textContent.trim())
 console.log('Chapters, lessons, slide pages, notes, book search passed.')
 render('cards');click('flip');assert($('.def'));click('rate:1');assert.equal(Object.keys(state.flash).length,1)
 render('quiz');click('qty:10');click('start');render()
 assert.equal(state.session.items.length,10)
 const q=state.session.items[0],ans=data.q[q.id].answer
 click('star:'+q.id);click('flag');click('answer:'+q.order.indexOf((ans+1)%4))
 assert.equal(wrong().length,1);assert($('.feedback.bad'))
 click('jump:1');click('answer:'+state.session.items[1].order.indexOf(data.q[state.session.items[1].id].answer));assert($('.feedback.ok'))
 click('finish');click('blank');assert.equal(state.session.i,2)
 click('finish');click('submit');render()
 assert($('.resulthead'));click('review:'+q.id);assert(!$('#reveal-'+q.id).hidden)
 render('saved/stars');assert.equal($$('.review').length,1)
 render('quiz/wrong');click('start');render()
 const item=state.session.items[0]
 click('answer:'+item.order.indexOf(data.q[item.id].answer))
 click('finish');click('submit');render()
 assert(!wrong().some(qq=>qq.id===q.id))
 render('exam')
 click('start');render()
 const s=state.session
 assert.equal(s.items.length,60);assert.equal(s.end-s.start,5400000)
 for(const c of data.chapters)assert([6,7].includes(s.items.filter(r=>data.q[r.id].n===c.n).length))
 for(const [i,r] of s.items.entries()){
  if(i)click('jump:'+i)
  click('answer:'+r.order.indexOf(data.q[r.id].answer))
  assert(!$('.feedback'))
 }
 assert.deepEqual(JSON.parse(local.get(KEY)).session,s)
 click('finish');click('submit');render()
 assert.equal(state.history[0].items.filter(r=>r.ok).length,60)
 assert($('.resultnum').textContent.includes('10,00'))
 render('exam');click('start');render();state.session.end=Date.now()-1;emit('tick');render()
 assert(state.history[0].expired)
 console.log('Flashcards, quiz, mistake review, timed exam and expiry passed.')
 render('labs/cli')
 const ids=$$('.chaptertile').map(el=>el.getAttribute('href').split('/').pop());assert.equal(ids.length,10)
 for(const id of ids){
  render('labs/terminal/'+id)
  const send=line=>{$('#cline').value=line;$('#console').onsubmit({preventDefault(){}})}
  send('???');send('unexpected');assert($('#log').textContent.includes('%'))
  const lines=$('.tocblock pre').textContent.trim().split('\n')
  lines.forEach(send)
  assert(state.passed['cli-'+id],id+' failed: '+$('#log').textContent)
  assert.equal($$('#checklist .green').length,$$('#checklist .hint').length)
  click('reset-cli');assert.equal($('#prompt').textContent,'SW1>')
 }
 console.log('Passed',ids.length,'CLI solutions.')
 render('labs/sim')
 const sims=$$('.chaptertile').map(el=>el.getAttribute('href').split('/').pop());assert.equal(sims.length,10)
 for(const id of sims){
  render('labs/interactive/'+id)
  assert(!$('#simout>p.red'),id+': '+$('#canvas').textContent)
  assert($('#simout h2')||$('#resp h2'),id)
  const input=(k,v)=>{$('#'+k).value=v;$('#simform')?.onchange()}
  const out=()=>$('#simout').textContent
  switch(id){
   case 'stp':assert(out().includes('Root Bridge · A'));input('pC',0);assert(out().includes('Root Bridge · C'));break
   case 'ip':assert(out().includes('172.16.32.0/20'));input('ip','192.0.2.1/31');assert(out().includes('192.0.2.0 → 192.0.2.1'));input('ip','bad');assert($('#simout .red'));break
   case 'plan':assert(out().includes('212/256'));input('teams','100,200');assert($('#simout .red'));break
   case 'rate':assert(out().includes('50 Mb/s'));input('old',4294967295);input('now',1);assert(out().includes('2 × 8'));break
   case 'fail':click('uplink');assert(out().includes('R2 đang Active'));click('uplink');assert(out().includes('R1 đang Active'));break
   case 'policy':assert(out().includes('PERMIT'));input('src','192.0.2.32');assert(out().includes('DENY'));break
   case 'sla':assert(out().includes('22,2 phút'));input('used',44);assert(out().includes('Vượt'));break
   case 'trace':input('ack',261);input('rtt',32);assert(out().includes('Đúng cả hai'));break
   case 'dashboard':click('diagnose:0');click('noc-scene:1');click('diagnose:2');click('noc-scene:2');click('levels:80:79');assert($('#noc-alert').textContent.includes('4 lần bật'));click('levels:80:60');assert($('#noc-alert').textContent.includes('2 lần bật'));click('diagnose:1');assert(state.passed['sim-dashboard']);break
   case 'rest':input('verb','POST');click('request');assert($('#resp').textContent.includes('201 Created'));input('uri','/devices/3');input('verb','DELETE');click('request');assert($('#resp').textContent.includes('204'));break
  }
 }
 console.log('Passed',sims.length,'simulations.')
 for(const lab of data.labs){
  render('labs/code/'+lab.name)
  $('#source').value=lab.solution;$('#source').oninput()
  await emit('runcode','0')
  assert($('#feedback .green'),lab.name+' '+$('#feedback').textContent)
  await emit('runcode','1');assert(state.passed['python-'+lab.name])
  assert(!$('#feedback .red'))
 }
 console.log('Passed',data.labs.length,'Python exercises with live grading.')
 render('settings')
 const backup=JSON.stringify({version:1,course:'co3151',state})
 click('reset');click('replace');assert.equal(state.history.length,0)
 await $('#restore').onchange({target:{files:[{text:async()=>backup,size:backup.length}]}})
 click('replace')
 assert(state.history.length>0);assert.equal(Object.keys(state.done).length,data.lessons.length)
 console.log('Backup and restore passed.')
 process.exit(0)
})().catch(e=>{console.error(e.stack,location.hash);process.exit(1)})

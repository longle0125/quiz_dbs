// CO3151 adapter for LearnPack's worker, isolated from the study origin.
'use strict'
let busy=false
window.addEventListener('message',async event=>{
 if(event.source!==parent||parent===window||!/^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(event.origin))return
 const job=event.data
 if(!job||job.tag!=='netstudy-python'||!Number.isSafeInteger(job.seq))return
 const reply=payload=>parent.postMessage({seq:job.seq,tag:job.tag,...payload},event.origin)
 if(job.mode==='hello'){reply({ready:!!window.WebRunner});return}
 if(busy||typeof job.code!=='string'||job.code.length>12000||!['run','check','warm'].includes(job.mode))return
 if(job.mode==='check'&&(typeof job.tests!=='string'||job.tests.length>16000))return
 try{
  busy=true
  const result=await window.WebRunner.run({lang:'python',mode:job.mode,code:job.code,tests:job.tests||'',support:{},requirements:[]})
  const clip=s=>String(s||'').slice(0,18000)
  reply({result:{...result,stdout:clip(result.stdout),stderr:clip(result.stderr),results:result.results?.slice(0,30).map(r=>({name:clip(r.name),passed:r.passed===true,error:clip(r.error)}))}})
 }catch(e){reply({error:String(e).slice(0,350)})}
 finally{busy=false}
})

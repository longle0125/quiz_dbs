async () => {
  const {Q,qs,ls,sources,state,C} = await import('/core.js');
  const {exams,newSession,weight,summary,answered,pending,fraction} = await import('/assessment.js');
  const {solveFD,solveBlocks}=await import('/tools.js');
  const ok=(test,why)=>{if(!test)throw Error('Check failed: '+why)};
  const equal=(a,b,why)=>ok(JSON.stringify(a)===JSON.stringify(b),why+' ('+JSON.stringify(a)+' != '+JSON.stringify(b)+')');
  const keys={'hk191':'EABBCBEDCDDBDEBCDAACDCCACDCBCDDDADCDACDB','f22':'BAABCCDBBDACADCBBAADDCABDAABCDCBCAC'};
  const seen=new Set();
  for(const x of exams){
    const s=newSession('exam',x.title,x.ids,x);
    const n=x.id==='hk191'||x.auto?40:37;
    equal(x.ids.length,n,x.title+' count');
    equal(new Set(x.ids).size,n,x.title+' uniqueness');
    equal(summary(s).display,'0 / 10','initial');
    if(!x.source){
      const chapters=new Set(x.ids.map(id=>qs.get(id).ch));
      equal(chapters.size,C.length,x.title+' chapters');
    }
    for(const [index,id] of x.ids.entries()){
      ok(!seen.has(id),'repeated in different forms '+id);
      seen.add(id);
      const q=qs.get(id);
      ok(q&&q.ref.length&&q.why&&ls.has(q.lesson),id);
      if(q.kind==='choice'){
         ok(q.answer>=0&&q.answer<q.options.length,id+' number of options');
         if(q.paper){
           equal(q.options[q.answer],keys[x.id][index],id+' official key');
           equal(q.options.length,x.id==='hk191'&&![22,24,25,26].includes(index+1)?5:4,id+' options');
           ok(q.parts.length>0,'missing crop '+id);
           for(const [p,x1,y1,x2,y2] of [...q.common,...q.parts]){
             ok(p>0&&p<=sources[q.paper].pages&&x1>=0&&x1<x2&&x2<=1000&&y1>=0&&y1<y2&&y2<=1000,id+' bounds');
           }
         }
         s.answers[id]=q.also??q.answer;
      }else if(q.kind==='short')s.answers[id]=q.accept[0];
      else {
         s.answers[id]='test';ok(pending(s,q),'waiting '+id);
         s.rubrics[id]={ticks:q.rubric.map(()=>true),graded:true};
         ok(!pending(s,q),'graded '+id);
      }
      equal(fraction(s,q),1,'correct '+id);
    }
    equal(summary(s).display,'10 / 10','final score');
    equal(summary(s).right,n,'all correct');
  }
  for (const q of Q){
    const s=newSession('practice','test',[q.id]);
    equal(answered(s,q.id),false,'blank '+q.id);
    equal(fraction(s,q),0,'empty score');
    if(q.kind==='choice'){
       s.answers[q.id]=(q.answer+1)%q.options.length;
       equal(fraction(s,q),0,'wrong answer '+q.id);
    }else if(q.kind==='short'){
       s.answers[q.id]=/^\d+$/.test(q.accept[0])?'0'+q.accept[0]:'{'+[...q.accept[0].toLowerCase()].reverse().join(', ')+'}';
       equal(fraction(s,q),1,'normalized '+q.id);
       s.answers[q.id]=' ';
       equal(fraction(s,q),0,'blank '+q.id);
    }
  }
  for (const [r,f,x,d,keys,nf,lossless,lost] of [
    ['ABCDE','AB -> C, CD -> E, DE -> B','AD','',['ABD','ACD','ADE'],'3NF'],
    ['ABC','AB -> C, C -> B','C','AC,BC',['AB','AC'],'3NF',true,['AB → C']],
    ['ABC','A -> B, B -> C','A','AB, BC',['A'],'2NF',true,[]],
    ['ABC','A -> C','B','AB,BC',['AB'],'1NF',false,['A → C']],
    ['ABCD','A -> B, B -> A, C -> D, D -> C','AD','AB,CD',['AC','AD','BC','BD'],'3NF',false,[]],
    ['ABCD','','B','',['ABCD'],'BCNF'],
    ['ABC','A -> B, BC -> A, B -> C','B','',['A','B'],'BCNF']
  ]){
    const result=solveFD(r,f,x,d);
    equal(result.keys.sort(),keys.sort(),r+' keys');
    equal(result.nf,nf,r+' NF');
    if(d){
       equal(result.decomposition.lossless,lossless,r+' lossless');
       equal(result.decomposition.lost,lost,r+' lost');
    }
  }
  let throws=0;
  for (const args of [['ABC','A -> Z','A'],['ABCDEFGHIJKLM','A -> B','A'],['ABC','A B','A'],['ABC','','B','A,B']]){
    try{solveFD(...args)}catch{throws++}
  }
  equal(throws,4,'validation');
  const a={B:512,R:116,r:30000,V:9,P:6,Pr:7,type:'secondary'};
  const b=solveBlocks(a);
  equal([b.bfr,b.blocks,b.firstSize,b.bfi,b.fan,b.levels,b.total,b.io,b.order,b.leaf],[4,7500,16,32,34,[938,28,1],967,4,34,31],'index arithmetic');
  const h=solveBlocks({...a,V:13,R:45,type:'primary'});
  equal([h.bfr,h.blocks,h.bfi,h.levels,h.i1],[11,2728,26,[105,5,1],8],'HK191');
  return {forms:exams.length,ids:seen.size,custom:Q.length,papers:qs.size-Q.length};
}

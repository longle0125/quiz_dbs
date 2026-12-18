import {$,$$,icon,esc,act,screens,main,state,save,head,action,refs,nfmt} from './core.js';

const examples=[
 ['ABCDE','AB → C, CD → E, DE → B','ABD',''],
 ['ABC','AB → C, C → B','C','AC, BC'],
 ['ABCDEFGHIJ','AB → C, A → DE, B → F, F → GH, D → IJ','AB',''],
 ['ABCD','A → B, B → A, C → D, D → C','AD','AB, CD']
];
const letters=v=>v.toUpperCase().replace(/[{}\s]/g,'');
export function solveFD(rel,input,start,split=''){
 const attrs=[...new Set(letters(rel).replaceAll(',',''))].sort();
 if(!/^[A-Z]{1,12}$/.test(attrs.join('')))throw Error('Nhập 1–12 thuộc tính khác nhau, mỗi thuộc tính là một chữ cái A–Z.');
 const all=(1<<attrs.length)-1;
 const mask=value=>{
   const s=letters(value).replaceAll(',','');
   if(!s||s==='∅')return 0;
   return [...s].reduce((acc,c)=>{
      const j=attrs.indexOf(c);if(j<0)throw Error('Thuộc tính “'+c+'” không có trong R.');
      return acc|(1<<j);
   },0);
 };
 const fmt=m=>attrs.filter((x,k)=>m&(1<<k)).join('')||'∅';
 const subset=(x,y)=>(x&y)===x;
 const fds=input.toUpperCase().replaceAll('->','→').replaceAll('=>','→').split(/[,;\n]+/).filter(s=>s.trim()).map(s=>{
   const tokens=s.split('→');
   if(tokens.length!==2||!tokens.every(t=>t.trim()))throw Error('Mỗi phụ thuộc cần có dạng AB → C. Tách các phụ thuộc bằng dấu phẩy hoặc xuống dòng.');
   const x=mask(tokens[0]),y=mask(tokens[1]);
   if(!y)throw Error('Vế phải của phụ thuộc hàm không được trống.');
   return [x,y];
 });
 if(fds.length>48)throw Error('Hãy nhập tối đa 48 phụ thuộc cho mỗi lượt.');
 const memo=new Map();
 function closure(x,trace){
    if(!trace&&memo.has(x))return memo.get(x);
    let now=x,old;
    do{
     old=now;
     for(const [a,b] of fds)if(subset(a,now)&&!subset(b,now)){
       const added=b&~now;now|=b;
       trace?.push({fd:fmt(a)+' → '+fmt(b),extra:fmt(added),result:fmt(now)});
     }
    }while(now!==old&&now!==all);
    memo.set(x,now);
    return now;
 }
 const x=mask(start),steps=[],result=closure(x,steps);
 const mandatory=fds.reduce((a,[l,r])=>a&~(r&~l),all);
 const keys=[];
 // A proper subset always has a smaller bit mask. A discovered key prunes all its supersets.
 for(let m=0;m<=all;m++){
   if(!subset(mandatory,m)||keys.some(k=>subset(k,m)))continue;
   if(closure(m)===all)keys.push(m);
 }
 const prime=keys.reduce((a,k)=>a|k,0);
 const violation=[];
 for(const [a,b] of fds){
    if(closure(a)===all||subset(b,a))continue;
    const nonprime=b&~a&~prime;
    violation.push({name:fmt(a)+' → '+fmt(b),closure:fmt(closure(a)),prime:!nonprime});
 }
 let partial='';
 // Any non-prime dependency from a proper subset is also implied by some maximal proper subset.
 for(const k of keys){
   for(let v=k;v;v&=v-1){
     const m=k&~(v&-v),bad=closure(m)&~prime;
     if(bad){partial=fmt(m)+' → '+fmt(bad)+' (khóa '+fmt(k)+')';break}
   }
   if(partial)break;
 }
 const nf=partial?'1NF':violation.some(v=>!v.prime)?'2NF':violation.length?'3NF':'BCNF';
 let decomposition=null;
 if(split.trim()){
    const parts=split.split(/[,;\n]+/).filter(s=>s.trim()).map(mask);
    if(parts.length!==2||!parts[0]||!parts[1]||(parts[0]|parts[1])!==all)throw Error('Cần đúng hai bảng con có hợp thuộc tính bằng R, ví dụ AB, BC cho R(ABC).');
    const inter=parts[0]&parts[1],c=closure(inter);
    const lost=fds.filter(([a,b])=>{
      let z=a,old;
      do{old=z;for(const r of parts)z|=closure(z&r)&r}while(old!==z);
      return !subset(b,z);
    }).map(([a,b])=>fmt(a)+' → '+fmt(b));
    decomposition={parts:parts.map(fmt),inter:fmt(inter),closure:fmt(c),lossless:parts.some(p=>subset(p,c)),lost};
 }
 return {start:fmt(x),result:fmt(result),full:result===all,iskey:keys.includes(x),mandatory:fmt(mandatory),prime:fmt(prime),
  steps,keys:keys.map(fmt),nf,violation,partial,decomposition};
}
export function solveBlocks({B,R,r,V,P,Pr,type,distinct,cached}){
 const nums=[B,R,r,V,P,Pr];if(type==='cluster')nums.push(distinct);
 if(!nums.every(n=>Number.isSafeInteger(n)&&n>0&&n<=1e10))throw Error('Nhập các số nguyên dương không vượt quá 10 tỷ.');
 if(type==='cluster'&&distinct>r)throw Error('Số giá trị phân biệt không thể lớn hơn số bản ghi.');
 const bfr=Math.floor(B/R);
 if(!bfr)throw Error('Một bản ghi lớn hơn khối. Mô hình không vắt khối này không áp dụng được.');
 const blocks=Math.ceil(r/bfr),first=type==='primary'?blocks:type==='cluster'?distinct:r;
 const firstSize=V+(type==='secondary'?Pr:P),bfi=Math.floor(B/firstSize),fan=Math.floor(B/(V+P));
 if(!bfi||fan<2)throw Error('Khối quá nhỏ để phân nhánh. Cần chứa được mục đáy và ít nhất hai mục ở tầng trên.');
 const levels=[Math.ceil(first/bfi)];
 while(levels.at(-1)>1)levels.push(Math.ceil(levels.at(-1)/fan));
 const i1=Math.max(1,Math.ceil(Math.log2(levels[0])))+1;
 const io=levels.length+1-(cached?1:0);
 const order=Math.floor((B+V)/(P+V)),leaf=Math.floor((B-P)/(V+Pr));
 return {bfr,blocks,first,firstSize,bfi,fan,levels,total:levels.reduce((x,y)=>x+y,0),i1,io,order,leaf};
}
const field=(label,id,value,props='')=>'<label class="field"><span>'+label+'</span><input id="'+id+'" value="'+esc(value)+'" '+props+'></label>';
const fact=(title,value)=>'<div class="fact"><small>'+title+'</small><strong>'+esc(value)+'</strong></div>';
const rows=(head,list)=>'<div class="scroll-table"><table><thead><tr>'+head.map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+list.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
function fdUI(){
 const [rel,fd,x,split]=state.prefs.fd||examples[0];
 return '<form id="fd-form" class="panel padded flow"><h2>Dữ liệu đầu vào</h2>'+
   field('Lược đồ R','rel',rel,'maxlength="50"')+
   '<label class="field"><span>Phụ thuộc hàm F</span><textarea id="fds" rows="4" maxlength="1200">'+esc(fd)+'</textarea></label>'+
   '<p class="caption">Mỗi thuộc tính là một chữ cái. Nhập AB → C hoặc AB -&gt; C. Tách các FD bằng dấu phẩy hoặc xuống dòng.</p>'+
   field('Tập X cần tính bao đóng','start-set',x,'maxlength="40"')+
   field('Hai bảng con (tùy chọn)','parts',split,'placeholder="Ví dụ AB, BC" maxlength="80"')+
   '<button class="btn primary" type="submit">'+icon('calculator',18)+'Phân tích lược đồ</button>'+
   '<div class="preset-list"><b>Thử ví dụ</b>'+['Slide 5 · Bài tìm khóa','3NF nhưng chưa BCNF','Lab 5 · Mười thuộc tính','Bốn khóa ứng viên'].map((t,i)=>action('sample-fd',t,'arrow-up-right',i,'inline')).join('')+'</div></form>';
}
function blockUI(){
 const v=state.prefs.block||{B:512,R:150,r:30000,V:9,P:6,Pr:7,type:'primary',cached:false,distinct:60};
 const number=(label,id)=>field(label,id,v[id],'min="1" max="10000000000" type="number" required');
 return '<form id="block-form" class="panel padded flow"><h2>Thông số tệp</h2><p class="caption">Bản ghi cố định, không vắt khối. Các kích thước tính bằng byte, bỏ qua header.</p><div class="number-grid">'+
   number('Khối B','B')+number('Bản ghi R','R')+number('Số bản ghi r','r')+number('Khóa V','V')+number('Con trỏ khối P','P')+number('Con trỏ bản ghi Pr','Pr')+
   '</div><label class="field"><span>Loại chỉ mục</span><select id="idx-type">'+[['primary','Primary · thưa'],['secondary','Secondary · dày trên khóa'],['cluster','Clustering · theo nhóm']].map(([k,t])=>'<option value="'+k+'" '+(k===v.type?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'+
   '<div id="distinct-wrap">'+number('Số giá trị phân biệt','distinct')+'</div><label class="check-label"><input type="checkbox" id="root-cache" '+(v.cached?'checked':'')+'>Gốc đa mức đã có trong RAM</label>'+
   '<button class="btn primary" type="submit">'+icon('calculator',18)+'Tính chi phí</button>'+
   '<div class="preset-list"><b>Thử ví dụ</b>'+action('sample-index','Ví dụ slide 6 · tr. 48','arrow-up-right','150','inline')+action('sample-index','Bài tập slide 6 · tr. 79','arrow-up-right','116','inline')+'</div></form>';
}
screens.tools=(mode='fd')=>{
 const fd=mode!=='blocks';
 main(head('Công cụ tính nhanh','Nhập dữ kiện của đề, xem các bước và kiểm tra lại kết quả.')+
  '<div class="tabs"><a href="#tools/fd" class="'+(fd?'selected':'')+'">Bao đóng và khóa</a><a href="#tools/blocks" class="'+(!fd?'selected':'')+'">Phân khối và chỉ mục</a></div>'+
  '<div class="tool-layout">'+(fd?fdUI():blockUI())+'<section id="computed" class="panel padded flow" aria-live="polite"></section></div>');
 const out=$('#computed');
 const val=id=>$('#'+id).value;
 function computeFD(){
   const input=['rel','fds','start-set','parts'].map(val);
   const s=solveFD(...input);
   state.prefs.fd=input;save();
   const dec=s.decomposition;
   out.innerHTML='<div class="block-head"><h2>Kết quả phân tích</h2><span class="badge">Giả sử R ở 1NF</span></div><div class="fact-grid">'+
    fact(s.start+'⁺',s.result)+fact('Chuẩn cao nhất',s.nf)+fact('Thuộc tính bắt buộc',s.mandatory)+fact('Thuộc tính prime',s.prime)+'</div>'+
    '<div><h3>Khóa ứng viên ('+s.keys.length+')</h3><div class="key-list">'+s.keys.map(k=>'<span class="badge">'+k+'</span>').join('')+'</div></div>'+
    '<p class="notice">'+s.start+(s.iskey?' là khóa ứng viên.':s.full?' là siêu khóa nhưng chưa tối thiểu.':' chưa phải siêu khóa vì chưa suy ra đủ thuộc tính.')+'</p>'+
    '<h3>Từng bước tính '+s.start+'⁺</h3>'+rows(['Bước','Áp dụng','Thêm','Bao đóng tạm'],[[0,'Bắt đầu','—',s.start],...s.steps.map((t,i)=>[i+1,t.fd,t.extra,t.result])])+
    '<p>Không còn phụ thuộc nào thêm được thuộc tính mới. Kết quả là <b>'+s.result+'</b>.</p>'+
    '<h3>Kiểm tra dạng chuẩn</h3><p>'+(s.partial?'Vi phạm 2NF do phụ thuộc bộ phận '+s.partial+'.':s.violation.length?'Không có phụ thuộc bộ phận của thuộc tính không prime vào khóa. Xét tiếp các FD có vế trái chưa phải siêu khóa.':'Mọi FD không tầm thường trong F đều có vế trái là siêu khóa. Đạt BCNF.')+'</p>'+
    (s.violation.length?rows(['FD','Bao đóng vế trái','Điều kiện vi phạm'],s.violation.map(v=>[v.name,v.closure,v.prime?'BCNF':'3NF và BCNF'])):'')+
    (dec?'<h3>Phân rã thành '+dec.parts.join(' và ')+'</h3><p>Giao I = '+dec.inter+', I⁺ = '+dec.closure+'. '+(dec.lossless?'Giao xác định ít nhất một bảng con, nên nối không mất mát.':'Giao không xác định trọn bảng con nào. Phân rã không bảo đảm nối không mất mát.')+'</p><p>'+(dec.lost.length?'FD chưa được bảo toàn theo các phép chiếu là '+dec.lost.join(', ')+'.':'Các phụ thuộc ban đầu đều được bảo toàn.')+'</p>':'')+
    refs(['5:34','5:62','5:68','book:544','a55:1']);
 }
 function computeBlocks(){
   const a=Object.fromEntries(['B','R','r','V','P','Pr','distinct'].map(id=>[id,Number(val(id))]));
   a.type=val('idx-type');a.cached=$('#root-cache').checked;
   const b=solveBlocks(a);state.prefs.block=a;save();
   out.innerHTML='<h2>Tổ chức tệp và đường tìm</h2><div class="fact-grid">'+
    fact('Bản ghi / khối',nfmt(b.bfr))+fact('Khối dữ liệu',nfmt(b.blocks))+fact('Khối chỉ mục đa mức',nfmt(b.total))+fact('I/O đa mức',b.io)+'</div>'+
    '<h3>1. Phân khối dữ liệu</h3><p>bfr = ⌊'+a.B+' / '+a.R+'⌋ = <b>'+b.bfr+'</b>. Số khối b = ⌈'+nfmt(a.r)+' / '+b.bfr+'⌉ = <b>'+nfmt(b.blocks)+'</b>.</p>'+
    '<h3>2. Chỉ mục đơn mức</h3><p>Mỗi mục dài '+a.V+' + '+(b.firstSize-a.V)+' = '+b.firstSize+' byte. Có '+nfmt(b.first)+' mục, mỗi khối chứa tối đa '+b.bfi+' mục. Mức 1 cần '+nfmt(b.levels[0])+' khối.</p>'+
    '<p>'+(a.type==='cluster'?'Tra một nhóm và đọc khối dữ liệu đầu tiên':'Tra khóa thành công')+' theo xấp xỉ tìm nhị phân của slide, không cache, cần '+(b.levels[0]===1?'1':'⌈log₂('+nfmt(b.levels[0])+')⌉')+' + 1 = <b>'+b.i1+' I/O</b>.</p>'+
    '<h3>3. Chỉ mục đa mức tĩnh</h3>'+rows(['Mức','Số mục','Mục / khối','Số khối'],b.levels.map((v,i)=>[i+1,nfmt(i?b.levels[i-1]:b.first),i?b.fan:b.bfi,nfmt(v)]))+
    '<p class="notice">'+b.levels.length+' tầng'+(a.cached?' − 1 gốc đã có trong RAM':'')+' + 1 khối dữ liệu = <b>'+b.io+' I/O</b>. Tổng dung lượng chỉ mục là '+nfmt(b.total)+' khối.</p>'+
    '<h3>4. Sức chứa lý thuyết của B+ tree</h3><p>p ≤ ⌊(B + V)/(P + V)⌋ = '+b.order+' con trỏ con, tối đa '+(b.order-1)+' khóa phân cách. '+(b.leaf>0?'Lá chừa một con trỏ kế, chứa tối đa ⌊(B − P)/(V + Pr)⌋ = '+b.leaf+' mục.':'Cấu hình này không đủ chỗ cho mục lá và con trỏ lá kế.')+'</p>'+
    refs(['6:48','6:49','6:61','6:66','6:76']);
 }
 function calc(e){e?.preventDefault();try{fd?computeFD():computeBlocks()}catch(error){out.innerHTML='<div class="notice red">'+esc(error.message)+'</div>'}}
 if(!fd){
    const change=()=>{$('#distinct-wrap').hidden=val('idx-type')!=='cluster';$('#distinct').disabled=$('#distinct-wrap').hidden};
    $('#idx-type').onchange=()=>{change();calc()};$('#root-cache').onchange=()=>calc();change();
 }
 $('form').onsubmit=e=>{calc(e);if(innerWidth<760)out.scrollIntoView({block:'start'})};
 calc();
};
act['sample-fd']=(_,id)=>{state.prefs.fd=examples[+id];screens.tools('fd')};
act['sample-index']=(_,id)=>{state.prefs.block={B:512,R:+id,r:30000,V:9,P:6,Pr:7,type:'primary',distinct:60,cached:false};screens.tools('blocks')};

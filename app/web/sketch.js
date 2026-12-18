import {$,$$,esc,icon,smallBtn,toast,confirmBox} from './core.js';

const modes=[
 ['pen','pencil','Vẽ tay'],['rect','rectangle-horizontal','Thực thể'],['rhombus','diamond','Liên kết'],
 ['oval','circle','Thuộc tính'],['line','minus','Đoạn thẳng'],['arrow','move-up-right','Mũi tên'],['text','type','Nhãn']
];
const w=800,h=456,limit=300;
const num=(n,max)=>Math.min(max,Math.max(0,Math.round(Number(n)||0)));
function shape([type,xa,ya,xb,yb,...rest]){
 const x=num(xa,w),y=num(ya,h),a=num(xb,w),b=num(yb,h);
 if(type==='text')return `<text x="${x}" y="${y}" stroke="none" fill="currentColor" font-size="19" text-anchor="middle" dominant-baseline="central">${esc(xb)}</text>`;
 if(type==='pen'){
   const pts=[x,y,...(xb===undefined?[]:[a,b]),...rest.map((v,i)=>num(v,i%2?h:w))];
   return pts.length<4?`<circle cx="${x}" cy="${y}" r="1.5" fill="currentColor"/>`:`<polyline points="${pts.join(' ')}"/>`;
 }
 const cx=(x+a)/2,cy=(y+b)/2,dx=Math.abs(x-a),dy=Math.abs(y-b);
 if(type==='rect')return `<rect x="${Math.min(x,a)}" y="${Math.min(y,b)}" width="${dx}" height="${dy}"/>`;
 if(type==='oval')return `<ellipse cx="${cx}" cy="${cy}" rx="${dx/2}" ry="${dy/2}"/>`;
 if(type==='rhombus')return `<polygon points="${x},${cy} ${cx},${y} ${a},${cy} ${cx},${b}"/>`;
 let path=`M${x} ${y}L${a} ${b}`;
 if(type==='arrow'){
   const t=Math.atan2(b-y,a-x);
   for(const d of [-.46,.46])path+=` M${a} ${b} l${-14*Math.cos(t+d)} ${-14*Math.sin(t+d)}`;
 }
 return `<path d="${path}"/>`;
}
export function board(s,q,locked){
 const shapes=s.strokes[q.id]||[];
 if(locked&&!shapes.length)return '';
 return `<details class="sketch" ${locked||shapes.length||q.tag?.includes('Vẽ')?'open':''}><summary>${icon('pencil-ruler',17)} ${locked?'Hình đã vẽ':'Bảng vẽ sơ đồ'}</summary>
 ${locked?'':`<div class="draw-tools">${modes.map(([name,ic,title],i)=>`<button type="button" data-tool="${name}" class="icon-btn ${!i?'marked':''}" aria-pressed="${!i}" aria-label="${title}" title="${title}">${icon(ic,18)}</button>`).join('')}
 <i class="vr"></i>${smallBtn('draw-undo','Hoàn tác','undo-2')}${smallBtn('draw-clear','Xóa toàn bộ hình','trash-2')}</div>
 <div class="draw-info"><input class="draw-label" maxlength="60" placeholder="Nhập chữ rồi chạm lên hình" aria-label="Nội dung nhãn" hidden><span class="caption">Vẽ tay · Kéo để vẽ. Chọn biểu tượng T để đặt nhãn.</span></div>`}
 <svg class="draw-area ${locked?'locked':''}" viewBox="0 0 ${w} ${h}" aria-label="Bản vẽ của bạn" role="img" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><g>${shapes.map(shape).join('')}</g><g class="preview"></g></svg></details>`;
}
export function enableBoard(root,s,q,commit){
 const svg=$('.draw-area:not(.locked)',root);if(!svg)return;
 const saved=$('g',svg),preview=$('.preview',svg),label=$('.draw-label',root),help=$('.draw-info span',root);
 let tool='pen',current=null,pid=null;
 const items=s.strokes[q.id]??=[];
 const sync=()=>{saved.innerHTML=items.map(shape).join('');preview.replaceChildren();commit()};
 for(const el of $$('[data-tool]',root))el.onclick=()=>{
   for(const b of $$('[data-tool]',root)){b.classList.toggle('marked',b===el);b.setAttribute('aria-pressed',String(b===el))}
   tool=el.dataset.tool;label.hidden=tool!=='text';help.hidden=!label.hidden;
   help.textContent=el.title+' · Kéo để vẽ. Chọn biểu tượng T để đặt nhãn.';
   if(!label.hidden)label.focus();
 };
 $('[data-do=draw-undo]',root).onclick=()=>{items.pop();sync()};
 $('[data-do=draw-clear]',root).onclick=()=>{
   if(items.length)confirmBox('Xóa toàn bộ hình?','Phần chữ đã nhập vẫn được giữ.','Xóa hình',()=>{items.length=0;sync()},true);
 };
 function xy(e){
   const r=svg.getBoundingClientRect();
   return [num((e.clientX-r.left)*w/r.width,w),num((e.clientY-r.top)*h/r.height,h)];
 }
 svg.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||current)return;
   if(items.length>=limit){toast('Bảng vẽ đã có 300 nét. Hãy hoàn tác bớt nét thừa.');return}
   e.preventDefault();
   const [x,y]=xy(e);
   if(tool==='text'){
     if(!label.value.trim()){label.focus();toast('Nhập nhãn rồi chạm vào vị trí muốn đặt.');return}
     items.push([tool,x,y,label.value.trim()]);sync();label.value='';return;
   }
   pid=e.pointerId;svg.setPointerCapture(pid);
   current=tool==='pen'?[tool,x,y]:[tool,x,y,x,y];
   preview.innerHTML=shape(current);
 };
 svg.onpointermove=e=>{
   if(pid!==e.pointerId||!current)return;
   const [x,y]=xy(e);
   if(tool==='pen'){
     if(Math.hypot(current.at(-2)-x,current.at(-1)-y)<2.5||current.length>=3000)return;
     current.push(x,y);
   }else current.splice(3,2,x,y);
   preview.innerHTML=shape(current);
 };
 svg.onlostpointercapture=svg.onpointercancel=svg.onpointerup=e=>{
   if(pid!==e.pointerId||!current)return;
   if(e.type==='pointerup')svg.onpointermove(e);
   items.push(current);current=null;pid=null;sync();
 };
}

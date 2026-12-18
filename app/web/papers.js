// Regions are PDF page coordinates in thousandths. Old annotations are hidden during practice.
import {ls,qs,icon,dialog,smallBtn,act,esc} from './core.js';
import {renderPage} from './library.js';
export const papers={};
const key191='EABBCBE DCDDBDEBCDAACDCCACDCBCDDDADCDACDB'.replaceAll(' ','');
const key232='BAABCCDBBDACADCBB A ADDCABDAABCDCBCAC'.replaceAll(' ','');
const left=(page,top,bottom)=>[page,page>=6?33:86,top,497,bottom];
const right=(page,top,bottom)=>[page,505,top,page>=6?974:944,bottom];
const whole=(page,top,bottom)=>[page,54,top,953,bottom];
const p191=[
 [left(1,247,371)],[left(1,371,509)],[left(1,517,634)],[left(1,636,938),right(1,236,321)],
 [right(1,323,542)],[right(1,546,765)],
 [left(2,154,900),right(2,65,543)],[right(2,547,930),left(3,65,194)],
 [left(3,197,462)],[left(3,468,748)],[right(3,300,472)],[right(3,477,936)],
 [left(4,78,243)],[left(4,247,375)],[left(4,379,535)],[left(4,540,749)],
 [left(4,753,866)],[left(4,869,932),right(4,65,212)],
 [right(4,217,366)],[right(4,368,861)],[right(4,866,935),left(5,65,207)],
 [left(5,212,324)],[left(5,327,520)],[right(5,138,232)],[right(5,236,332)],[right(5,335,485)],
 [[5,34,781,497,931],[5,505,755,974,813]],[[5,505,814,974,931],left(6,74,152)],
 [left(6,152,341)],[left(6,347,691)],[left(6,696,932),right(6,73,349)],
 [right(6,354,605)],[right(6,606,732)],[right(6,736,943),left(7,73,90)],
 [left(7,90,469)],[left(7,648,730),right(7,72,201)],[right(7,205,294)],[right(7,295,394)],[right(7,398,512)],[right(7,516,647)]
];
const p232=[
 [whole(5,287,493)],[whole(5,498,860),whole(6,43,254)],[whole(6,260,620)],
 [whole(6,625,856),whole(7,41,502)],[whole(7,505,915),whole(8,45,443)],[whole(8,447,911),whole(9,65,328)],
 [whole(9,329,637)],[whole(9,641,775)],[whole(9,779,919)],
 [whole(10,50,448)],[whole(10,454,762)],[whole(10,766,905),whole(11,46,425)],
 [whole(11,428,590)],[whole(11,593,778)],[whole(11,781,912)],
 [whole(12,52,253)],[whole(12,259,350)],[whole(12,352,491)],[whole(12,495,627)],
 [whole(12,630,780)],[whole(12,784,910)],[whole(13,51,219)],[whole(13,222,443)],
 [whole(13,448,596)],[whole(13,599,809)],[whole(13,812,910),whole(14,46,194)],
 [whole(14,198,915),whole(15,45,213)],[whole(15,218,789)],[whole(15,791,911),whole(16,48,559)],
 [whole(16,563,915),whole(17,48,557)],[whole(17,564,673)],[whole(17,679,910),whole(18,47,86)],
 [whole(18,89,270)],[whole(18,275,660)],[whole(18,664,914),whole(19,42,570)],
 [whole(19,625,900)],[whole(20,50,855)]
];
function common(i){
 if(i>=7&&i<=10)return [right(1,770,944),left(2,65,150)];
 if(i===11||i===12)return [right(3,70,293)];
 if(i===24||i===25)return [right(5,66,138)];
 if(i>=27&&i<=35)return [[5,193,535,843,754]];
 if(i>=36)return [left(7,472,644)];
 return [];
}
const exp191=[
 ['dbms','Các tệp riêng dễ lặp và bất nhất, phụ thuộc định dạng chương trình. Nếu cần truy cập đồng thời, ứng dụng phải tự phối hợp. E là phương án tổng hợp theo đáp án kỳ này.'],
 ['dbms','Với một người và cấu trúc đơn giản, tệp có thể tránh chi phí quản trị của DBMS. Kích thước nhỏ một mình chưa đủ quyết định.'],
 ['entity','ERD/EERD biểu diễn yêu cầu ở mức ý niệm trước khi ánh xạ sang bảng.'],
 ['traps','Từ một BOOK có nhiều chi nhánh và nhiều bản sao, nhưng thiếu liên kết chỉ ra bản sao cụ thể thuộc chi nhánh nào. Đó là fan trap.'],
 ['entity','Trong ER ý niệm, khóa ngoại là khái niệm của bước ánh xạ sang mô hình quan hệ. Đề yêu cầu chọn phát biểu sai.'],
 ['category','Shared subclass là tập con của giao. Category lấy các cá thể từ hợp của những lớp nguồn, không đòi mỗi cá thể thuộc đồng thời tất cả các lớp.'],
 ['weak','Số ô chỉ duy nhất theo từng trạm nên ô là thực thể yếu. Đơn thuê gắn đúng một ô và nhiều đơn ở các thời điểm khác nhau có thể gắn cùng ô.'],
 ['procedures','Thủ tục lấy thời điểm, đọc giá hiện hành, tính tiền rồi thêm đơn. Không cấp INSERT trực tiếp để tránh bỏ qua bước xử lý.'],
 ['ddl','Miền ba giá trị hữu hạn có thể kiểm tra bằng CHECK. Nếu không được phép bỏ trống thì thêm NOT NULL.'],
 ['trigger','Thời gian trôi qua không tự gây INSERT hay UPDATE. Cần tác vụ theo lịch để chủ động cập nhật kể cả khi không có giao dịch mới.'],
 ['special','Nhóm chức danh và cách trả lương là các chuyên biệt hóa độc lập. Manager có thể cùng thuộc lớp khác. Ba chức danh không bắt buộc phủ toàn bộ Employee.'],
 ['map-eer','Một cột type phân biệt ba nghề rời nhau. Manager và hai lớp lương vẫn được biểu diễn độc lập bằng các bảng riêng dùng SSN.'],
 ['integrity','Participation là ràng buộc được nêu ở mô hình ER. Các loại toàn vẹn quan hệ cơ bản gồm miền, khóa, thực thể và tham chiếu.'],
 ['integrity','INSERT có thể sai miền, trùng khóa, thiếu giá trị khóa chính hoặc trỏ đến bộ cha không tồn tại.'],
 ['integrity','Toàn vẹn nhấn mạnh tính đúng và nhất quán của dữ liệu. Không dư thừa là một mục tiêu thiết kế khác.'],
 ['relation','Điều kiện duy nhất của K chỉ đủ cho siêu khóa. Khóa chính còn cần tối thiểu và được chọn từ các khóa ứng viên.'],
 ['algebra','Kết so sánh các thuộc tính theo điều kiện, không buộc hai quan hệ tương thích hợp như giao, hợp và hiệu.'],
 ['algebra','Các dòng đã thỏa A3 = a có cùng A3. Vì R là tập bộ khác nhau và A1 là khóa theo hình, chiếu A1,A2 không làm lặp bộ trong kết quả này.'],
 ['join','Lực lượng tích Descartes bằng tích hai lực lượng, bậc bằng tổng hai bậc.'],
 ['join','Chỉ mã 1111 và 1113 có đủ cả DB, DM và OS. Đây là phép chia quan hệ.'],
 ['language','Theo phân nhóm của đề, DML thao tác dữ liệu, DDL mô tả đối tượng còn DCL điều khiển truy cập. Đáp án gộp ba phát biểu.'],
 ['fd','Phụ thuộc đầy đủ yêu cầu không có tập con thực sự của vế trái cũng suy ra A.'],
 ['normal','Khóa A, BC và CD khiến mọi thuộc tính đều prime. D → B vi phạm BCNF vì D⁺ = BD, nên cao nhất là 3NF.'],
 ['closure','Từ A sinh B và C. B sinh D, rồi CD sinh E. A⁺ là toàn bộ ABCDE.'],
 ['keys','A và E là các khóa đơn. BC suy ra D rồi E, CD sinh E trực tiếp. Cả hai cặp đều tối thiểu nên có A, CD, BC, E.'],
 ['closure','EG → H suy ra AEG → H. A → B → E cho ACH → E. Từ CEG có H nhờ EG, dùng CH → A. Cả ba đều đúng.'],
 ['join','Gom Works_on theo Pno và đếm Essn, kết kết quả với Project theo Pno = Pnumber, rồi chiếu các cột yêu cầu.'],
 ['join','Cần SUM(Hours) theo Essn, lọc tổng lớn hơn 1000 rồi kết với Employee lấy tên. COUNT không đo tổng giờ.'],
 ['algebra','SQL chiếu cột thường giữ bộ trùng. Truy vấn GROUP BY dno tính AVG theo nhóm tương ứng phép gom nhóm của đại số mở rộng.'],
 ['group','Liên kết mã phòng, lọc lương trước rồi gom theo tên phòng và kiểm tra COUNT trong HAVING. Phương án D theo giả định tên phòng là khóa trong COMPANY.'],
 ['subquery','Truy vấn ngoài lấy tên người quản lý. EXISTS bên trong đếm nhân viên có Dno của phòng đang xét và kiểm tra COUNT > 20.'],
 ['sqljoin','Kết phải bảo toàn mọi bản sao S. Khi mọi nhân viên đều là người giám sát của ai đó, không có dòng S bị đệm. Hiểu Q1 theo ý định tự kết với hai bí danh E, S.'],
 ['integrity','Xóa bộ Department có thể làm khóa ngoại ở Employee hoặc Project trỏ tới mã phòng không còn tồn tại.'],
 ['sqljoin','Điều kiện Superssn = Mgrssn cùng Dno = Dnumber chọn nhân viên được chính quản lý phòng mình giám sát, rồi lấy lương của nhân viên.'],
 ['dac','Dùng view giữ đủ nhân viên nhưng thay lương nhóm cần bảo vệ bằng 0. Chỉ cấp quyền đọc view. Dựa trên ý định của phương án D, bỏ qua lỗi đánh máy tên cột.'],
 ['index','Tệp sắp theo orderNo là khóa nên chỉ mục trên orderNo là primary. BillNo và orderDate không quyết định thứ tự nên đều là secondary.'],
 ['blocks','Kích thước mỗi bản ghi là 13 + 1 + 4 + 1 + 13 + 13 = 45 byte. ⌊512 / 45⌋ = 11 bản ghi mỗi khối.'],
 ['blocks','⌈30.000 / 11⌉ = 2.728 khối. Phần dư cần thêm một khối.'],
 ['index','Mỗi mục neo gồm khóa orderNo 13 byte và con trỏ khối 6 byte. ⌊512/19⌋ = 26 mục mỗi khối.'],
 ['multilevel','Có ⌈2728/26⌉ = 105 khối chỉ mục. Theo mô hình trong slide cần ⌈log₂105⌉ + 1 = 8 lần đọc.']
];
const exp232=[
 ['entity','Khách được nhận diện độc lập bởi mã hệ thống, không phụ thuộc vào siêu thị đã đăng ký. Vì vậy chọn kiểu thực thể mạnh.'],
 ['special','Một người có thể có cả hai vai nên dùng o. Cụm “at least” còn cho phép có loại tài khoản khác. Full Name là thuộc tính phức hợp, Username định danh và Password vẫn cần được biểu diễn.'],
 ['entity','Theo cách giản lược của đề, khi chỉ còn tên địa điểm thì có thể mô hình như giá trị thuộc tính. Nếu cần giữ StartDate theo từng cặp, phải bảo toàn thông tin đó, chẳng hạn trong cấu trúc phức hợp.'],
 ['mapping','Tách Name thành First name và Last name vẫn cho cùng bảng khi dùng quy tắc ánh xạ thuộc tính phức hợp. Các phương án khác đổi khóa, lực lượng hoặc làm mất liên hệ giữa các giá trị.'],
 ['bridge','Liên kết M:N cần bảng Registration với khóa ghép và hai FK, giữ ngày đăng ký và phí. Đường đôi phía Customer đòi kiểm tra thêm sự tham gia toàn phần.'],
 ['weak','Number là khóa bộ phận của phòng. Khóa đầy đủ cần thêm BuildingName. Còn phải bảo đảm mỗi tòa có phòng theo ràng buộc toàn phần của hình.'],
 ['fd','Quy tắc iv khẳng định mẫu và nhà sản xuất xác định dung lượng. Không suy ra một nhà sản xuất chỉ có một mẫu.'],
 ['keys','M và Y không xuất hiện ở vế phải. MY sinh P, M sinh S rồi S sinh C. MY là khóa.'],
 ['keys','A và D bắt buộc, AD không tự mở rộng. Thêm một trong B, C hoặc E đều sinh đủ. Ba khóa là ABD, ACD và ADE.'],
 ['fd','Hoa hồng đi theo nhân viên còn giảm giá đi theo ngày. Trộn chúng vào giao dịch tạo bất thường thêm, xóa và sửa.'],
 ['normal','Salesperson# là một phần của khóa ghép và xác định Commission% không prime. R chưa đạt 2NF.'],
 ['decompose','Tách Car_id → Sale_date, Option_type → Option_listprice và giữ giá giảm trên cặp Car_id, Option_type. Ba bảng đạt BCNF theo FD đề cho.'],
 ['dbms','Độc lập dữ liệu giúp thay đổi cách lưu trữ mà hạn chế sửa ứng dụng, đây là lợi ích rõ của DBMS.'],
 ['dbms','Ứng dụng cá nhân đơn giản cần ít tương tranh và có thể ít ràng buộc tự động. Xử lý tệp giúp tránh chi phí của DBMS trong bối cảnh này.'],
 ['schema','Tạo chỉ mục thay cách truy xuất vật lý nhưng giữ lược đồ logic và chương trình.'],
 ['dbms','Các hành khách thấy trạng thái mới nhất sau khi đặt chỗ. Trọng tâm là chia sẻ dữ liệu cập nhật.'],
 ['big','Velocity liên quan tốc độ tiếp nhận và xử lý, bao gồm nhu cầu thời gian thực.'],
 ['nosql','Đáp án A mô tả cách mở rộng ngang thường gặp trong NoSQL. Không suy rộng rằng hệ SQL không thể phân tán.'],
 ['dbms','Đề dùng nghĩa hẹp của hệ CSDL là CSDL cùng DBMS, loại người dùng và ứng dụng bên ngoài. Một số mô tả môi trường CSDL dùng nghĩa rộng hơn.'],
 ['dbms','Tương tranh, kiểm soát truy cập và giao diện lập trình đều có ích cho ứng dụng thương mại điện tử.'],
 ['dbms','Nhiều khung nhìn, catalog tự mô tả và kiểm soát dư thừa đều khắc phục nhược điểm hệ tệp.'],
 ['algebra','Bảng đáp án tr. 1 chọn C. Phần đề tr. 13 tô đỏ C và D nên ứng dụng chấp nhận cả hai. C sai rõ vì truy vấn SQL có thể biểu diễn bằng đại số mở rộng. Mệnh đề D dùng từ tuyệt đối cho mọi truy vấn và cách hiện thực.'],
 ['entity','Theo quy trình thiết kế trong đề, hoàn thành mô hình ý niệm độc lập trước rồi chọn DBMS để thực hiện thiết kế logic và vật lý.'],
 ['normal','Đáp án kỳ này chọn B. Giảm dư thừa và bất thường là mục tiêu trực tiếp của chuẩn hóa dựa trên FD. Giảm NULL là hướng dẫn thiết kế rộng hơn.'],
 ['dbms','Tệp chung phải xử lý đồng thời, tệp cục bộ có thể trùng khách, ghép đơn cũ với đăng ký mới cũng cần giải quyết.'],
 ['algebra','Phép chiếu đại số loại trùng Dno. SELECT thông thường không loại trùng, trong khi các phương án còn lại dùng DISTINCT hoặc GROUP BY.'],
 ['group','Lọc các mã phòng được quản lý bởi người đúng họ tên rồi đếm dự án theo Dnum. IN chấp nhận nhiều mã phòng.'],
 ['ddl','B đủ các cột NOT NULL, mã và tên phòng chưa trùng. A thiếu giá trị, C trùng khóa 1, D trùng tên Research.'],
 ['trigger','Trigger MySQL đếm nhân viên của NEW.DNo và phát lỗi khi đúng 20 người. Nó không tự kiểm tra UPDATE chuyển phòng.'],
 ['procedures','Ba cách đều so sánh số dự án với mức thấp nhất theo ý đề, có thể dùng ≤ ALL, MIN hoặc lưu MIN trong biến.'],
 ['roles','DBA quản trị việc cài đặt, giám sát và điều chỉnh hiệu năng.'],
 ['index','Dno và SSN được dùng thường xuyên làm điều kiện tìm. Salary chủ yếu bị cập nhật nên lập chỉ mục trên đó sẽ phải duy trì thêm mỗi lần sửa.'],
 ['cia','Bảng đáp án tr. 1 đánh C nhưng câu hỏi tr. 18 tô B. Ứng dụng chấp nhận B và C. Xét nội dung, B phù hợp hơn vì hành khách xem được thông tin khi cần. Giới hạn sửa đổi liên quan tính toàn vẹn.'],
 ['dac','View v5 giới hạn hàng ở Dno = 5 rồi cấp SELECT trên view. Điều kiện WHERE không nằm trực tiếp trong GRANT.'],
 ['multisec','Người ở mức C thấy phiên bản Smith với Excellent mức C. Mức lương của Brown được gắn S nên không dùng để kết luận Salary > 50000 ở mức C.']
];
function add(id,source,title,rows,exps,key){
 papers[id]=rows.map((parts,j)=>{
   const i=j+1,[lesson,why]=exps[j]||['mapping',''];
   const abc=source==='a87'&&![22,24,25,26].includes(i)?'ABCDE':'ABCD';
   const q={id:id+'-'+i,ch:ls.get(lesson).ch,lesson,kind:'choice',paper:source,number:i,parts,
    common:source==='a87'?common(i):[],title:title+' · Câu '+i,prompt:title+' · Câu '+i,why,
    options:abc.split(''),answer:abc.indexOf(key[j]),ref:[source+':'+parts[0][0],source==='a87'?'a5:1':'a7:1',ls.get(lesson).refs[0]]};
   if(source==='a7'&&i===22)q.also=3;
   if(source==='a7'&&i===33)q.also=1;
   if(source==='a7'&&i===2)q.tip='Đọc bốn sơ đồ theo thứ tự từ trái sang phải, từ trên xuống dưới. Nhãn chữ ở bản gốc bị lệch.';
   if(source==='a7'&&i===26)q.tip='Ký hiệu trong bản gốc hiển thị không rõ. Biểu thức là π Dno (σ Salary > 30000 (Employee)).';
   if(i===36&&source==='a7')Object.assign(q,{kind:'write',tag:'Vẽ ERD',ref:['a7:2','a7:3','2A:79'],lesson:'traps',ch:2,
     why:'36.1. Đây là chasm trap. Một sản phẩm có thể không gắn với model nào nên đường qua Model không cho biết xưởng. Thêm liên kết trực tiếp Designs giữa DesignStudio và Product.\n36.2. DesignStudio(Name PK, Address), Model(Code PK, Name UNIQUE), Product(Number PK, Name, ModelCode FK → Model), ProductEdition(Number FK → Product, Edition) với khóa ghép. Creates(StudioName FK, ModelCode FK, Year NOT NULL) có khóa ghép hai FK, cần kiểm tra Model tham gia toàn phần. Nếu ánh xạ cả liên kết bổ sung M:N thì thêm Designs(StudioName, Number) với hai FK làm khóa ghép.',
     rubric:['Nêu chasm trap và trường hợp gây đứt đường.','Thêm liên kết trực tiếp phù hợp giữa xưởng và sản phẩm.','Ánh xạ ba thực thể chính cùng các khóa và ModelCode.','Tách ProductEdition, ánh xạ Creates, ghi rõ các ràng buộc còn lại.'],weights:[.375,.375,.625,.625]});
   if(i===37&&source==='a7')Object.assign(q,{kind:'write',tag:'MySQL',ref:['a7:3','a7:4','a7:5'],lesson:'subquery',ch:4,
     why:'37.1. So sánh với lương cao nhất toàn công ty và kiểm tra EXISTS để không lặp nhân viên có nhiều dự án.\nSELECT e.SSN, e.FName, e.LName FROM Employee e\nWHERE e.Salary = (SELECT MAX(Salary) FROM Employee)\nAND EXISTS (SELECT 1 FROM Works_on w JOIN Project p ON p.PNumber=w.PNo WHERE w.Essn=e.SSN AND p.PLocation=\'Houston\');\n\n37.2. Với mẫu MySQL của đề, dùng tham số p_ssn thay tên SSN để tránh nhập nhằng. Phần thân có thể viết\nBEGIN\n  RETURN EXISTS (SELECT 1 FROM Employee e JOIN Works_on w ON w.Essn=e.SSN JOIN Project p ON p.PNumber=w.PNo WHERE e.SSN=p_ssn AND e.DNo=p.DNum);\nEND',
     rubric:['Lọc theo MAX lương toàn công ty, không chỉ nhóm Houston.','Kiểm tra dự án ở Houston, giữ đồng hạng và không lặp nhân viên.','Hàm kết đúng nhân viên, phân công và dự án theo tham số.','So sánh phòng nhân viên với phòng quản lý dự án và trả 1 hoặc 0.']});
   qs.set(q.id,q);return q.id;
 });
}
add('hk191','a87','HK191',p191,exp191,key191);
add('f22','a7','F2.2',p232,exp232,key232);
export function fragment(q){
 return `<div class="paper-section">${q.tip?`<p class="notice">${q.tip}</p>`:''}
  ${q.common.length?`<details class="shared-data" open><summary>Dữ kiện chung</summary>${q.common.map((p,i)=>panel(q,i,true)).join('')}</details>`:''}
  ${q.parts.map((p,i)=>panel(q,i,false)).join('')}</div>`;
}
const panel=(q,i,common)=>`<button class="paper-snippet ${q.paper==='a7'?'plain':''}" data-do="big-paper" data-id="${q.id}" data-panel="${i}" data-common="${common}" aria-label="Phóng to đề"><span class="loading">Đang mở đề…</span></button>`;
export function attachPaper(root,q){
 for(const el of root.querySelectorAll('.paper-snippet')){
    const p=q[el.dataset.common==='true'?'common':'parts'][+el.dataset.panel];
    renderPage(el,q.paper,p[0],p.slice(1).map(x=>x/1000),1600,true);
 }
}
act['big-paper']=(el,id)=>{
 const q=qs.get(id);
 const d=dialog(`<div class="modal-top"><h2>${esc(q.title)}</h2><div class="group">${smallBtn('less','Thu nhỏ','minus')}${smallBtn('more','Phóng to','plus')}${smallBtn('close','Đóng','x')}</div></div><div class="paper-scroll">${fragment(q)}</div>`,'large-figure');
 const section=d.querySelector('.paper-section');
 for(const x of section.querySelectorAll('[data-do]')){x.removeAttribute('data-do');x.style.cursor='default'}
 let zoom=100;
 function change(v){zoom=Math.max(75,Math.min(300,zoom+v));section.style.width=zoom+'%'}
 d.querySelector('[data-do=more]').onclick=()=>change(25);
 d.querySelector('[data-do=less]').onclick=()=>change(-25);
 attachPaper(d,q);
};

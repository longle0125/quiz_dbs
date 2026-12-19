const practice={
 integrity:['ddl','Ràng buộc toàn vẹn'],algebra:['set','Phép tập hợp'],join:['division','Phép chia'],
 ddl:['ddl','CREATE TABLE và VIEW'],select:['basic','Lọc dữ liệu và NULL'],sqljoin:['join','JOIN và tự nối'],
 subquery:['exists','Truy vấn con'],group:['group','Gom nhóm và HAVING'],view:['dml','Thêm, sửa và xóa'],
 procedures:['tsql','Thủ tục và hàm T-SQL'],trigger:['trigger','Trigger và kiểm thử nhiều dòng']
};
export function sqlLink(id){
 if(!Object.hasOwn(practice,id))return null;
 const [topic,name]=practice[id];
 return {name,label:topic==='tsql'?'Viết T-SQL':'Viết SQL',hash:topic==='tsql'?
   '#practice?type=write&ch=4&q=T-SQL':'#sql?topic='+topic};
}

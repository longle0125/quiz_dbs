"""The SQL tasks use SQLite syntax. Answers are executable references."""
from pathlib import Path

TASKS={}
def task(id,title,level,source,prompt,hint,solution,*,order=False,mode='select',probe=None):
    TASKS[id]=dict(id=id,title=title,level=level,db='school' if id[0]=='s' else 'company',
                   source=source.split(),prompt=prompt,hint=hint,solution=solution.strip(),
                   order=order,mode=mode,probe=probe)

task('s01','Danh sách sinh viên CSE',1,'4A:30','Lấy MaSV, Ten của sinh viên thuộc khoa CSE. Sắp tăng theo MaSV.',
     "Lọc Khoa = 'CSE' trước khi sắp xếp.", """
SELECT MaSV, Ten
FROM SinhVien
WHERE Khoa = 'CSE'
ORDER BY MaSV;""", order=True)
task('s02','Môn bắt buộc nhiều tín chỉ',1,'4A:35','Liệt kê MaMH, TenMH của các môn bắt buộc có ít nhất 4 tín chỉ. BatBuoc = 1 nghĩa là bắt buộc.',
     'Ghép hai điều kiện bằng AND.',"""
SELECT MaMH, TenMH
FROM MonHoc
WHERE BatBuoc = 1 AND TinChi >= 4;""")
task('s03','Điểm chưa được nhập',1,'4A:53','Liệt kê MaSV, MaMH của những lượt đăng ký chưa có điểm. Điểm 0 là điểm đã nhập.',
     'Dùng IS NULL thay cho dấu bằng.',"""
SELECT MaSV, MaMH
FROM DangKy
WHERE Diem IS NULL;""")
task('s04','Đạt môn cơ sở dữ liệu',1,'4A:66 b81:1','Với môn có MaMH là DB, trả MaSV, Ten, Diem của những sinh viên đạt từ 5 điểm. Xếp điểm giảm rồi mã sinh viên tăng.',
     'Hai bảng cùng có MaSV. Dùng bí danh để chỉ rõ cột nào được chọn.',"""
SELECT s.MaSV, s.Ten, d.Diem
FROM SinhVien s JOIN DangKy d ON d.MaSV=s.MaSV
WHERE d.MaMH='DB' AND d.Diem>=5
ORDER BY d.Diem DESC, s.MaSV;""",order=True)
task('s05','Đếm người học mỗi môn',2,'4A:69 4A:75','Trả MaMH và số lượt đăng ký của từng môn, kể cả môn chưa có sinh viên. Người đã đăng ký nhưng chưa có điểm vẫn được tính.',
     'Bắt đầu ở MonHoc, kết ngoài và đếm một cột khóa của DangKy.',"""
SELECT m.MaMH, COUNT(d.MaSV) AS SoLuot
FROM MonHoc m LEFT JOIN DangKy d ON d.MaMH=m.MaMH
GROUP BY m.MaMH;""")
task('s06','Chưa đăng ký môn nào',2,'4A:63','Trả MaSV, Ten của những sinh viên không có bất kỳ dòng DangKy nào.',
     'Thử NOT EXISTS với truy vấn con tham chiếu đúng s.MaSV.',"""
SELECT s.MaSV, s.Ten
FROM SinhVien s
WHERE NOT EXISTS (
  SELECT 1 FROM DangKy d WHERE d.MaSV=s.MaSV
);""")
task('s07','Điểm trung bình có điều kiện',2,'4A:80 b41:1','Liệt kê MaSV, điểm trung bình làm tròn 2 chữ số thập phân cho những sinh viên có ít nhất 2 điểm đã nhập và trung bình chưa làm tròn từ 7. Không tính trọng số tín chỉ.',
     'COUNT(Diem) bỏ qua NULL. Dùng HAVING để kiểm tra nhóm, ROUND để hiển thị.',"""
SELECT MaSV, ROUND(AVG(Diem),2) AS TrungBinh
FROM DangKy
GROUP BY MaSV
HAVING COUNT(Diem)>=2 AND AVG(Diem)>=7;""")
task('s08','Đứng đầu từng môn',2,'4A:57 b97:1','Trả MaMH, MaSV, Diem của sinh viên có điểm cao nhất trong mỗi môn. Giữ mọi trường hợp đồng hạng. Bỏ môn chưa ai có điểm.',
     'So sánh với MAX trong truy vấn con tương quan theo MaMH.',"""
SELECT d.MaMH, d.MaSV, d.Diem
FROM DangKy d
WHERE d.Diem = (
  SELECT MAX(x.Diem) FROM DangKy x WHERE x.MaMH=d.MaMH
);""")
task('s09','Học DB nhưng chưa học CT',2,'4A:49','Trả một cột MaSV của người đã đăng ký DB nhưng chưa đăng ký CT, bất kể điểm. Không lặp mã.',
     'Đây là hiệu hai tập. Có thể dùng EXCEPT hoặc NOT EXISTS.',"""
SELECT MaSV FROM DangKy WHERE MaMH='DB'
EXCEPT
SELECT MaSV FROM DangKy WHERE MaMH='CT';""")
task('s10','Hoàn thành mọi môn bắt buộc',3,'4A:64 3B:53 b97:1','Trả MaSV, Ten của người có điểm từ 5 ở tất cả các môn BatBuoc = 1. Nếu không có môn bắt buộc, trả mọi sinh viên.',
     'Không tồn tại môn bắt buộc mà sinh viên không có lượt đạt. Dùng hai lần NOT EXISTS.',"""
SELECT s.MaSV, s.Ten
FROM SinhVien s
WHERE NOT EXISTS (
  SELECT 1 FROM MonHoc m
  WHERE m.BatBuoc=1 AND NOT EXISTS (
    SELECT 1 FROM DangKy d
    WHERE d.MaSV=s.MaSV AND d.MaMH=m.MaMH AND d.Diem>=5
  )
);""")
task('s11','Điểm theo tín chỉ',3,'4A:74','Tính MaSV và điểm trung bình có trọng số TinChi, làm tròn 2 chữ số. Chỉ xét người có ít nhất một điểm. Môn chưa có điểm bị loại khỏi cả tử và mẫu.',
     'Dùng SUM(Diem*TinChi) chia SUM(TinChi) sau khi loại các dòng NULL. Giữ phép chia số thực.',"""
SELECT d.MaSV, ROUND(1.0*SUM(d.Diem*m.TinChi)/SUM(m.TinChi),2) AS TB
FROM DangKy d JOIN MonHoc m ON m.MaMH=d.MaMH
WHERE d.Diem IS NOT NULL
GROUP BY d.MaSV;""")
task('s12','Bổ sung đăng ký còn thiếu',2,'4A:86','Dùng một INSERT thêm môn DB cho mọi sinh viên CSE chưa đăng ký DB. Để điểm mới là NULL. Giữ nguyên các đăng ký khác.',
     'Kết hợp INSERT INTO … SELECT với NOT EXISTS để tránh trùng khóa.',"""
INSERT INTO DangKy(MaSV,MaMH)
SELECT s.MaSV,'DB' FROM SinhVien s
WHERE s.Khoa='CSE' AND NOT EXISTS (
  SELECT 1 FROM DangKy d WHERE d.MaSV=s.MaSV AND d.MaMH='DB'
);""",mode='insert',probe="SELECT * FROM DangKy ORDER BY MaSV, MaMH")
task('s13','Cộng điểm có giới hạn',2,'4A:93','Dùng UPDATE cộng 0.5 điểm cho các lượt môn DB đã nhập điểm. Chặn trên ở 10. Giữ nguyên NULL và các môn khác.',
     'Dùng CASE WHEN hoặc MIN(10, Diem+0.5) trong SQLite.',"""
UPDATE DangKy
SET Diem=CASE WHEN Diem+0.5>10 THEN 10 ELSE Diem+0.5 END
WHERE MaMH='DB' AND Diem IS NOT NULL;""",mode='update',probe="SELECT * FROM DangKy ORDER BY MaSV, MaMH")
task('s14','Dọn lượt chưa có điểm',1,'4A:91','Dùng DELETE xóa mọi dòng ở DangKy có Diem là NULL. Không xóa những dòng có điểm 0.',
     'Thử SELECT kiểm tra điều kiện ở chế độ tự do trước khi DELETE.',"""
DELETE FROM DangKy WHERE Diem IS NULL;""",mode='delete',probe="SELECT * FROM DangKy ORDER BY MaSV, MaMH")
task('s15','Khung nhìn môn đã đạt',2,'4A:105','Tạo VIEW tên DaDat gồm ba cột MaSV, MaMH, Diem theo thứ tự đó. Chỉ giữ các lượt có điểm từ 5.',
     'CREATE VIEW … AS SELECT … và dùng điều kiện Diem >= 5.',"""
CREATE VIEW DaDat AS
SELECT MaSV, MaMH, Diem FROM DangKy WHERE Diem>=5;""",mode='view',probe='SELECT * FROM DaDat')
task('s16','Bảng theo dõi học kỳ',3,'4A:17 4A:24','Tạo bảng KeHoach(MaSV INTEGER, MaMH TEXT, Ky INTEGER) theo thứ tự này. Cả ba cột bắt buộc, tổ hợp cả ba là khóa chính. MaSV, MaMH lần lượt tham chiếu SinhVien và MonHoc. Ky chỉ nhận các số nguyên 1, 2, 3.',
     'SQLite cần NOT NULL rõ trên từng cột của khóa ghép. Dùng CHECK với IN và khai báo hai FOREIGN KEY.',"""
CREATE TABLE KeHoach (
  MaSV INTEGER NOT NULL REFERENCES SinhVien(MaSV),
  MaMH TEXT NOT NULL REFERENCES MonHoc(MaMH),
  Ky INTEGER NOT NULL CHECK (Ky IN (1,2,3)),
  PRIMARY KEY(MaSV,MaMH,Ky)
);""",mode='table',probe='PRAGMA table_info(KeHoach)')
task('c01','Nhân viên và quản lý',2,'4A:41 4A:67','Trả MaNV, tên nhân viên, tên quản lý trực tiếp. Giữ cả người không có quản lý với tên quản lý là NULL.',
     'Dùng NhanVien hai lần với bí danh khác nhau. Khóa ngoại QuanLy nằm ở nhân viên cấp dưới.',"""
SELECT n.MaNV, n.Ten, q.Ten AS TenQuanLy
FROM NhanVien n LEFT JOIN NhanVien q ON n.QuanLy=q.MaNV;""")
task('c02','Lương trên trung bình phòng',2,'4A:57 4A:74','Trả MaNV, MaPB, Luong của người có lương cao hơn mức trung bình phòng mình. Loại người chưa thuộc phòng.',
     'Tính trung bình trong truy vấn con, tương quan bằng MaPB. Đừng dùng >=.',"""
SELECT n.MaNV, n.MaPB, n.Luong
FROM NhanVien n
WHERE n.Luong > (
  SELECT AVG(x.Luong) FROM NhanVien x WHERE x.MaPB=n.MaPB
);""")
task('c03','Quỹ lương từng phòng',2,'4A:69 4A:74','Trả MaPB, TenPB và tổng lương của từng phòng, kể cả phòng trống với tổng bằng 0. Không gộp các phòng cùng tên.',
     'COALESCE(SUM(…),0) thay thế tổng rỗng. Dùng LEFT JOIN và nhóm theo mã.',"""
SELECT p.MaPB, p.TenPB, COALESCE(SUM(n.Luong),0) AS Tong
FROM Phong p LEFT JOIN NhanVien n ON n.MaPB=p.MaPB
GROUP BY p.MaPB, p.TenPB;""")
task('c04','Dự án khác phòng',2,'4A:66 a7:20','Tìm MaNV, Ten của nhân viên tham gia ít nhất một dự án khác phòng mình, không lặp người và bỏ người chưa có phòng.',
     'Nối qua PhanCong rồi so sánh MaPB hai bên. Có thể dùng DISTINCT hoặc EXISTS.',"""
SELECT DISTINCT n.MaNV, n.Ten
FROM NhanVien n
JOIN PhanCong c ON c.MaNV=n.MaNV
JOIN DuAn a ON a.MaDA=c.MaDA
WHERE a.MaPB<>n.MaPB;""")
task('c05','Thống kê nhân sự trên 15 giờ',3,'4A:69 b83:1','Trả MaPB và số nhân viên của phòng có ít nhất một phân công trên 15 giờ. Đếm mỗi người đúng một lần. Giữ phòng có kết quả 0. Xếp số người giảm, rồi MaPB tăng.',
     'Đếm DISTINCT MaNV từ bảng phân công sau khi lọc trong ON. Không đếm khóa của bảng nhân viên.',"""
SELECT p.MaPB, COUNT(DISTINCT c.MaNV) AS SoNguoi
FROM Phong p LEFT JOIN NhanVien n ON n.MaPB=p.MaPB
LEFT JOIN PhanCong c ON c.MaNV=n.MaNV AND c.Gio>15
GROUP BY p.MaPB ORDER BY SoNguoi DESC, p.MaPB;""",order=True)
task('c06','Làm đủ dự án phòng 1',3,'3B:53 4A:64','Trả một cột MaNV cho mọi nhân viên được phân công vào tất cả dự án do phòng 1 quản lý. Chỉ tính sự tồn tại của phân công. Nếu phòng 1 không có dự án, trả rỗng.',
     'Thêm điều kiện có dự án của phòng 1 vào mẫu chia bằng hai lần NOT EXISTS.',"""
SELECT n.MaNV FROM NhanVien n
WHERE EXISTS (SELECT 1 FROM DuAn WHERE MaPB=1)
AND NOT EXISTS (
  SELECT 1 FROM DuAn d WHERE d.MaPB=1 AND NOT EXISTS (
    SELECT 1 FROM PhanCong c WHERE c.MaDA=d.MaDA AND c.MaNV=n.MaNV
  )
);""")
task('c07','Cặp đồng nghiệp cùng dự án',3,'4A:41 4A:46','Trả mỗi cặp mã nhân viên từng cùng được phân công vào một dự án đúng một lần. Cột đầu là mã nhỏ hơn, cột sau là mã lớn hơn. Không ghép người với chính mình.',
     'Tự kết PhanCong theo MaDA. Thêm bất đẳng thức để loại các cặp đối xứng và dùng DISTINCT.',"""
SELECT DISTINCT x.MaNV, y.MaNV
FROM PhanCong x JOIN PhanCong y ON x.MaDA=y.MaDA
WHERE x.MaNV<y.MaNV;""")
task('c08','Chặn giảm lương bằng trigger',3,'4B:29 b89:1','Trong SQLite, tạo trigger tên ChanGiam từ chối cả câu UPDATE nếu lương mới thấp hơn lương cũ ở bất kỳ dòng nào. Cho phép tăng, giữ nguyên lương và sửa tên. Dùng RAISE(ABORT, …).',
     'SQLite dùng FOR EACH ROW cùng OLD và NEW. Khác với bảng inserted và deleted của SQL Server.',"""
CREATE TRIGGER ChanGiam BEFORE UPDATE OF Luong ON NhanVien
FOR EACH ROW WHEN NEW.Luong < OLD.Luong
BEGIN
  SELECT RAISE(ABORT, 'Khong duoc giam luong');
END;""",mode='trigger',probe="SELECT name AS Ten, tbl_name AS Bang FROM sqlite_master WHERE type='trigger'")

# IDs and solutions in the original collection stay stable across imports.
TOPICS = {
    'basic':'SELECT & điều kiện', 'join':'JOIN & tự nối', 'group':'GROUP BY & HAVING',
    'exists':'Truy vấn con & NULL', 'set':'Phép tập hợp', 'division':'Phép chia & “mọi”',
    'rank':'Cực trị & đồng hạng', 'dml':'INSERT · UPDATE · DELETE',
    'ddl':'Bảng & VIEW', 'trigger':'Trigger', 'advanced':'Mở rộng · CTE & cửa sổ',
}
ORIGINAL = {
    's01':('basic','Kết quả đúng tập nhưng sai thứ tự vẫn chưa đạt. Thứ tự vật lý của bảng có thể thay đổi.'),
    's02':('basic','Mốc 4 cũng được tính. Điều kiện bắt buộc và số tín chỉ phải đồng thời đúng.'),
    's03':('basic','Diem = NULL cho UNKNOWN. Điểm 0 là một giá trị đã biết.'),
    's04':('join','Mốc đạt gồm cả điểm 5. Khi bằng điểm, thứ tự MaSV vẫn quyết định vị trí.'),
    's05':('join','COUNT(*) tính cả dòng bù NULL của LEFT JOIN. COUNT(Diem) lại bỏ người đang chờ điểm.'),
    's06':('exists','Đăng ký chưa nhập điểm vẫn là đăng ký. Hãy kiểm tra sự tồn tại của dòng thay vì giá trị Diem.'),
    's07':('group','COUNT(*) tính cả điểm chưa nhập. Làm tròn trung bình trước khi lọc có thể nâng 6.997 lên 7.'),
    's08':('rank','LIMIT 1 bỏ các trường hợp đồng hạng. So với MAX toàn bảng cũng làm mất các môn khác.'),
    's09':('set','Điều kiện MaMH khác CT trên dòng DB không loại được người có một dòng CT riêng.'),
    's10':('division','Không có môn bắt buộc thì không ai có thể thiếu môn. Cần xét cả người chưa có đăng ký.'),
    's11':('group','Nếu tính cả tín chỉ của môn chưa chấm vào mẫu, trung bình sẽ bị kéo xuống như khi môn đó nhận 0.'),
    's12':('dml','Kiểm tra cặp sinh viên và DB. Đã đăng ký môn khác không làm sinh viên mất quyền được thêm DB.'),
    's13':('dml','Không gán 0 cho điểm chưa có. Chặn kết quả sau khi cộng để giữ cả điểm sát trần.'),
    's14':('dml','DELETE bỏ cả dòng. Một điểm 0 không phải dấu hiệu cần xóa.'),
    's15':('ddl','Các cột của view là giao diện cho truy vấn sau. Kiểm tra cả tên cột và thứ tự cột.'),
    's16':('ddl','SQLite cho phép số 1.5 trong cột INTEGER thông thường. BETWEEN 1 AND 3 chưa đủ để chặn.'),
    'c01':('join','Nối trong sẽ loại nhân viên có QuanLy bằng NULL. Hai bí danh giúp phân biệt đúng vai trò.'),
    'c02':('exists','Trung bình phòng bao gồm chính người đang xét. Điều kiện MaPB tương quan phải chỉ rõ hai bí danh.'),
    'c03':('join','Hai phòng có thể trùng tên. Dùng mã phòng khi gom nhóm và bù 0 cho SUM trên nhóm trống.'),
    'c04':('join','Một người có thể tham gia nhiều dự án ngoài phòng. Khử lặp trên mã và tên thay vì chỉ tên.'),
    'c05':('group','Đếm mỗi người một lần dù họ có nhiều phân công trên 15 giờ. Phòng không đạt vẫn cần một dòng.'),
    'c06':('division','Đề loại trường hợp phòng 1 không có dự án. Phủ định kép riêng lẻ khi đó nhận mọi nhân viên.'),
    'c07':('join','Cặp cùng tham gia hai dự án sẽ lặp hai lần. Cần cố định chiều và khử trùng theo cặp mã.'),
    'c08':('trigger','RAISE(FAIL, …) có thể giữ dòng đã tăng lương trước dòng vi phạm. ABORT hủy mọi thay đổi của lệnh.'),
}
PROBES = {
    'DangKy':'MaSV, MaMH', 'PhanCong':'MaNV, MaDA', 'NhanVien':'MaNV', 'DonHang':'MaDon',
    'ChiTiet':'MaDon, MaSP', 'Thi':'MaHV, MaMon, Lan',
}

def configure(t, spec):
    """Only internal task metadata defines the table and the postcondition to read."""
    if spec == 'order':
        t['order'] = True
    elif spec:
        mode, target, *extra = spec.split(':')
        t.update(mode=mode, target=target)
        if mode in ('insert','update','delete'):
            t['probe'] = f'SELECT * FROM {target} ORDER BY {PROBES[target]}'
        elif mode == 'view':
            t.update(columns=extra[0].split(','), probe=f'SELECT * FROM {target}')
        elif mode == 'table':
            t['probe'] = f'PRAGMA table_info({target})'
        elif mode == 'trigger':
            t.update(on=extra[0], probe="SELECT name AS Ten, tbl_name AS Bang FROM sqlite_master WHERE type='trigger'")
        else:
            raise ValueError(spec)

for key, (topic, trap) in ORIGINAL.items():
    TASKS[key].update(topic=topic, trap=trap)
for key, spec in {'s12':'insert:DangKy','s13':'update:DangKy','s14':'delete:DangKy',
                  's15':'view:DaDat:MaSV,MaMH,Diem', 's16':'table:KeHoach',
                  'c08':'trigger:ChanGiam:NhanVien'}.items():
    configure(TASKS[key], spec)

def load_collection(db, prefix):
    source = Path(__file__).with_name('content') / f'sql-{db}.txt'
    for block in source.read_text(encoding='utf-8').strip().split('\n\n'):
        meta, prompt, hint, trap, solution = block.split('\n',4)
        key, level, topic, title, refs, *options = meta.removeprefix('##').split('|')
        if (not meta.startswith('##'+prefix) or key in TASKS or topic not in TOPICS
                or level not in ('1','2','3') or len(options)>1):
            raise ValueError(f'Invalid SQL task: {meta}')
        task(key,title,int(level),refs,prompt,hint,solution)
        TASKS[key].update(topic=topic, db=db, trap=trap, extended=True)
        configure(TASKS[key], options[0] if options else '')

for db, prefix in [('school','s'),('company','c'),('shop','o'),('retake','r')]:
    load_collection(db,prefix)

# Keep the exercise pager in the same order as the bank.
TASKS = dict(sorted(TASKS.items(), key=lambda x: ('scor'.index(x[0][0]), x[0])))

# These timed coding drills are separate from the full written/choice papers.
SQL_EXAMS = [
    dict(id='sql1', title='Đăng ký môn học', minutes=30, ids=['s04','s17','s18','s23','s29'],
         desc='Lọc điểm, đếm có điều kiện và thêm đăng ký còn thiếu.'),
    dict(id='sql2', title='Nhân sự và dự án', minutes=40, ids=['c10','c12','c16','c22','c26'],
         desc='Nối bảng, tránh đếm trùng và cập nhật theo nhóm.'),
    dict(id='sql3', title='Đối soát bán hàng', minutes=45, ids=['o01','o04','o06','o08','o10'],
         desc='Mốc thời gian, thanh toán nhiều lần và phép chia.'),
    dict(id='sql4', title='Hồ sơ thi lại', minutes=45, ids=['r02','r04','r07','r10','r14'],
         desc='Chọn đúng lần thi, tích lũy tín chỉ và xét tiên quyết.'),
    dict(id='sql5', title='Bảng, view và trigger', minutes=50, ids=['s30','s32','c29','c30','c31'],
         desc='Ràng buộc nhiều cột, view giữ nhóm trống và giới hạn giờ.'),
    dict(id='sql6', title='Thử thách tổng hợp', minutes=60, ids=['s21','c17','o09','r06','r16'],
         desc='So sánh tập, gom nhiều nhánh, đồng hạng và kiểm tra liên bảng.'),
]

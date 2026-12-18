"""The SQL tasks use SQLite syntax. Answers are executable references."""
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

"""Small deterministic cases for feedback. The first case is the editor sample."""
SCHOOL_EXTRA = [
    ([(1,'Hà','EE'),(2,'Hà','CSE'),(3,'Hà','CSE'),(4,'Bảo','EE'),(5,'Minh','ME'),(6,'Phúc','ME'),(7,'Phúc','ME')],
     [('DB','CSDL',3,1),('CT','CTDL',4,1),('TK','Thống kê',2,0),('IN','Tiếng Anh',2,0)],
     [(1,'DB',9.9),(1,'CT',7),(2,'DB',9.9),(2,'CT',7),(3,'DB',9),(3,'TK',7),(4,'CT',4),
      (4,'TK',None),(5,'DB',9),(5,'CT',7),(5,'TK',6.99),(5,'IN',5)]),
    ([(3,'Khiêm','CSE'),(8,'Ánh','CSE'),(14,'Hà','CSE'),(16,'Lê','ME'),(21,'Hoa','ME'),(39,'Vũ','EE')],
     [('DB','CSDL',4,1),('CT','CTDL',3,0),('LT','Lập trình',4,0),('EN','Anh văn',2,0)],
     [(3,'DB',None),(3,'CT',None),(8,'DB',7),(8,'LT',6.994),(14,'CT',0),(14,'DB',5),(14,'LT',None),
      (16,'DB',5),(16,'EN',None),(21,'CT',8),(21,'LT',10),(21,'EN',5),(39,'DB',5)]),
]

COMPANY_EXTRA = [
    ([(1,'Hạ tầng'),(3,'Nghiên cứu'),(6,'Kế toán'),(9,'Nhân sự')],
     [(1,'An',5000,1,None),(3,'Hạ',4000,1,1),(6,'Hạ',4000,1,1),(9,'Lam',3200,1,3),(10,'Nam',2000,3,9),
      (11,'Kim',1800,3,9),(19,'Minh',1500,None,1),(24,'Lan',1600,6,None)],
     [(10,'Đào tạo',1),(11,'Đào tạo',1),(12,'Cải tiến',1),(15,'Hồ sơ',3),(16,'Kỹ năng',3),(18,'Quỹ',6)],
     [(1,10,16),(1,11,16),(1,12,16),(3,10,16),(3,11,16),(3,12,15),(6,10,16),(6,11,16),(6,12,1),
      (6,15,15),(9,10,0),(10,15,15),(11,15,0),(19,16,30)]),
    ([(1,'Dữ liệu'),(2,'Phát triển'),(3,'Dữ liệu'),(5,'Kinh doanh')],
     [(1,'Mai',1001,1,None),(7,'Dũng',1200,1,1),(8,'Minh',1200,1,7),(11,'Vy',1355,2,1),
      (13,'Trâm',1300,2,11),(15,'An',1250,2,11),(19,'Lan',1100,2,11),(21,'Hạ',1500,None,21)],
     [(11,'Báo cáo',2),(12,'Dự toán',2),(19,'Triển khai',3),(20,'Triển khai',3)],
     [(7,11,30),(7,12,1),(1,11,0),(8,11,30),(11,11,10),(11,12,20),(13,12,24),(15,12,24),(19,12,1),(21,19,0)]),
]

SHOP_DDL = """
CREATE TABLE KhachHang (
  MaKH INTEGER PRIMARY KEY, Ten TEXT NOT NULL, ThanhPho TEXT NOT NULL
);
CREATE TABLE SanPham (
  MaSP INTEGER PRIMARY KEY, TenSP TEXT NOT NULL, Nhom TEXT NOT NULL,
  Gia INTEGER NOT NULL CHECK(Gia >= 0)
);
CREATE TABLE DonHang (
  MaDon INTEGER PRIMARY KEY, MaKH INTEGER REFERENCES KhachHang,
  Ngay TEXT NOT NULL, -- YYYY-MM-DD
  TrangThai TEXT NOT NULL CHECK(TrangThai IN ('MO','GIAO','HUY'))
);
CREATE TABLE ChiTiet (
  MaDon INTEGER NOT NULL REFERENCES DonHang,
  MaSP INTEGER NOT NULL REFERENCES SanPham,
  SoLuong INTEGER NOT NULL CHECK(SoLuong > 0),
  DonGia INTEGER NOT NULL CHECK(DonGia >= 0),
  PRIMARY KEY(MaDon, MaSP)
);
CREATE TABLE ThanhToan (
  MaTT INTEGER PRIMARY KEY, MaDon INTEGER NOT NULL REFERENCES DonHang,
  SoTien INTEGER NOT NULL CHECK(SoTien > 0)
);
"""

CUSTOMERS = [(1,'An','Huế'),(2,'Bảo','Hà Nội'),(3,'An','Huế'),(4,'Chi','Đà Lạt'),(5,'Dũng','Hà Nội')]
PRODUCTS = [(1,'Bút chì','Bút',12),(2,'Bút bi','Bút',15),(3,'Vở kẻ','Vở',35),
            (4,'Vở ô','Vở',35),(5,'Tẩy','Khác',5)]
SHOP = ('Đơn hàng & thanh toán', SHOP_DDL, ('KhachHang','SanPham','DonHang','ChiTiet','ThanhToan'), [
    (CUSTOMERS, PRODUCTS,
     [(10,1,'2025-12-31','GIAO'),(11,2,'2026-01-01','GIAO'),(12,1,'2026-01-01','GIAO'),
      (13,1,'2026-01-03','HUY'),(14,2,'2026-01-31','MO'),(15,3,'2026-02-01','GIAO'),
      (16,None,'2026-02-01','GIAO'),(17,4,'2026-02-02','HUY'),(18,1,'2026-01-01','GIAO'),
      (19,3,'2026-02-08','MO')],
     [(10,1,2,10),(10,2,1,15),(11,3,2,35),(11,1,1,10),(12,1,1,10),(12,3,1,25),
      (13,5,10,5),(14,2,2,15),(15,2,1,15),(16,3,1,35),(17,1,2,10),(18,2,2,15),(18,3,1,30)],
     [(1,10,35),(2,11,20),(3,11,20),(4,12,40),(5,13,50),(6,14,10),(7,16,35),(8,18,10),(9,18,50)]),
    ([(8,'Vy','Huế'),(9,'An','Đà Nẵng'),(11,'Vy','Huế')], PRODUCTS[:4],
     [(1,8,'2026-01-31','GIAO'),(7,8,'2026-02-01','GIAO'),(2,8,'2026-01-31','GIAO'),
      (3,9,'2026-02-01','GIAO'),(4,9,'2025-01-01','GIAO'),(5,11,'2025-12-20','MO'),
      (9,8,'2026-02-02','HUY'),(10,None,'2026-01-12','MO')],
     [(1,1,2,10),(1,3,1,20),(1,4,1,20),(2,2,1,10),(3,1,6,10),(4,4,1,10),
      (5,1,5,12),(7,3,1,10),(9,2,2,15),(10,2,1,30)],
     [(1,1,10),(3,1,15),(4,1,35),(6,2,2),(7,3,30),(8,3,10),(10,4,10),(13,5,61),(17,7,11)]),
    (CUSTOMERS, PRODUCTS[2:],
     [(2,1,'2026-01-02','MO'),(3,2,'2026-01-02','HUY'),(4,1,'2026-01-03','MO')],
     [(2,3,1,35),(3,4,1,35)], [(1,3,35),(2,4,10)]),
    (CUSTOMERS, PRODUCTS[:3],
     [(1,1,'2024-02-28','GIAO'),(2,1,'2024-02-29','GIAO'),(3,1,'2024-03-01','GIAO'),
      (4,2,'2024-02-28','GIAO'),(5,2,'2024-02-28','GIAO'),(6,2,'2024-03-01','GIAO'),
      (7,4,'2026-01-31','GIAO'),(8,None,'2026-01-15','GIAO'),(9,4,'2026-01-30','HUY')],
     [(1,1,1,10),(2,1,1,10),(2,2,2,5),(3,3,2,10),(4,1,2,10),(5,3,1,20),
      (6,1,1,10),(7,1,1,10),(8,2,1,10),(9,2,1,10)], []),
    ([(2,'Tâm','Huế'),(7,'Mai','Huế'),(9,'An','Huế')], [(2,'Bút','Bút',0),(8,'Bút','Bút',10),(4,'Vở','Vở',20)],
     [(9,2,'2026-01-08','GIAO'),(6,2,'2026-01-10','GIAO'),(7,7,'2026-01-08','GIAO'),
      (4,None,'2026-01-09','GIAO'),(2,2,'2026-01-10','GIAO'),(3,7,'2026-01-09','GIAO'),
      (1,9,'2026-01-09','GIAO'),(5,9,'2026-01-09','GIAO')],
     [(9,2,3,0),(6,2,2,5),(6,8,1,10),(7,8,2,10),(4,2,1,5),(2,8,1,10),
      (3,2,1,10),(3,4,1,20),(1,4,1,20),(5,4,1,10)],
     [(7,6,10),(9,6,10),(1,7,10),(4,9,20),(5,3,10),(11,3,30)]),
    (CUSTOMERS, PRODUCTS,
     [(2,1,'2026-03-30','GIAO'),(6,1,'2026-04-01','GIAO'),(9,2,'2026-03-31','GIAO'),
      (10,3,'2026-03-30','GIAO'),(12,3,'2026-03-31','GIAO'),(5,1,'2026-01-01','GIAO'),
      (3,3,'2026-03-29','GIAO'),(1,3,'2026-02-28','GIAO'),(4,5,'2026-01-01','MO')],
     [(2,1,1,12),(2,3,1,35),(6,2,1,15),(9,2,2,15),(9,3,1,35),(10,1,1,12),
      (10,3,1,35),(12,2,1,15),(12,4,1,10),(5,4,2,35),(3,5,1,5),(4,1,1,12)],
     [(1,9,10),(2,9,20),(3,9,35),(4,10,100),(5,4,10),(6,4,2),(7,1,10)]),
])

RETAKE_DDL = """
CREATE TABLE HocVien (
  MaHV INTEGER PRIMARY KEY, Ten TEXT NOT NULL, Lop TEXT NOT NULL
);
CREATE TABLE Mon (
  MaMon TEXT NOT NULL PRIMARY KEY, TenMon TEXT NOT NULL,
  SoTC INTEGER NOT NULL CHECK(SoTC>0)
);
CREATE TABLE TienQuyet (
  MaMon TEXT NOT NULL REFERENCES Mon, MonTruoc TEXT NOT NULL REFERENCES Mon,
  PRIMARY KEY(MaMon, MonTruoc), CHECK(MaMon <> MonTruoc)
);
CREATE TABLE Thi (
  MaHV INTEGER NOT NULL REFERENCES HocVien, MaMon TEXT NOT NULL REFERENCES Mon,
  Lan INTEGER NOT NULL CHECK(Lan >= 1 AND typeof(Lan)='integer'),
  Diem REAL CHECK(Diem BETWEEN 0 AND 10),
  PRIMARY KEY(MaHV, MaMon, Lan)
);
"""
LEARNERS = [(1,'Lan','A'),(2,'Quân','A'),(3,'Lan','B'),(4,'Vân','A'),(5,'Minh','B'),(6,'Duy','C')]
MODULES = [('LT','Lập trình',3),('CT','Cấu trúc dữ liệu',4),('DB','Cơ sở dữ liệu',4),
           ('TK','Thống kê',3),('ML','Học máy',4)]
REQS = [('CT','LT'),('DB','CT'),('DB','TK'),('ML','DB'),('ML','CT')]
RETAKE = ('Thi lại & tiên quyết', RETAKE_DDL, ('HocVien','Mon','TienQuyet','Thi'), [
    (LEARNERS, MODULES, REQS,
     [(1,'LT',1,7),(1,'CT',1,4),(1,'CT',2,8),(1,'DB',1,3),(1,'DB',2,5),(1,'TK',1,6),
      (2,'LT',1,5),(2,'CT',1,8),(2,'CT',2,4),(2,'TK',1,None),(2,'DB',1,None),
      (3,'LT',1,0),(3,'LT',2,4),(3,'LT',3,None),(3,'TK',1,8),
      (4,'CT',1,4),(4,'CT',3,8),(4,'TK',1,7),(4,'DB',1,8),(4,'DB',2,None),(5,'LT',1,7),(5,'TK',1,4)]),
    ([(3,'An','C'),(7,'Hà','C'),(8,'An','C'),(12,'Vy','D')], MODULES, [('DB','LT'),('CT','DB'),('ML','CT')],
     [(3,'LT',1,4),(3,'LT',2,4),(3,'LT',3,7),(3,'DB',1,6),(3,'DB',2,9),(3,'DB',3,9),
      (7,'LT',1,6),(7,'LT',2,None),(7,'TK',1,4),(7,'TK',2,None),(7,'TK',3,5),(7,'ML',1,8),
      (8,'LT',2,9),(8,'LT',3,8),(8,'DB',1,10),(12,'LT',1,None),(12,'CT',1,None)]),
    (LEARNERS, MODULES[:3], [],
     [(1,'CT',1,None),(1,'CT',2,None),(2,'LT',2,0),(2,'LT',4,5),(2,'DB',3,4),(3,'CT',1,4.99),
      (4,'LT',1,5),(4,'CT',1,5),(4,'DB',1,5),(5,'LT',1,6),(5,'LT',3,6),(5,'LT',5,6)]),
    (LEARNERS, MODULES, [('LT','CT'),('CT','DB'),('DB','LT'),('ML','DB'),('TK','CT')], []),
    (LEARNERS, MODULES, REQS + [('CT','TK')],
     [(1,'LT',1,6),(1,'LT',2,7),(1,'CT',1,9),(1,'DB',1,10),(1,'TK',1,10),(1,'ML',1,8),
      (2,'CT',1,9),(2,'TK',1,4),(2,'TK',2,5),(2,'LT',1,9),(2,'DB',1,5),(2,'DB',4,8),
      (3,'TK',1,5),(3,'CT',1,4),(3,'CT',2,4),(3,'CT',3,6),(3,'CT',4,3),
      (4,'LT',1,8),(4,'DB',1,5),(4,'DB',2,5),(5,'TK',1,8),(5,'ML',1,10),(6,'DB',1,9)]),
    (LEARNERS[:4], MODULES, [('DB','CT'),('DB','LT'),('CT','LT'),('ML','DB'),('ML','TK')],
     [(1,'LT',1,5),(1,'CT',1,4),(1,'CT',2,5),(1,'CT',3,None),(1,'DB',1,4),
      (2,'LT',1,8),(2,'LT',2,0),(2,'CT',1,8),(2,'DB',1,6),(2,'DB',2,9),(2,'DB',3,10),
      (3,'CT',1,6),(3,'LT',1,4),(3,'LT',2,3),(3,'LT',4,2),(4,'CT',1,8),(4,'LT',1,8)]),
])

"""Practice databases. Every run is rebuilt in a new in-memory SQLite connection."""
import sqlite3
from sql_fixtures import SCHOOL_EXTRA, COMPANY_EXTRA, SHOP, RETAKE

SCHOOL = """
CREATE TABLE SinhVien (
  MaSV INTEGER PRIMARY KEY, Ten TEXT NOT NULL, Khoa TEXT NOT NULL
);
CREATE TABLE MonHoc (
  MaMH TEXT NOT NULL PRIMARY KEY, TenMH TEXT NOT NULL,
  TinChi INTEGER NOT NULL CHECK(TinChi>0),
  BatBuoc INTEGER NOT NULL CHECK(BatBuoc IN (0,1))
);
CREATE TABLE DangKy (
  MaSV INTEGER NOT NULL REFERENCES SinhVien(MaSV),
  MaMH TEXT NOT NULL REFERENCES MonHoc(MaMH),
  Diem REAL CHECK(Diem BETWEEN 0 AND 10),
  PRIMARY KEY(MaSV, MaMH)
);
"""
COMPANY = """
CREATE TABLE Phong (
  MaPB INTEGER PRIMARY KEY, TenPB TEXT NOT NULL
);
CREATE TABLE NhanVien (
  MaNV INTEGER PRIMARY KEY, Ten TEXT NOT NULL,
  Luong INTEGER NOT NULL CHECK(Luong>=0),
  MaPB INTEGER REFERENCES Phong(MaPB),
  QuanLy INTEGER REFERENCES NhanVien(MaNV)
);
CREATE TABLE DuAn (
  MaDA INTEGER PRIMARY KEY, TenDA TEXT NOT NULL,
  MaPB INTEGER NOT NULL REFERENCES Phong(MaPB)
);
CREATE TABLE PhanCong (
  MaNV INTEGER NOT NULL REFERENCES NhanVien(MaNV),
  MaDA INTEGER NOT NULL REFERENCES DuAn(MaDA),
  Gio INTEGER NOT NULL CHECK(Gio>=0),
  PRIMARY KEY(MaNV, MaDA)
);
"""
SCHOOL_DATA=[
 ([(1,'An','CSE'),(2,'Bình','CSE'),(3,'Chi','EE'),(4,'Dũng','CSE'),(5,'Hà','EE'),(6,'An','ME'),(7,'Khoa','CSE')],
  [('DB','Cơ sở dữ liệu',4,1),('CT','Cấu trúc dữ liệu',4,1),('AI','Trí tuệ nhân tạo',3,0),('MT','Mạng máy tính',3,0),('HD','Hệ điều hành',4,0)],
  [(1,'DB',8),(1,'CT',9),(1,'AI',7),(2,'DB',5),(2,'CT',None),(3,'DB',9),(3,'MT',4),(4,'DB',None),(4,'AI',8),(5,'DB',4),(5,'CT',6),(6,'DB',9),(6,'CT',8)]),
 ([(2,'Linh','EE'),(8,'Minh','CSE'),(9,'Linh','CSE'),(12,'Phúc','ME'),(17,'Bích','CSE'),(21,'An','CSE')],
  [('DB','Cơ sở dữ liệu',3,1),('CT','Cấu trúc dữ liệu',4,0),('AI','Trí tuệ nhân tạo',3,1),('OS','Hệ điều hành',4,1)],
  [(2,'DB',4.95),(2,'AI',None),(8,'DB',10),(8,'OS',10),(8,'AI',10),(8,'CT',4),(9,'AI',5),(9,'DB',7.5),(9,'OS',5),(12,'CT',7.5),(17,'DB',0),(17,'OS',None)]),
 ([(5,'Ngọc','EE'),(6,'An','CSE'),(15,'Khoa','CSE'),(20,'Thi','CSE')],
  [('DB','Cơ sở dữ liệu',4,0),('CT','Cấu trúc dữ liệu',4,0),('AI','Trí tuệ nhân tạo',3,0)],
  [(5,'CT',8),(5,'DB',8),(6,'DB',8),(6,'CT',6),(15,'CT',None)]),
 ([(3,'Vân','CSE'),(7,'An','CSE'),(9,'Phú','EE'),(13,'Nam','ME')],
  [('DB','Cơ sở dữ liệu',4,1),('AI','Trí tuệ nhân tạo',3,0),('CT','Cấu trúc dữ liệu',4,1),('HM','Hình họa',2,0)],
  [(3,'DB',None),(7,'AI',6.5),(7,'CT',5),(13,'CT',5),(13,'DB',None),(9,'CT',0),(9,'AI',5)])
]
COMPANY_DATA=[
 ([(1,'Kỹ thuật'),(2,'Kinh doanh'),(3,'Nhân sự'),(4,'Hỗ trợ')],
  [(1,'An',2400,1,None),(2,'Bình',1800,2,None),(3,'Chi',1500,1,1),(4,'Duy',1200,1,1),(5,'Hà',1800,2,2),(6,'Lan',900,3,2),(7,'An',1300,None,None)],
  [(10,'Atlas',1),(20,'Nova',2),(30,'Luna',1),(40,'Sol',4)],
  [(1,10,10),(1,30,22),(2,20,16),(3,10,11),(3,20,18),(3,30,4),(4,30,2),(5,10,16),(5,20,17)]),
 ([(1,'Kỹ thuật'),(2,'Kỹ thuật'),(5,'Tư vấn'),(9,'Hỗ trợ')],
  [(2,'Tú',3000,2,None),(8,'Nam',3000,1,2),(14,'Tú',1100,2,2),(17,'Hà',1200,2,8),(21,'Nhi',900,1,None),(25,'Phi',2200,5,None)],
  [(2,'Hạ',1),(6,'Thu',1),(8,'Đông',2),(19,'Xuân',2)],
  [(2,2,15),(2,6,14),(8,6,23),(8,8,10),(14,8,25),(17,19,16),(17,8,24),(21,2,3),(21,6,31)]),
 ([(1,'Kỹ thuật'),(3,'Kinh doanh'),(4,'Đào tạo')],
  [(2,'Lan',1200,1,None),(5,'Mai',1200,1,2),(10,'Trí',1200,3,2),(17,'Huy',1200,None,None)],
  [(9,'Ảnh',3)],[(2,9,0),(17,9,5)]),
 ([(1,'Kỹ thuật'),(2,'Kinh doanh'),(3,'Đào tạo')],
  [(3,'An',1000,1,None),(4,'An',900,2,3),(7,'Hồng',2000,2,3),(9,'Toàn',900,1,3)],
  [(1,'Dự án 1',1),(2,'Dự án 2',1),(3,'Dự án 3',1)],[])
]
SETS={'school':('Đăng ký môn học',SCHOOL,('SinhVien','MonHoc','DangKy'),SCHOOL_DATA + SCHOOL_EXTRA),
      'company':('Quản lý công ty',COMPANY,('Phong','NhanVien','DuAn','PhanCong'),COMPANY_DATA + COMPANY_EXTRA),
      'shop':SHOP, 'retake':RETAKE}

def seed(key,variant=0):
    title,ddl,tables,fixtures=SETS[key]
    db=sqlite3.connect(':memory:', isolation_level=None)
    db.executescript('PRAGMA foreign_keys=ON; PRAGMA temp_store=MEMORY; PRAGMA trusted_schema=OFF;'+ddl)
    for table,rows in zip(tables,fixtures[variant]):
        if rows:
            db.executemany('INSERT INTO '+table+' VALUES ('+','.join('?' for _ in rows[0])+')',rows)
    return db

def sample(key,variant=0):
    name,ddl,tables,_=SETS[key]
    db=seed(key,variant)
    try:
        data=[]
        for t in tables:
            cur=db.execute('SELECT * FROM '+t)
            data.append(dict(name=t,columns=[x[0] for x in cur.description],rows=cur.fetchall()))
        return dict(name=name,ddl=ddl.strip(),tables=data)
    finally:db.close()

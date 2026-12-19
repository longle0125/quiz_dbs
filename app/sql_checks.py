"""Behavioral checks for DDL exercises. Run on disposable, bounded connections."""
import sqlite3 as sql


def scholarship(db):
    info = db.execute("PRAGMA table_info(HocBong)").fetchall()
    expected = [('masv','integer',1), ('ky','integer',1), ('loai','text',1), ('sotien','integer',1)]
    if [(x[1].lower(),x[2].lower(),x[3]) for x in info] != expected:
        return 'Kiểm tra tên, thứ tự, kiểu và NOT NULL của bốn cột HocBong.'
    if {x[1].lower() for x in info if x[5]} != {'masv','ky'}:
        return 'Khóa chính cần gồm MaSV và Ky.'
    fks = {(x[2].lower(), x[3].lower(), (x[4] or x[3]).lower())
           for x in db.execute('PRAGMA foreign_key_list(HocBong)')}
    if ('sinhvien','masv','masv') not in fks:
        return 'Kiểm tra khóa ngoại MaSV tới SinhVien.'
    a,b = (r[0] for r in db.execute('SELECT MaSV FROM SinhVien ORDER BY 1 LIMIT 2'))
    cases = [
        ((a,1,'A',3000), True), ((a,1,'B',1500), False), ((a,2,'B',1500), True),
        ((a,3,'A',3000), True), ((b,1,'A',3000), True), ((b,0,'A',3000), False),
        ((b,4,'B',1500), False), ((b,1.5,'A',3000), False), ((-1,1,'A',3000), False),
        ((b,2,'A',1500), False), ((b,2,'B',3000), False), ((b,2,'C',3000), False),
        ((b,2,'B',1499), False), ((b,2,'A',3001), False), ((b,2,'B',1500), True)
    ]
    for row, valid in cases:
        try:
            allowed = db.execute('INSERT INTO HocBong VALUES (?,?,?,?)',row).rowcount == 1
        except sql.IntegrityError:
            allowed = False
        if allowed != valid:
            return ('Cần nhận ' if valid else 'Cần từ chối ') + f'dòng HocBong {row}.'
    return ''


def trigger_cases(db, key, variant):
    """Seed additional rows before installing the trigger. Each step must be atomic."""
    a = 1000 + 10*variant
    b,c,d,e = a+1,a+2,a+3,a+4
    if key=='s31':
        db.execute("INSERT INTO SinhVien VALUES (?, 'Nam', 'EE'), (?, 'Linh', 'EE')",(a,b))
        db.execute("INSERT INTO DangKy VALUES (?,'DB',NULL),(?,'DB',7)",(a,b))
        return [
            (f'UPDATE DangKy SET Diem=Diem WHERE MaSV>={a}',2,'giữ điểm cũ, kể cả NULL'),
            (f'UPDATE DangKy SET Diem=0 WHERE MaSV={a}',1,'nhập điểm 0 lần đầu'),
            (f'UPDATE DangKy SET Diem=Diem+1 WHERE MaSV>={a}',2,'tăng nhiều điểm'),
            (f'UPDATE DangKy SET Diem=NULL WHERE MaSV={b}',0,'xóa điểm đã có thành NULL'),
            (f'UPDATE DangKy SET Diem=7.9 WHERE MaSV={b}',0,'hạ điểm đã nhập'),
            (f'UPDATE DangKy SET Diem=5 WHERE MaSV>={a}',0,'một dòng tăng rồi một dòng giảm'),
        ]
    if key in ('c30','c31'):
        db.execute("INSERT INTO NhanVien VALUES (?, 'An', 10, 1, NULL), (?, 'Hà', 12, 1, NULL)", (a,b))
        db.executemany("INSERT INTO DuAn VALUES (?, 'A', 1)",[(x,) for x in (a,b,c,d,e)])
        h = 17+variant
        if key=='c30':
            return [
                (f'INSERT INTO PhanCong VALUES ({a},{a},49)',0,'lần phân công đầu đã vượt 48 giờ'),
                (f'INSERT INTO PhanCong VALUES ({a},{a},{h}),({a},{b},{48-h})',2,'chia đủ 48 giờ trên hai dự án'),
                (f'INSERT INTO PhanCong VALUES ({a},{c},0)',1,'thêm 0 giờ khi đã đủ 48'),
                (f'INSERT INTO PhanCong VALUES ({a},{d},1)',0,'cộng thêm 1 giờ khi đã đủ 48'),
                (f'INSERT INTO PhanCong VALUES ({b},{a},24),({b},{c},25)',0,'hai dòng cùng người có tổng 49 giờ'),
                (f'INSERT INTO PhanCong VALUES ({b},{a},48)',1,'một người khác có đúng 48 giờ'),
            ]
        db.execute("INSERT INTO PhanCong VALUES (?,?,?),(?,?,?),(?,?,?)",
                   (a,a,h, a,b,48-h, b,c,1))
        return [
            (f'UPDATE PhanCong SET Gio=Gio WHERE MaNV={a}',2,'giữ nguyên tổng 48 giờ'),
            (f'UPDATE PhanCong SET Gio=Gio+1 WHERE MaNV={a} AND MaDA={b}',0,'tăng tổng lên 49 giờ'),
            (f'UPDATE PhanCong SET MaNV={a} WHERE MaNV={b}',0,'chuyển phân công mà không đổi Gio'),
            (f'UPDATE PhanCong SET Gio=Gio-1 WHERE MaNV={a} AND MaDA={a}',1,'giảm một giờ'),
            (f'UPDATE PhanCong SET MaNV={a} WHERE MaNV={b}',1,'chuyển vừa đủ 48 giờ'),
            (f'UPDATE PhanCong SET Gio=CASE WHEN MaDA={a} THEN 1 ELSE 48 END '
             f'WHERE MaNV={a} AND MaDA IN ({a},{b})',0,'một câu cập nhật nhiều dòng vượt hạn mức'),
        ]
    if key=='o20':
        db.executemany("INSERT INTO DonHang VALUES (?,NULL,'2026-01-01',?)",
                       [(a,'MO'),(b,'GIAO'),(c,'HUY'),(d,'MO')])
        x,y = (r[0] for r in db.execute('SELECT MaSP FROM SanPham ORDER BY MaSP LIMIT 2'))
        db.executemany("INSERT INTO ChiTiet VALUES (?,?,?,?)",
                       [(a,x,2,10),(a,y,1,15),(b,x,2,10),(c,x,1,15)])
        return [
            (f'INSERT INTO ThanhToan VALUES ({a},{d},1)',0,'đơn chưa có hàng'),
            (f'INSERT INTO ThanhToan VALUES ({a},{c},5)',0,'đơn đã hủy'),
            (f'INSERT INTO ThanhToan VALUES ({a},{a},36)',0,'lần trả đầu vượt giá trị đơn'),
            (f'INSERT INTO ThanhToan VALUES ({a},{a},10),({b},{a},10)',2,'hai lần cùng trả 10 trên đơn 35'),
            (f'INSERT INTO ThanhToan VALUES ({c},{a},16)',0,'đã trả 20, trả thêm 16 trên đơn 35'),
            (f'INSERT INTO ThanhToan VALUES ({c},{a},15)',1,'trả vừa đủ đơn mở'),
            (f'INSERT INTO ThanhToan VALUES ({d},{b},5),({e},{b},16)',0,'hai lần trả trong một lệnh vượt tổng đơn'),
            (f'INSERT INTO ThanhToan VALUES ({d},{b},20)',1,'trả đủ cho đơn đã giao'),
        ]
    if key=='r16':
        db.execute("INSERT INTO HocVien VALUES (?, 'An', 'X'), (?, 'Bình', 'Y')",(a,b))
        db.executemany("INSERT INTO Mon VALUES (?, 'Môn bổ sung', 3)", [(m,) for m in ('X','Y','Z','W')])
        db.execute("INSERT INTO TienQuyet VALUES ('Z','X'),('Z','Y'),('Y','W')")
        db.execute("INSERT INTO Thi VALUES (?,'X',1,5),(?,'Y',1,4),(?,'Y',2,NULL),"
                   "(?,'X',1,8),(?,'Y',1,4),(?,'Y',2,5),(?,'Y',3,3)",(a,a,a,b,b,b,b))
        return [
            (f"INSERT INTO Thi VALUES ({a},'Z',1,NULL)",0,'thiếu một trong hai môn, mới có điểm trượt và NULL'),
            (f"INSERT INTO Thi VALUES ({b},'Z',1,NULL)",1,'đủ tiên quyết trực tiếp dù trượt sau lần đạt'),
            (f"INSERT INTO Thi VALUES ({a},'W',1,7),({a},'Z',1,5)",0,'một dòng hợp lệ trước một dòng thiếu tiên quyết'),
            (f"INSERT INTO Thi VALUES ({a},'W',1,7)",1,'môn không có tiên quyết'),
            (f"INSERT INTO Thi VALUES ({a},'Y',3,5)",1,'đạt đúng mốc 5'),
            (f"INSERT INTO Thi VALUES ({a},'Z',1,NULL)",1,'đã đạt đủ hai môn'),
        ]
    raise ValueError(key)


def check_steps(db, table, steps):
    def state():
        return db.execute(f'SELECT * FROM {table} ORDER BY rowid').fetchall()
    for statement, count, example in steps:
        before = state()
        try:
            changed = db.execute(statement).rowcount
        except sql.IntegrityError as err:
            if count:
                return 'Trigger chặn thao tác hợp lệ khi ' + example + '.'
            if getattr(err,'sqlite_errorname','') != 'SQLITE_CONSTRAINT_TRIGGER':
                return 'Cần báo lỗi bằng RAISE khi ' + example + '.'
            if state()!=before:
                return 'Cần hủy toàn bộ lệnh khi ' + example + '. Thử RAISE(ABORT, …).'
        else:
            if not count:
                return 'Cần báo lỗi và hủy lệnh khi ' + example + '.'
            if count!=changed:
                return 'Chưa ghi đủ các dòng hợp lệ khi ' + example + '.'
    return ''

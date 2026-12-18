"""Bounded, disposable SQLite lab. No user database or host paths are opened."""
import collections
import math
import re
import sqlite3 as s
import time
from sql_data import SETS, sample, seed
from sql_tasks import TASKS

FUNCTIONS=set("""abs avg ceil ceiling char coalesce concat concat_ws count date datetime dense_rank
exp first_value floor format glob group_concat hex ifnull iif instr julianday lag last_value lead
length like likelihood likely ln log log10 lower ltrim max min mod nth_value ntile nullif percent_rank
pow power printf quote rank replace round row_number rtrim sign sqrt strftime substr substring sum time
total trim typeof unicode unixepoch unlikely upper""".split())
READ={s.SQLITE_READ,s.SQLITE_SELECT,s.SQLITE_RECURSIVE}
WRITE={s.SQLITE_INSERT,s.SQLITE_UPDATE,s.SQLITE_DELETE}
DDL={s.SQLITE_CREATE_TABLE,s.SQLITE_CREATE_VIEW,s.SQLITE_CREATE_INDEX,s.SQLITE_CREATE_TRIGGER}
ACCESS={'select':set(),'insert':{s.SQLITE_INSERT},'update':{s.SQLITE_UPDATE},
        'delete':{s.SQLITE_DELETE},'free':WRITE | DDL,
        'table':DDL & {s.SQLITE_CREATE_TABLE,s.SQLITE_CREATE_INDEX},
        'view':{s.SQLITE_CREATE_VIEW},'trigger':{s.SQLITE_CREATE_TRIGGER}}

class LabError(ValueError):
    pass

def permit(mode):
    def authorize(action,a,b,dbname,owner):
        if action in READ:return s.SQLITE_OK
        if action==s.SQLITE_FUNCTION and (b or '').lower() in FUNCTIONS:return s.SQLITE_OK
        if action in ACCESS[mode]:return s.SQLITE_OK
        if mode in ('table','view','trigger') and action in WRITE and a=='sqlite_master':return s.SQLITE_OK
        return s.SQLITE_DENY
    return authorize

def bounded(db):
    db.execute('PRAGMA max_page_count=256')
    db.execute('PRAGMA temp_store=MEMORY')
    if hasattr(db,'setlimit'):
        for limit,num in [('LENGTH',50000),('SQL_LENGTH',16000),('EXPR_DEPTH',60),
                          ('COMPOUND_SELECT',15),('COLUMN',48),('VARIABLE_NUMBER',100),
                          ('ATTACHED',0),('VDBE_OP',16000),('TRIGGER_DEPTH',8),
                          ('LIKE_PATTERN_LENGTH',512),('FUNCTION_ARG',18)]:
            db.setlimit(getattr(s,'SQLITE_LIMIT_'+limit),num)
    deadline=time.monotonic()+1.3
    budget=2200
    def stop():
        nonlocal budget
        budget-=1
        return int(budget<0 or time.monotonic()>deadline)
    db.set_progress_handler(stop,1000)

def tidy(value):
    if isinstance(value,float):
        if not math.isfinite(value):raise LabError('Kết quả số vượt giới hạn.')
        return round(value,7)
    if isinstance(value,bytes):return value.hex()
    return value

def result(cur):
    if not cur.description:
        return {'columns':[], 'rows':[], 'changes':max(0,cur.rowcount)}
    columns=[c[0] for c in cur.description]
    rows=[]
    cost=0
    for row in cur:
        values=[tidy(v) for v in row]
        cost+=sum(len(str(x)) for x in values)
        if cost>80000 or len(rows)>=200:
            raise LabError('Kết quả quá lớn. Hãy giới hạn còn 200 dòng và chọn ít cột hơn.')
        rows.append(values)
    return dict(columns=columns,rows=rows)

def same(a,b,ordered=False):
    if len(a['columns'])!=len(b['columns']):return False
    if ordered:return a['rows']==b['rows']
    def bag(table):
        return collections.Counter(tuple(r) for r in table['rows'])
    return bag(a)==bag(b)

def parts(code):
    buf=''
    for c in code:
        buf+=c
        if c==';' and s.complete_statement(buf):
            if buf.strip('; \r\n\t'):yield buf
            buf=''
    if re.sub(r'--[^\n]*|/\*.*?\*/','',buf,flags=re.S).strip():yield buf

def table_check(db,variant):
    fields=db.execute("PRAGMA table_info(KeHoach)").fetchall()
    if [(x[1].lower(),x[2].lower(),x[3]) for x in fields]!=[
        ('masv','integer',1),('mamh','text',1),('ky','integer',1)] or sorted(x[5] for x in fields)!=[1,2,3]:
        return 'Cần ba cột đúng tên và kiểu, NOT NULL và khóa chính ghép đủ cả ba cột.'
    foreign={(x[2].lower(),x[3].lower(),(x[4] or x[3]).lower()) for x in db.execute('PRAGMA foreign_key_list(KeHoach)')}
    if not {('sinhvien','masv','masv'),('monhoc','mamh','mamh')}<=foreign:
        return 'Kiểm tra hai khóa ngoại tới SinhVien và MonHoc.'
    ids=[x[0] for x in db.execute('SELECT MaSV FROM SinhVien ORDER BY MaSV')]
    a,b=ids[:2]
    db.set_authorizer(permit('insert'))
    for sid,mid,ky,ok in [(a,'DB',1,True),(a,'DB',1,False),(a,'DB',2,True),(a,'DB',3,True),
                           (a,'CT',1,True),(b,'DB',1,True),(b,'CT',4,False),(b,'CT',0,False),
                           (b,'CT',1.5,False),(b,'CT',None,False),(-1,'DB',1,False),(a,'?',1,False)]:
        try:
            cur=db.execute('INSERT INTO KeHoach VALUES (?,?,?)',(sid,mid,ky))
            allowed=cur.rowcount>0
        except s.IntegrityError:allowed=False
        if allowed!=ok:return 'Kiểm tra giới hạn học kỳ, khóa ghép, NOT NULL và hai khóa ngoại.'
    return ''

def trigger_check(db):
    if not db.execute("SELECT 1 FROM sqlite_master WHERE type='trigger' AND lower(name)='changiam' AND lower(tbl_name)='nhanvien'").fetchone():
        return 'Chưa tạo đúng trigger ChanGiam trên NhanVien.'
    def state():return db.execute('SELECT * FROM NhanVien ORDER BY MaNV').fetchall()
    base=state()
    for action in ('SET Luong=Luong+10','SET Luong=Luong','SET Ten=Ten'):
        try:db.execute('UPDATE NhanVien '+action)
        except s.Error:return 'Trigger đang chặn cả thay đổi hợp lệ.'
    previous=state()
    if any(r[2]!=b[2]+10 for b,r in zip(base,previous)):return 'Phải cho phép tăng lương.'
    for sql in ('UPDATE NhanVien SET Luong=Luong-1',
                'UPDATE NhanVien SET Luong=CASE WHEN MaNV=(SELECT MAX(MaNV) FROM NhanVien) THEN Luong-1 ELSE Luong+1 END'):
        try:db.execute(sql)
        except s.IntegrityError:
            if state()!=previous:return 'Cần hủy toàn bộ câu lệnh khi có một dòng giảm lương.'
        else:return 'Một lần giảm lương chưa gây lỗi như yêu cầu.'
    return ''

def run(task,code,variant=0,check=False):
    key=task['db']
    db=seed(key,variant)
    mode=task['mode']
    try:
        bounded(db)
        if variant==2 and task.get('order'):
            # An accidentally sorted scan is not a guarantee of ordering.
            db.execute('PRAGMA reverse_unordered_selects=ON')
        db.set_authorizer(permit(mode))
        items=list(parts(code)) if mode=='free' else [code]
        if not items or len(items)>10:raise LabError('Mỗi lượt tự do chạy từ 1 đến 10 câu lệnh.')
        out=None
        for stmt in items:
            out=result(db.execute(stmt))
        reason=''
        if task.get('probe'):
            # Only a fixed, internal schema query may access PRAGMA.
            db.set_authorizer(None if mode=='table' else permit('select'))
            out=result(db.execute(task['probe']))
        if mode=='select' and not out['columns']:raise LabError('Bài này cần một truy vấn trả về bảng.')
        if check:
            if mode in ('table','trigger'):
                db.set_authorizer(None if mode=='table' else permit('update'))
                reason=table_check(db,variant) if mode=='table' else trigger_check(db)
            elif mode=='view' and not db.execute("SELECT 1 FROM sqlite_master WHERE type='view' AND lower(name)='dadat'").fetchone():
                reason='Cần tạo VIEW tên DaDat.'
            elif mode=='view' and [str(x).lower() for x in out['columns']]!=['masv','mamh','diem']:
                reason='VIEW DaDat phải có đúng ba cột MaSV, MaMH, Diem theo thứ tự này.'
        return out,reason
    finally:db.close()

def catalog():
    return dict(sets={k:sample(k) for k in SETS},tasks=[
        {k:v for k,v in t.items() if k!='probe'} for t in TASKS.values()])

def process(payload):
    code=payload.get('code')
    if not isinstance(code,str) or not code.strip():raise LabError('Nhập câu lệnh SQL trước khi chạy.')
    if len(code.encode('utf8'))>15000:raise LabError('Mỗi lượt tối đa 15.000 byte SQL.')
    taskid=payload.get('id')
    task=TASKS.get(taskid)
    if not task:
        if taskid not in ('free-school','free-company'):raise LabError('Không tìm thấy bài SQL.')
        task=dict(db=taskid.split('-')[1],mode='free')
    grade=bool(payload.get('check')) and task['mode']!='free'
    results=[]
    response={}
    for v in range(len(SETS[task['db']][3]) if grade else 1):
        try:
            got,reason=run(task,code,v,grade)
            if not v:response.update(result=got)
            if not grade:break
            if task['mode'] not in ('table','trigger'):
                expected,_=run(task,task['solution'],v)
                if not v:response.update(expected=expected)
                if not same(got,expected,task['order']):
                    if len(got['columns'])!=len(expected['columns']):reason='Số cột chưa đúng yêu cầu.'
                    elif task['order'] and same(got,expected):reason='Các dòng đúng nhưng chưa đúng thứ tự.'
                    elif len(got['rows'])!=len(expected['rows']):reason=f"Cần {len(expected['rows'])} dòng, nhận {len(got['rows'])}."
                    else:reason='Giá trị, thứ tự cột hoặc số lần lặp chưa khớp.'
        except (s.Error,UnicodeError,MemoryError,LabError) as e:
            msg=str(e)
            if isinstance(e,MemoryError) or 'interrupted' in msg:msg='Truy vấn vượt giới hạn thực thi. Hãy kiểm tra phép kết hoặc vòng lặp.'
            if 'authorized' in msg or 'prohibited' in msg:msg='Thao tác hoặc hàm chưa được hỗ trợ cho dạng bài này. Chế độ tự do cho phép thử các lệnh khác trên dữ liệu mẫu.'
            if not v:raise LabError(msg[:350] or 'Không chạy được câu lệnh.') from None
            reason=msg[:220] or 'Lỗi khi chạy bộ kiểm thử.'
        results.append(dict(ok=not reason,message=reason))
    if grade:response.update(tests=results,passed=all(t['ok'] for t in results))
    return response

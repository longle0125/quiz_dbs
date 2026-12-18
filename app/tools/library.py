"""Build a self-contained, selected local library from the supplied CO2013 materials."""
import json, re, zipfile, hashlib, unicodedata
from pathlib import Path
import pymupdf as pdf

ROOT = Path(__file__).resolve().parents[1]
SLIDES = ROOT.parent / 'slides'
DEST = ROOT / 'library'
WEB = ROOT / 'web'
DEST.mkdir(exist_ok=True)
(DEST / 'text').mkdir(exist_ok=True)
SOURCES={}
HASHES={}

def clean(t):
    return ' '.join(re.sub(r'[\ue000-\uf8ff\x00-\x1f]', ' ', unicodedata.normalize('NFC', t)).split())

def save(key, title, group, chapters, source, info, raw):
    h = hashlib.sha256(raw).hexdigest()
    if h in HASHES:
        print('Duplicate',key,HASHES[h])
        return
    HASHES[h]=key
    f=DEST/(key+'.pdf')
    if not f.is_file() or hashlib.sha256(f.read_bytes()).hexdigest()!=h:
        f.write_bytes(raw)
    with pdf.open(stream=raw, filetype='pdf') as d:
        toc = [[lvl,clean(t),p] for lvl,t,p in d.get_toc() if 1<=p<=len(d) and lvl<=3]
        SOURCES[key]=dict(title=title,group=group,chapters=list(map(int,chapters)),
                          source=source,info=info,pages=len(d),sha=h,toc=toc)
        pages=[clean(p.get_text()) for p in d]
        (DEST/'text'/(key+'.json')).write_text(json.dumps(pages,ensure_ascii=False),encoding='utf8')

def local(key,pattern,title,group,ch,info):
    p=next(SLIDES.glob('Lab 2*.pdf')) if key=='lab' else next(SLIDES.glob(pattern))
    save(key,title,group,ch,p.name,info,p.read_bytes())

local('sy','DCMH*.pdf','Đề cương học phần CO2013','official','12345678','HK261 · Hình thức thi ở trang 1 và 5. Chuẩn đầu ra ở trang 3–7, nội dung từng buổi ở trang 8–11.')
for code,title,desc in [
 ('1','Tổng quan hệ cơ sở dữ liệu','Tệp, DBMS, ba mức lược đồ và độc lập dữ liệu.'),
 ('2A','Mô hình thực thể – liên kết','Ký pháp Chen, thực thể yếu, lực lượng, bẫy liên kết.'),
 ('2B','Mô hình EER mở rộng','Chuyên biệt hóa, kế thừa và kiểu hợp.'),
 ('3A','Mô hình quan hệ và ánh xạ','Khóa, ràng buộc và các bước chuyển ER/EER thành bảng.'),
 ('3B','Đại số quan hệ','Chọn, chiếu, kết, chia và các phép mở rộng.'),
 ('4A','Ngôn ngữ SQL','DDL, DML, truy vấn con, gom nhóm, khung nhìn và phân quyền.'),
 ('4B','SQL nâng cao trên SQL Server','T-SQL, thủ tục, hàm, trigger, con trỏ và xử lý lỗi.'),
 ('5','Phụ thuộc hàm và chuẩn hóa','Bao đóng, phủ tối thiểu, khóa, 1NF đến BCNF.'),
 ('6','Lưu trữ và chỉ mục','Tệp, phân khối, RAID, chỉ mục đơn mức và đa mức, cây B+.'),
 ('7','Bảo mật cơ sở dữ liệu','Điều khiển truy cập, dòng thông tin và mã hóa.'),
 ('8','Big Data và NoSQL','Bốn đặc trưng V và các họ cơ sở dữ liệu NoSQL.')]:
    local(code,code+'_*.pdf',code+' · '+title,'official',code[0],desc)
local('lab','','Lab 2 · Ánh xạ ERD và EERD','official','23','Mười bài đọc sơ đồ và chuyển sang lược đồ quan hệ.')
local('book','Ramez*.pdf','Fundamentals of Database Systems','book','12345678','R. Elmasri & S. B. Navathe · Ấn bản 7. Số trang trong ứng dụng theo tệp PDF, gồm cả phần đầu sách.')

# Explicit allowlist. Archive member numbers refer to non-directory entries.
# Keep original paths in the catalog for provenance. Never extract arbitrary paths.
ARCHIVES=[
"""87|exam|1234567|Đề cuối kỳ HK191 · Mã 0001|40 câu trắc nghiệm, 80 phút. Có phiếu làm bài trong mục Thi thử.
5|exam|1234567|Đáp án HK191 · Bốn mã đề|Mã 0001 nằm ở cột đầu trang 1.
7|exam|12345678|Đề F2.2 · 25/05/2024|35 câu trắc nghiệm và 2 bài viết. Trang PDF 1–5 có lời giải, đề bắt đầu ở trang 5.
90|exam|12345678|Ôn cuối kỳ HK241|Bản xem lại 45 câu trên hệ thống học tập. Một số đáp án là hình.
49|exam|1234567|Đề ôn tập HK192|Bản xem lại bài kiểm tra cuối kỳ.
78|exam|1234567|Đề cuối kỳ HK202|Bản làm bài trực tuyến, cần tự đối chiếu đáp án.
94|exam|1234567|Đề cuối kỳ HK211|60 câu, nhiều câu đọc hình và phân tích kết quả SQL.
88|exam|1234567|Đề luyện HK211|Bản quét, tra cứu trực tiếp từng trang.
0|exam|2345|Đề tự luận hệ VHVL · 2021|Bài tình huống quản lý nhân viên bán hàng.
95|past|1234567|Final Review|Hệ thống lại các chủ đề theo slide các kỳ trước.
93|past|567|Ghi chú ôn cuối kỳ|Tài liệu sinh viên, cần đối chiếu với slide HK261.
82|past|1|Kiến trúc hệ cơ sở dữ liệu|Bài giảng cũ của TS. Phan Trọng Nhân.
83|past|2|Thiết kế ERD|Bài giảng cũ của TS. Phan Trọng Nhân.
85|past|2|Thiết kế EERD|Bài giảng cũ của TS. Phan Trọng Nhân.
91|past|3|Ánh xạ mô hình quan hệ|Bài giảng cũ của TS. Phan Trọng Nhân.
84|past|3|Đại số quan hệ|Bài giảng cũ của TS. Phan Trọng Nhân.
80|past|4|Truy vấn SQL|Bài giảng cũ của TS. Phan Trọng Nhân.
86|past|5|Phụ thuộc hàm và chuẩn hóa|Bài giảng cũ của TS. Phan Trọng Nhân.
79|past|7|Bảo mật dữ liệu|Bài giảng cũ của TS. Phan Trọng Nhân.
4|quiz|1|Quiz 1 · Tổng quan|HK221
27|quiz|2|Mô hình hóa ER|HK221
34|quiz|2|Thực thể yếu|HK221
12|quiz|2|EER và kế thừa|HK221
10|quiz|2|Ràng buộc EER|HK221
38|quiz|3|Mô hình quan hệ|HK221
14|quiz|4|Đọc truy vấn SQL|HK221
67|quiz|34|Đại số quan hệ và DML|HK221
33|quiz|5|Nguyên tắc thiết kế|HK221
8|quiz|5|Phụ thuộc hàm và chuẩn hóa|HK221
3|quiz|5|Các dạng chuẩn|HK221
16|quiz|6|Nhập môn chỉ mục|HK221
28|quiz|6|Chỉ mục đơn mức|HK221
24|quiz|6|Chỉ mục đa mức|HK221
13|quiz|6|Chỉ mục nâng cao|HK221
21|quiz|6|Bài toán chỉ mục|HK221
64|quiz|7|Bảo mật cơ sở dữ liệu|HK221
11|extra|2|Lab 1 · Thiết kế ERD|Bài thực hành CO2013
6|extra|23|Lab 2 · Ánh xạ ERD|Bài thực hành CO2013
15|extra|3|Lab 3 · Đại số quan hệ|Bài thực hành CO2013
23|extra|4|Tạo bảng và ràng buộc|Bài thực hành CO2013
17|extra|4|Truy vấn SQL|Bài thực hành CO2013
40|extra|4|View, trigger, thủ tục và hàm|Bài thực hành CO2013
55|extra|5|Lab 5 · Phụ thuộc hàm|Bài thực hành CO2013
44|extra|4|Bài tập T-SQL 02|Bài thực hành CO2013""",
"""140|exam|1234567|Đề cuối kỳ HK142 · Mã 0001|Mã môn cũ 503002. Có 40 câu trắc nghiệm và 2 câu tự luận, chưa kèm đáp án.
16|quiz|12345|Tuyển tập câu hỏi CSDL|Ngân hàng trắc nghiệm tham khảo, cần kiểm chứng đáp án.
36|extra|23|Lab 3 · Ánh xạ mô hình|Bài thực hành Bách khoa năm học 2015–2016.
83|extra|3|Lab 4 · Đại số quan hệ|Bài thực hành Bách khoa năm học 2016–2017.
81|extra|34|Nhân viên và phòng ban|Bài tập trên lược đồ Employees, Departments, WorksIn.
89|extra|4|Trigger và ràng buộc|Bài thực hành về điều kiện toàn vẹn.
76|past|4|Lập trình thủ tục với T-SQL|Bổ sung cho bài 4B.
184|extra|4|Hàm trong T-SQL|Bổ sung cho bài 4B.
177|past|6|Lưu trữ và cấu trúc chỉ mục|Chương 8 trong bộ cũ, tương ứng chương 6 HK261.
188|past|7|Kiểm soát truy cập|Chương 9 trong bộ cũ, tương ứng chương 7 HK261.
61|extra|34|Quản lý đề tài nghiên cứu|Bộ bài tập của KHTN, dùng thêm khi luyện truy vấn.
127|extra|2|Tình huống thiết kế ER|KHTN · Bài tập mô hình thực thể kết hợp.
51|extra|3|Bài tập lược đồ quan hệ|KHTN · Mô hình dữ liệu quan hệ.
70|extra|3|Bài tập đại số và phép tính quan hệ|KHTN · Dùng phần đại số trước.
111|extra|34|Ràng buộc toàn vẹn|KHTN · Phân tích và cài đặt ràng buộc.
41|past|4|Hàm kết hợp và gom nhóm|KHTN · Truy vấn có tổng hợp.
97|past|4|Truy vấn lồng nâng cao|KHTN · Truy vấn tương quan và phép chia.
67|past|5|Phụ thuộc hàm và dạng chuẩn|KHTN · Cách trình bày bổ sung."""
]
for i, rows in enumerate(ARCHIVES):
    archive=next(p for p in SLIDES.glob('*.zip') if p.name.startswith('CO2013')==(i==0))
    with zipfile.ZipFile(archive) as z:
        files=[x for x in z.infolist() if not x.is_dir()]
        for row in rows.splitlines():
            n,group,chapters,title,desc=row.split('|')
            item=files[int(n)]
            assert item.filename.lower().endswith('.pdf')
            save('ab'[i]+n,title,group,chapters,'ZIP '+str(i+1)+' · '+item.filename,desc,z.read(item))

(WEB/'sources.json').write_text(json.dumps(SOURCES,ensure_ascii=False,indent=1), encoding='utf8')
print(len(SOURCES),'PDFs,',sum(x['pages'] for x in SOURCES.values()),'pages')

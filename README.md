# Zstudy — Ôn thi Hệ cơ sở dữ liệu (CO2013)

**Dự án:** `quiz_dbs` · **Ứng dụng:** Zstudy · **Môn:** CO2013 (HK261)

Zstudy là website tự học cục bộ cho môn **Hệ cơ sở dữ liệu (CO2013, HK261)**. Toàn bộ học liệu nằm sẵn trên máy: đọc – luyện – thi thử – tra cứu slide/giáo trình, không cần tài khoản hay kết nối Internet.

**Tra khái niệm ngay khi học.** Trong LearnPack hoặc Tóm tắt Zstudy, bấm từ có gạch chân chấm để xem định nghĩa. Chọn **Xem trong bài** để trở về chỗ có từ đó, hoặc bấm **Esc** để đóng. Nút **Khái niệm** cho phép tìm trong bài và trên toàn khóa. Bạn có thể thử [bài về bao đóng](http://127.0.0.1:2013/#knowledge/l/closure?term=Bao+%C4%91%C3%B3ng) sau khi mở Zstudy.

## Kho mã

- Tên dự án/repo: **`quiz_dbs`** (trước đây là `quiz_qtm`); ứng dụng vẫn mang tên **Zstudy**.
- GitHub: [`longle0125/quiz_dbs`](https://github.com/longle0125/quiz_dbs) — nhánh `main`, repo đang **public**.
- Thư mục dự án local: `D:\Hcmut\HK261\Zstudy` (tách riêng khỏi `HCSDL`; `HCSDL` hiện chỉ còn `blt2/`, `btl/`, `mr/`).
- Bản QTM/NetStudy cũ được lưu ở nhánh `archive/qtm-2026-12-16` để tra cứu; không còn là nội dung chính.
- Repo dùng định dạng đối tượng SHA-256 của GitHub; nên dùng Git mới (bản đã kiểm tra: 2.56) khi clone/push.

## Ảnh chụp nhanh

| Tổng quan | Tổng hợp kiến thức (LearnPack) |
| --- | --- |
| ![Tổng quan Zstudy](docs/screenshots/zstudy-home.png) | ![LearnPack trong Zstudy](docs/screenshots/zstudy-knowledge.png) |
| **Bài học trong LearnPack** | **Đọc PDF ngay trong Zstudy** |
| ![Bài học LearnPack](docs/screenshots/zstudy-lesson.png) | ![Trình đọc PDF](docs/screenshots/zstudy-pdf-reader.png) |
| **Giao diện tối** | **Điện thoại** |
| ![Giao diện tối](docs/screenshots/zstudy-knowledge-dark.png) | ![Zstudy trên điện thoại](docs/screenshots/zstudy-mobile.png) |

## Mở website

Từ thư mục `Zstudy`:

- Nhấp đúp **`Start-Zstudy.cmd`** — mở `http://127.0.0.1:2013/` trong trình duyệt.
- Nếu máy chủ cũ vẫn chạy khi cập nhật, mở lại **Start-Zstudy.cmd** để nạp phiên bản mới. Dùng **Ctrl + F5** cho tab đã mở trước đó.
- Dừng: nhấp đúp **`Stop-Zstudy.cmd`**, hoặc đóng cửa sổ máy chủ.

Hoặc chạy trực tiếp:

```powershell
cd D:\Hcmut\HK261\Zstudy\app
py -3.12 -B -X utf8 server.py --open
```

Mặc định, `Start-Zstudy.cmd` chỉ mở máy chủ trên `127.0.0.1`. Có thể đổi cổng bằng `--port 12013`; các liên kết tài liệu trong gói LearnPack mặc định trỏ cổng `2013` (lớp tích hợp sẽ chuyển về đúng cổng đang mở khi chạy trong Zstudy).

### Mở trên điện thoại qua Wi-Fi

Trên Windows, chạy **Start-Zstudy-LAN.cmd** trong thư mục dự án. Điện thoại kết nối cùng Wi-Fi có thể mở [zstudy.local:2013](http://zstudy.local:2013/). Nếu máy mới chưa có thư viện mDNS, cài một lần từ thư mục dự án bằng `py -3.12 -m pip install --target app/.work/lan-lib -r app/requirements-lan.txt`.

- Giữ laptop hoạt động. Khi IP Wi-Fi đổi, Zstudy mở lại địa chỉ mới và phát lại tên mDNS. Tải lại tab nếu vừa chuyển mạng.
- Nếu điện thoại hoặc bộ phát chặn mDNS, thử địa chỉ IP được in trong cửa sổ. Mạng có chế độ cô lập thiết bị có thể chặn cả hai cách.
- Tiến độ phụ thuộc vào trình duyệt và địa chỉ web. Để chuyển từ địa chỉ IP cũ sang tên mới, dùng **Cài đặt → Xuất bản sao** tại địa chỉ cũ rồi **Nhập bản sao** ở địa chỉ mới. Thao tác nhập thay thế tiến độ ở địa chỉ đích.
- Chỉ bật chia sẻ trên Wi-Fi tin cậy. Zstudy dùng HTTP và các máy cùng mạng con có thể đọc học liệu mà không cần mật khẩu. Chạy **Stop-Zstudy-LAN.cmd** để dừng chia sẻ, kể cả khi mất Wi-Fi. Máy chủ riêng trên `127.0.0.1` vẫn hoạt động độc lập.

## Ôn SQL cuối kỳ

- [Phòng SQL](http://127.0.0.1:2013/#sql) có 75 bài truy vấn, 12 bài sửa dữ liệu và 13 bài tạo bảng, view hoặc trigger. Thử [48 bài nâng cao](http://127.0.0.1:2013/#sql?level=3) hoặc [76 bài mới](http://127.0.0.1:2013/#sql?status=extended).
- [Đề thực hành SQL](http://127.0.0.1:2013/#sql/exams) gồm 6 đề tự luyện lấy từ ngân hàng trên. Mỗi đề có 5 bài với bản nháp riêng. Khi hết giờ, bài làm bị khóa và được chấm khi bạn mở lại đề có kết nối máy chủ.
- [Viết T-SQL](http://127.0.0.1:2013/#practice?type=write&ch=4&q=T-SQL) có lời giải SQL Server và tiêu chí tự chấm. Các bài mở rộng dùng CTE đệ quy và hàm cửa sổ có nhãn riêng trong Phòng SQL.

## Các khu vực chính

| Mục | Nội dung |
| --- | --- |
| **Tổng quan** | Tiến độ, lối học mặc định, ôn theo chương, luyện theo dạng. |
| **Tổng hợp kiến thức** | **LearnPack (mặc định)**: 48 bài đọc – luyện – ôn lại, 336 câu trắc nghiệm, lịch ôn câu sai, ghi chú, đồng hồ tập trung, chế độ tập trung; đồng bộ tiến độ về Zstudy; mở PDF ngay trong Zstudy. |
| **Tóm tắt Zstudy** | Bản tóm tắt nhanh 48 bài, kèm hình minh họa, liên kết trang slide/giáo trình và nút mở bài tương ứng trong LearnPack. |
| **Luyện tập** | 480 câu (trắc nghiệm, trả lời ngắn, đọc hình/mã, tự luận) có lọc theo chương, dạng, mức độ. |
| **Phòng SQL** | 100 bài SQLite trên 4 cơ sở dữ liệu, mỗi bài có 6 bộ kiểm thử. Lọc theo chủ đề, xem dòng thiếu hoặc thừa và chạy lại bộ bị sai. Có 6 đề viết SQL 30–60 phút và chế độ tự do. |
| **Thi thử** | 6 đề mô phỏng, 4 đề trả lời ngắn và 2 đề cũ F2.2, HK191. Phần viết có tiêu chí tự chấm. |
| **Khái niệm** | 232 định nghĩa theo 8 chương. Tra bằng chữ viết tắt, tiếng Anh hoặc tiếng Việt không dấu. |
| **Công cụ** | Tính bao đóng, khóa, dạng chuẩn, phân rã, chỉ mục/B+ và các công cụ tính nhanh khác. |
| **Thư viện** | 76 tài liệu: slide HK261, Lab 2, giáo trình, đề/quiz cũ; tìm kiếm toàn văn trong PDF. |
| **Sổ ôn tập / Lịch sử thi** | Câu sai, mục đã lưu, ghi chú Zstudy và lịch sử làm đề. |

### Trong LearnPack

- Mục lục 8 chương ở cột trái; nút ☰ để ẩn/hiện; nút **Về Zstudy** đưa về trang chủ Zstudy.
- Mỗi bài có **Đọc → Luyện tập**, câu hỏi ngắn/tự luận được lồng trong phần đọc.
- Câu sai vào lịch **Ôn lại**; ghi chú theo bài; đồng hồ Pomodoro; chế độ tập trung (phím `F`); phím `[` / `]` chuyển bài, `Ctrl K` tìm bài.
- Liên kết `/pdf/...` (slide, giáo trình) mở trình đọc PDF của Zstudy khi dùng trong trang; khi mở LearnPack ở tab riêng thì mở PDF ở tab mới.
- Nút **Mở tab mới** và **Toàn màn hình** ở đầu trang Tổng hợp kiến thức.
- Giao diện sáng/tối của LearnPack đi theo Zstudy.

Tiến độ LearnPack được đồng bộ một chiều sang Zstudy (bài đã học, bài đang học gần nhất và kết quả trắc nghiệm). Ghi chú, lịch ôn và đồng hồ tập trung lưu trong LearnPack; **Xuất bản sao** của Zstudy gom cả dữ liệu LearnPack (`co2013:*`) để chuyển máy.

## Học liệu và nguồn

- `slides/` — các PDF slide chính thức HK261 (1–8, kèm 2A/2B, 3A/3B, 4A/4B), đề cương, Lab 2, giáo trình Elmasri & Navathe; thêm `slides/exams/` và `slides/quizzes/` cho đề/quiz cũ (xem bên dưới). Các tệp ZIP gốc dung lượng lớn không đưa lên git; bản PDF đầy đủ phục vụ website nằm trong `app/library/`.
- `app/content/*.txt` — nội dung tự biên soạn: 48 bài tổng hợp, 336 câu trắc nghiệm, 99 câu trả lời ngắn, 45 câu tự luận (trong `written-*.txt`).
- `app/web/course.json`, `sources.json` — dữ liệu đã biên dịch cho Zstudy.
- `app/library/` — PDF và chỉ mục chữ phục vụ trình đọc/tìm kiếm.
- `app/tools/` — bộ biên dịch nội dung:
  - `build.py`: `content/` + `sources.json` → `web/course.json`.
  - `learnpack_pack.py`: `web/course.json` + `sources.json` + PDF → gói LearnPack, ảnh minh họa và gói ZIP.
  - `library.py`, `icons.py`: tiện ích dựng thư viện/biểu tượng.

### Đề các kỳ & quiz cũ

Trước đây đề/quiz chỉ nằm trong `app/library/` với mã khóa (`a7`, `a87`, …) và trong hai ZIP gốc, nên rất khó thấy khi mở `slides/`. Nay đã bổ sung:

- **`slides/exams/`** — 10 đề chính (HK191, F2.2, HK241, HK192, HK202, HK211, HK211 luyện, HK142, VHVL 2021, kèm file đáp án HK191) đặt tên theo kỳ; `bo-sung/` giữ thêm 2 đề khác và 5 file lời giải `.docx` (HK191, HK192, HK202, HK211, Quiz Chương 2).
- **`slides/quizzes/`** — 18 quiz chính (gồm tuyển tập 356 câu) + `bo-sung/` 7 quiz của giảng viên/kỳ khác.
- **`docs/LIBRARY.md`** — danh mục đầy đủ 76 tài liệu của app: khóa, tên, số trang, file đọc nhanh, nguồn gốc trong ZIP, và giải thích file nào đang dùng trong app / file nào là bổ sung tham khảo.
- App vẫn dùng bản chuẩn trong `app/library/` (mở qua **Thư viện** / **Thi thử**); `slides/exams`, `slides/quizzes` là bản đọc nhanh tiện mở trực tiếp. Chạy `app/tools/export_materials.py` để đồng bộ lại từ `app/library/` và hai ZIP gốc.

Quy ước thư mục: PDF nguồn (kể cả `Lab 2_New.pdf`) nằm trong `slides/`; bản PDF phục vụ website nằm trong `app/library/`; thư mục gốc chỉ chứa launcher, README, `docs/`, website `app/` và `slides/`.

## Cấu trúc thư mục

```text
Zstudy/
├─ Start-Zstudy.cmd / Stop-Zstudy.cmd
├─ README.md
├─ docs/                           # ARCHITECTURE.md, LIBRARY.md + ảnh chụp
├─ slides/                         # PDF nguồn: slide, Lab 2, giáo trình
│  ├─ exams/                       # đề các kỳ (bản đọc nhanh) + bo-sung/
│  ├─ quizzes/                     # quiz cũ (bản đọc nhanh) + bo-sung/
│  └─ *.zip                        # ZIP gốc, không đưa lên git
└─ app/
   ├─ server.py                    # máy chủ HTTP cục bộ + API SQL + /learnpack/
   ├─ sql_lab.py, sql_tasks.py, sql_data.py
   ├─ content/                     # nguồn nội dung tự biên soạn
   ├─ library/                     # PDF + text index
   ├─ tools/
   ├─ tests/
   └─ web/
      ├─ index.html, app.js, core.js, study.js, knowledge.js, knowledge.css, ...
      ├─ course.json, sources.json, assets/
      └─ learnpack/                # LearnPack (MIT) + lớp tích hợp Zstudy
         ├─ packs/co2013.json      # gói học 8 chương / 48 bài
         ├─ media/figures/         # hình minh họa trích từ PDF
         └─ zstudy/                # thương hiệu, Việt hóa, bridge iframe
```

`app/web/learnpack/` là bản LearnPack tĩnh chạy bằng IndexedDB (chế độ web của upstream), đã bỏ phần phụ thuộc StudyDesk/CO3151 của dự án QTM và thay bằng lớp `zstudy/`. Giấy phép upstream và các thư viện đi kèm nằm trong `app/web/learnpack/LICENSE.txt`, `app/web/learnpack/vendor/THIRD-PARTY.txt`, `app/web/learnpack/python/`.

## Cấu hình môn học

Bản này đi kèm CO2013. `app/catalog.py` đọc `app/subjects/co2013/subject.json` để chọn học liệu, tính năng và vùng lưu tiến độ. `exams.json` giữ danh sách mã câu của từng đề để khi thêm câu mới, các đề đang làm vẫn giữ nguyên.

Từ điển dùng chung cho LearnPack, trang tóm tắt, phần chữa bài và tìm kiếm nằm trong `app/subjects/co2013/concepts.txt`. Mỗi dòng `#ma-bai` mở một nhóm. Viết `Tên|Tên tiếng Anh|Định nghĩa` để khai báo hoặc `+Tên` để dùng lại thuật ngữ của bài khác. Trường thứ tư tùy chọn chứa các tên gọi khác, phân cách bằng `~`. Khởi động lại Zstudy sau khi sửa dữ liệu.

[Xem kiến trúc và lộ trình mở rộng](docs/ARCHITECTURE.md).

## Dựng lại dữ liệu và gói LearnPack

Chạy trong `app/`:

```powershell
# Dựng lại course.json từ content/
py -3.12 -B -X utf8 tools/build.py

# Dựng gói LearnPack + ảnh minh họa + ZIP
$env:PYTHONPATH = "D:\Hcmut\HK261\Zstudy\app\.work\lib"
py -3.12 -B -X utf8 tools/learnpack_pack.py
```

- `learnpack_pack.py` dùng thư viện chuẩn; phần ảnh minh họa dùng PyMuPDF + Pillow nếu có (bỏ qua an toàn nếu thiếu).
- Gói được kiểm tra bằng schema/validator của LearnPack upstream (`server.py validate`) và bộ test trong `tests/test_learnpack.py`.
- Sau khi dựng lại, tải lại trang Zstudy (hoặc xoá cache trình duyệt nếu gói chưa đổi).

## Kiểm thử

```powershell
cd D:\Hcmut\HK261\Zstudy\app
# Nội dung, SQL, HTTP, gói LearnPack
py -3.12 -B -m unittest discover -s tests -v

# Trình duyệt (Playwright + Chrome; thư viện đã có trong .work/lib)
$env:PYTHONPATH = "D:\Hcmut\HK261\Zstudy\app\.work\lib"
$env:ZSTUDY_ALL = "1"
py -3.12 -B tests/browser.py
py -3.12 -B tests/browser_learnpack.py
py -3.12 -B tests/browser_concepts.py
```

Thư mục `.work/` chỉ dùng cho kiểm thử cục bộ và không nằm trong git. Trên máy mới, cài Playwright cho Python 3.12 (`pip install playwright` và `playwright install chrome`) trước khi chạy các bài kiểm thử trình duyệt.

Khi bật `ZSTUDY_ALL`, kiểm thử trình duyệt mở cả 79 câu có hình và 77 câu trích từ hai đề cũ. Kiểm thử từ điển dùng hồ sơ Chrome tạm, không ghi vào tiến độ thật của người học.

## Giấy phép và ghi công

- Nội dung học liệu CO2013 dùng cho mục đích tự học; slide, giáo trình, đề thi thuộc bản quyền của giảng viên/nhà xuất bản tương ứng. Repo hiện để public: nếu muốn giữ học liệu riêng tư, hãy chuyển repo sang private hoặc gỡ `slides/` và `app/library/` khỏi bản public.
- LearnPack: MIT License, Copyright (c) 2026 Promise Okafor — https://github.com/theolodocoder/learnpack. Bản Zstudy có chỉnh sửa giao diện, Việt hóa và tích hợp iframe; xem `app/web/learnpack/LICENSE.txt`.
- Inter, Lucide, CodeMirror, PDF.js, SQLite và các thư viện khác: giấy phép đi kèm trong `app/web/assets/` và `app/web/learnpack/vendor/`.
- Cách tích hợp LearnPack tham khảo từ dự án QTM (NetStudy) trong học kỳ này; phần nội dung CO2013, giao diện Zstudy và bridge iframe được viết riêng cho site này.

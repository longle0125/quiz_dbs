# Zstudy — Ôn thi Hệ cơ sở dữ liệu (CO2013)

**Dự án:** `quiz_dbs` · **Ứng dụng:** Zstudy · **Môn:** CO2013 (HK261)

Zstudy là website tự học cục bộ cho môn **Hệ cơ sở dữ liệu (CO2013, HK261)**. Toàn bộ học liệu nằm sẵn trên máy: đọc – luyện – thi thử – tra cứu slide/giáo trình, không cần tài khoản hay kết nối Internet.

Điểm mới của bản này: **Tổng hợp kiến thức** dùng **LearnPack** làm giao diện mặc định, đặt ngay sau Tổng quan trong thanh điều hướng. LearnPack là ứng dụng học mã nguồn mở (MIT) đã được Việt hóa, thương hiệu hóa cho Zstudy và nhúng trong trang Zstudy; tiến độ được đồng bộ về Zstudy, còn liên kết slide/giáo trình mở trực tiếp bằng trình đọc PDF của Zstudy.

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
- Dừng: nhấp đúp **`Stop-Zstudy.cmd`**, hoặc đóng cửa sổ máy chủ.

Hoặc chạy trực tiếp:

```powershell
cd D:\Hcmut\HK261\Zstudy\app
py -3.12 -B -X utf8 server.py --open
```

Máy chủ chỉ nghe tại `127.0.0.1`. Có thể đổi cổng bằng `--port 12013`; các liên kết tài liệu trong gói LearnPack mặc định trỏ cổng `2013` (lớp tích hợp sẽ chuyển về đúng cổng đang mở khi chạy trong Zstudy).

## Các khu vực chính

| Mục | Nội dung |
| --- | --- |
| **Tổng quan** | Tiến độ, lối học mặc định, ôn theo chương, luyện theo dạng. |
| **Tổng hợp kiến thức** | **LearnPack (mặc định)**: 48 bài đọc – luyện – ôn lại, 198 câu trắc nghiệm, lịch ôn câu sai, ghi chú, đồng hồ tập trung, chế độ tập trung; đồng bộ tiến độ về Zstudy; mở PDF ngay trong Zstudy. |
| **Tóm tắt Zstudy** | Bản tóm tắt nhanh 48 bài, kèm hình minh họa, liên kết trang slide/giáo trình và nút mở bài tương ứng trong LearnPack. |
| **Luyện tập** | 289 câu (trắc nghiệm, trả lời ngắn, đọc hình/mã, tự luận) có lọc theo chương, dạng, mức độ. |
| **Phòng SQL** | 24 bài SQL trên SQLite, chạy thử và chấm tự động; có chế độ SQL tự do. |
| **Thi thử** | Đề mô phỏng 90 phút và đề các kỳ trước; lưu bài, tự chấm phần tự luận. |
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

Tiến độ LearnPack được đồng bộ một chiều sang Zstudy (bài đã học, bài đang học gần nhất). Ghi chú, lịch ôn và đồng hồ tập trung lưu trong LearnPack; **Xuất bản sao** của Zstudy gom cả dữ liệu LearnPack (`co2013:*`) để chuyển máy.

## Học liệu và nguồn

- `slides/` — các PDF slide chính thức HK261 (1–8, kèm 2A/2B, 3A/3B, 4A/4B), đề cương, Lab 2, giáo trình Elmasri & Navathe; thêm `slides/exams/` và `slides/quizzes/` cho đề/quiz cũ (xem bên dưới). Các tệp ZIP gốc dung lượng lớn không đưa lên git; bản PDF đầy đủ phục vụ website nằm trong `app/library/`.
- `app/content/*.txt` — nội dung tự biên soạn: 48 bài tổng hợp, 198 câu trắc nghiệm, 67 câu trả lời ngắn, 24 câu tự luận (trong `written-*.txt`).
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

## Mở rộng sang môn học khác

> Phân tích chi tiết hơn (lộ trình, schema manifest, plugin, repo tham khảo) nằm trong [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

Bản hiện tại tối ưu cho CO2013, nhưng đã tách được hai lớp để không khóa cứng môn học:

- `app/web/learnpack/` là ứng dụng LearnPack độc lập, chỉ nhận một pack id; pack CO2013 nằm trong `app/web/learnpack/packs/`. LearnPack upstream hỗ trợ nhiều khóa học, `packs/index.json`, nhập `.learnpack.json`/ZIP và course switcher.
- Shell Zstudy đọc dữ liệu môn từ `course.json`, `sources.json`, `lab.tasks`; các trang đặc thù CSDL (SQL lab, vẽ ERD, công cụ bao đóng/chuẩn hóa, đề thi) nằm trong `lab.*`, `quiz.js`, `tools.js`, `assessment.js`.

Hướng mở rộng khuyến nghị (**Zstudy Core + Subject Pack**):

```text
zstudy/
├─ core/                    # shell, design system, router, storage, PDF/search, LearnPack host
└─ subjects/
   ├─ co2013/              # subject.json + content + LearnPack pack + plugins (sql-lab, erd, fd…)
   └─ <mon-khac>/          # manifest + nội dung + pack; bật/tắt feature trong manifest
```

- `subject.json` khai báo: id, tên môn, icon/màu, cờ tính năng (`sqlLab`, `erd`, `codingLab`, `exam`…), storage namespace (`zstudy:<id>:v1`), LearnPack pack id, danh sách công cụ/plugin.
- Core dựng menu và route từ manifest; plugin đặc thù được nạp theo cờ. CO2013 giữ nguyên SQL lab/ERD/chuẩn hóa; môn khác có thể dùng chung bài học – luyện tập – LearnPack hoặc cắm công cụ riêng.
- QTM (NetStudy) đã có LearnPack pack 65 bài, mô phỏng CCNA và Python lab — là ứng viên tốt để thử subject thứ hai.
- Repo/tech tham khảo: [LearnPack](https://github.com/theolodocoder/learnpack), [Quizdown](https://github.com/bonartm/quizdown-js), [one-file-quiz](https://github.com/lokthok/one-file-quiz), [quiz-app](https://github.com/ThSonDev/quiz-app), [CCNA simulator](https://github.com/Onesayi/ccna-simulator); cho CSDL: [sql.js](https://github.com/sql-js/sql.js), [PGlite](https://github.com/electric-sql/pglite), [Mermaid](https://github.com/mermaid-js/mermaid), [drawDB](https://github.com/drawdb-io/drawdb), [Excalidraw](https://github.com/excalidraw/excalidraw), [Pyodide](https://github.com/pyodide/pyodide); cho hub tài liệu: [Astro Starlight](https://github.com/withastro/starlight), [Docusaurus](https://github.com/facebook/docusaurus), [VitePress](https://github.com/vuejs/vitepress); tìm kiếm/storage: [Pagefind](https://github.com/Pagefind/pagefind), [Dexie](https://github.com/dexie/Dexie.js).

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
py -3.12 -B tests/browser.py
py -3.12 -B tests/browser_learnpack.py
```

Thư mục `.work/` chỉ dùng cho kiểm thử cục bộ và không nằm trong git. Trên máy mới, cài Playwright cho Python 3.12 (`pip install playwright` và `playwright install chrome`) trước khi chạy hai test trình duyệt.

Kết quả kiểm thử bản bàn giao: **49 unit tests OK** (nội dung, SQL, HTTP, gói LearnPack, học liệu), **20/20 kiểm tra trình duyệt Zstudy × LearnPack**, **100 responsive views** cho các luồng cũ, cùng validator LearnPack upstream (`48 lessons, 0 failing practice item(s)`).

## Giấy phép và ghi công

- Nội dung học liệu CO2013 dùng cho mục đích tự học; slide, giáo trình, đề thi thuộc bản quyền của giảng viên/nhà xuất bản tương ứng. Repo hiện để public: nếu muốn giữ học liệu riêng tư, hãy chuyển repo sang private hoặc gỡ `slides/` và `app/library/` khỏi bản public.
- LearnPack: MIT License, Copyright (c) 2026 Promise Okafor — https://github.com/theolodocoder/learnpack. Bản Zstudy có chỉnh sửa giao diện, Việt hóa và tích hợp iframe; xem `app/web/learnpack/LICENSE.txt`.
- Inter, Lucide, CodeMirror, PDF.js, SQLite và các thư viện khác: giấy phép đi kèm trong `app/web/assets/` và `app/web/learnpack/vendor/`.
- Cách tích hợp LearnPack tham khảo từ dự án QTM (NetStudy) trong học kỳ này; phần nội dung CO2013, giao diện Zstudy và bridge iframe được viết riêng cho site này.

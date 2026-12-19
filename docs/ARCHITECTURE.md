# Zstudy và lộ trình đa môn học

> **Cập nhật triển khai.** Bản CO2013 hiện đọc manifest trong `app/subjects/co2013/` qua `app/catalog.py`. Máy chủ cung cấp `/api/subjects` và các đường dẫn `/api/subjects/co2013/{course,exams,concepts,lab,sources}`. Các liên kết cũ vẫn hoạt động, bao gồm `/#knowledge` và `/#exam`. LearnPack và Zstudy dùng chung `web/concepts.js`. Phần bên dưới ghi lại thiết kế gốc và các đề xuất dài hạn.

Tài liệu này trả lời hai câu hỏi:

1. Làm sao giữ được các phần **đặc thù của CO2013** (SQL lab, ERD, bao đóng/chuẩn hóa, đề thi…) khi Zstudy mở rộng?
2. Có thể dùng công nghệ/repository nào để không phải viết lại toàn bộ khi thêm môn khác?

Tóm tắt: **không fork toàn bộ website cho từng môn**. Tách thành **Zstudy Core** (dùng chung) + **Subject Pack** (dữ liệu, LearnPack pack, plugin đặc thù). LearnPack đã hỗ trợ nhiều khóa học; chỉ cần mở lại và cho mỗi môn một pack.

## 1. Hiện trạng

```text
Trình duyệt
├─ Zstudy shell (web/index.html, app.js, core.js, study.js, quiz.js, lab.js, tools.js…)
│  ├─ localStorage: zstudy.CO2013.v1 (tiến độ, ghi chú, lịch sử, bài SQL…)
│  ├─ /api/sql  → sql_lab.py + SQLite
│  └─ #knowledge ──iframe──► LearnPack (web/learnpack, IndexedDB "learnpack")
│                              └─ #/co2013 ← packs/co2013.json (48 bài, 246 quiz)
└─ PDF/đề cương/slide: library/*.pdf + library/text/*.json
```

- **Shell** là SPA ES module thuần, không cần bước build; server Python chỉ dùng thư viện chuẩn (`http.server`, `sqlite3`).
- **LearnPack** là app tĩnh chạy chế độ web (IndexedDB), đã Việt hóa và thương hiệu hóa Zstudy; bridge iframe (`zstudy/*.js`) đồng bộ route, theme, tiến độ, mở PDF trong Zstudy.
- **Nội dung CO2013** nằm trong `content/*.txt` → `tools/build.py` → `web/course.json`; `tools/learnpack_pack.py` sinh pack LearnPack + hình từ PDF.
- **Các phần đặc thù CO2013**: `lab.js`/`sql_lab.py` (SQLite), `sketch.js`/`question.js` (vẽ ERD), `tools.js` (bao đóng, dạng chuẩn, chỉ mục), `papers.js`/`assessment.js` (đề thi, tự luận), `packs/co2013.json` (LearnPack).

### Điểm đang gắn cứng CO2013

| Lớp | Chỗ gắn cứng |
| --- | --- |
| Dữ liệu | `core.js` luôn tải `/course.json`, `/sources.json`, `/api/lab`; khóa lưu trữ `zstudy.CO2013.v1`. |
| Điều hướng | `app.js` khai báo menu, tiêu đề, khóa học CO2013; `parent` map cố định. |
| Trang đặc thù | `study.js`, `quiz.js`, `lab.js`, `tools.js`, `papers.js`… nằm chung `web/`. |
| Server | Một `SOURCES`, một bộ `TASKS` SQL, `/learnpack/` phục vụ một app. |
| LearnPack | `app.js` đang khóa single-course (`#/co2013`), một pack; overlay hardcode `co2013`. |
| Nội dung | `content/`, `library/`, `sources.json` đặt trực tiếp trong `app/`. |

Điều này **không sai** cho một môn: ít abstraction, nhanh, dễ kiểm thử. Nhưng để thêm môn thứ hai mà vẫn giữ SQL lab/ERD, cần tách biên giới.

## 2. Đích: Core + Subject Pack

```text
zstudy/
├─ core/                      # dùng chung, không biết môn nào
│  ├─ shell/ (routing, layout, theme, search, notes, backup, hub)
│  ├─ learnpack-host/         # iframe, bridge, đồng bộ tiến độ, PDF hand-off
│  ├─ pdf/ (PDF.js + text index)
│  └─ storage/ (localStorage + IndexedDB namespace)
├─ subjects/
│  ├─ co2013/
│  │  ├─ subject.json         # metadata + feature flags + plugin list
│  │  ├─ content/             # nguồn bài học, câu hỏi
│  │  ├─ library/             # PDF + text index
│  │  ├─ learnpack/           # co2013.json + media
│  │  ├─ tools/               # sql-lab, erd, fd, index-tools, exam-bank
│  │  └─ tests/
│  ├─ qtm/                    # ví dụ subject thứ hai (QTM/NetStudy)
│  └─ <subject-id>/
└─ server/ (Python stdlib, đọc subjects/index.json)
```

### `subject.json` (đề xuất)

```json
{
  "id": "co2013",
  "code": "CO2013",
  "title": "Hệ cơ sở dữ liệu",
  "term": "HK261",
  "accent": "#6746e8",
  "storage": "zstudy.co2013.v1",
  "learnpack": {
    "pack": "co2013",
    "title": "CO2013 · Hệ cơ sở dữ liệu",
    "features": { "notes": true, "timer": true, "review": true, "focusMode": true }
  },
  "content": { "course": "course.json", "sources": "sources.json" },
  "features": {
    "knowledge": true, "lessons": true, "practice": true,
    "sqlLab": true, "exam": true, "library": true,
    "erdDraw": true, "fdTools": true, "indexTools": true
  },
  "tools": [
    { "id": "fd", "title": "Bao đóng & chuẩn hóa", "entry": "tools/fd.js" },
    { "id": "blocks", "title": "Chỉ mục & B+", "entry": "tools/blocks.js" }
  ],
  "library": "library/",
  "contentDir": "content/"
}
```

- Core đọc `/api/subjects` → dựng hub, menu, route `#s/<subject>/...`.
- Mỗi subject có namespace lưu trữ riêng; backup/import/export cũng theo subject.
- Cờ `features` quyết định trang nào được dựng; plugin chỉ nạp khi cờ bật.
- Trang đặc thù CO2013 vẫn là code riêng trong `subjects/co2013/tools/`; core chỉ cung cấp khung (tiêu đề, dữ liệu, nút, lưu trạng thái).
- Môn không có SQL/ERD chỉ bật `knowledge`, `lessons`, `practice`, `exam`; không cần code riêng.

### Giữ phần đặc thù bằng plugin, không nhét vào core

| Đặc thù CO2013 | Hiện tại | Khi tách |
| --- | --- | --- |
| SQL lab + chấm tự động | `lab.js`, `sql_lab.py`, `sql_tasks.py`, `sql_data.py` | `subjects/co2013/tools/sql-lab/`; server đăng ký route `/api/subjects/co2013/sql`; core chỉ cung cấp khung code editor + kết quả. |
| Vẽ ERD / sơ đồ | `sketch.js`, `question.js`, `quiz.css` | Renderer cho dạng câu `diagram`/`erd`; bật bởi `features.erdDraw`. |
| Bao đóng, khóa, dạng chuẩn, chỉ mục | `tools.js` | Plugin `tools/fd.js`, `tools/blocks.js`; môn khác không nạp. |
| Đề thi tự luận, rubric | `papers.js`, `assessment.js` | Module chung “exam” + bank dữ liệu từng môn; rubric là dữ liệu, không phải code. |
| LearnPack 48 bài | `packs/co2013.json` | Một pack trong `subjects/co2013/`; LearnPack multi-pack. |
| Hình minh họa từ PDF | `media/figures`, `learnpack_pack.py` | Pipeline riêng của subject, tái sử dụng tool render PDF. |

## 3. LearnPack multi-course

LearnPack upstream đã có:

- nhiều khóa học, `packs/index.json`, course switcher;
- nhập `.learnpack.json` hoặc ZIP;
- mỗi pack có `features`, `theme`, `sections`, `practice`, `resources`, notes, review, timer;
- chế độ web (IndexedDB) hoặc server local.

Hiện bản Zstudy đã **tắt** multi-course để tối ưu trải nghiệm một môn. Khi mở lại:

1. Bỏ đoạn redirect single-course trong `web/learnpack/app.js`; bật lại course menu.
2. `packs/index.json` chứa `co2013`, `co3151` (QTM), …
3. Bridge dùng pack id hiện tại thay vì hardcode `co2013`; parent map `#s/<subject>/knowledge/...`.
4. Mỗi subject vẫn giữ `theme.accent`, `features`, media, notes riêng (IndexedDB khóa theo pack id).
5. Tiến độ LearnPack của từng môn đồng bộ vào state của subject tương ứng.

**QTM/NetStudy** là subject thứ hai rất phù hợp để thử: đã có pack `co3151` (65 bài, 360 câu), mô phỏng CCNA, Python lab, thư viện PDF. Khi đó hub Zstudy có ít nhất 2 môn, chứng minh kiến trúc mà không phải viết lại nội dung.

## 4. Repository/công nghệ liên quan

| Nhóm | Công nghệ/repo | Dùng để |
| --- | --- | --- |
| Học liệu | [LearnPack](https://github.com/theolodocoder/learnpack) | Bài học, quiz, notes, review, timer; đa khóa học. |
| Quiz | [Quizdown](https://github.com/bonartm/quizdown-js), [one-file-quiz](https://github.com/lokthok/one-file-quiz), [quiz-app](https://github.com/ThSonDev/quiz-app) | Câu hỏi trắc nghiệm/tự luận, đề thi tĩnh. |
| Mô phỏng | [CCNA simulator](https://github.com/Onesayi/ccna-simulator) | Mô phỏng thao tác mạng (nếu thêm QTM). |
| CSDL | [sql.js](https://github.com/sql-js/sql.js), [PGlite](https://github.com/electric-sql/pglite), [SQLite WASM](https://sqlite.org/wasm) | SQL trong trình duyệt, không cần server. |
| ERD/đồ thị | [Mermaid](https://github.com/mermaid-js/mermaid), [drawDB](https://github.com/drawdb-io/drawdb), [Excalidraw](https://github.com/excalidraw/excalidraw), [tldraw](https://github.com/tldraw/tldraw) | ERD, sơ đồ, bản vẽ tay. |
| Lập trình | [Pyodide](https://github.com/pyodide/pyodide), [CodeMirror](https://github.com/codemirror/dev), [Sandpack](https://github.com/codesandbox/sandpack) | Bài code Python/JS. |
| PDF/tìm kiếm | [PDF.js](https://github.com/mozilla/pdf.js), [Pagefind](https://github.com/Pagefind/pagefind), [MiniSearch](https://github.com/lucaong/minisearch) | Đọc PDF, tìm toàn văn. |
| Lưu trữ | localStorage + IndexedDB, [Dexie](https://github.com/dexie/Dexie.js), [localForage](https://github.com/localForage/localForage) | Tiến độ, ghi chú, backup. |
| Hub tài liệu | [Astro Starlight](https://github.com/withastro/starlight), [Docusaurus](https://github.com/facebook/docusaurus), [VitePress](https://github.com/vuejs/vitepress), [Quarto](https://github.com/quarto-dev/quarto-cli) | Trang chủ đa môn, tài liệu, tìm kiếm, SEO. |
| Backend (nếu cần) | FastAPI/Flask, Supabase, PocketBase | Tài khoản, đồng bộ đa thiết bị, lớp học. |

**Khuyến nghị thực dụng:** chưa cần chuyển sang React/Astro ngay. Với 2–5 môn, stack hiện tại (ES modules + Python stdlib + LearnPack) đủ nhanh, nhẹ, offline. Chỉ chuyển framework khi cần: hub tài liệu nhiều môn có SEO, đăng nhập/đồng bộ, hoặc nhiều người cùng biên soạn.

## 5. Lộ trình đề xuất

| Phase | Nội dung | Rủi ro | Giá trị |
| --- | --- | --- | --- |
| 0 (đã xong) | Zstudy CO2013 hoàn chỉnh: shell, LearnPack mặc định, SQL lab, ERD, đề thi, thư viện, test. | — | Nền tảng ổn định. |
| 1 | `subjects/co2013/` + `subject.json`; core đọc manifest; route `#s/co2013/...`; giữ nguyên hành vi và test CO2013. | Thấp–vừa | Tách biên giới, chuẩn bị đa môn. |
| 2 | Mở LearnPack multi-pack + bridge theo pack id; course switcher trong LearnPack; state namespace. | Vừa | Mỗi môn một pack; giữ notes/review riêng. |
| 3 | Thêm subject QTM (pack `co3151` + mô phỏng/CCNA/Python lab) làm mẫu; hub Zstudy. | Vừa | Chứng minh “giữ đặc thù + dùng chung core”. |
| 4 (tuỳ nhu cầu) | Hub Astro/Starlight hoặc backend đồng bộ; tài khoản, chia sẻ tiến độ. | Cao hơn | Đa người dùng, đa thiết bị. |

### Nguyên tắc khi triển khai

- **Không đụng core cho mỗi môn mới**: nếu phải sửa core, đó là dấu hiệu thiếu plugin/feature.
- **Dữ liệu là cấu hình, không phải code**: đề, rubric, lịch ôn, nguồn tài liệu nằm trong subject pack.
- **Một nguồn sự thật**: `content/*.txt` → `course.json` → LearnPack pack; tránh sửa tay hai nơi.
- **Test theo môn**: harness chung + test dữ liệu/pack/đặc thù từng subject.
- **Không mất CO2013**: giữ route cũ hoặc redirect; backup cũ vẫn đọc được (hiện đã migrate `dbstudy.CO2013.v1` → `zstudy.CO2013.v1`).

## 6. Kết luận

Có thể cải thiện theo hướng trên mà **không đánh đổi phần đặc thù CO2013**: SQL lab/ERD/công cụ vẫn là plugin của CO2013; LearnPack lo phần đọc–luyện–ôn; core lo điều hướng, dữ liệu, tìm kiếm, PDF, lưu trữ. QTM là ứng viên tự nhiên cho subject thứ hai, và LearnPack đã sẵn sàng multi-course — phase 1–3 là con đường ngắn nhất để Zstudy thành nền tảng nhiều môn.

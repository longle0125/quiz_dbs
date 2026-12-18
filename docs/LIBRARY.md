# Thư viện học liệu CO2013 — danh mục đầy đủ

Tổng cộng **76 tài liệu** trong `app/library/` (nguồn cho **Thư viện** và **Thi thử** của Zstudy): 13 slide chính thức, 1 giáo trình, 10 đề thi các kỳ, 18 quiz cũ, 16 tài liệu cũ / tham khảo, 18 lab & bài tập.

## Cách đọc danh mục

- **Tệp** là bản đọc nhanh trong `slides/` (nếu có); nếu không có, mở bản trong `app/library/`.
- **Nguồn gốc** là đường dẫn gốc trong một trong hai ZIP học liệu (ZIP 1: `CO2013 - Hệ cơ sở Dữ liệu`, ZIP 2: `HỆ CƠ SỞ DỮ LIỆU [CO2013]`).
- Đề/quiz chính trong `slides/exams/`, `slides/quizzes/` là bản sao của tài liệu tương ứng trong `app/library/`. Các file không có trong app được ghi ở mục **Bổ sung**.
- Hai ZIP gốc nằm trong `slides/` nhưng **không đưa lên git** vì dung lượng lớn; chạy `py -3.12 -B -X utf8 tools/export_materials.py` trong `app/` để trích lại toàn bộ bản đọc nhanh.

## Slide chính thức (13)

| Khóa | Tên | Trang | Tệp | Nguồn gốc |
| --- | --- | --- | --- | --- |
| sy | Đề cương học phần CO2013 | 12 | [app/library/sy.pdf](../app/library/sy.pdf) | `DCMH.CO2013_Database Systems.pdf` |
| 1 | 1 · Tổng quan hệ cơ sở dữ liệu | 63 | [app/library/1.pdf](../app/library/1.pdf) | `1_DatabaseSystem_Overview.pdf` |
| 2A | 2A · Mô hình thực thể – liên kết | 98 | [app/library/2A.pdf](../app/library/2A.pdf) | `2A_EntityRelationship Model.pdf` |
| 2B | 2B · Mô hình EER mở rộng | 72 | [app/library/2B.pdf](../app/library/2B.pdf) | `2B_EERD.pdf` |
| 3A | 3A · Mô hình quan hệ và ánh xạ | 99 | [app/library/3A.pdf](../app/library/3A.pdf) | `3A_RelationalDataModelAndRelationalMapping.pdf` |
| 3B | 3B · Đại số quan hệ | 93 | [app/library/3B.pdf](../app/library/3B.pdf) | `3B_RelationaAlgebra.pdf` |
| 4A | 4A · Ngôn ngữ SQL | 131 | [app/library/4A.pdf](../app/library/4A.pdf) | `4A_SQL.pdf` |
| 4B | 4B · SQL nâng cao trên SQL Server | 57 | [app/library/4B.pdf](../app/library/4B.pdf) | `4B_AdvancedSQL.pdf` |
| 5 | 5 · Phụ thuộc hàm và chuẩn hóa | 89 | [app/library/5.pdf](../app/library/5.pdf) | `5_Normalization.pdf` |
| 6 | 6 · Lưu trữ và chỉ mục | 82 | [app/library/6.pdf](../app/library/6.pdf) | `6_DataStorageIndexingStructures.pdf` |
| 7 | 7 · Bảo mật cơ sở dữ liệu | 82 | [app/library/7.pdf](../app/library/7.pdf) | `7_DatabaseSecurity.pdf` |
| 8 | 8 · Big Data và NoSQL | 32 | [app/library/8.pdf](../app/library/8.pdf) | `8_BigData_NoSQL.pdf` |
| lab | Lab 2 · Ánh xạ ERD và EERD | 7 | [app/library/lab.pdf](../app/library/lab.pdf) | `Lab 2_New.pdf` |

## Giáo trình (1)

| Khóa | Tên | Trang | Tệp | Nguồn gốc |
| --- | --- | --- | --- | --- |
| book | Fundamentals of Database Systems | 1273 | [app/library/book.pdf](../app/library/book.pdf) | `Ramez-Elmasri-Shamkant-B.-Navathe-Fundamentals-of-Database-Systems-Pearson-2015.pdf` |

## Đề thi các kỳ (10)

| Khóa | Tên | Trang | Tệp | Nguồn gốc |
| --- | --- | --- | --- | --- |
| a87 | Đề cuối kỳ HK191 · Mã 0001 | 7 | [HK191-de-cuoi-ky.pdf](../slides/exams/HK191-de-cuoi-ky.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Exam/With Keys/191/dbs_final191.pdf` |
| a5 | Đáp án HK191 · Bốn mã đề | 2 | [HK191-dap-an-4-ma-de.pdf](../slides/exams/HK191-dap-an-4-ma-de.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Exam/With Keys/191/dbs_final191_officialSol.pdf` |
| a7 | Đề F2.2 · 25/05/2024 | 21 | [F2.2-2024-de-va-dap-an.pdf](../slides/exams/F2.2-2024-de-va-dap-an.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Exam/With Keys/CO2013-Final-Exam-F2-2-20240315-answers.pdf` |
| a90 | Ôn cuối kỳ HK241 | 31 | [HK241-on-cuoi-ky.pdf](../slides/exams/HK241-on-cuoi-ky.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Exam/With Keys/CO2013_Final_Review_HK241.pdf` |
| a49 | Đề ôn tập HK192 | 45 | [HK192-de-on-tap.pdf](../slides/exams/HK192-de-on-tap.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Exam/With Keys/dbs_final192_mock.pdf` |
| a78 | Đề cuối kỳ HK202 | 22 | [HK202-de-cuoi-ky.pdf](../slides/exams/HK202-de-cuoi-ky.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Exam/No Key/dbs_final202.pdf` |
| a94 | Đề cuối kỳ HK211 | 39 | [HK211-de-cuoi-ky.pdf](../slides/exams/HK211-de-cuoi-ky.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Exam/No Key/dbs_final211.pdf` |
| a88 | Đề luyện HK211 | 25 | [HK211-de-luyen.pdf](../slides/exams/HK211-de-luyen.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Exam/With Keys/dbs_final211_mock.pdf` |
| a0 | Đề tự luận hệ VHVL · 2021 | 2 | [VHVL-2021-de-tu-luan.pdf](../slides/exams/VHVL-2021-de-tu-luan.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Exam/No Key/[VHVL] De thi He CSDL_T01_29.08.2021.pdf` |
| b140 | Đề cuối kỳ HK142 · Mã 0001 | 7 | [HK142-de-cuoi-ky.pdf](../slides/exams/HK142-de-cuoi-ky.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/HỆ CƠ SỞ DỮ LIỆU - UPDATE 2019/Đề thi/de_ck.pdf` |

### Đề & lời giải bổ sung (7)

| Tệp trong slides/exams | Loại | Nguồn gốc |
| --- | --- | --- |
| [bo-sung/With-Keys-Final-Exam-100-Answer-BKeL.pdf](../slides/exams/bo-sung/With-Keys-Final-Exam-100-Answer-BKeL.pdf) | PDF | `CO2013 - Hệ cơ sở Dữ liệu/Exam/With Keys/Final Exam-100-Answer-BKeL.pdf` |
| [bo-sung/loi-giai-tham-khao/Giai-chi-tiet-Quiz-Chuong-2-Co-Chau.docx](../slides/exams/bo-sung/loi-giai-tham-khao/Giai-chi-tiet-Quiz-Chuong-2-Co-Chau.docx) | Lời giải (.docx) | `CO2013 - Hệ cơ sở Dữ liệu/Exam/With Keys/Lời giải tham khảo/Giải chi tiết Quiz Chương 2 Cô Châu.docx` |
| [bo-sung/loi-giai-tham-khao/Giai-chi-tiet-cuoi-ki-191.docx](../slides/exams/bo-sung/loi-giai-tham-khao/Giai-chi-tiet-cuoi-ki-191.docx) | Lời giải (.docx) | `CO2013 - Hệ cơ sở Dữ liệu/Exam/With Keys/Lời giải tham khảo/Giải chi tiết cuối kì 191.docx` |
| [bo-sung/loi-giai-tham-khao/Giai-chi-tiet-MH-CK192.docx](../slides/exams/bo-sung/loi-giai-tham-khao/Giai-chi-tiet-MH-CK192.docx) | Lời giải (.docx) | `CO2013 - Hệ cơ sở Dữ liệu/Exam/With Keys/Lời giải tham khảo/Giải chi tiết MH_CK192.docx` |
| [bo-sung/No-Key-dbs-final142.pdf](../slides/exams/bo-sung/No-Key-dbs-final142.pdf) | PDF | `CO2013 - Hệ cơ sở Dữ liệu/Exam/No Key/dbs_final142.pdf` |
| [bo-sung/loi-giai-tham-khao/Giai-chi-tiet-cuoi-ki-211.docx](../slides/exams/bo-sung/loi-giai-tham-khao/Giai-chi-tiet-cuoi-ki-211.docx) | Lời giải (.docx) | `CO2013 - Hệ cơ sở Dữ liệu/Exam/With Keys/Lời giải tham khảo/Giải chi tiết cuối kì 211.docx` |
| [bo-sung/loi-giai-tham-khao/Giai-chi-tiet-de-thi-HK202.docx](../slides/exams/bo-sung/loi-giai-tham-khao/Giai-chi-tiet-de-thi-HK202.docx) | Lời giải (.docx) | `CO2013 - Hệ cơ sở Dữ liệu/Exam/With Keys/Lời giải tham khảo/Giai chi tiet de thi HK202.docx` |

## Quiz cũ (18)

| Khóa | Tên | Trang | Tệp | Nguồn gốc |
| --- | --- | --- | --- | --- |
| a4 | Quiz 1 · Tổng quan | 2 | [Quiz-01-tong-quan.pdf](../slides/quizzes/Quiz-01-tong-quan.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Trần Minh Quang_HK221/Quiz_1_ Attempt review.pdf` |
| a27 | Mô hình hóa ER | 3 | [Quiz-02-mo-hinh-ER.pdf](../slides/quizzes/Quiz-02-mo-hinh-ER.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Trần Minh Quang_HK221/Quiz2_ER modeling_ Attempt review.pdf` |
| a34 | Thực thể yếu | 2 | [Quiz-03-thuc-the-yeu.pdf](../slides/quizzes/Quiz-03-thuc-the-yeu.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Trần Minh Quang_HK221/Quiz3_ ERWeakness_ Attempt review.pdf` |
| a12 | EER và kế thừa | 2 | [Quiz-04-EER-ke-thua.pdf](../slides/quizzes/Quiz-04-EER-ke-thua.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Trần Minh Quang_HK221/Quiz4_EER1_ Attempt review.pdf` |
| a10 | Ràng buộc EER | 2 | [Quiz-05-rang-buoc-EER.pdf](../slides/quizzes/Quiz-05-rang-buoc-EER.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Trần Minh Quang_HK221/Quiz5_EER Constraints_ Attempt review.pdf` |
| a38 | Mô hình quan hệ | 2 | [Quiz-06-mo-hinh-quan-he.pdf](../slides/quizzes/Quiz-06-mo-hinh-quan-he.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Trần Minh Quang_HK221/Quiz6_Relational data model_ Attempt review.pdf` |
| a14 | Đọc truy vấn SQL | 4 | [Quiz-07-doc-truy-van-SQL.pdf](../slides/quizzes/Quiz-07-doc-truy-van-SQL.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Trần Minh Quang_HK221/Quiz-SQL_ Attempt review.pdf` |
| a67 | Đại số quan hệ và DML | 23 | [Quiz-08-dai-so-va-DML.pdf](../slides/quizzes/Quiz-08-dai-so-va-DML.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Võ Thị Ngọc Châu_HK221/Online-Test-Relational-Algebra-SQL-SELECT-INSERT-DELETE-UPDATE-Monday-14.11.2022-18_00-23_55.pdf` |
| a33 | Nguyên tắc thiết kế | 5 | [Quiz-09-nguyen-tac-thiet-ke.pdf](../slides/quizzes/Quiz-09-nguyen-tac-thiet-ke.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Võ Thị Ngọc Châu_HK221/Online Test for Database Design Guidelines - updated Thursday, 15.12.2022, 17_00_ Attempt review.pdf` |
| a8 | Phụ thuộc hàm và chuẩn hóa | 5 | [Quiz-10-phu-thuoc-ham-chuan-hoa.pdf](../slides/quizzes/Quiz-10-phu-thuoc-ham-chuan-hoa.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Trần Minh Quang_HK221/FD & Normalization QUIZ_ Attempt review.pdf` |
| a3 | Các dạng chuẩn | 6 | [Quiz-11-cac-dang-chuan.pdf](../slides/quizzes/Quiz-11-cac-dang-chuan.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Võ Thị Ngọc Châu_HK221/Online Test for Normal Forms - updated Thursday, 15.12.2022, 17_00_ Attempt review.pdf` |
| a16 | Nhập môn chỉ mục | 5 | [Quiz-12-nhap-mon-chi-muc.pdf](../slides/quizzes/Quiz-12-nhap-mon-chi-muc.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Võ Thị Ngọc Châu_HK221/Online Test for Introduction on Indexing - updated Thursday, 15.12.2022, 17_00_ Attempt review.pdf` |
| a28 | Chỉ mục đơn mức | 5 | [Quiz-13-chi-muc-don-muc.pdf](../slides/quizzes/Quiz-13-chi-muc-don-muc.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Võ Thị Ngọc Châu_HK221/Online Test for Single-level Ordered Indexes - updated Thursday, 15.12.2022, 17_00_ Attempt review.pdf` |
| a24 | Chỉ mục đa mức | 5 | [Quiz-14-chi-muc-da-muc.pdf](../slides/quizzes/Quiz-14-chi-muc-da-muc.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Võ Thị Ngọc Châu_HK221/Online Test for Multilevel Indexes - updated Thursday, 15.12.2022, 17_00_ Attempt review.pdf` |
| a13 | Chỉ mục nâng cao | 3 | [Quiz-15-chi-muc-nang-cao.pdf](../slides/quizzes/Quiz-15-chi-muc-nang-cao.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Trần Minh Quang_HK221/Advanced indexing_ Attempt review.pdf` |
| a21 | Bài toán chỉ mục | 2 | [Quiz-16-bai-toan-chi-muc.pdf](../slides/quizzes/Quiz-16-bai-toan-chi-muc.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Trần Minh Quang_HK221/Indexing_quiz_ Attempt review.pdf` |
| a64 | Bảo mật cơ sở dữ liệu | 8 | [Quiz-17-bao-mat.pdf](../slides/quizzes/Quiz-17-bao-mat.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Trần Minh Quang_HK221/DBsec TEST_ Attempt review.pdf` |
| b16 | Tuyển tập câu hỏi CSDL | 53 | [Tuyen-tap-356-cau-trac-nghiem-CSDL.pdf](../slides/quizzes/Tuyen-tap-356-cau-trac-nghiem-CSDL.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/HỆ CƠ SỞ DỮ LIỆU - UPDATE 2019/Đề thi/356-cau-trc-nghim-csdl-2-140112013514-phpapp01.pdf` |

### Quiz bổ sung (7)

| Tệp trong slides/quizzes | Loại | Nguồn gốc |
| --- | --- | --- |
| [bo-sung/Quiz-Vo-Thi-Ngoc-Chau-HK221-Chapter-2-Conceptual-database-design-The-Entity-Relationship-Model-Attempt-review-final.pdf](../slides/quizzes/bo-sung/Quiz-Vo-Thi-Ngoc-Chau-HK221-Chapter-2-Conceptual-database-design-The-Entity-Relationship-Model-Attempt-review-final.pdf) | PDF | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Võ Thị Ngọc Châu_HK221/Chapter-2-Conceptual-database-design-The-Entity-Relationship-Model_-Attempt-review-final.pdf` |
| [bo-sung/Quiz-Le-Thi-Bao-Thu-HK223-Quiz-1-Attempt-review.pdf](../slides/quizzes/bo-sung/Quiz-Le-Thi-Bao-Thu-HK223-Quiz-1-Attempt-review.pdf) | PDF | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Lê Thị Bảo Thu_HK223/Quiz-1_-Attempt-review.pdf` |
| [bo-sung/Quiz-Le-Thi-Bao-Thu-HK223-Quiz-2-Attempt-review.pdf](../slides/quizzes/bo-sung/Quiz-Le-Thi-Bao-Thu-HK223-Quiz-2-Attempt-review.pdf) | PDF | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Lê Thị Bảo Thu_HK223/Quiz-2_-Attempt-review.pdf` |
| [bo-sung/Quiz-Vo-Thi-Ngoc-Chau-HK221-Chapter-3-The-Relational-Data-Model-Part-1-Attempt-review.pdf](../slides/quizzes/bo-sung/Quiz-Vo-Thi-Ngoc-Chau-HK221-Chapter-3-The-Relational-Data-Model-Part-1-Attempt-review.pdf) | PDF | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Võ Thị Ngọc Châu_HK221/Chapter-3-The-Relational-Data-Model-Part-1_-Attempt-review.pdf` |
| [bo-sung/Quiz-Tran-Thi-Que-Nguyet-HK211-quiz2.pdf](../slides/quizzes/bo-sung/Quiz-Tran-Thi-Que-Nguyet-HK211-quiz2.pdf) | PDF | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Trần Thị Quế Nguyệt_HK211/quiz2.pdf` |
| [bo-sung/Quiz-Tran-Thi-Que-Nguyet-HK211-quiz1.pdf](../slides/quizzes/bo-sung/Quiz-Tran-Thi-Que-Nguyet-HK211-quiz1.pdf) | PDF | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Trần Thị Quế Nguyệt_HK211/quiz1.pdf` |
| [bo-sung/Quiz-Vo-Thi-Ngoc-Chau-HK221-Chapter-2-The-extended-entity-relationship-model-part-2-Attempt-review-final.pdf](../slides/quizzes/bo-sung/Quiz-Vo-Thi-Ngoc-Chau-HK221-Chapter-2-The-extended-entity-relationship-model-part-2-Attempt-review-final.pdf) | PDF | `CO2013 - Hệ cơ sở Dữ liệu/Quiz/Quiz_Võ Thị Ngọc Châu_HK221/Chapter-2-The-extended-entity-relationship-model-part-2_-Attempt-review-final.pdf` |

## Tài liệu cũ / tham khảo (16)

| Khóa | Tên | Trang | Tệp | Nguồn gốc |
| --- | --- | --- | --- | --- |
| a95 | Final Review | 156 | [app/library/a95.pdf](../app/library/a95.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Exam/Final Review.pdf` |
| a93 | Ghi chú ôn cuối kỳ | 18 | [app/library/a93.pdf](../app/library/a93.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Exam/Database_CK_Notes.pdf` |
| a82 | Kiến trúc hệ cơ sở dữ liệu | 42 | [app/library/a82.pdf](../app/library/a82.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Slides/TS. Phan Trọng Nhân/Chapter_1 - Database System Concepts and Architecture.pdf` |
| a83 | Thiết kế ERD | 70 | [app/library/a83.pdf](../app/library/a83.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Slides/TS. Phan Trọng Nhân/Chapter_2-ERD.pdf` |
| a85 | Thiết kế EERD | 67 | [app/library/a85.pdf](../app/library/a85.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Slides/TS. Phan Trọng Nhân/Chapter_3 - EERD.pdf` |
| a91 | Ánh xạ mô hình quan hệ | 83 | [app/library/a91.pdf](../app/library/a91.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Slides/TS. Phan Trọng Nhân/Chapter_4-RelationalDataModelAndRelationalMapping.pdf` |
| a84 | Đại số quan hệ | 82 | [app/library/a84.pdf](../app/library/a84.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Slides/TS. Phan Trọng Nhân/Chapter_5-Relational Algebra.pdf` |
| a80 | Truy vấn SQL | 142 | [app/library/a80.pdf](../app/library/a80.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Slides/TS. Phan Trọng Nhân/Chapter_6 - SQL.pdf` |
| a86 | Phụ thuộc hàm và chuẩn hóa | 90 | [app/library/a86.pdf](../app/library/a86.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Slides/TS. Phan Trọng Nhân/Chapter_7-Functional Dependencies _ Normalization for Relational DBs.pdf` |
| a79 | Bảo mật dữ liệu | 83 | [app/library/a79.pdf](../app/library/a79.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Slides/TS. Phan Trọng Nhân/Chapter_9 - Database Security.pdf` |
| b76 | Lập trình thủ tục với T-SQL | 11 | [app/library/b76.pdf](../app/library/b76.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/HỆ CƠ SỞ DỮ LIỆU - UPDATE 2019/T-SQL Programming_Procedures_updated.pdf` |
| b177 | Lưu trữ và cấu trúc chỉ mục | 57 | [app/library/b177.pdf](../app/library/b177.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/HỆ CƠ SỞ DỮ LIỆU - UPDATE 2019/slide bài giảng/8_DataStorageIndexingStructures.pdf` |
| b188 | Kiểm soát truy cập | 78 | [app/library/b188.pdf](../app/library/b188.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/HỆ CƠ SỞ DỮ LIỆU - UPDATE 2019/slide bài giảng/Chap9_DBS.pdf` |
| b41 | Hàm kết hợp và gom nhóm | 7 | [app/library/b41.pdf](../app/library/b41.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/Tham khảo trường KHTN/Thầy 1/Thực hành/CTT102-Topic04-Ham ket hop, gom nhom .pdf` |
| b97 | Truy vấn lồng nâng cao | 11 | [app/library/b97.pdf](../app/library/b97.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/Tham khảo trường KHTN/Thầy 1/Thực hành/CTT102-Topic06-Truy van long nang cao.pdf` |
| b67 | Phụ thuộc hàm và dạng chuẩn | 39 | [app/library/b67.pdf](../app/library/b67.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/Tham khảo trường KHTN/Thầy 1/CTT102-Chuong 8-PTHDC.pdf` |

## Lab & bài tập (18)

| Khóa | Tên | Trang | Tệp | Nguồn gốc |
| --- | --- | --- | --- | --- |
| a11 | Lab 1 · Thiết kế ERD | 2 | [app/library/a11.pdf](../app/library/a11.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Lab + Assignment/Lab/Lab_Author_Võ Thị Ngọc Châu/Lab1_ERD_Design.pdf` |
| a6 | Lab 2 · Ánh xạ ERD | 3 | [app/library/a6.pdf](../app/library/a6.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Lab + Assignment/Lab/Lab_Author_Võ Thị Ngọc Châu/Lab2_ERD_Mapping.pdf` |
| a15 | Lab 3 · Đại số quan hệ | 2 | [app/library/a15.pdf](../app/library/a15.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Lab + Assignment/Lab/Lab_Author_Võ Thị Ngọc Châu/Lab3_W5_RelationalAlgebra.pdf` |
| a23 | Tạo bảng và ràng buộc | 2 | [app/library/a23.pdf](../app/library/a23.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Lab + Assignment/Lab/Lab_Author_Võ Thị Ngọc Châu/W6_createTable.pdf` |
| a17 | Truy vấn SQL | 2 | [app/library/a17.pdf](../app/library/a17.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Lab + Assignment/Lab/Lab_Author_Võ Thị Ngọc Châu/W7_SQL_v1.pdf` |
| a40 | View, trigger, thủ tục và hàm | 2 | [app/library/a40.pdf](../app/library/a40.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Lab + Assignment/Lab/Lab_Author_Võ Thị Ngọc Châu/Lab4_W7b_View_Trigger_Store Procedure_Function.pdf` |
| a55 | Lab 5 · Phụ thuộc hàm | 1 | [app/library/a55.pdf](../app/library/a55.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Lab + Assignment/Lab/Lab_Author_Võ Thị Ngọc Châu/Lab5_W8_9_FunctionalDependency.pdf` |
| a44 | Bài tập T-SQL 02 | 18 | [app/library/a44.pdf](../app/library/a44.pdf) | `CO2013 - Hệ cơ sở Dữ liệu/Lab + Assignment/Lab/Lab_Author_Trương Quỳnh Chi/T-SQL-Practice 02.pdf` |
| b36 | Lab 3 · Ánh xạ mô hình | 4 | [app/library/b36.pdf](../app/library/b36.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/HỆ CƠ SỞ DỮ LIỆU - UPDATE 2019/HỆ CƠ SỞ DỮ LIỆU (TN)/02. ERD Mapping/Lab3_Mapping.pdf` |
| b83 | Lab 4 · Đại số quan hệ | 3 | [app/library/b83.pdf](../app/library/b83.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/HỆ CƠ SỞ DỮ LIỆU - UPDATE 2019/HỆ CƠ SỞ DỮ LIỆU (TN)/03. Đại số quan hệ/Lab 4_Relational Algebra_v1.pdf` |
| b81 | Nhân viên và phòng ban | 2 | [app/library/b81.pdf](../app/library/b81.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/Slide bài giảng Cơ sở dữ liệu - Vũ Tuyết Trinh/BT.pdf` |
| b89 | Trigger và ràng buộc | 9 | [app/library/b89.pdf](../app/library/b89.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/HỆ CƠ SỞ DỮ LIỆU - UPDATE 2019/Triggers.pdf` |
| b184 | Hàm trong T-SQL | 16 | [app/library/b184.pdf](../app/library/b184.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/HỆ CƠ SỞ DỮ LIỆU - UPDATE 2019/LAB 02. T-SQL Programming_Functions.pdf` |
| b61 | Quản lý đề tài nghiên cứu | 1 | [app/library/b61.pdf](../app/library/b61.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/HỆ CƠ SỞ DỮ LIỆU - UPDATE 2019/QLDT/BT_QLDT.pdf` |
| b127 | Tình huống thiết kế ER | 19 | [app/library/b127.pdf](../app/library/b127.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/HỆ CƠ SỞ DỮ LIỆU - UPDATE 2019/SLIDE KHTN/BÀI TẬP/Bài tập chương 2 và 3/Bai tap chuong 2 - Mo hinh thuc the ket hop.pdf` |
| b51 | Bài tập lược đồ quan hệ | 9 | [app/library/b51.pdf](../app/library/b51.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/HỆ CƠ SỞ DỮ LIỆU - UPDATE 2019/SLIDE KHTN/BÀI TẬP/Bài tập chương 3/Bai tap chuong 3 - Mo hinh du lieu quan he.pdf` |
| b70 | Bài tập đại số và phép tính quan hệ | 13 | [app/library/b70.pdf](../app/library/b70.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/HỆ CƠ SỞ DỮ LIỆU - UPDATE 2019/SLIDE KHTN/BÀI TẬP/Bài tập chương 4/Bai tap chuong 4 - DSQH-PTQH.pdf` |
| b111 | Ràng buộc toàn vẹn | 1 | [app/library/b111.pdf](../app/library/b111.pdf) | `HỆ CƠ SỞ DỮ LIỆU [CO2013]/HỆ CƠ SỞ DỮ LIỆU - UPDATE 2019/SLIDE KHTN/BÀI TẬP/Bài tập chương 7/Bai tap chuong 7 -  RBTV.pdf` |

## Vì sao có mục “Bổ sung”?

App chỉ nạp những đề/quiz có cấu trúc rõ, không trùng lặp hoặc đã có đáp án/ghi chú phù hợp để luyện và chấm điểm. Các file còn lại trong ZIP gốc vẫn có giá trị tham khảo (đề khác, quiz của giảng viên khác, lời giải `.docx`) nên được trích vào `bo-sung/` thay vì bỏ đi. File `Database_CK_Notes.pdf` và `Final Review.pdf` nằm trong nhóm **Tài liệu cũ / tham khảo** (không phải đề thi mới).

## Nguồn gốc & đồng bộ

- Danh mục app: `app/web/sources.json` (sinh bởi `app/tools/library.py` từ allowlist trong ZIP).
- Bản đọc nhanh + danh mục này: `app/tools/export_materials.py`.
- Khi thêm/đổi đề trong app, chạy lại `tools/library.py` rồi `tools/export_materials.py`; cập nhật allowlist/mapping nếu cần.

# NetStudy · Quản trị mạng CO3151

Website ôn tập tiếng Việt chạy tại máy với Python 3.10 trở lên. Thư mục đã có sẵn các bản dựng và học liệu. Trên Windows nên clone vào đường dẫn ngắn vì một giáo trình có tên tệp dài.

## Chạy website

Nhấp đúp `Mo-website-QTM.cmd` trên Windows hoặc chạy lệnh sau tại thư mục gốc.

```sh
python -X utf8 qtm/server.py --open
```

Mở [NetStudy](http://127.0.0.1:3151/) và giữ cửa sổ máy chủ trong khi học. Dùng Ctrl+C hoặc `Dung-website-QTM.cmd` để dừng. Các ứng dụng tích hợp dùng cổng 3152–3156 trên máy.

## Ôn thi

- [Chương học](http://127.0.0.1:3151/#chapters) gồm 65 bài thuộc 9 chương, kèm liên kết tới slide và sách. Dùng Ctrl+K để tìm nhanh.
- [Thi thử](http://127.0.0.1:3151/#exam) chọn mặc định 60 câu trong 90 phút từ 360 câu tự soạn. Số câu là lựa chọn luyện tập. Đề cương quy định 90 phút.
- [Thực hành](http://127.0.0.1:3151/#labs) có bài Python, CLI mô phỏng và các tình huống quản trị mạng trên dữ liệu mẫu.
- [Công cụ mở](http://127.0.0.1:3151/#tools) gồm LearnPack, CCNA Simulator, One File Quiz, Quizdown và Quiz App. Mỗi công cụ lưu tiến độ riêng.
- [Sao lưu](http://127.0.0.1:3151/#settings) xuất và nhập tiến độ NetStudy. Dữ liệu lưu trong hồ sơ trình duyệt theo địa chỉ website.

## Phát triển

Chạy `python -X utf8 qtm/build.py` để biên dịch nội dung, sau đó `python -X utf8 qtm/integrations.py` để dựng lại các tích hợp từ phiên bản đã ghim. Bước dựng tích hợp cần Git, Node.js, npm và Internet. Chạy `python -B -m unittest discover -s qtm/tests -v` để kiểm tra nội dung và máy chủ.

Các tài liệu học tập và phần mềm bên thứ ba thuộc chủ sở hữu tương ứng. Chỉ chia sẻ tài liệu trong phạm vi được phép.

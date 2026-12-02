# Kiểm định kho câu hỏi Toán tiểu học

Ngày kiểm định: 01/12/2026. Phạm vi: `question-bank.js` trong dự án `D:\toan-tieu-hoc-2018`. Thư mục tham khảo chỉ được đọc, không sửa.

## Kết quả kiểm tra tự động

Chạy `node test-question-bank.cjs` để duyệt toàn bộ 100.000 câu, gồm 20.000 câu mỗi lớp và 27 chủ đề. Bài kiểm tra xác nhận:

- 100.000 ID khác nhau và 100.000 **chuỗi câu hỏi** khác nhau.
- Mỗi câu có bốn lựa chọn khác nhau, đúng một lựa chọn khớp đáp án lưu trong dữ liệu.
- Kết quả của từng dạng toán được tính lại từ nội dung câu hỏi, không chỉ so với công thức sinh câu.
- Các câu lớp 1 thuộc dạng cộng trừ và bài toán cộng trong phạm vi 100 đều không có nhớ; các lựa chọn số học lớp 1 không vượt 100.
- Phân số lớp 3 chỉ ở dạng 1/2 đến 1/9. Phép nhân lớp 3 giới hạn tối đa hai lượt nhớ không liên tiếp, kết quả không vượt 99.999.
- Trình tự luyện không lặp ID trong một chủ đề, không phát lại câu sau khi hết chủ đề.

Chạy `node test-arena-stages.cjs` để xác nhận 500 ải, chủ đề được mở dần và chế độ luyện không làm thay đổi tiến độ ải.

## Vấn đề đã sửa

1. Mẫu cộng và bài toán cộng lớp 1 trước đây có trường hợp nhớ ở hàng đơn vị. Đã chuyển sang tập phép tính không nhớ, giữ giới hạn 100.
2. Mẫu phân số lớp 3 trước đây có cả tử số lớn hơn 1 và mẫu số lớn hơn 9. Đã giới hạn 1/2 đến 1/9 và thêm dãy ô minh họa.
3. Mẫu nhân lớp 3 trước đây có phép tính nhớ liên tiếp hoặc quá hai lượt. Đã lọc các phép nhân theo yêu cầu cần đạt.
4. Một số tên và mô tả chủ đề hứa hẹn kiến thức chưa có trong câu hỏi (ví dụ “nhân và chia” nhưng chỉ có phép nhân; “góc và diện tích” nhưng chỉ có diện tích). Đã chỉnh mô tả đúng với nội dung hiện có. Bài toán gộp đồ vật lớp 1 được xếp trong mạch số và phép tính.
5. Bài toán nhân chia lớp 2 dùng từ “đồ vật” cho mọi ngữ cảnh. Đã thay bằng tên vật phù hợp từng nhóm.
6. Trường `source` từng chứa liên kết chương trình, dễ gây hiểu nhầm rằng mỗi câu là đề chính thức. Nay ghi rõ “Câu luyện tập tự biên soạn”; liên kết chương trình được lưu riêng tại `curriculumReference`.

## Giới hạn của cuộc kiểm định

Kết quả “không trùng” ở trên là không trùng **nguyên văn** câu hỏi và ID. Nhiều câu vẫn có cùng cấu trúc hoặc cùng ý tưởng toán học với số liệu/ngữ cảnh khác; kiểm tra tự động không chứng minh được 100.000 tình huống học tập khác biệt về mặt sư phạm.

Kho hiện chỉ có 27 dạng chủ đề hẹp, **chưa phủ đủ tất cả yêu cầu cần đạt** của chương trình lớp 1–5. Ví dụ: lớp 1 chưa có bài đọc giờ đúng; lớp 2 thiếu thực hành đọc đồng hồ và nhiều đơn vị đo; lớp 3 chưa có chữ số La Mã và chia có dư; lớp 4 chưa có bài góc và đủ bốn phép tính phân số; lớp 5 chưa có phép nhân/chia số thập phân, diện tích hình thang và bài tập về khả năng xảy ra. Các dạng thống kê hiện chủ yếu là cộng số liệu viết bằng chữ, chưa có bảng hoặc biểu đồ trực quan.

Phần kiểm tra tự động xác nhận tính nhất quán của công thức và dữ liệu sinh câu. Chưa có giáo viên tiểu học thẩm định độc lập từng câu về ngôn ngữ, mức độ khó, thứ tự dạy học và cách giải thích. Vì vậy, kho này **chưa được chứng nhận là bộ đề chính thống hoặc đầy đủ chương trình**, dù đã đối chiếu các giới hạn nêu trên.

## Căn cứ đối chiếu

[Chương trình giáo dục phổ thông môn Toán, ban hành kèm Thông tư 32/2018/TT-BGDĐT](https://storage-vnportal.vnpt.vn/edu-vtu/4803/2023/Thongtu32/3.-chuong-trinh-mon-toan.pdf), đặc biệt nội dung các lớp 1–5 ở trang 21–45 của tài liệu.

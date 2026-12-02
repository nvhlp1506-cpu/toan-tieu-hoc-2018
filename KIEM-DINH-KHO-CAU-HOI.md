# Kiểm định kho câu hỏi Toán tiểu học

Ngày kiểm định cập nhật: 02/12/2026. Phạm vi: `question-bank.js` và `question-visuals.js` trong dự án `D:\toan-tieu-hoc-2018`. Thư mục tham khảo chỉ được đọc, không sửa.

## Kết quả kiểm tra tự động

Chạy `node test-question-bank.cjs`, `node test-question-visuals.cjs`, `node test-arena-stages.cjs` và `node test-topic-practice.cjs` để duyệt toàn bộ 100.000 câu (20.000 câu mỗi lớp, 27 chủ đề) và luồng luyện tập:

- 100.000 ID khác nhau và 100.000 **chuỗi câu hỏi** khác nhau, giữ nguyên ánh xạ `counts` và khóa tiến độ `vtn-progress`, `vqt-bank-cursor-*`.
- Mỗi câu có bốn lựa chọn khác nhau, đúng một lựa chọn khớp đáp án lưu trong dữ liệu.
- Kết quả của từng dạng toán được tự tính lại từ nội dung câu hỏi, không chỉ so với công thức sinh câu.
- Các câu lớp 1 thuộc dạng cộng trừ, đo độ dài và bài toán gộp/bớt đều không có nhớ; các lựa chọn lớp 1 (kể cả bài đọc giờ đúng 1–12 giờ) đều không vượt 100.
- Phân số lớp 3 chỉ ở dạng 1/2 đến 1/9 kèm thanh ô minh họa. Phép nhân lớp 3 giới hạn tối đa hai lượt nhớ không liên tiếp, kết quả không vượt 99.999.
- Trình tự luyện dùng `peek`/`consume`: không lặp ID, không trừ mất câu khi học sinh mở rồi thoát chưa trả lời, tạo lượt ngắn đúng số câu thực tế khi kho còn 1–4 câu, và thông báo rõ khi hết câu hoặc kho tạm thời không khả dụng.

## Dạng bài đã bổ sung & đối chiếu chương trình

1. **Lớp 1 (`g1-measure`)**: Bổ sung dạng đọc **giờ đúng** (kim ngắn chỉ số 1–12, kim dài chỉ số 12) kèm đồng hồ kim SVG trực quan.
2. **Lớp 2 (`g2-measure`)**: Bổ sung dạng **đọc đồng hồ 15 phút và 30 phút** (kim dài chỉ số 3 hoặc 6) kèm đồng hồ kim SVG và mô tả vị trí kim giờ chỉ qua số giờ.
3. **Lớp 3 (`g3-numbers`)**: Bổ sung **chữ số La Mã I–XX** (hai chiều đọc/viết, 400 câu đầu chủ đề) giữ nguyên 4.600 câu nhận biết hàng nghìn phía sau.
4. **Lớp 3 (`g3-times`)**: Bổ sung **phép chia có dư** (chia cho 2–9, số dư hợp lệ nhỏ hơn số chia, kiểm chứng bằng phép nhân ngược + dư).
5. **Lớp 4 (`g4-fractions`)**: Bổ sung **nhân và chia hai phân số**, bổ sung cho phép cộng, trừ cùng mẫu và nhân với số tự nhiên.
6. **Lớp 5 (`g5-decimals`, `g5-volume`, `g5-data`)**: Bổ sung **chia số thập phân cho số tự nhiên**; đã có sẵn **diện tích hình thang** (kèm hình minh họa đường cao SVG), **nhân số thập phân** và **biểu đồ cột / hình quạt tròn SVG**.
7. **Hình vẽ trực quan (`question-visuals.js`)**: Đã có SVG cho dãy hình lớp 1, đồng hồ kim lớp 1–3, thanh phân số lớp 3, hình vuông/chữ nhật/bình hành/hình thang/hình hộp chữ nhật và biểu đồ cột/quạt tròn.

## Giới hạn của cuộc kiểm định & phần cần giáo viên thẩm định

- **Chưa có bằng chứng thẩm định độc lập từ giáo viên tiểu học**: Kiểm tra tự động xác nhận tính đúng toán học và tính nhất quán dữ liệu, nhưng chưa được giáo viên tiểu học rà soát từng dạng về ngữ cảnh sư phạm, độ khó tăng tiến, thứ tự dạy học giữa các khối và cách diễn đạt lời giải (đặc biệt: các câu đồng hồ lớp 1–2 mới, chữ số La Mã lớp 3, phép chia có dư lớp 3, nhân/chia phân số không rút gọn ở lớp 4, chia số thập phân lớp 5 và danh sách 100.000 câu tổng hợp).
- **Khoảng trống chương trình còn tồn tại**:
  - Lớp 1–2: Chưa có bài toán xem lịch ngày/tháng nâng cao, phép trừ/cộng có nhớ tách riêng theo từng bảng, hay nhận biết hình khối không gian bằng hình 3D.
  - Lớp 3–4: Chưa có bài **đo góc bằng thước đo góc** (góc nhọn, góc tù, góc bẹt) và **cộng/trừ hai phân số khác mẫu** (hiện chủ yếu cùng mẫu).
  - Lớp 5: Chưa có dạng bài **ước lượng / khả năng xảy ra** (xác suất thực nghiệm trong mạch Thống kê và xác suất) và biểu thức phức hợp nhiều bước với số thập phân.
- Kết quả “không trùng” là không trùng **nguyên văn** chuỗi câu hỏi và ID; nhiều câu dùng chung khung cấu trúc với bộ số và ngữ cảnh thay đổi. Kho không phải đề thi do Bộ GD&ĐT ban hành.

## Căn cứ đối chiếu

[Chương trình giáo dục phổ thông môn Toán, ban hành kèm Thông tư 32/2018/TT-BGDĐT](https://storage-vnportal.vnpt.vn/edu-vtu/4803/2023/Thongtu32/3.-chuong-trinh-mon-toan.pdf), đặc biệt nội dung các lớp 1–5 ở trang 21–45 của tài liệu.

# Vương Quốc Toán Học

Website luyện Toán tiểu học lớp 1–5, xây mới và lưu độc lập tại `D:\toan-tieu-hoc-2018`. Thư mục `D:\hoc-vien-phap-thuat-toan-5` chỉ được đọc để tham khảo ý tưởng trò chơi và cách tổ chức câu hỏi lớp 5.

## Chạy website

Tại thư mục này, chạy `python -m http.server 8765 --bind 127.0.0.1`, rồi mở `http://127.0.0.1:8765/`. Cách này giúp hiệu ứng WebGL đọc ảnh nhân vật ổn định. Nếu mở trực tiếp `index.html`, phần ảnh tĩnh vẫn hiển thị khi trình duyệt chặn WebGL cho tệp cục bộ.

Website có 27 chủ đề cho lớp 1–5. **Đấu trường** có hai chế độ: hành trình 100 ải mỗi lớp (tổng 500 ải chia thành 10 chặng mỗi lớp) và luyện tự do theo chủ đề. Bản đồ riêng đã được bỏ để tập trung mọi trận đấu tại đây. Đấu trường có sáu quái vật hoạt hình, quái vật phản công, boss, bốn phép với sát thương và thời gian hồi riêng, khiên, hồi máu, chuỗi đòn đánh và cửa hàng nâng cấp. Mỗi ải vượt qua sẽ mở ải tiếp theo; luyện tự do không thay đổi tiến độ ải. Trả lời đúng nhận XP và xu; người chơi có cấp độ, chuỗi ngày và huy hiệu. Tiến độ được lưu bằng `localStorage` trên thiết bị, kể cả dữ liệu đã làm ở bản trước.

Hành trình mỗi lớp bắt đầu bằng chủ đề nền tảng. Chủ đề tiếp theo được mở dần qua các chặng, xen kẽ ôn tập chủ đề đã học; chặng cuối tổng ôn mọi chủ đề của lớp. Tên chủ đề của chặng hiển thị ngay trên dãy chọn ải.

Giao diện tự đổi bố cục cho điện thoại và tablet: menu dưới trên màn hình hẹp, thẻ lớp và chủ đề xếp lại theo chiều rộng, chọn ải bằng lưới nút dễ chạm, câu hỏi có thể cuộn trong chế độ xoay ngang. `responsive.css` là lớp điều chỉnh cuối cùng; viewport được kiểm tra ở 280, 320, 375, 430, 768, 820 và 1024 px, trên các màn hình chính không có tràn ngang.

Trong đấu trường, trả lời đúng sẽ đánh trúng và không mất máu; trả lời sai thì quái vật mới phản công. Khiên và bậc tiến hóa giảm sát thương của đòn phản công.

Khi trả lời đúng trong đấu trường, website phát hết hiệu ứng ra chiêu rồi tự đưa ra câu tiếp theo. Chiêu tiếp theo tự đổi giữa đòn đánh, hồi máu/tạo khiên và tuyệt chiêu theo tình huống chiến đấu và thời gian hồi, thay vì giữ mãi một chiêu. Nút **Đổi chiêu** cho phép chọn phép khác mà vẫn giữ nguyên câu hỏi hiện tại. Trả lời sai giữ lời giải trên màn hình và cần người chơi bấm tiếp tục.

## Nhân vật và chiêu thức

Website dùng bản sao 50 ảnh nhân vật và ảnh sảnh 3D dựng sẵn từ thư mục tham khảo, cùng dữ liệu 25 nhân vật, bộ chiêu riêng và các hình tiến hóa. Nhân vật được chọn xuất hiện trong sảnh và đấu trường. Chiêu thức hiện tên, câu hô, màu và hiệu ứng theo nhân vật; một số nhân vật có thêm ảnh tư thế tấn công hoặc biến hình. Tám nhân vật được mở sẵn để trải nghiệm, các nhân vật khác mở bằng xu trong game. `build-character-data.cjs` trích dữ liệu tĩnh từ bộ khung khi cần cập nhật, chỉ ghi vào thư mục website mới.

Website có thêm 6 nhân vật nữ nguyên bản trong `female-characters.js`: Luna Ánh Trăng, Lyra Cầu Vồng, Mira Rừng Xanh, Nova Tia Chớp, Soli Đại Dương và Hạ Phượng Hoàng. Mỗi người có ảnh trong suốt và bốn chiêu riêng. Bộ lọc **Nhân vật nữ** hiển thị đúng sáu người; Luna và Lyra mở sẵn, bốn người còn lại có thể mở bằng xu. Dữ liệu mới được tách khỏi tệp trích từ thư mục tham khảo để việc chạy lại `build-character-data.cjs` không xóa nhân vật mới.

Trang **Nhân vật 3D** hiển thị mọi dạng tiến hóa để xem trước dù nhân vật chưa được mở khóa. Sau khi mở nhân vật, người chơi mở từng dạng theo thứ tự bằng cấp và xu, rồi có thể đổi qua lại giữa các dạng đã sở hữu. Dạng tiến hóa đang dùng xuất hiện trong đấu trường và tăng sức đánh, hồi máu, phòng thủ theo bậc. Riêng Beerus không có dạng tiến hóa trong dữ liệu nguồn. Kiểm tra luồng này bằng `node test-evolutions.cjs`.

Khung xem trước giữ đúng ảnh gốc của từng nhân vật và dạng tiến hóa. Ảnh được đặt trên lưới WebGL; bộ tư thế có nhịp đứng, đi, lấy đà, nhảy, ra chiêu, trúng đòn và chiến thắng. Vùng tay chân của nhân vật không cầm gậy được điều khiển theo vai/khuỷu tay và hông/gối; ảnh pháp sư cầm gậy/áo choàng được giữ liền khối để không rách hình. Với những nhân vật có ảnh tấn công riêng, khung WebGL chuyển sang ảnh tư thế đó khi ra chiêu. Có thể đi trái/phải bằng nút, phím mũi tên hoặc kéo chuột; nhảy bằng nút hoặc phím lên; chạm một trong bốn chiêu để xem đòn đánh. Khi trình duyệt không hỗ trợ WebGL, ảnh gốc vẫn hiển thị. Đây vẫn là hoạt hình 2.5D từ ảnh có sẵn; muốn chuyển động 3D có khớp xương và góc nhìn thật mà giữ đúng diện mạo, cần mô hình GLB/FBX đã rig hoặc bộ ảnh nhiều góc/tư thế cho từng dạng nhân vật.

Khi thi triển trong đấu trường, nhân vật dùng chính ảnh gốc được uốn theo động tác tay, kết hợp lao về phía quái vật, ánh sáng tụ lực, quầng va chạm, vệt phép, rung khung hình và phản ứng trúng đòn. Tuyệt chiêu có nhịp nâng người và phóng lớn riêng. Tùy chọn giảm chuyển động của hệ điều hành sẽ tắt những hiệu ứng mạnh. Sau khi sửa `rigged-characters-entry.js`, chạy `npm run build:rig` để cập nhật tệp JavaScript dùng bởi website.

## Kho 100.000 câu

`question-bank.js` tạo một tập hữu hạn đúng **100.000 câu hỏi khác nhau**, 20.000 câu mỗi lớp, thuộc 27 chủ đề. Bộ đề được **tự biên soạn theo nội dung chương trình**; đây không phải 100.000 đề do Bộ GD&ĐT xuất bản. Câu hỏi có bốn lựa chọn, một đáp án và lời giải. Hai chế độ Đấu trường dùng chung bộ đề. Chỉ số câu đã học được lưu trên máy; câu hỏi không lặp lại. Khi một chủ đề đã hết câu mới, website thông báo để học sinh chọn chủ đề khác thay vì dùng lại câu cũ.

Kiểm tra bằng `node test-question-bank.cjs`: duyệt đủ 100.000 chỉ số, kiểm tra ID và nội dung không trùng nguyên văn, bốn lựa chọn phân biệt, đúng một đáp án và tự tính lại kết quả phép toán từ câu hỏi. Báo cáo đối chiếu chương trình, các lỗi đã sửa và phần kiến thức còn thiếu nằm trong [KIEM-DINH-KHO-CAU-HOI.md](KIEM-DINH-KHO-CAU-HOI.md).

Nội dung là bài luyện tập minh họa theo các mạch kiến thức của Chương trình GDPT 2018; chưa phủ đủ mọi yêu cầu cần đạt và chưa được giáo viên thẩm định độc lập từng câu. Tính không trùng nguyên văn không đồng nghĩa với 100.000 ý tưởng toán học khác nhau.

Đối chiếu phạm vi nội dung: [Chương trình giáo dục phổ thông môn Toán ban hành kèm Thông tư 32/2018/TT-BGDĐT](https://storage-vnportal.vnpt.vn/edu-vtu/4803/2023/Thongtu32/3.-chuong-trinh-mon-toan.pdf).

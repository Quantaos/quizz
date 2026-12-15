# QuizLab Live — Quiz thời gian thực cho câu lạc bộ

QuizTáo là quiz thời gian thực với giao diện Giáng sinh, ảnh chụp mùa đông, hiệu ứng chuyển động và nhạc hộp nhạc được tổng hợp bằng Web Audio API. `host.html` là trang host để tạo phòng, quản lý câu hỏi và xem bảng xếp hạng; `index.html` là trang người chơi.

## Chạy trên máy của bạn

Cần cài Node.js 18 trở lên. Trên Windows, nhấp đúp `start-quizlab.bat`; file sẽ cài thư viện lần đầu, bật máy chủ và mở trang host. Hoặc mở terminal tại thư mục dự án và chạy:

```sh
npm install
npm start
```

Mở `http://localhost:3000/host.html`, nhập tên, chọn bộ câu hỏi rồi tạo phòng. Người chơi vào `http://localhost:3000/` và nhập mã hoặc dùng link mời. Trang host không có màn hình đăng nhập; ai biết địa chỉ `/host.html` đều có thể quản lý quiz.

### Chơi cùng Wi-Fi

Nếu mọi người cùng mạng Wi-Fi, tìm IPv4 nội bộ bằng `ipconfig`, rồi host mở ứng dụng qua địa chỉ đó (ví dụ `http://192.168.1.20:3000`) trước khi tạo phòng. Khi đó link sao chép trong phòng dùng được cho các thiết bị cùng mạng. Cho phép Node.js qua Windows Firewall nếu được hỏi.

### Chia link qua Internet bằng GitHub và Render

Repo GitHub hiện tại là [`Quantaos/quizz`](https://github.com/Quantaos/quizz). Dự án đã có [render.yaml](./render.yaml) để Render tự nhận lệnh build, lệnh chạy và health check.

1. Push mã nguồn lên nhánh `main` của GitHub.
2. Trên Render, chọn **New → Blueprint**, kết nối repo `Quantaos/quizz` và chọn nhánh `main`.
3. Xác nhận service `quizlab-live`; Render sẽ chạy `npm install`, `npm start` và kiểm tra `/health`.
4. Dùng URL HTTPS Render được cấp để mở `/host.html` và gửi link người chơi.

Socket.IO/WebSocket được phục vụ cùng một Web Service; không dùng Static Site. Mỗi lần push mới lên `main`, Render sẽ tự triển khai lại.

Phòng hiện được giữ trong bộ nhớ của tiến trình server. Người chơi cần dùng cùng một URL server; restart/triển khai lại server sẽ đóng các phòng đang chơi. Khi người chơi mất kết nối trong lúc quiz diễn ra, có thể mở lại link hoặc nhập cùng mã phòng trên cùng trình duyệt/thiết bị để tiếp tục câu đang chạy; câu đã qua không phát lại và điểm đã đạt được được giữ nguyên. Mã khôi phục được lưu trong local storage của trình duyệt. Chưa lưu điểm dài hạn sau khi phòng kết thúc.

## Tùy chỉnh câu hỏi

Sửa câu hỏi trong trang `/host.html` hoặc trực tiếp trong `question-bank.json` (tệp `question-bank.js` xuất lại dữ liệu này). Mỗi câu có nội dung `q`, bốn lựa chọn `a`, chỉ số đáp án đúng `correct` (bắt đầu từ 0) và lời giải `explanation`. Câu hỏi có ảnh chụp có thêm `image` và `imageAlt`; ảnh chỉ được hiện khi có URL hợp lệ. Mỗi lượt có 15 giây; khi hết giờ, đáp án và lời giải hiện trong 2 giây rồi server tự đồng bộ chuyển câu hoặc kết thúc trò chơi. Người chơi bị ngắt kết nối có thể quay lại câu hiện hành.

Ảnh nền cực quang và tuần lộc được đóng gói local trong [images](./images). Một số ảnh minh họa câu hỏi dùng ảnh chụp từ Unsplash và cần kết nối Internet; ảnh lỗi sẽ tự ẩn. Nút “Nhạc lễ hội” chỉ phát sau khi người dùng bật, theo chính sách âm thanh của trình duyệt.

## Bộ câu hỏi

Ngân hàng có 26 câu trong bốn chủ đề:

1. **Bí ẩn Lịch sử & Văn hóa Thế giới** — 7 câu.
2. **Khoa học Thiên văn & Mùa đông Bắc Cực** — 7 câu.
3. **Điện ảnh & Âm nhạc Kinh điển** — 6 câu.
4. **Tư duy Logic & Đố mẹo Đêm hội** — 6 câu.

Bạn có thể chọn từng bộ hoặc gộp tất cả bộ câu hỏi khi tạo phòng.

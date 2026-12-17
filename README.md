Hãy cập nhật và hoàn thiện dự án **QuizLab Live** (Node.js + Socket.IO, gồm `server.js`, `host.html`, `index.html`, `question-bank.json`, `question-bank.js` và các file CSS/JS liên quan) theo đúng các yêu cầu chi tiết dưới đây:

---

### 1. LUỒNG THỜI GIAN THỰC & TỰ ĐỘNG CHUYỂN CÂU (REAL-TIME ENGINE)
- **Thời gian trả lời mỗi câu:** Thiết lập đếm ngược **10 giây** cho mỗi câu hỏi (thay vì 15 giây như hiện tại).
- **Thời gian xem giải thích:** Ngay khi hết 10 giây (hoặc khi tất cả người chơi trong phòng đã gửi đáp án), hệ thống hiển thị đáp án đúng và lời giải thích trong đúng **3 giây** (thay vì 2 giây).
- **Tự động chuyển câu hoàn toàn:** Hết **3 giây** xem giải thích, server tự động đồng bộ chuyển sang câu tiếp theo (hoặc chuyển sang bảng xếp hạng tổng kết ở câu cuối). **Loại bỏ hoàn toàn thao tác host phải bấm nút chuyển câu thủ công** trong lúc đang chạy bộ câu hỏi.
- **Giữ nguyên cơ chế ổn định hiện tại:** Duy trì khả năng kết nối lại phòng qua `localStorage` khi người chơi rớt mạng/tải lại trang và giữ nguyên endpoint `/health` để tương thích với `render.yaml`.

---

### 2. HỖ TRỢ 3 LOẠI CÂU HỎI TRONG `question-bank.json` & `question-bank.js`
Thay thế toàn bộ ngân hàng câu hỏi cũ bằng **1 bộ duy nhất gồm 17 câu hỏi** bên dưới, đồng thời nâng cấp backend (`server.js`) và frontend (`index.html`, `host.html`) để xử lý đúng 3 định dạng:

1. **`type: "mcq"` (Trắc nghiệm 4 lựa chọn — áp dụng cho Câu 1–7 và Câu 9–16):**
   - Hiển thị 4 nút đáp án A, B, C, D. Tính điểm theo tốc độ/độ chính xác như logic chuẩn của hệ thống.
2. **`type: "text"` (Điền đáp án tự do — áp dụng cho Câu 8):**
   - Trên `index.html`: Ẩn 4 nút trắc nghiệm, hiển thị ô nhập văn bản (`<input type="text" placeholder="Nhập câu trả lời của bạn...">`) kèm nút **Gửi đáp án** (hỗ trợ nhấn phím `Enter` để nộp nhanh).
   - Trên `server.js`: So khớp đáp án không phân biệt chữ hoa/thường và bỏ khoảng trắng thừa ở hai đầu (chấp nhận cả `"Cá voice"` và `"ca voice"`).
   - Khi hết 10s, hiển thị đáp án chuẩn `"Cá voice"` và lời giải thích trong 3s.
3. **`type: "custom_choice"` (Câu hỏi tương tác tính điểm riêng theo lựa chọn — áp dụng cho Câu 17):**
   - Chỉ hiển thị **2 lựa chọn**: **A. Có rồi** và **B. Chưa có**.
   - **Quy tắc tính điểm đặc biệt:**
     - Chọn **A (`Có rồi`)**: **+0 điểm** (không cộng điểm).
     - Chọn **B (`Chưa có`)**: **+1 điểm** (cộng trực tiếp 1 điểm vào tổng điểm của người chơi, không nhân hệ số tốc độ).
   - **Hiển thị giải thích cá nhân hóa trong 3s sau khi chốt:**
     - Người chơi chọn **A** thấy lời nhắn: *"Vì có bồ rồi thì chúc mừng nhé!"*
     - Người chơi chọn **B** thấy lời nhắn: *"An ủi bằng 1 điểm và chúc có người đi chơi noel cùng nhé!"*
     - Màn hình `host.html` hiển thị thống kê tỷ lệ chọn A/B và cả hai lời chúc trên.

---

### 3. DANH SÁCH CHÍNH XÁC 17 CÂU HỎI CẦN NẠP VÀO DỮ LIỆU

- **Câu 1 (`mcq`):** Lễ Giáng sinh chính thức được tổ chức vào ngày nào hằng năm?
  - Options: `["24 tháng 12", "25 tháng 12", "26 tháng 12", "31 tháng 12"]` | Đúng: `"25 tháng 12"`
  - Giải thích: Ngày 25/12 là ngày lễ chính thức (Christmas Day), còn tối 24/12 là đêm Vọng Giáng sinh (Christmas Eve).
- **Câu 2 (`mcq`):** Nhà thờ Chính tòa Thánh Giuse — điểm hẹn đón Giáng sinh biểu tượng tại trung tâm thủ đô — thường được người dân Hà Nội gọi quen thuộc là gì?
  - Options: `["Nhà thờ Lớn Hà Nội", "Nhà thờ Cửa Bắc", "Nhà thờ Thái Hà", "Nhà thờ Hàm Long"]` | Đúng: `"Nhà thờ Lớn Hà Nội"`
  - Giải thích: Nhà thờ Chính tòa Thánh Giuse nằm tại phố Nhà Chung (Hoàn Kiếm) được gọi thân thuộc là Nhà thờ Lớn Hà Nội.
- **Câu 3 (`mcq`):** Đêm Giáng sinh, có 4 chú yêu tinh cùng gói 4 hộp quà mất 4 phút. Hỏi 8 chú yêu tinh cùng gói 8 hộp quà với tốc độ như vậy thì mất bao lâu?
  - Options: `["4 phút", "8 phút", "2 phút", "16 phút"]` | Đúng: `"4 phút"`
  - Giải thích: Mỗi yêu tinh gói 1 hộp quà mất 4 phút, nên 8 yêu tinh cùng làm song song 8 hộp quà vẫn chỉ mất 4 phút.
- **Câu 4 (`mcq`):** Trong bộ phim Giáng sinh kinh điển 'Ở Nhà Một Mình' (Home Alone, 1990), cả gia đình cậu bé Kevin đã bay sang thành phố nào để nghỉ lễ mà vô tình bỏ quên cậu ở nhà?
  - Options: `["Paris", "London", "New York", "Rome"]` | Đúng: `"Paris"`
  - Giải thích: Gia đình McCallister đã bay sang Paris (Pháp) nghỉ Giáng sinh và để quên Kevin ở Chicago.
- **Câu 5 (`mcq`):** Bạn đứng quay mặt về hướng Nam, quay trái 3 lần rồi quay phải 1 lần. Bạn đang hướng nào?
  - Options: `["Đông", "Bắc", "Nam", "Tây"]` | Đúng: `"Bắc"`
  - Giải thích: Quay trái 3 lần rồi quay phải 1 lần tương đương quay trái 2 lần (180 độ), từ hướng Nam chuyển sang hướng Bắc.
- **Câu 6 (`mcq`):** Nhạc sĩ nào là tác giả của ca khúc Giáng sinh bất hủ của âm nhạc Việt Nam 'Bài Thánh Ca Buồn' (sáng tác năm 1972)?
  - Options: `["Nguyễn Vũ", "Lam Phương", "Vũ Thành An", "Ngô Thụy Miên"]` | Đúng: `"Nguyễn Vũ"`
  - Giải thích: Nhạc sĩ Nguyễn Vũ sáng tác "Bài Thánh Ca Buồn" vào tháng 10/1972 từ kỷ niệm mùa Noel tại Đà Lạt.
- **Câu 7 (`mcq`):** Trong đàn tuần lộc kéo xe cho Ông già Noel vào đêm Giáng sinh, chú tuần lộc nào nổi tiếng với chiếc mũi đỏ phát sáng giúp dẫn đường xuyên qua sương mù?
  - Options: `["Rudolph", "Dasher", "Blitzen", "Comet"]` | Đúng: `"Rudolph"`
  - Giải thích: Rudolph là chú tuần lộc thứ 9 dẫn đầu đoàn xe nhờ chiếc mũi đỏ phát sáng xuyên sương mù.
- **Câu 8 (`text` — Điền đáp án):** Cá nào biết nói?
  - Đáp án đúng: `"Cá voice"` (chấp nhận `"ca voice"`, không phân biệt hoa thường)
  - Giải thích: Chơi chữ giữa "cá voi" và "voice" (giọng nói trong tiếng Anh) — Cá voice!
- **Câu 9 (`mcq`):** Phong tục trang trí cây thông xanh trong nhà vào dịp lễ Giáng sinh bắt nguồn từ quốc gia châu Âu nào vào thế kỷ XVI?
  - Options: `["Đức", "Anh", "Pháp", "Phần Lan"]` | Đúng: `"Đức"`
  - Giải thích: Truyền thống dựng cây thông Noel trong nhà bắt nguồn từ nước Đức vào thế kỷ XVI.
- **Câu 10 (`mcq`):** Vào mỗi dịp cận lễ Giáng sinh, con phố cổ nào ở Hà Nội luôn tấp nập người dân đến mua sắm cây thông, vòng nguyệt quế và trang phục Ông già Noel?
  - Options: `["Phố Lãn Ông", "Phố Tạ Hiện", "Phố Hàng Bạc", "Phố Hàng Mã"]` | Đúng: `"Phố Hàng Mã"`
  - Giải thích: Phố Hàng Mã là thiên đường đồ trang trí lễ hội lớn nhất khu phố cổ Hà Nội mỗi dịp Giáng sinh.
- **Câu 11 (`mcq`):** Để trang trí góc Giáng sinh, Minh thắp sáng 10 ngọn nến thơm. Một lúc sau gió lùa làm tắt mất 3 ngọn nến, Minh liền đóng kín cửa sổ lại và không thắp thêm ngọn nào nữa. Hỏi đến sáng hôm sau còn lại bao nhiêu ngọn nến?
  - Options: `["3 ngọn nến", "7 ngọn nến", "10 ngọn nến", "0 ngọn nến"]` | Đúng: `"3 ngọn nến"`
  - Giải thích: 7 ngọn nến vẫn cháy đã cháy hết qua đêm, chỉ còn lại 3 ngọn nến bị gió thổi tắt từ đầu.
- **Câu 12 (`mcq`):** Ông già Noel tên thật là gì?
  - Options: `["Cristiano Ronaldo", "Santa Claus", "Nicolas", "Saint Claus"]` | Đúng: `"Nicolas"`
  - Giải thích: Hình tượng Ông già Noel bắt nguồn từ Thánh Nicolas (Saint Nicholas), vị giám mục nổi tiếng nhân hậu ở thế kỷ IV.
- **Câu 13 (`mcq`):** Triết học ra đời từ đâu?
  - Options: `["Từ thực tiễn, do nhu cầu của thực tiễn", "Từ sự suy tư của con người về bản thân mình", "Từ sự sáng tạo của nhà tư tưởng", "Từ sự vận động của ý muốn chủ quan của con người"]` | Đúng: `"Từ thực tiễn, do nhu cầu của thực tiễn"`
  - Giải thích: Triết học ra đời từ hoạt động thực tiễn và nhu cầu giải quyết các vấn đề do thực tiễn xã hội đặt ra.
- **Câu 14 (`mcq`):** Theo truyền thống Giáng sinh phương Tây, trẻ em thường treo phụ kiện nào bên cạnh lò sưởi vào đêm 24/12 với hy vọng Ông già Noel sẽ bỏ quà vào đó?
  - Options: `["Những chiếc tất (vớ) dài", "Mũ len đỏ", "Vòng nguyệt quế", "Găng tay len"]` | Đúng: `"Những chiếc tất (vớ) dài"`
  - Giải thích: Trẻ em treo tất (Christmas stockings) bên lò sưởi để Ông già Noel thả quà khi đi xuống từ ống khói.
- **Câu 15 (`mcq`):** Theo truyền thuyết thì ông già tuyết được cho là sinh sống ở đâu?
  - Options: `["Nam Cực", "Mỹ", "Nga", "Bắc Cực"]` | Đúng: `"Bắc Cực"`
  - Giải thích: Theo truyền thuyết phổ biến, xưởng đồ chơi và ngôi nhà của Ông già Noel nằm ở vùng Bắc Cực tuyết phủ.
- **Câu 16 (`mcq`):** Sự kiện lớn nhất của CLB Phát triển Kĩ năng (SDC) là gì?
  - Options: `["Đông cho bé", "Thắp lửa giáng sinh", "Giáng sinh Nhân Ái", "Mùa đông không lạnh"]` | Đúng: `"Giáng sinh Nhân Ái"`
  - Giải thích: Giáng Sinh Nhân Ái là chương trình thiện nguyện và đêm nhạc lớn thường niên của CLB Phát triển Kĩ năng (SDC).
- **Câu 17 (`custom_choice`):** Giáng sinh này bạn có gấu đi chơi cùng chưa?
  - Options: `["Có rồi", "Chưa có"]`
  - Điểm theo lựa chọn: A (`"Có rồi"`) = `0` điểm | B (`"Chưa có"`) = `1` điểm
  - Giải thích theo lựa chọn:
    - Chọn A: `"Vì có bồ rồi thì chúc mừng nhé!"`
    - Chọn B: `"An ủi bằng 1 điểm và chúc có người đi chơi noel cùng nhé!"`

---

### 4. HÌNH ẢNH MINH HỌA THỰC TẾ CHO TỪNG CÂU HỎI
- Tìm và gắn URL ảnh thực tế, sắc nét, ổn định từ nguồn mở cho phép hotlink (ưu tiên Unsplash `images.unsplash.com` hoặc Pexels `images.pexels.com`) phù hợp sát nội dung của **từng câu từ Câu 1 đến Câu 17** vào trường `image` và `imageAlt` trong `question-bank.json` / `question-bank.js`.
- Đảm bảo thẻ `<img>` luôn có xử lý `onerror` để tự động ẩn khung ảnh mượt mà nếu thiết bị mất mạng, tuyệt đối không hiển thị icon ảnh lỗi.

---

### 5. TỐI ƯU GIAO DIỆN (UI/UX), RESPONSIVE & DỌN DẸP PHẦN DƯ THỪA
- **Xóa bỏ các thành phần thừa:**
  - Xóa ô nhập tên chủ host / hiển thị tên host rườm rà ở màn hình tạo phòng (`host.html`) để mở phòng nhanh trong 1 cú bấm.
  - Xóa toàn bộ các dòng chữ branding/footer thừa ở dưới trang web (như `"QuizTáo"`, `"Quiz táo"`, credit dư thừa dưới đáy trang) trên cả `host.html` và `index.html`.
- **Sửa lỗi bố cục & Responsive chuẩn mọi thiết bị (đặc biệt tối ưu Mobile):**
  - Sử dụng `100dvh` thay vì `100vh` để tránh lỗi thanh địa chỉ trình duyệt điện thoại (Safari iOS / Chrome Android) che mất nút bấm dưới cùng.
  - Cố định tỷ lệ khung ảnh minh họa (`max-height: 22vh` trên mobile, `30vh` trên desktop, `object-fit: cover`) để trên màn hình điện thoại nhỏ (`360px–430px`), người chơi nhìn thấy trọn vẹn **Thanh thời gian + Ảnh + Câu hỏi + Đáp án** trong một khung hình mà không bị tràn ngang hay phải cuộn trang.
  - Với Câu 8 (ô điền đáp án), tối ưu vùng nhập liệu để khi bàn phím ảo trên điện thoại bật lên không đẩy vỡ layout hay che mất nút **Gửi đáp án**.
- **Nâng cao trải nghiệm người dùng (UX):**
  - Hiển thị thanh tiến trình đếm ngược trực quan đổi màu cảnh báo ở 3 giây cuối (pha 10s trả lời) và thanh đếm ngược 3s riêng cho pha xem giải thích.
  - Hiệu ứng phản hồi tức thì khi chọn đáp án / gửi câu trả lời (khóa nút chống bấm trùng, hiển thị trạng thái *"Đã gửi đáp án — chờ hết giờ xem giải thích..."*).
  - Bảng xếp hạng tổng kết cuối game rõ ràng, tôn vinh Top 3 với hiệu ứng lễ hội Giáng sinh mượt mà.
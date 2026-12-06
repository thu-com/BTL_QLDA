# TÀI LIỆU ĐỀ XUẤT Ý TƯỞNG HỆ THỐNG TIỀN THẨM ĐỊNH HỒ SƠ VAY MUA NHÀ HOUSINGLOANCHECKER
**(DRAFT CONCEPT & WORKING PROPOSAL - BẢN DỰ THẢO Ý TƯỞNG)**

> ⚠️ **LƯU Ý QUAN TRỌNG:**
> - Đây là **bản tài liệu định hướng dự án (Working Draft)** của nhóm, được cập nhật đồng bộ với mã nguồn prototype hiện tại trong `README.md` để làm cơ sở thảo luận, phản biện và hoàn thiện theo từng Sprint.
> - **HousingLoanChecker** là ứng dụng web tiếng Việt hỗ trợ **tiền thẩm định hồ sơ vay mua nhà** (dựa trên `HousingLoanChecker_Master_Prompt_QHKH.pdf`), chạy cục bộ với **dữ liệu giả lập**, **không phải hệ thống phê duyệt hoặc giải ngân**. Tuyệt đối **không nhập CCCD, giấy tờ hoặc thông tin tài chính thật**.

---

## 1. BỐI CẢNH & ĐỊNH HƯỚNG CHUNG
* **Đề tài:** Phân tích, thiết kế và xây dựng hệ thống tiền thẩm định hồ sơ vay mua nhà **HousingLoanChecker**.
* **Mục tiêu:** Bài tập lớn cuối kỳ môn **Quản lý dự án CNTT** và **Công nghệ dịch vụ tài chính**.
* **Thời gian dự kiến:** Khoảng 10 ngày triển khai theo mô hình **Agile** (chia nhỏ theo từng module ưu tiên, làm chắc và chạy được từng phần).
* **Đội ngũ:** Nhóm **2 sinh viên MIS** phối hợp cùng AI Coding Assistant.

---

## 2. PHÂN QUYỀN & CHỨC NĂNG THEO 4 VAI TRÒ
Hệ thống phục vụ **4 nhóm đối tượng** đúng theo cấu trúc tài khoản và phân quyền trong mã nguồn thực tế:

Khách hàng: đăng nhập qua ngân hàng; chọn loại hồ sơ và nhập thông tin cơ bản; nhập thông tin khoản vay; nhập thông tin tài sản bảo đảm; nhập thông tin năng lực tài chính; theo dõi trạng thái hồ sơ; xem thông báo; gửi câu hỏi và xem phản hồi.

Nhân viên thẩm định hồ sơ: đăng nhập; hỗ trợ nhập thông tin hồ sơ; theo dõi hồ sơ; quản lý trạng thái hồ sơ; kiểm tra tính đầy đủ của hồ sơ; đánh giá pháp lý tài sản bảo đảm; đánh giá năng lực tài chính; ghi nhận kết quả thẩm định; yêu cầu bổ sung hồ sơ; tiếp nhận và trả lời câu hỏi; xem thông báo.

Quản trị viên: đăng nhập; theo dõi hồ sơ; xem xét và phê duyệt sơ bộ; quản lý và phân quyền người dùng; quản lý loại hồ sơ; quản lý checklist hồ sơ; quản lý tiêu chí đánh giá; xem báo cáo và thông báo.

*(Quy định phân quyền chi tiết cho từng thao tác/API tham chiếu trực tiếp theo mã nguồn và sẽ tiếp tục chuẩn hóa trong quá trình nghiệm thu).*

---

## 3. CÁC MODULE NGHIỆP VỤ, KIỂM THỬ & GIỚI HẠN HIỆN TẠI

### 3.1. Các module nghiệp vụ đã triển khai ở bản prototype cục bộ
* **Xác thực & Phiên làm việc (`/api/login`, `/api/me`):** Đăng nhập cho 4 vai trò (có nút điền sẵn tài khoản demo trên môi trường local), quản lý phiên bằng cookie `HttpOnly` (`SameSite=Strict`) và cơ chế khóa phiên khi đăng nhập sai.
* **Quản lý & Tiền thẩm định hồ sơ vay mua nhà (`/api/applications`):** Tạo/lưu nháp/nộp hồ sơ, kiểm tra quyền sở hữu, xử lý tranh chấp tiếp nhận hồ sơ, yêu cầu và tiếp nhận bổ sung hồ sơ, tính chỉ số tài chính bằng số thập phân chính xác (`finance.mjs`) và phát hành báo cáo PDF (`applications.mjs`).
* **Phiếu hỗ trợ QHKH & Chuyển tiếp nội bộ (`/api/support`):** Tiếp nhận câu hỏi khách hàng, trao đổi công khai/nội bộ, chuyển tiếp nội bộ và lưu vết lịch sử xử lý (`support.mjs`).
* **Thông báo (`/api/notifications`):** Ghi nhận và hiển thị thông báo cập nhật trạng thái hồ sơ, bổ sung giấy tờ và phản hồi hỗ trợ.
* **Quản trị hệ thống (`/api/admin`):** Quản lý tài khoản, thống kê số lượng hồ sơ theo trạng thái, cập nhật bộ tiêu chí/ngưỡng đánh giá có phiên bản và theo dõi nhật ký thao tác.

### 3.2. Dữ liệu mô phỏng & Kiểm thử hiện có
* **Dữ liệu seed mặc định:** Lần chạy đầu tự động tạo 12 tài khoản demo, 30 hồ sơ vay và 12 phiếu hỗ trợ giả lập (lưu trong `data/housing.sqlite`, có kèm giấy tờ mô phỏng và PDF; hỗ trợ cấu hình qua các biến môi trường `PORT`, `HLC_DATA_DIR`, `HLC_DEMO_PASSWORD`, `HLC_SEED_SAMPLES`).
* **Kiểm thử tự động đã chạy đạt:** 5 bài kiểm thử Node.js (`npm test`) và 1 bài kiểm thử trình duyệt Chromium (`npm run test:browser` với Playwright), sử dụng CSDL tạm không ảnh hưởng dữ liệu demo. Phạm vi gồm: công thức tài chính, kiểm tra quyền sở hữu, tranh chấp tiếp nhận, bổ sung hồ sơ, phát hành PDF, chuyển tiếp nội bộ, khóa phiên, đăng nhập 4 vai trò và tạo bản nháp trên kích thước màn hình di động.

### 3.3. Giới hạn hiện tại (Trung thực kỹ thuật)
* Đây là **prototype chạy cục bộ**, sử dụng SQLite và kiểm soát truy cập tại máy chủ thay cho PostgreSQL/Supabase, RLS và private buckets; **không triển khai nguyên vẹn** schema 32 bảng, ERD và bộ migrations PostgreSQL trong tài liệu gốc.
* Cấu hình ngưỡng đánh giá đã có phiên bản, nhưng **chưa có màn hình** quản lý ma trận quyền, cấu hình loại hồ sơ hay cấu hình checklist theo phiên bản.
* Việc kiểm tra tệp tải lên theo kích thước và định dạng **không thay thế** quy trình quét mã độc nếu triển khai thực tế.
* **Chưa nghiệm thu toàn bộ 48 ca** trong `HousingLoanChecker_Master_Prompt_QHKH.pdf`, chưa kiểm thử tải đồng thời, độ sẵn sàng hoặc tương thích trên các trình duyệt ngoài Chromium.
* **Không kết nối** CIC / Core Banking / VNeID và **không gửi** SMS/email thật.

---

## 4. KIẾN TRÚC & CÔNG NGHỆ THỰC TẾ (TECH STACK)
* **Môi trường chạy & Backend:** Node.js `>= 22.13` (ES Modules `.mjs`), máy chủ HTTP nội bộ trên `127.0.0.1` (`server.mjs`) kết hợp các module nghiệp vụ tách biệt:
  * `server.mjs`: phục vụ giao diện, xác thực, thông báo và quản trị.
  * `applications.mjs`: xử lý luồng hồ sơ và xuất PDF.
  * `finance.mjs`: tính các chỉ số tài chính bằng số thập phân.
  * `support.mjs`: xử lý phiếu hỗ trợ QHKH và chuyển tiếp nội bộ.
  * `seed.mjs`: khởi tạo dữ liệu mẫu.
* **Giao diện (Frontend):** HTML, CSS, JavaScript thuần trong thư mục `public/`, 100% tiếng Việt, hỗ trợ kích thước màn hình di động.
* **Cơ sở dữ liệu:** SQLite cục bộ (`node:sqlite`, file mặc định `data/housing.sqlite`), khởi tạo qua `schema.sql` và các bảng hỗ trợ trong `support.mjs`.
* **Thư viện hỗ trợ:** `decimal.js` (tính toán tài chính chính xác), `pdfkit` & `dejavu-fonts-ttf` (sinh báo cáo PDF tiếng Việt).
* **Kiểm thử:** Node.js Test Runner (`housing.test.mjs`) và Playwright Chromium (`browser.test.mjs`).
* **Các nhóm API chính:** `/api/login`, `/api/me`, `/api/applications`, `/api/support`, `/api/notifications`, `/api/admin`.

*(Ghi chú: Hướng chuyển đổi sang PostgreSQL/Supabase, RLS và lưu trữ tệp tách biệt chỉ mang tính định hướng mở rộng sau giai đoạn bài tập lớn nếu triển khai thực tế).*

---

## 5. KẾ HOẠCH BƯỚC TIẾP THEO
Trên nền bản prototype chạy cục bộ hiện có, nhóm sẽ phối hợp cùng AI triển khai theo thứ tự ưu tiên phù hợp khung thời gian 10 ngày:
1. **Rà soát và đối chiếu nghiệm thu:** Kiểm tra từng luồng nghiệp vụ theo danh sách 48 ca trong `HousingLoanChecker_Master_Prompt_QHKH.pdf` để chốt các hạng mục cần bổ sung hoặc hiệu chỉnh trong phạm vi bài tập lớn.
2. **Hoàn thiện các màn hình quản trị còn thiếu (theo mức độ ưu tiên):** Cân nhắc bổ sung màn hình quản lý ma trận quyền, cấu hình loại hồ sơ và cấu hình checklist theo phiên bản.
3. **Mở rộng kiểm thử & hoàn thiện hồ sơ dự án:** Bổ sung kiểm thử cho các ca biên quan trọng, kiểm tra lại toàn bộ tài liệu phân tích thiết kế (luồng nghiệp vụ, phân quyền, giới hạn hệ thống) phục vụ báo cáo cuối kỳ.

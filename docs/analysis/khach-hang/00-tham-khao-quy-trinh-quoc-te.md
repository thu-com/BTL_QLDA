# THAM KHẢO QUY TRÌNH TIỀN THẨM ĐỊNH VAY MUA NHÀ QUỐC TẾ & ÁNH XẠ VÀO HOUSINGLOANCHECKER (VAI TRÒ KHÁCH HÀNG)

> **Mục đích tài liệu:** Tổng hợp mô hình nghiệp vụ tiền thẩm định hồ sơ vay mua nhà trực tuyến tại các ngân hàng và nền tảng tài chính quốc tế, làm cơ sở thiết kế **Biểu đồ hoạt động** và **Kịch bản ca sử dụng** cho vai trò **Khách hàng** trong hệ thống **HousingLoanChecker**.

---

## 1. Tổng quan quy trình tiền thẩm định ở các nền tảng nước ngoài

Tại thị trường quốc tế (Mỹ, Anh, Úc), giai đoạn tiền thẩm định vay mua nhà thường được gọi là **Mortgage Pre-Qualification / Pre-Approval** (Mỹ, Úc) hoặc **Decision in Principle (DIP) / Agreement in Principle (AIP)** (Anh). Các nền tảng tiêu biểu gồm **HSBC UK (DIP)**, **Rocket Mortgage**, **Better.com**, **Chase / Bank of America / U.S. Bank Digital Mortgage Portal**.

Dù khác nhau về thị trường, hành trình trực tuyến của Khách hàng tại các nền tảng này đều xoay quanh **6 giai đoạn chuẩn**:

| Giai đoạn | Thực hành chuẩn tại các nền tảng quốc tế | Giá trị cho trải nghiệm khách hàng |
|---|---|---|
| **1. Xác thực & Khởi tạo phiên** | Đăng nhập cổng ngân hàng / SSO / xác thực đa yếu tố (MFA), cho phép lưu tiến trình để quay lại làm tiếp. | Đảm bảo bảo mật thông tin tài chính và không mất dữ liệu đang nhập. |
| **2. Chọn mục đích & Loại sản phẩm vay** | Chọn loại hình vay (mua nhà ở, tái tài trợ...) và phân loại bất động sản (đã xác định tài sản / nhà dự án / nhà hiện hữu). | Tự động sinh bộ biểu mẫu và danh mục giấy tờ (dynamic checklist) phù hợp từng loại hồ sơ. |
| **3. Nhập nhu cầu vay & thông tin tài sản bảo đảm** | Khai báo giá mua, số tiền vay dự kiến, vốn tự có, thời hạn vay, loại tài sản, địa chỉ, diện tích, giá trị ước tính/hợp đồng. | Là cơ sở tính tỷ lệ vay trên giá trị tài sản (**LTV**) và tỷ lệ vốn tự có (**Equity Ratio**). |
| **4. Kê khai năng lực tài chính & Tải chứng từ** | Nhập nguồn thu nhập (lương, kinh doanh, nguồn khác), chi phí sinh hoạt, dư nợ hiện tại, nghĩa vụ trả nợ; tải giấy tờ chứng minh (hoặc liên kết Open Banking/Payroll). | Hệ thống tính toán tự động **EMI**, **DTI**, dòng tiền còn lại và cho kết quả tiền thẩm định sơ bộ gần như tức thì. |
| **5. Theo dõi tiến độ, Bổ sung & Nhận kết quả** | Dashboard theo dõi trạng thái từng chặng (*Submitted → Under Review → Action Required → Completed*), cảnh báo tức thì khi cần bổ sung giấy tờ và cho tải thư/báo cáo tiền thẩm định PDF. | Giảm lo lắng của người vay, rút ngắn thời gian bổ sung hồ sơ qua cơ chế sửa đúng mục bị yêu cầu. |
| **6. Hỏi đáp & Hỗ trợ chuyên viên** | Kênh gửi câu hỏi gắn trực tiếp với hồ sơ vay, nhận phản hồi từ chuyên viên quan hệ khách hàng/tư vấn khoản vay ngay trong cổng. | Tập trung toàn bộ trao đổi và lưu vết lịch sử hỗ trợ cùng hồ sơ. |

---

## 2. Ánh xạ chuẩn quốc tế vào 10 chức năng vai trò Khách hàng của HousingLoanChecker

Dựa trên sơ đồ phân rã chức năng của nhóm và mã nguồn hiện tại (`server.mjs`, `applications.mjs`, `finance.mjs`, `support.mjs`, `schema.sql`), quy trình quốc tế được ánh xạ và điều chỉnh thực tế như sau:

| Nhóm chức năng (Sơ đồ nhóm) | Chức năng lá (Khách hàng) | Kế thừa từ chuẩn quốc tế | Thực tế triển khai trong HousingLoanChecker & Giới hạn trung thực |
|---|---|---|---|
| **Đăng nhập** | 1. Đăng nhập qua ngân hàng<br>2. Đăng xuất | Đăng nhập tập trung theo phiên bảo mật, lưu tiến độ hồ sơ, giới hạn thử sai mật khẩu. | Mã nguồn hiện tại dùng xác thực cục bộ (`POST /api/login`, `POST /api/logout`), cookie phiên `HttpOnly` (`SameSite=Strict`, hiệu lực 8 giờ), khóa tạm thời sau 20 lần sai/phút. **Chưa kết nối** SSO Core Banking / Open Banking / VNeID thật (mô phỏng qua tài khoản ngân hàng cấp sẵn `customer01`–`customer06`). |
| **Lập hồ sơ vay** | 3. Chọn loại hồ sơ<br>4. Nhập thông tin khoản vay<br>5. Nhập thông tin tài sản bảo đảm<br>6. Nhập thông tin năng lực tài chính | Biểu mẫu nhiều bước lưu nháp (`DRAFT`), sinh checklist giấy tờ động theo loại nhà & nguồn thu nhập, kiểm tra dữ liệu đầu vào chặt chẽ, tính tự động `EMI`, `DTI`, `LTV`, `Equity`, `Cashflow`. | Hỗ trợ 2 loại hồ sơ: **Nhà đã có sổ (`HOUSE_CERTIFICATE`)** và **Nhà mua từ chủ đầu tư (`HOUSE_DEVELOPER`)**. Tính chỉ số tài chính chính xác bằng `decimal.js` (`finance.mjs`), kiểm tra tệp tải lên PDF/PNG/JPEG tối đa 10 MB theo chữ ký nhị phân (magic bytes). **Không** có OCR tự động, **không** kéo dữ liệu CIC/Open Banking tự động và **không** quét mã độc. |
| **Theo dõi hồ sơ** | 7. Theo dõi tình trạng hồ sơ<br>8. Xem thông báo | Thanh tiến trình trạng thái minh bạch, lịch sử thay đổi, cơ chế bổ sung đúng mục bị yêu cầu (`SUPPLEMENT_REQUIRED`), tải báo cáo tiền thẩm định PDF, danh sách thông báo có đánh dấu đã đọc. | Theo dõi đủ vòng đời trạng thái (`DRAFT` → `VALIDATION_REQUIRED` → `PENDING_ASSESSMENT` → `ASSESSING` → `PRECHECK_PASSED/FAILED/INCOMPLETE` → `PENDING_REVIEW` → `UNDER_REVIEW` → `SUPPLEMENT_REQUIRED` → `RESUBMITTED` → `PENDING_REPORT` → `COMPLETED`). Thông báo hiển thị trong hệ thống (`/api/notifications`), **không** gửi SMS/Email thật. |
| **Hỏi đáp** | 9. Gửi câu hỏi<br>10. Xem phản hồi | Tạo phiếu yêu cầu hỗ trợ gắn hoặc không gắn mã hồ sơ, chọn danh mục câu hỏi, xem luồng phản hồi công khai từ chuyên viên và trao đổi tiếp. | Xử lý qua `/api/support` (`support.mjs`) với 8 danh mục câu hỏi, chống gửi trùng (`request_id`), ẩn hoàn toàn ghi chú/chuyển tiếp nội bộ (`INTERNAL`) khỏi khách hàng (trạng thái `FORWARDED` hiển thị với khách hàng là đang xử lý `IN_PROGRESS`). |

---

## 3. Lưu ý phạm vi sử dụng tài liệu
- Toàn bộ quy trình và kịch bản dưới đây phục vụ nghiệp vụ **tiền thẩm định hồ sơ vay mua nhà** (đưa ra đánh giá sơ bộ về khả năng đáp ứng điều kiện vay), **không thay thế** quy trình phê duyệt tín dụng chính thức hoặc giải ngân của ngân hàng.
- Các bước nghiệp vụ và ca biên được viết sát với thực tế vận hành của bản prototype cục bộ HousingLoanChecker, đảm bảo tính trung thực kỹ thuật cho báo cáo môn học.

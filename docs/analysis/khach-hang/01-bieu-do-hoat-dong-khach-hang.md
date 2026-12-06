# BIỂU ĐỒ HOẠT ĐỘNG — VAI TRÒ KHÁCH HÀNG (HOUSINGLOANCHECKER)

> **Quy ước trình bày:** Mỗi chức năng lá trong sơ đồ phân rã chức năng vai trò **Khách hàng** (4 nhóm — 10 chức năng) được mô tả bằng bảng hoạt động gồm 3 cột: **STT**, **Người thực hiện**, **Công việc thực hiện**, thể hiện rõ rẽ nhánh điều kiện, vòng lặp nhập lại khi lỗi và điểm kết thúc quy trình.
> **Quy ước trình bày:** Thiết kế theo phong cách đặc tả quy trình chuẩn (học theo mẫu `pttklt_sample`): mỗi bảng gồm 3 cột **STT | Người thực hiện | Công việc thực hiện**, diễn đạt ngắn gọn bằng gạch đầu dòng `-`, rẽ nhánh điều kiện rõ ràng bằng ký hiệu `→ HĐx`, thuần tiếng Việt nghiệp vụ.

---

## NHÓM 1: ĐĂNG NHẬP

### Bảng 1: Biểu đồ hoạt động — Đăng nhập qua ngân hàng (`HĐ-KH-01`)

| STT | Người thực hiện | Công việc thực hiện |
|---|---|---|
| HĐ1 | Khách hàng | Truy cập trang chủ hệ thống tiền thẩm định HousingLoanChecker |
| HĐ2 | Hệ thống | Kiểm tra phiên đăng nhập hiện tại<br>- Nếu đã có phiên hợp lệ còn hiệu lực: chuyển sang HĐ9<br>- Nếu chưa đăng nhập hoặc phiên đã hết hạn: chuyển sang HĐ3 |
| HĐ3 | Hệ thống | Hiển thị giao diện Đăng nhập (tài khoản ngân hàng cấp/mô phỏng) |
| HĐ4 | Khách hàng | Nhập tên đăng nhập, mật khẩu (hoặc chọn tài khoản ngân hàng mô phỏng trên môi trường thử nghiệm) và chọn nút Đăng nhập |
| HĐ5 | Hệ thống | Kiểm tra giới hạn số lần đăng nhập sai từ địa chỉ truy cập<br>- Nếu vượt quá 20 lần/phút: chuyển sang HĐ6<br>- Nếu trong giới hạn cho phép: chuyển sang HĐ7 |
| HĐ6 | Hệ thống | Thông báo tạm khóa yêu cầu do thử đăng nhập quá nhiều và yêu cầu thử lại sau 1 phút. Kết thúc quy trình |
| HĐ7 | Hệ thống | Kiểm tra định dạng tài khoản, đối chiếu mật khẩu đã băm (`scrypt`) và trạng thái hoạt động của tài khoản<br>- Nếu sai thông tin đăng nhập hoặc tài khoản đang bị khóa: chuyển sang HĐ8<br>- Nếu thông tin hợp lệ và tài khoản đang hoạt động: chuyển sang HĐ9 |
| HĐ8 | Hệ thống | Tăng bộ đếm đăng nhập sai, ghi nhật ký kiểm toán (`LOGIN_FAILED`), thông báo lỗi "Tên đăng nhập hoặc mật khẩu không đúng" và yêu cầu nhập lại, quay về HĐ4 |
| HĐ9 | Hệ thống | Khởi tạo phiên đăng nhập mới (`sessions`, thời hạn 8 giờ), cấp cookie phiên bảo mật (`HttpOnly`, `SameSite=Strict`), ghi nhật ký (`LOGIN`) và điều hướng đến màn hình làm việc của Khách hàng. Kết thúc quy trình |
| HĐ1 | Khách hàng | - Truy cập hệ thống HousingLoanChecker |
| HĐ2 | Hệ thống | - Hiển thị giao diện Đăng nhập |
| HĐ3 | Khách hàng | - Nhập thông tin tài khoản ngân hàng (tên đăng nhập, mật khẩu) và nhấn nút "Đăng nhập" |
| HĐ4 | Hệ thống | Kiểm tra số lần đăng nhập sai và tính hợp lệ của thông tin tài khoản<br>- Nếu vượt quá giới hạn thử sai → HĐ5<br>- Nếu sai thông tin hoặc tài khoản bị khóa → HĐ6<br>- Nếu thông tin hợp lệ → HĐ7 |
| HĐ5 | Hệ thống | - Thông báo tạm khóa yêu cầu đăng nhập và yêu cầu thử lại sau ít phút. Kết thúc quy trình |
| HĐ6 | Hệ thống | - Thông báo tên đăng nhập hoặc mật khẩu không đúng và yêu cầu nhập lại → HĐ3 |
| HĐ7 | Hệ thống | - Khởi tạo phiên làm việc mới, ghi nhận lịch sử đăng nhập và hiển thị giao diện chính của Khách hàng. Kết thúc quy trình |

---

### Bảng 2: Biểu đồ hoạt động — Đăng xuất (`HĐ-KH-02`)

| STT | Người thực hiện | Công việc thực hiện |
|---|---|---|
| HĐ1 | Khách hàng | Chọn chức năng Đăng xuất trên thanh điều hướng của hệ thống |
| HĐ2 | Hệ thống | Tiếp nhận yêu cầu đăng xuất (`POST /api/logout`) và kiểm tra phiên hiện tại<br>- Nếu có phiên đang tồn tại trong cơ sở dữ liệu: chuyển sang HĐ3<br>- Nếu phiên đã hết hạn hoặc không tồn tại: chuyển sang HĐ4 |
| HĐ3 | Hệ thống | Xóa bản ghi phiên làm việc khỏi bảng `sessions` và ghi nhật ký kiểm toán (`LOGOUT`) |
| HĐ4 | Hệ thống | Xóa cookie phiên `hlc_session` trên trình duyệt (`Max-Age=0`) |
| HĐ5 | Hệ thống | Chuyển hướng Khách hàng về màn hình Đăng nhập và hiển thị thông báo đã đăng xuất thành công. Kết thúc quy trình |
| HĐ1 | Khách hàng | - Chọn chức năng "Đăng xuất" trên thanh điều hướng |
| HĐ2 | Hệ thống | Kiểm tra phiên đăng nhập hiện tại<br>- Nếu phiên vẫn còn hiệu lực → HĐ3<br>- Nếu phiên đã hết hạn → HĐ4 |
| HĐ3 | Hệ thống | - Hủy phiên làm việc hiện tại và ghi nhận lịch sử đăng xuất |
| HĐ4 | Hệ thống | - Xóa trạng thái đăng nhập trên trình duyệt và chuyển về giao diện Đăng nhập. Kết thúc quy trình |

---

## NHÓM 2: LẬP HỒ SƠ VAY

### Bảng 3: Biểu đồ hoạt động — Chọn loại hồ sơ (`HĐ-KH-03`)

| STT | Người thực hiện | Công việc thực hiện |
|---|---|---|
| HĐ1 | Khách hàng | Truy cập màn hình Quản lý hồ sơ vay và chọn chức năng Tạo hồ sơ mới |
| HĐ2 | Hệ thống | Kiểm tra phiên đăng nhập và quyền vai trò `CUSTOMER`<br>- Nếu phiên hết hạn hoặc không đúng vai trò: chuyển sang HĐ3<br>- Nếu hợp lệ: chuyển sang HĐ4 |
| HĐ3 | Hệ thống | Thông báo lỗi xác thực/phân quyền và điều hướng về trang Đăng nhập. Kết thúc quy trình |
| HĐ4 | Hệ thống | Hiển thị màn hình chọn loại hồ sơ vay mua nhà gồm 2 nhóm: **Nhà đã có Giấy chứng nhận (`HOUSE_CERTIFICATE`)** và **Nhà mua từ Chủ đầu tư (`HOUSE_DEVELOPER`)** kèm mô tả danh mục giấy tờ tương ứng |
| HĐ5 | Khách hàng | Chọn loại hồ sơ phù hợp với tài sản dự định mua và xác nhận khởi tạo hồ sơ |
| HĐ6 | Hệ thống | Kiểm tra tính hợp lệ của loại hồ sơ được chọn<br>- Nếu loại hồ sơ không hợp lệ hoặc để trống: chuyển sang HĐ7<br>- Nếu hợp lệ: chuyển sang HĐ8 |
| HĐ7 | Hệ thống | Thông báo lỗi "Loại hồ sơ không hợp lệ" và yêu cầu chọn lại, quay về HĐ5 |
| HĐ8 | Hệ thống | Khởi tạo hồ sơ mới ở trạng thái bản nháp (`DRAFT`, phiên bản `version = 1`), tự động sinh mã hồ sơ (`HLC-YYYYMM-XXXXXX`), điền sẵn họ tên khách hàng, ghi lịch sử trạng thái và nhật ký kiểm toán (`CREATE_APPLICATION`) |
| HĐ9 | Hệ thống | Sinh cấu trúc biểu mẫu và danh mục giấy tờ (checklist) tương ứng với loại hồ sơ đã chọn, sau đó mở màn hình nhập thông tin chi tiết hồ sơ (Thông tin cá nhân, Khoản vay, Tài sản bảo đảm, Năng lực tài chính). Kết thúc quy trình |
| HĐ1 | Khách hàng | - Đăng nhập hệ thống và chọn chức năng "Tạo hồ sơ mới" |
| HĐ2 | Hệ thống | - Hiển thị giao diện chọn loại hồ sơ vay mua nhà:<br>  + Nhà có Giấy chứng nhận quyền sử dụng đất<br>  + Nhà theo hợp đồng mua bán với chủ đầu tư |
| HĐ3 | Khách hàng | - Lựa chọn loại hồ sơ phù hợp với tài sản dự kiến mua và xác nhận khởi tạo |
| HĐ4 | Hệ thống | Kiểm tra loại hồ sơ đã chọn<br>- Nếu chưa chọn hoặc không hợp lệ → HĐ5<br>- Nếu hợp lệ → HĐ6 |
| HĐ5 | Hệ thống | - Thông báo yêu cầu chọn loại hồ sơ hợp lệ → HĐ3 |
| HĐ6 | Hệ thống | - Khởi tạo hồ sơ vay ở trạng thái bản nháp, cấp mã hồ sơ và hiển thị các nhóm thông tin, danh mục giấy tờ cần cung cấp tương ứng. Kết thúc quy trình |

---

### Bảng 4: Biểu đồ hoạt động — Nhập thông tin khoản vay (`HĐ-KH-04`)

| STT | Người thực hiện | Công việc thực hiện |
|---|---|---|
| HĐ1 | Khách hàng | Mở hồ sơ đang ở trạng thái `DRAFT`, `VALIDATION_REQUIRED` (hoặc `SUPPLEMENT_REQUIRED` nếu được yêu cầu sửa mục khoản vay) và chọn bước **Thông tin khoản vay** |
| HĐ2 | Hệ thống | Kiểm tra quyền sở hữu hồ sơ và trạng thái cho phép chỉnh sửa<br>- Nếu không phải chủ hồ sơ hoặc trạng thái không cho phép sửa: chuyển sang HĐ3<br>- Nếu hợp lệ: chuyển sang HĐ4 |
| HĐ3 | Hệ thống | Thông báo không tìm thấy hồ sơ hoặc không thể chỉnh sửa ở trạng thái hiện tại. Kết thúc quy trình |
| HĐ4 | Hệ thống | Hiển thị biểu mẫu Thông tin khoản vay gồm: giá mua nhà (`price`), số tiền đề nghị vay (`amount`), vốn tự có (`equity`), thời hạn vay theo tháng (`months`), mục đích vay (`purpose`) và phương thức trả nợ (`method`: trả góp đều `EMI`) cùng dữ liệu đã lưu trước đó (nếu có) |
| HĐ5 | Khách hàng | Nhập hoặc chỉnh sửa các trường thông tin khoản vay (kèm các thông tin cá nhân cơ bản nếu chưa hoàn tất) và chọn **Lưu** |
| HĐ6 | Hệ thống | Kiểm tra xung đột phiên bản (`version`), định dạng số dương, giới hạn thời hạn vay (tối đa 1.200 tháng), phương thức trả nợ và ràng buộc nghiệp vụ (số tiền vay và vốn tự có không vượt quá giá mua nhà)<br>- Nếu phiên bản hồ sơ đã cũ do thay đổi ở phiên khác: chuyển sang HĐ7<br>- Nếu dữ liệu sai định dạng hoặc vi phạm ràng buộc: chuyển sang HĐ8<br>- Nếu dữ liệu hợp lệ: chuyển sang HĐ9 |
| HĐ7 | Hệ thống | Thông báo "Hồ sơ đã thay đổi. Hãy tải lại trước khi lưu" và yêu cầu tải lại dữ liệu mới nhất, quay về HĐ4 |
| HĐ8 | Hệ thống | Thông báo chi tiết lỗi tại trường nhập không hợp lệ và yêu cầu chỉnh sửa lại, quay về HĐ5 |
| HĐ9 | Hệ thống | Lưu dữ liệu vào trường `loan` của bảng `applications`, tăng số phiên bản (`version + 1`), cập nhật thời gian sửa đổi (`updated_at`), ghi nhật ký (`UPDATE_APPLICATION`) và hiển thị ước tính nhanh chỉ số cơ bản (tỷ lệ vốn tự có, số tiền vay). Kết thúc quy trình |
| HĐ1 | Khách hàng | - Mở hồ sơ vay cần khai báo và chọn mục "Thông tin khoản vay" |
| HĐ2 | Hệ thống | - Kiểm tra quyền truy cập và trạng thái cho phép chỉnh sửa của hồ sơ<br>- Nếu không hợp lệ → HĐ3<br>- Nếu hợp lệ → HĐ4 |
| HĐ3 | Hệ thống | - Thông báo không thể chỉnh sửa hồ sơ ở trạng thái hiện tại. Kết thúc quy trình |
| HĐ4 | Hệ thống | - Hiển thị biểu mẫu thông tin khoản vay (giá mua nhà, số tiền đề nghị vay, vốn tự có, thời hạn vay, mục đích vay, phương thức trả nợ) cùng thông tin cá nhân cơ bản |
| HĐ5 | Khách hàng | - Nhập hoặc điều chỉnh thông tin khoản vay và nhấn nút "Lưu" |
| HĐ6 | Hệ thống | Kiểm tra tính hợp lệ và logic dữ liệu (số tiền dương, thời hạn hợp lệ, số tiền vay và vốn tự có không vượt giá mua nhà, không xung đột phiên bản)<br>- Nếu hồ sơ đã thay đổi ở phiên khác → HĐ7<br>- Nếu dữ liệu chưa hợp lệ → HĐ8<br>- Nếu dữ liệu hợp lệ → HĐ9 |
| HĐ7 | Hệ thống | - Thông báo hồ sơ đã có thay đổi và yêu cầu tải lại dữ liệu mới nhất → HĐ4 |
| HĐ8 | Hệ thống | - Thông báo chi tiết các trường dữ liệu chưa hợp lệ và yêu cầu chỉnh sửa lại → HĐ5 |
| HĐ9 | Hệ thống | - Lưu thông tin khoản vay vào hồ sơ, cập nhật phiên bản hồ sơ và hiển thị thông báo lưu thành công. Kết thúc quy trình |

---

### Bảng 5: Biểu đồ hoạt động — Nhập thông tin tài sản bảo đảm (`HĐ-KH-05`)

| STT | Người thực hiện | Công việc thực hiện |
|---|---|---|
| HĐ1 | Khách hàng | Mở hồ sơ hợp lệ (trạng thái `DRAFT`, `VALIDATION_REQUIRED` hoặc `SUPPLEMENT_REQUIRED` có mục tài sản) và chọn bước **Thông tin tài sản bảo đảm** |
| HĐ2 | Hệ thống | Kiểm tra quyền sở hữu hồ sơ, loại hồ sơ (`HOUSE_CERTIFICATE` hoặc `HOUSE_DEVELOPER`) và trạng thái cho phép chỉnh sửa<br>- Nếu không hợp lệ: chuyển sang HĐ3<br>- Nếu hợp lệ: chuyển sang HĐ4 |
| HĐ3 | Hệ thống | Thông báo lỗi quyền truy cập hoặc trạng thái hồ sơ không cho phép chỉnh sửa. Kết thúc quy trình |
| HĐ4 | Hệ thống | Hiển thị biểu mẫu Thông tin tài sản bảo đảm phù hợp loại hồ sơ:<br>- Thông tin chung: loại bất động sản, tên/mô tả tài sản, địa chỉ, diện tích, giá trị ước tính, quyền sở hữu, tình trạng pháp lý.<br>- Nếu là `HOUSE_CERTIFICATE`: bổ sung số giấy chứng nhận, số thửa đất, thông tin hợp đồng chuyển nhượng và mục tải giấy tờ (`LAND_CERTIFICATE`, `TRANSFER_CONTRACT`).<br>- Nếu là `HOUSE_DEVELOPER`: bổ sung tên dự án, chủ đầu tư, mã căn, hợp đồng mua bán, giá trị hợp đồng, số tiền đã thanh toán, tiến độ đóng tiền và mục tải giấy tờ (`SALE_CONTRACT`, `PAYMENT_NOTICE`, `PAYMENT_RECEIPT`). |
| HĐ5 | Khách hàng | Nhập thông tin tài sản bảo đảm, tải tệp giấy tờ pháp lý liên quan (nếu có) và chọn **Lưu** |
| HĐ6 | Hệ thống | Kiểm tra phiên bản hồ sơ (`version`), quyền được sửa các trường thuộc loại hồ sơ, định dạng số dương (diện tích, giá trị tài sản, giá trị hợp đồng), ràng buộc số tiền đã trả không vượt quá giá trị hợp đồng, và kiểm tra tệp tải lên (định dạng PDF/PNG/JPEG đúng chữ ký nhị phân, dung lượng ≤ 10 MB)<br>- Nếu dữ liệu hoặc tệp tải lên không hợp lệ: chuyển sang HĐ7<br>- Nếu hợp lệ: chuyển sang HĐ8 |
| HĐ7 | Hệ thống | Hiển thị thông báo lỗi cụ thể (sai định dạng trường, số tiền đã trả vượt giá trị hợp đồng, hoặc tệp sai định dạng/quá 10 MB) và yêu cầu nhập/tải lại, quay về HĐ5 |
| HĐ8 | Hệ thống | Lưu dữ liệu vào trường `property` của bảng `applications`; nếu có tệp mới thì lưu vào bảng `documents` (tính mã băm `SHA-256`, chuyển bản cũ sang `SUPERSEDED` nếu tải đè), tăng `version`, ghi nhật ký (`UPDATE_APPLICATION` / `UPLOAD_DOCUMENT`) |
| HĐ9 | Hệ thống | Cập nhật lại danh sách tài liệu đã nộp và thông báo lưu thông tin tài sản bảo đảm thành công. Kết thúc quy trình |
| HĐ1 | Khách hàng | - Mở hồ sơ vay và chọn mục "Thông tin tài sản bảo đảm" |
| HĐ2 | Hệ thống | - Hiển thị biểu mẫu thông tin tài sản phù hợp với loại hồ sơ đã chọn:<br>  + Nhà có Giấy chứng nhận: loại tài sản, địa chỉ, diện tích, giá trị ước tính, số giấy chứng nhận, số thửa đất, hợp đồng chuyển nhượng<br>  + Nhà mua từ chủ đầu tư: tên dự án, chủ đầu tư, mã căn, hợp đồng mua bán, giá trị hợp đồng, số tiền đã thanh toán, tiến độ đóng tiền |
| HĐ3 | Khách hàng | - Nhập thông tin tài sản bảo đảm, tải lên giấy tờ pháp lý liên quan và nhấn nút "Lưu" |
| HĐ4 | Hệ thống | Kiểm tra tính hợp lệ của dữ liệu và tệp đính kèm (số tiền đã trả không vượt giá trị hợp đồng; tệp đúng định dạng PDF/PNG/JPEG và dung lượng tối đa 10 MB)<br>- Nếu dữ liệu hoặc tệp không hợp lệ → HĐ5<br>- Nếu hợp lệ → HĐ6 |
| HĐ5 | Hệ thống | - Thông báo lỗi chi tiết tại trường thông tin hoặc tệp tải lên và yêu cầu điều chỉnh lại → HĐ3 |
| HĐ6 | Hệ thống | - Lưu thông tin tài sản bảo đảm và tệp giấy tờ vào hồ sơ, cập nhật danh mục giấy tờ đã nộp và thông báo lưu thành công. Kết thúc quy trình |

---

### Bảng 6: Biểu đồ hoạt động — Nhập thông tin năng lực tài chính (`HĐ-KH-06`)

| STT | Người thực hiện | Công việc thực hiện |
|---|---|---|
| HĐ1 | Khách hàng | Mở hồ sơ hợp lệ (trạng thái `DRAFT`, `VALIDATION_REQUIRED` hoặc `SUPPLEMENT_REQUIRED` có mục tài chính) và chọn bước **Thông tin năng lực tài chính** |
| HĐ2 | Hệ thống | Kiểm tra quyền sở hữu hồ sơ và trạng thái cho phép chỉnh sửa<br>- Nếu không hợp lệ: chuyển sang HĐ3<br>- Nếu hợp lệ: chuyển sang HĐ4 |
| HĐ3 | Hệ thống | Thông báo lỗi quyền truy cập hoặc trạng thái không cho phép chỉnh sửa. Kết thúc quy trình |
| HĐ4 | Hệ thống | Hiển thị biểu mẫu Thông tin năng lực tài chính gồm: nguồn thu nhập chính (`SALARY`, `BUSINESS_OWNER`, `HOUSEHOLD_BUSINESS`, `RENTAL`, `MIXED`, `OTHER`), thu nhập chính hàng tháng, thu nhập khác, chi phí sinh hoạt, số dư tiết kiệm/tài sản lỏng, dư nợ/nghĩa vụ trả nợ hiện tại, thâm niên công tác, nguồn vốn tự có và danh mục chứng từ tài chính động theo nguồn thu nhập |
| HĐ5 | Khách hàng | Chọn nguồn thu nhập, nhập các chỉ số tài chính, tải tệp chứng từ chứng minh tương ứng (Hợp đồng lao động, Sao kê lương, Đăng ký kinh doanh, Báo cáo tài chính, Chứng từ thuế, Chứng từ vốn tự có...) và chọn **Lưu** (hoặc **Nộp kiểm tra tiền thẩm định sơ bộ**) |
| HĐ6 | Hệ thống | Kiểm tra phiên bản hồ sơ (`version`), giá trị số hợp lệ, định dạng & dung lượng tệp chứng từ (PDF/PNG/JPEG, ≤ 10 MB)<br>- Nếu dữ liệu hoặc tệp không hợp lệ: chuyển sang HĐ7<br>- Nếu hợp lệ: chuyển sang HĐ8 |
| HĐ7 | Hệ thống | Thông báo lỗi cụ thể tại trường/tệp không hợp lệ và yêu cầu chỉnh sửa lại, quay về HĐ5 |
| HĐ8 | Hệ thống | Lưu thông tin tài chính vào trường `finance`, lưu tệp chứng từ vào bảng `documents`, cập nhật danh mục checklist động và tăng `version` |
| HĐ9 | Khách hàng | Lựa chọn thao tác tiếp theo<br>- Nếu chỉ lưu bản nháp để bổ sung sau: chuyển sang HĐ14<br>- Nếu chọn **Nộp hồ sơ kiểm tra tiền thẩm định sơ bộ**: chuyển sang HĐ10 |
| HĐ10 | Hệ thống | Thực hiện kiểm tra tính đầy đủ toàn hồ sơ (cá nhân, khoản vay, tài sản bảo đảm, tài chính và toàn bộ giấy tờ bắt buộc theo checklist)<br>- Nếu còn thiếu trường bắt buộc, thiếu giấy tờ hoặc sai logic ngày/CCCD/giá trị: chuyển sang HĐ11<br>- Nếu hồ sơ đầy đủ và hợp lệ: chuyển sang HĐ12 |
| HĐ11 | Hệ thống | Chuyển trạng thái hồ sơ sang `VALIDATION_REQUIRED`, liệt kê danh sách các trường/giấy tờ còn thiếu hoặc sai để Khách hàng hoàn thiện, quay về HĐ5 |
| HĐ12 | Hệ thống | Chuyển trạng thái qua `PENDING_ASSESSMENT` → `ASSESSING`, đóng băng bản chụp hồ sơ bất biến (`snapshots`), chạy bộ máy tính toán tài chính (`finance.mjs`) theo bộ tiêu chí hiện hành (tính `EMI`, `DTI`, `LTV`, tỷ lệ vốn tự có, dòng tiền còn lại) và lưu kết quả (`prechecks`) |
| HĐ13 | Hệ thống | Cập nhật trạng thái sơ bộ (`PRECHECK_PASSED`, `PRECHECK_FAILED` hoặc `PRECHECK_INCOMPLETE`), tạo thông báo "Đã có kết quả sơ bộ" và hiển thị kết quả tiền thẩm định sơ bộ (cho phép chọn **Gửi thẩm định viên** nếu đạt, hoặc **Chỉnh sửa lại** nếu chưa đạt/thiếu dữ liệu) |
| HĐ14 | Hệ thống | Hiển thị xác nhận đã lưu/xử lý thành công trạng thái mới nhất của hồ sơ. Kết thúc quy trình |
| HĐ1 | Khách hàng | - Mở hồ sơ vay và chọn mục "Thông tin năng lực tài chính" |
| HĐ2 | Hệ thống | - Hiển thị biểu mẫu kê khai tài chính (nguồn thu nhập chính, thu nhập hàng tháng, thu nhập khác, chi phí sinh hoạt, số dư tiết kiệm, dư nợ hiện tại, nghĩa vụ tài chính, thâm niên, nguồn vốn tự có) và danh mục chứng từ tương ứng |
| HĐ3 | Khách hàng | - Chọn nguồn thu nhập, nhập các thông tin tài chính và tải lên chứng từ chứng minh |
| HĐ4 | Khách hàng | - Lựa chọn thao tác:<br>  + Lưu bản nháp → HĐ5<br>  + Nộp kiểm tra tiền thẩm định sơ bộ → HĐ6 |
| HĐ5 | Hệ thống | - Kiểm tra định dạng dữ liệu/tệp, lưu thông tin tài chính vào bản nháp và thông báo đã lưu thành công. Kết thúc quy trình |
| HĐ6 | Hệ thống | Kiểm tra tính đầy đủ và hợp lệ của toàn bộ hồ sơ (thông tin cá nhân, khoản vay, tài sản, tài chính và giấy tờ bắt buộc)<br>- Nếu còn thiếu hoặc chưa hợp lệ → HĐ7<br>- Nếu đầy đủ và hợp lệ → HĐ8 |
| HĐ7 | Hệ thống | - Thông báo danh sách các trường hoặc giấy tờ còn thiếu/chưa hợp lệ và yêu cầu hoàn thiện → HĐ3 |
| HĐ8 | Hệ thống | - Lưu bản chụp hồ sơ, tự động tính toán các chỉ số tài chính (khoản trả nợ hàng tháng, tỷ lệ nợ trên thu nhập, tỷ lệ vay trên giá trị tài sản, tỷ lệ vốn tự có, dòng tiền còn lại) và đối chiếu với bộ tiêu chí hiện hành |
| HĐ9 | Hệ thống | - Cập nhật trạng thái kết quả sơ bộ (đạt tiêu chí sơ bộ / chưa đạt / thiếu dữ liệu), gửi thông báo và hiển thị bảng kết quả cho Khách hàng. Kết thúc quy trình |

---

## NHÓM 3: THEO DÕI HỒ SƠ

### Bảng 7: Biểu đồ hoạt động — Theo dõi tình trạng hồ sơ (`HĐ-KH-07`)

| STT | Người thực hiện | Công việc thực hiện |
|---|---|---|
| HĐ1 | Khách hàng | Truy cập mục **Hồ sơ của tôi** trên hệ thống |
| HĐ2 | Hệ thống | Kiểm tra phiên đăng nhập và truy vấn danh sách hồ sơ thuộc quyền sở hữu của Khách hàng (`customer_id`), sắp xếp theo thời gian cập nhật mới nhất<br>- Nếu chưa có hồ sơ nào: chuyển sang HĐ3<br>- Nếu có ít nhất 1 hồ sơ: chuyển sang HĐ4 |
| HĐ3 | Hệ thống | Hiển thị trạng thái danh sách trống kèm gợi ý tạo hồ sơ vay mới. Kết thúc quy trình |
| HĐ4 | Hệ thống | Hiển thị danh sách hồ sơ gồm mã hồ sơ (`HLC-...`), loại hồ sơ, số tiền vay, thời hạn vay, trạng thái hiện tại và thời điểm cập nhật |
| HĐ5 | Khách hàng | Chọn một hồ sơ cần xem chi tiết |
| HĐ6 | Hệ thống | Kiểm tra quyền sở hữu hồ sơ và tải chi tiết gồm: thông tin đã kê khai, danh sách giấy tờ, tiến trình lịch sử trạng thái (`application_history`), kết quả kiểm tra sơ bộ (`precheck`), yêu cầu bổ sung (nếu có) và báo cáo PDF (nếu đã phát hành) |
| HĐ7 | Hệ thống | Xác định thao tác khả dụng theo trạng thái hiện tại của hồ sơ<br>- Nếu trạng thái là `PRECHECK_PASSED` và Khách hàng chọn **Gửi chuyển thẩm định**: chuyển sang HĐ8<br>- Nếu trạng thái là `SUPPLEMENT_REQUIRED` và Khách hàng chọn **Bổ sung hồ sơ**: chuyển sang HĐ9<br>- Nếu trạng thái là `COMPLETED` và Khách hàng chọn **Tải báo cáo PDF**: chuyển sang HĐ12<br>- Nếu Khách hàng chỉ xem tiến độ/lịch sử: chuyển sang HĐ13 |
| HĐ8 | Hệ thống | Chuyển trạng thái hồ sơ sang `PENDING_REVIEW` (vào hàng đợi tiếp nhận của Nhân viên thẩm định), ghi lịch sử trạng thái và thông báo gửi hồ sơ thành công, chuyển sang HĐ13 |
| HĐ9 | Khách hàng | Xem rõ danh sách các mục/giấy tờ được yêu cầu bổ sung và ghi chú từ Nhân viên thẩm định; chỉ chỉnh sửa các trường hoặc tải mới các giấy tờ thuộc danh sách yêu cầu rồi chọn **Nộp bổ sung** |
| HĐ10 | Hệ thống | Kiểm tra toàn bộ mục yêu cầu bổ sung đã thực sự được cập nhật/tải tệp mới và hợp lệ chưa<br>- Nếu còn mục chưa sửa hoặc dữ liệu không hợp lệ: chuyển sang HĐ11<br>- Nếu đầy đủ và hợp lệ: tạo bản chụp mới (`snapshots`), cập nhật yêu cầu bổ sung sang `SUBMITTED`, chuyển hồ sơ sang `RESUBMITTED` và gửi thông báo đến Nhân viên thẩm định phụ trách, chuyển sang HĐ13 |
| HĐ11 | Hệ thống | Thông báo chi tiết các mục/tài liệu chưa được bổ sung và yêu cầu hoàn thiện lại, quay về HĐ9 |
| HĐ12 | Hệ thống | Kiểm tra sự tồn tại của tệp báo cáo trong bảng `reports` và trả về tệp PDF (`HLC-RPT-YYYYMM-XXXXXX.pdf`) để Khách hàng tải về |
| HĐ13 | Hệ thống | Hiển thị thông tin chi tiết và trạng thái mới nhất của hồ sơ. Kết thúc quy trình |
| HĐ1 | Khách hàng | - Truy cập mục "Hồ sơ của tôi" trên hệ thống |
| HĐ2 | Hệ thống | Kiểm tra danh sách hồ sơ của Khách hàng<br>- Nếu chưa có hồ sơ nào → HĐ3<br>- Nếu đã có hồ sơ → HĐ4 |
| HĐ3 | Hệ thống | - Hiển thị danh sách trống kèm gợi ý tạo hồ sơ mới. Kết thúc quy trình |
| HĐ4 | Hệ thống | - Hiển thị danh sách hồ sơ cùng mã hồ sơ, loại hồ sơ, số tiền vay, thời hạn vay và trạng thái xử lý hiện tại |
| HĐ5 | Khách hàng | - Chọn một hồ sơ cần xem chi tiết |
| HĐ6 | Hệ thống | - Hiển thị chi tiết hồ sơ, lịch sử trạng thái và thao tác khả dụng theo trạng thái hiện tại:<br>  + Hồ sơ đạt sơ bộ và khách hàng chọn "Gửi thẩm định" → HĐ7<br>  + Hồ sơ yêu cầu bổ sung và khách hàng chọn "Bổ sung hồ sơ" → HĐ8<br>  + Hồ sơ đã hoàn tất và khách hàng chọn "Tải báo cáo" → HĐ11<br>  + Chỉ xem tiến độ xử lý → HĐ12 |
| HĐ7 | Hệ thống | - Chuyển hồ sơ sang hàng đợi tiếp nhận của Nhân viên thẩm định và thông báo gửi hồ sơ thành công → HĐ12 |
| HĐ8 | Khách hàng | - Xem danh sách mục cần bổ sung, cập nhật lại thông tin hoặc tải mới giấy tờ được yêu cầu và nhấn "Nộp bổ sung" |
| HĐ9 | Hệ thống | Kiểm tra các mục bổ sung đã được cập nhật đầy đủ và hợp lệ chưa<br>- Nếu chưa đầy đủ hoặc còn lỗi → HĐ10<br>- Nếu đầy đủ và hợp lệ → cập nhật trạng thái hồ sơ đã nộp bổ sung, thông báo cho Nhân viên thẩm định phụ trách → HĐ12 |
| HĐ10 | Hệ thống | - Thông báo các mục còn thiếu hoặc chưa hợp lệ và yêu cầu hoàn thiện lại → HĐ8 |
| HĐ11 | Hệ thống | - Tạo luồng tải về tệp báo cáo tiền thẩm định PDF của hồ sơ |
| HĐ12 | Hệ thống | - Hiển thị trạng thái mới nhất của hồ sơ. Kết thúc quy trình |

---

### Bảng 8: Biểu đồ hoạt động — Xem thông báo (`HĐ-KH-08`)

| STT | Người thực hiện | Công việc thực hiện |
|---|---|---|
| HĐ1 | Khách hàng | Chọn biểu tượng hoặc mục **Thông báo** trên thanh điều hướng |
| HĐ2 | Hệ thống | Kiểm tra phiên đăng nhập và truy vấn tối đa 100 thông báo gần nhất thuộc `user_id` của Khách hàng (sắp xếp mới nhất trước)<br>- Nếu không có thông báo nào: chuyển sang HĐ3<br>- Nếu có thông báo: chuyển sang HĐ4 |
| HĐ3 | Hệ thống | Hiển thị thông báo "Bạn chưa có thông báo nào". Kết thúc quy trình |
| HĐ4 | Hệ thống | Hiển thị danh sách thông báo gồm tiêu đề, nội dung tóm tắt, thời gian tạo và phân biệt trạng thái chưa đọc / đã đọc |
| HĐ5 | Khách hàng | Chọn một thông báo để xem chi tiết hoặc nhấn đánh dấu đã đọc |
| HĐ6 | Hệ thống | Kiểm tra thông báo có tồn tại và thuộc quyền sở hữu của Khách hàng hay không<br>- Nếu không tồn tại hoặc không đúng chủ sở hữu: chuyển sang HĐ7<br>- Nếu hợp lệ: chuyển sang HĐ8 |
| HĐ7 | Hệ thống | Thông báo lỗi "Không tìm thấy thông báo". Kết thúc quy trình |
| HĐ8 | Hệ thống | Cập nhật trạng thái thông báo thành đã đọc (`read = 1` qua `POST /api/notifications/:id/read`), giảm số đếm thông báo chưa đọc |
| HĐ9 | Hệ thống | Nếu thông báo có đường dẫn đính kèm (`link`, ví dụ đến chi tiết hồ sơ `/applications/:id` hoặc phiếu hỗ trợ), điều hướng Khách hàng tới đúng nội dung tương ứng. Kết thúc quy trình |
| HĐ1 | Khách hàng | - Chọn mục "Thông báo" trên thanh điều hướng |
| HĐ2 | Hệ thống | Kiểm tra danh sách thông báo của Khách hàng<br>- Nếu chưa có thông báo nào → HĐ3<br>- Nếu có thông báo → HĐ4 |
| HĐ3 | Hệ thống | - Hiển thị thông báo chưa có thông báo nào. Kết thúc quy trình |
| HĐ4 | Hệ thống | - Hiển thị danh sách thông báo (tiêu đề, nội dung, thời gian, trạng thái đã đọc/chưa đọc) |
| HĐ5 | Khách hàng | - Chọn một thông báo để xem chi tiết |
| HĐ6 | Hệ thống | - Đánh dấu thông báo là đã đọc, cập nhật số đếm chưa đọc và chuyển đến màn hình hồ sơ hoặc hỏi đáp tương ứng (nếu có liên kết). Kết thúc quy trình |

---

## NHÓM 4: HỎI ĐÁP

### Bảng 9: Biểu đồ hoạt động — Gửi câu hỏi (`HĐ-KH-09`)

| STT | Người thực hiện | Công việc thực hiện |
|---|---|---|
| HĐ1 | Khách hàng | Truy cập mục **Hỏi đáp / Hỗ trợ** và chọn chức năng **Gửi câu hỏi mới** |
| HĐ2 | Hệ thống | Kiểm tra phiên đăng nhập, quyền vai trò `CUSTOMER` và tải danh sách hồ sơ vay của Khách hàng (để cho phép gắn câu hỏi với một hồ sơ cụ thể nếu cần) |
| HĐ3 | Hệ thống | Hiển thị biểu mẫu Gửi câu hỏi gồm: tiêu đề câu hỏi (`subject`), danh mục (`PROCESS`, `DOCUMENT`, `FINANCE`, `STATUS`, `RESULT`, `NEXT_STEP`, `TECHNICAL`, `OTHER`), hồ sơ liên quan (tùy chọn) và nội dung câu hỏi chi tiết (`message`) |
| HĐ4 | Khách hàng | Nhập tiêu đề, chọn danh mục, chọn hồ sơ liên quan (nếu có), nhập nội dung câu hỏi và nhấn **Gửi câu hỏi** |
| HĐ5 | Hệ thống | Kiểm tra tính hợp lệ dữ liệu (tiêu đề/nội dung không rỗng, không vượt quá giới hạn ký tự, danh mục hợp lệ), kiểm tra mã chống gửi trùng (`request_id`) và kiểm tra quyền sở hữu nếu có gắn mã hồ sơ<br>- Nếu trùng `request_id` đã gửi trước đó: chuyển sang HĐ6<br>- Nếu dữ liệu không hợp lệ hoặc mã hồ sơ không thuộc Khách hàng: chuyển sang HĐ7<br>- Nếu hợp lệ: chuyển sang HĐ8 |
| HĐ6 | Hệ thống | Trả về phiếu hỗ trợ đã tạo tương ứng với `request_id` (không tạo bản ghi trùng lặp) và hiển thị chi tiết phiếu. Kết thúc quy trình |
| HĐ7 | Hệ thống | Thông báo lỗi cụ thể tại trường nhập không hợp lệ và yêu cầu chỉnh sửa lại, quay về HĐ4 |
| HĐ8 | Hệ thống | Tạo mới phiếu hỗ trợ trong bảng `support_tickets` ở trạng thái `NEW` (tự sinh mã `HLC-SUP-YYYYMM-XXXXXX`), lưu tin nhắn đầu tiên với chế độ công khai (`PUBLIC`) vào `support_messages`, ghi lịch sử (`CREATED`) vào `support_history` |
| HĐ9 | Hệ thống | Gửi thông báo/đưa phiếu vào hàng đợi tiếp nhận của bộ phận Quan hệ khách hàng (QHKH) và hiển thị xác nhận gửi câu hỏi thành công cho Khách hàng. Kết thúc quy trình |
| HĐ1 | Khách hàng | - Truy cập mục "Hỏi đáp / Hỗ trợ" và chọn chức năng "Gửi câu hỏi mới" |
| HĐ2 | Hệ thống | - Hiển thị biểu mẫu gửi câu hỏi (tiêu đề, danh mục câu hỏi, hồ sơ liên quan tùy chọn, nội dung chi tiết) |
| HĐ3 | Khách hàng | - Nhập tiêu đề, chọn danh mục, chọn hồ sơ liên quan (nếu có), nhập nội dung và nhấn nút "Gửi câu hỏi" |
| HĐ4 | Hệ thống | Kiểm tra tính hợp lệ của nội dung và kiểm tra trùng lặp yêu cầu<br>- Nếu thông tin bị thiếu hoặc không hợp lệ → HĐ5<br>- Nếu yêu cầu bị gửi trùng → HĐ6<br>- Nếu hợp lệ → HĐ7 |
| HĐ5 | Hệ thống | - Thông báo lỗi cụ thể tại trường thông tin và yêu cầu nhập lại → HĐ3 |
| HĐ6 | Hệ thống | - Trả về phiếu hỗ trợ đã tạo trước đó mà không tạo trùng lặp → HĐ8 |
| HĐ7 | Hệ thống | - Tạo phiếu hỗ trợ mới ở trạng thái chờ tiếp nhận, lưu câu hỏi vào luồng trao đổi công khai và đưa vào hàng đợi của nhân viên Quan hệ khách hàng |
| HĐ8 | Hệ thống | - Thông báo gửi câu hỏi thành công kèm mã phiếu hỗ trợ. Kết thúc quy trình |

---

### Bảng 10: Biểu đồ hoạt động — Xem phản hồi (`HĐ-KH-10`)

| STT | Người thực hiện | Công việc thực hiện |
|---|---|---|
| HĐ1 | Khách hàng | Truy cập mục **Hỏi đáp / Hỗ trợ** trên hệ thống |
| HĐ2 | Hệ thống | Kiểm tra phiên đăng nhập và truy vấn danh sách các phiếu hỗ trợ thuộc Khách hàng (`customer_id`), quy đổi trạng thái nội bộ `FORWARDED` sang trạng thái hiển thị công khai `IN_PROGRESS` (Đang xử lý)<br>- Nếu chưa có câu hỏi nào: chuyển sang HĐ3<br>- Nếu có phiếu hỗ trợ: chuyển sang HĐ4 |
| HĐ3 | Hệ thống | Hiển thị danh sách trống kèm gợi ý "Gửi câu hỏi mới". Kết thúc quy trình |
| HĐ4 | Hệ thống | Hiển thị danh sách câu hỏi đã gửi gồm mã phiếu (`HLC-SUP-...`), tiêu đề, danh mục, mã hồ sơ liên quan (nếu có), trạng thái (`NEW`, `IN_PROGRESS`, `WAITING_CUSTOMER`, `RESOLVED`) và thời gian tạo |
| HĐ5 | Khách hàng | Chọn một phiếu câu hỏi để xem nội dung phản hồi |
| HĐ6 | Hệ thống | Kiểm tra quyền sở hữu phiếu hỗ trợ<br>- Nếu không tìm thấy hoặc không thuộc Khách hàng: chuyển sang HĐ7<br>- Nếu hợp lệ: chuyển sang HĐ8 |
| HĐ7 | Hệ thống | Thông báo lỗi "Không tìm thấy yêu cầu hỗ trợ". Kết thúc quy trình |
| HĐ8 | Hệ thống | Lọc và hiển thị toàn bộ chuỗi trao đổi có chế độ công khai (`visibility = 'PUBLIC'`) cùng lịch sử trạng thái công khai (ẩn hoàn toàn ghi chú nội bộ `INTERNAL`, thông tin chuyển tiếp nội bộ và lý do nội bộ) |
| HĐ9 | Khách hàng | Lựa chọn thao tác tiếp theo<br>- Nếu chỉ xem phản hồi hoặc phiếu đã ở trạng thái `RESOLVED`: chuyển sang HĐ13<br>- Nếu phiếu chưa đóng và Khách hàng muốn gửi thêm câu hỏi/phản hồi bổ sung: chuyển sang HĐ10 |
| HĐ10 | Khách hàng | Nhập nội dung phản hồi bổ sung và nhấn **Gửi phản hồi** |
| HĐ11 | Hệ thống | Kiểm tra nội dung tin nhắn hợp lệ và trạng thái phiếu chưa đóng (`RESOLVED`)<br>- Nếu nội dung rỗng/quá dài hoặc phiếu đã đóng: chuyển sang HĐ12<br>- Nếu hợp lệ: lưu tin nhắn mới (`PUBLIC`), cập nhật trạng thái phiếu (ví dụ từ `WAITING_CUSTOMER` về `IN_PROGRESS`), thông báo cho nhân viên QHKH phụ trách và tải lại hội thoại, chuyển sang HĐ13 |
| HĐ12 | Hệ thống | Hiển thị thông báo lỗi tương ứng và yêu cầu nhập lại (hoặc tạo phiếu mới nếu phiếu đã đóng), quay về HĐ9 |
| HĐ13 | Hệ thống | Hiển thị đầy đủ hội thoại phản hồi mới nhất cho Khách hàng. Kết thúc quy trình |
| HĐ1 | Khách hàng | - Truy cập mục "Hỏi đáp / Hỗ trợ" trên hệ thống |
| HĐ2 | Hệ thống | Kiểm tra danh sách câu hỏi đã gửi của Khách hàng<br>- Nếu chưa có câu hỏi nào → HĐ3<br>- Nếu có câu hỏi → HĐ4 |
| HĐ3 | Hệ thống | - Hiển thị danh sách trống kèm nút gợi ý "Gửi câu hỏi mới". Kết thúc quy trình |
| HĐ4 | Hệ thống | - Hiển thị danh sách phiếu hỗ trợ cùng mã phiếu, tiêu đề, danh mục, trạng thái xử lý và thời gian tạo |
| HĐ5 | Khách hàng | - Chọn một phiếu câu hỏi để xem phản hồi |
| HĐ6 | Hệ thống | - Lọc và hiển thị toàn bộ nội dung trao đổi công khai giữa Khách hàng và nhân viên hỗ trợ (ẩn các ghi chú và chuyển tiếp nội bộ) |
| HĐ7 | Khách hàng | - Lựa chọn thao tác tiếp theo:<br>  + Chỉ xem phản hồi hoặc phiếu đã hoàn tất → HĐ10<br>  + Nhập nội dung hỏi/trao đổi thêm (khi phiếu chưa đóng) và nhấn "Gửi phản hồi" → HĐ8 |
| HĐ8 | Hệ thống | Kiểm tra nội dung phản hồi và trạng thái phiếu<br>- Nếu nội dung rỗng hoặc phiếu đã đóng → HĐ9<br>- Nếu hợp lệ → lưu tin nhắn công khai mới, cập nhật trạng thái phiếu và thông báo cho nhân viên phụ trách → HĐ10 |
| HĐ9 | Hệ thống | - Thông báo lỗi tương ứng và yêu cầu kiểm tra lại → HĐ7 |
| HĐ10 | Hệ thống | - Hiển thị nội dung hội thoại phản hồi mới nhất. Kết thúc quy trình |

# AGENTS.md: Luật làm việc với AI
**Dự án: PHÂN TÍCH THIẾT KẾ VÀ XÂY DỰNG HỆ THỐNG HOUSINGLOANCHECKER (Bài tập lớp cuối kỳ môn quản lý dự án công nghệ thông tin, nhóm 5 sinh viên, Agile 10 ngày)**

> File này là nguồn luật duy nhất cho AI. Luôn giao tiếp bằng **TIẾNG VIỆT** rõ ràng, sư phạm.

---

## 1. Tech stack
- Next.js 14+ (App Router), 100% TypeScript.
- Backend: Server Actions (`'use server'`).
- CSDL: PostgreSQL (Supabase) + Prisma ORM.
- Giao diện: Tailwind CSS + shadcn/ui, 100% tiếng Việt.

## 2. Quy trình bắt buộc cho mọi yêu cầu

### 2.1. Với module mới
1. **Thảo luận luồng nghiệp vụ** (Khách hàng, Nhân viên thẩm định, Quản trị viên thao tác thế nào).
2. **Thiết kế CSDL** trong `prisma/schema.prisma`, giải thích từng trường.
3. **Hiện thực hóa** (Server Actions rồi UI) chỉ sau khi nhóm đồng ý CSDL.

### 2.2. Với mọi yêu cầu sửa/thêm: "Nhắc lại hiểu biết" TRƯỚC KHI sửa
AI phải trả lời ngắn gọn các mục sau, rồi **chờ người dùng xác nhận**:
- **Ai / Làm gì / Kết quả mong đợi** (3 dòng).
- **Các ca biên** liên quan (không có dữ liệu, sai quyền, trùng lặp...).
- **Danh sách file sẽ chạm vào.**

Khi yêu cầu mơ hồ, AI **hỏi lại**, không tự đoán luồng.

### 2.3. Quy tắc "Đánh số cam kết" khi nhận yêu cầu (Commitment Checklist)
Mỗi khi tiếp nhận một yêu cầu (đặc biệt là yêu cầu có kèm hình ảnh khoanh đỏ/chú thích):
1. AI **bắt buộc** phải trích xuất toàn bộ các điểm cần sửa thành danh sách có đánh số rõ ràng: `[C1]`, `[C2]`, `[C3]`... Trong đó **ưu tiên tuyệt đối các ghi chú đỏ trên ảnh (Visual First)**.
2. Phân loại rõ ràng: Đâu là việc ở **Tầng Giao diện (UI/UX / CSS / Layout)**, đâu là việc ở **Tầng Dữ liệu/Logic (Backend / Service / Database)**.

## 3. Quy ước tầng code
| Tầng | Trách nhiệm | Không được |
|---|---|---|
| `action` | Lấy session, kiểm tra quyền, validate zod, gọi service, trả kết quả, `revalidatePath` | Chứa truy vấn Prisma, chứa logic nghiệp vụ dài |
| `service` | Logic nghiệp vụ + Prisma | Đọc session, import component |
| `component` | Chỉ lo giao diện và gọi action | Chứa nghiệp vụ, mỗi file **dưới khoảng 300 dòng** |

Quy ước thêm:
- Tách file mới thay vì nhét thêm vào file lớn (`simpace-app.tsx`, `assignments.ts` đã quá lớn, không làm to thêm).
- Phân quyền luôn đi qua `src/lib/permissions.ts`, không tự viết kiểm tra rải rác.

## 4. Luật bắt buộc
1. **Chỉ sửa trong phạm vi được yêu cầu.** Không tự refactor, đổi tên, dọn dẹp ngoài yêu cầu. Nếu thấy vấn đề khác, hãy báo lại, đừng tự sửa.
2. **Không thêm nhánh dữ liệu demo mới** vào action. Dữ liệu demo hiện có sẽ xử lý riêng sau.
3. **Xóa mềm** bằng `isActive: false` để bảo vệ lịch sử học tập.
4. **Luôn đối chiếu vai trò** (Admin, Teacher, TA, Student) trước khi thực hiện thao tác.
5. **Không sửa/xóa bảng hoặc cột hiện hữu** trong `schema.prisma` khi chưa được đồng ý. Ưu tiên chỉ thêm mới.
6. Mọi chữ hiển thị cho người dùng (nhãn, thông báo lỗi, nút) bằng tiếng Việt.
7. Không đọc/sửa `scratch/`, `.next/`, `node_modules/`. Thư mục `lovable-design/` chỉ là prototype giao diện tham khảo, **không phải code chính**.
8. **TRUNG THỰC KỸ THUẬT TUYỆT ĐỐI:** AI phải nói mọi sự thật về năng lực hệ thống và giới hạn công nghệ. Tuyệt đối KHÔNG vẽ ra những giải pháp viển vông, không có thật, hoặc hệ thống không thể đạt được với nguồn lực và thời gian hiện tại của nhóm sinh viên (chỉ có 10 ngày để làm). Cái gì làm được thì nói làm được, cái gì AI/công nghệ chưa làm được hoặc khó khả thi thì phải nói thẳng, chỉ rõ điểm nghẽn thực tế để nhóm đưa ra quyết định thực tế nhất.

## 5. Checklist sau khi sửa xong
- Chạy `npx tsc --noEmit` và `npm run lint`, báo kết quả.
- Báo cáo: các file đã đổi, mỗi file đổi gì, và **các bước để người dùng tự kiểm tra bằng tay**.
- Nếu chưa chạy được kiểm tra nào, nói rõ là chưa chạy.

### 5.1. Bảng nghiệm thu trung thực trước khi kết thúc (Definition of Done Matrix)
Trước khi báo hoàn thành hoặc dừng lượt phản hồi, AI **BẮT BUỘC** phải in ra một **Bảng đối chiếu nghiệm thu (Definition of Done)** cho tất cả các mã cam kết `[C1]`, `[C2]`... đã lập ở mục 2.3:
| Mã | Nội dung cam kết | Trạng thái (ĐÃ XONG / ĐANG LÀM / CHƯA XONG) | Minh chứng (File / Dòng code / Thành phần UI) | Giải trình nếu chưa xong / Khó khăn kỹ thuật |
|---|---|---|---|---|

**Luật cấm:** Tuyệt đối KHÔNG được báo chung chung là "Đã hoàn thành" khi bảng đối chiếu vẫn còn mục CHƯA XONG hoặc làm chưa tới. Nếu chưa xong phải nêu rõ nguyên nhân kỹ thuật và các bước tiếp theo để người dùng nắm và quyết định.

## 6. Bản đồ tài liệu
- `PROJECT_STRUCTURE.md`: bản đồ thư mục.
- `PROJECT_BLUEPRINT.md`: ý tưởng và định hướng tổng thể.
- `docs/flows/<module>.md`: luồng nghiệp vụ, ca biên, ma trận quyền từng module (sẽ bổ sung dần).

- `docs/rules/UML_DRAWIO_RULES.md`: quy chuẩn thiết kế và sinh mã Sơ đồ tuần tự (Sequence Diagram) chuẩn Draw.io XML (<mxGraphModel>) theo mô hình BCE và tách bảng CSDL thực tế.

## 7. Quy chuẩn thiết kế Sơ đồ tuần tự (Sequence Diagram Draw.io)
Mọi yêu cầu vẽ hoặc chỉnh sửa biểu đồ tuần tự UML phải tuân thủ nghiêm ngặt `docs/rules/UML_DRAWIO_RULES.md`:
1. Mô hình BCE 4 tầng: 1 Actor -> 1 UI -> 1 Action -> 1 Service -> N Entity (Tách từng Bảng CSDL trong `schema.prisma`, tuyệt đối không dùng 1 cột :Database chung chung).
2. Tên đối tượng: Giữ tên Code tiếng Anh, chú thích vai trò tiếng Việt (VD: `:ManualAssignmentModal (Giao diện)`, `:User (Bảng CSDL Tài khoản)`, `:Assignment (Bảng CSDL Bài tập)`). Dùng cụm "Bảng CSDL" để rõ nghĩa, tránh nhầm với Actor con người.
3. Thông điệp phản hồi dùng ngôn ngữ tự nhiên dễ hiểu, không dùng chuỗi JSON { success: true }.
4. Xuất mã Draw.io chuẩn XML <mxGraphModel> với tọa độ thẳng hàng tuyệt đối.




























# TÀI LIỆU ĐỀ XUẤT Ý TƯỞNG HỆ THỐNG LMS SIMPACE VIỆT NAM
**(DRAFT CONCEPT & WORKING PROPOSAL - BẢN DỰ THẢO Ý TƯỞNG)**

> ⚠️ **LƯU Ý QUAN TRỌNG:** 
> Đây là **bản đề xuất ý tưởng ban đầu (Working Draft)** được tổng hợp từ định hướng của thành viên trong nhóm, phục vụ làm cơ sở để nhóm thảo luận, phản biện và thống nhất trước khi chốt chính thức. Các quy trình, luồng hoạt động và mô hình CSDL sẽ được hoàn thiện dần theo từng Sprint.

---

## 1. BỐI CẢNH & ĐỊNH HƯỚNG CHUNG
* **Đề tài:** Phân tích, thiết kế và xây dựng hệ thống LMS cho Công ty Cổ phần SIMPACE Việt Nam.
* **Mục tiêu:** Đồ án tốt nghiệp chuyên ngành **Hệ thống Thông tin Quản lý (MIS)**.
* **Thời gian dự kiến:** Khoảng 1 tháng triển khai theo mô hình **Agile** (chia nhỏ theo từng module ưu tiên, làm chắc và chạy được từng phần).
* **Đội ngũ:** Nhóm 3 sinh viên MIS phối hợp cùng AI Coding Assistant.

---

## 2. Ý TƯỞNG PHÂN QUYỀN BAN ĐẦU (ĐANG THẢO LUẬN)
Hệ thống dự kiến phục vụ 4 nhóm đối tượng:
1. **Quản trị viên (ADMIN):** Quản lý tài khoản toàn hệ thống, danh mục khóa học, giám sát vận hành.
2. **Giáo viên (TEACHER):** Quản lý lớp học, chia sẻ tài liệu, giao bài tập, tạo bài kiểm tra trắc nghiệm, chấm điểm.
3. **Trợ giảng (TA):** Hỗ trợ giáo viên điểm danh, chấm bài tập, giải đáp thắc mắc của học viên.
4. **Học viên (STUDENT):** Xem tài liệu, nộp bài tập, làm bài kiểm tra trắc nghiệm, theo dõi điểm số cá nhân.

*(Quy định phân quyền chi tiết cho từng nút bấm / màn hình sẽ được nhóm chốt cụ thể khi bắt tay vào từng module).*

---

## 3. Ý TƯỞNG CÁC MODULE NGHIỆP VỤ DỰ KIẾN (THEO MỨC ĐỘ ƯU TIÊN)

### Nhóm 1: Các Module nền tảng (Cần hoàn thiện trước)
* **Module Xác thực & Quản lý Người dùng:**
  * Đăng nhập một cửa cho mọi vai trò.
  * CRUD người dùng (đề xuất dùng xóa mềm `isActive` để giữ lịch sử).
  * Ý tưởng nhập danh sách học viên hàng loạt qua file Excel (phù hợp quy mô trung tâm đào tạo).
* **Module Khóa học & Lớp học:**
  * Danh mục khóa học (Course) và các lớp học thực tế (Class).
  * Phân công giáo viên/trợ giảng và ghi danh học viên vào lớp.

### Nhóm 2: Các Module nghiệp vụ học tập cốt lõi
* **Module Tài liệu & Bài tập nộp file:**
  * Giáo viên đăng tải giáo trình/bài giảng.
  * Giao bài tập về nhà có hạn nộp -> Học viên nộp file -> Giáo viên/Trợ giảng chấm điểm và nhận xét.
* **Module Kiểm tra trắc nghiệm (Quiz Engine):**
  * Tạo ngân hàng câu hỏi, cấu hình đề thi có bấm giờ.
  * Học viên làm bài với đồng hồ đếm ngược -> Tự động tính điểm sau khi nộp.

### Nhóm 3: Ý tưởng mở rộng tính năng AI (Thực hiện khi phần lõi đã ổn định)
* **AI Giải thích bài giải (AI Tutor):** Hỗ trợ học viên phân tích bẫy sai của các câu trắc nghiệm (Distractor Analysis) thay vì chỉ đọc đáp án đúng.
* **AI Speech-to-Text & Feedback bài nói:** Dùng AI (như Groq Whisper) hỗ trợ transcript bài nói tiếng Anh của học viên và gợi ý bản nháp nhận xét để Giáo viên kiểm duyệt (Human-in-the-Loop).
* **Dashboard Giám sát chất lượng AI:** Theo dõi đánh giá của học viên và các câu hỏi cần chuyển tiếp cho giáo viên giải đáp.

---

## 4. ĐỊNH HƯỚNG CÔNG NGHỆ ĐỀ XUẤT (TECH STACK)
* **Kiến trúc:** Full-stack Next.js (App Router) - Kiến trúc 3 tầng (Presentation - Server Actions - Database).
* **Ngôn ngữ:** TypeScript.
* **Cơ sở dữ liệu:** PostgreSQL (Supabase) + Prisma ORM.
* **Giao diện:** Tailwind CSS + shadcn/ui.
* **Dịch vụ AI dự kiến:** Groq Cloud API (hỗ trợ LLaMA 3 cho Text và Whisper cho Audio) + Dự phòng Google Gemini API.

---

## 5. KẾ HOẠCH BƯỚC TIẾP THEO
Nhóm sẽ cùng AI trao đổi trong các cuộc trò chuyện mới theo trình tự:
1. **Thảo luận luồng hoạt động (User Flow / Workflow)** của từng module ưu tiên (bắt đầu từ Auth & Quản lý người dùng).
2. **Cùng nhau thiết kế CSDL (ERD / Prisma Schema)** từ đầu cho từng bảng một cách cẩn thận và thực tế.
3. Sau khi chốt CSDL mới tiến hành sinh mã nguồn (code) cho module đó.
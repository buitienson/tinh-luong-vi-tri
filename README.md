# Tính lương theo vị trí

Trang tĩnh, chạy trong trình duyệt. File Excel được đọc trên máy người dùng; trang chặn mọi kết nối ra ngoài bằng `connect-src 'none'`. Kho không chứa danh sách, đơn giá, định mức thật; `mau.js` là số tự đặt, `rieng.js` chỉ mở được bằng mật khẩu.

## Cách tính một tháng

- Lương cơ bản = (hệ số lương + phụ cấp chức vụ) × lương cơ sở × (1 + thâm niên + phụ cấp nhà giáo).
- Giảng dạy = giờ giảng định mức cả năm của vị trí ÷ số tháng × đơn giá giờ.
- Nghiên cứu = tỷ lệ định mức của vị trí × hệ số nghiên cứu theo trình độ và chức danh × đơn giá nghiên cứu.
- Phục vụ = giờ phục vụ × hệ số vị trí × đơn giá giờ. Người không hưởng phụ cấp nhà giáo tính theo giờ hành chính.
- Chức danh = mức cố định theo trình độ.
- Vượt định mức = giờ giảng vượt × đơn giá vượt + hệ số nghiên cứu vượt × đơn giá nghiên cứu vượt.
- Tổng năm = tổng các khoản trên × 12.
- Thu nhập bổ sung cả năm = hệ số KPI × (giảng dạy + nghiên cứu + phục vụ + vượt định mức) × 12, để riêng, không cộng vào tổng năm.

Khi nhập bài báo, sáng chế trong năm, hệ số của người đó ở mỗi sản phẩm = hệ số sản phẩm × (1/3 nếu là tác giả chính + 2/3 ÷ số tác giả). Hệ số nghiên cứu vượt = tổng hệ số trong năm − định mức.

Vị trí lấy theo chức vụ; người không giữ chức vụ lấy theo chức danh. So sánh theo tháng gồm phần trong định mức và giờ giảng vượt; nghiên cứu vượt, hỗ trợ bài báo, sáng chế và thu nhập bổ sung tính theo năm. Bảo hiểm, công đoàn = tỷ lệ × (hệ số lương + phụ cấp chức vụ) × lương cơ sở × (1 + thâm niên). So sánh cả năm dùng cùng số liệu cho hai quy định:

- Mới = tổng năm + thu nhập bổ sung.
- Cũ = lương tháng × 12 + giờ giảng vượt × đơn giá cũ × 12 + tiền hỗ trợ từng bài báo, sáng chế × phần của tác giả + thu nhập bổ sung cũ. Người khối quản lý không có tiền giờ giảng vượt theo quy định cũ.
- Khoản quản lý cũ = hệ số quản lý × đơn giá × ngày công; chuyên viên = đơn giá giờ × 8 × ngày công. Không nhập hai hệ số này thì lấy số tiền nhập tay hoặc số trong file.
- Chưa nhập thu nhập bổ sung cũ thì bỏ khoản này ở cả hai bên.

## File

| File | Nội dung |
|---|---|
| `tinh.js` | Công thức |
| `nap.js` | Đọc file Excel dự toán, tính lại và đối chiếu từng ô |
| `xlsx.js` | Đọc, ghi .xlsx |
| `app.js` | Giao diện |
| `rieng.js` | Phần riêng đã mã hoá (AES-GCM, khoá từ mật khẩu) |
| `ma-hoa.mjs` | Tạo `rieng.js` từ dữ liệu và mật khẩu để ngoài kho |
| `kiem-kho.py` | Quét tên người và số của file Excel trong kho, chạy trước mỗi lần push |

Thử trên máy: `python3 -m http.server`. Phát hành: push nhánh `main`, GitHub Pages tự cập nhật.

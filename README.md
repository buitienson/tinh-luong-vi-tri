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

Vị trí lấy theo chức vụ; người không giữ chức vụ lấy theo chức danh. Chênh lệch so với phương án cũ chỉ tính phần trong định mức.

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

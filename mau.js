'use strict';
// Số ví dụ tự đặt, không lấy từ tài liệu nào.
const MAU = {
  thamSo: {
    luongCoSo: 2000000, pcNhaGiao: 0.28, dgGio: 100000, dgNC: 8000000, dgGioVuot: 110000, dgNCVuot: 9100000, dgGioCu: 91000, tyLeBH: 0.095,
    soThang: 12, gioHC: 150, phanChinh: 1 / 3,
    heSoNC: { gs: 0.71, pgs: 0.62, tsChinh: 0.55, ts: 0.46, thsChinh: 0.37, ths: 0.31 },
    luongCD: { ts: 5000000, pgs: 6200000, gs: 8100000, ths: 0, khac: 0 },
    luongCDCu: { ts: 3100000, pgs: 4100000, gs: 5000000, ths: 0, khac: 0 },
    viTri: [
      { ten: 'Trưởng đơn vị', heSo: 1.6, tyLe: 0.28, gioGD: 84, gioPV: 126 },
      { ten: 'Phó đơn vị', heSo: 1.1, tyLe: 0.37, gioGD: 111, gioPV: 118 },
      { ten: 'Giảng viên chính', heSo: 0.47, tyLe: 1, gioGD: 288, gioPV: 34 },
      { ten: 'Giảng viên', heSo: 0.47, tyLe: 1, gioGD: 288, gioPV: 34 },
      { ten: 'Chuyên viên', heSo: 0.55, tyLe: 0, gioGD: 0, gioPV: 150 },
    ],
  },
  nguoi: [
    { ten: 'Người A', chucVu: 'Trưởng đơn vị', trinhDo: 'Tiến sỹ', chucDanh: 'Giảng viên chính', heSoLuong: 4.6, pcChucVu: 0.55, thamNien: 0.13, nhaGiao: true, quanLy: true, gioVuot: 0, hsNCVuot: 0, hkpi: 0.065, cu: { gd: 0, nc: 0, pv: 14000000, cd: 3100000, boSung: 11000000 } },
    { ten: 'Người B', chucVu: '', trinhDo: 'Thạc sỹ', chucDanh: 'Giảng viên', heSoLuong: 3.1, pcChucVu: 0, thamNien: 0.035, nhaGiao: true, quanLy: false, gioVuot: 12, hsNCVuot: 0, sanPham: [{ ten: 'Bài báo 1', heSo: 0.66, tacGia: 3, chinh: true, hoTro: 31000000 }], hkpi: 0.065, cu: { gd: 2100000, nc: 0, pv: 1300000, cd: 0, boSung: 11000000 } },
    { ten: 'Người C', chucVu: '', trinhDo: 'Đại học', chucDanh: 'Chuyên viên', heSoLuong: 2.8, pcChucVu: 0, thamNien: 0, nhaGiao: false, quanLy: false, gioVuot: 0, hsNCVuot: 0, hkpi: 0.11, cu: { gd: 0, nc: 0, pv: 7300000, cd: 0, boSung: 11000000 } },
  ],
};

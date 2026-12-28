'use strict';
// Cách tính lương theo vị trí. Không chứa đơn giá hay định mức thật: mọi tham số nằm trong `p`.
const Tinh = (() => {
  const chuan = s => String(s ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim().replace(/sĩ/g, 'sỹ');
  const so = v => (typeof v === 'number' && isFinite(v) ? v : 0);

  function bac(trinhDo) {
    return { 'giáo sư': 'gs', 'phó giáo sư': 'pgs', 'tiến sỹ': 'ts', 'thạc sỹ': 'ths' }[chuan(trinhDo)] || 'khac';
  }

  function heSoNC(n, p) {
    const b = bac(n.trinhDo), cd = chuan(n.chucDanh), h = p.heSoNC;
    if (b === 'gs' || b === 'pgs') return h[b];
    if ((b !== 'ts' && b !== 'ths') || !cd.includes('giảng viên')) return 0;
    return h[b + (cd.includes('chính') ? 'Chinh' : '')];
  }

  const timViTri = (ten, p) => { const k = chuan(ten); return p.viTri.find(v => chuan(v.ten) === k); };

  // Phần của một người trong sản phẩm: tác giả chính hưởng riêng một phần, phần còn lại chia đều cho mọi tác giả.
  const phanTG = (s, p) => (s.chinh ? p.phanChinh : 0) + (1 - p.phanChinh) / Math.max(1, so(s.tacGia));
  const phanSP = (s, p) => so(s.heSo) * phanTG(s, p);

  function tinh(n, p) {
    const tenVT = n.chucVu || n.chucDanh, vt = timViTri(tenVT, p);
    const v = vt || { heSo: 0, tyLe: 0, gioGD: 0, gioPV: 0 };
    const r = { thieuViTri: vt ? '' : tenVT || '(trống)' };
    r.luongCB = (so(n.heSoLuong) + so(n.pcChucVu)) * p.luongCoSo * (1 + so(n.thamNien) + (n.nhaGiao ? p.pcNhaGiao : 0));
    r.gioGD = v.gioGD / p.soThang;
    r.gd = r.gioGD * p.dgGio;
    r.hsNC = v.tyLe * heSoNC(n, p);
    r.nc = r.hsNC * p.dgNC;
    r.gioPV = n.nhaGiao ? v.gioPV : p.gioHC;
    r.hsPV = v.heSo;
    r.pv = r.gioPV * r.hsPV * p.dgGio;
    r.cd = n.cdCoDinh ?? so(p.luongCD[bac(n.trinhDo)]);
    r.tangThem = r.cd + r.pv + r.nc + r.gd;
    r.trongDM = r.tangThem + r.luongCB;
    r.vuotGD = so(n.gioVuot) * p.dgGioVuot;
    // Có danh sách sản phẩm thì phần vượt = tổng hệ số trong năm trừ định mức; không có thì lấy số nhập tay.
    r.hsNCNam = n.sanPham?.length ? n.sanPham.reduce((t, s) => t + phanSP(s, p), 0) : null;
    r.hsNCVuot = r.hsNCNam === null ? so(n.hsNCVuot) : Math.max(0, r.hsNCNam - r.hsNC);
    r.vuotNC = r.hsNCVuot * p.dgNCVuot;
    r.vuot = r.vuotGD + r.vuotNC;
    r.tong = r.trongDM + r.vuot;
    r.nam = r.tong * 12;
    r.boSung = so(n.hkpi) * (r.gd + r.nc + r.pv + r.vuot) * 12;
    const c = n.cu || {};
    // Quy định cũ: có hệ số quản lý hoặc đơn giá giờ hành chính thì tính theo ngày công, không thì lấy số nhập tay.
    const ngay = so(p.ngayCongNam) / 12;
    r.cu = { gd: so(c.gd), nc: so(c.nc), pv: c.heSoQL ? c.heSoQL * so(p.dgQL) * ngay : c.dgHC ? c.dgHC * 8 * ngay : so(c.pv), cd: so(c.cd) };
    r.cu.tangThem = r.cu.gd + r.cu.nc + r.cu.pv + r.cu.cd;
    r.cu.tong = r.cu.tangThem + r.luongCB;
    r.chenh = { gd: r.gd - r.cu.gd, nc: r.nc - r.cu.nc, pv: r.pv - r.cu.pv, cd: r.cd - r.cu.cd, tong: r.tangThem - r.cu.tangThem };
    // Nhận hằng tháng: không gồm nghiên cứu vượt, khoản này quyết toán cuối năm.
    r.thang = r.trongDM + r.vuotGD;
    r.cuVuotGD = n.quanLy ? 0 : so(n.gioVuot) * so(p.dgGioCu);
    r.cuThang = r.cu.tong + r.cuVuotGD;
    r.baoHiem = (so(n.heSoLuong) + so(n.pcChucVu)) * p.luongCoSo * (1 + so(n.thamNien)) * so(p.tyLeBH);
    r.baoHiem = Math.round(r.baoHiem / 100) * 100; // bảng lương làm tròn trăm đồng
    // Cả năm, cùng số liệu theo hai quy định. Quy định cũ hỗ trợ từng sản phẩm một lần; cấp quản lý không có tiền giờ giảng.
    // Chưa có mức thu nhập bổ sung cũ thì không cộng khoản này ở cả hai bên.
    r.coBoSung = so(c.boSung) > 0;
    r.moiNam = r.nam + (r.coBoSung ? r.boSung : 0);
    r.cuNam = { luong: r.cu.tong * 12, vuotGD: r.cuVuotGD * 12, sanPham: (n.sanPham || []).reduce((t, s) => t + so(s.hoTro) * phanTG(s, p), 0), boSung: so(c.boSung) };
    r.cuNam.tong = r.cuNam.luong + r.cuNam.vuotGD + r.cuNam.sanPham + r.cuNam.boSung;
    r.chenhNam = r.moiNam - r.cuNam.tong;
    return r;
  }

  const khoi = n => (n.quanLy ? 'Quản lý' : n.nhaGiao ? 'Giảng dạy' : 'Chuyên viên');
  const KHOAN = ['luongCB', 'gd', 'nc', 'pv', 'cd', 'tangThem', 'trongDM', 'vuotGD', 'vuotNC', 'vuot', 'tong', 'nam', 'boSung'];

  function cong(ds) {
    const t = Object.fromEntries(KHOAN.map(k => [k, 0]));
    t.cu = { gd: 0, nc: 0, pv: 0, cd: 0, tangThem: 0, tong: 0 };
    t.chenh = { gd: 0, nc: 0, pv: 0, cd: 0, tong: 0 };
    for (const r of ds) {
      for (const k of KHOAN) t[k] += r[k];
      for (const k in t.cu) t.cu[k] += r.cu[k];
      for (const k in t.chenh) t.chenh[k] += r.chenh[k];
    }
    return t;
  }

  return { chuan, bac, phanTG, phanSP, tinh, cong, khoi, timViTri };
})();
if (typeof module !== 'undefined') module.exports = Tinh;

'use strict';
// Đọc danh sách và tham số từ file Excel dự toán, rồi tính lại để đối chiếu với số Excel đã lưu.
const Nap = (() => {
  const { chuan, bac, tinh, cong, khoi } = Tinh;
  const TEN = { luong: 'lương mới', viTri: 'data đm, vị trí', chucDanh: 'data chức danh', soSanh: 'so sánh pa mới và cũ từng vc', coCau: 'tổng cơ cấu lương' };

  const boc = o => ({
    o, so: r => (typeof o.get(r)?.v === 'number' ? o.get(r).v : 0),
    chu: r => { const v = o.get(r)?.v; return v === null || v === undefined ? '' : String(v).trim(); },
    ct: r => o.get(r)?.f || '',
  });

  // Hàng có tên người, từ hàng 6 tới hàng tổng cộng.
  function hangNguoi(s) {
    const ds = []; let tong = 0;
    for (let i = 6; i < 2000; i++) {
      if (chuan(s.chu('A' + i)).startsWith('tổng cộng')) { tong = i; break; }
      if (s.chu('C' + i) && s.so('G' + i) > 0) ds.push(i);
    }
    return { ds, tong };
  }

  function docNguoi(s, i, cotPC, cotNhom) {
    return {
      ten: s.chu('C' + i), ngaySinh: s.so('B' + i) || null, chucVu: s.chu('D' + i), trinhDo: s.chu('E' + i), chucDanh: s.chu('F' + i),
      heSoLuong: s.so('G' + i), pcChucVu: s.so('H' + i), thamNien: s.so('I' + i),
      nhaGiao: s.so(cotPC + i) > 1, quanLy: chuan(s.chu(cotNhom + i)) === 'vcql', gioVuot: 0, hsNCVuot: 0, hkpi: 0, cu: { gd: 0, nc: 0, pv: 0, cd: 0 },
    };
  }

  // Các mức gõ thẳng trong công thức: lương cơ sở, số tháng chia, hệ số nghiên cứu theo trình độ.
  function hangSo(s, ds, c) {
    const tim = (cot, re) => { for (const i of ds) { const m = s.ct(cot + i).match(re); if (m) return m.slice(1).map(Number); } return null; };
    const coSo = new Set(ds.map(i => s.ct('J' + i).match(/\)\*(\d+(?:\.\d+)?)/)?.[1]).filter(Boolean).map(Number));
    const gs = tim('M', /="Giáo sư",([\d.]+),([\d.]+)\)/), b = tim('M', /"chính",F\d+\)\),([\d.]+),([\d.]+)\),IF\(ISNUMBER\(SEARCH\("chính",F\d+\)\),([\d.]+),([\d.]+)\)/);
    const thang = tim('K', /\/(\d+)$/), gio = tim(c.gioPV, /=1,(\d+),/);
    const thieu = [!coSo.size && 'lương cơ sở', !(gs && b) && 'hệ số nghiên cứu', !thang && 'số tháng chia', !gio && 'giờ hành chính'].filter(Boolean);
    if (thieu.length) throw new Error('Không đọc được ' + thieu.join(', ') + ' trong công thức.');
    return { coSo: [...coSo], soThang: thang[0], gioHC: gio[0], heSoNC: { gs: gs[0], pgs: gs[1], thsChinh: b[0], ths: b[1], tsChinh: b[2], ts: b[3] } };
  }

  async function nap(buf) {
    const wb = await Xlsx.doc(buf), sh = {}, loi = [];
    for (const t of wb.ten) {
      const o = await wb.sheet(t), k = Object.keys(TEN).find(k => TEN[k] === chuan(t.ten));
      if (k) sh[k] = Object.assign(boc(o), { ten: t.ten.trim() });
      const e = [...o].filter(([, c]) => c.loi).map(([r]) => r);
      if (e.length) loi.push({ sheet: t.ten.trim(), o: e });
    }
    const thieu = ['luong', 'viTri', 'chucDanh'].filter(k => !sh[k]);
    if (thieu.length) throw new Error('File thiếu sheet: ' + thieu.map(k => TEN[k]).join('; ') + '.');

    const L = sh.luong, hL = hangNguoi(L), hs = hangSo(L, hL.ds, { gioPV: 'O' });
    const viTri = [], luongCD = { ts: 0, pgs: 0, gs: 0, ths: 0, khac: 0 }, luongCDCu = { ...luongCD };
    for (let i = 4; i < 500 && sh.viTri.chu('C' + i); i++)
      viTri.push({ ten: sh.viTri.chu('C' + i), heSo: sh.viTri.so('D' + i), tyLe: sh.viTri.so('E' + i), gioGD: sh.viTri.so('F' + i), gioPV: sh.viTri.so('H' + i) });
    for (let i = 4; i < 12; i++) {
      const b = bac(sh.chucDanh.chu('B' + i));
      if (b !== 'khac') { luongCDCu[b] = sh.chucDanh.so('D' + i); luongCD[b] = sh.chucDanh.so('F' + i); }
    }
    const thamSo = {
      luongCoSo: hs.coSo[0], pcNhaGiao: Math.max(1, ...hL.ds.map(i => L.so('AC' + i))) - 1,
      dgGio: L.so('L2'), dgNC: L.so('N2'), dgGioVuot: L.so('V2'), dgNCVuot: L.so('X2'),
      tyLeBH: 11 / 100, soThang: hs.soThang, gioHC: hs.gioHC, phanChinh: MAU.thamSo.phanChinh, heSoNC: hs.heSoNC, luongCD, luongCDCu, viTri,
    };
    const nguoi = hL.ds.map(i => Object.assign(docNguoi(L, i, 'AC', 'AD'), { hang: i, gioVuot: L.so('U' + i), hsNCVuot: L.so('W' + i), hkpi: L.so('AA' + i) }));
    if (sh.soSanh) thamSo.dgGioCu = sh.soSanh.so('AG2');
    const canhBao = [], doiChieu = [];
    if (hs.coSo.length > 1) canhBao.push('Lương cơ sở không thống nhất giữa các hàng: ' + hs.coSo.map(x => x.toLocaleString('vi-VN')).join('; ') + '.');

    function soSanh(ten, s, muc) {
      const kq = { ten, tong: 0, lech: [] };
      for (const [o, web, ai] of muc) {
        const c = s.o.get(o);
        if (c?.loi) continue;
        const ex = typeof c?.v === 'number' ? c.v : null;
        if (ex === null && Math.abs(web) < 1e-9) continue;
        kq.tong++;
        // Tiền lệch dưới 0,005 đồng, hệ số lệch dưới một phần tỷ là sai số dấu phẩy động.
        if (ex === null || Math.abs(ex - web) > (Math.abs(web) > 1000 ? 0.005 : 1e-9)) kq.lech.push({ o, ai, excel: ex, web });
      }
      doiChieu.push(kq);
    }
    const anhXa = (cot, i, r, ai) => Object.entries(cot).map(([c, f]) => [c + i, f(r), ai]);

    const kqL = nguoi.map(n => tinh(n, thamSo)), tL = cong(kqL);
    const cotL = { J: r => r.luongCB, K: r => r.gioGD, L: r => r.gd, M: r => r.hsNC, N: r => r.nc, O: r => r.gioPV, P: r => r.hsPV, Q: r => r.pv, R: r => r.cd, S: r => r.tangThem, T: r => r.trongDM, V: r => r.vuotGD, X: r => r.vuotNC, Y: r => r.vuot, Z: r => r.tong, AB: r => r.boSung };
    const mucL = nguoi.flatMap((n, j) => anhXa(cotL, n.hang, kqL[j], n.ten));
    if (hL.tong) {
      const { K, M, O, P, ...c } = cotL;
      mucL.push(...anhXa(c, hL.tong, tL, 'Tổng cộng'), ['K' + hL.tong, kqL.reduce((s, r) => s + r.gioGD, 0), 'Tổng cộng']);
      for (const [o, k] of [['J', 'luongCB'], ['T', 'trongDM'], ['Z', 'tong']]) mucL.push([o + (hL.tong + 1), tL[k] * 12, 'Cả năm']);
    }
    soSanh(L.ten, L, mucL);

    let thamSoSS = null;
    if (sh.soSanh) {
      const S = sh.soSanh, h = hangNguoi(S), a = hangSo(S, h.ds, { gioPV: 'N' });
      thamSoSS = { ...thamSo, luongCoSo: a.coSo[0], dgGio: S.so('U2'), dgNC: S.so('Q2'), soThang: a.soThang, gioHC: a.gioHC, heSoNC: a.heSoNC };
      const con = [...nguoi], ds = h.ds.map(i => {
        const n = docNguoi(S, i, 'W', 'X'), j = con.findIndex(m => m && chuan(m.ten) === chuan(n.ten)), m = j < 0 ? null : con[j];
        n.cu = { gd: S.so('Z' + i), nc: S.so('AA' + i), pv: S.so('AD' + i), cd: S.so('AE' + i) };
        n.hang = i;
        if (!m) { canhBao.push(`${n.ten}: có ở sheet ${S.ten}, không có ở sheet ${L.ten}.`); return n; }
        con[j] = null;
        m.cu = { ...n.cu };
        n.cdCoDinh = tinh(m, thamSo).cd; // cột R của sheet này lấy thẳng từ sheet lương mới
        for (const [k, t] of [['chucVu', 'chức vụ'], ['trinhDo', 'trình độ'], ['chucDanh', 'chức danh'], ['heSoLuong', 'hệ số lương'], ['pcChucVu', 'phụ cấp chức vụ'], ['thamNien', 'thâm niên']])
          if (typeof n[k] === 'number' ? n[k] !== m[k] : chuan(n[k]) !== chuan(m[k])) canhBao.push(`${n.ten}: ${t} ở ${L.ten} hàng ${m.hang} là “${hien(m[k])}”, ở ${S.ten} hàng ${i} là “${hien(n[k])}”.`);
        return n;
      });
      for (const n of con) if (n) canhBao.push(`${n.ten}: có ở sheet ${L.ten}, không có ở sheet ${S.ten}.`);
      if (hs.soThang !== a.soThang) canhBao.push(`Giờ giảng cả năm chia ${hs.soThang} tháng ở ${L.ten}, chia ${a.soThang} tháng ở ${S.ten}.`);
      const TB = { gs: 'giáo sư', pgs: 'phó giáo sư', tsChinh: 'giảng viên chính, tiến sỹ', ts: 'giảng viên, tiến sỹ', thsChinh: 'giảng viên chính, thạc sỹ', ths: 'giảng viên, thạc sỹ' };
      for (const k in TB) if (hs.heSoNC[k] !== a.heSoNC[k]) canhBao.push(`Hệ số nghiên cứu của ${TB[k]} là ${hien(hs.heSoNC[k])} ở ${L.ten}, ${hien(a.heSoNC[k])} ở ${S.ten}.`);
      for (const k of ['luongCoSo', 'dgGio', 'dgNC']) if (thamSo[k] !== thamSoSS[k]) canhBao.push(`Mức ${{ luongCoSo: 'lương cơ sở', dgGio: 'đơn giá giờ', dgNC: 'đơn giá nghiên cứu' }[k]} khác nhau giữa ${L.ten} và ${S.ten}.`);

      const kq = ds.map(n => tinh(n, thamSoSS)), t = cong(kq);
      const c = {
        J: r => r.luongCB, L: r => r.gd, P: r => r.pv, Q: r => r.nc, R: r => r.cd, U: r => r.tangThem, V: r => r.trongDM, AG: r => r.cu.tangThem, AJ: r => r.chenh.gd, AL: r => r.chenh.pv, AM: r => r.chenh.cd,
      };
      const rieng = { K: r => r.gioGD, M: r => r.hsNC, N: r => r.gioPV, O: r => r.hsPV, AH: r => r.cu.tong, AN: r => r.chenh.gd + r.chenh.pv, AP: r => r.chenh.gd + r.chenh.pv + r.chenh.cd };
      const muc = ds.flatMap((n, j) => anhXa({ ...c, ...rieng }, n.hang, kq[j], n.ten).concat(
        S.ct('AO' + n.hang) ? [['AO' + n.hang, kq[j].chenh.gd + kq[j].chenh.pv + kq[j].nc, n.ten]] : [], S.ct('S' + n.hang) ? [['S' + n.hang, luongCD[bac(n.trinhDo)], n.ten]] : []));
      if (h.tong) muc.push(...anhXa(c, h.tong, t, 'Tổng cộng'), ['K' + h.tong, kq.reduce((x, r) => x + r.gioGD, 0), 'Tổng cộng'], ['AD' + h.tong, t.cu.pv, 'Tổng cộng']);
      soSanh(S.ten, S, muc);
    }

    if (sh.coCau) {
      const C = sh.coCau, nhom = ['Quản lý', 'Giảng dạy', 'Chuyên viên'].map(k => cong(kqL.filter((_, j) => khoi(nguoi[j]) === k)));
      const muc = [], ty = (x, y) => (y ? x / y : 0), dm = r => r.gd + r.pv + r.nc;
      [...nhom, tL].forEach((r, j) => {
        const i = 4 + j, ai = ['Khối VCQL', 'Khối GD', 'Khối CV', 'Cộng'][j];
        muc.push(...anhXa({ B: r => r.luongCB, D: r => r.gd, F: r => r.pv, H: r => r.nc, K: r => r.cd, N: r => r.vuotGD, O: r => r.vuotNC, P: r => r.tong }, i, r, ai));
        if (j < 3) muc.push(['C' + i, ty(r.luongCB, tL.luongCB), ai], ['E' + i, ty(r.gd, tL.gd), ai], ['G' + i, ty(r.pv, tL.pv), ai], ['I' + i, ty(r.nc, tL.nc), ai], ['J' + i, ty(dm(r), dm(tL)), ai], ['L' + i, ty(r.cd, tL.cd), ai], ['Q' + i, ty(r.tong, tL.tong), ai]);
      });
      muc.push(...[['B8', tL.luongCB], ['D8', tL.gd + tL.pv], ['H8', tL.nc], ['K8', tL.cd], ['N8', tL.vuotGD], ['O8', tL.vuotNC], ['P8', tL.tong]].map(([o, v]) => [o, v * 12, 'Cả năm']));
      soSanh(C.ten, C, muc);
    }
    for (const n of nguoi) { const r = tinh(n, thamSo); if (r.thieuViTri) canhBao.push(`${n.ten}: không tìm thấy vị trí “${r.thieuViTri}” trong bảng định mức.`); }
    for (const e of loi) canhBao.push(`${e.sheet}: ô ${e.o.join(', ')} báo lỗi tham chiếu.`);
    if (L.ct('J' + hL.ds[0])) canhBao.push(`Lương cơ sở gõ thẳng trong công thức cột J của ${L.ten}, không có ô riêng.`);
    if (wb.ngoai) canhBao.push('File còn lưu kèm dữ liệu của một file Excel khác qua liên kết ngoài. Người nhận file mở ra đọc được.');
    const an = wb.ten.filter(t => t.an).map(t => t.ten.trim());
    if (an.length) canhBao.push('Sheet đang ẩn: ' + an.join('; ') + '.');
    return { thamSo, thamSoSS, nguoi, doiChieu, canhBao };
  }

  const hien = v => (typeof v === 'number' ? v.toLocaleString('vi-VN', { maximumFractionDigits: 4 }) : v || 'trống');
  return { nap };
})();

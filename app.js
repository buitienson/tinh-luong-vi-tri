'use strict';
(() => {
  const { tinh, cong, khoi, chuan, phanTG, phanSP } = Tinh, $ = s => document.querySelector(s);
  const TRINH_DO = ['Đại học', 'Thạc sỹ', 'Tiến sỹ', 'Phó giáo sư', 'Giáo sư'];
  const TEN_NC = { gs: 'Giáo sư', pgs: 'Phó giáo sư', tsChinh: 'Giảng viên chính, tiến sỹ', ts: 'Giảng viên, tiến sỹ', thsChinh: 'Giảng viên chính, thạc sỹ', ths: 'Giảng viên, thạc sỹ' };
  const TEN_CD = { ts: 'Tiến sỹ', pgs: 'Phó giáo sư', gs: 'Giáo sư' };
  let S = { ...structuredClone(MAU), chon: 0, tep: MAU.tep || '', doiChieu: null, canhBao: [] };

  const ne = s => String(s ?? '').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const tien = v => { const n = Math.round(v); return (Object.is(n, -0) ? 0 : n).toLocaleString('vi-VN'); };
  const hs = v => v.toLocaleString('vi-VN', { maximumFractionDigits: 4 });
  const lech = v => { const n = Math.round(v); return `<span class="${n < 0 ? 'am' : ''}">${n > 0 ? '+' : ''}${tien(n)}</span>`; };
  // Tiền: chấm ngăn nghìn. Hệ số, giờ: chấm hay phẩy đều là dấu thập phân.
  function docSo(s, laTien) {
    s = s.trim().replace(/\s/g, '');
    if (s === '') return 0;
    if (laTien) { if (!/^(\d+|\d{1,3}(\.\d{3})+)(,\d+)?$/.test(s)) return NaN; return +s.replace(/\./g, '').replace(',', '.'); }
    return /^\d+([.,]\d+)?$/.test(s) ? +s.replace(',', '.') : NaN;
  }
  const viet = (v, laTien) => (laTien ? tien(v) : hs(v));
  const laChucDanh = t => /(^|\s)viên(\s|$)|sỹ$|kỹ sư|cán sự/.test(chuan(t)) ;
  const muc = (ds, chon) => ds.map(t => `<option${chuan(t) === chuan(chon) ? ' selected' : ''}>${ne(t)}</option>`).join('');
  const coTrong = (ds, t) => (t && !ds.some(d => chuan(d) === chuan(t)) ? [t, ...ds] : ds);

  // ô nhập: đường dẫn trong S, loại 't' tiền hoặc 'h' hệ số
  const tro = d => { const k = d.split('.'), c = k.pop(); return [k.reduce((o, x) => o[x], S), c]; };
  const oSo = (d, loai, nhan, nhanAn) => {
    const [o, k] = tro(d), i = `<input type="text" inputmode="decimal" autocomplete="off" data-so="${d}" data-loai="${loai}" value="${viet(o[k] || 0, loai === 't')}"${nhanAn ? ` aria-label="${ne(nhanAn)}"` : ''}>`;
    return nhan ? `<label class="tr">${nhan}${i}</label>` : i;
  };

  function veTinh() {
    const n = S.nguoi[S.chon], d = `nguoi.${S.chon}.`, vt = S.thamSo.viTri.map(v => v.ten);
    const cv = coTrong(vt.filter(t => !laChucDanh(t)), n.chucVu), cd = coTrong(vt.filter(laChucDanh), n.chucDanh);
    $('#p-tinh').innerHTML = `
      <div class="chon"><label class="tr">Người<select id="ai">${S.nguoi.map((x, i) => `<option value="${i}"${i === S.chon ? ' selected' : ''}>${ne(x.ten)}</option>`).join('')}</select></label>
        <button class="nut" type="button" id="them">Thêm người</button><button class="nut" type="button" id="bo"${S.nguoi.length < 2 ? ' disabled' : ''}>Bỏ người này</button></div>
      <div class="hai"><form class="o" autocomplete="off">
        <div class="luoi">
          <label class="tr ca">Họ và tên<input type="text" data-chu="ten" value="${ne(n.ten)}"></label>
          <label class="tr ca">Chức vụ<select data-chu="chucVu"><option value="">Không giữ chức vụ</option>${muc(cv, n.chucVu)}</select></label>
          <label class="tr">Trình độ<select data-chu="trinhDo">${muc(coTrong(TRINH_DO, n.trinhDo), n.trinhDo)}</select></label>
          <label class="tr">Chức danh<select data-chu="chucDanh">${muc(cd, n.chucDanh)}</select></label>
          ${oSo(d + 'heSoLuong', 'h', 'Hệ số lương')}${oSo(d + 'pcChucVu', 'h', 'Phụ cấp chức vụ')}
          ${oSo(d + 'thamNien', 'h', 'Thâm niên nhà giáo')}${oSo(d + 'hkpi', 'h', 'Hệ số KPI giả định')}
          <label class="danh"><input type="checkbox" data-co="nhaGiao"${n.nhaGiao ? ' checked' : ''}>Phụ cấp nhà giáo</label>
          <label class="danh"><input type="checkbox" data-co="quanLy"${n.quanLy ? ' checked' : ''}>Khối quản lý</label>
        </div>
        <fieldset><legend>Vượt định mức trong tháng</legend><div class="luoi">${oSo(d + 'gioVuot', 'h', 'Giờ giảng đã quy đổi')}${n.sanPham?.length ? '' : oSo(d + 'hsNCVuot', 'h', 'Hệ số nghiên cứu')}</div></fieldset>
        <fieldset><legend>Bài báo, sáng chế trong năm</legend>${(n.sanPham || []).map((s, i) => `<div class="sp"><label class="tr ten-sp">Sản phẩm ${i + 1}<input type="text" data-sp="${i}" value="${ne(s.ten)}"></label>${oSo(`${d}sanPham.${i}.heSo`, 'h', 'Hệ số')}${oSo(`${d}sanPham.${i}.tacGia`, 'h', 'Số tác giả')}${oSo(`${d}sanPham.${i}.hoTro`, 't', 'Hỗ trợ theo quy định cũ')}<label class="danh"><input type="checkbox" data-chinh="${i}"${s.chinh ? ' checked' : ''}>Tác giả chính</label><button class="lien" type="button" data-bo-sp="${i}" aria-label="Bỏ ${ne(s.ten)}">Bỏ</button></div>`).join('')}<button class="nut" type="button" id="them-sp">Thêm sản phẩm</button></fieldset>
        <fieldset><legend>Quy định cũ, đồng/tháng</legend><div class="luoi">${oSo(d + 'cu.gd', 't', 'Giảng dạy')}${oSo(d + 'cu.nc', 't', 'Nghiên cứu')}${n.cu.heSoQL ? oSo(d + 'cu.heSoQL', 'h', 'Hệ số quản lý') : n.cu.dgHC ? oSo(d + 'cu.dgHC', 't', 'Đơn giá giờ hành chính') : oSo(d + 'cu.pv', 't', 'Phục vụ')}${oSo(d + 'cu.cd', 't', 'Chức danh')}${oSo(d + 'cu.boSung', 't', 'Bổ sung cả năm')}${n.cu.heSoQL || n.cu.dgHC ? oSo('thamSo.ngayCongNam', 'h', 'Ngày công cả năm') : ''}</div></fieldset>
      </form><div id="kq"></div></div>`;
    veKQ();
  }

  function veKQ() {
    if (!$('#kq')) return;
    const n = S.nguoi[S.chon], p = S.thamSo, r = tinh(n, p);
    const h = (ten, v, ct, lop) => `<tr class="${lop || ''}"><th scope="row">${ten}${ct ? `<small>${ct}</small>` : ''}</th><td>${tien(v)}</td></tr>`;
    const he = [1 + n.thamNien + (n.nhaGiao ? p.pcNhaGiao : 0)];
    const ss = (ten, m, c, l, lop) => `<tr class="${lop || ''}"><th scope="row">${ten}</th><td>${tien(m)}</td><td>${tien(c)}</td><td>${lech(l)}</td></tr>`;
    const c = r.cuNam, so2 = (ten, m, cu, lop) => ss(ten, m, cu, m - cu, lop), g = p.dgNCVuot * 12, sp = n.sanPham || [];
    const dau = (ten, dv) => `<div class="o"><table class="so-nam"><caption>${ten}</caption><thead><tr><th scope="col">${dv}</th><th scope="col">Mới</th><th scope="col">Cũ</th><th scope="col">Chênh lệch</th></tr></thead><tbody>`;
    const bs = r.coBoSung ? r.boSung : 0;
    $('#kq').innerHTML = `${dau('Lương nhận hằng tháng', 'Đồng/tháng')}
      ${so2('Lương cơ bản', r.luongCB, r.luongCB)}${so2('Giảng dạy', r.gd + r.vuotGD, r.cu.gd + r.cuVuotGD)}${so2('Nghiên cứu trong định mức', r.nc, r.cu.nc)}${so2('Phục vụ, quản lý', r.pv, r.cu.pv)}${so2('Chức danh', r.cd, r.cu.cd)}
      ${so2('Cộng', r.thang, r.cuThang, 'dam')}${so2('Trừ bảo hiểm, công đoàn', -r.baoHiem, -r.baoHiem)}${so2('Còn nhận, chưa trừ thuế', r.thang - r.baoHiem, r.cuThang - r.baoHiem, 'dam')}
      </tbody></table></div>
      ${dau('Tiền trả theo năm', 'Đồng/năm')}
      ${sp.map(s => so2(ne(s.ten), phanSP(s, p) * g, (s.hoTro || 0) * phanTG(s, p))).join('')}${sp.length ? so2('Trừ phần trong định mức', (r.hsNCVuot - r.hsNCNam) * g, 0) : r.vuotNC ? so2('Nghiên cứu vượt định mức', r.vuotNC * 12, 0) : ''}${r.coBoSung ? so2('Thu nhập bổ sung', r.boSung, c.boSung) : ''}
      ${so2('Cộng', r.vuotNC * 12 + bs, c.sanPham + c.boSung, 'dam')}
      </tbody></table></div>
      ${dau('Tổng cả năm, trước khấu trừ', 'Đồng/năm')}
      ${so2('Lương 12 tháng', r.thang * 12, r.cuThang * 12)}${so2('Tiền trả theo năm', r.vuotNC * 12 + bs, c.sanPham + c.boSung)}${so2('Tổng năm', r.moiNam, c.tong, 'dam')}
      </tbody></table></div>
      <div class="o"><table><caption>Lương một tháng theo quy định mới, đồng</caption><tbody>
      ${h('Lương cơ bản', r.luongCB, `(${hs(n.heSoLuong)} + ${hs(n.pcChucVu)}) × ${tien(p.luongCoSo)} × ${hs(he[0])}`)}
      ${h('Giảng dạy', r.gd, `${hs(r.gioGD)} giờ × ${tien(p.dgGio)}`)}
      ${h('Nghiên cứu', r.nc, `${hs(r.hsNC)} × ${tien(p.dgNC)}`)}
      ${h('Phục vụ', r.pv, `${hs(r.gioPV)} giờ × ${hs(r.hsPV)} × ${tien(p.dgGio)}`)}
      ${h('Chức danh', r.cd)}
            ${h('Giảng dạy vượt định mức', r.vuotGD, n.gioVuot ? `${hs(n.gioVuot)} giờ × ${tien(p.dgGioVuot)}` : '')}
      ${h('Cộng hằng tháng', r.thang, '', 'tong')}
      ${r.vuotNC ? h('Nghiên cứu vượt định mức, cả năm', r.vuotNC * 12, `${r.hsNCNam !== null ? `(${sp.map(s => hs(phanSP(s, p))).join(' + ')} − ${hs(r.hsNC)})` : hs(n.hsNCVuot)} × ${tien(p.dgNCVuot)} × 12 tháng`) : ''}
      ${h('Thu nhập bổ sung cả năm', r.boSung)}
      </tbody></table>${r.thieuViTri ? `<p class="am">Không có vị trí “${ne(r.thieuViTri)}” trong bảng tham số.</p>` : ''}</div>${n.cu.heSoQL || n.cu.dgHC ? `<div class="o"><table><caption>Lương một tháng theo quy định cũ, đồng</caption><tbody>
      ${h('Lương cơ bản', r.luongCB, `(${hs(n.heSoLuong)} + ${hs(n.pcChucVu)}) × ${tien(p.luongCoSo)} × ${hs(he[0])}`)}
      ${h(n.cu.heSoQL ? 'Quản lý' : 'Phục vụ', r.cu.pv, n.cu.heSoQL ? `${hs(n.cu.heSoQL)} × ${tien(p.dgQL)} × ${hs(p.ngayCongNam)} ngày ÷ 12` : `${tien(n.cu.dgHC)} × 8 giờ × ${hs(p.ngayCongNam)} ngày ÷ 12`)}
      ${r.cu.gd + r.cuVuotGD ? h('Giảng dạy', r.cu.gd + r.cuVuotGD) : ''}${r.cu.nc ? h('Nghiên cứu', r.cu.nc) : ''}${h('Chức danh', r.cu.cd)}
      ${h('Cộng hằng tháng', r.cuThang, '', 'tong')}
      </tbody></table></div>` : ''}<div class="day"><span>Hằng tháng</span><span>${tien(r.thang)} đ</span></div>`;
  }

  function veDS() {
    const kq = S.nguoi.map(n => tinh(n, S.thamSo)), t = cong(kq);
    const o = r => [r.luongCB, r.gd, r.nc, r.pv, r.cd, r.vuot, r.tong, r.nam, r.boSung].map(v => `<td>${tien(v)}</td>`).join('') + `<td>${lech(r.chenh.tong)}</td>`;
    const dau = c => `<thead><tr><th scope="col">${c}</th>${['Lương cơ bản', 'Giảng dạy', 'Nghiên cứu', 'Phục vụ', 'Chức danh', 'Vượt định mức', 'Tổng kể cả vượt', 'Tổng năm', 'Bổ sung cả năm', 'Chênh so với cũ'].map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead>`;
    const nhom = ['Quản lý', 'Giảng dạy', 'Chuyên viên'].map(k => [k, kq.filter((_, i) => khoi(S.nguoi[i]) === k)]).filter(x => x[1].length);
const hang = (ten, a, b, m, c, dam) => `<tr${dam ? ' class="dam"' : ''}><td class="xuong">${ten}</td><td>${tien(a)}</td><td>${tien(b)}</td><td>${lech(a - b)}</td><td>${tien(m)}</td><td>${tien(c)}</td><td>${lech(m - c)}</td></tr>`, tg = f => kq.reduce((x, r) => x + f(r), 0);
    $('#p-ds').innerHTML = `<div class="o cuon"><table><caption>So hai quy định, đồng</caption><thead><tr><th scope="col">Họ và tên</th><th scope="col">Hằng tháng, mới</th><th scope="col">Hằng tháng, cũ</th><th scope="col">Chênh tháng</th><th scope="col">Cả năm, mới</th><th scope="col">Cả năm, cũ</th><th scope="col">Chênh năm</th></tr></thead><tbody>
      ${S.nguoi.map((n, i) => hang(ne(n.ten), kq[i].thang, kq[i].cuThang, kq[i].moiNam, kq[i].cuNam.tong)).join('')}${S.khongCong ? '' : hang('Tổng cộng', tg(r => r.thang), tg(r => r.cuThang), tg(r => r.moiNam), tg(r => r.cuNam.tong), true)}</tbody></table></div>
      <div class="o cuon"><table><caption>Từng người, đồng/tháng</caption>${dau('Họ và tên')}<tbody>
      ${S.nguoi.map((n, i) => `<tr><td class="xuong ten"><button class="lien" type="button" data-ai="${i}">${ne(n.ten)}</button><small>${ne(n.chucVu || n.chucDanh)}</small></td>${o(kq[i])}</tr>`).join('')}
      ${S.khongCong ? '' : `<tr class="dam"><td>Tổng cộng</td>${o(t)}</tr>`}</tbody></table></div>
      ${S.khongCong ? '' : `<div class="o cuon"><table><caption>Theo khối, đồng/tháng</caption>${dau('Khối')}<tbody>${nhom.map(([k, ds]) => { const c = cong(ds); return `<tr><td>${k}<small>${ds.length} người, ${hs(Math.round(c.tong / (t.tong || 1) * 1000) / 10)}% quỹ lương</small></td>${o(c)}</tr>`; }).join('')}</tbody></table></div>`}`;
  }

  function veTS() {
    const p = S.thamSo, chung = [['luongCoSo', 't', 'Lương cơ sở'], ['pcNhaGiao', 'h', 'Phụ cấp nhà giáo'], ['dgGio', 't', 'Đơn giá giờ giảng, giờ phục vụ'], ['dgNC', 't', 'Đơn giá nghiên cứu'], ['dgGioVuot', 't', 'Đơn giá giờ giảng vượt'], ['dgNCVuot', 't', 'Đơn giá nghiên cứu vượt'], ['dgGioCu', 't', 'Đơn giá giờ giảng theo quy định cũ'], ['tyLeBH', 'h', 'Tỷ lệ bảo hiểm, công đoàn'], ['soThang', 'h', 'Số tháng chia giờ giảng'], ['gioHC', 'h', 'Giờ phục vụ của chuyên viên'], ['phanChinh', 'h', 'Phần riêng của tác giả chính']];
    $('#p-ts').innerHTML = `<div class="hai"><div class="o"><h2>Mức chung</h2><div class="luoi">${chung.map(([k, l, t]) => oSo('thamSo.' + k, l, t)).join('')}</div></div>
      <div><div class="o"><h2>Hệ số nghiên cứu</h2><div class="luoi">${Object.entries(TEN_NC).map(([k, t]) => oSo('thamSo.heSoNC.' + k, 'h', t)).join('')}</div></div>
      <div class="o"><h2>Lương chức danh, đồng/tháng</h2><div class="luoi">${Object.entries(TEN_CD).map(([k, t]) => oSo('thamSo.luongCD.' + k, 't', t)).join('')}</div></div></div></div>
      <div class="o cuon"><table class="vt"><caption>Định mức theo vị trí</caption><thead><tr><th scope="col">Vị trí</th><th scope="col">Hệ số vị trí</th><th scope="col">Tỷ lệ định mức</th><th scope="col">Giờ giảng/năm</th><th scope="col">Giờ phục vụ/tháng</th></tr></thead><tbody>
      ${p.viTri.map((v, i) => `<tr><td>${ne(v.ten)}</td>${[['heSo', 'hệ số vị trí'], ['tyLe', 'tỷ lệ định mức'], ['gioGD', 'giờ giảng một năm'], ['gioPV', 'giờ phục vụ một tháng']].map(([k, t]) => `<td>${oSo(`thamSo.viTri.${i}.${k}`, 'h', '', `${v.ten}, ${t}`)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function veDC() {
    if (!S.doiChieu) return;
    const v = x => (x === null ? 'trống' : Math.abs(x) >= 1000 ? tien(x) : hs(x)), ds = S.doiChieu.flatMap(d => d.lech.map(l => ({ ...l, sheet: d.ten })));
    $('#p-dc').innerHTML = `<div class="o"><table><caption>Số tính lại so với số trong file</caption><thead><tr><th scope="col">Sheet</th><th scope="col">Số ô so</th><th scope="col">Khớp</th><th scope="col">Lệch</th></tr></thead><tbody>${S.doiChieu.map(d => `<tr><td class="xuong">${ne(d.ten)}</td><td>${d.tong}</td><td>${d.tong - d.lech.length}</td><td>${d.lech.length}</td></tr>`).join('')}</tbody></table></div>
      ${ds.length ? `<div class="o cuon"><table><caption>Các ô lệch</caption><thead><tr><th scope="col">Ô</th><th scope="col" class="trai">Sheet</th><th scope="col" class="trai">Dòng</th><th scope="col">Trong file</th><th scope="col">Tính lại</th></tr></thead><tbody>${ds.map(l => `<tr><td>${l.o}</td><td class="trai">${ne(l.sheet)}</td><td class="trai">${ne(l.ai)}</td><td>${v(l.excel)}</td><td>${v(l.web)}</td></tr>`).join('')}</tbody></table></div>` : ''}
      ${S.canhBao.length ? `<div class="o"><h2>Chỗ cần xem trong file</h2><ul>${S.canhBao.map(c => `<li>${ne(c)}</li>`).join('')}</ul></div>` : ''}`;
  }

  const VE = { tinh: veTinh, ds: veDS, ts: veTS, dc: veDC };
  let tab = 'tinh';
  function mo(t) {
    tab = t;
    for (const k in VE) { $('#p-' + k).hidden = k !== t; $('#tab-' + k).setAttribute('aria-selected', k === t); $('#tab-' + k).tabIndex = k === t ? 0 : -1; }
    VE[t]();
  }
  function dau() { $('#nguon').textContent = S.tep || 'Số ví dụ'; $('#tab-dc').hidden = !S.doiChieu; }
  const bao = (s, loi) => { $('#bao').textContent = s; $('#bao').className = 'khung' + (loi ? ' loi' : ''); };

  function xuat() {
    const p = S.thamSo, kq = S.nguoi.map(n => tinh(n, p)), t = cong(kq), n0 = 4, n1 = 3 + kq.length;
    const T = "'Tham số'!$C$", dongChung = [['Lương cơ sở', p.luongCoSo, 'n'], ['Phụ cấp nhà giáo', p.pcNhaGiao, 's'], ['Đơn giá giờ giảng, giờ phục vụ', p.dgGio, 'n'], ['Đơn giá nghiên cứu', p.dgNC, 'n'], ['Đơn giá giờ giảng vượt', p.dgGioVuot, 'n'], ['Đơn giá nghiên cứu vượt', p.dgNCVuot, 'n'], ['Số tháng chia giờ giảng', p.soThang, 's'], ['Giờ phục vụ của chuyên viên', p.gioHC, 's']];
    const h = ds => ds.map(v => ({ k: 'h', v })), c = v => ({ k: 'c', v }), tn = (v, f, k) => ({ k: k || 'n', v, f });
    const luong = [h(['STT', 'Họ và tên', 'Chức vụ', 'Trình độ', 'Chức danh', 'Hệ số lương', 'Phụ cấp chức vụ', 'Thâm niên', 'Phụ cấp nhà giáo', 'Lương cơ bản', 'Giờ giảng', 'Lương giảng dạy', 'Hệ số nghiên cứu', 'Lương nghiên cứu', 'Giờ phục vụ', 'Hệ số vị trí', 'Lương phục vụ', 'Lương chức danh', 'Tổng trong định mức', 'Giờ giảng vượt', 'Hệ số nghiên cứu vượt', 'Lương vượt định mức', 'Tổng tháng', 'Tổng năm', 'Hệ số KPI giả định', 'Thu nhập bổ sung cả năm'])];
    S.nguoi.forEach((n, j) => {
      const r = kq[j], i = n0 + j;
      luong.push([{ k: 'g', v: j + 1 }, c(n.ten), c(n.chucVu), c(n.trinhDo), c(n.chucDanh), tn(n.heSoLuong, 0, 's'), tn(n.pcChucVu, 0, 's'), tn(n.thamNien, 0, 's'), tn(n.nhaGiao ? p.pcNhaGiao : 0, n.nhaGiao ? T + 5 : 0, 's'),
        tn(r.luongCB, `(F${i}+G${i})*${T}4*(1+H${i}+I${i})`), tn(r.gioGD, 0, 's'), tn(r.gd, `K${i}*${T}6`), tn(r.hsNC, 0, 's'), tn(r.nc, `M${i}*${T}7`), tn(r.gioPV, 0, 's'), tn(r.hsPV, 0, 's'), tn(r.pv, `O${i}*P${i}*${T}6`), tn(r.cd), tn(r.trongDM, `J${i}+L${i}+N${i}+Q${i}+R${i}`),
        tn(n.gioVuot, 0, 's'), tn(r.hsNCVuot, 0, 's'), tn(r.vuot, `T${i}*${T}8+U${i}*${T}9`), tn(r.tong, `S${i}+V${i}`), tn(r.nam, `W${i}*12`), tn(n.hkpi, 0, 's'), tn(r.boSung, `Y${i}*(L${i}+N${i}+Q${i}+V${i})*12`)]);
    });
    const hangTong = (dai, m) => Array.from({ length: dai }, (_, i) => { const k = Xlsx.cot(i); return i === 1 ? { k: 'C', v: 'Tổng cộng' } : k in m ? { k: 'N', v: m[k], f: `SUM(${k}${n0}:${k}${n1})` } : { k: 'C', v: '' }; });
    if (!S.khongCong) luong.push(hangTong(26, { J: t.luongCB, L: t.gd, N: t.nc, Q: t.pv, R: t.cd, S: t.trongDM, V: t.vuot, W: t.tong, X: t.nam, Z: t.boSung }));
    const B = "'Bảng lương'!", ss = [h(['STT', 'Họ và tên', 'Giảng dạy mới', 'Nghiên cứu mới', 'Phục vụ mới', 'Chức danh mới', 'Giảng dạy cũ', 'Nghiên cứu cũ', 'Phục vụ cũ', 'Chức danh cũ', 'Chênh lệch tháng', 'Chênh lệch năm'])];
    S.nguoi.forEach((n, j) => { const r = kq[j], i = n0 + j; ss.push([{ k: 'g', v: j + 1 }, c(n.ten), tn(r.gd, `${B}L${i}`), tn(r.nc, `${B}N${i}`), tn(r.pv, `${B}Q${i}`), tn(r.cd, `${B}R${i}`), tn(r.cu.gd), tn(r.cu.nc), tn(r.cu.pv), tn(r.cu.cd), tn(r.chenh.tong, `SUM(C${i}:F${i})-SUM(G${i}:J${i})`), tn(r.chenh.tong * 12, `K${i}*12`)]); });
    if (!S.khongCong) ss.push(hangTong(12, { C: t.gd, D: t.nc, E: t.pv, F: t.cd, G: t.cu.gd, H: t.cu.nc, I: t.cu.pv, J: t.cu.cd, K: t.chenh.tong, L: t.chenh.tong * 12 }));
    const C = "'So với phương án cũ'!", hn = [h(['STT', 'Họ và tên', 'Lương 12 tháng mới', 'Bổ sung mới', 'Tổng năm mới', 'Lương 12 tháng cũ', 'Giờ giảng vượt cũ', 'Hỗ trợ bài báo, sáng chế cũ', 'Bổ sung cũ', 'Tổng năm cũ', 'Chênh lệch năm'])];
    S.nguoi.forEach((n, j) => { const r = kq[j], u = r.cuNam, i = n0 + j; hn.push([{ k: 'g', v: j + 1 }, c(n.ten), tn(r.nam, `${B}X${i}`), r.coBoSung ? tn(r.boSung, `${B}Z${i}`) : tn(0), tn(r.moiNam, `C${i}+D${i}`), tn(u.luong, `(${B}J${i}+SUM(${C}G${i}:J${i}))*12`), tn(u.vuotGD), tn(u.sanPham), tn(u.boSung), tn(u.tong, `SUM(F${i}:I${i})`), tn(r.chenhNam, `E${i}-J${i}`)]); });
    if (!S.khongCong) { const g = f => kq.reduce((x, r) => x + f(r), 0); hn.push(hangTong(11, { C: t.nam, D: g(r => (r.coBoSung ? r.boSung : 0)), E: g(r => r.moiNam), F: g(r => r.cuNam.luong), G: g(r => r.cuNam.vuotGD), H: g(r => r.cuNam.sanPham), I: g(r => r.cuNam.boSung), J: g(r => r.cuNam.tong), K: g(r => r.chenhNam) })); }
    const ts = [h(['STT', 'Tham số', 'Giá trị']), ...[...dongChung, ...Object.entries(TEN_NC).map(([k, x]) => ['Hệ số nghiên cứu, ' + x[0].toLowerCase() + x.slice(1), p.heSoNC[k], 's']), ...Object.entries(TEN_CD).map(([k, x]) => ['Lương chức danh ' + x.toLowerCase(), p.luongCD[k], 'n'])].map(([a, b, k], i) => [{ k: 'g', v: i + 1 }, c(a), { k, v: b }])];
    const vt = [h(['STT', 'Vị trí', 'Hệ số vị trí', 'Tỷ lệ định mức', 'Giờ giảng một năm', 'Giờ phục vụ một tháng']), ...p.viTri.map((v, i) => [{ k: 'g', v: i + 1 }, c(v.ten), tn(v.heSo, 0, 's'), tn(v.tyLe, 0, 's'), tn(v.gioGD, 0, 's'), tn(v.gioPV, 0, 's')])];
    return Xlsx.ghi([
      { ten: 'Bảng lương', tieuDe: 'BẢNG TÍNH LƯƠNG THEO VỊ TRÍ', rong: [5, 24, 26, 12, 16, 8, 9, 8, 9, 13, 8, 12, 9, 12, 8, 8, 13, 13, 14, 9, 10, 13, 14, 15, 9, 14], hang: luong },
      { ten: 'So với phương án cũ', tieuDe: 'CHÊNH LỆCH SO VỚI PHƯƠNG ÁN CŨ', rong: [5, 26, 13, 13, 14, 14, 13, 13, 14, 14, 15, 16], hang: ss },
      { ten: 'Hai quy định cả năm', tieuDe: 'SO SÁNH TỔNG THU NHẬP CẢ NĂM THEO HAI QUY ĐỊNH', rong: [5, 26, 15, 14, 15, 15, 14, 15, 14, 15, 15], hang: hn },
      { ten: 'Tham số', tieuDe: 'THAM SỐ TÍNH LƯƠNG', rong: [6, 50, 18], hang: ts, doc: true },
      { ten: 'Định mức vị trí', tieuDe: 'ĐỊNH MỨC THEO VỊ TRÍ', rong: [6, 56, 12, 12, 14, 14], hang: vt, doc: true },
    ]);
  }

  document.addEventListener('input', e => {
    const x = e.target, n = S.nguoi[S.chon];
    if (x.dataset.so) {
      const v = docSo(x.value, x.dataset.loai === 't');
      x.classList.toggle('sai', isNaN(v)); x.setAttribute('aria-invalid', isNaN(v));
      if (isNaN(v)) return;
      const [o, k] = tro(x.dataset.so); o[k] = v;
    } else if (x.dataset.chu) {
      n[x.dataset.chu] = x.value;
      if (x.dataset.chu === 'ten') $('#ai').selectedOptions[0].textContent = x.value;
    } else if (x.dataset.co) n[x.dataset.co] = x.checked;
    else if (x.dataset.sp) n.sanPham[x.dataset.sp].ten = x.value;
    else if (x.dataset.chinh) n.sanPham[x.dataset.chinh].chinh = x.checked;
    else return;
    veKQ();
  });
  document.addEventListener('change', async e => {
    const x = e.target;
    if (x.dataset.so && !x.classList.contains('sai')) { const [o, k] = tro(x.dataset.so); x.value = viet(o[k], x.dataset.loai === 't'); }
    if (x.id === 'ai') { S.chon = +x.value; veTinh(); }
    if (x.id !== 'file' || !x.files[0]) return;
    const f = x.files[0]; x.value = '';
    try {
      const d = await Nap.nap(await f.arrayBuffer());
      S = { ...d, chon: 0, tep: f.name };
      const l = d.doiChieu.reduce((s, k) => s + k.lech.length, 0), o = d.doiChieu.reduce((s, k) => s + k.tong, 0);
      bao(`Đã nạp ${d.nguoi.length} người. ${o - l}/${o} ô khớp số trong file.`);
      dau(); mo('ds');
    } catch (err) { bao('Không mở được file. ' + err.message, true); }
  });
  document.addEventListener('click', e => {
    const x = e.target.closest('button');
    if (!x) return;
    if (x.id.startsWith('tab-')) mo(x.id.slice(4));
    else if (x.dataset.ai) { S.chon = +x.dataset.ai; mo('tinh'); scrollTo(0, 0); }
    else if (x.id === 'them') { S.nguoi.push({ ...structuredClone(S.nguoi[S.chon]), ten: 'Người mới', ngaySinh: null, gioVuot: 0, hsNCVuot: 0, sanPham: [], cu: { gd: 0, nc: 0, pv: 0, cd: 0 } }); S.chon = S.nguoi.length - 1; veTinh(); }
    else if (x.id === 'bo') { S.nguoi.splice(S.chon, 1); S.chon = Math.max(0, S.chon - 1); veTinh(); }
    else if (x.id === 'them-sp') { const n = S.nguoi[S.chon]; (n.sanPham ||= []).push({ ten: `Bài báo ${n.sanPham.length + 1}`, heSo: 0, tacGia: 1, chinh: true, hoTro: 0 }); veTinh(); }
    else if (x.dataset.boSp) { S.nguoi[S.chon].sanPham.splice(+x.dataset.boSp, 1); veTinh(); }
    else if (x.id === 'mo-rieng') $('#hop-khoa').showModal();
    else if (x.id === 'dong-khoa') $('#hop-khoa').close();
    else if (x.id === 'xuat') { const a = document.createElement('a'); a.href = URL.createObjectURL(xuat()); a.download = 'bang-tinh-luong.xlsx'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9500); }
  });
  document.addEventListener('keydown', e => {
    if (e.target.getAttribute('role') !== 'tab' || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const ds = [...document.querySelectorAll('[role=tab]:not([hidden])')], t = ds[(ds.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : -1) + ds.length) % ds.length];
    mo(t.id.slice(4)); t.focus();
  });
  // Phần riêng: AES-GCM, khoá suy ra từ mật khẩu bằng PBKDF2. Giải mã trong trình duyệt, không lưu lại.
  async function moKhoa(matKhau) {
    const b = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), K = RIENG;
    const goc = await crypto.subtle.importKey('raw', new TextEncoder().encode(matKhau.trim()), 'PBKDF2', false, ['deriveKey']);
    const khoa = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b(K.muoi), iterations: K.vong }, goc, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b(K.iv) }, khoa, b(K.du))));
  }
  document.addEventListener('submit', async e => {
    e.preventDefault();
    if (e.target.id !== 'form-khoa') return;
    $('#bao-khoa').textContent = 'Đang mở…';
    try {
      const d = await moKhoa($('#mat-khau').value);
      S = { ...d, chon: 0, doiChieu: null, canhBao: [] };
      $('#hop-khoa').close(); $('#mat-khau').value = ''; $('#bao-khoa').textContent = ''; bao(''); dau(); mo('tinh');
    } catch { $('#bao-khoa').textContent = 'Mật khẩu không đúng.'; }
  });
  if (typeof RIENG !== 'undefined' && globalThis.crypto?.subtle) $('#mo-rieng').hidden = false;

  dau(); mo('tinh');
})();

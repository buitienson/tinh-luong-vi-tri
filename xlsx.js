'use strict';
// Đọc và ghi .xlsx ngay trong trình duyệt, không cần thư viện hay máy chủ.
const Xlsx = (() => {
  const giai = new TextDecoder(), ma = new TextEncoder();

  function mucLuc(buf) {
    const d = new DataView(buf);
    let e = buf.byteLength - 22;
    while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('Đây không phải file .xlsx.');
    const m = new Map();
    for (let i = 0, o = d.getUint32(e + 16, true), n = d.getUint16(e + 10, true); i < n; i++) {
      const lt = d.getUint16(o + 28, true);
      m.set(giai.decode(new Uint8Array(buf, o + 46, lt)), { nen: d.getUint16(o + 10, true), dai: d.getUint32(o + 20, true), vt: d.getUint32(o + 42, true) });
      o += 46 + lt + d.getUint16(o + 30, true) + d.getUint16(o + 32, true);
    }
    return async ten => {
      const f = m.get(ten);
      if (!f) return null;
      const s = f.vt + 30 + d.getUint16(f.vt + 26, true) + d.getUint16(f.vt + 28, true);
      const b = new Blob([new Uint8Array(buf, s, f.dai)]);
      return f.nen === 0 ? b.text() : new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    };
  }

  const the = (x, t) => [...x.getElementsByTagNameNS('*', t)];
  const phan = s => new DOMParser().parseFromString(s, 'application/xml');
  // Chữ trong ô, bỏ phần phiên âm <rPh>.
  const chu = x => the(x, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');

  async function doc(buf) {
    const lay = mucLuc(buf);
    const wb = await lay('xl/workbook.xml');
    if (!wb) throw new Error('File không có bảng tính.');
    const rels = new Map(the(phan(await lay('xl/_rels/workbook.xml.rels')), 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target')]));
    const ss = await lay('xl/sharedStrings.xml');
    const chung = ss ? the(phan(ss), 'si').map(chu) : [];
    const ten = the(phan(wb), 'sheet').map(s => ({ ten: s.getAttribute('name'), an: (s.getAttribute('state') || 'visible') !== 'visible', id: s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') }));
    async function sheet(t) {
      const dich = rels.get(t.id);
      const x = phan(await lay(dich.startsWith('/') ? dich.slice(1) : 'xl/' + dich));
      const o = new Map();
      for (const c of the(x, 'c')) {
        const con = n => [...c.children].find(k => k.localName === n);
        const v = con('v'), f = con('f'), k = c.getAttribute('t');
        let g = null;
        if (k === 'inlineStr') g = chu(c);
        else if (v) g = k === 's' ? chung[+v.textContent] : k === 'str' || k === 'e' ? v.textContent : +v.textContent;
        if (g !== null || f) o.set(c.getAttribute('r'), { v: g, f: f ? f.textContent : '', loi: k === 'e' });
      }
      return o;
    }
    return { ten, sheet, ngoai: (await lay('xl/externalLinks/externalLink1.xml')) !== null };
  }

  // ---- ghi ----
  const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
  const crc = b => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
  function goi(files) {
    const ra = [], cd = []; let vt = 0;
    for (const [ten, nd] of files) {
      const t = ma.encode(ten), b = ma.encode(nd), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46)), k = crc(b);
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 0x21, true);
      h.setUint32(14, k, true); h.setUint32(18, b.length, true); h.setUint32(22, b.length, true); h.setUint16(26, t.length, true);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x800, true); c.setUint16(14, 0x21, true);
      c.setUint32(16, k, true); c.setUint32(20, b.length, true); c.setUint32(24, b.length, true); c.setUint16(28, t.length, true); c.setUint32(42, vt, true);
      ra.push(h, t, b); cd.push(c, t); vt += 30 + t.length + b.length;
    }
    const dcd = cd.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, dcd, true); e.setUint32(16, vt, true);
    return new Blob([...ra, ...cd, e], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  const ne = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const cot = i => { let s = ''; for (i++; i; i = (i - 1) / 26 | 0) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
  // Kiểu ô: td tiêu đề trang, h đầu bảng, c chữ, g giữa, n tiền, s hệ số, N tiền đậm, C chữ đậm, d ngày
  const KIEU = { td: 1, h: 2, c: 3, g: 4, n: 5, s: 6, N: 7, C: 8, d: 9 };
  const STYLES = (() => {
    const vien = '<border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border>';
    const xf = (nf, font, b, h, wrap) => `<xf numFmtId="${nf}" fontId="${font}" fillId="0" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"${h ? ` horizontal="${h}"` : ''}${wrap ? ' wrapText="1"' : ''}/></xf>`;
    const font = (sz, b) => `<font>${b ? '<b/>' : ''}<sz val="${sz}"/><name val="Times New Roman"/><family val="1"/></font>`;
    return `<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="0.00##"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts><fonts count="3">${font(11)}${font(11, 1)}${font(14, 1)}</fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>${vien}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="10">${xf(0, 0, 0)}${xf(0, 2, 0, 'center')}${xf(0, 1, 1, 'center', 1)}${xf(0, 0, 1, 'left', 1)}${xf(0, 0, 1, 'center')}${xf(3, 0, 1, 'right')}${xf(164, 0, 1, 'right')}${xf(3, 1, 1, 'right')}${xf(0, 1, 1, 'left', 1)}${xf(165, 0, 1, 'center')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  })();

  // sheets: [{ten, tieuDe, rong:[..], hang:[[{k,v,f}|null]]}], hàng đầu của `hang` là đầu bảng
  function ghi(sheets) {
    const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const o = (c, r, i) => {
      if (!c) return '';
      const a = `<c r="${cot(i)}${r}" s="${KIEU[c.k]}"`, f = c.f ? `<f>${ne(c.f)}</f>` : '';
      if (c.v === null || c.v === undefined || c.v === '') return a + (f ? `>${f}</c>` : '/>');
      return typeof c.v === 'number' ? `${a}>${f}<v>${c.v}</v></c>` : `${a} t="inlineStr"><is><t xml:space="preserve">${ne(c.v)}</t></is></c>`;
    };
    const files = [
      ['[Content_Types].xml', `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${X}<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${sheets.map((s, i) => `<sheet name="${ne(s.ten)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><definedNames>${sheets.map((s, i) => `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${s.ten}'!$3:$3</definedName>`).join('')}</definedNames></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', STYLES],
    ];
    sheets.forEach((s, i) => files.push([`xl/worksheets/sheet${i + 1}.xml`, `${X}<worksheet xmlns="${M}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane xSplit="2" ySplit="3" topLeftCell="C4" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>${s.rong.map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1" ht="24" customHeight="1">${o({ k: 'td', v: s.tieuDe }, 1, 0)}</row>${s.hang.map((h, j) => `<row r="${j + 3}">${h.map((c, k) => o(c, j + 3, k)).join('')}</row>`).join('')}</sheetData><mergeCells count="1"><mergeCell ref="A1:${cot(s.rong.length - 1)}1"/></mergeCells><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="${s.doc ? 9 : 8}" orientation="${s.doc ? 'portrait' : 'landscape'}" fitToWidth="1" fitToHeight="0"/></worksheet>`]));
    return goi(files);
  }

  return { doc, ghi, cot };
})();

// Mẫu in của từng công cụ PrintKit. Mỗi hàm nhận giá trị bảng điều khiển, trả về HTML các trang.
(() => {
  const E = PK.esc, tool = document.body.dataset.tool;
  const mm = v => (+String(v).replace(',', '.') || 0);
  const dots = (label, val, w = '100%') => `<div style="display:flex;gap:2mm;align-items:baseline;width:${w}"><span style="white-space:nowrap">${label}</span><span style="flex:1;border-bottom:0.25mm dotted #555;min-height:5mm;padding-left:1mm">${E(val || '')}</span></div>`;
  const R = {};

  // ---------- giấy kiểm tra ----------
  R['tao-giay-kiem-tra'] = (v, { logo }) => {
    const double = v.size === 'A3d';
    const [W, H] = PK.setPage(double ? 'A3' : v.size, double ? 'landscape' : 'portrait');
    const pw = double ? W / 2 : W, M = 12, fs = pw < 160 ? 3.4 : 4; // cỡ chữ mm
    const ruleOpt = v.lines === 'oly' ? { type: 'oly', ly: 2, n: +v.oly || 4, color: v.color } : { type: 'ngang', gap: mm(v.gap) || 8, color: v.color };
    const names = PK.list(v.names).map(r => r[0]);
    const people = names.length ? names : [''];
    const header = name => {
      const phach = v.phach ? `<div style="border:0.3mm solid #222;padding:2mm 3mm;font-size:${fs * 0.9}mm;display:grid;grid-template-columns:1fr 1fr;gap:1.5mm 6mm">
${dots('Họ và tên:', name)}${dots('Số báo danh:', '')}${dots('Lớp:', v.lop)}${dots('Phòng thi:', '')}${dots('Giám thị 1:', '')}${dots('Giám thị 2:', '')}</div>
<div style="display:flex;align-items:center;gap:2mm;margin:2mm 0;font-size:${fs * 0.75}mm;color:#555"><span style="flex:1;border-top:0.3mm dashed #555"></span>✂ Cắt phách theo đường này<span style="flex:1;border-top:0.3mm dashed #555"></span></div>` : '';
      return `${phach}<div style="display:flex;gap:4mm;align-items:flex-start;font-size:${fs}mm;line-height:1.5">
${logo ? `<img src="${logo}" style="width:16mm;height:16mm;object-fit:contain" alt="">` : ''}
<div style="flex:1.1">${dots('Trường:', v.truong)}${v.phach ? '' : dots('Họ và tên:', name)}${dots('Lớp:', v.lop)}${v.cap === 'dh' ? dots('MSSV:', '') : ''}</div>
<div style="flex:1;text-align:center"><div style="font-weight:700;font-size:${fs * 1.45}mm;letter-spacing:.2mm">${E(v.tieude || 'BÀI KIỂM TRA')}</div><div>Môn: <b>${E(v.mon)}</b></div><div>Thời gian: ${E(v.tg)} phút${v.made ? ` · Mã đề: ${E(v.made)}` : ''}</div>${v.ngay ? `<div>Ngày kiểm tra: ${E(v.ngay)}</div>` : ''}</div></div>
<div style="display:flex;margin-top:3mm;border:0.3mm solid #222;height:${v.cap === '1' ? 24 : 26}mm;font-size:${fs}mm">
<div style="width:34mm;border-right:0.3mm solid #222;text-align:center;padding-top:1mm"><b>Điểm</b></div>
<div style="flex:1;padding:1mm 3mm"><b>Lời phê của giáo viên</b></div></div>
${v.debai ? `<div style="font-size:${fs}mm;margin-top:3mm;white-space:pre-wrap"><b>Đề bài:</b> ${E(v.debai)}</div>` : ''}`;
    };
    // vùng kẻ dòng: đặt bằng flex, nền SVG vẽ theo kích thước khối
    const area = (h, top) => `<div style="position:absolute;left:${M}mm;right:${M}mm;top:${top}mm;bottom:${M}mm">${PK.rules(pw - 2 * M, h, { x: 0, y: 0, width: pw - 2 * M, height: h }, { ...ruleOpt, margin: v.margin ? 10 : 0 })}</div>`;
    const headH = (v.phach ? 34 : 0) + 24 + (v.cap === '1' ? 24 : 26) + 3 + (v.debai ? 12 + Math.ceil(v.debai.length / 70) * 6 : 0);
    const front = name => `<div style="position:absolute;left:${M}mm;right:${M}mm;top:${M}mm">${header(name)}</div>${area(H - M - (M + headH + 4), M + headH + 4)}`;
    const back = () => area(H - 2 * M, M);
    const half = (inner, x) => `<div style="position:absolute;top:0;bottom:0;left:${x}mm;width:${pw}mm">${inner}</div>`;
    let out = '';
    for (const n of people) {
      if (double) {
        out += PK.sheet(W, H, half(front(n), 0) + half(back(), pw) + `<div style="position:absolute;left:${pw}mm;top:0;bottom:0;border-left:0.2mm dashed #bbb"></div>`);
        if (v.back) out += PK.sheet(W, H, half(back(), 0) + half(back(), pw));
      } else {
        out += PK.sheet(W, H, front(n));
        if (v.back) out += PK.sheet(W, H, back());
      }
    }
    return out;
  };

  // ---------- bìa (tiểu luận / báo cáo / nhóm) ----------
  const FRAMES = {
    none: () => '',
    single: () => `<div style="position:absolute;inset:12mm;border:0.6mm solid #1b2140"></div>`,
    double: () => `<div style="position:absolute;inset:10mm;border:0.8mm solid #1b2140"></div><div style="position:absolute;inset:12.5mm;border:0.3mm solid #1b2140"></div>`,
    classic: c => `<div style="position:absolute;inset:10mm;border:2.2mm solid ${c}"></div><div style="position:absolute;inset:13.5mm;border:0.4mm solid ${c}"></div>`,
    corner: c => { const k = (t, l, r) => `<div style="position:absolute;${t};${l};width:22mm;height:22mm;border:${r}"></div>`; return `<div style="position:absolute;inset:12mm;border:0.4mm solid ${c}"></div>` + k('top:9mm', 'left:9mm', `0;border-top:1.6mm solid ${c};border-left:1.6mm solid ${c}`) + k('top:9mm', 'right:9mm', `0;border-top:1.6mm solid ${c};border-right:1.6mm solid ${c}`) + k('bottom:9mm', 'left:9mm', `0;border-bottom:1.6mm solid ${c};border-left:1.6mm solid ${c}`) + k('bottom:9mm', 'right:9mm', `0;border-bottom:1.6mm solid ${c};border-right:1.6mm solid ${c}`); }
  };
  function cover(v, logo, opts) {
    const [W, H] = PK.setPage('A4', 'portrait');
    const font = v.font === 'sans' ? 'Arial,Helvetica,sans-serif' : '"Times New Roman",Tinos,serif';
    const col = v.color || '#1b2140';
    const info = opts.rows.filter(([l, x]) => l && x).map(([l, x]) => `<tr><td style="padding:1mm 4mm 1mm 0;white-space:nowrap;vertical-align:top">${E(l)}:</td><td style="padding:1mm 0;font-weight:700">${E(x)}</td></tr>`).join('');
    const members = opts.members && opts.members.length ? `<table style="border-collapse:collapse;margin:0 auto;font-size:4mm;min-width:120mm"><thead><tr>${['STT', 'Họ và tên', 'MSSV'].map(h => `<th style="border:0.3mm solid #333;padding:1.2mm 2.5mm">${h}</th>`).join('')}</tr></thead><tbody>${opts.members.slice(0, opts.maxOnCover).map((m, i) => `<tr><td style="border:0.3mm solid #333;padding:1mm 2mm;text-align:center">${i + 1}</td><td style="border:0.3mm solid #333;padding:1mm 3mm">${E(m[0])}</td><td style="border:0.3mm solid #333;padding:1mm 3mm;text-align:center">${E(m[1] || '')}</td></tr>`).join('')}</tbody></table>${opts.members.length > opts.maxOnCover ? `<p style="text-align:center;font-size:3.6mm;margin:2mm 0 0">(Danh sách đầy đủ ở trang sau)</p>` : ''}` : '';
    const inner = `${(FRAMES[v.frame] || FRAMES.double)(col)}
<div style="position:absolute;inset:22mm 24mm 20mm;display:flex;flex-direction:column;align-items:center;text-align:center;font-family:${font};color:#111">
${v.cap1 ? `<div style="font-size:4.6mm;font-weight:700;text-transform:uppercase">${E(v.cap1)}</div>` : ''}
<div style="font-size:4.8mm;font-weight:700;text-transform:uppercase">${E(v.truong)}</div>
${v.khoa ? `<div style="font-size:4.6mm;font-weight:700;text-transform:uppercase">${E(v.khoa)}</div>` : ''}
<div style="width:40mm;border-top:0.4mm solid #111;margin:2mm 0 0"></div>
<div style="height:${logo ? 40 : 18}mm;display:flex;align-items:center;justify-content:center;margin:${logo ? 8 : 6}mm 0">${logo ? `<img src="${logo}" style="max-height:40mm;max-width:60mm;object-fit:contain" alt="">` : ''}</div>
<div style="font-size:${opts.typeSize || 9}mm;font-weight:700;color:${col};text-transform:uppercase;letter-spacing:.3mm">${E(opts.type)}</div>
${opts.sub ? `<div style="font-size:5.2mm;margin-top:3mm;text-transform:uppercase;font-weight:700">${E(opts.sub)}</div>` : ''}
<div style="margin:9mm 0 0;font-size:5mm">ĐỀ TÀI:</div>
<div style="font-size:${v.detai && v.detai.length > 80 ? 6 : 7}mm;font-weight:700;text-transform:uppercase;line-height:1.3;margin:2mm 0 0;max-width:150mm">${E(v.detai)}</div>
<div style="flex:1;min-height:8mm"></div>
${members}
${info ? `<table style="font-size:4.4mm;text-align:left;margin:${members ? 5 : 0}mm 0 0 ${members ? 0 : 38}mm;align-self:${members ? 'center' : 'flex-start'}">${info}</table>` : ''}
<div style="flex:1;min-height:6mm"></div>
<div style="font-size:4.4mm;font-weight:700">${E(v.noi)}${v.noi && v.thoigian ? ', ' : ''}${E(v.thoigian)}</div></div>`;
    let out = PK.sheet(W, H, inner);
    if (opts.members && opts.members.length && opts.taskPage) {
      const rows = opts.members.map((m, i) => `<tr><td style="text-align:center">${i + 1}</td><td>${E(m[0])}</td><td style="text-align:center">${E(m[1] || '')}</td><td>${E(m[2] || '')}</td><td style="text-align:center">${E(m[3] || '')}</td><td></td></tr>`).join('');
      out += PK.sheet(W, H, `<div style="position:absolute;inset:20mm 18mm;font-family:${font};font-size:4mm">
<h2 style="text-align:center;font-size:5.4mm;margin:0 0 6mm;text-transform:uppercase">Bảng phân công nhiệm vụ và đánh giá mức độ hoàn thành</h2>
<p style="margin:0 0 4mm">Đề tài: <b>${E(v.detai)}</b></p>
<style>.tk td,.tk th{border:0.3mm solid #333;padding:1.6mm 2mm;vertical-align:top}</style>
<table class="tk" style="border-collapse:collapse;width:100%"><thead><tr><th style="width:10mm">STT</th><th>Họ và tên</th><th style="width:26mm">MSSV</th><th>Nhiệm vụ</th><th style="width:24mm">Mức độ hoàn thành</th><th style="width:22mm">Ký tên</th></tr></thead><tbody>${rows}</tbody></table>
<p style="margin-top:8mm;text-align:right">Nhóm trưởng<br><br><br><br>(Ký và ghi rõ họ tên)</p></div>`);
    }
    return out;
  }
  R['tao-bia-tieu-luan'] = (v, { logo }) => cover(v, logo, { type: v.loai || 'TIỂU LUẬN', sub: v.mon ? 'Môn: ' + v.mon : '', rows: [['Giảng viên hướng dẫn', v.gv], ['Sinh viên thực hiện', v.sv], ['MSSV', v.mssv], ['Lớp', v.lop]] });
  R['bia-tieu-luan-nhom'] = (v, { logo }) => {
    const members = PK.list(v.members);
    return cover(v, logo, { type: v.loai || 'TIỂU LUẬN', sub: v.mon ? 'Môn: ' + v.mon : '', rows: [['Giảng viên hướng dẫn', v.gv], ['Nhóm', v.nhom], ['Lớp', v.lop]], members, maxOnCover: 8, taskPage: v.task });
  };
  R['tao-bia-bao-cao'] = (v, { logo }) => cover(v, logo, { type: v.loai, sub: v.sub, typeSize: v.loai && v.loai.length > 22 ? 7.5 : 9, rows: [[v.l1, v.v1], [v.l2, v.v2], [v.l3, v.v3], [v.l4, v.v4]] });

  // ---------- phiếu trả lời trắc nghiệm ----------
  R['tao-phieu-tra-loi-trac-nghiem'] = v => {
    const [W, H] = PK.setPage('A4', 'portrait');
    const P = { toan: [12, 4, 6], khtn: [18, 4, 6], custom: [Math.max(0, Math.min(200, +v.n1 || 0)), Math.max(0, Math.min(8, +v.n2 || 0)), Math.max(0, Math.min(12, +v.n3 || 0))] }[v.preset] || [40, 0, 0];
    const [n1, n2, n3] = P, opts = v.opt === '5' ? 'ABCDE' : 'ABCD', d = mm(v.bubble) || 4.2, M = 10;
    const ink = '#c2185b'; // màu mực đỏ như phiếu thi in sẵn
    let s = '', pages = [], y;
    const T = (x, yy, t, sz = 3, anchor = 'start', w = 400, col = '#111') => `<text x="${x}" y="${yy}" font-size="${sz}" text-anchor="${anchor}" font-weight="${w}" fill="${col}" font-family="Arial,Helvetica,sans-serif">${E(t)}</text>`;
    const B = (cx, cy, t) => `<circle cx="${cx}" cy="${cy}" r="${d / 2}" fill="none" stroke="${ink}" stroke-width="0.22"/>${t ? `<text x="${cx}" y="${cy + d * 0.18}" font-size="${d * 0.52}" text-anchor="middle" fill="${ink}" font-family="Arial,sans-serif">${t}</text>` : ''}`;
    const newPage = () => { if (s) pages.push(s); s = ''; y = M; };
    newPage();
    // phần đầu phiếu
    s += T(W / 2, y + 6, v.title || 'PHIẾU TRẢ LỜI TRẮC NGHIỆM', 5.2, 'middle', 700);
    if (v.kythi) s += T(W / 2, y + 11.5, v.kythi, 3.6, 'middle');
    y += 16;
    const lines = [['Họ và tên thí sinh:', 125], ['Lớp:', 60], ['Môn thi:', 60], ['Phòng thi:', 60], ['Chữ ký giám thị:', 125]];
    let ly = y + 4; for (const [l, w] of lines) { s += T(M, ly, l, 3.4) + `<line x1="${M + 30}" y1="${ly + 0.8}" x2="${M + w}" y2="${ly + 0.8}" stroke="#555" stroke-width="0.2" stroke-dasharray="0.6 0.6"/>`; ly += 7.5; }
    // SBD và mã đề dạng tô
    const grid = (x0, cols, label) => {
      const cw = d + 1.1; let g = T(x0 + cols * cw / 2, y + 2, label, 3.2, 'middle', 700);
      g += `<rect x="${x0}" y="${y + 3.5}" width="${cols * cw}" height="${d + 1}" fill="none" stroke="${ink}" stroke-width="0.25"/>`;
      for (let c = 0; c < cols; c++) { if (c) g += `<line x1="${x0 + c * cw}" y1="${y + 3.5}" x2="${x0 + c * cw}" y2="${y + 4.5 + d}" stroke="${ink}" stroke-width="0.15"/>`; for (let r = 0; r < 10; r++) g += B(x0 + c * cw + cw / 2, y + 6.5 + d + r * (d + 0.9), r); }
      return g;
    };
    const sbdX = W - M - (6 + 3) * (d + 1.1) - 6;
    s += grid(sbdX, 6, 'Số báo danh') + grid(W - M - 3 * (d + 1.1), 3, 'Mã đề');
    y = Math.max(ly, y + 7 + d + 10 * (d + 0.9)) + 3;
    const ensure = h => { if (y + h > H - M) newPage(); };
    const sectionTitle = t => { ensure(12); s += `<rect x="${M}" y="${y}" width="${W - 2 * M}" height="6" fill="${ink}" opacity=".1"/>` + T(M + 2, y + 4.3, t, 3.6, 'start', 700, ink); y += 9; };
    // Phần I
    if (n1) {
      sectionTitle(`PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn (${n1} câu)`);
      const cols = Math.max(1, Math.min(6, +v.cols || 4)), rowH = d + 1.6, colW = (W - 2 * M) / cols, block = 10;
      for (let b0 = 0; b0 < n1;) {
        const rowsHere = Math.min(block, Math.ceil((n1 - b0) / cols)); // số hàng trong dải này, chia đều các cột
        ensure(rowsHere * rowH + 6);
        for (let c = 0; c < cols; c++) {
          const x0 = M + c * colW, inCol = Math.max(0, Math.min(rowsHere, n1 - b0 - c * rowsHere));
          if (!inCol) continue;
          for (let r = 0; r < inCol; r++) {
            const q = b0 + c * rowsHere + r;
            const cy = y + 3 + r * rowH + d / 2;
            s += T(x0 + 7, cy + 1.1, q + 1, 3.2, 'end', 700);
            for (let k = 0; k < opts.length; k++) s += B(x0 + 9.5 + d / 2 + k * (d + 1.3), cy, opts[k]);
          }
          s += `<rect x="${x0 + 1}" y="${y + 1}" width="${colW - 2}" height="${inCol * rowH + 3}" fill="none" stroke="${ink}" stroke-width="0.2"/>`;
        }
        b0 += rowsHere * cols;
        y += rowsHere * rowH + 8;
      }
    }
    // Phần II: đúng/sai
    if (n2) {
      sectionTitle(`PHẦN II. Câu trắc nghiệm đúng sai (${n2} câu)`);
      const per = Math.min(4, n2), cw = (W - 2 * M) / per, h = 4 * (d + 1.4) + 10;
      for (let q0 = 0; q0 < n2; q0 += per) {
        ensure(h + 2);
        for (let i = 0; i < per && q0 + i < n2; i++) {
          const x0 = M + i * cw;
          s += `<rect x="${x0 + 1}" y="${y}" width="${cw - 2}" height="${h}" fill="none" stroke="${ink}" stroke-width="0.2"/>` + T(x0 + cw / 2, y + 4.5, 'Câu ' + (q0 + i + 1), 3.4, 'middle', 700);
          s += T(x0 + cw / 2 - 1, y + 9, 'Đúng', 2.8, 'middle') + T(x0 + cw / 2 + d + 4, y + 9, 'Sai', 2.8, 'middle');
          'abcd'.split('').forEach((l, r) => { const cy = y + 12 + r * (d + 1.4); s += T(x0 + cw / 2 - d - 6, cy + 1, l + ')', 3.2, 'middle', 700) + B(x0 + cw / 2 - 1, cy, '') + B(x0 + cw / 2 + d + 4, cy, ''); });
        }
        y += h + 4;
      }
    }
    // Phần III: trả lời ngắn
    if (n3) {
      sectionTitle(`PHẦN III. Câu trắc nghiệm trả lời ngắn (${n3} câu)`);
      const per = Math.min(6, n3), cw = (W - 2 * M) / per, cell = d + 0.9, h = 12 * cell + 12;
      for (let q0 = 0; q0 < n3; q0 += per) {
        ensure(h + 2);
        for (let i = 0; i < per && q0 + i < n3; i++) {
          const x0 = M + i * cw, gx = x0 + (cw - 4 * cell) / 2;
          s += `<rect x="${x0 + 1}" y="${y}" width="${cw - 2}" height="${h}" fill="none" stroke="${ink}" stroke-width="0.2"/>` + T(x0 + cw / 2, y + 4.5, 'Câu ' + (q0 + i + 1), 3.4, 'middle', 700);
          s += `<rect x="${gx}" y="${y + 6}" width="${4 * cell}" height="${cell}" fill="none" stroke="${ink}" stroke-width="0.25"/>`;
          for (let c = 0; c < 4; c++) {
            const cx = gx + c * cell + cell / 2; let row = 0;
            const yy = r => y + 7.5 + cell + r * cell + cell / 2;
            if (c === 0) s += B(cx, yy(0), '−'); row = 1;
            if (c === 1 || c === 2) s += B(cx, yy(1), ',');
            for (let k = 0; k <= 9; k++) s += B(cx, yy(2 + k), k);
          }
        }
        y += h + 4;
      }
    }
    pages.push(s);
    return pages.map(p => PK.sheet(W, H, `<svg class="bg" viewBox="0 0 ${W} ${H}">${p}</svg>`)).join('').repeat(Math.max(1, Math.min(10, +v.copies || 1)));
  };

  // ---------- giấy mời họp phụ huynh ----------
  R['giay-moi-hop-phu-huynh'] = v => {
    const per = +v.per || 2, [W, H] = PK.setPage('A4', per === 2 ? 'portrait' : per === 4 ? 'landscape' : 'portrait');
    const cw = per === 4 ? W / 2 : W, ch = per === 1 ? H : H / 2, k = per === 1 ? 1.25 : per === 2 ? 1 : 0.78;
    const names = PK.list(v.names).map(r => r[0]); const list = names.length ? names : [''];
    let qr = ''; if (v.diachi && window.qrcode) { const q = qrcode(0, 'M'); q.addData('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v.diachi)); q.make(); qr = q.createDataURL(4, 1); }
    const card = name => `<div style="position:absolute;inset:${8 * k}mm ${10 * k}mm;font-size:${3.6 * k}mm;line-height:1.45;font-family:'Times New Roman',Tinos,serif;color:#111">
<div style="display:flex;justify-content:space-between;text-align:center;gap:4mm"><div style="font-weight:700;text-transform:uppercase;max-width:45%">${E(v.truong)}<div style="font-weight:400;text-transform:none">Lớp ${E(v.lop)}</div></div>
<div><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><div><b><u>Độc lập - Tự do - Hạnh phúc</u></b></div></div></div>
<div style="text-align:center;font-weight:700;font-size:${5 * k}mm;margin:${3 * k}mm 0 ${2 * k}mm">GIẤY MỜI HỌP PHỤ HUYNH HỌC SINH</div>
<div>Kính gửi: Quý phụ huynh em <b>${E(name) || '..................................................'}</b>, lớp ${E(v.lop)}.</div>
<div style="margin-top:1mm">Nhà trường và giáo viên chủ nhiệm lớp ${E(v.lop)} trân trọng kính mời Quý phụ huynh đến dự cuộc họp phụ huynh học sinh.</div>
<div><b>Thời gian:</b> ${E(v.thoigian)}</div><div><b>Địa điểm:</b> ${E(v.diadiem)}</div>
${v.noidung ? `<div><b>Nội dung:</b> <span style="white-space:pre-wrap">${E(v.noidung)}</span></div>` : ''}
<div style="margin-top:1mm">Rất mong Quý phụ huynh sắp xếp thời gian đến dự đầy đủ và đúng giờ.</div>
<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:${2 * k}mm">
<div style="text-align:center;font-size:${2.8 * k}mm">${qr ? `<img src="${qr}" style="width:${18 * k}mm;height:${18 * k}mm;image-rendering:pixelated" alt=""><div>Quét để xem đường đi</div>` : ''}</div>
<div style="text-align:center"><i>${E(v.noi)}${v.noi ? ', ' : ''}ngày ${E(v.ngay) || '..... tháng ..... năm .....'}</i><div><b>GIÁO VIÊN CHỦ NHIỆM</b></div><div style="height:${12 * k}mm"></div><div><b>${E(v.gvcn)}</b></div></div></div></div>`;
    let out = '';
    for (let i = 0; i < list.length; i += per) {
      let inner = '';
      for (let j = 0; j < per; j++) {
        const n = list[i + j]; if (n === undefined && names.length) break;
        const x = per === 4 ? (j % 2) * cw : 0, yy = per === 1 ? 0 : per === 2 ? j * ch : Math.floor(j / 2) * ch;
        inner += `<div style="position:absolute;left:${x}mm;top:${yy}mm;width:${cw}mm;height:${ch}mm">${card(n || '')}</div>`;
      }
      if (per >= 2) inner += `<div style="position:absolute;left:0;right:0;top:${ch}mm;border-top:0.2mm dashed #999"></div>`;
      if (per === 4) inner += `<div style="position:absolute;top:0;bottom:0;left:${cw}mm;border-left:0.2mm dashed #999"></div>`;
      out += PK.sheet(W, H, inner);
    }
    return out;
  };

  // ---------- giấy in: ô ly, kẻ ngang, chấm bi ----------
  const paper = (v, opt) => {
    const [W, H] = PK.setPage(v.size, v.orient);
    const m = mm(v.lề) || mm(v.le) || 10, top = v.head ? m + 12 : m;
    const head = v.head ? `<div style="position:absolute;left:${m}mm;right:${m}mm;top:${m}mm;display:flex;gap:6mm;font:3.6mm Arial,sans-serif;color:#444">${dots('Họ tên:', '', '60%')}${dots('Ngày:', '', '40%')}</div>` : '';
    const area = { x: m, y: top, width: W - 2 * m, height: H - top - m };
    let extra = '';
    if (opt.type === 'ngang' && v.cornell) { // ghi chú Cornell: cột gợi ý bên trái + khung tóm tắt dưới
      extra = `<svg class="bg" viewBox="0 0 ${W} ${H}"><line x1="${m + 55}" y1="${top}" x2="${m + 55}" y2="${H - m - 45}" stroke="#e0312b" stroke-width="0.35"/><line x1="${m}" y1="${H - m - 45}" x2="${W - m}" y2="${H - m - 45}" stroke="#e0312b" stroke-width="0.45"/></svg><div style="position:absolute;left:${m + 1}mm;top:${H - m - 44}mm;font:3mm Arial;color:#888">Tóm tắt</div><div style="position:absolute;left:${m + 1}mm;top:${top - 4}mm;font:3mm Arial;color:#888">Gợi ý</div>`;
    }
    const n = Math.max(1, Math.min(20, +v.pages || 1));
    return PK.sheet(W, H, PK.rules(W, H, area, { ...opt, color: v.color, weight: mm(v.weight) || 0.2, margin: v.margin ? mm(v.marginAt) || 20 : 0 }) + head + extra).repeat(n);
  };
  R['tao-giay-o-ly'] = v => paper(v, v.kind === 'vuong' ? { type: 'vuong', gap: mm(v.ly) || 5, major: 0 } : { type: 'oly', ly: mm(v.ly) || 2, n: +v.n || 4 });
  R['tao-giay-ke-ngang'] = v => paper(v, { type: 'ngang', gap: mm(v.gap) || 8, dash: v.dash });
  R['tao-giay-cham-bi'] = v => paper(v, { type: 'cham', gap: mm(v.gap) || 5, dot: (mm(v.dot) || 0.5) / 2 });

R['tao-nhan-vo'] = v => {
    const [w,h] = PK.setPage('A4','portrait');
    const names = v.names.split(/\n/).map(s => s.trim()).filter(Boolean);
    if ([v.school,v.grade,v.subject,...names].some(s => s.length > 32))
      return '<p role="alert">Rút gọn mỗi tên, trường, lớp và môn còn tối đa 32 ký tự để vừa nhãn.</p>';
    const labels = names.length ? names.flatMap(s => Array(+v.copies).fill(s)) : Array(10).fill('');
    const pages = [];
    for (let i=0; i<labels.length; i+=10) {
      const cards = labels.slice(i,i+10).map(name =>
        '<div style="border:.25mm dashed #738291;padding:2mm;height:54mm;box-sizing:border-box">'+
        '<div style="height:100%;display:flex;flex-direction:column;justify-content:space-evenly;border:.6mm double #175a65;padding:2mm 5mm;border-radius:3mm;overflow-wrap:anywhere">'+
        '<b style="color:#175a65">Trường '+E(v.school)+'</b>'+dots('Họ tên',name)+dots('Lớp',v.grade)+dots('Môn',v.subject)+'</div></div>');
      pages.push(PK.sheet(w,h,'<div style="position:absolute;inset:12mm 11mm;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;font:3.6mm/1.5 Arial">'+cards.join('')+'</div>'));
    }
    return pages.join('');
  };

  R['tao-phieu-thuc-hanh'] = v => {
    const [w,h] = PK.setPage('A4','portrait');
    const cols = v.columns.split(/\n/).map(s => s.trim()).filter(Boolean);
    if (cols.length < 2 || cols.length > 5) return '<p role="alert">Cần từ 2 đến 5 tên cột.</p>';
    if (v.topic.length > 60 || v.goal.length > 140 || cols.some(s => s.length > 24))
      return '<p role="alert">Dùng tên bài tối đa 60 ký tự, câu hỏi 140 ký tự và tên cột 24 ký tự.</p>';
    const row = cells => '<div style="display:grid;grid-template-columns:13mm repeat('+cols.length+',1fr)">'+
      cells.map(s => '<div style="border:.2mm solid #465768;min-height:10mm;padding:1mm;text-align:center;overflow-wrap:anywhere">'+E(s)+'</div>').join('')+'</div>';
    const lines = n => '<div style="height:9mm;border-bottom:.2mm dotted #777"></div>'.repeat(n);
    return PK.sheet(w,h,'<div style="position:absolute;inset:14mm;font:4mm/1.45 Arial;overflow-wrap:anywhere">'+
      '<b>PHIẾU THỰC HÀNH &nbsp; / &nbsp; VietSTEM</b><div style="font:bold 6mm Arial;margin:4mm 0">'+E(v.topic)+'</div>'+
      dots('Nhóm / Lớp / Ngày','')+'<p>'+E(v.goal)+'</p><b>1. Dự đoán</b>'+lines(2)+
      '<p><b>2. Bảng số liệu</b></p>'+row(['Lần',...cols])+
      Array.from({length:+v.rows},(_,i) => row([i+1,...cols.map(()=>'')])).join('')+
      '<p><b>3. Kết luận và nguồn sai số</b></p>'+lines(4)+'</div>');
  };

  if (R[tool]) PK.init(R[tool]);
})();

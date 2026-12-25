// Logic từng công cụ MathKit, chọn theo <body data-tool="...">
(() => {
  const { Fr, F, raw, frac, v, sq, sub, num, fmt, esc, surd, simpSqrt, gcd, lcm, $, live } = MK;
  const out = $('#out'), tool = document.body.dataset.tool;
  const show = h => out && (out.innerHTML = h);
  const err = m => show(`<p class="err">${esc(m)}</p>`);
  const fracsIn = t => (String(t).match(/-?\d+\s*\/\s*-?\d+|-?\d+(?:[.,]\d+)?/g) || []).map(s => Fr.of(s.replace(/\s/g, '')));
  const T = {};

  // ---------- phân tích thừa số nguyên tố ----------
  function factor(n) { const f = []; let m = Math.abs(n); for (let p = 2; p * p <= m; p++) { let e = 0; while (m % p === 0) { m /= p; e++; } if (e) f.push([p, e]); } if (m > 1) f.push([m, 1]); return f; }
  const fstr = f => f.length ? f.map(([p, e]) => e > 1 ? `${p}<sup>${e}</sup>` : p).join(' · ') : '1';
  const ints = t => { const a = MK.numbers(t); if (!a.length) throw new Error('Hãy nhập ít nhất hai số.'); a.forEach(x => { if (!Number.isInteger(x) || x <= 0) throw new Error('Chỉ nhập số tự nhiên lớn hơn 0.'); if (x > 1e9) throw new Error('Số quá lớn (tối đa 1 tỉ).'); }); return a; };

  // ---------- 1. quy đồng mẫu số ----------
  T['quy-dong-mau-so'] = () => {
    const run = () => {
      try {
        const fs0 = fracsIn($('#f').value); if (fs0.length < 2) return show('<p class="note">Nhập ít nhất hai phân số, ví dụ 3/4, 5/6, 7/9.</p>');
        const reduce = $('#rg').checked;
        const orig = (String($('#f').value).match(/-?\d+\s*\/\s*-?\d+|-?\d+(?:[.,]\d+)?/g) || []).map(s => { const m = s.replace(/\s/g, '').match(/^(-?\d+)\/(-?\d+)$/); return m ? [+m[1], +m[2]] : [Fr.of(s).n, Fr.of(s).d]; });
        orig.forEach(([, d]) => { if (!d) throw new Error('Mẫu số phải khác 0.'); });
        const norm = orig.map(([n, d]) => d < 0 ? [-n, -d] : [n, d]);
        const use = reduce ? fs0.map(f => [f.n, f.d]) : norm;
        const changed = reduce && norm.some(([n, d], i) => n !== use[i][0] || d !== use[i][1]);
        const dens = use.map(x => x[1]), M = dens.reduce(lcm);
        const facs = [...new Set(dens)].map(d => `${d} = ${fstr(factor(d))}`).join('; ');
        const res = use.map(([n, d]) => [n * (M / d), M]);
        show(`<div class="big">${res.map(([n, d]) => raw(n, d)).join('<span class="sep">;</span>')}</div>
<ol class="steps">
${changed ? `<li>Rút gọn các phân số chưa tối giản: ${norm.map(([n, d], i) => n !== use[i][0] || d !== use[i][1] ? `${raw(n, d)} = ${raw(...use[i])}` : '').filter(Boolean).join(', ')}.</li>` : ''}
<li>Tìm mẫu số chung nhỏ nhất là BCNN của các mẫu ${dens.join(', ')}. Phân tích: ${facs}. Suy ra BCNN = <b>${M}</b>.</li>
<li>Tìm thừa số phụ của từng mẫu (lấy ${M} chia cho mẫu): ${use.map(([, d]) => `${M} : ${d} = ${M / d}`).join('; ')}.</li>
<li>Nhân cả tử và mẫu với thừa số phụ tương ứng: ${use.map(([n, d], i) => `${raw(n, d)} = ${frac(`${num(n)} · ${M / d}`, `${d} · ${M / d}`)} = ${raw(...res[i])}`).join('<br>')}</li></ol>`);
      } catch (e) { err(e.message); }
    };
    MK.chips('#ex', [['3/4; 5/6', '3/4; 5/6'], ['2/3; 3/5; 7/15', '2/3; 3/5; 7/15'], ['5/12; 7/18', '5/12; 7/18'], ['6/8; 9/12', '6/8; 9/12'], ['-3/10; 7/-15', '-3/10; 7/-15']], x => { $('#f').value = x; run(); });
    live(['#f', '#rg'], run);
  };

  // ---------- 3. rút gọn phân số ----------
  T['rut-gon-phan-so'] = () => {
    const run = () => {
      try {
        const m = $('#f').value.replace(/\s/g, '').replace(/−/g, '-').match(/^(-?\d+)\/(-?\d+)$/);
        if (!m) return show('<p class="note">Nhập một phân số dạng a/b, ví dụ 84/126.</p>');
        let [n, d] = [+m[1], +m[2]]; if (!d) throw new Error('Mẫu số phải khác 0.');
        const g = gcd(n, d), r = new Fr(n, d);
        const mixed = Math.abs(r.n) > r.d && r.d > 1 ? `<li>Viết dưới dạng hỗn số: ${r.n < 0 ? '−' : ''}${Math.floor(Math.abs(r.n) / r.d)}${frac(Math.abs(r.n) % r.d, r.d)}.</li>` : '';
        show(`<div class="big">${raw(n, d)} = ${F(r)}</div><ol class="steps">
<li>Phân tích: |${num(n)}| = ${fstr(factor(n))}; ${num(Math.abs(d))} = ${fstr(factor(d))}.</li>
<li>ƯCLN(${Math.abs(n)}, ${Math.abs(d)}) = <b>${g}</b> (tích các thừa số chung với số mũ nhỏ nhất).</li>
<li>Chia cả tử và mẫu cho ${g}: ${frac(`${num(n)} : ${g}`, `${num(d)} : ${g}`)} = ${F(r, { keep: true })}${g === 1 ? ' (phân số đã tối giản)' : ''}.</li>${mixed}
<li>Giá trị thập phân: ${fmt(r.val(), 6)}.</li></ol>`);
      } catch (e) { err(e.message); }
    };
    MK.chips('#ex', [['84/126', '84/126'], ['-45/60', '-45/60'], ['120/36', '120/36'], ['17/51', '17/51'], ['1001/1430', '1001/1430']], x => { $('#f').value = x; run(); });
    live(['#f'], run);
  };

  // ---------- 4, 5. BCNN, ƯCLN ----------
  function gcdLcm(kind) {
    const run = () => {
      try {
        const a = ints($('#f').value); if (a.length < 2) return show('<p class="note">Nhập ít nhất hai số, cách nhau bởi dấu cách hoặc dấu phẩy.</p>');
        const fs = a.map(factor), primes = [...new Set(fs.flat().map(x => x[0]))].sort((x, y) => x - y);
        const ex = (f, p) => (f.find(x => x[0] === p) || [0, 0])[1];
        const sel = kind === 'ucln' ? primes.filter(p => fs.every(f => ex(f, p) > 0)).map(p => [p, Math.min(...fs.map(f => ex(f, p)))]) : primes.map(p => [p, Math.max(...fs.map(f => ex(f, p)))]);
        const val = kind === 'ucln' ? a.reduce(gcd) : a.reduce(lcm);
        const name = kind === 'ucln' ? 'ƯCLN' : 'BCNN';
        let euclid = '';
        if (a.length === 2 && kind === 'ucln') { let [x, y] = a.slice().sort((p, q) => q - p); const rows = []; while (y) { rows.push(`${x} = ${y} · ${Math.floor(x / y)} + ${x % y}`); [x, y] = [y, x % y]; } euclid = `<li>Kiểm tra bằng thuật toán Euclid: ${rows.join('; ')}. Số dư cuối khác 0 là ${val}.</li>`; }
        const rel = a.length === 2 ? `<li>Với hai số: ƯCLN · BCNN = ${a[0]} · ${a[1]} = ${num(a[0] * a[1])}; ${kind === 'ucln' ? `BCNN = ${num(a[0] * a[1])} : ${val} = ${num(lcm(a[0], a[1]))}` : `ƯCLN = ${num(a[0] * a[1])} : ${num(val)} = ${gcd(a[0], a[1])}`}.</li>` : '';
        const extra = kind === 'ucln' ? `<li>Ước chung của các số là ước của ${val}: ${(() => { const r = []; for (let i = 1; i <= val; i++) if (val % i === 0) r.push(i); return r.length > 30 ? r.slice(0, 30).join(', ') + '…' : r.join(', '); })()}.</li>`
          : `<li>Bội chung của các số là bội của ${num(val)}: 0, ${[1, 2, 3, 4].map(k => num(val * k)).join(', ')}, …</li>`;
        show(`<div class="big">${name}(${a.join(', ')}) = ${num(val)}</div><ol class="steps">
<li>Phân tích ra thừa số nguyên tố: ${a.map((x, i) => `${x} = ${fstr(fs[i])}`).join('; ')}.</li>
<li>${kind === 'ucln' ? `Chọn thừa số nguyên tố <b>chung</b>: ${sel.length ? sel.map(x => x[0]).join(', ') : 'không có'}; lấy số mũ <b>nhỏ nhất</b> của mỗi thừa số.` : `Chọn <b>tất cả</b> thừa số nguyên tố: ${primes.join(', ')}; lấy số mũ <b>lớn nhất</b> của mỗi thừa số.`}</li>
<li>${name} = ${sel.length ? fstr(sel) : '1'} = <b>${num(val)}</b>${kind === 'ucln' && val === 1 ? ' (các số nguyên tố cùng nhau)' : ''}.</li>${euclid}${rel}${extra}</ol>`);
      } catch (e) { err(e.message); }
    };
    MK.chips('#ex', [['12, 18, 30', '12 18 30'], ['24, 36', '24 36'], ['56, 140, 168', '56 140 168'], ['15, 28', '15 28'], ['84, 120, 180', '84 120 180']], x => { $('#f').value = x; run(); });
    live(['#f'], run);
  }
  T['tim-bcnn'] = () => gcdLcm('bcnn');
  T['tim-ucln'] = () => gcdLcm('ucln');

  // ---------- thống kê: ô nhập mẫu số liệu ----------
  function sampleUI(run) {
    const mode = MK.modes_ui(run);
    const get = () => mode() === 'tbl' ? MK.sample($('#vs').value, $('#fs').value) : MK.sample($('#xs').value);
    MK.chips('#ex', [['Điểm 10 bạn', '7 8 6 9 10 5 8 7 9 6'], ['Chiều cao (cm)', '152 160 148 155 163 158 150 171 157'], ['Có giá trị ngoại lệ', '12 15 14 13 16 15 14 40'], ['Số lẻ dấu phẩy', '2,5 3,1 2,8 3,4 2,9 3,0']], x => { document.querySelector('.mode button[data-mode=list]').click(); $('#xs').value = x; run(); });
    let ready = false; live(['#xs', '#vs', '#fs', '#cor'], () => ready && run()); queueMicrotask(() => { ready = true; run(); });
    return get;
  }
  const list = a => a.map(x => fmt(x)).join('; ');
  const sortedLine = s => `<div class="seq">${s.map(x => `<span>${fmt(x)}</span>`).join('')}</div>`;
  const need = (a, k) => { if (a.length < k) throw new Error(`Cần ít nhất ${k} số liệu.`); };
  function quartileSteps(q) {
    const { s, n } = q;
    return `<li>Sắp xếp ${n} số liệu theo thứ tự không giảm:${sortedLine(s)}</li>
<li>Trung vị Q<sub>2</sub>: ${n % 2 ? `n = ${n} lẻ nên Q<sub>2</sub> là số thứ ${(n + 1) / 2}` : `n = ${n} chẵn nên Q<sub>2</sub> là trung bình hai số thứ ${n / 2} và ${n / 2 + 1}`}: Q<sub>2</sub> = <b>${fmt(q.Q2)}</b>.</li>
<li>Q<sub>1</sub> là trung vị của nửa dưới ${n % 2 ? '(không kể Q<sub>2</sub>)' : ''}: ${list(q.lower)} → Q<sub>1</sub> = <b>${fmt(q.Q1)}</b>.</li>
<li>Q<sub>3</sub> là trung vị của nửa trên ${n % 2 ? '(không kể Q<sub>2</sub>)' : ''}: ${list(q.upper)} → Q<sub>3</sub> = <b>${fmt(q.Q3)}</b>.</li>`;
  }
  const outliers = q => { const dq = q.Q3 - q.Q1, lo = q.Q1 - 1.5 * dq, hi = q.Q3 + 1.5 * dq, o = q.s.filter(x => x < lo || x > hi); return { dq, lo, hi, o }; };

  T['khoang-bien-thien'] = () => { const get = sampleUI(() => run()); function run() { try { const a = get(); if (!a.length) return show('<p class="note">Nhập mẫu số liệu.</p>'); need(a, 2); const q = MK.quartiles(a), o = outliers(q); const mn = q.s[0], mx = q.s[q.n - 1];
    show(`<div class="big">R = ${fmt(mx - mn)}</div><ol class="steps"><li>Giá trị lớn nhất x<sub>max</sub> = ${fmt(mx)}, nhỏ nhất x<sub>min</sub> = ${fmt(mn)}.</li><li>Khoảng biến thiên R = x<sub>max</sub> − x<sub>min</sub> = ${fmt(mx)} − ${fmt(mn)} = <b>${fmt(mx - mn)}</b>.</li>
<li>Để so sánh, khoảng tứ phân vị Δ<sub>Q</sub> = Q<sub>3</sub> − Q<sub>1</sub> = ${fmt(q.Q3)} − ${fmt(q.Q1)} = ${fmt(o.dq)} (ít bị ảnh hưởng bởi giá trị bất thường hơn R).</li>
<li>${o.o.length ? `Giá trị ngoại lệ (nằm ngoài [${fmt(o.lo)}; ${fmt(o.hi)}]): <b>${list(o.o)}</b>. Khoảng biến thiên bị chúng kéo giãn.` : `Không có giá trị ngoại lệ (mọi số liệu nằm trong [${fmt(o.lo)}; ${fmt(o.hi)}]).`}</li></ol>`); } catch (e) { err(e.message); } } };

  T['tu-phan-vi'] = () => { const get = sampleUI(() => run()); function run() { try { const a = get(); if (!a.length) return show('<p class="note">Nhập mẫu số liệu.</p>'); need(a, 3); const q = MK.quartiles(a), o = outliers(q);
    show(`<div class="big">Q<sub>1</sub> = ${fmt(q.Q1)}<span class="sep">;</span> Q<sub>2</sub> = ${fmt(q.Q2)}<span class="sep">;</span> Q<sub>3</sub> = ${fmt(q.Q3)}</div><ol class="steps">${quartileSteps(q)}
<li>Khoảng tứ phân vị Δ<sub>Q</sub> = Q<sub>3</sub> − Q<sub>1</sub> = <b>${fmt(o.dq)}</b>.</li><li>Giá trị ngoại lệ là số nhỏ hơn Q<sub>1</sub> − 1,5Δ<sub>Q</sub> = ${fmt(o.lo)} hoặc lớn hơn Q<sub>3</sub> + 1,5Δ<sub>Q</sub> = ${fmt(o.hi)}: ${o.o.length ? `<b>${list(o.o)}</b>` : 'không có'}.</li></ol>`); } catch (e) { err(e.message); } } };

  T['trung-vi'] = () => { const get = sampleUI(() => run()); function run() { try { const a = get(); if (!a.length) return show('<p class="note">Nhập mẫu số liệu.</p>'); const s = a.slice().sort((x, y) => x - y), n = s.length, md = MK.modes(a);
    show(`<div class="big">M<sub>e</sub> = ${fmt(MK.median(s))}</div><ol class="steps"><li>Sắp xếp theo thứ tự không giảm:${sortedLine(s)}</li>
<li>${n % 2 ? `n = ${n} là số lẻ, trung vị là số đứng giữa (thứ ${(n + 1) / 2}): M<sub>e</sub> = <b>${fmt(s[(n - 1) / 2])}</b>.` : `n = ${n} là số chẵn, trung vị là trung bình cộng hai số đứng giữa (thứ ${n / 2} và ${n / 2 + 1}): M<sub>e</sub> = (${fmt(s[n / 2 - 1])} + ${fmt(s[n / 2])}) : 2 = <b>${fmt(MK.median(s))}</b>.`}</li>
<li>So sánh: số trung bình x̄ = ${fmt(MK.mean(a))}; mốt = ${md.count > 1 ? list(md.values) + ` (xuất hiện ${md.count} lần)` : 'không có (mỗi giá trị xuất hiện một lần)'}.</li></ol>`); } catch (e) { err(e.message); } } };

  function varianceTool(std) {
    const get = sampleUI(() => run());
    function run() { try {
      const a = get(); if (!a.length) return show('<p class="note">Nhập mẫu số liệu.</p>'); need(a, 2);
      const cor = $('#cor').checked, n = a.length, m = MK.mean(a), s2 = MK.variance(a, cor), dev = a.map(x => x - m);
      const tbl = a.length <= 40 ? `<div class="tbl"><table><thead><tr><th>x<sub>i</sub></th><th>x<sub>i</sub> − x̄</th><th>(x<sub>i</sub> − x̄)<sup>2</sup></th></tr></thead><tbody>${a.map((x, i) => `<tr><td>${fmt(x)}</td><td>${fmt(dev[i])}</td><td>${fmt(dev[i] ** 2)}</td></tr>`).join('')}<tr><th>Tổng</th><th>0</th><th>${fmt(MK.sum(dev.map(d => d * d)))}</th></tr></tbody></table></div>` : '';
      const head = std ? `<div class="big">s = ${fmt(Math.sqrt(s2))}</div>` : `<div class="big">s<sup>2</sup> = ${fmt(s2)}</div>`;
      show(`${head}<ol class="steps"><li>Số trung bình: x̄ = ${frac(`${fmt(MK.sum(a))}`, n)} = <b>${fmt(m)}</b>.</li>
<li>Tính độ lệch của từng số liệu so với x̄ và bình phương lên (bảng bên dưới).</li>
<li>Phương sai${cor ? ' hiệu chỉnh' : ''}: ${cor ? 'ŝ' : 's'}<sup>2</sup> = ${frac('1', cor ? `${n} − 1` : n)} · Σ(x<sub>i</sub> − x̄)<sup>2</sup> = ${frac(fmt(MK.sum(dev.map(d => d * d))), cor ? n - 1 : n)} = <b>${fmt(s2)}</b>.</li>
${std ? `<li>Độ lệch chuẩn: ${cor ? 'ŝ' : 's'} = ${sq(`${cor ? 'ŝ' : 's'}<sup>2</sup>`)} = ${sq(fmt(s2))} ≈ <b>${fmt(Math.sqrt(s2))}</b>.</li>` : `<li>Độ lệch chuẩn tương ứng: s = ${sq(fmt(s2))} ≈ ${fmt(Math.sqrt(s2))}.</li>`}
<li>Cách tính khác: s<sup>2</sup> = ${frac('1', 'n')}Σx<sub>i</sub><sup>2</sup> − x̄<sup>2</sup> = ${fmt(MK.mean(a.map(x => x * x)))} − ${fmt(m)}<sup>2</sup> = ${fmt(MK.mean(a.map(x => x * x)) - m * m)}${cor ? ' (công thức này cho phương sai chia n)' : ''}.</li></ol>${tbl}`);
    } catch (e) { err(e.message); } }
  }
  T['phuong-sai'] = () => varianceTool(false);
  T['do-lech-chuan'] = () => varianceTool(true);

  // ---------- 11. mẫu số liệu ghép nhóm (SGK Toán 11, 12) ----------
  T['mau-so-lieu-ghep-nhom'] = () => {
    const mode = MK.modes_ui(() => run());
    function groups() {
      if (mode() === 'eq') {
        const a = +$('#a0').value.replace(',', '.'), h = +$('#h').value.replace(',', '.'), fs = MK.numbers($('#fq').value);
        if (!isFinite(a) || !(h > 0)) throw new Error('Nhập đầu mút đầu tiên và độ dài nhóm (lớn hơn 0).');
        return fs.map((f, i) => [a + i * h, a + (i + 1) * h, f]);
      }
      const rows = $('#rows').value.split(/\n/).map(l => l.trim()).filter(Boolean).map(l => { const x = MK.numbers(l.replace(/[\[\]\(\)]/g, ' ').replace(/(\d)\s*[-–;]\s*(?=\d)/g, '$1 ')); if (x.length !== 3) throw new Error(`Dòng “${l}” cần 3 số: đầu mút trái, đầu mút phải, tần số.`); return x; });
      for (let i = 1; i < rows.length; i++) if (Math.abs(rows[i][0] - rows[i - 1][1]) > 1e-9) throw new Error('Các nhóm phải liền nhau: đầu mút phải của nhóm trước bằng đầu mút trái của nhóm sau.');
      return rows;
    }
    function run() { try {
      const g = groups(); if (g.length < 2) return show('<p class="note">Nhập ít nhất hai nhóm.</p>');
      g.forEach(([l, r, f]) => { if (!(r > l)) throw new Error('Mỗi nhóm cần đầu mút phải lớn hơn đầu mút trái.'); if (f < 0 || !Number.isInteger(f)) throw new Error('Tần số phải là số nguyên không âm.'); });
      const n = MK.sum(g.map(x => x[2])); if (!n) throw new Error('Tổng tần số phải lớn hơn 0.');
      const c = g.map(([l, r]) => (l + r) / 2), cum = []; g.reduce((s, x, i) => (cum[i] = s + x[2]), 0);
      const xb = MK.sum(g.map((x, i) => x[2] * c[i])) / n;
      const s2 = MK.sum(g.map((x, i) => x[2] * (c[i] - xb) ** 2)) / n;
      // vị trí p: tìm nhóm đầu tiên có tần số tích lũy ≥ p
      const pos = p => { const i = cum.findIndex(x => x >= p - 1e-12); const C = i ? cum[i - 1] : 0, [l, r, f] = g[i]; return { i, C, l, r, f, val: l + (p - C) / f * (r - l) }; };
      const me = pos(n / 2), q1 = pos(n / 4), q3 = pos(3 * n / 4);
      const mi = g.reduce((b, x, i) => x[2] > g[b][2] ? i : b, 0), [ml, mr, mf] = g[mi], fp = mi ? g[mi - 1][2] : 0, fn = mi < g.length - 1 ? g[mi + 1][2] : 0;
      const mo = (mf - fp) + (mf - fn) ? ml + (mf - fp) / ((mf - fp) + (mf - fn)) * (mr - ml) : (ml + mr) / 2;
      const G = ([l, r]) => `[${fmt(l)}; ${fmt(r)})`;
      const qstep = (name, p, q, frm) => `<li>${name}: ${frm} = ${fmt(p)}; nhóm chứa ${name.split(' ')[0]} là ${G([q.l, q.r])} (tần số tích lũy đạt ${fmt(p)}). ${name.split(' ')[0]} = ${fmt(q.l)} + ${frac(`${fmt(p)} − ${fmt(q.C)}`, fmt(q.f))} · ${fmt(q.r - q.l)} = <b>${fmt(q.val)}</b>.</li>`;
      show(`<div class="stats"><div><small>Số trung bình</small><b>${fmt(xb)}</b></div><div><small>Mốt</small><b>${fmt(mo)}</b></div><div><small>Trung vị</small><b>${fmt(me.val)}</b></div><div><small>Q<sub>1</sub> · Q<sub>3</sub></small><b>${fmt(q1.val)} · ${fmt(q3.val)}</b></div><div><small>Phương sai</small><b>${fmt(s2)}</b></div><div><small>Độ lệch chuẩn</small><b>${fmt(Math.sqrt(s2))}</b></div></div>
<div class="tbl"><table><thead><tr><th>Nhóm</th><th>Giá trị đại diện c<sub>i</sub></th><th>Tần số n<sub>i</sub></th><th>Tần số tích lũy</th></tr></thead><tbody>${g.map((x, i) => `<tr${i === mi ? ' class="hl"' : ''}><td>${G(x)}</td><td>${fmt(c[i])}</td><td>${x[2]}</td><td>${cum[i]}</td></tr>`).join('')}<tr><th>Tổng</th><th></th><th>n = ${n}</th><th></th></tr></tbody></table></div>
<ol class="steps"><li>Giá trị đại diện của mỗi nhóm là trung điểm: c<sub>i</sub> = (đầu mút trái + đầu mút phải) : 2.</li>
<li>Số trung bình: x̄ = ${frac('n<sub>1</sub>c<sub>1</sub> + … + n<sub>k</sub>c<sub>k</sub>', 'n')} = ${frac(fmt(MK.sum(g.map((x, i) => x[2] * c[i]))), n)} = <b>${fmt(xb)}</b>.</li>
<li>Mốt: nhóm có tần số lớn nhất là ${G([ml, mr])} (n = ${mf}), nhóm trước có tần số ${fp}, nhóm sau ${fn}. M<sub>o</sub> = ${fmt(ml)} + ${frac(`${mf} − ${fp}`, `(${mf} − ${fp}) + (${mf} − ${fn})`)} · ${fmt(mr - ml)} = <b>${fmt(mo)}</b>.</li>
${qstep('Me (trung vị)', n / 2, me, 'n/2')}${qstep('Q1', n / 4, q1, 'n/4')}${qstep('Q3', 3 * n / 4, q3, '3n/4')}
<li>Khoảng biến thiên R = ${fmt(g[g.length - 1][1])} − ${fmt(g[0][0])} = ${fmt(g[g.length - 1][1] - g[0][0])}; khoảng tứ phân vị Δ<sub>Q</sub> = ${fmt(q3.val - q1.val)}.</li>
<li>Phương sai: s<sup>2</sup> = ${frac('1', 'n')}Σn<sub>i</sub>(c<sub>i</sub> − x̄)<sup>2</sup> = <b>${fmt(s2)}</b>; độ lệch chuẩn s ≈ <b>${fmt(Math.sqrt(s2))}</b>.</li></ol>`);
    } catch (e) { err(e.message); } }
    live(['#a0', '#h', '#fq', '#rows'], run);
  };

  // ---------- 12. biểu đồ hộp ----------
  T['bieu-do-hop'] = () => {
    const run = () => { try {
      const A = MK.numbers($('#a').value), B = MK.numbers($('#b').value);
      if (A.length < 3) return show('<p class="note">Nhập ít nhất 3 số liệu cho mẫu A.</p>');
      const series = [[($('#na').value || 'Mẫu A'), A]]; if (B.length >= 3) series.push([($('#nb').value || 'Mẫu B'), B]);
      const st = series.map(([name, a]) => { const q = MK.quartiles(a), o = outliers(q), inn = q.s.filter(x => x >= o.lo && x <= o.hi); return { name, q, o, wl: inn[0], wh: inn[inn.length - 1] }; });
      const all = series.flatMap(s => s[1]); let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad;
      const W = 640, H = 70 + st.length * 90, L = 90, R = 20, X = x => L + (x - lo) / (hi - lo) * (W - L - R);
      const step = (() => { const r = (hi - lo) / 6, p = 10 ** Math.floor(Math.log10(r)), m = r / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; })();
      let svg = ''; for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) { const x = X(t); svg += `<line x1="${x}" y1="20" x2="${x}" y2="${H - 30}" class="gl"/><text x="${x}" y="${H - 12}" text-anchor="middle" class="tk">${fmt(t, 3)}</text>`; }
      st.forEach((s, i) => { const y = 50 + i * 90, h = 44, { q } = s;
        svg += `<text x="${L - 12}" y="${y + 5}" text-anchor="end" class="lb">${esc(s.name)}</text>
<line x1="${X(s.wl)}" y1="${y}" x2="${X(q.Q1)}" y2="${y}" class="wh"/><line x1="${X(q.Q3)}" y1="${y}" x2="${X(s.wh)}" y2="${y}" class="wh"/>
<line x1="${X(s.wl)}" y1="${y - 10}" x2="${X(s.wl)}" y2="${y + 10}" class="wh"/><line x1="${X(s.wh)}" y1="${y - 10}" x2="${X(s.wh)}" y2="${y + 10}" class="wh"/>
<rect x="${X(q.Q1)}" y="${y - h / 2}" width="${Math.max(1, X(q.Q3) - X(q.Q1))}" height="${h}" class="bx${i}"/><line x1="${X(q.Q2)}" y1="${y - h / 2}" x2="${X(q.Q2)}" y2="${y + h / 2}" class="md"/>
${s.o.o.map(x => `<circle cx="${X(x)}" cy="${y}" r="4.5" class="ol"/>`).join('')}`; });
      show(`<figure class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ hộp">${svg}</svg></figure>
<div class="tbl"><table><thead><tr><th></th><th>Nhỏ nhất</th><th>Q<sub>1</sub></th><th>Trung vị</th><th>Q<sub>3</sub></th><th>Lớn nhất</th><th>Ngoại lệ</th></tr></thead><tbody>${st.map(s => `<tr><th>${esc(s.name)}</th><td>${fmt(s.q.s[0])}</td><td>${fmt(s.q.Q1)}</td><td>${fmt(s.q.Q2)}</td><td>${fmt(s.q.Q3)}</td><td>${fmt(s.q.s[s.q.n - 1])}</td><td>${s.o.o.length ? list(s.o.o) : '—'}</td></tr>`).join('')}</tbody></table></div>
<p class="note">Hộp kéo từ Q<sub>1</sub> đến Q<sub>3</sub>, vạch giữa là trung vị. Râu kéo đến giá trị nhỏ nhất và lớn nhất không phải ngoại lệ; giá trị ngoại lệ vẽ bằng chấm tròn.</p>`);
    } catch (e) { err(e.message); } };
    live(['#a', '#b', '#na', '#nb'], run);
  };

  // ---------- 2. tạo bài tập phân số ----------
  T['bai-tap-phan-so'] = () => {
    let seed = Date.now() % 100000;
    const rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
    const pick = a => a[Math.floor(rng() * a.length)];
    function gen(grade, kind) {
      const maxD = grade === 4 ? 10 : grade === 5 ? 10 : 12, neg = grade === 6;
      const fr = (same) => { for (;;) { const d = same || ri(2, maxD); let n = ri(1, d * (grade === 4 ? 1 : 2) - 1); if (n === d || gcd(n, d) !== 1) continue; if (neg && rng() < 0.3) n = -n; return [n, d]; } };
      const q = (n, d) => raw(n, d);
      if (kind === 'cong' || kind === 'tru') {
        const [a, b] = grade === 4 ? (() => { const d = ri(3, maxD); return [fr(d), fr(d)]; })() : [fr(), fr()];
        if (new Fr(...a).cmp(new Fr(...b)) === 0) return gen(grade, kind);
        let A = new Fr(...a), B = new Fr(...b); if (kind === 'tru' && !neg && A.cmp(B) < 0) { [A, B] = [B, A]; [a[0], a[1], b[0], b[1]] = [b[0], b[1], a[0], a[1]]; }
        const r = kind === 'cong' ? A.add(B) : A.sub(B); return [`${q(...a)} ${kind === 'cong' ? '+' : '−'} ${q(...b)}`, F(r)];
      }
      if (kind === 'nhan' || kind === 'chia') { const a = fr(), b = fr(); if (!b[0]) b[0] = 1; const r = kind === 'nhan' ? new Fr(...a).mul(new Fr(...b)) : new Fr(...a).div(new Fr(...b)); return [`${q(...a)} ${kind === 'nhan' ? '×' : ':'} ${q(...b)}`, F(r)]; }
      if (kind === 'rutgon') { const d = ri(2, maxD), n = ri(1, d - 1), k = ri(2, grade === 4 ? 6 : 9); const s = neg && rng() < 0.3 ? -1 : 1; return [`Rút gọn ${q(s * n * k, d * k)}`, F(new Fr(s * n, d)), 1]; }
      if (kind === 'quydong') { const a = fr(), b = fr(); const M = lcm(a[1], b[1]); if (a[1] === b[1]) return gen(grade, kind); return [`Quy đồng ${q(...a)} và ${q(...b)}`, `${raw(a[0] * M / a[1], M)} ; ${raw(b[0] * M / b[1], M)}`, 0]; }
      const a = fr(), b = fr(); const c = new Fr(...a).cmp(new Fr(...b)); if (!c) return gen(grade, kind); return [`So sánh ${q(...a)} và ${q(...b)}`, `${q(...a)} ${c < 0 ? '&lt;' : '&gt;'} ${q(...b)}`, 0];
    }
    const run = () => {
      const grade = +$('#grade').value, kinds = [...document.querySelectorAll('[name=k]:checked')].map(x => x.value), n = Math.max(4, Math.min(60, +$('#n').value || 20));
      if (!kinds.length) return show('<p class="note">Chọn ít nhất một dạng bài.</p>');
      const s0 = seed; const items = []; for (let i = 0; i < n; i++) items.push(gen(grade, kinds[i % kinds.length])); seed = s0;
      const ans = $('#ans').checked;
      show(`<div class="sheet-ex"><header><b>${esc($('#title').value || 'BÀI TẬP PHÂN SỐ')}</b><span>Họ và tên: ........................................ Lớp: ............</span></header>
<ol class="ex">${items.map(([qq, aa, eq]) => `<li><span class="qq">${qq}${eq === 0 ? ':' : ' ='} </span>${ans ? `<span class="aa">${aa}</span>` : '<span class="blank"></span>'}</li>`).join('')}</ol>
${ans ? '' : `<details class="key noprint"><summary>Xem đáp án</summary><ol class="ex small">${items.map(([, aa]) => `<li>${aa}</li>`).join('')}</ol></details>`}</div>`);
    };
    $('#new').addEventListener('click', () => { seed = (seed * 7919 + 104729) % 2147483647 || 1; run(); });
    $('#pr').addEventListener('click', () => print());
    live(['#grade', '#n', '#ans', '#title', ...document.querySelectorAll('[name=k]')], run);
  };

  // ---------- hình học tọa độ ----------
  const fin = id => { const s = $(id).value.trim(); if (!s) throw new Error('Hãy nhập đủ các ô.'); return Fr.of(s); };
  const allInt = (...a) => a.every(x => x.isInt());
  const lin = (terms) => { // dạng ax + by + c với hệ số nguyên
    let s = ''; terms.forEach(([k, varName], i) => { if (!k) return; const a = Math.abs(k), sg = k < 0 ? '−' : '+'; const body = varName ? (a === 1 ? v(varName) : `${a}${v(varName)}`) : `${a}`; s += s ? ` ${sg} ${body}` : (k < 0 ? '−' : '') + body; });
    return s || '0';
  };
  // đồ thị tọa độ SVG
  function plot(lines, points, polys = []) {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    let x0 = Math.min(-1, ...xs) - 2, x1 = Math.max(1, ...xs) + 2, y0 = Math.min(-1, ...ys) - 2, y1 = Math.max(1, ...ys) + 2;
    const span = Math.max(x1 - x0, y1 - y0); x1 = x0 + span; y1 = y0 + span;
    const S = 360, X = x => (x - x0) / span * S, Y = y => S - (y - y0) / span * S;
    const st = span > 40 ? 10 : span > 16 ? 2 : 1;
    let g = '';
    for (let t = Math.ceil(x0 / st) * st; t <= x1; t += st) g += `<line x1="${X(t)}" y1="0" x2="${X(t)}" y2="${S}" class="gl"/>`;
    for (let t = Math.ceil(y0 / st) * st; t <= y1; t += st) g += `<line x1="0" y1="${Y(t)}" x2="${S}" y2="${Y(t)}" class="gl"/>`;
    g += `<line x1="0" y1="${Y(0)}" x2="${S}" y2="${Y(0)}" class="ax"/><line x1="${X(0)}" y1="0" x2="${X(0)}" y2="${S}" class="ax"/><text x="${S - 8}" y="${Y(0) - 6}" class="tk">x</text><text x="${X(0) + 6}" y="12" class="tk">y</text><text x="${X(0) + 4}" y="${Y(0) + 14}" class="tk">O</text>`;
    polys.forEach(p => g += `<polygon points="${p.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')}" class="poly"/>`);
    lines.forEach(([a, b, c]) => { // ax+by+c=0 cắt khung
      const pts = []; if (Math.abs(b) > 1e-12) { [x0, x1].forEach(x => pts.push([x, -(a * x + c) / b])); } else { const x = -c / a; pts.push([x, y0], [x, y1]); }
      g += `<line x1="${X(pts[0][0])}" y1="${Y(pts[0][1])}" x2="${X(pts[1][0])}" y2="${Y(pts[1][1])}" class="ln"/>`;
    });
    points.forEach(([x, y, name]) => g += `<circle cx="${X(x)}" cy="${Y(y)}" r="4" class="pt"/>${name ? `<text x="${X(x) + 7}" y="${Y(y) - 7}" class="pl">${esc(name)}</text>` : ''}`);
    return `<figure class="chart plane"><svg viewBox="0 0 ${S} ${S}" role="img" aria-label="Hệ trục tọa độ Oxy"><defs><clipPath id="cp"><rect width="${S}" height="${S}"/></clipPath></defs><g clip-path="url(#cp)">${g}</g></svg></figure>`;
  }
  // chuẩn hóa ax+by+c=0 về hệ số nguyên tối giản, a > 0
  function intLine(a, b, c) {
    const L = [a, b, c].reduce((m, f) => lcm(m, f.d), 1); let A = a.n * (L / a.d), B = b.n * (L / b.d), C = c.n * (L / c.d);
    const g = gcd(gcd(A, B), C) || 1; A /= g; B /= g; C /= g; if (A < 0 || (A === 0 && B < 0)) { A = -A; B = -B; C = -C; } return [A, B, C];
  }

  T['phuong-trinh-duong-thang'] = () => {
    const mode = MK.modes_ui(() => run());
    function run() { try {
      const md = mode(); let P, u, nrm, note = '';
      if (md === '2p') { const A = [fin('#ax'), fin('#ay')], B = [fin('#bx'), fin('#by')]; if (!A[0].sub(B[0]).n && !A[1].sub(B[1]).n) throw new Error('Hai điểm trùng nhau, không xác định được đường thẳng.'); P = A; u = [B[0].sub(A[0]), B[1].sub(A[1])]; note = `Vectơ chỉ phương <span class="vec">AB</span> = (${F(u[0])}; ${F(u[1])}).`; }
      else if (md === 'vt') { P = [fin('#mx'), fin('#my')]; u = [fin('#ux'), fin('#uy')]; if (!u[0].n && !u[1].n) throw new Error('Vectơ chỉ phương phải khác vectơ 0.'); note = `Vectơ chỉ phương u = (${F(u[0])}; ${F(u[1])}).`; }
      else if (md === 'pt') { P = [fin('#mx'), fin('#my')]; nrm = [fin('#nx'), fin('#ny')]; if (!nrm[0].n && !nrm[1].n) throw new Error('Vectơ pháp tuyến phải khác vectơ 0.'); u = [nrm[1].neg(), nrm[0]]; note = `Vectơ pháp tuyến n = (${F(nrm[0])}; ${F(nrm[1])}).`; }
      else { P = [fin('#mx'), fin('#my')]; const k = fin('#k'); u = [new Fr(1), k]; note = `Hệ số góc k = ${F(k)} nên vectơ chỉ phương u = (1; ${F(k)}).`; }
      nrm = nrm || [u[1], u[0].neg()];
      const a = nrm[0], b = nrm[1], c = a.mul(P[0]).add(b.mul(P[1])).neg();
      const [A, B, C] = intLine(a, b, c);
      const gu = (() => { const L = lcm(u[0].d, u[1].d); let p = u[0].n * (L / u[0].d), q = u[1].n * (L / u[1].d); const g = gcd(p, q) || 1; return [p / g, q / g]; })();
      const par = `<div class="sys"><span>${v('x')} = ${F(P[0])}${gu[0] ? ` ${gu[0] < 0 ? '−' : '+'} ${Math.abs(gu[0]) === 1 ? '' : Math.abs(gu[0])}${v('t')}` : ''}</span><span>${v('y')} = ${F(P[1])}${gu[1] ? ` ${gu[1] < 0 ? '−' : '+'} ${Math.abs(gu[1]) === 1 ? '' : Math.abs(gu[1])}${v('t')}` : ''}</span></div>`;
      const shift = (name, c) => c.n ? `${v(name)} ${c.n < 0 ? '+' : '−'} ${F(c.n < 0 ? c.neg() : c)}` : v(name);
      const chinh = gu[0] && gu[1] ? `${frac(shift('x', P[0]), num(gu[0]))} = ${frac(shift('y', P[1]), num(gu[1]))}` : 'không có (một thành phần của vectơ chỉ phương bằng 0)';
      const coefTerm = (k, first, inner) => { if (!k) return ''; const a = Math.abs(k), sg = k < 0 ? '−' : '+'; const body = (a === 1 ? '' : a) + (inner.includes(' ') ? `(${inner})` : inner); return first ? (k < 0 ? '−' : '') + body : ` ${sg} ${body}`; };
      const pointForm = (coefTerm(A, true, shift('x', P[0])) + coefTerm(B, !A, shift('y', P[1]))) + ' = 0';
      const slope = B ? (() => { const k = new Fr(-A, B), m = new Fr(-C, B); return `${v('y')} = ${k.n ? (k.n === k.d ? '' : k.n === -k.d ? '−' : F(k)) + v('x') : ''}${m.n ? ` ${m.n < 0 ? '−' : '+'} ${F(m.n < 0 ? m.neg() : m)}` : (k.n ? '' : '0')}`; })() : `không có (đường thẳng song song trục Oy: ${v('x')} = ${F(new Fr(-C, A))})`;
      show(`<div class="big">${lin([[A, 'x'], [B, 'y'], [C, '']])} = 0</div><div class="two-col"><ol class="steps"><li>${note}</li>
<li>Vectơ pháp tuyến n = (${F(a)}; ${F(b)})${(a.d !== 1 || b.d !== 1 || a.n !== A || b.n !== B) ? `, chọn vectơ cùng phương gọn hơn n = (${num(A)}; ${num(B)})` : ''}${md === 'pt' ? '' : ' (đổi chỗ hai tọa độ của vectơ chỉ phương và đổi dấu một tọa độ)'}.</li>
<li>Phương trình qua ${md === '2p' ? 'A' : 'M'}(${F(P[0])}; ${F(P[1])}): ${pointForm} ⇔ <b>${lin([[A, 'x'], [B, 'y'], [C, '']])} = 0</b>.</li></ol>
${plot([[A, B, C]], [[P[0].val(), P[1].val(), md === '2p' ? 'A' : 'M'], ...(md === '2p' ? [[fin('#bx').val(), fin('#by').val(), 'B']] : [])])}</div>
<div class="kv"><b>Tổng quát</b><span>${lin([[A, 'x'], [B, 'y'], [C, '']])} = 0</span><b>Tham số</b><span>${par}</span><b>Chính tắc</b><span>${chinh}</span><b>Hệ số góc</b><span>${slope}</span></div>`);
    } catch (e) { err(e.message); } }
    live([...document.querySelectorAll('.calc input')], run);
  };

  const par = f => f.n < 0 ? `(${F(f)})` : F(f);
  const sqp = k => (k < 0 ? `(${num(k)})` : num(k)) + '<sup>2</sup>';
  T['khoang-cach-diem-duong-thang'] = () => {
    const mode = MK.modes_ui(() => run());
    function run() { try {
      let a, b, c;
      if (mode() === 'gq') { a = fin('#a'); b = fin('#b'); c = fin('#c'); }
      else { const A = [fin('#ax'), fin('#ay')], B = [fin('#bx'), fin('#by')]; const ux = B[0].sub(A[0]), uy = B[1].sub(A[1]); if (!ux.n && !uy.n) throw new Error('Hai điểm trùng nhau.'); a = uy; b = ux.neg(); c = a.mul(A[0]).add(b.mul(A[1])).neg(); }
      if (!a.n && !b.n) throw new Error('a và b không được đồng thời bằng 0.');
      const x0 = fin('#x0'), y0 = fin('#y0');
      const [A, B, C] = intLine(a, b, c);
      const Nf = new Fr(A).mul(x0).add(new Fr(B).mul(y0)).add(new Fr(C)), N = Math.abs(Nf.val()), D = A * A + B * B, d = N / Math.sqrt(D);
      let exact = '';
      if (Nf.isInt()) { const { k, m } = simpSqrt(D); exact = surd(new Fr(Math.abs(Nf.n), k * m), m); } // N/(k√m) = N√m/(k·m)
      else { const { k, m } = simpSqrt(D); exact = surd(new Fr(Math.abs(Nf.n), Nf.d * k * m), m); }
      show(`<div class="big">d = ${exact}${D !== 1 && simpSqrt(D).m !== 1 ? ` ≈ ${fmt(d)}` : ''}</div><div class="two-col"><ol class="steps">
<li>Đường thẳng Δ: ${lin([[A, 'x'], [B, 'y'], [C, '']])} = 0 (a = ${num(A)}, b = ${num(B)}, c = ${num(C)}); điểm M(${F(x0)}; ${F(y0)}).</li>
<li>Công thức: d(M, Δ) = ${frac(`|a${v('x')}<sub>0</sub> + b${v('y')}<sub>0</sub> + c|`, sq(`a<sup>2</sup> + b<sup>2</sup>`))}.</li>
<li>Tử số: |${num(A)} · ${par(x0)} ${B < 0 ? '−' : '+'} ${num(Math.abs(B))} · ${par(y0)} ${C < 0 ? '−' : '+'} ${num(Math.abs(C))}| = ${F(new Fr(Math.abs(Nf.n), Nf.d))}. Mẫu số: ${sq(`${sqp(A)} + ${sqp(B)}`)} = ${sq(D)}${simpSqrt(D).k > 1 ? ` = ${surd(new Fr(simpSqrt(D).k), simpSqrt(D).m)}` : ''}.</li>
<li>d = ${frac(F(new Fr(Math.abs(Nf.n), Nf.d)), surd(new Fr(simpSqrt(D).k), simpSqrt(D).m))} = <b>${exact}</b>${Nf.n === 0 ? ' (M nằm trên Δ)' : ''}.</li></ol>
${plot([[A, B, C]], [[x0.val(), y0.val(), 'M']])}</div>`);
    } catch (e) { err(e.message); } }
    live([...document.querySelectorAll('.calc input')], run);
  };

  T['dien-tich-tam-giac'] = () => {
    const mode = MK.modes_ui(() => run());
    const SIN = { 30: [new Fr(1, 2), 1], 45: [new Fr(1, 2), 2], 60: [new Fr(1, 2), 3], 90: [new Fr(1), 1], 120: [new Fr(1, 2), 3], 135: [new Fr(1, 2), 2], 150: [new Fr(1, 2), 1] };
    function run() { try {
      const md = mode();
      if (md === 'ah') { const a = fin('#a1'), h = fin('#h1'); if (a.val() <= 0 || h.val() <= 0) throw new Error('Độ dài phải dương.'); const S = a.mul(h).div(2);
        return show(`<div class="big">S = ${F(S)}${S.isInt() ? '' : ` ≈ ${fmt(S.val())}`}</div><ol class="steps"><li>S = ${frac('1', '2')} · a · h = ${frac('1', '2')} · ${F(a)} · ${F(h)} = <b>${F(S)}</b> (đơn vị diện tích).</li></ol>`); }
      if (md === 'abc') { const a = fin('#a2'), b = fin('#b2'), c = fin('#c2'); const [x, y, z] = [a.val(), b.val(), c.val()];
        if (x <= 0 || y <= 0 || z <= 0) throw new Error('Độ dài cạnh phải dương.'); if (x + y <= z || x + z <= y || y + z <= x) throw new Error('Ba độ dài này không tạo thành tam giác (tổng hai cạnh phải lớn hơn cạnh còn lại).');
        const p = a.add(b).add(c).div(2), K = p.mul(p.sub(a)).mul(p.sub(b)).mul(p.sub(c)); // S² = K
        let exact = ''; if (K.d === 1 || Number.isInteger(Math.sqrt(K.d))) { const r = Math.sqrt(K.d), { k, m } = simpSqrt(K.n); if (Number.isInteger(r)) exact = surd(new Fr(k, r), m); }
        return show(`<div class="big">S = ${exact ? exact + (simpSqrt(K.n).m !== 1 ? ` ≈ ${fmt(Math.sqrt(K.val()))}` : '') : fmt(Math.sqrt(K.val()))}</div><ol class="steps"><li>Nửa chu vi: p = ${frac(`${F(a)} + ${F(b)} + ${F(c)}`, 2)} = ${F(p)}.</li>
<li>Công thức Heron: S = ${sq(`p(p − a)(p − b)(p − c)`)} = ${sq(`${F(p)} · ${F(p.sub(a))} · ${F(p.sub(b))} · ${F(p.sub(c))}`)} = ${sq(F(K))}.</li><li>S = <b>${exact || fmt(Math.sqrt(K.val()))}</b>${exact && simpSqrt(K.n).m !== 1 ? ` ≈ ${fmt(Math.sqrt(K.val()))}` : ''}.</li></ol>`); }
      if (md === 'aba') { const a = fin('#a3'), b = fin('#b3'), C = +$('#g3').value.replace(',', '.'); if (!(C > 0 && C < 180)) throw new Error('Góc phải nằm trong khoảng 0° đến 180°.');
        const sv = SIN[C], half = a.mul(b).div(2); const S = half.val() * Math.sin(C * Math.PI / 180);
        const exact = sv ? surd(half.mul(sv[0]), sv[1]) : '';
        return show(`<div class="big">S = ${exact || fmt(S)}${exact && sv[1] !== 1 ? ` ≈ ${fmt(S)}` : ''}</div><ol class="steps"><li>S = ${frac('1', '2')} · a · b · sin C = ${frac('1', '2')} · ${F(a)} · ${F(b)} · sin ${fmt(C)}°.</li>
<li>sin ${fmt(C)}° ${sv ? '= ' + surd(sv[0], sv[1]) : '≈ ' + fmt(Math.sin(C * Math.PI / 180), 5)}.</li><li>S = <b>${exact || fmt(S)}</b>${exact && sv[1] !== 1 ? ` ≈ ${fmt(S)}` : ''}.</li></ol>`); }
      // tọa độ
      const P = [['A', '#xa', '#ya'], ['B', '#xb', '#yb'], ['C', '#xc', '#yc']].map(([n, x, y]) => [fin(x), fin(y), n]);
      const [A, B, C] = P, det = B[0].sub(A[0]).mul(C[1].sub(A[1])).sub(C[0].sub(A[0]).mul(B[1].sub(A[1])));
      if (!det.n) throw new Error('Ba điểm thẳng hàng, không tạo thành tam giác.');
      const S = new Fr(Math.abs(det.n), det.d).div(2);
      show(`<div class="big">S = ${F(S)}${S.isInt() ? '' : ` = ${fmt(S.val())}`}</div><div class="two-col"><ol class="steps">
<li><span class="vec">AB</span> = (${F(B[0].sub(A[0]))}; ${F(B[1].sub(A[1]))}), <span class="vec">AC</span> = (${F(C[0].sub(A[0]))}; ${F(C[1].sub(A[1]))}).</li>
<li>S = ${frac('1', '2')}|x<sub>AB</sub>·y<sub>AC</sub> − x<sub>AC</sub>·y<sub>AB</sub>| = ${frac('1', '2')}|(${F(B[0].sub(A[0]))})·(${F(C[1].sub(A[1]))}) − (${F(C[0].sub(A[0]))})·(${F(B[1].sub(A[1]))})| = ${frac('1', '2')} · ${F(new Fr(Math.abs(det.n), det.d))} = <b>${F(S)}</b>.</li></ol>
${plot([], P.map(p => [p[0].val(), p[1].val(), p[2]]), [P.map(p => [p[0].val(), p[1].val()])])}</div>`);
    } catch (e) { err(e.message); } }
    live([...document.querySelectorAll('.calc input')], run);
  };

  // ô tính nhanh trang chủ: quy đồng
  T.home = () => {
    const run = () => { try { const fs = fracsIn($('#f').value); if (fs.length < 2) return show('<p class="note">Nhập hai phân số trở lên, ví dụ 3/4; 5/6.</p>'); const M = fs.map(f => f.d).reduce(lcm); show(`<div class="big">${fs.map(f => F(f, { keep: true })).join('<span class="sep">;</span>')} <span class="mo">→</span> ${fs.map(f => raw(f.n * M / f.d, M)).join('<span class="sep">;</span>')}</div><p class="note">Mẫu số chung nhỏ nhất: ${M}. <a href="/quy-dong-mau-so">Xem lời giải từng bước</a></p>`); } catch (e) { err(e.message); } };
    live(['#f'], run);
  };

  (T[tool] || (() => {}))();
})();

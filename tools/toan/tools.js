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
    const run = () => { try { const fs = fracsIn($('#f').value); if (fs.length < 2) return show('<p class="note">Nhập hai phân số trở lên, ví dụ 3/4; 5/6.</p>'); const M = fs.map(f => f.d).reduce(lcm); show(`<div class="big">${fs.map(f => F(f, { keep: true })).join('<span class="sep">;</span>')} <span class="mo">→</span> ${fs.map(f => raw(f.n * M / f.d, M)).join('<span class="sep">;</span>')}</div><p class="note">Mẫu số chung nhỏ nhất: ${M}. <a href="/toan/quy-dong-mau-so">Xem lời giải từng bước</a></p>`); } catch (e) { err(e.message); } };
    live(['#f'], run);
  };

  // ===================== ĐỢT 2 =====================
  const OPV = { '+': '+', '-': '−', '×': '×', ':': ':' };
  const tid = f => f.n < 0 ? `(${F(f)})` : F(f);
  const mixedV = f => {
    if (f.d === 1 || Math.abs(f.n) < f.d) return F(f);
    const a = Math.abs(f.n), w = Math.floor(a / f.d), r = a % f.d;
    return (f.n < 0 ? '<span class="mo">−</span>' : '') + `<span class="mn">${num(w)}</span>` + frac(num(r), num(f.d));
  };
  const mixedLine = f => (f.d === 1 || Math.abs(f.n) < f.d) ? '' : `Đổi ra hỗn số: ${num(Math.abs(f.n))} : ${num(f.d)} = ${num(Math.floor(Math.abs(f.n) / f.d))} dư ${num(Math.abs(f.n) % f.d)}, nên ${F(f)} = <b>${mixedV(f)}</b>.`;
  // một phép tính hai phân số, trả về chuỗi trình bày và kết quả
  function binWork(a, b, op) {
    if (op === '+' || op === '-') {
      const r = op === '+' ? a.add(b) : a.sub(b);
      if (a.d === b.d) return { r, w: `${frac(`${num(a.n)} ${OPV[op]} ${b.n < 0 ? `(${num(b.n)})` : num(b.n)}`, a.d)} = ${F(r)}` };
      const L = lcm(a.d, b.d), an = a.n * (L / a.d), bn = b.n * (L / b.d);
      return { r, w: `${frac(num(an), L)} ${OPV[op]} ${frac(num(bn), L)} = ${frac(num(op === '+' ? an + bn : an - bn), L)}${new Fr(op === '+' ? an + bn : an - bn, L).d !== L || Math.abs(op === '+' ? an + bn : an - bn) !== Math.abs(r.n) ? ` = ${F(r)}` : ''}` , note: `mẫu chung ${L}` };
    }
    if (op === '×') { const r = a.mul(b); return { r, w: `${frac(`${num(a.n)} · ${b.n < 0 ? `(${num(b.n)})` : num(b.n)}`, `${num(a.d)} · ${num(b.d)}`)} = ${F(r)}` }; }
    if (!b.n) throw new Error('Không chia được cho 0.');
    const rec = new Fr(b.d, b.n), r = a.div(b);
    return { r, w: `${tid(a)} · ${tid(rec)} = ${F(r)}`, note: `nhân với phân số đảo ngược ${F(rec)}` };
  }
  // biểu thức phân số: + − × : và ngoặc
  function parseFracExpr(src) {
    const s = String(src).replace(/−/g, '-').replace(/÷/g, ':').replace(/[*·xX]/g, '×');
    const re = /\s*(\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?|[+\-×:()])/y; const tk = []; let m; re.lastIndex = 0;
    while (re.lastIndex < s.length) { if (/^\s*$/.test(s.slice(re.lastIndex))) break; m = re.exec(s); if (!m) throw new Error(`Không hiểu ký tự “${s.slice(re.lastIndex).trim()[0]}”. Dùng + − × : và ngoặc, phân số viết a/b.`); tk.push(m[1].replace(/\s/g, '')); }
    let i = 0; const peek = () => tk[i], eat = t => { if (tk[i] !== t) throw new Error(t === ')' ? 'Thiếu dấu đóng ngoặc.' : 'Biểu thức chưa đúng.'); i++; };
    function expr() { let a = term(); while (peek() === '+' || peek() === '-') { const op = tk[i++]; a = { t: 'op', op, a, b: term() }; } return a; }
    function term() { let a = fac(); while (peek() === '×' || peek() === ':') { const op = tk[i++]; a = { t: 'op', op, a, b: fac() }; } return a; }
    function fac() {
      const t = peek(); if (t == null) throw new Error('Biểu thức còn thiếu số ở cuối.');
      if (t === '-') { i++; return { t: 'neg', a: fac() }; }
      if (t === '(') { i++; const e = expr(); eat(')'); e.par = true; return e; }
      if (/^\d/.test(t)) { i++; const mm = t.match(/^(\d+)\/(\d+)$/); if (mm) { if (+mm[2] === 0) throw new Error('Mẫu số phải khác 0.'); return { t: 'num', v: new Fr(+mm[1], +mm[2]), h: raw(+mm[1], +mm[2]) }; } const f = Fr.of(t); return { t: 'num', v: f, h: `<span class="mn">${esc(t)}</span>` }; }
      throw new Error('Biểu thức chưa đúng gần “' + t + '”.');
    }
    if (!tk.length) throw new Error('Hãy nhập biểu thức, ví dụ 1/2 + 3/4 × 2/5.');
    const e = expr(); if (i < tk.length) throw new Error(tk[i] === ')' ? 'Thừa dấu đóng ngoặc.' : 'Biểu thức chưa đúng.'); return e;
  }
  const rend = n => { const h = n.t === 'num' ? n.h : n.t === 'neg' ? `−${rend(n.a)}` : `${rend(n.a)} <span class="mo">${OPV[n.op]}</span> ${rend(n.b)}`; return n.par ? `(${h})` : h; };
  function evalSteps(n, st) {
    if (n.t === 'num') return n.v;
    if (n.t === 'neg') return evalSteps(n.a, st).neg();
    const a = evalSteps(n.a, st), b = evalSteps(n.b, st), { r, w, note } = binWork(a, b, n.op);
    st.push(`${tid(a)} ${OPV[n.op]} ${tid(b)}${note ? ` <span class="note">(${note})</span>` : ''} = ${w}`); return r;
  }
  T['tinh-phan-so'] = () => {
    const run = () => { try {
      const e = parseFracExpr($('#f').value), st = [], r = evalSteps(e, st);
      show(`<div class="big">${rend(e)} = ${F(r)}</div><ol class="steps"><li>Thứ tự thực hiện: trong ngoặc trước, rồi nhân chia, rồi cộng trừ, từ trái sang phải.</li>${st.map(x => `<li>${x}</li>`).join('')}${mixedLine(r) ? `<li>${mixedLine(r)}</li>` : ''}<li>Giá trị thập phân: ${fmt(r.val(), 6)}.</li></ol>`);
    } catch (e) { err(e.message); } };
    MK.chips('#ex', [['2/3 + 5/6', '2/3 + 5/6'], ['7/8 − 1/6', '7/8 - 1/6'], ['3/4 × 8/9', '3/4 × 8/9'], ['5/6 : 10/9', '5/6 : 10/9'], ['1/2 + 3/4 × 2/5', '1/2 + 3/4 × 2/5'], ['(1/3 − 1/4) : 5/12', '(1/3 - 1/4) : 5/12']], x => { $('#f').value = x; run(); });
    live(['#f'], run);
  };

  T['so-sanh-phan-so'] = () => {
    const run = () => { try {
      const items = ($('#f').value.match(/-?\d+\s*\/\s*-?\d+|-?\d+(?:[.,]\d+)?/g) || []).map(t => t.replace(/\s/g, ''));
      if (items.length < 2) return show('<p class="note">Nhập ít nhất hai phân số, ví dụ 3/4; 5/7.</p>');
      const fs = items.map(t => Fr.of(t)), M = fs.map(f => f.d).reduce(lcm), nn = fs.map(f => f.n * (M / f.d));
      const idx = fs.map((_, i) => i).sort((x, y) => nn[x] - nn[y]);
      const chain = idx.map((k, j) => (j ? `<span class="mo">${nn[idx[j - 1]] === nn[k] ? '=' : '&lt;'}</span>` : '') + raw(...(items[k].includes('/') ? items[k].split('/').map(Number) : [fs[k].n, fs[k].d]))).join(' ');
      let cross = '';
      if (fs.length === 2) { const [a, b] = fs, L = a.n * b.d, R = b.n * a.d; cross = `<li>Cách khác (nhân chéo, mẫu dương): ${num(a.n)} · ${num(b.d)} = ${num(L)} và ${num(b.n)} · ${num(a.d)} = ${num(R)}; vì ${num(L)} ${L < R ? '&lt;' : L > R ? '&gt;' : '='} ${num(R)} nên ${F(a)} ${L < R ? '&lt;' : L > R ? '&gt;' : '='} ${F(b)}.</li>`; }
      show(`<div class="big">${chain}</div><ol class="steps"><li>Rút gọn và đưa về mẫu dương: ${fs.map(f => F(f)).join('; ')}.</li>
<li>Quy đồng với mẫu chung ${M}: ${fs.map((f, i) => `${F(f)} = ${frac(num(nn[i]), M)}`).join('; ')}.</li>
<li>Cùng mẫu dương thì phân số nào có tử lớn hơn thì lớn hơn. Xếp các tử ${idx.map(k => num(nn[k])).join(' ≤ ')}, ta được thứ tự tăng dần ở trên.</li>${cross}</ol>`);
    } catch (e) { err(e.message); } };
    MK.chips('#ex', [['3/4 và 5/7', '3/4; 5/7'], ['2/3; 3/5; 5/8', '2/3; 3/5; 5/8'], ['−3/4; −5/6', '-3/4; -5/6'], ['7/12; 5/8; 2/3; 3/4', '7/12; 5/8; 2/3; 3/4']], x => { $('#f').value = x; run(); });
    live(['#f'], run);
  };

  T['doi-so-thap-phan-sang-phan-so'] = () => {
    const run = () => { try {
      const s = $('#d').value.trim().replace(/−/g, '-').replace(/\s/g, '').replace(',', '.');
      const m = s.match(/^(-)?(\d*)(?:\.(\d*?))?(?:\((\d+)\))?$/);
      if (!s || !m || (!m[2] && !m[3] && !m[4])) throw new Error('Nhập số thập phân như 0,375 hoặc số thập phân vô hạn tuần hoàn như 0,(3), 1,2(36).');
      const neg = m[1] ? -1 : 1, ip = m[2] || '0', a = m[3] || '', rep = m[4] || '', st = []; let r;
      const shown = esc(s.replace('.', ','));
      if (!rep) {
        const den = 10 ** a.length, top = +(ip + a); r = new Fr(neg * top, den);
        st.push(a.length ? `Có ${a.length} chữ số sau dấu phẩy nên viết thành phân số có mẫu 10${a.length > 1 ? `<sup>${a.length}</sup>` : ''} = ${num(den)}: ${frac(num(neg * top), num(den))}.` : 'Đây là số nguyên.');
        const g = gcd(top, den); st.push(g > 1 ? `Rút gọn cho ƯCLN(${num(top)}, ${num(den)}) = ${num(g)}: ${F(r)}.` : 'Phân số đã tối giản.');
      } else {
        const k = a.length, ml = rep.length, big = BigInt(ip + a + rep), small = BigInt(ip + a);
        const top = Number(big - small), den = 10 ** k * (10 ** ml - 1); r = new Fr(neg * top, den);
        st.push(`Đặt ${v('x')} = ${ip},${a}(${rep}). Chu kỳ “${rep}” có ${ml} chữ số${k ? `, trước chu kỳ có ${k} chữ số` : ''}.`);
        st.push(`Nhân với 10<sup>${k + ml}</sup> và 10<sup>${k}</sup> để phần tuần hoàn thẳng hàng: ${num(10 ** (k + ml))}${v('x')} = ${ip}${a}${rep},(${rep}) và ${num(10 ** k)}${v('x')} = ${ip}${a},(${rep}).`);
        st.push(`Trừ vế theo vế: ${num(den)}${v('x')} = ${num(Number(big))} − ${num(Number(small))} = ${num(top)}, suy ra ${v('x')} = ${frac(num(top), num(den))}${gcd(top, den) > 1 ? ` = ${F(new Fr(top, den))}` : ''}.`);
        if (neg < 0) st.push(`Thêm dấu trừ: ${F(r)}.`);
      }
      show(`<div class="big">${shown} = ${F(r)}${mixedLine(r) ? ` = ${mixedV(r)}` : ''}</div><ol class="steps">${st.map(x => `<li>${x}</li>`).join('')}${mixedLine(r) ? `<li>${mixedLine(r)}</li>` : ''}<li>Dạng phần trăm: ${fmt(r.val() * 100, 6)}%.</li></ol>`);
    } catch (e) { err(e.message); } };
    MK.chips('#ex', [['0,375', '0,375'], ['2,45', '2,45'], ['0,(3)', '0,(3)'], ['0,1(6)', '0,1(6)'], ['1,(27)', '1,(27)'], ['−0,0125', '-0,0125']], x => { $('#d').value = x; run(); });
    live(['#d'], run);
  };

  function parseMixedV(raw0) {
    const s = String(raw0).trim().replace(/−/g, '-');
    if (!s) throw new Error('Nhập hỗn số dạng 2 1/3, phân số 7/3 hoặc số nguyên.');
    const m = s.match(/^(-)?\s*(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (m) { if (+m[4] === 0) throw new Error('Mẫu số phải khác 0.'); return { fr: new Fr((m[1] ? -1 : 1) * (+m[2] * +m[4] + +m[3]), +m[4]), mx: { neg: !!m[1], w: +m[2], n: +m[3], d: +m[4] } }; }
    return { fr: Fr.of(s.replace(/\s+/g, '')), mx: null };
  }
  const mxIn = p => p.mx ? (p.mx.neg ? '<span class="mo">−</span>' : '') + `<span class="mn">${p.mx.w}</span>` + frac(p.mx.n, p.mx.d) : F(p.fr);
  T['tinh-hon-so'] = () => {
    const run = () => { try {
      const A = parseMixedV($('#a').value), B = parseMixedV($('#b').value), op = $('#op').value;
      const conv = [A, B].filter(p => p.mx).map(p => `${mxIn(p)} = ${frac(`${p.mx.w} · ${p.mx.d} + ${p.mx.n}`, p.mx.d)} = ${F(p.fr)}`);
      const { r, w, note } = binWork(A.fr, B.fr, op);
      show(`<div class="big">${mxIn(A)} <span class="mo">${OPV[op]}</span> ${mxIn(B)} = ${mixedV(r)}</div><ol class="steps">${conv.length ? `<li>Đổi hỗn số ra phân số (phần nguyên nhân mẫu cộng tử, giữ nguyên mẫu): ${conv.join('; ')}.</li>` : ''}
<li>Thực hiện phép tính${note ? ` (${note})` : ''}: ${tid(A.fr)} ${OPV[op]} ${tid(B.fr)} = ${w}.</li>${mixedLine(r) ? `<li>${mixedLine(r)}</li>` : ''}<li>Giá trị thập phân: ${fmt(r.val(), 6)}.</li></ol>`);
    } catch (e) { err(e.message); } };
    MK.chips('#ex', [['2 1/3 + 1 3/4', ['2 1/3', '+', '1 3/4']], ['5 1/2 − 2 2/3', ['5 1/2', '-', '2 2/3']], ['1 1/2 × 2 2/5', ['1 1/2', '×', '2 2/5']], ['3 3/4 : 1 1/4', ['3 3/4', ':', '1 1/4']]], ([a, o, b]) => { $('#a').value = a; $('#op').value = o; $('#b').value = b; run(); });
    live(['#a', '#b', '#op'], run);
  };

  // ---- thống kê bổ sung ----
  T['tinh-trung-binh-cong'] = () => {
    const mode = MK.modes_ui(() => run());
    MK.chips('#ex', [['Điểm 10 bạn', '7 8 6 9 10 5 8 7 9 6'], ['Chiều cao (cm)', '152 160 148 155 163 158 150 171 157'], ['Số thập phân', '2,5 3,1 2,8 3,4 2,9 3,0']], x => { document.querySelector('.mode button[data-mode=list]').click(); $('#xs').value = x; run(); });
    function run() { try {
      const md = mode();
      if (md === 'w') {
        const xs = MK.numbers($('#wx').value), ws = MK.numbers($('#ww').value);
        if (!xs.length) return show('<p class="note">Nhập các điểm và hệ số tương ứng.</p>');
        if (xs.length !== ws.length) throw new Error(`Có ${xs.length} điểm nhưng ${ws.length} hệ số: hai dòng phải dài bằng nhau.`);
        const W = MK.sum(ws); if (!(W > 0)) throw new Error('Tổng hệ số phải lớn hơn 0.');
        const S = MK.sum(xs.map((x, i) => x * ws[i]));
        return show(`<div class="big">x̄ = ${fmt(S / W, 2)}</div><ol class="steps"><li>Nhân mỗi điểm với hệ số rồi cộng lại: ${xs.map((x, i) => `${fmt(x)} · ${fmt(ws[i])}`).join(' + ')} = ${fmt(S)}.</li><li>Tổng các hệ số: ${ws.map(w => fmt(w)).join(' + ')} = ${fmt(W)}.</li><li>Trung bình có trọng số: x̄ = ${frac(fmt(S), fmt(W))} = <b>${fmt(S / W, 4)}</b> ≈ ${fmt(S / W, 1)} (làm tròn một chữ số thập phân).</li></ol>`);
      }
      const a = md === 'tbl' ? MK.sample($('#vs').value, $('#fs').value) : MK.sample($('#xs').value);
      if (!a.length) return show('<p class="note">Nhập mẫu số liệu.</p>');
      const n = a.length, S = MK.sum(a), m = S / n;
      let tb = '';
      if (md === 'tbl') { const xs = MK.numbers($('#vs').value), fs = MK.numbers($('#fs').value); tb = `<li>Với bảng tần số: x̄ = ${frac('n<sub>1</sub>x<sub>1</sub> + … + n<sub>k</sub>x<sub>k</sub>', 'n')} = ${frac(xs.map((x, i) => `${fmt(fs[i])} · ${fmt(x)}`).join(' + '), n)}.</li>`; }
      show(`<div class="big">x̄ = ${fmt(m)}</div><ol class="steps"><li>Số số liệu: n = ${n}; tổng các số liệu: ${n <= 25 ? a.map(x => fmt(x)).join(' + ') + ' = ' : ''}${fmt(S)}.</li>${tb}<li>Số trung bình cộng: x̄ = ${frac(fmt(S), n)} = <b>${fmt(m)}</b>.</li><li>So sánh: trung vị M<sub>e</sub> = ${fmt(MK.median(a.slice().sort((x, y) => x - y)))}. Nếu hai số chênh nhiều, mẫu có thể có giá trị bất thường.</li></ol>`);
    } catch (e) { err(e.message); } }
    live(['#xs', '#vs', '#fs', '#wx', '#ww'], run);
  };

  T['tim-mot'] = () => {
    const get = sampleUI(() => run());
    function run() { try {
      const a = get(); if (!a.length) return show('<p class="note">Nhập mẫu số liệu.</p>');
      const md = MK.modes(a), rows = [...md.all].sort((x, y) => x[0] - y[0]);
      show(`<div class="big">${md.count === 1 ? 'Không có mốt' : `M<sub>o</sub> = ${md.values.sort((x, y) => x - y).map(x => fmt(x)).join('; ')}`}</div>
<div class="tbl"><table><thead><tr><th>Giá trị</th>${rows.map(r => `<td${r[1] === md.count && md.count > 1 ? ' class="hlc"' : ''}>${fmt(r[0])}</td>`).join('')}</tr></thead><tbody><tr><th>Tần số</th>${rows.map(r => `<td${r[1] === md.count && md.count > 1 ? ' class="hlc"' : ''}>${r[1]}</td>`).join('')}</tr></tbody></table></div>
<ol class="steps"><li>Đếm số lần xuất hiện của mỗi giá trị (bảng tần số ở trên).</li><li>${md.count === 1 ? 'Mỗi giá trị chỉ xuất hiện một lần nên mẫu không có mốt.' : `Tần số lớn nhất là ${md.count}, ứng với ${md.values.length > 1 ? 'các giá trị' : 'giá trị'} <b>${md.values.map(x => fmt(x)).join('; ')}</b>${md.values.length > 1 ? `. Mẫu có ${md.values.length} mốt.` : '.'}`}</li></ol>`);
    } catch (e) { err(e.message); } }
  };

  T['khoang-tu-phan-vi'] = () => {
    const get = sampleUI(() => run());
    function run() { try {
      const a = get(); if (!a.length) return show('<p class="note">Nhập mẫu số liệu.</p>'); need(a, 3);
      const q = MK.quartiles(a), o = outliers(q);
      show(`<div class="big">Δ<sub>Q</sub> = ${fmt(o.dq)}</div><ol class="steps">${quartileSteps(q)}<li>Khoảng tứ phân vị: Δ<sub>Q</sub> = Q<sub>3</sub> − Q<sub>1</sub> = ${fmt(q.Q3)} − ${fmt(q.Q1)} = <b>${fmt(o.dq)}</b>. Khoảng này chứa khoảng 50% số liệu ở giữa mẫu.</li>
<li>Giá trị ngoại lệ: nhỏ hơn Q<sub>1</sub> − 1,5Δ<sub>Q</sub> = ${fmt(o.lo)} hoặc lớn hơn Q<sub>3</sub> + 1,5Δ<sub>Q</sub> = ${fmt(o.hi)}: ${o.o.length ? `<b>${list(o.o)}</b>` : 'không có'}.</li></ol>`);
    } catch (e) { err(e.message); } }
  };

  T['ve-bieu-do-histogram'] = () => {
    const mode = MK.modes_ui(() => run());
    const nice = x => { const p = 10 ** Math.floor(Math.log10(x)), m = x / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; };
    function run() { try {
      let groups, note = '';
      if (mode() === 'raw') {
        const a = MK.numbers($('#xs').value); if (a.length < 2) return show('<p class="note">Nhập ít nhất 2 số liệu.</p>');
        const mn = Math.min(...a), mx = Math.max(...a); let k = parseInt($('#k').value, 10);
        if (!(k > 0)) { k = Math.ceil(1 + Math.log2(a.length)); note = `Số nhóm tự chọn theo quy tắc Sturges: k ≈ 1 + log<sub>2</sub>(${a.length}) → ${k}. `; }
        let h = +$('#h').value.replace(',', '.'); if (!(h > 0)) h = nice((mx - mn || 1) / k);
        let a0 = $('#a0').value.trim() ? +$('#a0').value.replace(',', '.') : Math.floor(mn / h) * h;
        if (a0 > mn) throw new Error('Đầu mút đầu tiên phải nhỏ hơn hoặc bằng số liệu nhỏ nhất.');
        let cnt = Math.max(1, Math.ceil((mx - a0) / h + 1e-9)); if (a0 + cnt * h <= mx) cnt++;
        if (cnt > 60) throw new Error('Quá nhiều nhóm; hãy tăng độ dài nhóm.');
        groups = Array.from({ length: cnt }, (_, i) => [a0 + i * h, a0 + (i + 1) * h, 0]);
        a.forEach(x => { const i = Math.min(cnt - 1, Math.floor((x - a0) / h + 1e-9)); groups[i][2]++; });
        note += `Độ dài nhóm h = ${fmt(h)}, bắt đầu từ ${fmt(a0)}.`;
      } else {
        const a0 = +$('#g0').value.replace(',', '.'), h = +$('#gh').value.replace(',', '.'), fs = MK.numbers($('#gf').value);
        if (!isFinite(a0) || !(h > 0) || !fs.length) throw new Error('Nhập đầu mút đầu tiên, độ dài nhóm và các tần số.');
        groups = fs.map((f, i) => [a0 + i * h, a0 + (i + 1) * h, f]);
      }
      const n = MK.sum(groups.map(g => g[2])), maxF = Math.max(...groups.map(g => g[2]), 1), poly = $('#poly').checked;
      const W = 640, H = 340, L = 46, B = 40, Tp = 16, R = 16, cw = (W - L - R) / groups.length, Y = f => H - B - f / maxF * (H - B - Tp - 10);
      const step = Math.max(1, Math.ceil(maxF / 6)); let g = '';
      for (let t = 0; t <= maxF; t += step) g += `<line x1="${L}" y1="${Y(t)}" x2="${W - R}" y2="${Y(t)}" class="gl"/><text x="${L - 6}" y="${Y(t) + 4}" text-anchor="end" class="tk">${t}</text>`;
      groups.forEach(([l, r, f], i) => { const x = L + i * cw; g += `<rect x="${x}" y="${Y(f)}" width="${cw}" height="${H - B - Y(f)}" class="bx0"/>${f ? `<text x="${x + cw / 2}" y="${Y(f) - 5}" text-anchor="middle" class="tk">${f}</text>` : ''}<text x="${x}" y="${H - B + 16}" text-anchor="middle" class="tk">${fmt(l, 3)}</text>`; });
      g += `<text x="${L + groups.length * cw}" y="${H - B + 16}" text-anchor="middle" class="tk">${fmt(groups[groups.length - 1][1], 3)}</text><line x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}" class="ax"/><line x1="${L}" y1="${Tp}" x2="${L}" y2="${H - B}" class="ax"/>`;
      if (poly) { const pts = [[L - cw / 2, 0], ...groups.map((gg, i) => [L + i * cw + cw / 2, gg[2]]), [L + groups.length * cw + cw / 2, 0]].map(([x, f]) => `${Math.max(L, Math.min(W - R, x))},${Y(f)}`).join(' '); g += `<polyline points="${pts}" fill="none" class="ln"/>`; }
      show(`<figure class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ tần số dạng cột (histogram)">${g}</svg></figure>
<div class="tbl"><table><thead><tr><th>Nhóm</th><th>Tần số</th><th>Tần số tương đối</th></tr></thead><tbody>${groups.map(([l, r, f]) => `<tr><td>[${fmt(l)}; ${fmt(r)})</td><td>${f}</td><td>${fmt(f / n * 100, 1)}%</td></tr>`).join('')}<tr><th>Tổng</th><th>${n}</th><th>100%</th></tr></tbody></table></div><p class="note">${note} Các cột vẽ liền nhau vì các nhóm liền nhau. Bấm chuột phải vào biểu đồ để lưu ảnh.</p>`);
    } catch (e) { err(e.message); } }
    MK.chips('#ex', [['Điểm thi 30 bạn', '5,5 6 7,5 8 6,5 7 9 4,5 6 7 8,5 7,5 6 5 7 8 9,5 6,5 7 7,5 8 6 5,5 7 8 6,5 7 9 8 7'], ['Cân nặng (kg)', '45 52 48 50 55 47 53 49 51 58 46 54 50 52 49 56 48 51']], x => { document.querySelector('.mode button[data-mode=raw]').click(); $('#xs').value = x; run(); });
    live(['#xs', '#k', '#h', '#a0', '#g0', '#gh', '#gf', '#poly'], run);
  };

  // ---- đại số ----
  // đồ thị hàm số: biên dịch biểu thức an toàn
  function compileFx(src) {
    const s = String(src).toLowerCase().replace(/\s+/g, '').replace(/−/g, '-').replace(/×|·/g, '*').replace(/÷|:/g, '/').replace(/,/g, '.').replace(/√/g, 'sqrt');
    if (!s) throw new Error('Nhập biểu thức của hàm số.');
    const re = /(\d+\.?\d*|\.\d+)|(sqrt|sin|cos|tan|cot|abs|ln|log|exp|pi|e|x)|([+\-*/^()])/y; const tk = [];
    re.lastIndex = 0; while (re.lastIndex < s.length) { const m = re.exec(s); if (!m) throw new Error(`Không hiểu “${s.slice(re.lastIndex, re.lastIndex + 6)}”. Dùng x, số, + − * / ^, ngoặc và sqrt, sin, cos, tan, abs, ln, log, exp.`); tk.push(m[1] ? { t: 'n', v: +m[1] } : m[2] ? (['pi', 'e', 'x'].includes(m[2]) ? { t: m[2] === 'x' ? 'x' : 'n', v: m[2] === 'pi' ? Math.PI : Math.E } : { t: 'f', v: m[2] }) : { t: m[3] }); }
    // nhân ngầm: 2x, 3(x+1), (x+1)(x-1), x sin(x)
    const t2 = []; tk.forEach((t, i) => { const p = t2[t2.length - 1]; if (p && (p.t === 'n' || p.t === 'x' || p.t === ')') && (t.t === 'n' || t.t === 'x' || t.t === 'f' || t.t === '(')) t2.push({ t: '*' }); t2.push(t); });
    let i = 0; const pk = () => t2[i] && t2[i].t;
    const F1 = { sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: x => 1 / Math.tan(x), abs: Math.abs, ln: Math.log, log: Math.log10, exp: Math.exp };
    function E() { let a = Tm(); while (pk() === '+' || pk() === '-') { const o = t2[i++].t, b = Tm(), aa = a; a = o === '+' ? x => aa(x) + b(x) : x => aa(x) - b(x); } return a; }
    function Tm() { let a = U(); while (pk() === '*' || pk() === '/') { const o = t2[i++].t, b = U(), aa = a; a = o === '*' ? x => aa(x) * b(x) : x => aa(x) / b(x); } return a; }
    function U() { if (pk() === '-') { i++; const a = U(); return x => -a(x); } if (pk() === '+') { i++; return U(); } return P(); }
    function P() { const b = A(); if (pk() === '^') { i++; const e = U(); return x => { const bb = b(x), ee = e(x); if (bb < 0 && !Number.isInteger(ee)) { const r = 1 / ee; if (Number.isInteger(r) && r % 2) return -Math.pow(-bb, ee); } return Math.pow(bb, ee); }; } return b; }
    function A() {
      const t = t2[i]; if (!t) throw new Error('Biểu thức còn thiếu ở cuối.');
      if (t.t === 'n') { i++; const c = t.v; return () => c; }
      if (t.t === 'x') { i++; return x => x; }
      if (t.t === '(') { i++; const e = E(); if (pk() !== ')') throw new Error('Thiếu dấu đóng ngoặc.'); i++; return e; }
      if (t.t === 'f') { i++; const fn = F1[t.v]; let arg; if (pk() === '(') { i++; arg = E(); if (pk() !== ')') throw new Error('Thiếu dấu đóng ngoặc.'); i++; } else arg = P(); return x => fn(arg(x)); }
      throw new Error('Biểu thức chưa đúng.');
    }
    const f = E(); if (i < t2.length) throw new Error('Biểu thức chưa đúng.'); return f;
  }
  const COLORS = ['#5b2fc9', '#d93636', '#1d7a4f'];
  const pretty = src => esc(src).replace(/\^\(([^()]+)\)/g, '<sup>$1</sup>').replace(/\^(-?[\d.,]+|x)/g, '<sup>$1</sup>').replace(/\*/g, '·').replace(/-/g, '−').replace(/sqrt/g, '√').replace(/(^|[^a-z])x(?![a-z])/g, '$1<i class="mv">x</i>');
  function fplot(fns, x0, x1, y0, y1, marks = []) {
    const W = 640, H = 420, X = x => (x - x0) / (x1 - x0) * W, Y = y => H - (y - y0) / (y1 - y0) * H;
    const tick = r => { const raw0 = r / 10, p = 10 ** Math.floor(Math.log10(raw0)), m = raw0 / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; };
    const sx = tick(x1 - x0), sy = tick(y1 - y0); let g = '';
    for (let t = Math.ceil(x0 / sx) * sx; t <= x1; t += sx) g += `<line x1="${X(t)}" y1="0" x2="${X(t)}" y2="${H}" class="gl"/>${Math.abs(t) > 1e-9 && y0 <= 0 && y1 >= 0 ? `<text x="${X(t)}" y="${Math.min(H - 4, Y(0) + 14)}" text-anchor="middle" class="tk">${fmt(t, 3)}</text>` : ''}`;
    for (let t = Math.ceil(y0 / sy) * sy; t <= y1; t += sy) g += `<line x1="0" y1="${Y(t)}" x2="${W}" y2="${Y(t)}" class="gl"/>${Math.abs(t) > 1e-9 && x0 <= 0 && x1 >= 0 ? `<text x="${Math.max(4, X(0) - 5)}" y="${Y(t) + 4}" text-anchor="end" class="tk">${fmt(t, 3)}</text>` : ''}`;
    if (y0 <= 0 && y1 >= 0) g += `<line x1="0" y1="${Y(0)}" x2="${W}" y2="${Y(0)}" class="ax"/>`;
    if (x0 <= 0 && x1 >= 0) g += `<line x1="${X(0)}" y1="0" x2="${X(0)}" y2="${H}" class="ax"/><text x="${X(0) + 4}" y="${Math.min(H - 4, Math.max(12, Y(0) + 14))}" class="tk">O</text>`;
    fns.forEach((f, k) => {
      let d = '', prev = null; const N = 800, span = y1 - y0;
      for (let j = 0; j <= N; j++) { const x = x0 + (x1 - x0) * j / N; let y; try { y = f(x); } catch { y = NaN; }
        if (!isFinite(y) || (prev != null && Math.abs(y - prev) > span * 1.5)) { prev = isFinite(y) ? y : null; if (isFinite(y)) d += `M${X(x).toFixed(1)},${Y(Math.max(y0 - span, Math.min(y1 + span, y))).toFixed(1)}`; continue; }
        const yc = Math.max(y0 - span, Math.min(y1 + span, y)); d += (prev == null ? 'M' : 'L') + `${X(x).toFixed(1)},${Y(yc).toFixed(1)}`; prev = y; }
      g += `<path d="${d}" fill="none" stroke="${COLORS[k]}" stroke-width="2.4" stroke-linejoin="round"/>`;
    });
    marks.forEach(([x, y, lab]) => { if (x >= x0 && x <= x1 && y >= y0 && y <= y1) g += `<circle cx="${X(x)}" cy="${Y(y)}" r="4" class="pt"/>${lab ? `<text x="${X(x) + 6}" y="${Y(y) - 6}" class="pl">${esc(lab)}</text>` : ''}`; });
    return `<figure class="chart plane wide"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Đồ thị hàm số"><defs><clipPath id="cf"><rect width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#cf)">${g}</g></svg></figure>`;
  }
  function rootsOf(f, x0, x1) {
    const r = [], N = 2000; let px = x0, py = f(x0);
    for (let j = 1; j <= N; j++) { const x = x0 + (x1 - x0) * j / N, y = f(x);
      if (isFinite(py) && Math.abs(py) < 1e-12) { if (!r.length || Math.abs(r[r.length - 1] - px) > 1e-6) r.push(px); }
      else if (isFinite(py) && isFinite(y) && py * y < 0 && Math.abs(y - py) < 1e6) { let a = px, b = x, fa = py; for (let k = 0; k < 60; k++) { const mm = (a + b) / 2, fm = f(mm); if (fa * fm <= 0) b = mm; else { a = mm; fa = fm; } } const z = (a + b) / 2; if (Math.abs(f(z)) < 1e-6) r.push(z); }
      px = x; py = y; }
    return r.slice(0, 12);
  }

  T['ve-do-thi-ham-so'] = () => {
    const run = () => { try {
      const srcs = ['#f1', '#f2', '#f3'].map(id => $(id).value.trim()), fns = [], names = [];
      srcs.forEach((s, k) => { if (s) { fns.push(compileFx(s)); names.push([k, s]); } });
      if (!fns.length) return show('<p class="note">Nhập ít nhất một hàm số, ví dụ x^2 - 2x - 3.</p>');
      let x0 = +$('#x0').value.replace(',', '.'), x1 = +$('#x1').value.replace(',', '.'); if (!(x1 > x0)) { x0 = -10; x1 = 10; }
      let y0 = $('#y0').value.trim() ? +$('#y0').value.replace(',', '.') : NaN, y1 = $('#y1').value.trim() ? +$('#y1').value.replace(',', '.') : NaN;
      if (!(y1 > y0)) { const ys = []; fns.forEach(f => { for (let j = 0; j <= 200; j++) { const y = f(x0 + (x1 - x0) * j / 200); if (isFinite(y)) ys.push(y); } }); ys.sort((a, b) => a - b);
        const lo = ys[Math.floor(ys.length * 0.05)] ?? -5, hi = ys[Math.ceil(ys.length * 0.95) - 1] ?? 5; const pad = (hi - lo) * 0.15 || 2; y0 = Math.min(lo - pad, -1); y1 = Math.max(hi + pad, 1); }
      const f = fns[0], roots = rootsOf(f, x0, x1), y00 = f(0);
      const marks = roots.map(r => [r, 0, '']); if (isFinite(y00)) marks.push([0, y00, '']);
      const xs = Array.from({ length: 9 }, (_, j) => x0 + (x1 - x0) * j / 8);
      show(`<div class="legend">${names.map(([k, s], j) => `<span><i style="background:${COLORS[j]}"></i>${v('y')}<sub>${j + 1}</sub> = ${pretty(s)}</span>`).join('')}</div>${fplot(fns, x0, x1, y0, y1, marks)}
<ol class="steps"><li>Giao điểm của đồ thị ${v('y')} = ${pretty(names[0][1])} với trục Ox (trong khoảng đang vẽ): ${roots.length ? roots.map(r => `${v('x')} ≈ ${fmt(r)}`).join('; ') : 'không có'}.</li>
<li>Giao điểm với trục Oy: ${isFinite(y00) ? `(0; ${fmt(y00)})` : 'không có (hàm số không xác định tại x = 0)'}.</li></ol>
<div class="tbl"><table><thead><tr><th>${v('x')}</th>${xs.map(x => `<td>${fmt(x, 2)}</td>`).join('')}</tr></thead><tbody>${fns.map((g, j) => `<tr><th>${v('y')}<sub>${j + 1}</sub></th>${xs.map(x => { const y = g(x); return `<td>${isFinite(y) ? fmt(y, 3) : '—'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`);
    } catch (e) { err(e.message); } };
    MK.chips('#ex', [['x² − 2x − 3', 'x^2 - 2x - 3'], ['x³ − 3x', 'x^3 - 3x'], ['(2x+1)/(x−1)', '(2x+1)/(x-1)'], ['sin x', 'sin(x)'], ['√x', 'sqrt(x)'], ['x⁴ − 2x²', 'x^4 - 2x^2']], x => { $('#f1').value = x; run(); });
    live(['#f1', '#f2', '#f3', '#x0', '#x1', '#y0', '#y1'], run);
  };

  // số nguyên hóa hệ số
  const toInts = fs => { const L = fs.reduce((m, f) => lcm(m, f.d), 1); return fs.map(f => f.n * (L / f.d)); };
  function quadRoots(a, b, D) { // a, b nguyên, D = Δ nguyên ≥ 0
    const { k, m } = simpSqrt(D), den = 2 * a;
    if (m === 1) return { rational: true, r: [new Fr(-b - k, den), new Fr(-b + k, den)] };
    let p = -b, q = k, d = den; const g = gcd(gcd(p, q), d) || 1; p /= g; q /= g; d /= g; if (d < 0) { p = -p; d = -d; }
    const sur = `${q === 1 ? '' : num(q)}${sq(m)}`, top = p ? `${num(p)} ± ${sur}` : `± ${sur}`;
    return { rational: false, html: d === 1 ? top : frac(top, num(d)), approx: [(-b - Math.sqrt(D)) / den, (-b + Math.sqrt(D)) / den].sort((x, y) => x - y) };
  }
  T['giai-phuong-trinh-bac-hai'] = () => {
    const run = () => { try {
      const A = fin('#qa'), B = fin('#qb'), C = fin('#qc');
      const [a, b, c] = toInts([A, B, C]);
      const fx = x => A.val() * x * x + B.val() * x + C.val();
      const poly = (aa, bb, cc) => { let s = ''; [[aa, 'x<sup>2</sup>'], [bb, 'x'], [cc, '']].forEach(([k, t]) => { if (!k) return; const ab = Math.abs(k), body = t ? (ab === 1 ? '' : num(ab)) + t.replace('x', v('x')) : num(ab); s += s ? ` ${k < 0 ? '−' : '+'} ${body}` : (k < 0 ? '−' : '') + body; }); return (s || '0') + ' = 0'; };
      if (!a) { // bậc nhất
        if (!b) return show(`<div class="big">${c ? 'Vô nghiệm' : 'Vô số nghiệm'}</div><ol class="steps"><li>Với a = 0 và b = 0, phương trình thành ${num(c)} = 0, ${c ? 'luôn sai nên vô nghiệm' : 'luôn đúng với mọi x'}.</li></ol>`);
        const r = new Fr(-c, b); return show(`<div class="big">${v('x')} = ${F(r)}</div><ol class="steps"><li>a = 0 nên đây là phương trình bậc nhất ${poly(0, b, c)}.</li><li>${v('x')} = ${frac(`−(${num(c)})`, num(b))} = <b>${F(r)}</b>.</li></ol>`);
      }
      const D = b * b - 4 * a * c, scaled = (a !== A.n || b !== B.n || c !== C.n || A.d !== 1 || B.d !== 1 || C.d !== 1);
      const lines = [];
      if (scaled) lines.push(`Nhân hai vế với mẫu chung để có hệ số nguyên: ${poly(a, b, c)}.`);
      lines.push(`Hệ số: a = ${num(a)}, b = ${num(b)}, c = ${num(c)}.`);
      lines.push(`Biệt thức: Δ = b<sup>2</sup> − 4ac = ${b < 0 ? `(${num(b)})` : num(b)}<sup>2</sup> − 4 · ${num(a)} · ${c < 0 ? `(${num(c)})` : num(c)} = <b>${num(D)}</b>.`);
      if (b % 2 === 0) { const bp = b / 2, Dp = bp * bp - a * c; lines.push(`Vì b chẵn, có thể dùng Δ′ = b′<sup>2</sup> − ac với b′ = ${num(bp)}: Δ′ = ${num(Dp)}.`); }
      let head, roots = [];
      if (D < 0) {
        const { k, m } = simpSqrt(-D); head = 'Vô nghiệm thực';
        lines.push(`Δ &lt; 0 nên phương trình <b>vô nghiệm</b> (trên tập số thực).`);
        lines.push(`Trên tập số phức (Toán 12): ${v('x')} = ${frac(`${num(-b)} ± ${k === 1 ? '' : num(k)}${m === 1 ? '' : sq(m)}${v('i')}`, num(2 * a))}.`);
      } else if (D === 0) {
        const r = new Fr(-b, 2 * a); roots = [r.val()]; head = `${v('x')}<sub>1</sub> = ${v('x')}<sub>2</sub> = ${F(r)}`;
        lines.push(`Δ = 0 nên phương trình có nghiệm kép: ${v('x')}<sub>1</sub> = ${v('x')}<sub>2</sub> = ${frac('−b', '2a')} = ${frac(num(-b), num(2 * a))} = <b>${F(r)}</b>.`);
      } else {
        const q = quadRoots(a, b, D);
        lines.push(`Δ &gt; 0 nên phương trình có hai nghiệm phân biệt: ${v('x')}<sub>1,2</sub> = ${frac(`−b ± ${sq('Δ')}`, '2a')} = ${frac(`${num(-b)} ± ${sq(num(D))}`, num(2 * a))}.`);
        if (q.rational) { const [r1, r2] = q.r.sort((x, y) => x.cmp(y)); roots = [r1.val(), r2.val()]; head = `${v('x')}<sub>1</sub> = ${F(r1)}<span class="sep">;</span> ${v('x')}<sub>2</sub> = ${F(r2)}`; lines.push(`${sq(num(D))} = ${num(Math.sqrt(D))}, nên <b>${v('x')}<sub>1</sub> = ${F(r1)}</b>, <b>${v('x')}<sub>2</sub> = ${F(r2)}</b>.`); lines.push(`Phân tích thành nhân tử: ${num(a) === '1' ? '' : num(a)}(${v('x')} ${r1.n <= 0 ? '+' : '−'} ${F(r1.n < 0 ? r1.neg() : r1)})(${v('x')} ${r2.n <= 0 ? '+' : '−'} ${F(r2.n < 0 ? r2.neg() : r2)}) = 0.`); }
        else { roots = q.approx; head = `${v('x')} = ${q.html}`; lines.push(`Rút gọn căn: ${v('x')}<sub>1,2</sub> = <b>${q.html}</b>, tức ${v('x')}<sub>1</sub> ≈ ${fmt(q.approx[0])}, ${v('x')}<sub>2</sub> ≈ ${fmt(q.approx[1])}.`); }
      }
      if (D >= 0) lines.push(`Kiểm tra bằng định lí Vi-ét: ${v('x')}<sub>1</sub> + ${v('x')}<sub>2</sub> = ${frac('−b', 'a')} = ${F(new Fr(-b, a))}; ${v('x')}<sub>1</sub>${v('x')}<sub>2</sub> = ${frac('c', 'a')} = ${F(new Fr(c, a))}.`);
      const vx = new Fr(-b, 2 * a), vy = new Fr(-D, 4 * a);
      lines.push(`Đỉnh parabol ${v('y')} = a${v('x')}<sup>2</sup> + b${v('x')} + c: I(${F(vx)}; ${F(vy)}), bề lõm hướng ${a > 0 ? 'lên' : 'xuống'}.`);
      const span = Math.max(4, ...roots.map(r => Math.abs(r - vx.val()) * 1.6)), x0 = vx.val() - span, x1 = vx.val() + span;
      const ys = [fx(x0), fx(x1), vy.val(), 0]; let y0 = Math.min(...ys), y1 = Math.max(...ys); const pad = (y1 - y0) * 0.12 || 2; y0 -= pad; y1 += pad;
      show(`<div class="big">${head}</div><ol class="steps">${lines.map(x => `<li>${x}</li>`).join('')}</ol>${fplot([fx], x0, x1, y0, y1, [...roots.map(r => [r, 0, '']), [vx.val(), vy.val(), 'I']])}`);
    } catch (e) { err(e.message); } };
    MK.chips('#ex', [['x² − 5x + 6 = 0', ['1', '-5', '6']], ['2x² + 3x − 2 = 0', ['2', '3', '-2']], ['x² − 2x − 1 = 0', ['1', '-2', '-1']], ['x² − 4x + 4 = 0', ['1', '-4', '4']], ['x² + x + 1 = 0', ['1', '1', '1']]], ([a, b, c]) => { $('#qa').value = a; $('#qb').value = b; $('#qc').value = c; run(); });
    live(['#qa', '#qb', '#qc'], run);
  };

  const det2 = (a, b, c, d) => a.mul(d).sub(b.mul(c));
  const det3 = m => m[0][0].mul(det2(m[1][1], m[1][2], m[2][1], m[2][2])).sub(m[0][1].mul(det2(m[1][0], m[1][2], m[2][0], m[2][2]))).add(m[0][2].mul(det2(m[1][0], m[1][1], m[2][0], m[2][1])));
  function rank(M) { const A = M.map(r => r.slice()); let rk = 0; const cols = A[0].length;
    for (let c = 0; c < cols && rk < A.length; c++) { const p = A.findIndex((r, i) => i >= rk && r[c].n !== 0); if (p < 0) continue; [A[rk], A[p]] = [A[p], A[rk]];
      for (let i = 0; i < A.length; i++) if (i !== rk && A[i][c].n) { const f = A[i][c].div(A[rk][c]); A[i] = A[i].map((x, j) => x.sub(f.mul(A[rk][j]))); } rk++; } return rk; }
  T['giai-he-phuong-trinh'] = () => {
    const mode = MK.modes_ui(() => run());
    function run() { try {
      const V = ['x', 'y', 'z'];
      if (mode() === '2') {
        const g = id => fin('#' + id), [a1, b1, c1, a2, b2, c2] = ['p11', 'p12', 'p13', 'p21', 'p22', 'p23'].map(g);
        const D = det2(a1, b1, a2, b2), Dx = det2(c1, b1, c2, b2), Dy = det2(a1, c1, a2, c2);
        const eqh = (a, b, c) => { const [A, B, C] = toInts([a, b, c]); return `${lin([[A, 'x'], [B, 'y']])} = ${num(C)}`; };
        const steps = [`D = a<sub>1</sub>b<sub>2</sub> − a<sub>2</sub>b<sub>1</sub> = ${tid(a1)} · ${tid(b2)} − ${tid(a2)} · ${tid(b1)} = <b>${F(D)}</b>.`,
          `D<sub>x</sub> = ${tid(c1)} · ${tid(b2)} − ${tid(c2)} · ${tid(b1)} = ${F(Dx)}; &ensp; D<sub>y</sub> = ${tid(a1)} · ${tid(c2)} − ${tid(a2)} · ${tid(c1)} = ${F(Dy)}.`];
        let head, pts = [];
        if (D.n) { const x = Dx.div(D), y = Dy.div(D); head = `(${v('x')}; ${v('y')}) = (${F(x)}; ${F(y)})`; steps.push(`D ≠ 0 nên hệ có nghiệm duy nhất: ${v('x')} = ${frac('D<sub>x</sub>', 'D')} = <b>${F(x)}</b>, ${v('y')} = ${frac('D<sub>y</sub>', 'D')} = <b>${F(y)}</b>.`); pts = [[x.val(), y.val(), '']]; }
        else if (!Dx.n && !Dy.n) { head = 'Vô số nghiệm'; steps.push('D = D<sub>x</sub> = D<sub>y</sub> = 0: hai phương trình tương đương (hai đường thẳng trùng nhau), hệ có <b>vô số nghiệm</b>.'); }
        else { head = 'Vô nghiệm'; steps.push('D = 0 nhưng D<sub>x</sub> hoặc D<sub>y</sub> khác 0: hai đường thẳng song song, hệ <b>vô nghiệm</b>.'); }
        const ln = [[a1, b1, c1], [a2, b2, c2]].filter(([a, b]) => a.n || b.n).map(([a, b, c]) => [a.val(), b.val(), -c.val()]);
        return show(`<div class="big">${head}</div><div class="two-col"><ol class="steps"><li>Hệ: <span class="sys"><span>${eqh(a1, b1, c1)}</span><span>${eqh(a2, b2, c2)}</span></span></li><li>Giải bằng định thức (quy tắc Cramer).</li>${steps.map(s => `<li>${s}</li>`).join('')}</ol>${plot(ln, pts)}</div>`);
      }
      const M = [1, 2, 3].map(i => [1, 2, 3, 4].map(j => fin(`#q${i}${j}`))), A = M.map(r => r.slice(0, 3)), bcol = M.map(r => r[3]);
      const D = det3(A), Ds = [0, 1, 2].map(c => det3(A.map((r, i) => r.map((x, j) => j === c ? bcol[i] : x))));
      const eqs = M.map(r => { const ints = toInts(r); return `${lin([[ints[0], 'x'], [ints[1], 'y'], [ints[2], 'z']])} = ${num(ints[3])}`; });
      const steps = [`Định thức của hệ: D = ${F(D)}.`, `D<sub>x</sub> = ${F(Ds[0])}, D<sub>y</sub> = ${F(Ds[1])}, D<sub>z</sub> = ${F(Ds[2])} (thay cột hệ số của ẩn tương ứng bằng cột vế phải).`];
      let head;
      if (D.n) { const sol = Ds.map(d => d.div(D)); head = `(${V.map(v).join('; ')}) = (${sol.map(s => F(s)).join('; ')})`; steps.push(`D ≠ 0 nên hệ có nghiệm duy nhất: ${sol.map((s, i) => `${v(V[i])} = ${frac(`D<sub>${V[i]}</sub>`, 'D')} = <b>${F(s)}</b>`).join(', ')}.`);
        steps.push(`Thử lại phương trình đầu: ${M[0].slice(0, 3).map((c, i) => `${tid(c)} · ${tid(sol[i])}`).join(' + ')} = ${F(M[0][0].mul(sol[0]).add(M[0][1].mul(sol[1])).add(M[0][2].mul(sol[2])))} ✓.`); }
      else { const r1 = rank(A), r2 = rank(M); head = r1 === r2 ? 'Vô số nghiệm' : 'Vô nghiệm'; steps.push(`D = 0. Khử Gauss cho thấy hạng ma trận hệ số là ${r1}, hạng ma trận mở rộng là ${r2}: hệ ${r1 === r2 ? 'có <b>vô số nghiệm</b>' : '<b>vô nghiệm</b>'}.`); }
      show(`<div class="big">${head}</div><ol class="steps"><li>Hệ: <span class="sys">${eqs.map(e => `<span>${e}</span>`).join('')}</span></li>${steps.map(s => `<li>${s}</li>`).join('')}</ol>`);
    } catch (e) { err(e.message); } }
    live([...document.querySelectorAll('.calc input')], run);
  };

  T['to-hop-chinh-hop'] = () => {
    const fact = n => { let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return r; };
    const big = b => { const s = b.toString(); const g = s.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f'); return s.length > 60 ? `<span class="longnum">${g}</span> <span class="note">(${s.length} chữ số)</span>` : g; };
    const prod = (from, cnt) => cnt <= 8 ? Array.from({ length: cnt }, (_, i) => from - i).join(' · ') : `${from} · ${from - 1} · … · ${from - cnt + 1}`;
    const run = () => { try {
      const n = +$('#n').value, k = +$('#k').value;
      if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0) throw new Error('n và k là số tự nhiên.');
      if (n > 1000 || k > 1000) throw new Error('Giới hạn n, k ≤ 1000.');
      const P = fact(n), okk = k <= n, A = okk ? fact(n) / fact(n - k) : 0n, C = okk ? A / fact(k) : 0n, AL = BigInt(n) ** BigInt(k), CL = n > 0 ? fact(n + k - 1) / (fact(k) * fact(n - 1)) : (k === 0 ? 1n : 0n);
      show(`<div class="stats"><div><small>Hoán vị P<sub>${n}</sub> = ${n}!</small><b>${big(P)}</b></div><div><small>Chỉnh hợp A<sub>${n}</sub><sup>${k}</sup></small><b>${okk ? big(A) : '—'}</b></div><div><small>Tổ hợp C<sub>${n}</sub><sup>${k}</sup></small><b>${okk ? big(C) : '—'}</b></div></div>
<ol class="steps"><li>Hoán vị (sắp xếp cả ${n} phần tử): P<sub>${n}</sub> = ${n}! = ${n <= 1 ? '1' : prod(n, n)} = <b>${big(P)}</b>.</li>
${okk ? `<li>Chỉnh hợp chập ${k} của ${n} (chọn ${k} phần tử <b>có thứ tự</b>): A<sub>${n}</sub><sup>${k}</sup> = ${frac(`${n}!`, `(${n} − ${k})!`)} = ${k ? prod(n, k) : '1'} = <b>${big(A)}</b>.</li>
<li>Tổ hợp chập ${k} của ${n} (chọn ${k} phần tử <b>không kể thứ tự</b>): C<sub>${n}</sub><sup>${k}</sup> = ${frac(`${n}!`, `${k}! · (${n} − ${k})!`)} = ${frac(`A<sub>${n}</sub><sup>${k}</sup>`, `${k}!`)} = <b>${big(C)}</b>.</li><li>Tính chất: C<sub>${n}</sub><sup>${k}</sup> = C<sub>${n}</sub><sup>${n - k}</sup>.</li>` : `<li>k &gt; n nên không có chỉnh hợp và tổ hợp chập ${k} của ${n} (bằng 0).</li>`}
<li>Chỉnh hợp lặp (mỗi vị trí chọn lại được): ${n}<sup>${k}</sup> = ${big(AL)}. Tổ hợp lặp: C<sub>${n + k - 1}</sub><sup>${k}</sup> = ${big(CL)}.</li></ol>`);
    } catch (e) { err(e.message); } };
    MK.chips('#ex', [['n = 5, k = 3', [5, 3]], ['n = 10, k = 4', [10, 4]], ['n = 45, k = 6 (xổ số)', [45, 6]], ['n = 52, k = 5', [52, 5]]], ([a, b]) => { $('#n').value = a; $('#k').value = b; run(); });
    live(['#n', '#k'], run);
  };

T['ve-bieu-do-cot'] = T['ve-bieu-do-doan-thang'] = () => {
    const bars = tool.endsWith('cot');
    live(['#series', '#caption'], () => {
      const rows = $('#series').value.trim().split(/\n+/).map(line =>
        line.trim().match(/^(.+?)\s+([−+-]?\d+(?:[.,]\d+)?)$/));
      if (rows.length < 2 || rows.length > 20 || rows.some(r => !r))
        return err('Nhập 2–20 dòng theo mẫu “Nhóm A 12,5”.');
      const values = rows.map(r => Number(r[2].replace(',', '.').replace('−', '-')));
      if (values.some(n => Math.abs(n) > 1e9 || (n && Math.abs(n) < 0.0001)))
        return err('Dùng số 0 hoặc độ lớn từ 0,0001 đến 1 tỉ.');
      const min = Math.min(...values), max = Math.max(...values);
      const lo = Math.min(0, min), hi = Math.max(0, max) || (lo ? 0 : 1);
      const y = n => 260 - 200 * (n - lo) / (hi - lo);
      const w = Math.max(560, rows.length * 152);
      const x = i => (i + 0.5) * w / rows.length;
      const marks = values.map((n, i) => {
        const label = esc(rows[i][1]);
        const shape = bars
          ? '<rect x="' + (x(i)-24) + '" y="' + Math.min(y(n),y(0)) + '" width="48" height="' + Math.abs(y(n)-y(0)) + '"/>'
          : '<circle cx="' + x(i) + '" cy="' + y(n) + '" r="6"/>';
        return '<g transform="translate(' + x(i) + ' 0)" fill="#193354"><text y="308">' + label +
          '</text><text y="' + (y(n)+(n<0?21:-12)) + '">' + fmt(n,4) + '</text></g>' + shape;
      });
      const title = $('#caption').value.trim();
      if (title.length > 44 || rows.some(r => r[1].length > 11))
        return err('Dùng tiêu đề tối đa 44 ký tự và nhãn tối đa 11 ký tự.');
      const line = bars ? '' : '<polyline stroke="#187c88" stroke-width="3" fill="none" points="' +
        values.map((n,i) => x(i)+','+y(n)).join(' ') + '"/>';
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' 330" width="'+w+
        '" role="img" aria-label="Biểu đồ số liệu" font-family="Arial" font-size="15" text-anchor="middle" fill="#187c88"><text x="'+w/2+
        '" y="23">'+esc(title)+'</text><path stroke="#64748b" d="M8 '+y(0)+'H'+(w-8)+'"/>'+line+marks.join('')+'</svg>';
      show('<div style="overflow:auto">'+svg+'</div><p>Nhỏ nhất <b>'+fmt(min,4)+'</b> · Lớn nhất <b>'+fmt(max,4)+
        '</b></p><p>Khoảng biến thiên <b>'+fmt(max-min,4)+'</b></p><a download="'+tool+'.svg" href="data:image/svg+xml;charset=utf-8,'+
        encodeURIComponent(svg)+'">Tải biểu đồ SVG</a>');
    });
  };

  (T[tool] || (() => {}))();
})();

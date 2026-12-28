// Logic cho từng công cụ: chọn theo <body data-tool="...">
(() => {
  const C = CHEM, $ = s => document.querySelector(s), out = $('#out');
  const F = C.fmt, N = C.num, H = C.html, E = C.esc;
  const tool = document.body.dataset.tool;
  const show = h => { if (out) out.innerHTML = h; };
  const err = m => show(`<p class="err">${E(m)}</p>`);
  const sumLine = r => r.terms.map(t => (t.n > 1 ? `${t.n}·${F(t.a)}` : F(t.a))).join(' + ');
  const live = (els, fn) => { els.forEach(el => el && el.addEventListener('input', fn)); fn(); };

  const T = {};

  // ---------- phân tử khối / khối lượng mol ----------
  function molarTool(unit) {
    const inp = $('#f');
    const run = () => {
      const f = inp.value.trim(); if (!f) return show('<p class="note">Nhập công thức, ví dụ H2SO4, Ca(OH)2, CuSO4.5H2O.</p>');
      try {
        const r = C.molar(f);
        const rows = r.terms.map(t => `<tr><td><b>${t.s}</b> <small class="note">${E(C.BY[t.s].vi)}</small></td><td>${t.n}</td><td>${F(t.a)}</td><td>${F(t.sub)}</td><td>${F(t.sub / r.M * 100, 2)}%</td></tr>`).join('');
        show(`<div class="big formula">${unit === 'mol' ? 'M' : 'PTK'}<sub>${H(f)}</sub> = ${F(r.M, 3)} <small>${unit === 'mol' ? 'g/mol' : 'đvC (amu)'}</small></div>
<ol class="steps"><li>Đếm số nguyên tử mỗi nguyên tố trong <span class="formula">${H(f)}</span>: ${r.terms.map(t => `${t.n} ${t.s}`).join(', ')}.</li>
<li>Nhân nguyên tử khối với số nguyên tử rồi cộng lại:<br><b>${unit === 'mol' ? 'M' : 'PTK'} = ${sumLine(r)} = ${F(r.M, 3)}</b></li>
${unit === 'mol' ? `<li>Khối lượng mol có cùng trị số với phân tử khối, đơn vị g/mol: 1 mol <span class="formula">${H(f)}</span> nặng ${F(r.M, 3)} gam.</li>` : ''}</ol>
<div class="tbl" style="margin-top:12px"><table><thead><tr><th>Nguyên tố</th><th>Số nguyên tử</th><th>NTK</th><th>Khối lượng</th><th>% khối lượng</th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="note">${C.sgk ? 'Đang dùng nguyên tử khối làm tròn theo SGK (Cl = 35,5; Cu = 64…).' : 'Đang dùng nguyên tử khối chính xác theo IUPAC.'}</p>`);
      } catch (e) { err(e.message); }
    };
    C.chips('#ex', ['H2O', 'CO2', 'H2SO4', 'NaCl', 'CaCO3', 'Ca(OH)2', 'Al2(SO4)3', 'Fe2O3', 'KMnO4', 'C6H12O6', 'CuSO4.5H2O', 'Fe(NO3)3'], inp, run);
    C.sgkToggle(run); live([inp], run);
  }
  T['tinh-phan-tu-khoi'] = () => molarTool('ptk');
  T['tinh-khoi-luong-mol'] = () => molarTool('mol');

  // ---------- phần trăm khối lượng ----------
  T['tinh-phan-tram-khoi-luong'] = () => {
    const inp = $('#f');
    const run = () => {
      const f = inp.value.trim(); if (!f) return show('');
      try {
        const r = C.molar(f);
        show(`<p>M<sub class="formula">${H(f)}</sub> = ${sumLine(r)} = <b>${F(r.M, 3)}</b> g/mol</p>
<div class="kv">${r.terms.map(t => `<b>%${t.s}</b><span>= ${t.n > 1 ? t.n + '·' : ''}${F(t.a)} / ${F(r.M, 3)} × 100% = <b>${F(t.sub / r.M * 100, 2)}%</b></span>`).join('')}</div>
<p class="note">Kiểm tra: tổng các phần trăm = ${F(r.terms.reduce((a, t) => a + t.sub / r.M * 100, 0), 2)}%.</p>`);
      } catch (e) { err(e.message); }
    };
    C.chips('#ex', ['Fe2O3', 'CuSO4', 'NH4NO3', 'CaCO3', 'H2SO4', 'C2H5OH', 'KNO3', '(NH2)2CO'], inp, run);
    C.sgkToggle(run); live([inp], run);
  };

  // ---------- số mol ----------
  T['tinh-so-mol'] = () => {
    const mode = C.bindModes(() => run());
    const els = ['#m', '#fm', '#v', '#fv', '#cm', '#vl', '#np'].map($);
    const cond = $('#cond');
    const run = () => {
      const md = mode();
      try {
        if (md === 'm') {
          const m = N($('#m').value), f = $('#fm').value.trim(); if (!f || !(m >= 0)) return show('<p class="note">Nhập khối lượng và công thức chất.</p>');
          const r = C.molar(f), n = m / r.M;
          show(`<div class="big">n = ${F(n)} <small>mol</small></div><ol class="steps"><li>M<sub>${H(f)}</sub> = ${sumLine(r)} = ${F(r.M, 3)} g/mol</li><li>n = m / M = ${F(m)} / ${F(r.M, 3)} = <b>${F(n)} mol</b></li></ol>`);
        } else if (md === 'v') {
          const v = N($('#v').value); if (!(v >= 0)) return show('<p class="note">Nhập thể tích khí.</p>');
          const k = +cond.value, n = v / k;
          show(`<div class="big">n = ${F(n)} <small>mol</small></div><ol class="steps"><li>Ở ${k === 22.4 ? 'đktc (0 °C, 1 atm)' : 'điều kiện chuẩn (25 °C, 1 bar)'}, 1 mol khí chiếm ${F(k)} lít.</li><li>n = V / ${F(k)} = ${F(v)} / ${F(k)} = <b>${F(n)} mol</b></li></ol>`);
        } else if (md === 'c') {
          const cm = N($('#cm').value), vl = N($('#vl').value); if (!(cm >= 0) || !(vl >= 0)) return show('<p class="note">Nhập nồng độ mol và thể tích dung dịch.</p>');
          const n = cm * vl / 1000;
          show(`<div class="big">n = ${F(n)} <small>mol</small></div><ol class="steps"><li>Đổi thể tích: ${F(vl)} mL = ${F(vl / 1000)} L</li><li>n = C<sub>M</sub> × V = ${F(cm)} × ${F(vl / 1000)} = <b>${F(n)} mol</b></li></ol>`);
        } else {
          const p = N($('#np').value); if (!(p >= 0)) return show('<p class="note">Nhập số nguyên tử hoặc phân tử, ví dụ 3,011e23.</p>');
          const n = p / 6.022e23;
          show(`<div class="big">n = ${F(n)} <small>mol</small></div><ol class="steps"><li>Số Avogadro N<sub>A</sub> = 6,022 × 10<sup>23</sup></li><li>n = số hạt / N<sub>A</sub> = ${p.toExponential(3).replace('.', ',')} / 6,022×10<sup>23</sup> = <b>${F(n)} mol</b></li></ol>`);
        }
      } catch (e) { err(e.message); }
    };
    C.sgkToggle(run); live([...els, cond], run);
  };

  // ---------- thể tích khí ----------
  T['tinh-the-tich-khi'] = () => {
    const mode = C.bindModes(() => run());
    const els = ['#n', '#m', '#f', '#t', '#p', '#V'].map($), cond = $('#cond');
    const run = () => {
      const md = mode(); let n, pre = '';
      try {
        if (md === 'n' || md === 'mf') {
          if (md === 'n') { n = N($('#n').value); if (!(n >= 0)) return show('<p class="note">Nhập số mol khí.</p>'); }
          else { const m = N($('#m').value), f = $('#f').value.trim(); if (!f || !(m >= 0)) return show('<p class="note">Nhập khối lượng và công thức khí, ví dụ 8,8 g CO2.</p>'); const r = C.molar(f); n = m / r.M; pre = `<li>M<sub>${H(f)}</sub> = ${F(r.M, 3)} g/mol → n = ${F(m)} / ${F(r.M, 3)} = ${F(n)} mol</li>`; }
          const c = cond.value;
          if (c === 'tp') {
            const t = N($('#t').value), p = N($('#p').value); if (!(p > 0) || !isFinite(t)) return show('<p class="note">Nhập nhiệt độ và áp suất.</p>');
            const T0 = t + 273, V = n * 0.082 * T0 / p;
            show(`<div class="big">V = ${F(V)} <small>lít</small></div><ol class="steps">${pre}<li>Đổi nhiệt độ: T = ${F(t)} + 273 = ${F(T0)} K</li><li>Phương trình trạng thái khí lí tưởng: V = nRT / P = ${F(n)} × 0,082 × ${F(T0)} / ${F(p)} = <b>${F(V)} lít</b></li></ol>`);
          } else {
            const k = +c, V = n * k;
            show(`<div class="big">V = ${F(V)} <small>lít</small></div><ol class="steps">${pre}<li>Ở ${k === 22.4 ? 'đktc (0 °C, 1 atm)' : 'điều kiện chuẩn (25 °C, 1 bar)'}, 1 mol khí chiếm ${F(k)} lít.</li><li>V = n × ${F(k)} = ${F(n)} × ${F(k)} = <b>${F(V)} lít</b></li></ol>`);
          }
        } else {
          const V = N($('#V').value); if (!(V >= 0)) return show('<p class="note">Nhập thể tích khí.</p>');
          const k = cond.value === 'tp' ? null : +cond.value;
          if (!k) { const t = N($('#t').value), p = N($('#p').value), T0 = t + 273, nn = p * V / (0.082 * T0); return show(`<div class="big">n = ${F(nn)} <small>mol</small></div><ol class="steps"><li>n = PV / RT = ${F(p)} × ${F(V)} / (0,082 × ${F(T0)}) = <b>${F(nn)} mol</b></li></ol>`); }
          show(`<div class="big">n = ${F(V / k)} <small>mol</small></div><ol class="steps"><li>n = V / ${F(k)} = ${F(V)} / ${F(k)} = <b>${F(V / k)} mol</b></li></ol>`);
        }
      } catch (e) { err(e.message); }
    };
    const tp = () => document.querySelectorAll('.tp').forEach(x => x.hidden = cond.value !== 'tp');
    cond.addEventListener('change', tp); tp();
    C.sgkToggle(run); live([...els, cond], run);
  };

  // ---------- nồng độ phần trăm ----------
  T['tinh-nong-do-phan-tram'] = () => {
    const mode = C.bindModes(() => run());
    const els = ['#mct', '#mdm', '#mdd', '#c', '#c2', '#mdd2', '#c3', '#mct3', '#v4', '#d4', '#mct4'].map($);
    const run = () => {
      const md = mode(), v = id => N($(id).value);
      if (md === 'c') {
        const mct = v('#mct'); let mdd = v('#mdd'); const mdm = v('#mdm'); let s = '';
        if (!(mct >= 0)) return show('<p class="note">Nhập khối lượng chất tan.</p>');
        if (!(mdd > 0)) { if (!(mdm >= 0)) return show('<p class="note">Nhập khối lượng dung dịch, hoặc khối lượng nước (dung môi).</p>'); mdd = mct + mdm; s = `<li>m<sub>dd</sub> = m<sub>ct</sub> + m<sub>dm</sub> = ${F(mct)} + ${F(mdm)} = ${F(mdd)} g</li>`; }
        if (mct > mdd) return err('Khối lượng chất tan không thể lớn hơn khối lượng dung dịch.');
        show(`<div class="big">C% = ${F(mct / mdd * 100, 2)}%</div><ol class="steps">${s}<li>C% = m<sub>ct</sub> / m<sub>dd</sub> × 100% = ${F(mct)} / ${F(mdd)} × 100% = <b>${F(mct / mdd * 100, 2)}%</b></li></ol>`);
      } else if (md === 'mct') {
        const c = v('#c2'), mdd = v('#mdd2'); if (!(c >= 0) || !(mdd >= 0)) return show('<p class="note">Nhập C% và khối lượng dung dịch.</p>');
        const mct = c * mdd / 100;
        show(`<div class="big">m<sub>ct</sub> = ${F(mct)} <small>g</small></div><ol class="steps"><li>m<sub>ct</sub> = C% × m<sub>dd</sub> / 100 = ${F(c)} × ${F(mdd)} / 100 = <b>${F(mct)} g</b></li><li>Khối lượng nước cần dùng: ${F(mdd)} − ${F(mct)} = ${F(mdd - mct)} g</li></ol>`);
      } else if (md === 'mdd') {
        const c = v('#c3'), mct = v('#mct3'); if (!(c > 0) || !(mct >= 0)) return show('<p class="note">Nhập C% và khối lượng chất tan.</p>');
        const mdd = mct * 100 / c;
        show(`<div class="big">m<sub>dd</sub> = ${F(mdd)} <small>g</small></div><ol class="steps"><li>m<sub>dd</sub> = m<sub>ct</sub> × 100 / C% = ${F(mct)} × 100 / ${F(c)} = <b>${F(mdd)} g</b></li><li>Khối lượng nước: ${F(mdd)} − ${F(mct)} = ${F(mdd - mct)} g</li></ol>`);
      } else {
        const V = v('#v4'), D = v('#d4'), mct = v('#mct4'); if (!(V > 0) || !(D > 0) || !(mct >= 0)) return show('<p class="note">Nhập thể tích, khối lượng riêng và khối lượng chất tan.</p>');
        const mdd = V * D;
        show(`<div class="big">C% = ${F(mct / mdd * 100, 2)}%</div><ol class="steps"><li>m<sub>dd</sub> = V × D = ${F(V)} × ${F(D)} = ${F(mdd)} g</li><li>C% = ${F(mct)} / ${F(mdd)} × 100% = <b>${F(mct / mdd * 100, 2)}%</b></li></ol>`);
      }
    };
    live(els, run);
  };

  // ---------- nồng độ mol ----------
  T['tinh-nong-do-mol'] = () => {
    const mode = C.bindModes(() => { sw(); run(); });
    const els = ['#n', '#m', '#f', '#v', '#c', '#d', '#f2'].map($), src = $('#src');
    const run = () => {
      const md = mode(), v = id => N($(id).value);
      try {
        if (md === 'cm') {
          const V = v('#v'); let n, pre = '';
          if (src.value === 'n') { n = v('#n'); if (!(n >= 0)) return show('<p class="note">Nhập số mol chất tan.</p>'); }
          else { const m = v('#m'), f = $('#f').value.trim(); if (!f || !(m >= 0)) return show('<p class="note">Nhập khối lượng và công thức chất tan.</p>'); const r = C.molar(f); n = m / r.M; pre = `<li>n = m / M = ${F(m)} / ${F(r.M, 3)} = ${F(n)} mol</li>`; }
          if (!(V > 0)) return show('<p class="note">Nhập thể tích dung dịch (mL).</p>');
          show(`<div class="big">C<sub>M</sub> = ${F(n / (V / 1000))} <small>M (mol/L)</small></div><ol class="steps">${pre}<li>Đổi ${F(V)} mL = ${F(V / 1000)} L</li><li>C<sub>M</sub> = n / V = ${F(n)} / ${F(V / 1000)} = <b>${F(n / (V / 1000))} M</b></li></ol>`);
        } else {
          const c = v('#c'), d = v('#d'), f = $('#f2').value.trim(); if (!f || !(c >= 0) || !(d > 0)) return show('<p class="note">Nhập C%, khối lượng riêng D (g/mL) và công thức chất tan.</p>');
          const r = C.molar(f), cm = 10 * d * c / r.M;
          show(`<div class="big">C<sub>M</sub> = ${F(cm)} <small>M</small></div><ol class="steps"><li>M<sub>${H(f)}</sub> = ${F(r.M, 3)} g/mol</li><li>C<sub>M</sub> = 10 × D × C% / M = 10 × ${F(d)} × ${F(c)} / ${F(r.M, 3)} = <b>${F(cm)} M</b></li></ol>`);
        }
      } catch (e) { err(e.message); }
    };
    const sw = () => document.querySelectorAll('[data-src]').forEach(x => x.hidden = x.dataset.src !== src.value || mode() !== 'cm');
    src.addEventListener('change', () => { sw(); run(); }); sw();
    C.sgkToggle(run); live(els, run);
  };

  // ---------- hóa trị ----------
  const groupOf = s => C.GROUPS.find(g => g[0] === s);
  function splitAB(f) {
    f = f.trim().replace(/\s+/g, '');
    const m = f.match(/^([A-Z][a-z]?|\([^)]+\))(\d*)(.+)$/);
    if (!m) throw new Error('Hãy nhập hợp chất gồm hai phần, ví dụ Fe2O3, Al2(SO4)3, CuSO4.');
    let A = m[1].replace(/[()]/g, ''), x = m[2] ? +m[2] : 1, rest = m[3], B, y;
    let mm;
    if ((mm = rest.match(/^\(([^)]+)\)(\d*)$/))) { B = mm[1]; y = mm[2] ? +mm[2] : 1; }
    else if (groupOf(rest)) { B = rest; y = 1; }
    else if ((mm = rest.match(/^([A-Z][a-z]?)(\d*)$/))) { B = mm[1]; y = mm[2] ? +mm[2] : 1; }
    else if ((mm = rest.match(/^(.+?)(\d+)$/)) && groupOf(mm[1])) { B = mm[1]; y = +mm[2]; }
    else throw new Error('Không tách được hai phần của công thức. Viết nhóm nguyên tử trong ngoặc nếu có chỉ số, ví dụ Ca(NO3)2.');
    if (!C.BY[A] && !groupOf(A)) throw new Error(`Không nhận ra “${A}”.`);
    C.parse(f);
    return { A, x, B, y };
  }
  const valOf = s => groupOf(s) ? [groupOf(s)[2]] : (C.VAL[s] || []);
  const R = n => C.ROMAN[n] || n;
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  T['tinh-hoa-tri'] = () => {
    const mode = C.bindModes(() => run());
    const inp = $('#f'), bv = $('#bv'), a1 = $('#a1'), a2 = $('#a2'), va = $('#va'), vb = $('#vb');
    let last = '';
    const run = () => {
      if (mode() === 'find') {
        const f = inp.value.trim(); if (!f) return show('');
        try {
          const { A, x, B, y } = splitAB(f);
          const known = valOf(B);
          if (last !== B) { last = B; bv.innerHTML = [1, 2, 3, 4, 5, 6, 7].map(k => `<option value="${k}"${known.length === 1 && known[0] === k ? ' selected' : ''}>${R(k)}</option>`).join(''); if (known.length > 1) bv.value = known[0]; }
          const b = +bv.value, a = y * b / x;
          const nameB = groupOf(B) ? `nhóm ${B} (${groupOf(B)[1]})` : `${B}`;
          show(`<div class="big formula">${H(A)} có hóa trị ${Number.isInteger(a) ? R(a) : F(a, 2)}</div>
<ol class="steps"><li>Gọi hóa trị của ${H(A)} là a. Hóa trị của ${nameB} là ${R(b)}${known.length > 1 ? ' (nguyên tố này có nhiều hóa trị, đổi ở ô bên trái nếu đề cho khác)' : ''}.</li>
<li>Theo quy tắc hóa trị: x × a = y × b → ${x} × a = ${y} × ${R(b)}</li>
<li>a = ${y} × ${b} / ${x} = <b>${Number.isInteger(a) ? a + ' → ' + R(a) : F(a, 2)}</b></li></ol>
${Number.isInteger(a) ? '' : '<p class="err">Kết quả không phải số nguyên: kiểm tra lại công thức hoặc hóa trị của phần còn lại.</p>'}
${C.VAL[A] && Number.isInteger(a) && !C.VAL[A].includes(a) ? `<p class="note">Lưu ý: hóa trị thường gặp của ${A} là ${C.VAL[A].map(R).join(', ')}.</p>` : ''}`);
        } catch (e) { err(e.message); }
      } else {
        const A = a1.value.trim(), B = a2.value.trim(), a = +va.value, b = +vb.value;
        if (!A || !B) return show('<p class="note">Nhập hai phần của hợp chất và hóa trị của chúng.</p>');
        const g = gcd(a, b), x = b / g, y = a / g;
        const part = (s, n) => n === 1 ? s : (groupOf(s) || (C.BY[s] ? false : s.length > 2) ? `(${s})${n}` : s + n);
        const f = part(A, x) + part(B, y);
        let M = ''; try { M = ` · M = ${F(C.molar(f).M, 3)} g/mol`; } catch (e) {}
        show(`<div class="big formula">${H(f)}</div><ol class="steps"><li>Gọi công thức là ${H(A)}<sub>x</sub>${H(B)}<sub>y</sub>. Theo quy tắc hóa trị: x × ${R(a)} = y × ${R(b)}</li><li>x / y = ${b} / ${a}${g > 1 ? ` = ${x} / ${y}` : ''} → x = ${x}, y = ${y}</li><li>Công thức hóa học: <b class="formula">${H(f)}</b>${M}</li></ol>`);
      }
    };
    const opts = [1, 2, 3, 4, 5, 6, 7].map(k => `<option value="${k}">${R(k)}</option>`).join('');
    va.innerHTML = opts; vb.innerHTML = opts; va.value = 3; vb.value = 2;
    const fill = (el, sel) => el.addEventListener('input', () => { const v = valOf(el.value.trim()); if (v.length) sel.value = v[0]; run(); });
    fill(a1, va); fill(a2, vb);
    C.chips('#ex', ['Fe2O3', 'FeO', 'Al2(SO4)3', 'CuSO4', 'P2O5', 'NH3', 'Ca(NO3)2', 'SO3', 'Mn2O7', 'Na2CO3', 'Cr2O3', 'K3PO4'], inp, () => { last = ''; run(); });
    inp.addEventListener('input', () => { last = ''; }); live([inp, bv, va, vb], run);
  };

  // ---------- số oxi hóa ----------
  T['tinh-so-oxi-hoa'] = () => {
    const inp = $('#f');
    const ALK = ['Li', 'Na', 'K', 'Rb', 'Cs'], ALKE = ['Be', 'Mg', 'Ca', 'Sr', 'Ba'];
    const METAL = s => { const k = C.kind(C.BY[s])[0]; return !['pk', 'kh', 'akim'].includes(k); };
    const run = () => {
      const raw = inp.value.trim(); if (!raw) return show('');
      try {
        const at = C.parse(raw), q = C.chargeOf(raw), els = Object.keys(at), ox = {}, why = {};
        const sx = (s, v, w) => { if (s in at && !(s in ox)) { ox[s] = v; why[s] = w; } };
        if (els.length === 1) { const s = els[0]; ox[s] = q / at[s]; why[s] = q ? 'Ion đơn nguyên tử: số oxi hóa bằng điện tích ion' : 'Đơn chất: số oxi hóa bằng 0'; }
        else {
          sx('F', -1, 'F luôn có số oxi hóa −1 trong hợp chất');
          ALK.forEach(s => sx(s, 1, 'Kim loại kiềm (nhóm IA): +1'));
          ALKE.forEach(s => sx(s, 2, 'Kim loại kiềm thổ (nhóm IIA): +2'));
          sx('Al', 3, 'Al: +3'); sx('Zn', 2, 'Zn: +2'); sx('Ag', 1, 'Ag: +1');
          const onlyMetalsH = els.every(s => s === 'H' || METAL(s));
          if ('H' in at && !('H' in ox)) { ox.H = onlyMetalsH ? -1 : 1; why.H = onlyMetalsH ? 'H trong hiđrua kim loại: −1' : 'H trong hợp chất: +1'; }
          if ('O' in at && !('O' in ox)) { ox.O = 'F' in at ? null : -2; why.O = 'O trong hợp chất: −2'; if (ox.O === null) delete ox.O; }
          ['Cl', 'Br', 'I'].forEach(s => { if (s in at && !(s in ox) && !('O' in at) && els.filter(e => !(e in ox) && e !== s).length >= 1) { ox[s] = -1; why[s] = `${s} trong muối/hợp chất không có oxi: −1`; } });
          if ('S' in at && at.S === 1 && !('S' in ox) && !('O' in at) && els.filter(e => !(e in ox) && e !== 'S').length >= 1) { ox.S = -2; why.S = 'S trong sunfua (không có oxi): −2'; }
          let unknown = els.filter(s => !(s in ox));
          // hợp chất đặc biệt (peoxit H2O2, Na2O2…): mọi nguyên tố đã biết nhưng tổng ≠ điện tích → O là ẩn
          const sum = () => els.reduce((a, s) => a + (s in ox ? ox[s] * at[s] : 0), 0);
          if (!unknown.length && Math.abs(sum() - q) > 1e-9 && 'O' in ox) { delete ox.O; unknown = ['O']; }
          if (unknown.length > 1) {
            // trả lại quy tắc halogen/S nếu còn nhiều ẩn
            return show(`<p class="err">Có ${unknown.length} nguyên tố chưa biết số oxi hóa (${unknown.join(', ')}). Công cụ chỉ giải được khi còn đúng một nguyên tố chưa biết. Ví dụ FeS<sub>2</sub> cần biết thêm S có số oxi hóa −1.</p>`);
          }
          if (unknown.length === 1) { const u = unknown[0]; ox[u] = (q - sum()) / at[u]; why[u] = 'Tính từ tổng số oxi hóa'; }
        }
        const sign = v => { if (Math.abs(v - Math.round(v)) > 1e-9) { const fr = Math.round(v * at[Object.keys(ox).find(k => ox[k] === v)]); return (v > 0 ? '+' : '') + F(v, 3) + ` (trung bình, = ${fr > 0 ? '+' : ''}${fr}/${at[Object.keys(ox).find(k => ox[k] === v)]})`; } return v > 0 ? '+' + v : v === 0 ? '0' : '−' + Math.abs(v); };
        const tot = els.map(s => `${at[s]}×(${F(ox[s], 3)})`).join(' + ');
        show(`<div class="big formula">${els.map(s => `${s}<sup style="font-size:.5em">${sign(ox[s]).split(' ')[0]}</sup>`).join(' ')}</div>
<div class="kv">${els.map(s => `<b>${s}</b><span>${sign(ox[s])} · ${E(why[s])}</span>`).join('')}</div>
<p class="note">Kiểm tra: ${tot} = ${F(els.reduce((a, s) => a + ox[s] * at[s], 0), 3)} = điện tích ${q ? (q > 0 ? '+' : '') + q + ' của ion' : '0 của phân tử'}.</p>`);
      } catch (e) { err(e.message); }
    };
    C.chips('#ex', ['KMnO4', 'K2Cr2O7', 'H2SO4', 'NH3', 'HNO3', 'Fe3O4', 'H2O2', 'NaH', 'SO4 2-', 'NH4+', 'Cl2', 'NaClO'], inp, run);
    live([inp], run);
  };

  // ---------- proton, neutron, electron ----------
  T['tinh-proton-neutron-electron'] = () => {
    const mode = C.bindModes(() => run());
    const els = ['#el', '#a', '#q', '#s', '#d'].map($);
    const run = () => {
      if (mode() === 'el') {
        const e = C.find($('#el').value); if (!e) return show('<p class="note">Nhập kí hiệu, tên hoặc số hiệu nguyên tử, ví dụ Fe, natri, 17.</p>');
        let A = N($('#a').value); if (!(A > 0)) A = Math.round(e.m);
        const q = parseInt($('#q').value, 10) || 0, n = A - e.z, ne = e.z - q;
        if (n < 0) return err('Số khối phải lớn hơn hoặc bằng số proton.');
        show(`<div class="big">${e.s}${q ? `<sup style="font-size:.5em">${Math.abs(q) > 1 ? Math.abs(q) : ''}${q > 0 ? '+' : '−'}</sup>` : ''}: p = ${e.z}, n = ${n}, e = ${ne}</div>
<ol class="steps"><li>${E(C.label(e))} có số hiệu nguyên tử Z = ${e.z} → số proton p = ${e.z}.</li><li>Số neutron n = A − Z = ${A} − ${e.z} = ${n}.</li><li>Số electron e = Z${q ? ` − (${q > 0 ? '+' : ''}${q})` : ''} = ${ne}${q ? ` (ion ${q > 0 ? 'dương nhường' : 'âm nhận'} ${Math.abs(q)} electron)` : ' (nguyên tử trung hòa: e = p)'}.</li><li>Tổng số hạt = ${e.z} + ${n} + ${ne} = ${e.z + n + ne}; số hạt mang điện = ${e.z + ne}.</li></ol>`);
      } else {
        const S = N($('#s').value), D = N($('#d').value); if (!(S > 0) || !isFinite(D)) return show('<p class="note">Nhập tổng số hạt và hiệu (hạt mang điện − hạt không mang điện).</p>');
        const Z = (S + D) / 4, Nn = (S - D) / 2;
        if (!Number.isInteger(Z) || !Number.isInteger(Nn) || Z < 1 || Nn < 0) return err('Không có nghiệm nguyên: kiểm tra lại số liệu của đề.');
        const e = C.EL[Z];
        show(`<div class="big">p = e = ${Z}, n = ${Nn}${e ? ` → ${e.s}` : ''}</div>
<ol class="steps"><li>Gọi số proton = số electron = Z, số neutron = N. Ta có hệ: 2Z + N = ${F(S)} và 2Z − N = ${F(D)}.</li><li>Cộng hai phương trình: 4Z = ${F(S + D)} → Z = ${Z}.</li><li>N = ${F(S)} − 2×${Z} = ${Nn}; số khối A = Z + N = ${Z + Nn}.</li>${e ? `<li>Z = ${Z} là nguyên tố <b>${E(C.label(e))}</b> (${e.s}).</li>` : ''}</ol>`);
      }
    };
    live(els, run);
  };

  // ---------- cấu hình electron ----------
  T['cau-hinh-electron'] = () => {
    const inp = $('#el'), q = $('#q');
    const arrows = (k, cap) => { const cells = cap / 2, a = Array(cells).fill(''); for (let i = 0; i < k; i++) a[i % cells] += i < cells ? '↑' : '↓'; return a; };
    const run = () => {
      const e = C.find(inp.value); if (!e) return show('<p class="note">Nhập kí hiệu, tên hoặc số hiệu, ví dụ Fe, clo, 24.</p>');
      const ch = parseInt(q.value, 10) || 0;
      const c = C.config(e.z), kd = C.kind(e);
      let ion = '';
      if (ch) {
        // ion: bỏ electron lớp ngoài cùng trước (ns trước (n−1)d), hoặc thêm vào phân lớp đang điền
        const arr = c.byShell.map(x => x.slice());
        if (ch > 0) { let k = ch; arr.sort((a, b) => b[0][0] - a[0][0] || 'fdps'.indexOf(a[0][1]) - 'fdps'.indexOf(b[0][1])); for (const x of arr) { const t = Math.min(x[1], k); x[1] -= t; k -= t; if (!k) break; } }
        else { const z2 = e.z - ch; const c2 = C.config(z2); arr.length = 0; c2.byShell.forEach(x => arr.push(x)); }
        const res = arr.filter(x => x[1] > 0).sort((a, b) => a[0][0] - b[0][0] || 'spdf'.indexOf(a[0][1]) - 'spdf'.indexOf(b[0][1]));
        ion = `<div class="box"><b>Ion ${e.s}<sup>${Math.abs(ch) > 1 ? Math.abs(ch) : ''}${ch > 0 ? '+' : '−'}</sup></b> (${e.z - ch} electron): ${C.cfgStr(res)}<br><small class="note">${ch > 0 ? 'Nguyên tử nhường electron ở lớp ngoài cùng trước (4s trước 3d).' : 'Nguyên tử nhận thêm electron vào phân lớp ngoài cùng.'}</small></div>`;
      }
      const val = c.rest.filter(x => +x[0][0] >= c.period - (c.block === 'd' ? 1 : c.block === 'f' ? 2 : 0));
      const boxes = val.map(([o, k]) => `<div class="sub"><div class="cells">${arrows(k, { s: 2, p: 6, d: 10, f: 14 }[o[1]]).map(a => `<span class="cell">${a}</span>`).join('')}</div><small>${o}</small></div>`).join('');
      show(`<div class="big">${e.s} <small>(Z = ${e.z})</small></div>
<p><b>Cấu hình electron:</b> ${C.cfgStr(c.byShell)}</p>
${c.core ? `<p><b>Viết gọn:</b> [${c.core}] ${C.cfgStr(c.rest)}</p>` : ''}
<p><b>Thứ tự điền theo mức năng lượng:</b> ${C.cfgStr(c.real)}</p>
${c.ex ? `<p class="box"><b>${e.s} là trường hợp đặc biệt.</b> Theo thứ tự điền thì cấu hình là ${C.cfgStr(c.aufbau)}, nhưng thực tế ${['Cr', 'Cu', 'Mo', 'Ag', 'Au'].includes(e.s) ? 'một electron ở phân lớp s chuyển sang phân lớp d để phân lớp d đạt trạng thái ' + (['Cr', 'Mo'].includes(e.s) ? 'bán bão hòa (d<sup>5</sup>)' : 'bão hòa (d<sup>10</sup>)') + ' bền hơn' : 'electron sắp xếp khác quy tắc do các phân lớp có năng lượng rất gần nhau'}.</p>` : ''}
<div class="kv"><b>Số electron mỗi lớp</b><span>${c.shells.map(x => x || 0).join(', ')}</span>
<b>Electron lớp ngoài cùng</b><span>${c.outer}</span>
<b>Vị trí</b><span>Chu kì ${c.period}, nhóm ${c.gA} (nhóm ${c.gN})</span>
<b>Khối</b><span>Nguyên tố ${c.block}</span>
<b>Loại</b><span>${kd[1]}${['kim', 'kt', 'km', 'cht', 'lan', 'act'].includes(kd[0]) ? ' (dễ nhường electron)' : kd[0] === 'pk' ? ' (dễ nhận electron)' : ''}</span></div>
<p style="margin-bottom:0"><b>Ô orbital lớp ngoài:</b></p><div class="orb">${boxes}</div>${ion}`);
    };
    C.chips('#ex', ['Na', 'Mg', 'Al', 'Cl', 'K', 'Ca', 'Cr', 'Fe', 'Cu', 'Zn', 'Br', 'Ag'], inp, run);
    live([inp, q], run);
  };

  // ---------- bảng tuần hoàn ----------
  const POS = z => {
    if (z === 1) return [1, 1]; if (z === 2) return [1, 18];
    if (z <= 10) return [2, z <= 4 ? z - 2 : z + 8]; if (z <= 18) return [3, z <= 12 ? z - 10 : z];
    if (z <= 36) return [4, z - 18]; if (z <= 54) return [5, z - 36];
    if (z >= 57 && z <= 71) return [9, z - 54]; if (z >= 89 && z <= 103) return [10, z - 86];
    if (z <= 86) return [6, z <= 56 ? z - 54 : z - 68]; return [7, z <= 88 ? z - 86 : z - 100];
  };
  T['bang-tuan-hoan'] = () => {
    const grid = $('#pt'), info = $('#out'), q = $('#q');
    grid.innerHTML = C.EL.slice(1).map(e => { const [r, c] = POS(e.z); return `<button type="button" class="el c-${C.kind(e)[0]}" style="grid-row:${r};grid-column:${c}" data-z="${e.z}" title="${E(C.label(e))}"><small>${e.z}</small><b>${e.s}</b><small>${F(C.mass(e.s), 2)}</small></button>`; }).join('') +
      '<div style="grid-row:6;grid-column:3;font-size:11px;align-self:center;text-align:center" class="note">57–71</div><div style="grid-row:7;grid-column:3;font-size:11px;align-self:center;text-align:center" class="note">89–103</div><div style="grid-row:8;height:10px"></div>';
    const pick = z => {
      const e = C.EL[z], c = C.config(z), k = C.kind(e);
      grid.querySelectorAll('.el').forEach(b => b.setAttribute('aria-pressed', +b.dataset.z === z));
      info.innerHTML = `<div class="big">${e.s} · ${E(C.label(e))}</div><div class="kv"><b>Số hiệu nguyên tử</b><span>${z}</span><b>Nguyên tử khối</b><span>${F(e.m, 4)}${C.SGK[e.s] ? ` (SGK: ${F(C.SGK[e.s])})` : ''}</span><b>Cấu hình electron</b><span>${c.core ? `[${c.core}] ` : ''}${C.cfgStr(c.rest)}</span><b>Vị trí</b><span>Chu kì ${c.period}, nhóm ${c.gA} (${c.gN})</span><b>Loại</b><span>${k[1]}</span>${C.VAL[e.s] ? `<b>Hóa trị thường gặp</b><span>${C.VAL[e.s].map(v => C.ROMAN[v]).join(', ')}</span>` : ''}<b>Số lớp electron</b><span>${c.shells.map(x => x || 0).join(', ')}</span></div>
<p><a href="/hoa-hoc/cau-hinh-electron#${e.s}">Xem cấu hình và ô orbital của ${e.s}</a> · <a href="/hoa-hoc/tinh-proton-neutron-electron#${e.s}">Tính p, n, e</a></p>`;
    };
    grid.addEventListener('click', ev => { const b = ev.target.closest('.el'); if (b) pick(+b.dataset.z); });
    q.addEventListener('input', () => { const e = C.find(q.value); if (e) pick(e.z); });
    pick(26);
  };

  // ---------- bảng tính tan ----------
  const CAT = [['H', 'I'], ['K', 'I'], ['Na', 'I'], ['Ag', 'I'], ['Mg', 'II'], ['Ca', 'II'], ['Ba', 'II'], ['Zn', 'II'], ['Hg', 'II'], ['Pb', 'II'], ['Cu', 'II'], ['Fe', 'II'], ['Fe', 'III'], ['Al', 'III']];
  const AN = [['OH', 1, '- t t - k i t k - k k k k k'], ['Cl', 1, 't/b t t k t t t t t i t t t t'], ['NO3', 1, 't/b t t t t t t t t t t t t t'], ['CH3COO', 1, 't/b t t t t t t t t t t t - t'], ['S', 2, 't/b t t k - t t k k k k k k -'], ['SO3', 2, 't/b t t k k k k k k k k k - -'], ['SO4', 2, 't/kb t t i t i k t - k t t t t'], ['CO3', 2, 't/b t t k k k k k - k - k - -'], ['SiO3', 2, 'k/kb t t - k k k k - k - k k k'], ['PO4', 3, 't/kb t t k k k k k k k k k k k']];
  const WORD = { t: 'tan trong nước', k: 'không tan (kết tủa)', i: 'ít tan', '-': 'không tồn tại hoặc bị phân hủy trong nước', 'b': 'bay hơi hoặc dễ phân hủy thành khí', 'kb': 'không bay hơi' };
  const roman = { I: 1, II: 2, III: 3 };
  const formulaOf = (cat, cv, an, av) => {
    if (cat === 'H' && an === 'CH3COO') return 'CH3COOH';
    const g = gcd(cv, av), x = av / g, y = cv / g;
    const A = cat === 'H' ? 'H' : cat, B = an;
    const bpart = y === 1 ? B : (['Cl', 'S'].includes(B) ? B + y : `(${B})${y}`);
    return (x === 1 ? A : A + x) + bpart;
  };
  T['bang-tinh-tan'] = () => {
    const tb = $('#sol'), info = $('#out');
    tb.innerHTML = `<thead><tr><th>Gốc \\ Ion</th>${CAT.map(([s, v]) => `<th>${s}<br><small>${v}</small></th>`).join('')}</tr></thead><tbody>${AN.map(([a, v, row], i) => `<tr><th>${H(a)}<br><small>${C.ROMAN[v]}</small></th>${row.split(' ').map((c, j) => `<td class="${c === '-' ? 'x' : c[0]}" data-i="${i}" data-j="${j}">${c === '-' && i === 0 && j === 0 ? '' : c.toUpperCase()}</td>`).join('')}</tr>`).join('')}</tbody>`;
    tb.addEventListener('click', ev => {
      const td = ev.target.closest('td'); if (!td) return;
      tb.querySelectorAll('td.on').forEach(x => x.classList.remove('on')); td.classList.add('on');
      const [a, av, row] = AN[+td.dataset.i], [c, cr] = CAT[+td.dataset.j], v = row.split(' ')[+td.dataset.j];
      if (+td.dataset.i === 0 && +td.dataset.j === 0) { info.innerHTML = '<p>H và OH tạo thành nước (H<sub>2</sub>O).</p>'; return; }
      const f = formulaOf(c, roman[cr], a, av);
      const name = c === 'H' ? 'Axit' : a === 'OH' ? 'Bazơ' : 'Muối';
      const parts = v.split('/');
      let M = ''; try { M = ` · M = ${F(C.molar(f).M, 2)} g/mol`; } catch (e) {}
      info.innerHTML = `<div class="big formula">${H(f)}</div><p>${name} của ${c}${cr !== 'I' || c === 'Fe' ? ` (${cr})` : ''} với gốc ${H(a)}: <b>${parts.map(p => WORD[p]).join(', ')}</b>.${M}</p>
${parts[0] === 'k' && c !== 'H' ? `<p class="note">Chất không tan: khi trộn hai dung dịch chứa ion ${c}<sup>${roman[cr] > 1 ? roman[cr] : ''}+</sup> và ${H(a)}<sup>${av > 1 ? av : ''}−</sup> sẽ tạo kết tủa ${H(f)}.</p>` : ''}`;
    });
  };

function measured(ids, render) {
    const inputs = ids.map(id => $('#'+id));
    live(inputs, () => {
      const raw = inputs.map(el => el.value.trim().replace(',', '.'));
      if (raw.some(s => !/^\d+(\.\d+)?$/.test(s) || +s > 1e9 || (+s && +s < 1e-6)))
        return err('Nhập số không âm, tối đa 1 tỉ. Số dương nhỏ nhất là 0,000001.');
      render(...raw.map(Number));
    });
  }
  const display = n => Number(n.toPrecision(7)).toString().replace('.', ',').replace('-', '−');
  T['pha-loang-dung-dich'] = () => measured(['initial','target','volume'], (a,b,v) => {
    if (!a || !b || !v || b > a) return err('Các giá trị phải dương và nồng độ đích không vượt nồng độ gốc.');
    show('<h2>V₁ ≈ '+display(b*v/a)+' mL</h2><p>V₁ = C₂ × V₂ / C₁ = '+display(b)+' × '+display(v)+' / '+display(a)+
      '</p><p>Hệ số pha loãng ≈ '+display(a/b)+'</p><p>Số mol bảo toàn ≈ '+display(b*v/1000)+' mol.</p>');
  });
  T['tinh-hieu-suat-phan-ung'] = () => measured(['theory','actual'], (a,b) => {
    if (!a) return err('Khối lượng lý thuyết phải lớn hơn 0.');
    show('<h2>H ≈ '+display(100*b/a)+'%</h2><p>H = '+display(b)+' / '+display(a)+' × 100%</p>'+
      (b > a ? '<p class="err">Vượt 100%. Kiểm tra tạp chất, độ ẩm và đơn vị trước khi kết luận.</p>'
             : '<p>Chênh lệch so với lý thuyết ≈ '+display(a-b)+' g.</p>'));
  });

  (T[tool] || (() => {}))();
  // điền sẵn từ địa chỉ #Fe
  if (location.hash && $('#el')) { $('#el').value = decodeURIComponent(location.hash.slice(1)); $('#el').dispatchEvent(new Event('input')); }
})();

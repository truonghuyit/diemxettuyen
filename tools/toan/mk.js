// MathKit: phân số chính xác, đọc số liệu, căn thức, thống kê theo SGK, hiển thị công thức.
const MK = (() => {
  const EN = typeof document !== 'undefined' && document.documentElement.lang === 'en';
  const LOC = EN ? 'en-US' : 'vi-VN';
  const M = EN ? { den0: 'The denominator cannot be 0.', enter: 'Enter a number.', notnum: x => `“${x}” is not a number or fraction. Write fractions as a/b, for example 3/4.`, div0: 'Cannot divide by 0.', bad: t => `“${t}” is not a number.` }
             : { den0: 'Mẫu số phải khác 0.', enter: 'Hãy nhập số.', notnum: x => `“${x}” không phải số hoặc phân số. Viết phân số dạng a/b, ví dụ 3/4.`, div0: 'Không chia được cho 0.', bad: t => `“${t}” không phải số.` };
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const lcm = (a, b) => a && b ? Math.abs(a / gcd(a, b) * b) : 0;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (x, d = 4) => { if (!isFinite(x)) return '—'; const r = Math.round(x * 10 ** d) / 10 ** d; return (Object.is(r, -0) ? 0 : r).toLocaleString(LOC, { maximumFractionDigits: d }).replace(/^-/, '−'); };

  // ---- phân số ----
  class Fr {
    constructor(n, d = 1) { if (!d) throw new Error(M.den0); if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; this.n = n / g; this.d = d / g; }
    static of(x) {
      if (x instanceof Fr) return x;
      const s = String(x).trim().replace(/\s+/g, '').replace(/−/g, '-');
      if (!s) throw new Error(M.enter);
      let m;
      if ((m = s.match(/^(-?)(\d+)\s*[_ ]?(\d+)\/(\d+)$/)) && s.includes('_')) { const v = +m[2] * +m[4] + +m[3]; return new Fr((m[1] ? -1 : 1) * v, +m[4]); }
      if ((m = s.match(/^(-?\d+)\/(-?\d+)$/))) { if (+m[2] === 0) throw new Error(M.den0); return new Fr(+m[1], +m[2]); }
      if ((m = s.match(/^(-?)(\d*)[.,](\d+)$/))) { const den = 10 ** m[3].length; return new Fr((m[1] ? -1 : 1) * ((+m[2] || 0) * den + +m[3]), den); }
      if (/^-?\d+$/.test(s)) return new Fr(+s, 1);
      throw new Error(M.notnum(x));
    }
    add(o) { o = Fr.of(o); return new Fr(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { o = Fr.of(o); return new Fr(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { o = Fr.of(o); return new Fr(this.n * o.n, this.d * o.d); }
    div(o) { o = Fr.of(o); if (!o.n) throw new Error(M.div0); return new Fr(this.n * o.d, this.d * o.n); }
    neg() { return new Fr(-this.n, this.d); }
    val() { return this.n / this.d; }
    isInt() { return this.d === 1; }
    toString() { return this.d === 1 ? String(this.n) : `${this.n}/${this.d}`; }
    cmp(o) { o = Fr.of(o); return Math.sign(this.n * o.d - o.n * this.d); }
  }

  // ---- hiển thị công thức ----
  const sign = n => n < 0 ? '−' : '';
  const num = n => sign(n) + (EN ? Math.abs(n).toLocaleString('en-US') : Math.abs(n).toLocaleString('vi-VN').replace(/\./g, '\u202f'));
  const frac = (n, d, cls = '') => `<span class="fr ${cls}"><span>${n}</span><span>${d}</span></span>`;
  // phân số dạng đẹp (dấu trừ đặt trước)
  const F = (x, opt = {}) => { const f = Fr.of(x); if (f.d === 1 && !opt.keep) return `<span class="mn">${num(f.n)}</span>`; return (f.n < 0 ? '<span class="mo">−</span>' : '') + frac(num(Math.abs(f.n)), num(f.d), opt.cls); };
  const raw = (n, d) => frac(num(n), num(d)); // không rút gọn
  const v = s => `<i class="mv">${s}</i>`;
  const sq = s => `<span class="sq"><span class="sqs">√</span><span class="rad">${s}</span></span>`;
  const sub = (a, b) => `${a}<sub>${b}</sub>`;

  // √N = k√m
  function simpSqrt(N) {
    if (N < 0) return null; let k = 1, m = N;
    for (let p = 2; p * p <= m; p++) while (m % (p * p) === 0) { m /= p * p; k *= p; }
    return { k, m };
  }
  // biểu thức (p/q)·√m dạng HTML, với p/q phân số
  function surd(coef, m) {
    coef = Fr.of(coef); if (!coef.n) return '<span class="mn">0</span>';
    if (m === 1) return F(coef);
    const neg = coef.n < 0, a = Math.abs(coef.n), b = coef.d;
    const top = (a === 1 ? '' : num(a)) + sq(m);
    return (neg ? '<span class="mo">−</span>' : '') + (b === 1 ? top : frac(top, num(b)));
  }

  // ---- đọc số liệu ----
  function numbers(text) {
    let s = String(text || '').trim(); if (!s) return [];
    const commaSep = EN || /,\s/.test(s) || (!/[\s;]/.test(s) && (s.match(/,/g) || []).length > 1);
    s = commaSep ? s.replace(/,/g, ' ') : s.replace(/(\d),(\d)/g, '$1.$2');
    const out = [];
    for (const t of s.split(/[\s;]+/).filter(Boolean)) {
      const x = +t.replace(/−/g, '-'); if (!isFinite(x)) throw new Error(M.bad(t)); out.push(x);
    }
    return out;
  }
  // mẫu số liệu: danh sách hoặc bảng tần số (giá trị + tần số)
  function sample(valuesText, freqText) {
    const xs = numbers(valuesText);
    if (freqText != null && String(freqText).trim()) {
      const fs = numbers(freqText);
      if (fs.length !== xs.length) throw new Error(`Có ${xs.length} giá trị nhưng ${fs.length} tần số: hai dòng phải dài bằng nhau.`);
      const out = []; xs.forEach((x, i) => { if (fs[i] < 0 || !Number.isInteger(fs[i])) throw new Error('Tần số phải là số nguyên không âm.'); for (let k = 0; k < fs[i]; k++) out.push(x); });
      return out;
    }
    return xs;
  }

  // ---- thống kê (SGK Toán 10) ----
  const sum = a => a.reduce((s, x) => s + x, 0);
  const mean = a => sum(a) / a.length;
  function median(sorted) { const n = sorted.length; if (!n) return NaN; return n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2; }
  function quartiles(a) {
    const s = a.slice().sort((x, y) => x - y), n = s.length, half = Math.floor(n / 2);
    const lower = s.slice(0, half), upper = s.slice(n % 2 ? half + 1 : half);
    return { s, n, Q2: median(s), Q1: lower.length ? median(lower) : s[0], Q3: upper.length ? median(upper) : s[n - 1], lower, upper };
  }
  function variance(a, corrected) { const m = mean(a), n = a.length; return sum(a.map(x => (x - m) ** 2)) / (corrected ? n - 1 : n); }
  function modes(a) { const c = new Map(); a.forEach(x => c.set(x, (c.get(x) || 0) + 1)); const mx = Math.max(...c.values()); return { values: [...c].filter(([, k]) => k === mx).map(([x]) => x), count: mx, all: c }; }

  // ---- ô nhập, giao diện ----
  const $ = s => document.querySelector(s);
  function live(ids, fn) { const els = ids.map(id => typeof id === 'string' ? $(id) : id).filter(Boolean); els.forEach(el => el.addEventListener('input', fn)); els.forEach(el => el.addEventListener('change', fn)); fn(); }
  function modes_ui(onchange) {
    const btns = document.querySelectorAll('.mode button');
    const set = b => { btns.forEach(x => x.setAttribute('aria-pressed', x === b)); document.querySelectorAll('[data-m]').forEach(p => p.hidden = !p.dataset.m.split(' ').includes(b.dataset.mode)); };
    btns.forEach(b => b.addEventListener('click', () => { set(b); onchange && onchange(); }));
    return () => { const c = document.querySelector('.mode button[aria-pressed=true]'); return c ? c.dataset.mode : ''; };
  }
  function chips(sel, list, apply) {
    const el = $(sel); if (!el) return;
    el.innerHTML = list.map((x, i) => `<button type="button" data-i="${i}">${esc(x[0])}</button>`).join('');
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) apply(list[+b.dataset.i][1]); });
  }
  return { EN, gcd, lcm, Fr, F, raw, frac, v, sq, sub, num, fmt, esc, surd, simpSqrt, numbers, sample, sum, mean, median, quartiles, variance, modes, $, live, modes_ui, chips };
})();

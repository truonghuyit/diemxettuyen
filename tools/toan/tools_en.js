// MathKit English tools, picked by <body data-tool="...">
(() => {
  const { Fr, F, frac, v, sq, num, fmt, esc, gcd, lcm, $, live } = MK;
  const out = $('#out'), tool = document.body.dataset.tool;
  const show = h => out && (out.innerHTML = h);
  const err = m => show(`<p class="err">${esc(m)}</p>`);
  const T = {};

  // ---- mixed numbers ----
  function parseMixed(raw) {
    const s = String(raw).trim().replace(/−/g, '-');
    if (!s) throw new Error('Enter a number, a fraction like 7/3 or a mixed number like 2 1/3.');
    const m = s.match(/^(-)?\s*(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (m) { if (+m[4] === 0) throw new Error('The denominator cannot be 0.'); const w = +m[2], n = +m[3], d = +m[4]; return { fr: new Fr((m[1] ? -1 : 1) * (w * d + n), d), mixed: { neg: !!m[1], w, n, d } }; }
    return { fr: Fr.of(s.replace(/\s+/g, '')), mixed: null };
  }
  const mixedHTML = f => {
    if (f.d === 1 || Math.abs(f.n) < f.d) return F(f);
    const a = Math.abs(f.n), w = Math.floor(a / f.d), r = a % f.d;
    return (f.n < 0 ? '<span class="mo">−</span>' : '') + `<span class="mn">${num(w)}</span>` + (r ? frac(num(r), num(f.d)) : '');
  };
  const inputHTML = p => p.mixed ? (p.mixed.neg ? '<span class="mo">−</span>' : '') + `<span class="mn">${p.mixed.w}</span>` + frac(p.mixed.n, p.mixed.d) : F(p.fr, { keep: false });
  const toImproper = p => p.mixed ? `${inputHTML(p)} = ${frac(`${p.mixed.w} × ${p.mixed.d} + ${p.mixed.n}`, p.mixed.d)} = ${F(p.fr)}` : '';
  const OPS = { add: '+', sub: '−', mul: '×', div: '÷' };
  const tidy = f => f.n < 0 ? `(${F(f)})` : F(f);

  // core worked steps for a op b, both Fr
  function opSteps(a, b, op) {
    const st = [];
    let r;
    if (op === 'add' || op === 'sub') {
      if (a.d === b.d) {
        r = op === 'add' ? a.add(b) : a.sub(b);
        st.push(`The denominators are already the same (${a.d}), so ${op === 'add' ? 'add' : 'subtract'} the numerators: ${frac(`${num(a.n)} ${OPS[op]} ${b.n < 0 ? `(${num(b.n)})` : num(b.n)}`, a.d)} = ${frac(num(op === 'add' ? a.n + b.n : a.n - b.n), a.d)}.`);
      } else {
        const L = lcm(a.d, b.d), an = a.n * (L / a.d), bn = b.n * (L / b.d);
        st.push(`Find the least common denominator: LCD(${a.d}, ${b.d}) = <b>${L}</b>. Rewrite both fractions: ${tidy(a)} = ${frac(num(an), L)} and ${tidy(b)} = ${frac(num(bn), L)}.`);
        const top = op === 'add' ? an + bn : an - bn;
        st.push(`${op === 'add' ? 'Add' : 'Subtract'} the numerators and keep the denominator: ${frac(`${num(an)} ${OPS[op]} ${bn < 0 ? `(${num(bn)})` : num(bn)}`, L)} = ${frac(num(top), L)}.`);
        r = new Fr(top, L);
      }
    } else if (op === 'mul') {
      st.push(`Multiply the numerators together and the denominators together: ${frac(`${num(a.n)} × ${b.n < 0 ? `(${num(b.n)})` : num(b.n)}`, `${num(a.d)} × ${num(b.d)}`)} = ${frac(num(a.n * b.n), num(a.d * b.d))}.`);
      r = a.mul(b);
    } else {
      if (!b.n) throw new Error('You cannot divide by 0.');
      const rec = new Fr(b.d, b.n);
      st.push(`Dividing by a fraction is the same as multiplying by its reciprocal. The reciprocal of ${tidy(b)} is ${F(rec)}.`);
      st.push(`Multiply: ${tidy(a)} × ${tidy(rec)} = ${frac(`${num(a.n)} × ${num(rec.n)}`, `${num(a.d)} × ${num(rec.d)}`)} = ${frac(num(a.n * rec.n), num(a.d * rec.d))}.`);
      r = a.div(b);
    }
    return { st, r };
  }
  function simplifyStep(r, rawN, rawD) {
    const g = gcd(rawN, rawD);
    return g > 1 ? `Simplify: the greatest common factor of ${num(Math.abs(rawN))} and ${num(Math.abs(rawD))} is ${g}, so divide both by ${g} to get ${F(r)}.` : `The fraction ${F(r, { keep: true })} is already in simplest form.`;
  }
  function mixedStep(r) {
    if (r.d === 1 || Math.abs(r.n) < r.d) return '';
    const a = Math.abs(r.n), w = Math.floor(a / r.d), rem = a % r.d;
    return `Convert to a mixed number: ${num(a)} ÷ ${num(r.d)} = ${num(w)} remainder ${num(rem)}, so ${F(r)} = <b>${mixedHTML(r)}</b>.`;
  }
  function rawOf(a, b, op) { // unsimplified numerator/denominator, for the GCF step
    if (op === 'mul') return [a.n * b.n, a.d * b.d];
    if (op === 'div') return [a.n * b.d, a.d * Math.abs(b.n)];
    const L = a.d === b.d ? a.d : lcm(a.d, b.d); const an = a.n * (L / a.d), bn = b.n * (L / b.d); return [op === 'add' ? an + bn : an - bn, L];
  }

  T['mixed-fraction-calculator'] = () => {
    const run = () => { try {
      const A = parseMixed($('#a').value), B = parseMixed($('#b').value), op = $('#op').value;
      const { st, r } = opSteps(A.fr, B.fr, op), [rn, rd] = rawOf(A.fr, B.fr, op);
      const conv = [A, B].filter(p => p.mixed).map(toImproper);
      show(`<div class="big">${inputHTML(A)} <span class="mo">${OPS[op]}</span> ${inputHTML(B)} = ${mixedHTML(r)}</div>
<ol class="steps">${conv.length ? `<li>Convert each mixed number to an improper fraction (whole × denominator + numerator, over the denominator): ${conv.join('; ')}.</li>` : ''}
${st.map(x => `<li>${x}</li>`).join('')}<li>${simplifyStep(r, rn, rd)}</li>${mixedStep(r) ? `<li>${mixedStep(r)}</li>` : ''}
<li>As a decimal: ${fmt(r.val(), 6)}.</li></ol>`);
    } catch (e) { err(e.message); } };
    MK.chips('#ex', [['2 1/3 + 1 3/4', ['2 1/3', 'add', '1 3/4']], ['5 1/2 − 2 2/3', ['5 1/2', 'sub', '2 2/3']], ['1 1/2 × 2 2/5', ['1 1/2', 'mul', '2 2/5']], ['3 3/4 ÷ 1 1/4', ['3 3/4', 'div', '1 1/4']]], ([a, o, b]) => { $('#a').value = a; $('#op').value = o; $('#b').value = b; run(); });
    live(['#a', '#b', '#op'], run);
  };

  T['fraction-with-whole-number-calculator'] = () => {
    const run = () => { try {
      const P = parseMixed($('#f').value), wRaw = $('#w').value.trim(), op = $('#op').value, first = $('#first').checked;
      if (!/^-?\d+$/.test(wRaw.replace(/−/g, '-').replace(/,/g, ''))) throw new Error('Enter a whole number such as 3 or −4.');
      const W = new Fr(+wRaw.replace(/−/g, '-').replace(/,/g, ''));
      const [a, b] = first ? [W, P.fr] : [P.fr, W];
      const { st, r } = opSteps(a, b, op), [rn, rd] = rawOf(a, b, op);
      const lhs = first ? `${F(W)} <span class="mo">${OPS[op]}</span> ${inputHTML(P)}` : `${inputHTML(P)} <span class="mo">${OPS[op]}</span> ${F(W)}`;
      show(`<div class="big">${lhs} = ${mixedHTML(r)}</div><ol class="steps">
<li>Write the whole number as a fraction over 1: ${F(W)} = ${frac(num(W.n), 1)}.${P.mixed ? ` Convert the mixed number: ${toImproper(P)}.` : ''}</li>
${st.map(x => `<li>${x}</li>`).join('')}<li>${simplifyStep(r, rn, rd)}</li>${mixedStep(r) ? `<li>${mixedStep(r)}</li>` : ''}<li>As a decimal: ${fmt(r.val(), 6)}.</li></ol>`);
    } catch (e) { err(e.message); } };
    MK.chips('#ex', [['3/4 × 8', ['3/4', 'mul', '8', 0]], ['2/3 + 5', ['2/3', 'add', '5', 0]], ['6 ÷ 3/4', ['3/4', 'div', '6', 1]], ['4 − 2/5', ['2/5', 'sub', '4', 1]]], ([f, o, w, fi]) => { $('#f').value = f; $('#op').value = o; $('#w').value = w; $('#first').checked = !!fi; run(); });
    live(['#f', '#w', '#op', '#first'], run);
  };

  T['decimal-to-fraction-calculator'] = () => {
    const run = () => { try {
      const s = $('#d').value.trim().replace(/−/g, '-').replace(/,/g, '').replace(/\s/g, '');
      const m = s.match(/^(-)?(\d*)(?:\.(\d*?))?(?:\((\d+)\))?$/);
      if (!s || !m || (!m[2] && !m[3] && !m[4])) throw new Error('Enter a decimal such as 0.375, 2.45 or a repeating decimal such as 0.(3) or 1.2(36).');
      const neg = m[1] ? -1 : 1, ip = m[2] || '0', a = m[3] || '', rep = m[4] || '';
      const steps = []; let r;
      if (!rep) {
        const den = 10 ** a.length, top = +(ip + a);
        r = new Fr(neg * top, den);
        steps.push(a.length ? `There ${a.length === 1 ? 'is 1 digit' : `are ${a.length} digits`} after the decimal point, so write the number over 10${a.length > 1 ? `<sup>${a.length}</sup>` : ''} = ${num(den)}: ${frac(num(neg * top), num(den))}.` : 'The number is a whole number.');
        const g = gcd(top, den); steps.push(g > 1 ? `Divide the numerator and denominator by their greatest common factor, ${num(g)}: ${frac(`${num(neg * top)} ÷ ${num(g)}`, `${num(den)} ÷ ${num(g)}`)} = ${F(r)}.` : `${frac(num(neg * top), num(den))} is already in simplest form.`);
      } else {
        const k = a.length, mlen = rep.length, big = BigInt(ip + a + rep), small = BigInt(ip + a);
        const topB = big - small, denB = BigInt(10 ** k) * (BigInt(10 ** mlen) - 1n);
        const top = Number(topB), den = Number(denB); r = new Fr(neg * top, den);
        const show1 = `${ip}.${a}<span style="text-decoration:overline">${rep}</span>`;
        steps.push(`Let ${v('x')} = ${show1}. The repeating block “${rep}” has ${mlen} digit${mlen > 1 ? 's' : ''}${k ? ` and ${k} digit${k > 1 ? 's come' : ' comes'} before it` : ''}.`);
        steps.push(`Multiply by 10<sup>${k + mlen}</sup> and by 10<sup>${k}</sup> so the repeating parts line up: ${num(10 ** (k + mlen))}${v('x')} = ${ip}${a}${rep}.${rep}… and ${num(10 ** k)}${v('x')} = ${ip}${a}.${rep}…`);
        steps.push(`Subtract to remove the repeating part: ${num(den)}${v('x')} = ${num(Number(big))} − ${num(Number(small))} = ${num(top)}, so ${v('x')} = ${frac(num(top), num(den))}.`);
        steps.push(gcd(top, den) > 1 ? `Simplify by the greatest common factor ${num(gcd(top, den))}: ${v('x')} = ${F(new Fr(top, den))}.` : 'The fraction is already in simplest form.');
        if (neg < 0) steps.push(`Put the minus sign back: ${F(r)}.`);
      }
      const mx = mixedStep(r);
      show(`<div class="big">${esc(s)} = ${F(r)}${mx ? ` = ${mixedHTML(r)}` : ''}</div><ol class="steps">${steps.map(x => `<li>${x}</li>`).join('')}${mx ? `<li>${mx}</li>` : ''}<li>As a percent: ${fmt(r.val() * 100, 6)}%.</li></ol>`);
    } catch (e) { err(e.message); } };
    MK.chips('#ex', [['0.375', '0.375'], ['2.45', '2.45'], ['0.(3)', '0.(3)'], ['0.1(6)', '0.1(6)'], ['1.(27)', '1.(27)'], ['-0.0125', '-0.0125']], x => { $('#d').value = x; run(); });
    live(['#d'], run);
  };

  const sortedLine = s => `<div class="seq">${s.map(x => `<span>${fmt(x)}</span>`).join('')}</div>`;
  const dataChips = run => MK.chips('#ex', [['Test scores', '85, 92, 78, 92, 88, 95, 70, 92, 81'], ['Heights (in)', '62, 65, 59, 70, 66, 64, 68'], ['With decimals', '2.5, 3.1, 2.8, 3.4, 2.9, 3.0'], ['Two modes', '4, 7, 7, 2, 9, 4, 5']], x => { $('#xs').value = x; run(); });

  T['mean-median-mode-calculator'] = () => {
    const run = () => { try {
      const a = MK.numbers($('#xs').value); if (!a.length) return show('<p class="note">Enter your numbers, separated by commas or spaces.</p>');
      const s = a.slice().sort((x, y) => x - y), n = s.length, sum = MK.sum(a), mean = sum / n, med = MK.median(s), md = MK.modes(a);
      const modeTxt = md.count === 1 ? 'no mode' : md.values.sort((x, y) => x - y).map(x => fmt(x)).join(', ');
      show(`<div class="stats"><div><small>Mean</small><b>${fmt(mean)}</b></div><div><small>Median</small><b>${fmt(med)}</b></div><div><small>Mode</small><b>${md.count === 1 ? '—' : modeTxt}</b></div><div><small>Range</small><b>${fmt(s[n - 1] - s[0])}</b></div><div><small>Count · Sum</small><b>${n} · ${fmt(sum)}</b></div><div><small>Min · Max</small><b>${fmt(s[0])} · ${fmt(s[n - 1])}</b></div></div>
<ol class="steps"><li>Sort the ${n} values from least to greatest:${sortedLine(s)}</li>
<li><b>Mean</b> = sum ÷ count = ${frac(fmt(sum), n)} = <b>${fmt(mean)}</b>.</li>
<li><b>Median</b>: ${n % 2 ? `${n} is odd, so the median is the middle (${(n + 1) / 2}${ord((n + 1) / 2)}) value: <b>${fmt(med)}</b>.` : `${n} is even, so the median is the average of the ${n / 2}${ord(n / 2)} and ${n / 2 + 1}${ord(n / 2 + 1)} values: (${fmt(s[n / 2 - 1])} + ${fmt(s[n / 2])}) ÷ 2 = <b>${fmt(med)}</b>.`}</li>
<li><b>Mode</b>: ${md.count === 1 ? 'every value appears once, so the data set has no mode.' : `${modeTxt} appear${md.values.length === 1 ? 's' : ''} most often (${md.count} times)${md.values.length > 1 ? ', so the data set is ' + (md.values.length === 2 ? 'bimodal' : 'multimodal') : ''}.`}</li>
<li><b>Range</b> = max − min = ${fmt(s[n - 1])} − ${fmt(s[0])} = <b>${fmt(s[n - 1] - s[0])}</b>.</li></ol>`);
    } catch (e) { err(e.message); } };
    dataChips(run); live(['#xs'], run);
  };
  const ord = k => { const t = k % 100; if (t >= 11 && t <= 13) return 'th'; return ['th', 'st', 'nd', 'rd'][k % 10] || 'th'; };

  T['standard-deviation-calculator'] = () => {
    const mode = MK.modes_ui(() => run());
    function run() { try {
      const a = MK.numbers($('#xs').value); if (!a.length) return show('<p class="note">Enter your numbers, separated by commas or spaces.</p>');
      if (a.length < 2) throw new Error('Enter at least 2 numbers.');
      const n = a.length, mean = MK.mean(a), dev = a.map(x => x - mean), ss = MK.sum(dev.map(d => d * d));
      const popV = ss / n, smpV = ss / (n - 1), isS = mode() === 's', V = isS ? smpV : popV, SD = Math.sqrt(V);
      const sym = isS ? 's' : 'σ';
      const tbl = n <= 50 ? `<div class="tbl"><table><thead><tr><th>${v('x')}</th><th>${v('x')} − ${isS ? 'x̄' : 'μ'}</th><th>(${v('x')} − ${isS ? 'x̄' : 'μ'})<sup>2</sup></th></tr></thead><tbody>${a.map((x, i) => `<tr><td>${fmt(x)}</td><td>${fmt(dev[i])}</td><td>${fmt(dev[i] ** 2)}</td></tr>`).join('')}<tr><th>Sum</th><th>0</th><th>${fmt(ss)}</th></tr></tbody></table></div>` : '';
      show(`<div class="big">${sym} = ${fmt(SD)}</div>
<div class="stats" style="margin-top:14px"><div><small>Sample SD (s)</small><b>${fmt(Math.sqrt(smpV))}</b></div><div><small>Population SD (σ)</small><b>${fmt(Math.sqrt(popV))}</b></div><div><small>Mean</small><b>${fmt(mean)}</b></div><div><small>Sample variance s²</small><b>${fmt(smpV)}</b></div><div><small>Population variance σ²</small><b>${fmt(popV)}</b></div><div><small>Count</small><b>${n}</b></div></div>
<ol class="steps"><li>Find the mean: ${isS ? 'x̄' : 'μ'} = ${frac(fmt(MK.sum(a)), n)} = <b>${fmt(mean)}</b>.</li>
<li>Subtract the mean from each value and square the result (see the table below). The sum of squares is <b>${fmt(ss)}</b>.</li>
<li>Divide by ${isS ? `${v('n')} − 1 = ${n - 1} (sample)` : `${v('n')} = ${n} (population)`}: ${sym}<sup>2</sup> = ${frac(fmt(ss), isS ? n - 1 : n)} = <b>${fmt(V)}</b>.</li>
<li>Take the square root: ${sym} = ${sq(fmt(V))} ≈ <b>${fmt(SD)}</b>.</li>
${isS ? `<li>Standard error of the mean: s ÷ ${sq('n')} = ${fmt(SD)} ÷ ${sq(n)} ≈ ${fmt(SD / Math.sqrt(n))}.</li>` : ''}</ol>${tbl}`);
    } catch (e) { err(e.message); } }
    dataChips(run); live(['#xs'], run);
  };

  T.home_en = () => {
    const run = () => { try { const A = parseMixed($('#a').value), B = parseMixed($('#b').value); const r = A.fr.add(B.fr); show(`<div class="big">${inputHTML(A)} <span class="mo">+</span> ${inputHTML(B)} = ${mixedHTML(r)}</div><p class="note">Common denominator: ${lcm(A.fr.d, B.fr.d)}. <a href="/toan/en/mixed-fraction-calculator">See every step</a></p>`); } catch (e) { err(e.message); } };
    live(['#a', '#b'], run);
  };

  (T[tool] || (() => {}))();
})();

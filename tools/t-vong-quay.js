(() => {
  const cv = document.getElementById('wh'), x = cv.getContext('2d'), S = cv.width, R = S / 2 - 8;
  const res = document.getElementById('res'), btn = document.getElementById('spin'), rm = document.getElementById('rm'), snd = document.getElementById('snd');
  const calledEl = document.getElementById('called'), cnt = document.getElementById('cnt');
  const COLORS = ['#f2c94c', '#9fd6c7', '#f3a9a3', '#a9c4ee', '#efe9da', '#cdb9e8', '#f6c08f', '#b9dc8f'];
  let rot = 0, spinning = false, called = [];

  const pool = () => { const st = LOP.cur().students; return rm.checked ? st.filter(n => !called.includes(n)) : st.slice(); };
  const short = (n, k) => { const w = n.split(' '); return k > 30 ? w.slice(-1)[0] : k > 14 && w.length > 2 ? w.slice(-2).join(' ') : n; };

  function draw() {
    const names = pool(), k = names.length;
    x.clearRect(0, 0, S, S);
    x.save(); x.translate(S / 2, S / 2);
    if (!k) {
      x.beginPath(); x.arc(0, 0, R, 0, Math.PI * 2); x.strokeStyle = 'rgba(238,243,238,.5)'; x.lineWidth = 4; x.setLineDash([14, 12]); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#eef3ee'; x.font = "40px 'Patrick Hand', cursive"; x.textAlign = 'center';
      x.fillText(LOP.cur().students.length ? 'Đã gọi hết cả lớp' : 'Chưa có danh sách lớp', 0, 12);
      x.restore(); return;
    }
    const seg = Math.PI * 2 / k, fs = Math.max(14, Math.min(44, 900 / k + 10));
    for (let i = 0; i < k; i++) {
      const a = rot + i * seg;
      x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, a, a + seg); x.closePath();
      x.fillStyle = COLORS[i % COLORS.length]; if (k % COLORS.length === 1 && i === k - 1) x.fillStyle = COLORS[3];
      x.fill(); x.strokeStyle = '#1e3b33'; x.lineWidth = 3; x.stroke();
      x.save(); x.rotate(a + seg / 2); x.fillStyle = '#17231f'; x.font = `600 ${fs}px 'Be Vietnam Pro', sans-serif`; x.textAlign = 'right'; x.textBaseline = 'middle';
      let t = short(names[i], k); while (x.measureText(t).width > R - 110 && t.length > 3) t = t.slice(0, -2) + '…';
      x.fillText(t, R - 24, 0); x.restore();
    }
    x.beginPath(); x.arc(0, 0, 64, 0, Math.PI * 2); x.fillStyle = '#1e3b33'; x.fill(); x.lineWidth = 6; x.strokeStyle = '#eef3ee'; x.stroke();
    x.fillStyle = '#f2c94c'; x.font = "700 30px 'Be Vietnam Pro', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k, 0, 2);
    x.restore();
  }
  function renderCalled() {
    calledEl.innerHTML = called.map(n => `<li>${LOP.esc(n)}</li>`).join('');
    cnt.textContent = called.length; btn.disabled = !pool().length;
  }
  function load() { called = LOP.data('wheel', []).filter(n => LOP.cur().students.includes(n)); rot = 0; res.textContent = ''; draw(); renderCalled(); }

  function spin() {
    const names = pool(), k = names.length;
    if (spinning || !k) return;
    spinning = true; btn.disabled = true; res.textContent = '';
    const seg = Math.PI * 2 / k, pick = LOP.rnd(k), jitter = (Math.random() - 0.5) * seg * 0.7;
    const norm = a => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const target = -(pick + 0.5) * seg + jitter, from = rot;
    const to = from + norm(target - from) + Math.PI * 2 * (5 + LOP.rnd(3));
    const dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 600 : 4800, t0 = performance.now();
    let lastSeg = Math.floor(norm(-from) / seg);
    const step = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      rot = from + (to - from) * e; draw();
      const s = Math.floor(norm(-rot) / seg);
      if (s !== lastSeg) { lastSeg = s; if (snd.checked) LOP.beep(1200, 25, 0.05); }
      if (p < 1) return requestAnimationFrame(step);
      rot = norm(to); spinning = false;
      const name = names[pick];
      res.textContent = name;
      if (snd.checked) { LOP.beep(660, 120); setTimeout(() => LOP.beep(990, 200), 130); }
      if (!called.includes(name)) called.push(name);
      LOP.saveData('wheel', called);
      if (rm.checked) setTimeout(() => { rot = 0; draw(); renderCalled(); }, 1400); else renderCalled();
      btn.disabled = false;
    };
    requestAnimationFrame(step);
  }
  btn.onclick = spin;
  document.addEventListener('keydown', e => { if (e.code === 'Space' && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName) && !document.querySelector('dialog[open]')) { e.preventDefault(); spin(); } });
  rm.onchange = () => { rot = 0; draw(); renderCalled(); };
  document.getElementById('reset').onclick = () => { called = []; LOP.saveData('wheel', called); res.textContent = ''; rot = 0; draw(); renderCalled(); };
  LOP.onChange(load);
  document.fonts && document.fonts.ready.then(draw);
  load();
})();

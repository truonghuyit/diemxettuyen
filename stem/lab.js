// STEM Lab Việt Nam: sơ đồ nối dây, mô phỏng, kiểm thử, câu hỏi, tiến độ
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const PROG_KEY = 'lab:progress';
  const prog = () => store.get(PROG_KEY, {});
  const mark = (slug, stage, val = true) => { const p = prog(); p[slug] = p[slug] || {}; p[slug][stage] = val; p[slug].t = Date.now(); store.set(PROG_KEY, p); drawStages(); };

  // ---------- sơ đồ ----------
  const BOARDS = {
    uno: { name: 'ARDUINO UNO', color: '#0f7c8c', pins: [['D13', 'D13'], ['D12', 'D12'], ['D11', '~D11'], ['D10', '~D10'], ['D9', '~D9'], ['D8', 'D8'], ['D7', 'D7'], ['D6', '~D6'], ['D5', '~D5'], ['D4', 'D4'], ['D3', '~D3'], ['D2', 'D2'], ['GND', 'GND'], ['5V', '5V'], ['3V3', '3.3V'], ['A0', 'A0'], ['A1', 'A1'], ['A2', 'A2'], ['A3', 'A3'], ['A4', 'A4'], ['A5', 'A5']] },
    esp32: { name: 'ESP32 DEVKIT', color: '#1d2330', pins: [['3V3', '3V3'], ['GND', 'GND'], ['G15', 'GPIO15'], ['G2', 'GPIO2'], ['G4', 'GPIO4'], ['G16', 'GPIO16'], ['G17', 'GPIO17'], ['G5', 'GPIO5'], ['G18', 'GPIO18'], ['G19', 'GPIO19'], ['G21', 'GPIO21'], ['G22', 'GPIO22'], ['G23', 'GPIO23'], ['VIN', 'VIN']] }
  };
  const LEDC = { red: '#ff3b30', yellow: '#ffcc00', green: '#2fd158', white: '#ffe066', blue: '#3b82f6' };
  function comp(c) {
    const { x, y, id } = c; let s = '', pins = {};
    const lab = (lx, ly, t, anchor = 'middle') => `<text x="${lx}" y="${ly}" class="clab" text-anchor="${anchor}">${esc(t)}</text>`;
    if (c.type === 'res') { pins = { 1: [x, y], 2: [x + 80, y] };
      s = `<line x1="${x}" y1="${y}" x2="${x + 80}" y2="${y}" class="lead"/><rect x="${x + 20}" y="${y - 7}" width="40" height="14" rx="5" fill="#e6c79a" stroke="#8a6a3d"/><rect x="${x + 26}" y="${y - 7}" width="4" height="14" fill="#c0392b"/><rect x="${x + 34}" y="${y - 7}" width="4" height="14" fill="#c0392b"/><rect x="${x + 42}" y="${y - 7}" width="4" height="14" fill="#6b3e1d"/>${lab(x + 40, y - 13, c.label || '')}`; }
    else if (c.type === 'led') { pins = { A: [x, y], K: [x + 70, y] }; const col = LEDC[c.color] || '#ff3b30';
      s = `<line x1="${x}" y1="${y}" x2="${x + 70}" y2="${y}" class="lead"/><g class="ledg" data-led="${id}" style="--lc:${col}"><circle cx="${x + 35}" cy="${y}" r="20" class="halo"/><circle cx="${x + 35}" cy="${y}" r="12" class="ledb" fill="${col}" stroke="#333" stroke-width="1.2"/></g>
<text x="${x + 6}" y="${y - 8}" class="pinl">+</text><text x="${x + 60}" y="${y - 8}" class="pinl">−</text>${lab(x + 35, y + 30, c.label || '')}`; }
    else if (c.type === 'ldr') { pins = { 1: [x, y], 2: [x + 70, y] };
      s = `<line x1="${x}" y1="${y}" x2="${x + 70}" y2="${y}" class="lead"/><circle cx="${x + 35}" cy="${y}" r="15" fill="#f6e7c8" stroke="#8a6a3d"/><path d="M${x + 25} ${y - 6} l4 6 l4 -6 l4 6 l4 -6 l4 6" fill="none" stroke="#b5472a" stroke-width="1.6"/><g class="sun" data-sun="${id}"><circle cx="${x + 35}" cy="${y - 34}" r="7" fill="#ffcc00"/></g>${lab(x + 35, y + 30, c.label || '')}`; }
    else if (c.type === 'btn') { pins = { 1: [x, y], 2: [x + 70, y] };
      s = `<line x1="${x}" y1="${y}" x2="${x + 70}" y2="${y}" class="lead"/><g class="btng" data-btn="${id}"><rect x="${x + 18}" y="${y - 17}" width="34" height="34" rx="4" fill="#2b2f33"/><circle cx="${x + 35}" cy="${y}" r="10" class="cap" fill="#d93636"/></g>${lab(x + 35, y + 32, c.label || '')}`; }
    else if (c.type === 'buzzer') { pins = { 1: [x, y], 2: [x + 70, y] };
      s = `<line x1="${x}" y1="${y}" x2="${x + 70}" y2="${y}" class="lead"/><g class="bzg" data-bz="${id}"><circle cx="${x + 35}" cy="${y}" r="17" fill="#1b1e21"/><circle cx="${x + 35}" cy="${y}" r="3" fill="#555"/><path class="wave" d="M${x + 58} ${y - 14} q10 14 0 28 M${x + 66} ${y - 20} q14 20 0 40" fill="none" stroke="#ff5a1f" stroke-width="2.5"/></g><text x="${x + 6}" y="${y - 8}" class="pinl">+</text>${lab(x + 35, y + 32, c.label || '')}`; }
    else if (c.type === 'hcsr04') { const nm = ['VCC', 'TRIG', 'ECHO', 'GND']; nm.forEach((n, i) => pins[n] = [x, y + i * 18]);
      s = nm.map((n, i) => `<line x1="${x}" y1="${y + i * 18}" x2="${x + 18}" y2="${y + i * 18}" class="lead"/>`).join('') +
        `<rect x="${x + 18}" y="${y - 16}" width="150" height="86" rx="6" fill="#1f6fb2" opacity=".93"/>` + nm.map((n, i) => `<text x="${x + 22}" y="${y + i * 18 + 4}" class="pinl w">${n}</text>`).join('') +
        `<circle cx="${x + 92}" cy="${y + 27}" r="20" fill="#cfd6dc" stroke="#7b8790" stroke-width="3"/><circle cx="${x + 140}" cy="${y + 27}" r="20" fill="#cfd6dc" stroke="#7b8790" stroke-width="3"/><g class="ping" data-ping="${id}"><path d="M${x + 175} ${y + 10} q10 17 0 34 M${x + 185} ${y + 2} q16 25 0 50" fill="none" stroke="#2b6cd9" stroke-width="2"/></g>${lab(x + 93, y + 88, c.label || '')}`; }
    else if (c.type === 'dht22') { const nm = ['VCC', 'DATA', 'GND']; nm.forEach((n, i) => pins[n] = [x, y + i * 18]);
      s = nm.map((n, i) => `<line x1="${x}" y1="${y + i * 18}" x2="${x + 18}" y2="${y + i * 18}" class="lead"/>`).join('') + `<rect x="${x + 18}" y="${y - 18}" width="64" height="72" rx="5" fill="#f3f3ef" stroke="#9aa0a6"/>` +
        Array.from({ length: 12 }, (_, k) => `<rect x="${x + 28 + (k % 4) * 12}" y="${y - 8 + Math.floor(k / 4) * 14}" width="7" height="8" rx="1.5" fill="#c9ced3"/>`).join('') + nm.map((n, i) => `<text x="${x + 88}" y="${y + i * 18 + 4}" class="pinl">${n}</text>`).join('') + lab(x + 50, y + 70, c.label || ''); }
    else if (c.type === 'servo') { const nm = ['GND', 'VCC', 'SIG'], wc = ['#6b3e1d', '#d93636', '#f59e0b']; nm.forEach((n, i) => pins[n] = [x, y + i * 18]);
      const cx = x + 92, cy = y + 18;
      s = nm.map((n, i) => `<line x1="${x}" y1="${y + i * 18}" x2="${x + 34}" y2="${y + i * 18}" stroke="${wc[i]}" stroke-width="2.5"/><text x="${x + 6}" y="${y + i * 18 - 4}" class="pinl">${n}</text>`).join('') +
        `<rect x="${x + 34}" y="${y - 16}" width="104" height="70" rx="6" fill="#1e3a8a"/><rect x="${x + 28}" y="${y + 6}" width="116" height="10" rx="3" fill="#1e3a8a"/><circle cx="${cx}" cy="${cy}" r="13" fill="#e8ecf2"/>` +
        `<g class="horn" data-servo="${id}" data-cx="${cx}" data-cy="${cy}" transform="rotate(0 ${cx} ${cy})"><path d="M${cx - 6} ${cy} L${cx} ${cy - 44} L${cx + 6} ${cy} Z" fill="#f8fafc" stroke="#94a3b8"/><circle cx="${cx}" cy="${cy}" r="6" fill="#f8fafc" stroke="#94a3b8"/></g>` +
        `<text x="${cx}" y="${y + 74}" class="clab" text-anchor="middle" data-servo-angle="${id}">90°</text>` + lab(x + 86, y + 92, c.label || ''); }
    else if (c.type === 'pot') { pins = { 1: [x, y], W: [x + 45, y + 56], 2: [x + 90, y] }; const cx = x + 45, cy = y;
      s = `<line x1="${x}" y1="${y}" x2="${x + 24}" y2="${y}" class="lead"/><line x1="${x + 66}" y1="${y}" x2="${x + 90}" y2="${y}" class="lead"/><line x1="${cx}" y1="${y + 22}" x2="${cx}" y2="${y + 56}" class="lead"/>` +
        `<rect x="${x + 22}" y="${y - 22}" width="46" height="44" rx="5" fill="#2563eb"/><g class="knob" data-pot="${id}" data-cx="${cx}" data-cy="${cy}"><circle cx="${cx}" cy="${cy}" r="14" fill="#e2e8f0" stroke="#64748b"/><line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - 12}" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/></g>` +
        `<text x="${x + 4}" y="${y - 8}" class="pinl">1</text><text x="${x + 82}" y="${y - 8}" class="pinl">3</text><text x="${cx + 6}" y="${y + 48}" class="pinl">2</text>` + lab(cx, y - 30, c.label || ''); }
    return { s: `<g data-id="${id}">${s}</g>`, pins };
  }
  function wiringSVG(cfg) {
    const B = BOARDS[cfg.board], y0 = 80, step = 22, top = 34, bh = y0 + (B.pins.length - 1) * step + 26 - top;
    const pinPos = {}; let board = `<g class="board"><rect x="18" y="${top}" width="204" height="${bh}" rx="12" fill="${B.color}"/><rect x="${cfg.board === 'uno' ? 2 : 96}" y="${cfg.board === 'uno' ? 70 : top - 12}" width="${cfg.board === 'uno' ? 40 : 48}" height="${cfg.board === 'uno' ? 46 : 22}" rx="3" fill="#b8c0c8"/>
<rect x="80" y="${top + bh / 2 - 40}" width="${cfg.board === 'uno' ? 70 : 64}" height="${cfg.board === 'uno' ? 70 : 54}" rx="4" fill="#222a30"/><text x="115" y="${top + bh / 2 + 60}" text-anchor="middle" class="bname">${B.name}</text>`;
    B.pins.forEach(([k, l], i) => { const y = y0 + i * step; pinPos[k] = [222, y]; board += `<rect x="206" y="${y - 6}" width="12" height="12" rx="2" fill="#111" data-pin="${k}"/><text x="200" y="${y + 4}" text-anchor="end" class="pinb" data-pin="${k}">${l}</text>`; });
    board += '</g>';
    const comps = {}; let cs = '';
    cfg.comps.forEach(c => { const r = comp(c); comps[c.id] = r.pins; cs += r.s; });
    const P = ref => { const [a, b] = ref.split('.'); return a === 'board' ? pinPos[b] : comps[a][b]; };
    let ws = '', maxY = top + bh;
    cfg.wires.forEach(w => { const p1 = P(w.from), p2 = P(w.to); if (!p1 || !p2) { console.warn('dây lỗi', w); return; }
      const mx = w.mx ?? (p1[0] + p2[0]) / 2; maxY = Math.max(maxY, p1[1], p2[1]);
      const pins = [w.from, w.to].filter(r => r.startsWith('board.')).map(r => r.slice(6)).join(' ');
      ws += `<g data-id="${w.id}" data-pins="${pins}"><path d="M${p1[0]} ${p1[1]} H${mx} V${p2[1]} H${p2[0]}" fill="none" stroke="${w.color}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${p1[0]}" cy="${p1[1]}" r="3.4" fill="${w.color}"/><circle cx="${p2[0]}" cy="${p2[1]}" r="3.4" fill="${w.color}"/></g>`; });
    const H = Math.max(maxY, ...Object.values(comps).flatMap(p => Object.values(p).map(q => q[1] + 60))) + 30;
    return `<svg viewBox="0 0 640 ${H}" class="wsvg" role="img" aria-label="Sơ đồ nối dây">${board}${ws}${cs}</svg>`;
  }

  // ---------- tô màu code ----------
  const KW = /\b(void|int|long|float|double|bool|boolean|byte|char|const|unsigned|if|else|for|while|do|return|break|continue|switch|case|default|String|true|false)\b/;
  function hl(code) {
    const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*")|(#\w+[^\n]*)|\b(\d+\.?\d*)\b|\b(void|int|long|float|double|bool|boolean|byte|char|const|unsigned|if|else|for|while|do|return|break|continue|switch|case|default|String)\b|\b(HIGH|LOW|OUTPUT|INPUT_PULLUP|INPUT|true|false|A0|LED_BUILTIN|DHT22)\b|\b([A-Za-z_]\w*)(?=\s*\()/g;
    let out = '', last = 0, m;
    while ((m = re.exec(code))) { out += esc(code.slice(last, m.index)); const t = esc(m[0]);
      out += m[1] ? `<span class="c-cm">${t}</span>` : m[2] ? `<span class="c-st">${t}</span>` : m[3] ? `<span class="c-pp">${t}</span>` : m[4] ? `<span class="c-nu">${t}</span>` : m[5] ? `<span class="c-kw">${t}</span>` : m[6] ? `<span class="c-co">${t}</span>` : `<span class="c-fn">${t}</span>`;
      last = re.lastIndex; }
    return out + esc(code.slice(last));
  }
  $$('pre.code[data-hl]').forEach(p => { p.innerHTML = hl(p.textContent); });
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => { const src = $(b.dataset.copy).textContent; try { await navigator.clipboard.writeText(src); const t = b.textContent; b.textContent = 'Đã sao chép'; setTimeout(() => b.textContent = t, 1500); } catch {} if (b.dataset.stage) mark(LS.slug, b.dataset.stage); }));

  // ---------- trang bài học ----------
  const LS = window.LESSON;
  function drawStages() {
    if (!LS) return; const p = prog()[LS.slug] || {};
    $$('.stages li').forEach(li => { const k = li.dataset.stage; const done = k === 'quiz' ? (p.quiz ?? -1) >= 3 : k === 'real' ? p.real === true : !!p[k]; li.classList.toggle('done', done); });
  }
  if (LS) {
    // nối dây từng bước
    const wbox = $('#wiring'); wbox.innerHTML = wiringSVG(LS.wiring);
    const svg = $('svg', wbox); let ws = -1;
    const wtext = $('#wstep-text'), wn = $('#wstep-n');
    function showStep(i) {
      ws = i; const all = i < 0;
      svg.classList.toggle('stepping', !all);
      $$('[data-id]', svg).forEach(g => g.classList.remove('on')); $$('[data-pin]', svg).forEach(g => g.classList.remove('on'));
      if (all) { wtext.innerHTML = 'Sơ đồ đầy đủ. Bấm <b>Bước tiếp</b> để xem từng dây theo thứ tự lắp.'; wn.textContent = `${LS.wsteps.length} bước`; }
      else { const [t, ids] = LS.wsteps[i]; wtext.textContent = t; wn.textContent = `Bước ${i + 1}/${LS.wsteps.length}`;
        ids.forEach(id => { const g = $(`[data-id="${id}"]`, svg); if (g) { g.classList.add('on'); (g.dataset.pins || '').split(' ').filter(Boolean).forEach(pn => $$(`[data-pin="${pn}"]`, svg).forEach(x => x.classList.add('on'))); } });
        if (i === LS.wsteps.length - 1) mark(LS.slug, 'wire'); }
      $('#wprev').disabled = i < 0; $('#wnext').textContent = i >= LS.wsteps.length - 1 ? 'Xem toàn bộ' : 'Bước tiếp';
    }
    $('#wnext').addEventListener('click', () => showStep(ws >= LS.wsteps.length - 1 ? -1 : ws + 1));
    $('#wprev').addEventListener('click', () => showStep(ws - 1));
    showStep(-1);

    // mô phỏng
    setupSim($('#sim'), LS, true);

    // kiểm thử thiết bị thật
    const tk = 'lab:test:' + LS.slug, saved = store.get(tk, []);
    $$('#tests input').forEach((cb, i) => { cb.checked = !!saved[i]; cb.addEventListener('change', () => { const v = $$('#tests input').map(x => x.checked); store.set(tk, v); mark(LS.slug, 'real', v.every(Boolean)); $('#test-n').textContent = `${v.filter(Boolean).length}/${v.length}`; }); });
    $('#test-n').textContent = `${saved.filter(Boolean).length}/${$$('#tests input').length}`;

    // câu hỏi
    const qform = $('#quiz');
    qform.addEventListener('submit', e => { e.preventDefault(); let sc = 0;
      LS.quiz.forEach((q, i) => { const sel = $(`input[name=q${i}]:checked`, qform), box = $(`#qa${i}`), fb = $(`#qf${i}`);
        const ok = sel && +sel.value === q.a; if (ok) sc++; box.classList.toggle('ok', ok); box.classList.toggle('bad', !ok);
        fb.innerHTML = `<b>${ok ? 'Đúng.' : sel ? 'Chưa đúng.' : 'Chưa chọn.'}</b> ${esc(q.why)}`; fb.hidden = false; });
      const p = prog(); const best = Math.max(sc, (p[LS.slug] || {}).quiz ?? 0); mark(LS.slug, 'quiz', best);
      $('#qscore').innerHTML = `Bạn đúng <b>${sc}/${LS.quiz.length}</b> câu${sc >= 3 ? '. Đạt yêu cầu bài học.' : '. Cần đúng ít nhất 3 câu để hoàn thành, hãy xem lại phần giải thích.'}`; });
    $$('[data-mark]').forEach(b => b.addEventListener('click', () => { mark(LS.slug, b.dataset.mark); b.textContent = 'Đã đánh dấu hoàn thành'; b.disabled = true; }));
    drawStages();
  }

  // ---------- bộ mô phỏng (dùng cho trang bài học và trang chủ) ----------
  function setupSim(root, L, full) {
    if (!root) return;
    root.querySelector('.simboard').innerHTML = wiringSVG(L.wiring);
    const svg = root.querySelector('svg'), ta = root.querySelector('textarea'), ser = root.querySelector('.serial'), status = root.querySelector('.simstatus'), clock = root.querySelector('.simclock');
    const codeKey = 'lab:code:' + L.slug;
    if (ta) { ta.value = (full && store.get(codeKey, null)) || L.code; syncGutter(); }
    if (ta && full && new URLSearchParams(location.search).get('tu') === 'mixly') {
      const key = 'stem:mixly:' + L.slug;
      const incoming = sessionStorage.getItem(key);
      if (incoming) {
        ta.value = incoming;
        syncGutter();
        status.textContent = 'Mã từ Mixly. Kiểm tra chân kết nối rồi nhấn Chạy.';
        sessionStorage.removeItem(key);
      }
    }
    const inputs = {}; (L.sim.inputs || []).forEach(inp => { if (inp.val != null) inputs[inp.type] = inp.val; if (inp.type === 'button') inputs.button = 0; });
    // điều khiển đầu vào
    const ctl = root.querySelector('.simin');
    if (ctl) { ctl.innerHTML = (L.sim.inputs || []).map(inp => inp.type === 'button' ? `<button type="button" class="btn hold" data-hold>Giữ để bấm: ${esc(inp.label)}</button>` :
      `<label class="slider"><span>${esc(inp.label)}: <b data-v="${inp.type}">${inp.val} ${inp.unit}</b></span><input type="range" min="${inp.min}" max="${inp.max}" step="${inp.step || 1}" value="${inp.val}" data-in="${inp.type}"></label>`).join('') || '<p class="note">Bài này không có cảm biến đầu vào. Quan sát đèn trên bảng mạch và Serial Monitor.</p>';
      $$('[data-in]', ctl).forEach(r => r.addEventListener('input', () => { inputs[r.dataset.in] = +r.value; const inp = L.sim.inputs.find(x => x.type === r.dataset.in); $(`[data-v="${r.dataset.in}"]`, ctl).textContent = `${r.value} ${inp.unit}`; render(); }));
      const hold = $('[data-hold]', ctl); const press = v => { inputs.button = v; hold && hold.classList.toggle('down', !!v); render(); };
      if (hold) { ['mousedown', 'touchstart'].forEach(ev => hold.addEventListener(ev, e => { e.preventDefault(); press(1); })); ['mouseup', 'mouseleave', 'touchend'].forEach(ev => hold.addEventListener(ev, () => press(0))); }
      $$('[data-btn]', svg).forEach(g => { g.style.cursor = 'pointer'; g.addEventListener('mousedown', () => press(1)); g.addEventListener('mouseup', () => press(0)); g.addEventListener('mouseleave', () => press(0)); });
    }
    let m = null, gen = null, timer = null, running = false, speed = 1, okSince = 0, audio = null, osc = null;
    const pins = {};
    const hw = {
      pinMode(p, md) { (pins[p] = pins[p] || {}).mode = md; },
      write(p, v) { const s = (pins[p] = pins[p] || {}); s.v = v; s.pwm = null; },
      pwm(p, v) { const s = (pins[p] = pins[p] || {}); s.pwm = v; s.v = v > 0 ? 1 : 0; },
      read(p) { const b = (L.sim.inputs || []).find(i => i.type === 'button' && i.pin === p); const pull = (pins[p] || {}).mode === 2; if (b) return pull ? (inputs.button ? 0 : 1) : (inputs.button ? 1 : 0); return pull ? 1 : ((pins[p] || {}).v || 0); },
      analog(p) { const pn = typeof p === 'number' ? p : 0; const pot = (L.sim.inputs || []).find(i => i.type === 'pot' && (i.pin === 'A0' ? 14 : i.pin === 'A1' ? 15 : i.pin) === pn); if (pot) return Math.max(0, Math.min(1023, Math.round(inputs.pot + (Math.random() - 0.5) * 3))); const inp = (L.sim.inputs || []).find(i => i.type === 'light' && (i.pin === 'A0' ? 14 : i.pin) === pn);
        if (!inp) return Math.floor(Math.random() * 30); const R = 200000 * Math.pow(1 / 200, inputs.light / 100); const v = 1023 * 10000 / (10000 + R); return Math.max(0, Math.min(1023, Math.round(v + (Math.random() - 0.5) * 6))); },
      servo(p, ang) { const st = (pins[p] = pins[p] || {}); st.servo = ang; },
      tone(p, f, until) { const s = (pins[p] = pins[p] || {}); s.tone = f; s.until = until; },
      pulse(p) { const inp = (L.sim.inputs || []).find(i => i.type === 'distance' && i.pin === p); if (!inp) return 0; return Math.round(inputs.distance * 2 / 0.0343 * (1 + (Math.random() - 0.5) * 0.01)); },
      input(k) { return inputs[k]; },
      onSerial() {}
    };
    function render() {
      (L.sim.outputs || []).forEach(o => { const s = pins[o.pin] || {};
        if (o.kind === 'buzzer') { const on = s.tone > 0 && m && s.until > m.vt; const g = $(`[data-bz="${o.comp}"]`, svg); g && g.classList.toggle('on', !!on); sound(on ? s.tone : 0); return; }
        const g = $(`[data-led="${o.comp}"]`, svg); if (!g) return; const b = s.pwm != null ? s.pwm / 255 : (s.v ? 1 : 0); g.style.setProperty('--b', b.toFixed(3)); g.classList.toggle('on', b > 0); });
      (L.sim.outputs || []).filter(o => o.kind === 'servo').forEach(o => { const ang = (pins[o.pin] || {}).servo; const g = $(`[data-servo="${o.comp}"]`, svg); if (!g || ang == null) return;
        g.setAttribute('transform', `rotate(${ang - 90} ${g.dataset.cx} ${g.dataset.cy})`); const t = $(`[data-servo-angle="${o.comp}"]`, svg); if (t) t.textContent = ang + '°'; });
      $$('[data-pot]', svg).forEach(g => g.setAttribute('transform', `rotate(${((inputs.pot ?? 512) / 1023) * 270 - 135} ${g.dataset.cx} ${g.dataset.cy})`));
      $$('[data-sun]', svg).forEach(g => g.style.opacity = (inputs.light ?? 50) / 100);
      $$('[data-btn]', svg).forEach(g => g.classList.toggle('down', !!inputs.button));
      if (plotOn && m) drawPlot();
      if (ser && m) { const atBottom = ser.scrollTop + ser.clientHeight >= ser.scrollHeight - 30; ser.textContent = m.serial; if (atBottom) ser.scrollTop = ser.scrollHeight; }
      if (clock && m) clock.textContent = `${(m.vt / 1000).toFixed(1).replace('.', ',')} s`;
      if (full && running && m && m.vt > 3000 && !okSince) { okSince = 1; mark(L.slug, 'sim'); }
    }
    // ---- Biểu đồ Serial: vẽ các dòng toàn số, mỗi cột một đường ----
    const plotBox = root.querySelector('.plot'), plotSvg = root.querySelector('.plotsvg'); let plotOn = false;
    const PC = ['#e8913a', '#2b8fd9', '#1f9d6b', '#b42318', '#7a4f9a'];
    function drawPlot() {
      const rows = (m ? m.serial : '').split('\n').slice(-160).map(l => l.trim()).filter(l => l && /^[-+\d.,\s:A-Za-z_]*\d/.test(l))
        .map(l => l.split(/[\s,;]+/).map(t => t.includes(':') ? t.split(':').pop() : t).filter(t => t !== '').map(Number))
        .filter(r => r.length && r.length <= 5 && r.every(Number.isFinite)).slice(-100);
      if (!rows.length) { plotSvg.innerHTML = '<text x="300" y="98" text-anchor="middle" fill="#7a8a84" font-size="14">Chưa có dòng số nào. In số bằng Serial.println(giaTri);</text>'; return; }
      const n = Math.max(...rows.map(r => r.length)), all = rows.flat();
      let lo = Math.min(...all), hi = Math.max(...all); if (hi === lo) { hi += 1; lo -= 1; } const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
      const W = 600, H = 190, L0 = 46, X = i => L0 + (W - L0 - 8) * i / Math.max(1, rows.length - 1), Y = v => 8 + (H - 26) * (1 - (v - lo) / (hi - lo));
      let g = '';
      for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4, y = Y(v); g += `<path d="M${L0} ${y}H${W - 8}" stroke="#e2e8e5" stroke-width="1"/><text x="${L0 - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="#7a8a84">${(Math.abs(v) >= 100 ? Math.round(v) : +v.toFixed(1)).toLocaleString('vi-VN')}</text>`; }
      for (let c = 0; c < n; c++) g += `<polyline fill="none" stroke="${PC[c]}" stroke-width="2" stroke-linejoin="round" points="${rows.map((r, i) => r[c] != null ? `${X(i).toFixed(1)},${Y(r[c]).toFixed(1)}` : '').filter(Boolean).join(' ')}"/>`;
      g += rows.length ? `<g font-size="12" font-weight="600">${Array.from({ length: n }, (_, c) => `<text x="${L0 + 8 + c * 110}" y="${H - 4}" fill="${PC[c]}">● Cột ${c + 1}: ${rows[rows.length - 1][c] ?? ''}</text>`).join('')}</g>` : '';
      plotSvg.innerHTML = g;
    }
    root.querySelectorAll('[data-st]').forEach(b => b.addEventListener('click', () => {
      plotOn = b.dataset.st === 'plot';
      root.querySelectorAll('[data-st]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      if (plotBox) { plotBox.hidden = !plotOn; ser.hidden = plotOn; }
      if (plotOn) drawPlot();
    }));
    function sound(f) { const on = root.querySelector('.snd') && root.querySelector('.snd').checked;
      if (!on || !f) { if (osc) { osc.stop(); osc = null; } return; }
      try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (!osc) { osc = audio.createOscillator(); const g = audio.createGain(); g.gain.value = 0.04; osc.type = 'square'; osc.connect(g).connect(audio.destination); osc.start(); } osc.frequency.value = f; } catch {} }
    function pump() {
      if (!running) return; const t0 = performance.now();
      try {
        for (;;) { const r = gen.next(); if (r.done) { stop('Chương trình kết thúc.'); return; } const y = r.value;
          if (y.delay != null) { render(); timer = setTimeout(pump, Math.min(4000, y.delay / speed)); return; }
          if (performance.now() - t0 > 14) { render(); timer = setTimeout(pump, 0); return; } }
      } catch (e) { fail(e); }
    }
    function fail(e) { running = false; clearTimeout(timer); sound(0); const ln = e.line ? `Dòng ${e.line}: ` : ''; status.innerHTML = `<span class="errt">Lỗi. ${esc(ln + e.message)}</span>`; root.classList.remove('running');
      if (ta && e.line) { const lines = ta.value.split('\n'); const pos = lines.slice(0, e.line - 1).join('\n').length + (e.line > 1 ? 1 : 0); ta.focus(); ta.setSelectionRange(pos, pos + (lines[e.line - 1] || '').length); } }
    function start() {
      stop(); Object.keys(pins).forEach(k => delete pins[k]); okSince = 0;
      m = new ArduinoSim.Machine(hw);
      try { m.load(ta ? ta.value : L.code); } catch (e) { fail(e); return; }
      gen = m.main(); running = true; root.classList.add('running'); status.innerHTML = '<span class="okt">Đang chạy</span>'; pump();
    }
    function stop(msg) { running = false; clearTimeout(timer); sound(0); root.classList.remove('running'); if (status) status.textContent = msg || 'Đã dừng'; Object.keys(pins).forEach(k => { pins[k].v = 0; pins[k].pwm = null; pins[k].tone = 0; }); render(); }
    const on = (sel, fn) => { const el = root.querySelector(sel); el && el.addEventListener('click', fn); };
    on('.run', start); on('.stop', () => stop()); on('.clr', () => { if (m) { m.serial = ''; render(); } });
    on('.rst', () => { if (ta && confirm('Khôi phục code mẫu ban đầu? Các chỉnh sửa của bạn sẽ mất.')) { ta.value = L.code; store.set(codeKey, null); syncGutter(); } });
    on('.wokwi', async () => { try { await navigator.clipboard.writeText(ta ? ta.value : L.code); } catch {} window.open(L.board === 'esp32' ? 'https://wokwi.com/projects/new/esp32' : 'https://wokwi.com/projects/new/arduino-uno', '_blank', 'noopener'); const n = root.querySelector('.wnote'); if (n) n.hidden = false; });
    on('.velxio', async () => { try { await navigator.clipboard.writeText(ta ? ta.value : L.code); } catch {} window.open('https://velxio.dev', '_blank', 'noopener'); const n = root.querySelector('.vnote'); if (n) n.hidden = false; });
    // chế độ Khối lệnh (Blockly): nạp thư viện khi cần, mã sinh ra ghi thẳng vào ô code
    const modeBtns = [...root.querySelectorAll('[data-mode]')], bk = root.querySelector('.bk'), edw = root.querySelector('.edwrap');
    let blocks = null;
    const loadJS = src => new Promise((ok, err) => { if (document.querySelector(`script[data-src="${src}"]`)) return ok(); const el = document.createElement('script'); el.src = src; el.dataset.src = src; el.onload = ok; el.onerror = err; document.head.appendChild(el); });
    async function setMode(mode) {
      modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      if (!bk) return;
      bk.hidden = mode !== 'blocks'; edw.hidden = mode === 'blocks';
      store.set('lab:mode:' + L.slug, mode);
      if (mode === 'blocks' && !blocks) {
        bk.classList.add('loading');
        try {
          const v = (document.querySelector('script[src*="lab.js"]').src.split('?v=')[1] || '');
          for (const f of ['/blockly/blockly_compressed.js', '/blockly/vi.js', '/blocks.js']) await loadJS(f + '?v=' + v);
          blocks = LabBlocks.attach(bk.querySelector('.bkws'), L.slug, code => { ta.value = code; store.set(codeKey, code); syncGutter(); if (running) status.innerHTML = '<span class="warnt">Khối lệnh đã thay đổi. Bấm Chạy để chạy bản mới.</span>'; });
          root.classList.add('has-blocks');
        } catch (e) { bk.innerHTML = '<p class="note">Không tải được bộ khối lệnh. Kiểm tra kết nối mạng rồi tải lại trang.</p>'; }
        bk.classList.remove('loading');
      }
    }
    modeBtns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
    on('.bkreset', () => { if (blocks && confirm('Đưa khối lệnh về chương trình mẫu của bài?')) blocks.reset(); });
    if (full && store.get('lab:mode:' + L.slug, 'code') === 'blocks') setMode('blocks');
    const sp = root.querySelector('.speed'); sp && sp.addEventListener('change', () => { speed = +sp.value; });
    if (ta) {
      ta.addEventListener('input', () => { store.set(codeKey, ta.value); syncGutter(); if (running) status.innerHTML = '<span class="warnt">Code đã thay đổi. Bấm Chạy để chạy bản mới.</span>'; });
      ta.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('  ', s, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); } });
      ta.addEventListener('scroll', () => { const g = root.querySelector('.gutter'); if (g) g.scrollTop = ta.scrollTop; });
    }
    function syncGutter() { const g = root.querySelector('.gutter'); if (g && ta) g.textContent = ta.value.split('\n').map((_, i) => i + 1).join('\n'); }
    if (root.dataset.autorun != null) start();
    render();
    return { start, stop };
  }

  // ---------- trang chủ: mô phỏng mẫu chạy tự động ----------
  if (window.DEMO) setupSim($('#demo'), window.DEMO, false);

  // ---------- trang chủ: tiến độ trên thẻ bài học ----------
  $$('[data-lprog]').forEach(el => { const p = prog()[el.dataset.lprog] || {}; const n = ['wire', 'code', 'sim'].filter(k => p[k]).length + (p.real ? 1 : 0) + ((p.quiz ?? 0) >= 3 ? 1 : 0); el.style.setProperty('--p', n / 5); el.querySelector('span').textContent = n ? `${n}/5 chặng` : 'Chưa bắt đầu'; });

  // ---------- trang tiến độ ----------
  if (window.LESSONS_META) {
    const P = prog(), tb = $('#ptable tbody'); let tot = 0;
    const nameIn = $('#pname'); nameIn.value = store.get('lab:name', ''); nameIn.addEventListener('input', () => { store.set('lab:name', nameIn.value); $('#pname-print').textContent = nameIn.value || '....................................'; });
    $('#pname-print').textContent = nameIn.value || '....................................';
    tb.innerHTML = window.LESSONS_META.map(L => { const p = P[L.slug] || {}; const t = store.get('lab:test:' + L.slug, []);
      const n = ['wire', 'code', 'sim'].filter(k => p[k]).length + (p.real ? 1 : 0) + ((p.quiz ?? 0) >= 3 ? 1 : 0); tot += n;
      const ck = v => v ? '<span class="yes">✓</span>' : '<span class="no">–</span>';
      return `<tr><td><a href="/bai-hoc/${L.slug}">Bài ${L.num}. ${esc(L.name)}</a></td><td>${ck(p.wire)}</td><td>${ck(p.code)}</td><td>${ck(p.sim)}</td><td>${t.filter(Boolean).length}/${L.ntest}${p.real ? ' <span class="yes">✓</span>' : ''}</td><td>${p.quiz != null ? `${p.quiz}/${L.nquiz}` : '–'}</td><td><div class="bar"><i style="width:${n * 20}%"></i></div></td></tr>`; }).join('');
    const pct = Math.round(tot / (window.LESSONS_META.length * 5) * 100); $('#ptotal').textContent = pct + '%'; $('#pbar').style.width = pct + '%';
    $('#pdate').textContent = new Date().toLocaleDateString('vi-VN');
    $('#pprint').addEventListener('click', () => window.print());
    $('#preset').addEventListener('click', () => { if (confirm('Xóa toàn bộ tiến độ đã lưu trên trình duyệt này?')) { Object.keys(localStorage).filter(k => k.startsWith('lab:')).forEach(k => localStorage.removeItem(k)); location.reload(); } });
  }

  // ---------- kho dự án: lọc ----------
  const PL = window.PROJ;
  if (PL) {
    const LV = { th: 'Tiểu học', thcs: 'THCS', thpt: 'THPT' }; const st = { q: '', lv: 'all', subj: '', noe: false };
    const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
    const cards = $$('#grid .card');
    function apply() { let n = 0; PL.forEach((p, i) => { const ok = (st.lv === 'all' || p.level === st.lv) && (!st.subj || p.subj.includes(st.subj)) && (!st.noe || !p.elec) && (!st.q || norm(p.text).includes(norm(st.q))); cards[i].hidden = !ok; if (ok) n++; }); $('#nres').textContent = n; $('#empty').hidden = n > 0; }
    $('#q').addEventListener('input', e => { st.q = e.target.value; apply(); }); $('#subj').addEventListener('change', e => { st.subj = e.target.value; apply(); }); $('#noe').addEventListener('change', e => { st.noe = e.target.checked; apply(); });
    $$('#lv button').forEach(b => b.addEventListener('click', () => { st.lv = b.dataset.v; $$('#lv button').forEach(x => x.setAttribute('aria-pressed', x === b)); apply(); }));
  }

  // ---------- in tài liệu dự án ----------
  $$('[data-print]').forEach(b => b.addEventListener('click', () => { document.body.dataset.doc = b.dataset.print; window.print(); }));
  window.addEventListener('afterprint', () => { delete document.body.dataset.doc; });
})();

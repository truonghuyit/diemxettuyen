(() => {
  const dg = document.getElementById('dg'), bar = document.getElementById('bar'), lbl = document.getElementById('lbl'), endAt = document.getElementById('endat');
  const go = document.getElementById('go'), stage = document.getElementById('stage'), title0 = document.title;
  const custom = document.getElementById('min'), nameI = document.getElementById('name'), sndI = document.getElementById('snd');
  let total = 15 * 60 * 1000, left = total, t0 = 0, timer = 0, running = false, lock = null;
  const fmt = ms => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(ss).padStart(2, '0'); };
  const hhmm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  function paint() {
    dg.textContent = fmt(Math.max(0, left));
    const warnAt = Math.min(5 * 60 * 1000, total * 0.2);
    dg.className = 'digits' + (left <= 0 ? ' end' : left <= warnAt ? ' warn' : '');
    bar.style.width = (100 * (1 - left / total)).toFixed(2) + '%';
    lbl.textContent = left <= 0 ? 'Hết giờ! Dừng bút.' : nameI.value.trim();
    document.title = running ? fmt(left) + ' · ' + title0 : title0;
  }
  let warned = false;
  function tick() {
    left = total - (performance.now() - t0);
    const warnAt = Math.min(5 * 60 * 1000, total * 0.2);
    if (!warned && left <= warnAt && total > 2 * 60 * 1000) { warned = true; if (sndI.checked) LOP.beep(660, 250); }
    if (left <= 0) { stop(); left = 0; paint(); if (sndI.checked) [0, 450, 900].forEach(d => setTimeout(() => LOP.beep(880, 350, 0.25), d)); go.textContent = 'Bắt đầu'; return; }
    paint();
  }
  async function wake(on) { try { if (on && 'wakeLock' in navigator) lock = await navigator.wakeLock.request('screen'); else if (lock) { await lock.release(); lock = null; } } catch (e) {} }
  function start() {
    if (left <= 0) left = total;
    t0 = performance.now() - (total - left); running = true; timer = setInterval(tick, 200);
    go.textContent = 'Tạm dừng'; endAt.textContent = 'Kết thúc lúc ' + hhmm(new Date(Date.now() + left)); wake(true); tick();
  }
  function stop() { clearInterval(timer); running = false; go.textContent = 'Tiếp tục'; endAt.textContent = ''; wake(false); paint(); }
  function set(min) { stop(); total = Math.max(1, min) * 60 * 1000; left = total; warned = false; go.textContent = 'Bắt đầu'; paint(); document.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === min)); }
  go.onclick = () => running ? stop() : start();
  document.getElementById('reset').onclick = () => set(total / 60000);
  document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { set(+b.dataset.m); const n = b.dataset.n; if (n) nameI.value = n; paint(); });
  document.getElementById('setc').onclick = () => set(Math.min(300, Math.max(1, parseInt(custom.value, 10) || 1)));
  document.getElementById('fs').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else stage.requestFullscreen && stage.requestFullscreen().catch(() => {}); };
  nameI.oninput = paint;
  document.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.querySelector('dialog[open]')) return;
    if (e.code === 'Space') { e.preventDefault(); go.click(); } else if (e.key === 'f' || e.key === 'F') document.getElementById('fs').click();
  });
  document.addEventListener('visibilitychange', () => { if (running && document.visibilityState === 'visible') wake(true); });
  set(15);
})();

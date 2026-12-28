(() => {
  const P = 'LOP1|';
  const cards = document.getElementById('cards'), tabs = document.querySelectorAll('.tabs button');
  const vid = document.getElementById('vid'), msg = document.getElementById('msg'), flash = document.getElementById('flash');
  const att = document.getElementById('att'), stat = document.getElementById('stat'), dateI = document.getElementById('date');
  const camBtn = document.getElementById('cam');
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  dateI.value = today();
  let present = {}, stream = null, raf = 0, detector = null, lastCode = '', lastAt = 0;
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });

  // ---- thẻ QR ----
  function qrImg(text) { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createDataURL(5, 2); }
  function renderCards() {
    const c = LOP.cur();
    if (!c.students.length) { cards.innerHTML = '<p class="empty">Lớp chưa có học sinh. Bấm “Sửa danh sách” để nhập.</p>'; return; }
    cards.innerHTML = '<div class="qrcards">' + c.students.map((n, i) => `<div class="qrcard"><img src="${qrImg(P + LOP.sid(n))}" alt="Mã QR của ${LOP.esc(n)}" width="140" height="140"><b>${LOP.esc(n)}</b><small>${LOP.esc(c.name)} · số ${i + 1}</small></div>`).join('') + '</div>';
  }

  // ---- điểm danh ----
  const key = () => 'att-' + dateI.value;
  function loadAtt() { present = LOP.data(key(), {}); renderAtt(); }
  function saveAtt() { LOP.saveData(key(), present); }
  function renderAtt() {
    const st = LOP.cur().students, ok = st.filter(n => present[n]).length;
    stat.innerHTML = `<span class="ok">Có mặt: ${ok}</span><span class="no">Vắng: ${st.length - ok}</span><span>Sĩ số: ${st.length}</span>`;
    att.innerHTML = st.map((n, i) => `<li class="${present[n] ? 'ok' : ''}"><input type="checkbox" data-i="${i}" ${present[n] ? 'checked' : ''} aria-label="${LOP.esc(n)} có mặt"><span>${LOP.esc(n)}</span>${present[n] ? `<time>${present[n]}</time>` : ''}</li>`).join('') || '<li>Chưa có danh sách lớp.</li>';
  }
  att.addEventListener('change', e => {
    const n = LOP.cur().students[+e.target.dataset.i]; if (n == null) return;
    if (e.target.checked) present[n] = hm() + ' (tay)'; else delete present[n];
    saveAtt(); renderAtt();
  });
  const hm = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  function hit(code) {
    const now = Date.now();
    if (code === lastCode && now - lastAt < 2500) return; lastCode = code; lastAt = now;
    if (!code.startsWith(P)) return show('Mã này không phải thẻ điểm danh', false);
    const n = LOP.cur().students.find(s => LOP.sid(s) === code.slice(P.length));
    if (!n) return show('Thẻ không thuộc lớp ' + LOP.cur().name, false);
    if (present[n]) return show(n + ' đã điểm danh lúc ' + present[n], true);
    present[n] = hm(); saveAtt(); renderAtt(); LOP.beep(1046, 150); show('✓ ' + n, true);
  }
  let ft = 0;
  function show(t, ok) { flash.textContent = t; flash.style.background = ok ? 'rgba(18,122,74,.92)' : 'rgba(224,49,43,.92)'; flash.classList.add('on'); clearTimeout(ft); ft = setTimeout(() => flash.classList.remove('on'), 1800); if (!ok) LOP.beep(220, 200); }

  async function scan() {
    if (!stream) return;
    if (vid.readyState >= 2) {
      try {
        if (detector) { const r = await detector.detect(vid); if (r[0]) hit(r[0].rawValue); }
        else {
          const w = 480, h = Math.round(w * vid.videoHeight / vid.videoWidth) || 360; cv.width = w; cv.height = h;
          cx.drawImage(vid, 0, 0, w, h); const r = jsQR(cx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' }); if (r) hit(r.data);
        }
      } catch (e) {}
    }
    raf = setTimeout(scan, 150);
  }
  async function startCam() {
    if (stream) return stopCam();
    msg.textContent = 'Đang mở camera…'; msg.hidden = false;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
      vid.srcObject = stream; await vid.play(); msg.hidden = true; camBtn.textContent = 'Tắt camera';
      try { if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) detector = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { detector = null; }
      scan();
    } catch (e) { stream = null; msg.hidden = false; msg.textContent = 'Không mở được camera. Hãy cho phép trang dùng camera trong cài đặt trình duyệt, hoặc điểm danh bằng cách đánh dấu trong danh sách.'; }
  }
  function stopCam() { clearTimeout(raf); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; vid.srcObject = null; camBtn.textContent = 'Bật camera'; msg.hidden = false; msg.textContent = 'Bấm “Bật camera” rồi đưa thẻ QR của học sinh vào khung hình.'; }
  camBtn.onclick = startCam;
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopCam(); });

  tabs.forEach(b => b.onclick = () => {
    tabs.forEach(x => x.setAttribute('aria-pressed', x === b));
    document.getElementById('p-cards').hidden = b.dataset.t !== 'cards'; document.getElementById('p-scan').hidden = b.dataset.t !== 'scan';
    if (b.dataset.t !== 'scan') stopCam();
  });
  dateI.onchange = loadAtt;
  document.getElementById('pr').onclick = () => print();
  document.getElementById('cpa').onclick = e => { const st = LOP.cur().students, ab = st.filter(n => !present[n]); LOP.copy(`Điểm danh ${LOP.cur().name} ngày ${dateI.value.split('-').reverse().join('/')}: có mặt ${st.length - ab.length}/${st.length}.\nVắng (${ab.length}): ${ab.join(', ') || 'không'}`, e.currentTarget); };
  document.getElementById('clr').onclick = () => { if (!confirm('Xóa kết quả điểm danh của ngày này?')) return; present = {}; saveAtt(); renderAtt(); };
  LOP.onChange(() => { renderCards(); loadAtt(); });
  renderCards(); loadAtt();
})();

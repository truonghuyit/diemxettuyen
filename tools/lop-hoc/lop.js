// Phần dùng chung: danh sách lớp lưu trong trình duyệt, thanh chọn lớp, tiện ích nhỏ.
const LOP = (() => {
  const KEY = 'lop-v1';
  const mem = {};
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return k in mem ? mem[k] : d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { mem[k] = v; } }
  };
  const SAMPLE = ['Nguyễn Minh Anh', 'Trần Gia Bảo', 'Lê Ngọc Châu', 'Phạm Đức Duy', 'Hoàng Thu Hà', 'Vũ Quang Huy', 'Đặng Khánh Linh', 'Bùi Hoàng Long', 'Đỗ Bảo Ngọc', 'Ngô Thành Nam', 'Dương Mai Phương', 'Lý Minh Quân', 'Phan Thảo Vy', 'Trịnh Tuấn Kiệt', 'Hồ Thanh Trúc', 'Mai Gia Hân'];
  let db = store.get(KEY, null);
  if (!db || !Array.isArray(db.list) || !db.list.length) {
    db = { cur: 'mau', list: [{ id: 'mau', name: 'Lớp mẫu', students: SAMPLE, sample: true }] };
  }
  const save = () => store.set(KEY, db);
  const cur = () => db.list.find(c => c.id === db.cur) || db.list[0];
  const listeners = [];
  const changed = () => { save(); listeners.forEach(f => f(cur())); renderBar(); };

  const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clean = text => text.split(/\r?\n/).map(s => s.replace(/^\s*\d+[.)\-\s]+/, '').replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 200);
  // mã ổn định cho từng học sinh (dùng cho thẻ QR)
  const sid = name => { let h = 0x811c9dc5; for (const ch of name.normalize('NFC').toLowerCase()) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
  let actx;
  const beep = (f = 880, ms = 160, vol = 0.15) => {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = f; g.gain.value = vol; o.connect(g); g.connect(actx.destination);
      o.start(); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + ms / 1000); o.stop(actx.currentTime + ms / 1000 + 0.02);
    } catch (e) {}
  };
  const copy = async (text, btn) => {
    try { await navigator.clipboard.writeText(text); } catch (e) {
      const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); try { document.execCommand('copy'); } catch (_) {} t.remove();
    }
    if (btn) { const o = btn.textContent; btn.textContent = 'Đã chép'; setTimeout(() => btn.textContent = o, 1400); }
  };

  // ---- thanh chọn lớp + hộp thoại sửa danh sách ----
  let bar, dlg;
  function renderBar() {
    if (!bar) return;
    const c = cur();
    bar.innerHTML = `<label for="cls">Lớp</label><select id="cls">${db.list.map(x => `<option value="${esc(x.id)}"${x.id === c.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
<span class="n">${c.students.length} học sinh${c.sample ? ' (danh sách mẫu)' : ''}</span>
<button type="button" class="btn sm" data-a="edit">Sửa danh sách</button>
<button type="button" class="btn sm ghost" data-a="new">+ Thêm lớp</button>`;
    bar.querySelector('#cls').onchange = e => { db.cur = e.target.value; changed(); };
    bar.querySelector('[data-a=edit]').onclick = () => openDlg(false);
    bar.querySelector('[data-a=new]').onclick = () => openDlg(true);
  }
  function openDlg(isNew) {
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.innerHTML = `<form method="dialog"><h2></h2>
<label class="note" for="dn">Tên lớp</label><input type="text" id="dn" maxlength="40" required>
<label class="note" for="dt">Mỗi dòng một học sinh. Có thể dán từ Excel hoặc sổ điểm.</label>
<textarea id="dt" spellcheck="false"></textarea>
<p class="note">Danh sách chỉ lưu trên trình duyệt của bạn, không gửi lên máy chủ.</p>
<div class="row"><button type="button" class="btn ghost" data-a="del">Xóa lớp này</button><button value="cancel" class="btn" formnovalidate>Hủy</button><button value="ok" class="btn pri">Lưu</button></div></form>`;
      document.body.append(dlg);
      dlg.addEventListener('close', () => {
        if (dlg.returnValue !== 'ok') return;
        const name = dlg.querySelector('#dn').value.trim() || 'Lớp mới', students = clean(dlg.querySelector('#dt').value);
        if (dlg.dataset.new === '1') { const id = 'c' + Date.now().toString(36); db.list.push({ id, name, students }); db.cur = id; }
        else { const c = cur(); c.name = name; c.students = students; delete c.sample; }
        db.list = db.list.filter(c => !(c.sample && db.list.length > 1 && c.id !== db.cur));
        changed();
      });
      dlg.querySelector('[data-a=del]').onclick = () => {
        if (db.list.length < 2) { dlg.querySelector('#dt').value = ''; return; }
        if (!confirm('Xóa lớp "' + cur().name + '" khỏi trình duyệt này?')) return;
        db.list = db.list.filter(c => c.id !== db.cur); db.cur = db.list[0].id; dlg.close(); changed();
      };
    }
    const c = cur();
    dlg.dataset.new = isNew ? '1' : '0';
    dlg.querySelector('h2').textContent = isNew ? 'Thêm lớp mới' : 'Sửa danh sách lớp';
    dlg.querySelector('#dn').value = isNew ? '' : c.name;
    dlg.querySelector('#dt').value = isNew ? '' : (c.sample ? '' : c.students.join('\n'));
    dlg.querySelector('#dt').placeholder = SAMPLE.slice(0, 4).join('\n');
    dlg.querySelector('[data-a=del]').hidden = isNew;
    dlg.showModal();
  }
  document.addEventListener('DOMContentLoaded', () => { bar = document.querySelector('.classbar'); renderBar(); });

  return {
    cur, rnd, shuffle, esc, sid, beep, copy, store,
    onChange: f => listeners.push(f),
    data: (key, d) => store.get('lop-' + key + '-' + cur().id, d),
    saveData: (key, v) => store.set('lop-' + key + '-' + cur().id, v),
    openList: () => openDlg(false)
  };
})();

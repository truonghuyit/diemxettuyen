(() => {
  const out = document.getElementById('out'), perI = document.getElementById('per'), wkI = document.getElementById('wk'), startI = document.getElementById('start'), mix = document.getElementById('mix');
  const DAYS = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  let rows = [];
  const monday = d => { const x = new Date(d); x.setHours(12, 0, 0, 0); const k = (x.getDay() + 6) % 7; x.setDate(x.getDate() - k); return x; };
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const dm = d => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
  if (!startI.value) { const n = new Date(); n.setDate(n.getDate() + 7); startI.value = iso(monday(n)); }
  function make() {
    const st = mix.checked ? LOP.shuffle(LOP.cur().students) : LOP.cur().students.slice();
    if (!st.length) { rows = []; return render(); }
    const days = [...document.querySelectorAll('input[name=day]:checked')].map(c => +c.value);
    if (!days.length) { out.innerHTML = '<p class="empty">Chọn ít nhất một ngày trong tuần.</p>'; return; }
    const per = Math.max(1, Math.min(10, parseInt(perI.value, 10) || 1)), wk = Math.max(1, Math.min(20, parseInt(wkI.value, 10) || 1));
    const m0 = monday(startI.value ? startI.value + 'T12:00' : new Date());
    let p = 0; rows = [];
    for (let w = 0; w < wk; w++) for (const d of days) {
      const date = new Date(m0); date.setDate(m0.getDate() + w * 7 + d);
      const ppl = []; for (let i = 0; i < Math.min(per, st.length); i++) { ppl.push(st[p % st.length]); p++; }
      rows.push([w + 1, DAYS[d] + ' ' + dm(date), ppl]);
    }
    LOP.saveData('duty', { rows, per, wk, start: startI.value, days, mix: mix.checked });
    render();
  }
  function render() {
    if (!rows.length) { out.innerHTML = `<p class="empty">${LOP.cur().students.length ? 'Chọn ngày và bấm “Tạo lịch trực nhật”.' : 'Lớp chưa có học sinh. Bấm “Sửa danh sách” để nhập.'}</p>`; return; }
    out.innerHTML = `<div class="tbl"><table><thead><tr><th>Tuần</th><th>Ngày</th><th>Trực nhật</th></tr></thead><tbody>${rows.map(([w, d, p], i) => `<tr${i && rows[i - 1][0] !== w ? ' style="border-top:2px solid var(--ink)"' : ''}><td>${w}</td><td>${d}</td><td>${p.map(LOP.esc).join(', ')}</td></tr>`).join('')}</tbody></table></div>`;
  }
  document.getElementById('go').onclick = make;
  document.getElementById('cp').onclick = e => rows.length && LOP.copy(rows.map(([w, d, p]) => `Tuần ${w} – ${d}: ${p.join(', ')}`).join('\n'), e.currentTarget);
  document.getElementById('pr').onclick = () => print();
  function load() {
    const d = LOP.data('duty', null); rows = d ? d.rows : [];
    if (d) { perI.value = d.per; wkI.value = d.wk; if (d.start) startI.value = d.start; mix.checked = !!d.mix; document.querySelectorAll('input[name=day]').forEach(c => c.checked = d.days.includes(+c.value)); }
    render();
  }
  LOP.onChange(load); load();
})();

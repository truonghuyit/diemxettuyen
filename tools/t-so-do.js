(() => {
  const out = document.getElementById('out'), rowsI = document.getElementById('rows'), colsI = document.getElementById('cols'), perI = document.getElementById('per'), warn = document.getElementById('warn');
  let L = null, sel = -1;
  const val = (el, lo, hi) => Math.max(lo, Math.min(hi, parseInt(el.value, 10) || lo));
  function fill(names) {
    const rows = val(rowsI, 1, 12), cols = val(colsI, 1, 8), per = val(perI, 1, 4), total = rows * cols * per;
    const seats = Array.from({ length: total }, (_, i) => names[i] || '');
    L = { rows, cols, per, seats }; sel = -1; save(); render();
    const n = LOP.cur().students.length;
    warn.textContent = n > total ? `Chỉ có ${total} chỗ cho ${n} học sinh: ${n - total} bạn chưa có chỗ. Hãy thêm bàn.` : '';
  }
  const save = () => LOP.saveData('seats', L);
  function render() {
    if (!L) { out.innerHTML = `<p class="empty">${LOP.cur().students.length ? 'Bấm “Xếp ngẫu nhiên” hoặc “Xếp theo danh sách”.' : 'Lớp chưa có học sinh. Bấm “Sửa danh sách” để nhập.'}</p>`; return; }
    const { rows, cols, per, seats } = L;
    let h = `<div class="board">Bảng · bàn giáo viên</div><div class="seats" style="grid-template-columns:repeat(${cols},auto)">`;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      h += '<div class="desk">';
      for (let s = 0; s < per; s++) {
        const i = (r * cols + c) * per + s, n = seats[i];
        h += `<button type="button" class="seat${n ? '' : ' empty-s'}${i === sel ? ' sel' : ''}" data-i="${i}" aria-label="Chỗ ${i + 1}: ${n ? LOP.esc(n) : 'trống'}">${n ? LOP.esc(n) : 'trống'}</button>`;
      }
      h += '</div>';
    }
    out.innerHTML = h + '</div><p class="note noprint">Bấm vào hai chỗ để đổi chỗ cho nhau.</p>';
  }
  out.addEventListener('click', e => {
    const b = e.target.closest('.seat'); if (!b) return;
    const i = +b.dataset.i;
    if (sel < 0) sel = i; else if (sel === i) sel = -1; else { [L.seats[sel], L.seats[i]] = [L.seats[i], L.seats[sel]]; sel = -1; save(); }
    render();
  });
  document.getElementById('rand').onclick = () => fill(LOP.shuffle(LOP.cur().students));
  document.getElementById('list').onclick = () => fill(LOP.cur().students);
  document.getElementById('pr').onclick = () => print();
  function load() {
    L = LOP.data('seats', null); sel = -1; warn.textContent = '';
    if (L) { rowsI.value = L.rows; colsI.value = L.cols; perI.value = L.per; }
    render();
  }
  LOP.onChange(load); load();
})();

(() => {
  const out = document.getElementById('out'), now = document.getElementById('now'), hide = document.getElementById('hide'), gk = document.getElementById('gk');
  const next = document.getElementById('next');
  let order = [], shown = 0;
  const kind = () => document.querySelector('input[name=kind]:checked').value;
  function items() {
    if (kind() === 'g') { const k = Math.max(2, Math.min(40, parseInt(gk.value, 10) || 2)); return Array.from({ length: k }, (_, i) => 'Nhóm ' + (i + 1)); }
    return LOP.cur().students;
  }
  function draw() {
    const it = items(); if (!it.length) return;
    order = LOP.shuffle(it); shown = hide.checked ? 0 : order.length;
    LOP.saveData('draw', { order, shown }); render();
    if (hide.checked) step();
  }
  function step() { if (shown < order.length) { shown++; LOP.saveData('draw', { order, shown }); LOP.beep(880, 120); render(); } }
  function render() {
    next.hidden = !(hide.checked && order.length && shown < order.length);
    if (!order.length) { now.innerHTML = ''; out.innerHTML = `<p class="empty">Bấm “Bốc thăm” để xếp thứ tự ngẫu nhiên.</p>`; return; }
    const cur = hide.checked ? shown - 1 : -1;
    now.innerHTML = hide.checked && shown ? `<small>Lượt ${shown}/${order.length}</small><strong>${LOP.esc(order[shown - 1])}</strong>` : '';
    out.innerHTML = '<ol class="order">' + order.map((n, i) => `<li class="${i >= shown ? 'hide' : ''}${i === cur ? ' now' : ''}"><b>${i + 1}</b><span>${i >= shown ? 'Chưa mở' : LOP.esc(n)}</span></li>`).join('') + '</ol>';
  }
  document.getElementById('go').onclick = draw;
  next.onclick = step;
  hide.onchange = () => { shown = hide.checked ? Math.min(shown, order.length) : order.length; render(); };
  document.getElementById('cp').onclick = e => order.length && LOP.copy(order.map((n, i) => `${i + 1}. ${n}`).join('\n'), e.currentTarget);
  document.getElementById('pr').onclick = () => print();
  document.addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'ArrowRight') && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName) && !document.querySelector('dialog[open]') && !next.hidden) { e.preventDefault(); step(); } });
  function load() { const d = LOP.data('draw', null); order = d ? d.order : []; shown = d ? d.shown : 0; render(); }
  LOP.onChange(load); load();
})();

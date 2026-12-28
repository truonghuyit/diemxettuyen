{
  const q = document.getElementById('q'), out = document.getElementById('qn');
  if (q) {
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
    const rooms = [...document.querySelectorAll('.room')];
    const items = rooms.flatMap(r => [...r.querySelectorAll('li')].map(li => ({ r, li, t: norm(li.querySelector('a').dataset.q || li.textContent) })));
    const run = () => {
      const words = norm(q.value.trim()).split(/\s+/).filter(Boolean);
      let n = 0;
      for (const it of items) { const ok = words.every(w => it.t.includes(w)); it.li.hidden = !ok; if (ok) n++; }
      for (const r of rooms) r.hidden = words.length > 0 && !r.querySelector('li:not([hidden])');
      out.textContent = words.length ? (n ? `${n} công cụ khớp` : 'Không có công cụ nào khớp. Thử từ khác, ví dụ "mol" hoặc "nhóm".') : '';
    };
    q.addEventListener('input', run);
  }
}

(() => {
  const out = document.getElementById('out'), num = document.getElementById('num'), lead = document.getElementById('lead');
  const modeEls = document.querySelectorAll('input[name=mode]'), unit = document.getElementById('unit');
  let groups = [];
  const mode = () => document.querySelector('input[name=mode]:checked').value;
  modeEls.forEach(r => r.onchange = () => { unit.textContent = mode() === 'k' ? 'nhóm' : 'người mỗi nhóm'; });

  function make() {
    const st = LOP.shuffle(LOP.cur().students), n = st.length;
    if (!n) { groups = []; return render(); }
    let v = Math.max(1, Math.min(n, parseInt(num.value, 10) || 1));
    const k = mode() === 'k' ? v : Math.ceil(n / v);
    groups = Array.from({ length: k }, () => []);
    st.forEach((s, i) => groups[i % k].push(s));
    LOP.saveData('groups', { groups, lead: lead.checked });
    render();
  }
  function render() {
    if (!groups.length) { out.innerHTML = `<p class="empty">${LOP.cur().students.length ? 'Bấm “Chia nhóm” để bắt đầu.' : 'Lớp chưa có học sinh. Bấm “Sửa danh sách” để nhập.'}</p>`; return; }
    out.innerHTML = `<div class="groups">${groups.map((g, i) => `<div class="group"><h3>Nhóm ${i + 1}</h3><ol>${g.map((s, j) => `<li>${LOP.esc(s)}${j === 0 && lead.checked ? '<span class="tag">Nhóm trưởng</span>' : ''}</li>`).join('')}</ol><small class="note">${g.length} người</small></div>`).join('')}</div>`;
  }
  const text = () => groups.map((g, i) => `Nhóm ${i + 1}: ` + g.map((s, j) => s + (j === 0 && lead.checked ? ' (nhóm trưởng)' : '')).join(', ')).join('\n');
  document.getElementById('go').onclick = make;
  lead.onchange = () => { render(); if (groups.length) LOP.saveData('groups', { groups, lead: lead.checked }); };
  document.getElementById('cp').onclick = e => groups.length && LOP.copy(text(), e.currentTarget);
  document.getElementById('pr').onclick = () => print();
  function load() { const d = LOP.data('groups', null); groups = d && d.groups ? d.groups : []; if (d) lead.checked = !!d.lead; render(); }
  LOP.onChange(load); load();
})();

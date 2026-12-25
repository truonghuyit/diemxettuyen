(() => {
  const key = document.body.dataset.tool;
  const stations = key === 'xoay-tram';
  const byId = id => document.getElementById(id);
  const input = byId('items'), out = byId('out');
  let turn, result;
  function render() {
    const items = input.value.split(/\n/).map(s => s.trim()).filter(Boolean);
    const roster = LOP.cur().students;
    const saved = LOP.data('groups', {}).groups;
    const same = saved && JSON.stringify(saved.flat().sort()) === JSON.stringify([...roster].sort());
    const groups = same ? saved : [roster];
    LOP.saveData(key, {items: input.value, turn});
    const invalid = !roster.length || !items.length || items.length > 20;
    for (const id of ['next','first','copy','print']) byId(id).disabled = invalid;
    if (invalid) {
      out.textContent = roster.length ? 'Nhập từ 1 đến 20 mục.' : 'Hãy thêm học sinh vào danh sách lớp.';
      return;
    }
    const cycle = stations ? Math.max(items.length, groups.length) : items.length;
    const heading = LOP.cur().name + ' · Lượt ' + (turn % cycle + 1) + ' / ' + cycle;
    const lines = groups.map((members,i) => {
      const title = 'Nhóm ' + (i+1);
      if (stations) {
        const j = (i+turn) % cycle;
        return [title + ' · ' + (j < items.length ? 'Trạm '+(j+1)+' – '+items[j] : 'Nghỉ chờ'), members.join(', ')];
      }
      return [title, ...members.map((s,j) => s+' – '+items[(j+turn)%cycle])];
    });
    result = [heading, ...lines.map(row => row.join('\n'))].join('\n\n');
    out.innerHTML = '<h2>'+LOP.esc(heading)+'</h2><div class="groups">'+lines.map(([title,...rows]) =>
      '<div class="group"><h3>'+LOP.esc(title)+'</h3><ol>'+rows.map(s => '<li>'+LOP.esc(s)+'</li>').join('')+'</ol></div>').join('')+'</div>';
  }
  function load() {
    const data = LOP.data(key, {});
    input.value = data.items ?? input.defaultValue;
    turn = data.turn || 0;
    render();
  }
  input.oninput = byId('first').onclick = () => { turn = 0; render(); };
  byId('next').onclick = () => { turn++; render(); };
  byId('copy').onclick = e => LOP.copy(result,e.currentTarget);
  byId('print').onclick = () => window.print();
  LOP.onChange(load);
  load();
})();

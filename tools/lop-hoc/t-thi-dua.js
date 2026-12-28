(() => {
  const out = document.getElementById('out'), logEl = document.getElementById('log'), why = document.getElementById('why');
  let S;
  const def = () => ({ teams: [1, 2, 3, 4].map(i => ({ n: 'Tổ ' + i, p: 0 })), log: [] });
  const save = () => LOP.saveData('score', S);
  const t = () => { const d = new Date(); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  function render() {
    const ranks = S.teams.map(x => x.p).sort((a, b) => b - a);
    const max = ranks[0];
    out.innerHTML = S.teams.map((x, i) => {
      const r = ranks.indexOf(x.p) + 1;
      return `<div class="team${x.p === max && max > 0 ? ' top1' : ''}">${max > 0 ? `<span class="rank" title="Hạng">#${r}</span>` : ''}
<input value="${LOP.esc(x.n)}" data-i="${i}" aria-label="Tên tổ ${i + 1}" maxlength="24">
<div class="pts" aria-live="polite">${x.p}</div>
<div class="row"><button class="btn sm" data-i="${i}" data-d="-1">−1</button><button class="btn sm pri" data-i="${i}" data-d="1">+1</button><button class="btn sm" data-i="${i}" data-d="2">+2</button><button class="btn sm" data-i="${i}" data-d="5">+5</button></div></div>`;
    }).join('');
    logEl.innerHTML = S.log.slice(-60).reverse().map(l => `<li>${LOP.esc(l)}</li>`).join('') || '<li>Chưa có thay đổi nào.</li>';
  }
  out.addEventListener('click', e => {
    const b = e.target.closest('button[data-d]'); if (!b) return;
    const x = S.teams[+b.dataset.i], d = +b.dataset.d;
    x.p += d; const r = why.value.trim();
    S.log.push(`${t()} · ${x.n} ${d > 0 ? '+' : ''}${d}${r ? ' · ' + r : ''}`); if (S.log.length > 500) S.log = S.log.slice(-500);
    LOP.beep(d > 0 ? 990 : 330, 120); save(); render();
  });
  out.addEventListener('change', e => { const i = e.target.dataset.i; if (i == null) return; S.teams[+i].n = e.target.value.trim() || 'Tổ ' + (+i + 1); save(); render(); });
  document.getElementById('add').onclick = () => { if (S.teams.length >= 12) return; S.teams.push({ n: 'Tổ ' + (S.teams.length + 1), p: 0 }); save(); render(); };
  document.getElementById('del').onclick = () => { if (S.teams.length <= 2) return; const x = S.teams[S.teams.length - 1]; if (x.p && !confirm('Bỏ ' + x.n + ' (đang có ' + x.p + ' điểm)?')) return; S.teams.pop(); save(); render(); };
  document.getElementById('reset').onclick = () => { if (!confirm('Đưa điểm tất cả các tổ về 0 để bắt đầu đợt mới? Tên tổ được giữ lại.')) return; S.teams.forEach(x => x.p = 0); S.log.push(t() + ' · Bắt đầu đợt thi đua mới'); save(); render(); };
  document.getElementById('cp').onclick = e => LOP.copy([...S.teams].sort((a, b) => b.p - a.p).map((x, i) => `${i + 1}. ${x.n}: ${x.p} điểm`).join('\n'), e.currentTarget);
  document.getElementById('fs').onclick = () => { const st = document.getElementById('stage'); if (document.fullscreenElement) document.exitFullscreen(); else st.requestFullscreen && st.requestFullscreen().catch(() => {}); };
  function load() { S = LOP.data('score', null) || def(); render(); }
  LOP.onChange(load); load();
})();

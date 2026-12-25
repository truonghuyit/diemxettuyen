// PrintKit: bộ máy dựng trang in (đơn vị mm), xem trước, lưu thiết lập, logo, danh sách.
const PK = (() => {
  const SIZES = { A4: [210, 297], A5: [148, 210], B5: [176, 250], A3: [297, 420], Letter: [216, 279] };
  const tool = document.body.dataset.tool;
  const KEY = 'pk-' + tool;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const panel = () => document.querySelector('.panel');
  // đọc mọi ô có name trong bảng điều khiển
  function values() {
    const o = {};
    panel().querySelectorAll('[name]').forEach(el => { if (el.type === 'file') return; if (el.type === 'checkbox') o[el.name] = el.checked; else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; } else o[el.name] = el.value; });
    return o;
  }
  function restore() {
    const v = store.get(KEY, null); if (!v) return;
    panel().querySelectorAll('[name]').forEach(el => { if (!(el.name in v) || el.type === 'file') return; if (el.type === 'checkbox') el.checked = !!v[el.name]; else if (el.type === 'radio') el.checked = el.value === v[el.name]; else el.value = v[el.name]; });
  }
  let logo = store.get(KEY + '-logo', '');
  function bindLogo(rerender) {
    const f = panel().querySelector('input[type=file][data-logo]'); if (!f) return;
    const clr = panel().querySelector('[data-clear-logo]');
    f.addEventListener('change', () => {
      const file = f.files[0]; if (!file) return;
      if (!/^image\//.test(file.type)) return alert('Hãy chọn tệp ảnh (PNG, JPG, SVG).');
      const r = new FileReader();
      r.onload = () => { const img = new Image(); img.onload = () => { // thu nhỏ để lưu được trong trình duyệt
        const max = 600, k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); logo = c.toDataURL('image/png'); store.set(KEY + '-logo', logo); rerender(); }; img.src = r.result; };
      r.readAsDataURL(file);
    });
    clr && clr.addEventListener('click', () => { logo = ''; f.value = ''; store.set(KEY + '-logo', ''); rerender(); });
  }
  // danh sách dán từ Excel: mỗi dòng một mục, cột cách nhau bởi Tab, | hoặc ;
  const list = t => String(t || '').split(/\r?\n/).map(s => s.replace(/^\s*\d+[.)]\s+/, '').trim()).filter(Boolean).map(s => s.split(/\t|\s*\|\s*|\s*;\s*/).map(x => x.trim()));
  function setPage(size, orient) {
    let [w, h] = SIZES[size] || SIZES.A4; if (orient === 'landscape') [w, h] = [h, w];
    let st = document.getElementById('pk-page'); if (!st) { st = document.createElement('style'); st.id = 'pk-page'; document.head.append(st); }
    st.textContent = `@page{size:${w}mm ${h}mm;margin:0}`;
    return [w, h];
  }
  const sheet = (w, h, inner, extra = '') => `<div class="sheet" style="width:${w}mm;height:${h}mm;${extra}">${inner}</div>`;
  // vẽ nền dòng kẻ bằng SVG (đơn vị mm)
  function rules(w, h, a, o) {
    const { x, y, width, height } = a, c = o.color || '#9aa3c7', sw = o.weight || 0.2; let s = '';
    const L = (x1, y1, x2, y2, col = c, wd = sw, dash = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${wd}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
    if (o.type === 'ngang') { for (let yy = y + o.gap; yy <= y + height + 0.01; yy += o.gap) s += L(x, yy, x + width, yy, c, sw, o.dash ? '1.2 1' : ''); }
    else if (o.type === 'oly') {
      const ly = o.ly || 2, n = o.n || 4, big = ly * n;
      const rows = Math.floor(height / ly), cols = Math.floor(width / big), H2 = rows * ly, W2 = cols * big;
      for (let i = 0; i <= rows; i++) s += L(x, y + i * ly, x + W2, y + i * ly, c, i % n === 0 ? sw * 2.2 : sw * 0.8);
      for (let j = 0; j <= cols; j++) s += L(x + j * big, y, x + j * big, y + H2, c, sw * 1.4);
    } else if (o.type === 'vuong') {
      const g = o.gap, rows = Math.floor(height / g), cols = Math.floor(width / g);
      for (let i = 0; i <= rows; i++) s += L(x, y + i * g, x + cols * g, y + i * g, c, o.major && i % o.major === 0 ? sw * 2 : sw);
      for (let j = 0; j <= cols; j++) s += L(x + j * g, y, x + j * g, y + rows * g, c, o.major && j % o.major === 0 ? sw * 2 : sw);
    } else if (o.type === 'cham') {
      for (let yy = y; yy <= y + height + 0.01; yy += o.gap) for (let xx = x; xx <= x + width + 0.01; xx += o.gap) s += `<circle cx="${xx.toFixed(2)}" cy="${yy.toFixed(2)}" r="${o.dot || 0.25}" fill="${c}"/>`;
    }
    if (o.margin) s += L(x + o.margin, y, x + o.margin, y + height, '#e0312b', 0.3);
    return `<svg class="bg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`;
  }
  // xem trước: thu nhỏ trang cho vừa khung
  function fit() {
    const v = document.querySelector('.viewer'), p = document.querySelector('.pages'); if (!v || !p) return;
    const first = p.querySelector('.sheet'); if (!first) return;
    p.style.zoom = '';
    const avail = v.clientWidth - 32, w = first.offsetWidth, k = Math.min(1, avail / w);
    p.style.zoom = k; // zoom thu nhỏ cả khung chiếm chỗ, không để lại khoảng trống
  }
  function init(render) {
    restore();
    const run = () => {
      const v = values(); store.set(KEY, v);
      let html = ''; try { html = render(v, { logo }); } catch (e) { html = `<p class="err">${esc(e.message)}</p>`; console.error(e); }
      const p = document.querySelector('.pages'); p.innerHTML = html;
      const n = p.querySelectorAll('.sheet').length, c = document.getElementById('count'); if (c) c.textContent = n + ' trang';
      document.querySelectorAll('[data-print]').forEach(btn => btn.disabled = !n);
      requestAnimationFrame(fit);
    };
    let t; panel().addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 120); });
    panel().addEventListener('change', run);
    bindLogo(run);
    document.querySelectorAll('[data-print]').forEach(b => b.addEventListener('click', () => { run(); if (!b.disabled) setTimeout(() => window.print(), 60); }));
    document.querySelectorAll('[data-reset]').forEach(b => b.addEventListener('click', () => { if (!confirm('Xóa các thông tin đã nhập và trở về mẫu mặc định?')) return; try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); }));
    addEventListener('resize', fit);
    if (window.ResizeObserver) new ResizeObserver(() => fit()).observe(document.querySelector('.viewer'));
    document.fonts && document.fonts.ready.then(fit);
    run();
    return run;
  }
  // số thành chữ tiếng Việt (dùng cho phiếu thu chi sau này)
  return { SIZES, esc, list, setPage, sheet, rules, init, store, get logo() { return logo; } };
})();

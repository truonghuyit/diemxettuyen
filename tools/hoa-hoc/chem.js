// Dữ liệu nguyên tố + bộ phân tích công thức dùng chung cho mọi công cụ hóa học.
const CHEM = (() => {
  // Z: [kí hiệu, tên IUPAC (SGK mới), tên quen thuộc, nguyên tử khối chuẩn]
  const RAW = `H|Hydrogen|Hiđro|1.008 He|Helium|Heli|4.0026 Li|Lithium|Liti|6.94 Be|Beryllium|Beri|9.0122 B|Boron|Bo|10.81 C|Carbon|Cacbon|12.011 N|Nitrogen|Nitơ|14.007 O|Oxygen|Oxi|15.999 F|Fluorine|Flo|18.998 Ne|Neon|Neon|20.180
Na|Sodium|Natri|22.990 Mg|Magnesium|Magie|24.305 Al|Aluminium|Nhôm|26.982 Si|Silicon|Silic|28.085 P|Phosphorus|Photpho|30.974 S|Sulfur|Lưu huỳnh|32.06 Cl|Chlorine|Clo|35.45 Ar|Argon|Agon|39.95
K|Potassium|Kali|39.098 Ca|Calcium|Canxi|40.078 Sc|Scandium|Scanđi|44.956 Ti|Titanium|Titan|47.867 V|Vanadium|Vanađi|50.942 Cr|Chromium|Crom|51.996 Mn|Manganese|Mangan|54.938 Fe|Iron|Sắt|55.845 Co|Cobalt|Coban|58.933 Ni|Nickel|Niken|58.693 Cu|Copper|Đồng|63.546 Zn|Zinc|Kẽm|65.38 Ga|Gallium|Gali|69.723 Ge|Germanium|Gecmani|72.630 As|Arsenic|Asen|74.922 Se|Selenium|Selen|78.971 Br|Bromine|Brom|79.904 Kr|Krypton|Krypton|83.798
Rb|Rubidium|Rubiđi|85.468 Sr|Strontium|Stronti|87.62 Y|Yttrium|Ytri|88.906 Zr|Zirconium|Zirconi|91.224 Nb|Niobium|Niobi|92.906 Mo|Molybdenum|Molipđen|95.95 Tc|Technetium|Tecneti|98 Ru|Ruthenium|Ruteni|101.07 Rh|Rhodium|Rođi|102.91 Pd|Palladium|Palađi|106.42 Ag|Silver|Bạc|107.87 Cd|Cadmium|Cađimi|112.41 In|Indium|Inđi|114.82 Sn|Tin|Thiếc|118.71 Sb|Antimony|Antimon|121.76 Te|Tellurium|Telu|127.60 I|Iodine|Iot|126.90 Xe|Xenon|Xenon|131.29
Cs|Caesium|Xesi|132.91 Ba|Barium|Bari|137.33 La|Lanthanum|Lantan|138.91 Ce|Cerium|Xeri|140.12 Pr|Praseodymium|Praseođim|140.91 Nd|Neodymium|Neođim|144.24 Pm|Promethium|Prometi|145 Sm|Samarium|Samari|150.36 Eu|Europium|Europi|151.96 Gd|Gadolinium|Gađolini|157.25 Tb|Terbium|Tecbi|158.93 Dy|Dysprosium|Đysprosi|162.50 Ho|Holmium|Honmi|164.93 Er|Erbium|Ecbi|167.26 Tm|Thulium|Tuli|168.93 Yb|Ytterbium|Ytecbi|173.05 Lu|Lutetium|Luteti|174.97 Hf|Hafnium|Hafni|178.49 Ta|Tantalum|Tantan|180.95 W|Tungsten|Vonfram|183.84 Re|Rhenium|Reni|186.21 Os|Osmium|Osimi|190.23 Ir|Iridium|Iriđi|192.22 Pt|Platinum|Platin|195.08 Au|Gold|Vàng|196.97 Hg|Mercury|Thủy ngân|200.59 Tl|Thallium|Tali|204.38 Pb|Lead|Chì|207.2 Bi|Bismuth|Bitmut|208.98 Po|Polonium|Poloni|209 At|Astatine|Atatin|210 Rn|Radon|Rađon|222
Fr|Francium|Franxi|223 Ra|Radium|Rađi|226 Ac|Actinium|Actini|227 Th|Thorium|Thori|232.04 Pa|Protactinium|Protactini|231.04 U|Uranium|Urani|238.03 Np|Neptunium|Neptuni|237 Pu|Plutonium|Plutoni|244 Am|Americium|Americi|243 Cm|Curium|Curi|247 Bk|Berkelium|Beckeli|247 Cf|Californium|Californi|251 Es|Einsteinium|Einsteini|252 Fm|Fermium|Fecmi|257 Md|Mendelevium|Menđelevi|258 No|Nobelium|Nobeli|259 Lr|Lawrencium|Lorenxi|266 Rf|Rutherfordium|Rutherfordi|267 Db|Dubnium|Đubni|268 Sg|Seaborgium|Seaborgi|269 Bh|Bohrium|Bohri|270 Hs|Hassium|Hassi|269 Mt|Meitnerium|Meitneri|278 Ds|Darmstadtium|Darmstadti|281 Rg|Roentgenium|Roentgeni|282 Cn|Copernicium|Copernixi|285 Nh|Nihonium|Nihoni|286 Fl|Flerovium|Flerovi|289 Mc|Moscovium|Moscovi|290 Lv|Livermorium|Livermori|293 Ts|Tennessine|Tennessine|294 Og|Oganesson|Oganesson|294`;
  const EL = [null];
  RAW.trim().split(/\s+(?=[A-Z][a-z]?\|)/).forEach(t => { const [s, en, vi, m] = t.split('|'); EL.push({ z: EL.length, s, en, vi, m: +m }); });
  const BY = {}; EL.forEach(e => e && (BY[e.s] = e));
  const UNSTABLE = new Set([43, 61, 84, 85, 86, 87, 88, 89, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118]);
  // Nguyên tử khối làm tròn theo bảng trong SGK Việt Nam
  const SGK = { H: 1, He: 4, Li: 7, Be: 9, B: 11, C: 12, N: 14, O: 16, F: 19, Ne: 20, Na: 23, Mg: 24, Al: 27, Si: 28, P: 31, S: 32, Cl: 35.5, Ar: 40, K: 39, Ca: 40, Sc: 45, Ti: 48, V: 51, Cr: 52, Mn: 55, Fe: 56, Co: 59, Ni: 59, Cu: 64, Zn: 65, Ga: 70, Ge: 73, As: 75, Se: 79, Br: 80, Kr: 84, Rb: 85.5, Sr: 88, Ag: 108, Cd: 112, Sn: 119, Sb: 122, I: 127, Xe: 131, Cs: 133, Ba: 137, Pt: 195, Au: 197, Hg: 201, Pb: 207, Bi: 209 };
  let useSGK = true;
  try { const v = localStorage.getItem('hoa-sgk'); if (v !== null) useSGK = v === '1'; } catch (e) {}
  const mass = s => { const e = BY[s]; if (!e) return NaN; return useSGK && s in SGK ? SGK[s] : (UNSTABLE.has(e.z) ? e.m : Math.round(e.m * 100) / 100); };

  // Hóa trị thường gặp (SGK)
  const VAL = { H: [1], Li: [1], Na: [1], K: [1], Rb: [1], Cs: [1], Ag: [1], F: [1], Cl: [1, 3, 5, 7], Br: [1, 3, 5, 7], I: [1, 3, 5, 7], O: [2], Be: [2], Mg: [2], Ca: [2], Sr: [2], Ba: [2], Zn: [2], Cd: [2], Ni: [2, 3], Cu: [1, 2], Hg: [1, 2], Fe: [2, 3], Co: [2, 3], Pb: [2, 4], Sn: [2, 4], Mn: [2, 3, 4, 6, 7], Cr: [2, 3, 6], Al: [3], B: [3], Au: [1, 3], C: [2, 4], Si: [4], N: [1, 2, 3, 4, 5], P: [3, 5], S: [2, 4, 6], Ti: [2, 3, 4], Pt: [2, 4] };
  // Nhóm nguyên tử: [công thức, tên, hóa trị]
  const GROUPS = [['OH', 'hiđroxit', 1], ['NO3', 'nitrat', 1], ['NO2', 'nitrit', 1], ['NH4', 'amoni', 1], ['HCO3', 'hiđrocacbonat', 1], ['HSO4', 'hiđrosunfat', 1], ['HSO3', 'hiđrosunfit', 1], ['H2PO4', 'đihiđrophotphat', 1], ['HPO4', 'hiđrophotphat', 2], ['CH3COO', 'axetat', 1], ['MnO4', 'pemanganat', 1], ['ClO3', 'clorat', 1], ['ClO4', 'peclorat', 1], ['ClO', 'hipoclorit', 1], ['HS', 'hiđrosunfua', 1], ['CN', 'xianua', 1], ['SO4', 'sunfat', 2], ['SO3', 'sunfit', 2], ['CO3', 'cacbonat', 2], ['SiO3', 'silicat', 2], ['CrO4', 'cromat', 2], ['Cr2O7', 'đicromat', 2], ['MnO4', 'manganat', 2], ['S2O3', 'thiosunfat', 2], ['PO4', 'photphat', 3], ['AsO4', 'asenat', 3]];

  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  const fmt = (x, d = 4) => { if (!isFinite(x)) return '—'; const r = Math.round(x * 10 ** d) / 10 ** d; return r.toLocaleString('vi-VN', { maximumFractionDigits: d }); };
  const num = v => { if (v == null) return NaN; const s = String(v).trim().replace(/\s/g, '').replace(',', '.'); return s === '' ? NaN : +s; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---- phân tích công thức: Ca(OH)2, CuSO4·5H2O, [Fe(CN)6], 2H2O ----
  function parse(input) {
    let src = splitCharge(input)[0];
    if (!src) throw new Error('Hãy nhập công thức hóa học.');
    const parts = src.split(/[·.*•]/);
    const total = {};
    for (let part of parts) {
      let mult = 1; const m0 = part.match(/^(\d+)(.*)$/); if (m0) { mult = +m0[1]; part = m0[2]; }
      if (!part) throw new Error('Công thức chưa đủ sau dấu chấm.');
      let i = 0;
      const group = closer => {
        const out = {};
        while (i < part.length) {
          const ch = part[i];
          if (ch === '(' || ch === '[') {
            i++; const inner = group(ch === '(' ? ')' : ']'); const n = count();
            for (const k in inner) out[k] = (out[k] || 0) + inner[k] * n;
          } else if (ch === ')' || ch === ']') {
            if (!closer || ch !== closer) throw new Error('Dấu ngoặc không khớp.');
            i++; return out;
          } else if (/[A-Z]/.test(ch)) {
            let sym = ch; i++; if (i < part.length && /[a-z]/.test(part[i])) { sym += part[i]; i++; }
            if (!BY[sym]) { if (sym.length === 2 && BY[sym[0]]) { i--; sym = sym[0]; } else throw new Error(`Không có nguyên tố “${sym}”. Kí hiệu viết hoa chữ đầu, ví dụ Co là coban, CO là cacbon oxit.`); }
            const n = count(); out[sym] = (out[sym] || 0) + n;
          } else if (/[a-z]/.test(ch)) throw new Error(`Chữ “${ch}” phải viết hoa nếu là kí hiệu nguyên tố.`);
          else throw new Error(`Kí tự “${ch}” không hợp lệ trong công thức.`);
        }
        if (closer) throw new Error('Thiếu dấu đóng ngoặc.');
        return out;
      };
      const count = () => { let s = ''; while (i < part.length && /\d/.test(part[i])) s += part[i++]; return s ? +s : 1; };
      const g = group(null);
      for (const k in g) total[k] = (total[k] || 0) + g[k] * mult;
    }
    if (!Object.keys(total).length) throw new Error('Không đọc được công thức.');
    return total;
  }
  // tách điện tích: "SO4 2-", "SO4^2-", "Fe3+" (chỉ khi có ^ hoặc dấu cách), "NH4+", "OH-"
  function splitCharge(input) {
    let s = String(input || '').trim().replace(/[₀-₉]/g, c => '0123456789'['₀₁₂₃₄₅₆₇₈₉'.indexOf(c)]).replace(/[⁺]/g, '+').replace(/[⁻−]/g, '-');
    let q = 0, m;
    if ((m = s.match(/(?:\s+|\^)(\d*)([+-])$/))) { q = (m[1] ? +m[1] : 1) * (m[2] === '+' ? 1 : -1); s = s.slice(0, m.index); }
    else if ((m = s.match(/(\d*)([+-])$/))) {
      const sign = m[2] === '+' ? 1 : -1, digits = m[1], head = s.slice(0, m.index).replace(/\s+/g, '');
      if (digits && /^[A-Z][a-z]?$/.test(head)) q = sign * +digits;                 // Fe3+, Al3+, Cu2+
      else if (digits.length >= 2 && +digits.slice(-1) <= 4) { q = sign * +digits.slice(-1); s = head + digits.slice(0, -1); return [s, q]; } // SO42-, PO43-
      else { q = sign; s = head + digits; return [s, q]; }                          // NO3-, NH4+, OH-
      s = head;
    }
    return [s.replace(/\s+/g, ''), q];
  }
  const chargeOf = input => splitCharge(input)[1];
  // Khối lượng mol + các bước
  function molar(input) {
    const at = parse(input); let M = 0; const terms = [];
    for (const s in at) { const a = mass(s); M += a * at[s]; terms.push({ s, n: at[s], a, sub: a * at[s] }); }
    return { at, M, terms };
  }
  // Hiển thị công thức có chỉ số dưới
  const html = f => { const [b, q] = splitCharge(f); return esc(b).replace(/([A-Za-z\)\]])(\d+)/g, '$1<sub>$2</sub>').replace(/[.*•]/g, '·') + (q ? `<sup>${Math.abs(q) > 1 ? Math.abs(q) : ''}${q > 0 ? '+' : '−'}</sup>` : ''); };
  const _old = f => esc(String(f).trim()).replace(/(\^?)(\d*[+-])$/, (m, c, q) => `<sup>${q}</sup>`).replace(/([A-Za-z\)\]])(\d+)/g, '$1<sub>$2</sub>').replace(/[.*•]/g, '·');

  // ---- cấu hình electron ----
  const ORDER = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p'];
  const CAP = { s: 2, p: 6, d: 10, f: 14 };
  const EXC = { 24: { '4s': -1, '3d': 1 }, 29: { '4s': -1, '3d': 1 }, 41: { '5s': -1, '4d': 1 }, 42: { '5s': -1, '4d': 1 }, 44: { '5s': -1, '4d': 1 }, 45: { '5s': -1, '4d': 1 }, 46: { '5s': -2, '4d': 2 }, 47: { '5s': -1, '4d': 1 }, 57: { '4f': -1, '5d': 1 }, 58: { '4f': -1, '5d': 1 }, 64: { '4f': -1, '5d': 1 }, 78: { '6s': -1, '5d': 1 }, 79: { '6s': -1, '5d': 1 }, 89: { '5f': -1, '6d': 1 }, 90: { '5f': -2, '6d': 2 }, 91: { '5f': -1, '6d': 1 }, 92: { '5f': -1, '6d': 1 }, 93: { '5f': -1, '6d': 1 }, 96: { '5f': -1, '6d': 1 }, 103: { '6d': -1, '7p': 1 } };
  function config(z) {
    let left = z; const fill = [];
    for (const o of ORDER) { if (left <= 0) break; const k = Math.min(CAP[o[1]], left); fill.push([o, k]); left -= k; }
    const aufbau = fill.map(x => x.slice());
    const ex = EXC[z];
    if (ex) { for (const o in ex) { const f = fill.find(x => x[0] === o); if (f) f[1] += ex[o]; else fill.push([o, ex[o]]); } }
    const real = fill.filter(x => x[1] > 0);
    const byShell = real.slice().sort((a, b) => a[0][0] - b[0][0] || 'spdf'.indexOf(a[0][1]) - 'spdf'.indexOf(b[0][1]));
    const period = Math.max(...real.map(x => +x[0][0]));
    const shells = []; real.forEach(([o, k]) => { shells[+o[0] - 1] = (shells[+o[0] - 1] || 0) + k; });
    const outer = real.filter(x => +x[0][0] === period).reduce((a, x) => a + x[1], 0);
    const last = fill.filter(x => x[1] > 0).map(x => x[0]); const lastAuf = aufbau[aufbau.length - 1][0];
    const block = lastAuf[1];
    let gA = '', gN = 0;
    if (z === 2) { gA = 'VIIIA'; gN = 18; }
    else if (block === 's') { gN = outer; gA = ROMAN[outer] + 'A'; }
    else if (block === 'p') { gN = 10 + outer; gA = ROMAN[outer] + 'A'; }
    else if (block === 'd') { const d = real.find(x => x[0] === (period - 1) + 'd'); const v = outer + (d ? d[1] : 0); gN = v; gA = v <= 7 ? ROMAN[v] + 'B' : v <= 10 ? 'VIIIB' : v === 11 ? 'IB' : 'IIB'; }
    else { gN = 3; gA = 'IIIB'; }
    // cấu hình rút gọn theo khí hiếm
    const NOBLE = [[86, 'Rn'], [54, 'Xe'], [36, 'Kr'], [18, 'Ar'], [10, 'Ne'], [2, 'He']];
    let core = '', coreZ = 0; for (const [nz, ns] of NOBLE) if (z > nz) { core = ns; coreZ = nz; break; }
    const coreSet = new Set(core ? config(coreZ).real.map(x => x[0]) : []);
    const coreFull = core ? config(coreZ).real : [];
    const restOrder = byShell.filter(([o, k]) => !(coreSet.has(o) && coreFull.find(c => c[0] === o)[1] === k));
    return { real, byShell, aufbau, period, shells, outer, block, gA, gN, core, rest: restOrder, ex: !!ex, last };
  }
  const cfgStr = (arr, sup = true) => arr.map(([o, k]) => sup ? `${o}<sup>${k}</sup>` : o + k).join(' ');

  const NONMETAL = new Set(['H', 'He', 'C', 'N', 'O', 'F', 'Ne', 'P', 'S', 'Cl', 'Ar', 'Se', 'Br', 'Kr', 'I', 'Xe', 'Rn']);
  const METALLOID = new Set(['B', 'Si', 'Ge', 'As', 'Sb', 'Te', 'At']);
  function kind(e) {
    const z = e.z;
    if (['He', 'Ne', 'Ar', 'Kr', 'Xe', 'Rn', 'Og'].includes(e.s)) return ['kh', 'Khí hiếm'];
    if (NONMETAL.has(e.s)) return ['pk', 'Phi kim'];
    if (METALLOID.has(e.s)) return ['akim', 'Á kim'];
    if ([3, 11, 19, 37, 55, 87].includes(z)) return ['kim', 'Kim loại kiềm'];
    if ([4, 12, 20, 38, 56, 88].includes(z)) return ['kt', 'Kim loại kiềm thổ'];
    if (z >= 57 && z <= 71) return ['lan', 'Họ Lantan'];
    if (z >= 89 && z <= 103) return ['act', 'Họ Actini'];
    if ((z >= 21 && z <= 30) || (z >= 39 && z <= 48) || (z >= 72 && z <= 80) || (z >= 104 && z <= 112)) return ['cht', 'Kim loại chuyển tiếp'];
    return ['km', 'Kim loại'];
  }
  // tìm nguyên tố theo kí hiệu, số hiệu hoặc tên
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  function find(q) {
    q = String(q || '').trim(); if (!q) return null;
    if (/^\d+$/.test(q)) return EL[+q] || null;
    const sym = q[0].toUpperCase() + q.slice(1).toLowerCase(); if (BY[sym]) return BY[sym];
    const n = norm(q); return EL.find(e => e && (norm(e.vi) === n || norm(e.en) === n)) || EL.find(e => e && (norm(e.vi).startsWith(n) || norm(e.en).startsWith(n))) || null;
  }
  const label = e => e.vi && e.vi !== e.en ? `${e.vi} (${e.en})` : e.en;

  // ---- tiện ích giao diện ----
  function sgkToggle(onchange) {
    document.querySelectorAll('[data-sgk]').forEach(el => {
      el.checked = useSGK;
      el.addEventListener('change', () => { useSGK = el.checked; try { localStorage.setItem('hoa-sgk', useSGK ? '1' : '0'); } catch (e) {} onchange && onchange(); });
    });
  }
  function chips(container, list, input, run) {
    const el = typeof container === 'string' ? document.querySelector(container) : container; if (!el) return;
    el.innerHTML = list.map(f => `<button type="button" data-f="${esc(f)}">${html(f)}</button>`).join('');
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; input.value = b.dataset.f; run(); });
  }
  function bindModes(onchange) {
    const btns = document.querySelectorAll('.mode button');
    btns.forEach(b => b.addEventListener('click', () => { btns.forEach(x => x.setAttribute('aria-pressed', x === b)); document.querySelectorAll('[data-m]').forEach(p => p.hidden = !p.dataset.m.split(' ').includes(b.dataset.mode)); onchange && onchange(b.dataset.mode); }));
    const cur = document.querySelector('.mode button[aria-pressed=true]'); return () => cur ? document.querySelector('.mode button[aria-pressed=true]').dataset.mode : '';
  }
  return { EL, BY, VAL, GROUPS, ROMAN, SGK, mass, parse, chargeOf, molar, html, config, cfgStr, kind, find, label, fmt, num, esc, sgkToggle, chips, bindModes, get sgk() { return useSGK; } };
})();

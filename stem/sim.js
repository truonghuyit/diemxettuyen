// STEM Lab: trình chạy code Arduino (tập con C/C++) trên trình duyệt để mô phỏng bài học.
// Hỗ trợ: biến, hằng, mảng 1 chiều, hàm, if/else, for, while, do, switch đơn giản, toán tử C,
// pinMode, digitalWrite/Read, analogRead/Write, delay, millis, tone, noTone, pulseIn, map, constrain,
// Serial.begin/print/println, thư viện DHT (readTemperature, readHumidity), thư viện Servo (attach, write, read, writeMicroseconds).
const ArduinoSim = (() => {
  class SimError extends Error { constructor(msg, line) { super(msg); this.line = line; } }
  const err = (m, l) => { throw new SimError(m, l); };

  // ---------- tách từ ----------
  const OPS = ['<<=', '>>=', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '==', '!=', '<=', '>=', '&&', '||', '<<', '>>', '::', '->'];
  function lex(src) {
    const T = [], defs = {}; let i = 0, line = 1; const n = src.length;
    while (i < n) {
      const c = src[i];
      if (c === '\n') { line++; i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; } i += 2; continue; }
      if (c === '#') { let j = i; while (j < n && src[j] !== '\n') j++; const m = src.slice(i, j).match(/^#\s*define\s+([A-Za-z_]\w*)\s+(.+?)\s*(\/\/.*)?$/); if (m) defs[m[1]] = m[2]; i = j; continue; }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1]))) {
        const m = src.slice(i).match(/^(0[xX][0-9a-fA-F]+|0[bB][01]+|\d*\.\d+(?:[eE][-+]?\d+)?|\d+\.?(?:[eE][-+]?\d+)?)([uUlLfF]*)/);
        const s = m[1]; const v = /^0[bB]/.test(s) ? parseInt(s.slice(2), 2) : Number(s);
        T.push({ t: 'num', v, f: /[.eE]/.test(s) && !/^0[xX]/.test(s) || /[fF]/.test(m[2]), line }); i += m[0].length; continue;
      }
      if (/[A-Za-z_]/.test(c)) { const m = src.slice(i).match(/^[A-Za-z_]\w*/)[0]; T.push({ t: 'id', v: m, line }); i += m.length; continue; }
      if (c === '"' || c === "'") { let j = i + 1, s = ''; while (j < n && src[j] !== c) { if (src[j] === '\\') { j++; s += ({ n: '\n', t: '\t', r: '', 0: '\0' }[src[j]] ?? src[j]); } else s += src[j]; j++; } if (j >= n) err('Thiếu dấu đóng nháy', line);
        T.push(c === '"' ? { t: 'str', v: s, line } : { t: 'num', v: s.charCodeAt(0) || 0, f: false, ch: true, line }); i = j + 1; continue; }
      const op = OPS.find(o => src.startsWith(o, i)) || c; T.push({ t: 'op', v: op, line }); i += op.length;
    }
    // thay macro #define (không tham số)
    const out = [];
    const expand = (tk, depth) => { if (tk.t === 'id' && defs[tk.v] != null && depth < 8) { lex(defs[tk.v]).slice(0, -1).forEach(x => expand({ ...x, line: tk.line }, depth + 1)); } else out.push(tk); };
    T.forEach(tk => expand(tk, 0)); out.push({ t: 'eof', line }); return out;
  }

  // ---------- phân tích cú pháp ----------
  const TYPEW = new Set('void int long float double bool boolean byte char short unsigned signed const static volatile uint8_t uint16_t uint32_t int8_t int16_t int32_t uint64_t int64_t size_t String word auto'.split(' '));
  function parse(tokens) {
    let p = 0; const pk = (o = 0) => tokens[p + o], nx = () => tokens[p++];
    const isOp = (v, o = 0) => pk(o).t === 'op' && pk(o).v === v;
    const isId = (v, o = 0) => pk(o).t === 'id' && pk(o).v === v;
    const expect = v => { if (!isOp(v)) err(`Thiếu “${v}”${pk().t !== 'eof' ? ` trước “${pk().v}”` : ''}`, pk().line); return nx(); };
    const isTypeAt = (o = 0) => pk(o).t === 'id' && TYPEW.has(pk(o).v);
    let lastConst = false;
    function parseType() { const words = []; while (isTypeAt()) words.push(nx().v); lastConst = words.includes('const'); if (!words.length) err('Thiếu kiểu dữ liệu', pk().line);
      const w = words.join(' '); return /float|double/.test(w) ? 'f' : /void/.test(w) ? 'v' : /String/.test(w) ? 's' : /bool/.test(w) ? 'b' : 'i'; }
    function program() {
      const g = [], fns = {};
      while (pk().t !== 'eof') {
        if (isOp(';')) { nx(); continue; }
        if (isTypeAt()) {
          const line = pk().line, t = parseType(); if (pk().t !== 'id') err('Thiếu tên biến hoặc hàm', pk().line);
          if (isOp('(', 1)) { // hàm
            const name = nx().v; nx(); const params = [];
            if (isId('void') && isOp(')', 1)) nx();
            while (!isOp(')')) { const pt = parseType(); let isRef = false; if (isOp('&')) { nx(); isRef = true; } const pn = nx().v; if (isOp('[')) { nx(); expect(']'); } params.push({ t: pt, name: pn, isRef }); if (isOp(',')) nx(); else break; }
            expect(')'); if (isOp(';')) { nx(); continue; } fns[name] = { name, t, params, body: block(), line }; continue;
          }
          g.push(declRest(t, line, lastConst)); continue;
        }
        if (pk().t === 'id' && pk(1).t === 'id') { // đối tượng thư viện: DHT dht(4, DHT22);
          const line = pk().line, cls = nx().v, name = nx().v; let args = [];
          if (isOp('(')) { nx(); args = argList(); } expect(';'); g.push({ k: 'obj', cls, name, args, line }); continue;
        }
        err(`Không hiểu “${pk().v}” ở ngoài hàm`, pk().line);
      }
      return { g, fns };
    }
    function declRest(t, line, isC) {
      const vars = [];
      do { const name = nx().v; let size = null, init = null, list = null;
        if (isOp('[')) { nx(); size = isOp(']') ? null : expr(); expect(']'); }
        if (isOp('=')) { nx(); if (isOp('{')) { nx(); list = []; while (!isOp('}')) { list.push(assign()); if (isOp(',')) nx(); else break; } expect('}'); } else init = assign(); }
        vars.push({ name, size, init, list, arr: size != null || list != null || (tokens[p - 1] && false) });
        if (vars[vars.length - 1].size === null && list) vars[vars.length - 1].arr = true;
      } while (isOp(',') && nx());
      expect(';'); return { k: 'decl', t, vars, line, constFlag: !!isC };
    }
    function block() { const line = expect('{').line, body = []; while (!isOp('}')) { if (pk().t === 'eof') err('Thiếu dấu “}” đóng khối', line); body.push(stmt()); } nx(); return { k: 'block', body, line }; }
    function stmt() {
      const tk = pk(), line = tk.line;
      if (isOp('{')) return block();
      if (isOp(';')) { nx(); return { k: 'empty', line }; }
      if (isTypeAt()) { const t = parseType(); return declRest(t, line, lastConst); }
      if (tk.t === 'id') {
        switch (tk.v) {
          case 'if': { nx(); expect('('); const c = expr(); expect(')'); const a = stmt(); let b = null; if (isId('else')) { nx(); b = stmt(); } return { k: 'if', c, a, b, line }; }
          case 'while': { nx(); expect('('); const c = expr(); expect(')'); return { k: 'while', c, body: stmt(), line }; }
          case 'do': { nx(); const body = stmt(); if (!isId('while')) err('Thiếu “while” sau khối do', pk().line); nx(); expect('('); const c = expr(); expect(')'); expect(';'); return { k: 'do', c, body, line }; }
          case 'for': { nx(); expect('('); let init = null; if (isTypeAt()) { const t = parseType(); init = declRest(t, line); } else { if (!isOp(';')) init = { k: 'expr', e: expr(), line }; expect(';'); }
            const c = isOp(';') ? null : expr(); expect(';'); const step = isOp(')') ? null : expr(); expect(')'); return { k: 'for', init, c, step, body: stmt(), line }; }
          case 'return': { nx(); const e = isOp(';') ? null : expr(); expect(';'); return { k: 'return', e, line }; }
          case 'break': nx(); expect(';'); return { k: 'break', line };
          case 'continue': nx(); expect(';'); return { k: 'continue', line };
          case 'switch': { nx(); expect('('); const e = expr(); expect(')'); expect('{'); const cases = []; let cur = null;
            while (!isOp('}')) { if (isId('case')) { nx(); const v = expr(); expect(':'); cur = { v, body: [] }; cases.push(cur); } else if (isId('default')) { nx(); expect(':'); cur = { v: null, body: [] }; cases.push(cur); } else { if (!cur) err('Lệnh trong switch phải nằm sau case', pk().line); cur.body.push(stmt()); } }
            nx(); return { k: 'switch', e, cases, line }; }
        }
      }
      const e = expr(); expect(';'); return { k: 'expr', e, line };
    }
    const ASG = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=']);
    const expr = () => { let e = assign(); while (isOp(',')) { nx(); e = { k: 'seq', a: e, b: assign(), line: e.line }; } return e; };
    function assign() { const a = cond(); if (pk().t === 'op' && ASG.has(pk().v)) { const op = nx().v; if (!['id', 'idx'].includes(a.k)) err('Vế trái của phép gán phải là biến', a.line); return { k: 'asg', op, a, b: assign(), line: a.line }; } return a; }
    function cond() { const c = bin(0); if (isOp('?')) { nx(); const a = assign(); expect(':'); return { k: 'cond', c, a, b: assign(), line: c.line }; } return c; }
    const LV = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
    function bin(l) { if (l >= LV.length) return unary(); let a = bin(l + 1); while (pk().t === 'op' && LV[l].includes(pk().v)) { const op = nx().v; a = { k: 'bin', op, a, b: bin(l + 1), line: a.line }; } return a; }
    function unary() { const tk = pk();
      if (tk.t === 'op' && ['!', '-', '+', '~'].includes(tk.v)) { nx(); return { k: 'un', op: tk.v, a: unary(), line: tk.line }; }
      if (tk.t === 'op' && (tk.v === '++' || tk.v === '--')) { nx(); const a = unary(); return { k: 'pre', op: tk.v, a, line: tk.line }; }
      if (isOp('(') && isTypeAt(1)) { let o = 1; while (isTypeAt(o)) o++; if (isOp(')', o)) { nx(); const t = parseType(); nx(); return { k: 'cast', t, a: unary(), line: tk.line }; } }
      return postfix(); }
    function postfix() { let a = primary();
      for (;;) {
        if (isOp('(')) { nx(); a = { k: 'call', f: a, args: argList(), line: a.line }; }
        else if (isOp('.') || isOp('->')) { nx(); a = { k: 'mem', o: a, name: nx().v, line: a.line }; }
        else if (isOp('[')) { nx(); const i = expr(); expect(']'); a = { k: 'idx', a, i, line: a.line }; }
        else if (isOp('++') || isOp('--')) { a = { k: 'post', op: nx().v, a, line: a.line }; }
        else return a;
      } }
    function argList() { const a = []; while (!isOp(')')) { a.push(assign()); if (isOp(',')) nx(); else break; } expect(')'); return a; }
    function primary() { const tk = nx();
      if (tk.t === 'num') return { k: 'num', v: tk.v, f: tk.f, line: tk.line };
      if (tk.t === 'str') { let s = tk.v; while (pk().t === 'str') s += nx().v; return { k: 'str', v: s, line: tk.line }; }
      if (tk.t === 'id') { if (tk.v === 'F' && isOp('(')) { nx(); const e = expr(); expect(')'); return e; } return { k: 'id', name: tk.v, line: tk.line }; }
      if (tk.t === 'op' && tk.v === '(') { const e = expr(); expect(')'); return e; }
      err(tk.t === 'eof' ? 'Chương trình kết thúc đột ngột (thiếu dấu “}” hoặc “;”?)' : `Không hiểu “${tk.v}”`, tk.line); }
    return program();
  }

  // ---------- chạy ----------
  const CONST = { HIGH: 1, LOW: 0, INPUT: 0, OUTPUT: 1, INPUT_PULLUP: 2, true: 1, false: 0, LED_BUILTIN: 13, A0: 14, A1: 15, A2: 16, A3: 17, A4: 18, A5: 19, DHT11: 11, DHT22: 22, DHT21: 21, PI: Math.PI, NULL: 0 };
  const BRK = { b: 1 }, CNT = { c: 1 };
  class Machine {
    constructor(hw) { this.hw = hw; this.vt = 0; this.steps = 0; this.serial = ''; }
    load(src) { this.prog = parse(lex(src)); this.globals = new Map(); this.objs = {};
      if (!this.prog.fns.setup) err('Thiếu hàm void setup()', 1); if (!this.prog.fns.loop) err('Thiếu hàm void loop()', 1); }
    out(s) { this.serial += s; if (this.serial.length > 20000) this.serial = this.serial.slice(-15000); this.hw.onSerial && this.hw.onSerial(); }
    lookup(name, sc, line) { for (let i = sc.length - 1; i >= 0; i--) if (sc[i].has(name)) return sc[i].get(name); if (this.globals.has(name)) return this.globals.get(name); return null; }
    typeOf(n, sc) {
      switch (n.k) {
        case 'num': return n.f ? 'f' : 'i';
        case 'str': return 's';
        case 'id': { const v = this.lookup(n.name, sc); return v ? (v.t === 'b' ? 'i' : v.t) : 'i'; }
        case 'idx': { const v = n.a.k === 'id' && this.lookup(n.a.name, sc); return v ? v.t : 'i'; }
        case 'cast': return n.t === 'b' ? 'i' : n.t;
        case 'bin': if (['==', '!=', '<', '>', '<=', '>=', '&&', '||'].includes(n.op)) return 'i'; { const a = this.typeOf(n.a, sc), b = this.typeOf(n.b, sc); return a === 's' || b === 's' ? 's' : a === 'f' || b === 'f' ? 'f' : 'i'; }
        case 'un': return n.op === '!' ? 'i' : this.typeOf(n.a, sc);
        case 'cond': { const a = this.typeOf(n.a, sc), b = this.typeOf(n.b, sc); return a === 'f' || b === 'f' ? 'f' : a; }
        case 'asg': case 'pre': case 'post': return this.typeOf(n.a, sc);
        case 'call': { const nm = n.f.k === 'id' ? n.f.name : n.f.name; if (n.f.k === 'id' && this.prog.fns[nm]) return this.prog.fns[nm].t === 'b' ? 'i' : this.prog.fns[nm].t;
          return ['readTemperature', 'readHumidity', 'sqrt', 'pow', 'sin', 'cos', 'tan', 'log', 'exp', 'fabs', 'floor', 'ceil', 'atan2', 'toFloat', 'computeHeatIndex', 'readTemperatureF'].includes(nm) ? 'f' : 'i'; }
        default: return 'i';
      }
    }
    conv(v, t) { if (t === 'i') { v = Math.trunc(Number(v) || 0); return v; } if (t === 'b') return v ? 1 : 0; if (t === 'f') return Number(v); return v; }
    *tick() { if (++this.steps >= 4000) { this.steps = 0; this.vt += 0.02; yield { tick: true }; } }
    *ev(n, sc) {
      switch (n.k) {
        case 'num': return n.v;
        case 'str': return n.v;
        case 'id': { const v = this.lookup(n.name, sc); if (v) return v.arr ? v : v.v; if (n.name in CONST) return CONST[n.name]; if (this.objs[n.name]) return this.objs[n.name]; err(`Biến “${n.name}” chưa được khai báo`, n.line); }
        case 'seq': yield* this.ev(n.a, sc); return yield* this.ev(n.b, sc);
        case 'cond': return (yield* this.ev(n.c, sc)) ? yield* this.ev(n.a, sc) : yield* this.ev(n.b, sc);
        case 'cast': return this.conv(yield* this.ev(n.a, sc), n.t);
        case 'un': { const a = yield* this.ev(n.a, sc); return n.op === '!' ? (a ? 0 : 1) : n.op === '-' ? -a : n.op === '~' ? ~a : +a; }
        case 'bin': {
          if (n.op === '&&') return (yield* this.ev(n.a, sc)) ? ((yield* this.ev(n.b, sc)) ? 1 : 0) : 0;
          if (n.op === '||') return (yield* this.ev(n.a, sc)) ? 1 : ((yield* this.ev(n.b, sc)) ? 1 : 0);
          const a = yield* this.ev(n.a, sc), b = yield* this.ev(n.b, sc);
          const intOp = this.typeOf(n.a, sc) === 'i' && this.typeOf(n.b, sc) === 'i';
          switch (n.op) {
            case '+': return typeof a === 'string' || typeof b === 'string' ? String(a) + String(b) : a + b;
            case '-': return a - b; case '*': return intOp ? Math.trunc(a * b) : a * b;
            case '/': if (intOp) { if (b === 0) err('Chia cho 0', n.line); return Math.trunc(a / b); } return a / b;
            case '%': if (b === 0) err('Chia lấy dư cho 0', n.line); return intOp ? Math.trunc(a % b) : a % b;
            case '==': return a == b ? 1 : 0; case '!=': return a != b ? 1 : 0; case '<': return a < b ? 1 : 0; case '>': return a > b ? 1 : 0; case '<=': return a <= b ? 1 : 0; case '>=': return a >= b ? 1 : 0;
            case '&': return a & b; case '|': return a | b; case '^': return a ^ b; case '<<': return a << b; case '>>': return a >> b;
          } break;
        }
        case 'asg': case 'pre': case 'post': {
          const ref = yield* this.ref(n.a, sc), old = ref.get(); let nv;
          if (n.k === 'asg') { const b = yield* this.ev(n.b, sc); nv = n.op === '=' ? b : this.arith(n.op.slice(0, -1), old, b, ref.t === 'i' && this.typeOf(n.b, sc) === 'i', n.line); }
          else nv = n.op === '++' ? old + 1 : old - 1;
          nv = this.conv(nv, ref.t); ref.set(nv); return n.k === 'post' ? old : nv;
        }
        case 'idx': { const r = yield* this.ref(n, sc); return r.get(); }
        case 'mem': err(`Không dùng được “${n.name}” như giá trị`, n.line); break;
        case 'call': return yield* this.call(n, sc);
      }
      err('Biểu thức không hợp lệ', n.line);
    }
    arith(op, a, b, intOp, line) { switch (op) { case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': if (intOp) { if (b === 0) err('Chia cho 0', line); return Math.trunc(a / b); } return a / b; case '%': return a % b; case '&': return a & b; case '|': return a | b; case '^': return a ^ b; case '<<': return a << b; case '>>': return a >> b; } }
    *ref(n, sc) {
      if (n.k === 'id') { const v = this.lookup(n.name, sc); if (!v) err(n.name in CONST ? `Không gán được cho hằng “${n.name}”` : `Biến “${n.name}” chưa được khai báo`, n.line); if (v.c) err(`“${n.name}” là hằng số (const), không gán lại được`, n.line); return { t: v.t, get: () => v.v, set: x => { v.v = x; } }; }
      if (n.k === 'idx') { const arr = yield* this.ev(n.a, sc); if (!arr || !arr.arr) err('Chỉ dùng [ ] với mảng', n.line); const i = yield* this.ev(n.i, sc);
        if (i < 0 || i >= arr.a.length) err(`Chỉ số ${i} nằm ngoài mảng (0 đến ${arr.a.length - 1})`, n.line); return { t: arr.t, get: () => arr.a[i], set: x => { if (arr.c) err('Mảng hằng không gán được', n.line); arr.a[i] = x; } }; }
      err('Vế trái phải là biến', n.line);
    }
    *declare(d, scope) {
      for (const v of d.vars) {
        if (v.arr) { let a = []; if (v.list) for (const e of v.list) a.push(this.conv(yield* this.ev(e, scope.sc), d.t)); const size = v.size ? yield* this.ev(v.size, scope.sc) : a.length; while (a.length < size) a.push(0);
          if (a.length > 2000) err('Mảng quá lớn cho mô phỏng', d.line); scope.map.set(v.name, { arr: true, a, t: d.t, c: !!d.constFlag }); }
        else { const val = v.init ? this.conv(yield* this.ev(v.init, scope.sc), d.t) : (d.t === 's' ? '' : 0); scope.map.set(v.name, { v: val, t: d.t, c: false }); }
      }
    }
    *exec(s, sc) {
      yield* this.tick();
      switch (s.k) {
        case 'empty': return;
        case 'expr': yield* this.ev(s.e, sc); return;
        case 'decl': { const m = sc[sc.length - 1]; yield* this.declare(s, { map: m, sc }); if (s.constFlag) s.vars.forEach(v => { const x = m.get(v.name); if (x) x.c = true; }); return; }
        case 'block': { const nsc = [...sc, new Map()]; for (const st of s.body) { const r = yield* this.exec(st, nsc); if (r) return r; } return; }
        case 'if': if (yield* this.ev(s.c, sc)) return yield* this.exec(s.a, sc); if (s.b) return yield* this.exec(s.b, sc); return;
        case 'while': while (yield* this.ev(s.c, sc)) { const r = yield* this.exec(s.body, sc); if (r === BRK) break; if (r && r !== CNT) return r; yield* this.tick(); } return;
        case 'do': do { const r = yield* this.exec(s.body, sc); if (r === BRK) break; if (r && r !== CNT) return r; } while (yield* this.ev(s.c, sc)); return;
        case 'for': { const nsc = [...sc, new Map()]; if (s.init) yield* this.exec(s.init, nsc);
          while (!s.c || (yield* this.ev(s.c, nsc))) { const r = yield* this.exec(s.body, nsc); if (r === BRK) break; if (r && r !== CNT) return r; if (s.step) yield* this.ev(s.step, nsc); yield* this.tick(); } return; }
        case 'switch': { const v = yield* this.ev(s.e, sc); let on = false; const nsc = [...sc, new Map()];
          for (const cs of s.cases) { if (!on) { if (cs.v === null) on = true; else on = (yield* this.ev(cs.v, sc)) == v; } if (!on) continue; for (const st of cs.body) { const r = yield* this.exec(st, nsc); if (r === BRK) return; if (r) return r; } }
          if (!on) { const d = s.cases.find(c => c.v === null); if (d) for (const st of d.body) { const r = yield* this.exec(st, nsc); if (r === BRK) return; if (r) return r; } } return; }
        case 'return': return { ret: s.e ? yield* this.ev(s.e, sc) : undefined };
        case 'break': return BRK;
        case 'continue': return CNT;
      }
    }
    *callUser(f, args, line) {
      if ((this.depth = (this.depth || 0) + 1) > 200) err('Gọi hàm lồng nhau quá sâu (đệ quy vô hạn?)', line);
      if (args.length !== f.params.length) err(`Hàm ${f.name} cần ${f.params.length} tham số nhưng được truyền ${args.length}`, line);
      const m = new Map(); f.params.forEach((p, i) => m.set(p.name, p.isRef && args[i].ref ? args[i].ref : { v: this.conv(args[i].v, p.t), t: p.t }));
      const r = yield* this.exec(f.body, [m]); this.depth--;
      return r && r.ret !== undefined ? this.conv(r.ret, f.t) : 0;
    }
    fmt(v, t, digits) {
      if (typeof v === 'string') return v;
      if (digits != null && t !== 'f' && [2, 8, 10, 16].includes(digits)) return digits === 10 ? String(Math.trunc(v)) : Math.trunc(v).toString(digits).toUpperCase();
      if (t === 'f') { if (Number.isNaN(v)) return 'nan'; if (!Number.isFinite(v)) return 'inf'; return v.toFixed(digits != null ? digits : 2); }
      return String(Math.trunc(v));
    }
    *call(n, sc) {
      const hw = this.hw, f = n.f;
      const A = function* (self) { const r = []; for (const a of n.args) r.push(yield* self.ev(a, sc)); return r; };
      if (f.k === 'mem') {
        const on = f.o.k === 'id' ? f.o.name : '';
        if (on === 'Robot' && this.hw.robot) {
          const result=this.hw.robot(f.name, yield* A(this), n.line);
          if(result?.pause){this.vt+=result.pause;yield {pause:result.pause};return 0;}
          return result;
        }
        if (on === 'Serial' || on === 'Serial2') {
          const args = yield* A(this);
          switch (f.name) {
            case 'begin': hw.serialOn = true; return 0;
            case 'print': case 'println': { const s = args.length ? this.fmt(args[0], this.typeOf(n.args[0], sc), args[1]) : ''; this.out(s + (f.name === 'println' ? '\n' : '')); return s.length; }
            case 'available': return 0; case 'read': return -1; case 'flush': return 0; case 'write': this.out(typeof args[0] === 'string' ? args[0] : String.fromCharCode(args[0])); return 1;
          }
          err(`Serial.${f.name} chưa được hỗ trợ trong mô phỏng`, n.line);
        }
        const obj = this.objs[on];
        if (!obj) err(`Không tìm thấy đối tượng “${on}”`, n.line);
        const args = yield* A(this);
        if (obj.cls === 'DHT') {
          switch (f.name) { case 'begin': return 0; case 'readTemperature': return hw.input('temp'); case 'readHumidity': return hw.input('hum'); case 'readTemperatureF': return hw.input('temp') * 9 / 5 + 32;
            case 'computeHeatIndex': return args[0]; }
        }
        if (obj.cls === 'Servo') {
          switch (f.name) {
            case 'attach': obj.pin = args[0]; obj.angle = obj.angle ?? 90; hw.servo && hw.servo(obj.pin, obj.angle); return 1;
            case 'write': { if (obj.pin == null) err(`Servo “${on}” chưa attach() vào chân nào`, n.line); let v = Math.trunc(args[0]); if (v > 180) v = Math.round((v - 544) / (2400 - 544) * 180); obj.angle = Math.max(0, Math.min(180, v)); hw.servo && hw.servo(obj.pin, obj.angle); return 0; }
            case 'writeMicroseconds': { obj.angle = Math.max(0, Math.min(180, Math.round((args[0] - 544) / (2400 - 544) * 180))); hw.servo && hw.servo(obj.pin, obj.angle); return 0; }
            case 'read': return obj.angle ?? 90;
            case 'attached': return obj.pin != null ? 1 : 0;
            case 'detach': obj.pin = null; return 0;
          }
        }
        err(`${obj.cls}.${f.name}() chưa được hỗ trợ trong mô phỏng`, n.line);
      }
      if (f.k !== 'id') err('Lời gọi hàm không hợp lệ', n.line);
      const name = f.name;
      if (this.prog.fns[name]) { const fn = this.prog.fns[name]; const args = [];
        for (let i = 0; i < n.args.length; i++) { const p = fn.params[i]; if (p && p.isRef && n.args[i].k === 'id') { const v = this.lookup(n.args[i].name, sc); args.push({ ref: v, v: v && v.v }); } else args.push({ v: yield* this.ev(n.args[i], sc) }); }
        return yield* this.callUser(fn, args, n.line); }
      const a = yield* A(this);
      switch (name) {
        case 'pinMode': hw.pinMode(a[0], a[1]); return 0;
        case 'digitalWrite': hw.write(a[0], a[1] ? 1 : 0); return 0;
        case 'digitalRead': return hw.read(a[0]);
        case 'analogWrite': hw.pwm(a[0], Math.max(0, Math.min(255, Math.trunc(a[1])))); return 0;
        case 'analogRead': return hw.analog(a[0]);
        case 'delay': { const ms = Math.max(0, Number(a[0]) || 0); this.vt += ms; yield { delay: ms }; return 0; }
        case 'delayMicroseconds': this.vt += (a[0] || 0) / 1000; return 0;
        case 'millis': return Math.floor(this.vt);
        case 'micros': return Math.floor(this.vt * 1000);
        case 'tone': hw.tone(a[0], a[1], a[2] != null ? this.vt + a[2] : Infinity); return 0;
        case 'noTone': hw.tone(a[0], 0, 0); return 0;
        case 'pulseIn': { const us = hw.pulse(a[0]); this.vt += us / 1000; return us; }
        case 'map': { const [x, i0, i1, o0, o1] = a; if (i1 === i0) err('map(): khoảng đầu vào không được bằng 0', n.line); return Math.trunc((x - i0) * (o1 - o0) / (i1 - i0) + o0); }
        case 'constrain': return Math.min(Math.max(a[0], a[1]), a[2]);
        case 'min': return Math.min(a[0], a[1]); case 'max': return Math.max(a[0], a[1]); case 'abs': return Math.abs(a[0]); case 'fabs': return Math.abs(a[0]);
        case 'sqrt': return Math.sqrt(a[0]); case 'pow': return Math.pow(a[0], a[1]); case 'sin': return Math.sin(a[0]); case 'cos': return Math.cos(a[0]); case 'tan': return Math.tan(a[0]);
        case 'floor': return Math.floor(a[0]); case 'ceil': return Math.ceil(a[0]); case 'round': return Math.round(a[0]); case 'log': return Math.log(a[0]); case 'exp': return Math.exp(a[0]); case 'atan2': return Math.atan2(a[0], a[1]);
        case 'isnan': return Number.isNaN(a[0]) ? 1 : 0;
        case 'random': return a.length === 1 ? Math.floor(Math.random() * a[0]) : Math.floor(a[0] + Math.random() * (a[1] - a[0]));
        case 'randomSeed': return 0;
        case 'bitRead': return (a[0] >> a[1]) & 1;
        case 'analogReadResolution': return 0;
      }
      err(`Hàm “${name}” chưa được khai báo (hoặc chưa được hỗ trợ trong mô phỏng)`, n.line);
    }
    *main() {
      for (const d of this.prog.g) {
        if (d.k === 'obj') { const args = []; for (const a of d.args) args.push(yield* this.ev(a, [])); this.objs[d.name] = { cls: d.cls, args }; if (!['DHT', 'Servo'].includes(d.cls)) err(`Thư viện ${d.cls} chưa được hỗ trợ trong mô phỏng`, d.line); continue; }
        const m = this.globals; yield* this.declare(d, { map: m, sc: [] });
        // khai báo const toàn cục: đánh dấu hằng
        if (d.constFlag) d.vars.forEach(v => { const x = m.get(v.name); if (x) x.c = true; });
      }
      yield* this.callUser(this.prog.fns.setup, [], 1);
      if (this.hw.singleLoop) return yield* this.callUser(this.prog.fns.loop, [], 1);
      for (;;) { yield* this.callUser(this.prog.fns.loop, [], 1); this.vt += 0.01; yield { tick: true }; }
    }
  }
  return { Machine, SimError, lex, parse };
})();
if (typeof module !== 'undefined') module.exports = ArduinoSim;

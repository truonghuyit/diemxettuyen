/* Lập trình kéo thả cho bài học Arduino (STEM Lab Việt Nam).
   Khối lệnh tiếng Việt -> mã Arduino C. Mã sinh ra được ghi vào ô soạn code của bài,
   nên nút Chạy, bộ mô phỏng (sim.js) và nút Wokwi/Velxio dùng chung một đường.
   Cần Blockly (Apache-2.0) đã nạp trước: /blockly/blockly_compressed.js + /blockly/vi.js */
(() => {
  const C = { pin: '#2f6f8f', time: '#7a4f9a', serial: '#3e7d4f', ctrl: '#b06a1a', math: '#475569', sense: '#0f766e', sound: '#b42318', motor: '#9a3412', top: '#181c1a' };
  const num = (name, value, min, max) => ({ type: 'field_number', name, value, min, max });
  const val = name => ({ type: 'input_value', name });
  const stmt = name => ({ type: 'input_statement', name });
  const dd = (name, opts) => ({ type: 'field_dropdown', name, options: opts.map(o => Array.isArray(o) ? o : [o, o]) });
  const S = (type, message0, args0, colour, extra) => Object.assign({ type, message0, args0, colour, previousStatement: null, nextStatement: null }, extra || {});
  const V = (type, message0, args0, colour) => ({ type, message0, args0, colour, output: null });
  const DEFS = [
    { type: 'ar_program', message0: 'Khi khởi động (setup) %1 Lặp mãi (loop) %2', args0: [stmt('SETUP'), stmt('LOOP')], colour: C.top, deletable: false },
    S('ar_pinmode', 'Đặt chân %1 là %2', [num('PIN', 13, 0, 39), dd('MODE', [['ngõ ra (OUTPUT)', 'OUTPUT'], ['ngõ vào (INPUT)', 'INPUT'], ['ngõ vào kéo lên (INPUT_PULLUP)', 'INPUT_PULLUP']])], C.pin),
    S('ar_dwrite', 'Ghi chân %1 mức %2', [num('PIN', 13, 0, 39), dd('V', [['CAO (bật)', 'HIGH'], ['THẤP (tắt)', 'LOW']])], C.pin),
    S('ar_dwrite_if', 'Ghi chân %1 CAO nếu %2 , ngược lại THẤP', [num('PIN', 2, 0, 39), val('COND')], C.pin, { inputsInline: true }),
    S('ar_awrite', 'Ghi PWM chân %1 giá trị (0–255) %2', [num('PIN', 9, 0, 39), val('V')], C.pin, { inputsInline: true }),
    S('ar_delay', 'Chờ %1 mili giây', [val('MS')], C.time, { inputsInline: true }),
    S('ar_serial', 'Mở Serial tốc độ %1', [dd('BAUD', ['9600', '115200'])], C.serial),
    S('ar_print', 'In ra Serial %1 %2', [val('V'), dd('NL', [['rồi xuống dòng', 'ln'], ['không xuống dòng', '']])], C.serial, { inputsInline: true }),
    S('ar_if', 'Nếu %1 thì %2', [val('COND'), stmt('DO')], C.ctrl),
    S('ar_ifelse', 'Nếu %1 thì %2 nếu không %3', [val('COND'), stmt('DO'), stmt('ELSE')], C.ctrl),
    S('ar_repeat', 'Lặp %1 lần %2', [num('N', 5, 1, 1000), stmt('DO')], C.ctrl),
    S('ar_break', 'Thoát khỏi vòng lặp', [], C.ctrl),
    S('ar_set', 'Đặt biến %1 = %2', [{ type: 'field_input', name: 'VAR', text: 'x' }, val('V')], C.math, { inputsInline: true }),
    S('ar_tone', 'Phát âm chân %1 tần số %2 Hz', [num('PIN', 8, 0, 39), val('F')], C.sound, { inputsInline: true }),
    S('ar_tone_ms', 'Phát âm chân %1 tần số %2 Hz trong %3 ms', [num('PIN', 8, 0, 39), val('F'), val('MS')], C.sound, { inputsInline: true }),
    S('ar_notone', 'Tắt âm chân %1', [num('PIN', 8, 0, 39)], C.sound),
    S('ar_servo', 'Quay servo chân %1 đến góc %2 độ', [num('PIN', 9, 0, 39), val('A')], C.motor, { inputsInline: true }),
    S('ar_while', 'Lặp khi %1 %2', [val('COND'), stmt('DO')], C.ctrl),
    V('ar_num', '%1', [num('N', 0)], C.math),
    V('ar_text', '“ %1 ”', [{ type: 'field_input', name: 'T', text: 'Xin chao' }], C.serial),
    V('ar_get', 'biến %1', [{ type: 'field_input', name: 'VAR', text: 'x' }], C.math),
    V('ar_level', '%1', [dd('V', [['THẤP (LOW)', 'LOW'], ['CAO (HIGH)', 'HIGH']])], C.pin),
    V('ar_dread', 'đọc chân số %1', [num('PIN', 7, 0, 39)], C.pin),
    V('ar_aread', 'đọc analog %1', [dd('PIN', ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'])], C.sense),
    V('ar_distance', 'khoảng cách siêu âm (cm) TRIG %1 ECHO %2', [num('TRIG', 9, 0, 39), num('ECHO', 10, 0, 39)], C.sense),
    V('ar_temp', 'nhiệt độ DHT22 (°C) chân %1', [num('PIN', 4, 0, 39)], C.sense),
    V('ar_hum', 'độ ẩm DHT22 (%) chân %1', [num('PIN', 4, 0, 39)], C.sense),
    V('ar_millis', 'thời gian đã chạy (ms)', [], C.time),
    V('ar_cmp', '%1 %2 %3', [val('A'), dd('OP', ['<', '>', '<=', '>=', '==', '!=']), val('B')], C.ctrl),
    V('ar_logic', '%1 %2 %3', [val('A'), dd('OP', [['và', '&&'], ['hoặc', '||']]), val('B')], C.ctrl),
    V('ar_arith', '%1 %2 %3', [val('A'), dd('OP', ['+', '-', '*', '/', '%']), val('B')], C.math),
    V('ar_map', 'đổi %1 từ %2 – %3 sang %4 – %5', [val('X'), val('A'), val('B'), val('C'), val('D')], C.math),
    V('ar_random', 'số ngẫu nhiên từ %1 đến %2', [val('A'), val('B')], C.math),
    V('ar_constrain', 'giới hạn %1 trong %2 – %3', [val('X'), val('A'), val('B')], C.math),
  ];
  DEFS.forEach(d => { if (d.output !== undefined || d.previousStatement !== undefined) d.inputsInline = d.inputsInline ?? true; });
  let defined = false;
  function define() { if (!defined) { Blockly.defineBlocksWithJsonArray(DEFS); defined = true; } }

  var SHADOW = SHADOWS();
  const TOOLBOX = { kind: 'categoryToolbox', contents: [
    ['Chân và thời gian', C.pin, ['ar_pinmode', 'ar_dwrite', 'ar_dwrite_if', 'ar_awrite', 'ar_delay', 'ar_level', 'ar_dread', 'ar_millis']],
    ['Serial', C.serial, ['ar_serial', 'ar_print', 'ar_text']],
    ['Điều kiện và lặp', C.ctrl, ['ar_if', 'ar_ifelse', 'ar_repeat', 'ar_while', 'ar_break', 'ar_cmp', 'ar_logic']],
    ['Biến và phép tính', C.math, ['ar_set', 'ar_get', 'ar_num', 'ar_arith', 'ar_map', 'ar_constrain', 'ar_random']],
    ['Cảm biến', C.sense, ['ar_aread', 'ar_distance', 'ar_temp', 'ar_hum']],
    ['Âm thanh', C.sound, ['ar_tone', 'ar_tone_ms', 'ar_notone']],
    ['Động cơ', C.motor, ['ar_servo']],
  ].map(([name, colour, types]) => ({ kind: 'category', name, colour, contents: types.map(type => ({ kind: 'block', type, ...(SHADOW[type] ? { inputs: SHADOW[type] } : {}) })) })) };

  // giá trị mặc định cho ô cắm (khối số/chuỗi có sẵn khi kéo ra)
  function SHADOWS() {
    const n = v => ({ shadow: { type: 'ar_num', fields: { N: v } } }), t = v => ({ shadow: { type: 'ar_text', fields: { T: v } } });
    return { ar_delay: { MS: n(1000) }, ar_awrite: { V: n(128) }, ar_print: { V: t('Xin chao') }, ar_tone: { F: n(1000) }, ar_tone_ms: { F: n(1000), MS: n(100) },
      ar_set: { V: n(0) }, ar_servo: { A: n(90) }, ar_random: { A: n(1), B: n(6) }, ar_constrain: { X: n(0), A: n(0), B: n(180) }, ar_cmp: { A: n(0), B: n(10) }, ar_arith: { A: n(1), B: n(1) }, ar_map: { X: n(0), A: n(0), B: n(1023), C: n(0), D: n(255) } };
  }

  // ---- sinh mã Arduino C ----
  function generate(ws) {
    const top = ws.getTopBlocks(true).find(b => b.type === 'ar_program');
    if (!top) return '// Kéo khối "Khi khởi động / Lặp mãi" vào vùng làm việc';
    const vars = {}, need = { dist: false, dht: null, servo: new Set() };
    const floaty = new Set(['ar_distance', 'ar_temp', 'ar_hum']);
    const isFloat = b => !!b && (floaty.has(b.type) || (b.type === 'ar_num' && !Number.isInteger(+b.getFieldValue('N'))) || (b.type === 'ar_arith' && (b.getFieldValue('OP') === '/' || isFloat(b.getInputTargetBlock('A')) || isFloat(b.getInputTargetBlock('B')))) || (b.type === 'ar_get' && vars[name(b)] === 'float'));
    const name = b => (b.getFieldValue('VAR') || 'x').trim().replace(/[^A-Za-z0-9_]/g, '_').replace(/^(\d)/, '_$1') || 'x';
    const v = (b, input, dflt = '0') => { const c = b.getInputTargetBlock(input); return c ? expr(c) : dflt; };
    function expr(b) {
      switch (b.type) {
        case 'ar_num': return String(+b.getFieldValue('N'));
        case 'ar_text': return JSON.stringify(String(b.getFieldValue('T')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D'));
        case 'ar_get': return name(b);
        case 'ar_level': return b.getFieldValue('V');
        case 'ar_dread': return `digitalRead(${b.getFieldValue('PIN')})`;
        case 'ar_aread': return `analogRead(${b.getFieldValue('PIN')})`;
        case 'ar_millis': return 'millis()';
        case 'ar_distance': need.dist = true; return `doKhoangCach(${b.getFieldValue('TRIG')}, ${b.getFieldValue('ECHO')})`;
        case 'ar_temp': need.dht = need.dht ?? b.getFieldValue('PIN'); return 'dht.readTemperature()';
        case 'ar_hum': need.dht = need.dht ?? b.getFieldValue('PIN'); return 'dht.readHumidity()';
        case 'ar_cmp': case 'ar_logic': case 'ar_arith': return `(${v(b, 'A')} ${b.getFieldValue('OP')} ${v(b, 'B')})`;
        case 'ar_map': return `map(${v(b, 'X')}, ${v(b, 'A')}, ${v(b, 'B')}, ${v(b, 'C')}, ${v(b, 'D')})`;
        case 'ar_random': return `random(${v(b, 'A')}, ${v(b, 'B')} + 1)`;
        case 'ar_constrain': return `constrain(${v(b, 'X')}, ${v(b, 'A')}, ${v(b, 'B')})`;
      }
      return '0';
    }
    function body(b, ind) {
      let out = '';
      for (; b; b = b.getNextBlock()) {
        if (b.isEnabled && !b.isEnabled()) continue;
        const p = b.getFieldValue && b.getFieldValue('PIN');
        switch (b.type) {
          case 'ar_pinmode': out += `${ind}pinMode(${p}, ${b.getFieldValue('MODE')});\n`; break;
          case 'ar_dwrite': out += `${ind}digitalWrite(${p}, ${b.getFieldValue('V')});\n`; break;
          case 'ar_dwrite_if': out += `${ind}digitalWrite(${p}, ${v(b, 'COND', '0')} ? HIGH : LOW);\n`; break;
          case 'ar_awrite': out += `${ind}analogWrite(${p}, ${v(b, 'V')});\n`; break;
          case 'ar_delay': out += `${ind}delay(${v(b, 'MS', '1000')});\n`; break;
          case 'ar_serial': out += `${ind}Serial.begin(${b.getFieldValue('BAUD')});\n`; break;
          case 'ar_print': out += `${ind}Serial.print${b.getFieldValue('NL')}(${v(b, 'V', '""')});\n`; break;
          case 'ar_if': out += `${ind}if (${v(b, 'COND', 'false')}) {\n${body(b.getInputTargetBlock('DO'), ind + '  ')}${ind}}\n`; break;
          case 'ar_ifelse': out += `${ind}if (${v(b, 'COND', 'false')}) {\n${body(b.getInputTargetBlock('DO'), ind + '  ')}${ind}} else {\n${body(b.getInputTargetBlock('ELSE'), ind + '  ')}${ind}}\n`; break;
          case 'ar_repeat': { const i = 'i' + ind.length; out += `${ind}for (int ${i} = 0; ${i} < ${b.getFieldValue('N')}; ${i}++) {\n${body(b.getInputTargetBlock('DO'), ind + '  ')}${ind}}\n`; break; }
          case 'ar_break': out += `${ind}break;\n`; break;
          case 'ar_set': { const n = name(b), c = b.getInputTargetBlock('V'); vars[n] = vars[n] === 'float' || isFloat(c) ? 'float' : 'long'; out += `${ind}${n} = ${v(b, 'V')};\n`; break; }
          case 'ar_tone': out += `${ind}tone(${p}, ${v(b, 'F', '1000')});\n`; break;
          case 'ar_tone_ms': out += `${ind}tone(${p}, ${v(b, 'F', '1000')}, ${v(b, 'MS', '100')});\n`; break;
          case 'ar_notone': out += `${ind}noTone(${p});\n`; break;
          case 'ar_servo': need.servo.add(p); out += `${ind}servo_${p}.write(${v(b, 'A', '90')});\n`; break;
          case 'ar_while': out += `${ind}while (${v(b, 'COND', 'false')}) {\n${body(b.getInputTargetBlock('DO'), ind + '  ')}${ind}}\n`; break;
        }
      }
      return out;
    }
    // chạy hai lượt để kiểu biến (long/float) ổn định trước khi in
    body(top.getInputTargetBlock('SETUP'), ''); body(top.getInputTargetBlock('LOOP'), '');
    const setup = body(top.getInputTargetBlock('SETUP'), '  '), loop = body(top.getInputTargetBlock('LOOP'), '  ');
    let head = '// Mã sinh từ khối lệnh – STEM Lab Việt Nam\n';
    if (need.dht != null) head += `#include <DHT.h>\nDHT dht(${need.dht}, DHT22);\n`;
    if (need.servo.size) head += '#include <Servo.h>\n' + [...need.servo].map(p => `Servo servo_${p};\n`).join('');
    head += Object.entries(vars).map(([n, t]) => `${t} ${n} = 0;\n`).join('');
    const helper = need.dist ? '\n// Đo khoảng cách (cm) bằng cảm biến siêu âm HC-SR04\nfloat doKhoangCach(int trig, int echo) {\n  digitalWrite(trig, LOW);\n  delayMicroseconds(2);\n  digitalWrite(trig, HIGH);\n  delayMicroseconds(10);\n  digitalWrite(trig, LOW);\n  long t = pulseIn(echo, HIGH);\n  return t * 0.0343 / 2;\n}\n' : '';
    return `${head}${helper}\nvoid setup() {\n${need.dht != null ? '  dht.begin();\n' : ''}${[...need.servo].map(p => `  servo_${p}.attach(${p});\n`).join('')}${setup}}\n\nvoid loop() {\n${loop}}\n`;
  }

  // ---- chương trình mẫu cho từng bài: [kiểu, {trường}, {ô cắm}] ----
  const N = x => ['ar_num', { N: x }], T = x => ['ar_text', { T: x }], G = x => ['ar_get', { VAR: x }], L = x => ['ar_level', { V: x }];
  const pm = (p, m) => ['ar_pinmode', { PIN: p, MODE: m }], dw = (p, x) => ['ar_dwrite', { PIN: p, V: x }], wait = ms => ['ar_delay', {}, { MS: typeof ms === 'number' ? N(ms) : ms }];
  const pr = (x, nl = 'ln') => ['ar_print', { NL: nl }, { V: typeof x === 'string' ? T(x) : x }], ser = b => ['ar_serial', { BAUD: String(b) }];
  const cmp = (a, op, b) => ['ar_cmp', { OP: op }, { A: a, B: b }], set = (n, x) => ['ar_set', { VAR: n }, { V: x }];
  const STARTERS = {
    'nhay-den-led': [[pm(13, 'OUTPUT'), ser(9600), pr('Bat dau nhay den')], [dw(13, 'HIGH'), pr('Den SANG'), wait(1000), dw(13, 'LOW'), pr('Den TAT'), wait(1000)]],
    'den-giao-thong': [[pm(4, 'OUTPUT'), pm(3, 'OUTPUT'), pm(2, 'OUTPUT'), pm(7, 'INPUT_PULLUP'), ser(9600)],
      [dw(4, 'LOW'), dw(3, 'LOW'), dw(2, 'HIGH'), pr('XANH'), ['ar_repeat', { N: 50 }, {}, { DO: [['ar_if', {}, { COND: cmp(['ar_dread', { PIN: 7 }], '==', L('LOW')) }, { DO: [pr('Nguoi di bo bam nut!'), ['ar_break']] }], wait(100)] }],
       dw(2, 'LOW'), dw(3, 'HIGH'), pr('VANG'), wait(2000), dw(3, 'LOW'), dw(4, 'HIGH'), pr('DO'), wait(4000)]],
    'den-tu-bat-khi-troi-toi': [[pm(9, 'OUTPUT'), ser(9600)],
      [set('anhSang', ['ar_aread', { PIN: 'A0' }]), pr('Anh sang: ', ''), pr(G('anhSang'), ''),
       ['ar_ifelse', {}, { COND: cmp(G('anhSang'), '<', N(400)) }, { DO: [set('doSang', ['ar_map', {}, { X: G('anhSang'), A: N(0), B: N(400), C: N(255), D: N(40) }]), ['ar_awrite', { PIN: 9 }, { V: G('doSang') }], pr('  -> Den BAT, do sang ', ''), pr(G('doSang'))],
         ELSE: [['ar_awrite', { PIN: 9 }, { V: N(0) }], pr('  -> Den TAT')] }], wait(300)]],
    'canh-bao-khoang-cach-sieu-am': [[pm(9, 'OUTPUT'), pm(10, 'INPUT'), pm(8, 'OUTPUT'), ser(9600)],
      [set('d', ['ar_distance', { TRIG: 9, ECHO: 10 }]), pr('Khoang cach: ', ''), pr(G('d'), ''), pr(' cm'),
       ['ar_ifelse', {}, { COND: cmp(G('d'), '<', N(10)) }, { DO: [['ar_tone', { PIN: 8 }, { F: N(2000) }], wait(200)],
         ELSE: [['ar_ifelse', {}, { COND: cmp(G('d'), '<', N(50)) }, { DO: [['ar_tone_ms', { PIN: 8 }, { F: N(2000), MS: N(100) }], wait(['ar_arith', { OP: '*' }, { A: G('d'), B: N(10) }])], ELSE: [['ar_notone', { PIN: 8 }], wait(300)] }]] }]]],
    'tram-nhiet-do-esp32': [[ser(115200), pm(2, 'OUTPUT'), pr('Tram quan trac khoi dong')],
      [set('nhietDo', ['ar_temp', { PIN: 4 }]), set('doAm', ['ar_hum', { PIN: 4 }]), pr('Nhiet do: ', ''), pr(G('nhietDo'), ''), pr(' C  |  Do am: ', ''), pr(G('doAm'), ''), pr(' %'),
       ['ar_dwrite_if', { PIN: 2 }, { COND: cmp(G('nhietDo'), '>', N(32)) }], wait(2000)]],
  };
  STARTERS['dieu-khien-servo-bang-bien-tro'] = [[ser(9600), pr('Xoay bien tro de dieu khien servo')],
    [set('giaTri', ['ar_aread', { PIN: 'A0' }]), set('goc', ['ar_map', {}, { X: G('giaTri'), A: N(0), B: N(1023), C: N(0), D: N(180) }]),
     ['ar_servo', { PIN: 9 }, { A: G('goc') }], pr(G('giaTri'), ''), pr(' ', ''), pr(G('goc')), wait(50)]];
  function toJSON(spec) {
    const one = ([type, fields, inputs, stmts]) => {
      const b = { type, fields: fields || {} }, ins = {};
      Object.entries(inputs || {}).forEach(([k, s]) => { ins[k] = { block: one(s) }; });
      Object.entries(stmts || {}).forEach(([k, list]) => { const c = chain(list); if (c) ins[k] = { block: c }; });
      if (Object.keys(ins).length) b.inputs = ins;
      return b;
    };
    const chain = list => { let first = null, prev = null; list.forEach(s => { const b = one(s); if (prev) prev.next = { block: b }; else first = b; prev = b; }); return first; };
    return chain;
  }
  function starter(slug) {
    const [setup, loop] = STARTERS[slug] || [[], []], chain = toJSON();
    const top = { type: 'ar_program', x: 20, y: 20, inputs: {} };
    const s = chain(setup), l = chain(loop);
    if (s) top.inputs.SETUP = { block: s }; if (l) top.inputs.LOOP = { block: l };
    return { blocks: { languageVersion: 0, blocks: [top] } };
  }

  // ---- gắn vào ô soạn code của bài ----
  window.LabBlocks = {
    generate, starter, STARTERS,
    attach(host, slug, onCode) {
      define();
      const ws = Blockly.inject(host, { toolbox: TOOLBOX, media: '/blockly/media/', sounds: false, trashcan: true, renderer: 'geras',
        move: { scrollbars: true, drag: true, wheel: true }, grid: { spacing: 22, length: 2, colour: '#d7dbd6', snap: true },
        zoom: { controls: true, startScale: innerWidth < 640 ? 0.58 : 0.7, minScale: 0.4, maxScale: 1.6 } });
      const key = 'lab:blocks:' + slug;
      let saved = null; try { saved = JSON.parse(localStorage.getItem(key)); } catch (e) {}
      Blockly.serialization.workspaces.load(saved || starter(slug), ws);
      const emit = () => { const code = generate(ws); onCode(code); try { localStorage.setItem(key, JSON.stringify(Blockly.serialization.workspaces.save(ws))); } catch (e) {} };
      ws.addChangeListener(e => { if (e.isUiEvent) return; emit(); });
      new ResizeObserver(() => Blockly.svgResize(ws)).observe(host);
      emit();
      return { ws, reset() { ws.clear(); Blockly.serialization.workspaces.load(starter(slug), ws); emit(); } };
    }
  };
})();

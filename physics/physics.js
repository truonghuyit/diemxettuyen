(() => {
  const $ = s => document.querySelector(s);
  const bench = $('.bench');
  const model = bench?.dataset.model;
  if (!model) return;
  const gmax = +bench.dataset.gmax, px = +bench.dataset.px;
  const inputs = [...bench.querySelectorAll('input[type=range]')];
  const fmt = x => x.toLocaleString('vi-VN', {maximumFractionDigits: 4});
  const scene = $('#scene'), play = $('#play'), needle = $('#needle');
  const records = [];
  let a, b, value, elapsed, running, last, frame;
  const motion = model === 'chuyen-dong-thang-deu';
  const ohm = model === 'dinh-luat-ohm';
  const txt = (x, y, s, cls) => '<text x="' + x + '" y="' + y + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + s + '</text>';

  function draw() {
    if (ohm) {
      // mạch nối tiếp: nguồn – điện trở – ampe kế; chấm đỏ là chiều dòng điện quy ước
      scene.innerHTML =
        '<path d="M70 125V60H190M310 60H430V113M430 157V210H70V145"/>' +
        '<path id="current" class="red" stroke-width="7" stroke-dasharray="0.1 40" d="M70 125V60H430V210H70V145"/>' +
        '<rect class="paper" x="190" y="46" width="120" height="28" rx="2"/>' +
        '<path class="thin" d="M200 60h10l6-9 10 18 10-18 10 18 10-18 10 18 6-9h18"/>' +
        '<path stroke-width="3" d="M50 125h40"/><path stroke-width="7" d="M60 145h20"/>' +
        '<circle class="paper" cx="430" cy="135" r="22"/>' + txt(430, 141, 'A') +
        txt(250, 34, 'R = ' + fmt(b) + ' Ω') + txt(132, 141, 'U = ' + fmt(a) + ' V') +
        txt(38, 122, '+') + txt(38, 152, '−') + txt(370, 48, a ? 'I →' : 'I = 0');
      $('#current').style.visibility = a ? 'visible' : 'hidden';
    } else if (motion) {
      let ticks = '';
      for (let i = 0; i <= 100; i += 5) {
        const x = 40 + i * 4.2, major = i % 10 === 0;
        ticks += '<path class="thin" d="M' + x + ' 190v' + (major ? 14 : 7) + '"/>' + (major ? txt(x, 224, i) : '');
      }
      scene.innerHTML = ticks + '<path d="M40 190H460"/>' + txt(250, 252, 'vị trí (m)') +
        '<g id="car"><path class="paper" d="M-34 170v-18l10-14h26l12 14 18 4v14Z"/><path class="thin" d="M-20 152h12v-10M0 152v-10"/>' +
        '<circle class="paper" cx="-18" cy="172" r="8"/><circle class="paper" cx="18" cy="172" r="8"/>' +
        '<path class="red" stroke-width="2" d="M0 180v24"/></g>' + txt(250, 60, '', 'clock').replace('<text', '<text id="clock"');
    } else {
      const L = a * 98, y = 30 + L;
      let hatch = '';
      for (let x = 184; x <= 316; x += 12) hatch += '<path class="thin" d="M' + x + ' 30l-10-12"/>';
      scene.innerHTML = hatch + '<path stroke-width="3" d="M174 30H326"/><path class="dash" d="M250 30V256"/>' +
        '<g id="bob"><path class="thin" d="M250 30V' + y + '"/><circle class="fillink" cx="250" cy="' + y + '" r="13"/></g>' +
        txt(372, Math.min(30 + L / 2, 220), 'ℓ = ' + fmt(a) + ' m') + txt(372, Math.min(30 + L / 2, 220) + 24, 'g = ' + fmt(b) + ' m/s²');
    }
    position();
  }
  function position() {
    if (ohm) $('#current').style.strokeDashoffset = -elapsed * 160 * value;
    else if (motion) {
      $('#car').setAttribute('transform', 'translate(' + (40 + 4.2 * a * elapsed) + ' 0)');
      $('#clock').textContent = 't = ' + fmt(+elapsed.toFixed(2)) + ' s   ·   s = ' + fmt(+(a * elapsed).toFixed(2)) + ' m';
    } else $('#bob').setAttribute('transform', 'rotate(' + (8 * Math.cos(2 * Math.PI * elapsed / value)) + ' 250 30)');
  }
  function pause() {
    cancelAnimationFrame(frame);
    running = false;
    play.textContent = motion && elapsed >= b ? 'Chạy từ đầu' : elapsed ? 'Tiếp tục' : 'Chạy';
  }
  function tick(now) {
    elapsed += (now - last) / 1000;
    last = now;
    if (motion) elapsed = Math.min(elapsed, b);
    position();
    if (motion && elapsed >= b) pause();
    else frame = requestAnimationFrame(tick);
  }
  play.onclick = () => {
    if (running) return pause();
    if (motion && elapsed >= b) elapsed = 0;
    running = true;
    play.textContent = 'Tạm dừng';
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  function update() {
    [a, b] = inputs.map(el => el.valueAsNumber);
    inputs.forEach(el => el.previousElementSibling.value = fmt(el.valueAsNumber) + ' ' + el.dataset.unit);
    value = ohm ? a / b : motion ? a * b : 2 * Math.PI * Math.sqrt(a / b);
    $('#result').textContent = fmt(value) + ' ' + (ohm ? 'A' : motion ? 'm' : 's');
    needle.style.transform = 'rotate(' + (-60 + 120 * Math.min(value / gmax, 1)) + 'deg)';
    elapsed = motion ? b : 0;
    pause();
    draw();
    play.disabled = ohm && !a;
  }
  inputs.forEach(el => el.oninput = update);
  $('#reset').onclick = () => { inputs.forEach(el => el.value = el.defaultValue); update(); };

  // đồ thị kết quả theo đại lượng đặt trên trục ngang
  function plot() {
    const W = 360, H = 240, L = 44, R = 14, T = 14, B = 34;
    const xin = inputs[px], xmax = +xin.max;
    const pts = records.map(r => [r[px], r[2]]).sort((p, q) => p[0] - q[0]);
    const raw = Math.max(...pts.map(p => p[1])) || 1;
    const unit = 10 ** Math.floor(Math.log10(raw / 4));
    const step = [1, 2, 2.5, 5, 10].map(m => m * unit).find(v => v * 4 >= raw * 1.05);
    const top = step * 4;
    const X = v => L + (W - L - R) * v / xmax, Y = v => H - B - (H - T - B) * v / top;
    let g = '';
    for (let i = 0; i <= 4; i++) {
      const yv = top * i / 4, xv = xmax * i / 4;
      g += '<path class="gl" d="M' + L + ' ' + Y(yv) + 'H' + (W - R) + 'M' + X(xv) + ' ' + T + 'V' + (H - B) + '"/>' +
        '<text x="' + (L - 8) + '" y="' + (Y(yv) + 4) + '" style="text-anchor:end">' + fmt(+yv.toPrecision(2)) + '</text>' +
        '<text x="' + X(xv) + '" y="' + (H - B + 16) + '">' + fmt(+xv.toPrecision(3)) + '</text>';
    }
    const line = pts.length > 1 ? '<polyline class="ln" points="' + pts.map(p => X(p[0]) + ',' + Y(p[1])).join(' ') + '"/>' : '';
    $('#plot').innerHTML = g + '<path class="ax" d="M' + L + ' ' + T + 'V' + (H - B) + 'H' + (W - R) + '"/>' + line +
      pts.map(p => '<circle cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '" r="4.5"/>').join('');
  }
  function journal() {
    $('#journal').hidden = !records.length;
    $('#save').disabled = records.length >= 20;
    $('#status').textContent = records.length ? records.length + '/20 lần đo. Tải bảng trước khi rời trang.' : 'Chưa có lần đo nào. Ghi tối đa 20 lần, tải bảng trước khi rời trang.';
    $('tbody').innerHTML = records.map((row, i) => '<tr><td>' + (i + 1) + '</td>' + row.map(n => '<td>' + fmt(n) + '</td>').join('') + '</tr>').join('');
    if (records.length) plot();
  }
  $('#save').onclick = () => { records.push([a, b, value]); journal(); };
  $('#undo').onclick = () => { records.pop(); journal(); };
  $('#export').onclick = () => {
    const headers = [...document.querySelectorAll('#journal th')].map(el => el.textContent);
    const csv = [headers, ...records.map((row, i) => [i + 1, ...row.map(fmt)])].map(row => row.join(';')).join('\r\n');
    const link = document.createElement('a');
    link.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent('\uFEFF' + csv);
    link.download = model + '.csv';
    link.click();
  };
  update();
})();

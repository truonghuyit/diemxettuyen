(() => {
  const $ = s => document.querySelector(s);
  const model = $('.bench')?.dataset.model;
  if (!model) return;
  const inputs = [...document.querySelectorAll('input[type=range]')];
  const fmt = x => x.toLocaleString('vi-VN',{maximumFractionDigits:4});
  const scene = $('#scene'), play = $('#play');
  const records = [];
  let a,b,value,elapsed,running,last,frame;
  const motion = model === 'chuyen-dong-thang-deu';
  const ohm = model === 'dinh-luat-ohm';
  function draw() {
    const note = (x,y,s) => '<text x="'+x+'" y="'+y+'">'+s+'</text>';
    if (ohm) {
      scene.innerHTML = '<path d="M65 115V55H185M315 55H435V205H65V135"/>'+
        '<path stroke="#ffbe65" d="M38 115H92M50 135H80"/>'+
        '<rect x="185" y="39" width="130" height="32" fill="#103a45"/>'+
        '<path id="current" stroke="#ffbe65" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 37" d="M65 115V55H435V205H65V135"/>'+
        note(250,28,fmt(b)+' Ω')+note(130,133,fmt(a)+' V')+note(24,119,'+')+note(24,143,'−')+
        note(250,142,a ? 'I →' : 'I = 0');
      $('#current').style.visibility = a ? 'visible':'hidden';
    } else if (motion) {
      let ticks = '';
      for(let i=0;i<=100;i+=10) ticks += '<path d="M'+(40+i*4.2)+' 165v12"/>'+note(40+i*4.2,201,i);
      scene.innerHTML = ticks+'<path d="M40 165H460"/>'+note(250,240,'Quãng đường (m)')+
        '<g id="car"><path fill="#ffbe65" d="M-32 142l6-21h27l12 12 18 3v16h-63Z"/>'+
        '<circle cx="-18" cy="155" r="9"/><circle cx="18" cy="155" r="9"/>'+
        '<path stroke="#ffbe65" d="M0 155v24"/></g><text x="250" y="65" id="clock"></text>';
    } else {
      scene.innerHTML = '<path d="M164 26H336"/><path stroke-dasharray="4 6" opacity=".5" d="M250 26V250"/>'+
        '<g id="bob"><path d="M250 26v'+a*98+'"/><circle cx="250" cy="'+(26+a*98)+'" r="13" fill="#ffbe65"/></g>'+
        note(380,135,fmt(a)+' m');
    }
    position();
  }
  function position() {
    if (ohm) $('#current').style.strokeDashoffset = -elapsed * 160 * value;
    else if (motion) {
      $('#car').setAttribute('transform','translate('+(40+4.2*a*elapsed)+' 0)');
      $('#clock').textContent = fmt(+elapsed.toFixed(2))+' s  ·  '+fmt(+(a*elapsed).toFixed(2))+' m';
    } else $('#bob').setAttribute('transform','rotate('+(8*Math.cos(2*Math.PI*elapsed/value))+' 250 26)');
  }
  function pause() {
    cancelAnimationFrame(frame);
    running = false;
    play.textContent = motion && elapsed >= b ? 'Chạy từ đầu' : elapsed ? 'Tiếp tục' : 'Chạy';
  }
  function tick(now) {
    elapsed += (now-last)/1000;
    last = now;
    if (motion) elapsed = Math.min(elapsed,b);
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
    [a,b] = inputs.map(el => el.valueAsNumber);
    inputs.forEach(el => el.previousElementSibling.value = fmt(el.valueAsNumber)+' '+el.dataset.unit);
    value = ohm ? a/b : motion ? a*b : 2*Math.PI*Math.sqrt(a/b);
    $('#result').textContent = fmt(value)+' '+(ohm?'A':motion?'m':'s');
    elapsed = motion ? b : 0;
    pause();
    draw();
    play.disabled = ohm && !a;
  }
  inputs.forEach(el => el.oninput = update);
  $('#reset').onclick = () => { inputs.forEach(el => el.value=el.defaultValue); update(); };
  function journal() {
    $('#journal').hidden = !records.length;
    $('#save').disabled = records.length >= 20;
    $('#status').textContent = records.length+'/20 lần đo. Tải bảng trước khi rời trang.';
    $('tbody').innerHTML = records.map(row => '<tr>'+row.map(n=>'<td>'+fmt(n)+'</td>').join('')+'</tr>').join('');
  }
  $('#save').onclick = () => { records.push([a,b,value]); journal(); };
  $('#undo').onclick = () => { records.pop(); journal(); };
  $('#export').onclick = () => {
    const headers = [...document.querySelectorAll('th')].map(el=>el.textContent);
    const csv = [headers,...records.map(row=>row.map(fmt))].map(row=>row.join(';')).join('\r\n');
    const link = document.createElement('a');
    link.href = 'data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFF'+csv);
    link.download = model+'.csv';
    link.click();
  };
  update();
})();

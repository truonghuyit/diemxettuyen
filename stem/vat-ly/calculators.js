// Số đo và các phép tính của bảng thực hành, độc lập với đồng hồ mô phỏng.
(() => {
  const box = document.querySelector('[data-calc]');
  if (!box) return;
  const key = box.dataset.calc;
  const fields = [...box.querySelectorAll('input, textarea, select')];
  const answer = box.querySelector('#answer'), drawing = box.querySelector('#drawing');
  const defaults = fields.map(el => el.value);
  const PI = Math.PI, rad = deg => deg * PI / 180;
  function check(ok, message) { if (!ok) throw new Error(message); }
  function number(raw) {
    const text = raw.trim().replace('−','-').replace(',', '.');
    check(/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(text), 'Nhập số thập phân, ví dụ 2,5 hoặc −3.');
    const n = Number(text);
    check(Math.abs(n) <= 1e12 && (!n || Math.abs(n) >= 1e-12), 'Dùng số 0 hoặc độ lớn từ 10⁻¹² đến 10¹².');
    return n;
  }
  function fmt(n) {
    if (n === 0) return '0';
    const text = Math.abs(n) < 0.00001 || Math.abs(n) >= 1e10
      ? n.toExponential(5).replace('.',',')
      : (+n.toPrecision(9)).toLocaleString('vi-VN',{maximumFractionDigits:9,useGrouping:false});
    return text.replaceAll('-', '−');
  }
  const positive = (...values) => check(values.every(n => n > 0),'Các đại lượng này phải lớn hơn 0.');
  const magnitude = (...values) => check(values.every(n => n >= 0),'Độ lớn và thời gian không được âm.');
  const angle = a => check(a >= 0 && a <= 180,'Góc giữa hai vectơ nằm trong khoảng 0° đến 180°.');
  function result(label, n, unit, ...notes) {
    answer.replaceChildren();
    for (const [i, text] of [label,fmt(n)+' '+unit,...notes].entries()) {
      const el = document.createElement(i === 1 ? 'strong' : 'p');
      el.textContent = text;
      answer.append(el);
    }
  }
  const calculators = {
    'tinh-quang-duong'(u,a,t) {
      magnitude(t);
      const v = u+a*t, dx = (u+v)*t/2;
      const reverse = u*v < 0;
      const first = reverse ? -u*u/(2*a) : 0;
      result('Quãng đường',Math.abs(first)+Math.abs(dx-first),'m',
        'Vận tốc cuối v₀ + at = '+fmt(v)+' m/s',
        'Độ dịch chuyển v₀t + at²/2 = '+fmt(dx)+' m',
        reverse ? 'Đổi chiều sau '+fmt(-u/a)+' s. Hai chặng dài '+fmt(Math.abs(first))+' m và '+fmt(Math.abs(dx-first))+' m.'
                : 'Vật không đổi chiều. Lấy độ lớn của độ dịch chuyển.');
    },
    'tinh-dong-nang-the-nang'(m,v,h,g) {
      positive(m,g); magnitude(v);
      const k = m*v*v/2, p = m*g*h;
      result('Cơ năng',k+p,'J','Động năng ½mv² = '+fmt(k)+' J','Thế năng mgh = '+fmt(p)+' J');
    },
    'tinh-cong-cong-suat'(f,s,a,t) {
      positive(t); magnitude(f,s); angle(a);
      const part = a === 90 ? 0 : f*Math.cos(rad(a));
      result('Công của lực',part*s,'J','Thành phần dọc hướng đi F cos α = '+fmt(part)+' N',
        'Công suất trung bình A/t = '+fmt(part*s/t)+' W');
    },
    'tinh-moment-luc'(f,r,a) {
      magnitude(f,r); angle(a);
      const d = a === 180 ? 0 : r*Math.sin(rad(a));
      result('Độ lớn moment lực',f*d,'N·m','Cánh tay đòn r sin α = '+fmt(d)+' m','M = '+fmt(f)+' × '+fmt(d)+' N·m');
    },
    'ti-so-truyen-banh-rang'(z1,z2,n) {
      positive(z1,z2); magnitude(n);
      check([z1,z2].every(Number.isInteger),'Số răng phải là số nguyên.');
      result('Tỉ số truyền i',z2/z1,'','i = '+fmt(z2)+' / '+fmt(z1),
        'Tốc độ đầu ra n₁/i = '+fmt(n*z1/z2)+' RPM',
        n ? 'Hai bánh quay ngược chiều. '+(z2>z1?'Giảm tốc.':z2<z1?'Tăng tốc.':'Cùng tốc độ.') : 'Hai bánh đứng yên.');
    },
    'tinh-toc-do-quay-rpm'(n,t) {
      magnitude(n); positive(t);
      result('Tốc độ quay',60*n/t,'RPM','Tần số N/t = '+fmt(n/t)+' Hz','Tốc độ góc 2πf ≈ '+fmt(2*PI*n/t)+' rad/s');
    },
    'tinh-duong-kinh-banh-xe'(s,n) {
      positive(s,n);
      result('Đường kính lăn',s/n/PI,'cm','Chu vi s/N = '+fmt(s/n)+' cm','Bán kính ≈ '+fmt(s/n/PI/2)+' cm');
    },
    'quang-duong-robot'(d,n,t) {
      positive(d); magnitude(n,t);
      const speed = PI*d*n/60;
      result('Quãng đường đi thẳng',speed*t,'cm','Số vòng nt/60 = '+fmt(n*t/60),
        'Tốc độ πDn/60 ≈ '+fmt(speed)+' cm/s','Tương đương '+fmt(speed*t/100)+' m.');
    },
    'goc-quay-robot'(left,right,width) {
      positive(width);
      const turn = (right-left)/width;
      result('Góc đổi hướng',turn*180/PI,'°','(sᵣ − sₗ)/B ≈ '+fmt(turn)+' rad',
        turn ? (turn>0?'Quay trái':'Quay phải')+(left === -right?' tại chỗ.':'.') : 'Góc quay tổng bằng 0.',
        'Quãng đường có dấu của trung điểm trục bánh = '+fmt((left+right)/2)+' cm');
    },
    'con-lac-don'(l,g,n,t) {
      positive(l,g,n,t);
      check(Number.isInteger(n),'Nhập số nguyên dao động toàn phần.');
      const period = 2*PI*Math.sqrt(l/g);
      result('Chu kì lí thuyết',period,'s','Chu kì đo t/N = '+fmt(t/n)+' s',
        'Độ lệch so với lí thuyết ≈ '+fmt(Math.abs(t/n-period)/period*100)+' %',
        'Tần số lí thuyết 1/T ≈ '+fmt(1/period)+' Hz');
    }
  };

  function measurement(raw, instrument, unit) {
    const values = raw.trim().split(/[\s;]+/).map(number);
    check(values.length >= 2 && values.length <= 1000, 'Nhập từ 2 đến 1 000 lần đo.');
    magnitude(instrument);
    if (unit === 'Không đơn vị') unit = '';
    const mean = list => list.reduce((sum,v)=>sum+v,0)/list.length;
    const measured = mean(values);
    const avg = Math.abs(measured) <= 1e-14*Math.max(...values.map(Math.abs)) ? 0 : measured;
    const deviation = mean(values.map(x => Math.abs(x-avg)));
    const total = deviation+instrument;
    result('Giá trị trung bình của '+values.length+' lần đo',avg,unit,
      'Độ lệch tuyệt đối trung bình = '+fmt(deviation)+' '+unit,
      'Sai số tuyệt đối = '+fmt(deviation)+' + '+fmt(instrument)+' = '+fmt(total)+' '+unit,
      'Kết quả trước khi làm tròn ('+fmt(avg)+' ± '+fmt(total)+') '+unit,
      avg === 0 ? 'Trung bình bằng 0 nên không xác định sai số tỉ đối.'
        : 'Sai số tỉ đối ≈ '+fmt(100*total/Math.abs(avg))+' %');
  }

  const units = JSON.parse(box.querySelector('#units')?.textContent || 'null');
  function setUnits() {
    const names = Object.keys(units[fields[0].value]);
    fields.slice(2).forEach((select,i) => {
      select.replaceChildren(...names.map(name=>new Option(name,name)));
      select.selectedIndex = i;
    });
  }
  function convert(group,v,from,to) {
    const rates = units[group];
    const offset = u => ({'°C':273.15,'°F':459.67}[u] || 0);
    const base = (v+offset(from))*rates[from];
    check(group !== 'Nhiệt độ' || base >= 0, 'Nhiệt độ không thể thấp hơn 0 K.');
    const converted = base/rates[to]-offset(to);
    result('Giá trị quy đổi',Math.abs(converted)<1e-12 && offset(to) ? 0 : converted,to,
      'Giá trị ban đầu '+fmt(v)+' '+from,
      group === 'Nhiệt độ' ? 'Nhiệt độ tuyệt đối '+fmt(base)+' K' : 'Hệ số nhân ≈ '+fmt(rates[from]/rates[to]));
  }
  const blue = '#1d2b5c', red = '#ca342a';
  function figure(markup) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 340" role="img" aria-label="'+
      document.querySelector('h1').textContent+'" font-family="Arial" font-size="16" fill="'+blue+'">'+
      '<rect width="560" height="340" fill="#fffef9"/>'+markup+'</svg>';
    drawing.innerHTML = svg;
    const link = document.createElement('a');
    link.href = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    link.download = key+'.svg';
    link.textContent = 'Tải bản vẽ SVG';
    drawing.append(link);
  }
  function text(x,y,label,anchor='middle') {
    return '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+label+'</text>';
  }
  function lines(raw,max) {
    const rows = raw.trim().split(/\n+/).map(row => row.trim().split(/\s+/));
    check(rows.length <= max,'Nhập tối đa '+max+' dòng.');
    return rows;
  }
  function graph(raw) {
    const points = lines(raw,200).map(row => {
      check(row.length === 2,'Mỗi dòng gồm hai số, ví dụ 2 4,5.');
      return row.map(number);
    });
    check(points.length >= 2,'Cần ít nhất hai mốc thời gian.');
    const start = points[0][0], end = points.at(-1)[0];
    magnitude(start);
    let distance = 0, shift = 0;
    for (let i=1;i<points.length;i++) {
      const [t,u] = points[i-1], [next,v] = points[i], dt = next-t;
      check(dt>0,'Thời gian phải tăng ở dòng '+(i+1)+'.');
      const dx = (u+v)*dt/2;
      shift += dx;
      // Khi đổi chiều, cộng diện tích tuyệt đối của hai tam giác.
      distance += u*v<0 ? dt*(u*u+v*v)/(2*Math.abs(v-u)) : Math.abs(dx);
    }
    result('Tổng quãng đường',distance,'m','Độ dịch chuyển = '+fmt(shift)+' m',
      'Vận tốc trung bình = '+fmt(shift/(end-start))+' m/s','Tốc độ trung bình = '+fmt(distance/(end-start))+' m/s');
    const speeds = points.map(p=>p[1]);
    const low = Math.min(0,...speeds), high = Math.max(0,...speeds) || (low ? 0 : 1);
    const x = t=>90+(t-start)*420/(end-start), y = v=>282-(v-low)*240/(high-low);
    let svg = text(18,22,'v (m/s)','start')+text(546,332,'t (s)','end');
    const tick = n => fmt(+n.toPrecision(4));
    for(let i=0;i<=4;i++) {
      const t = start+(end-start)*i/4, v = low+(high-low)*i/4;
      svg += '<path stroke="#d9dbe4" d="M'+x(t)+' 42V282M90 '+y(v)+'H510"/>'+
        text(x(t),308,tick(t))+text(82,y(v)+5,tick(v),'end');
    }
    const path = points.map(([t,v])=>x(t)+','+y(v)).join(' ');
    svg += '<polygon points="90,'+y(0)+' '+path+' 510,'+y(0)+'" fill="#889bd4" opacity=".25"/>'+
      '<path stroke="'+blue+'" d="M90 42V282M90 '+y(0)+'H520"/>'+
      '<polyline points="'+path+'" fill="none" stroke="'+blue+'" stroke-width="3"/>';
    for (const [t,v] of points) svg += '<circle fill="'+red+'" cx="'+x(t)+'" cy="'+y(v)+'" r="4"><title>'+fmt(t)+' s, '+fmt(v)+' m/s</title></circle>';
    figure(svg);
  }

  function forces(raw) {
    const list = lines(raw,12).map(row=>{
      check(row.length===3 && /^[\p{L}\p{N}_]{1,10}$/u.test(row[0]),'Mỗi dòng gồm tên ngắn không dấu cách, độ lớn và góc. Ví dụ P 10 270.');
      const f = number(row[1]), a = rad(number(row[2])%360);
      magnitude(f);
      return {name:row[0], x:f*Math.cos(a), y:f*Math.sin(a), f};
    });
    const maximum = Math.max(...list.map(l=>l.f));
    function sum(axis) {
      const total = list.reduce((s,l)=>s+l[axis],0);
      return Math.abs(total) <= maximum*1e-14 ? 0 : total;
    }
    const fx=sum('x'), fy=sum('y'), length=Math.hypot(fx,fy);
    result('Độ lớn hợp lực',length,'N','ΣFₓ = '+fmt(fx)+' N · ΣFᵧ = '+fmt(fy)+' N',
      length ? 'Hướng hợp lực ≈ '+fmt((Math.atan2(fy,fx)*180/PI+360)%360)+'° (mũi tên đỏ).' : 'Các lực cân bằng.');
    const scale = 112/(Math.max(maximum,length)||1);
    let svg = '<path stroke="#bbc0d3" stroke-dasharray="5 5" d="M40 168H520M280 20V320"/>'+
      text(534,173,'x')+text(297,23,'y');
    if (length) list.push({name:'ΣF',x:fx,y:fy,f:length,total:true});
    for (const {name,x,y,f,total} of list) {
      if (!f) continue;
      const size = f*scale, color = total ? red : blue;
      const head = Math.min(10,size/2);
      // Giữ nhãn lệch khỏi thân mũi tên khi các lực cùng phương.
      const side = total ? 17 : -15;
      const labelX = 280 + (size+12)*x/f + side*y/f;
      const labelY = 173 - (size+12)*y/f + side*x/f;
      svg += '<g transform="translate(280 168) rotate('+(-Math.atan2(y,x)*180/PI)+')" fill="'+color+'">'+
        '<path stroke="'+color+'" stroke-width="'+(total?3:2)+'" d="M0 0H'+size+'"/>'+
        '<path d="M'+size+' 0l-'+head+' -5v10Z"/></g>'+
        '<g fill="'+color+'">'+text(labelX,labelY,name)+'</g>';
    }
    figure(svg+'<circle cx="280" cy="168" r="4"/>');
  }

  function velocity(raw) {
    const mode = fields[0].selectedIndex;
    fields.forEach((el,i) => el.parentElement.hidden = ![[0,1,2,3],[0,1,3,4],[0,3,5]][mode].includes(i));
    const t = number(raw[3]);
    positive(t);
    if (mode === 2) {
      const dx = number(raw[5]);
      return result('Vận tốc trung bình',dx/t,'m/s','Δx/t = '+fmt(dx)+' / '+fmt(t),
        'Tương đương '+fmt(3.6*dx/t)+' km/h.');
    }
    const u = number(raw[1]), v = mode ? u+number(raw[4])*t : number(raw[2]);
    const notes = ['Vận tốc trung bình (v₀ + v)/2 = '+fmt((u+v)/2)+' m/s',
      'Độ dịch chuyển = '+fmt((u+v)*t/2)+' m'];
    if (mode) result('Vận tốc cuối',v,'m/s','v = '+fmt(u)+' + ('+fmt(number(raw[4]))+') × '+fmt(t),...notes);
    else result('Gia tốc',(v-u)/t,'m/s²','a = ('+fmt(v)+' − ('+fmt(u)+')) / '+fmt(t),...notes);
  }
  function update() {
    drawing.replaceChildren();
    try {
      const raw = fields.map(f=>f.value);
      if (units) convert(raw[0],number(raw[1]),raw[2],raw[3]);
      else if (key==='tinh-van-toc-gia-toc') velocity(raw);
      else if (key==='ve-so-do-luc') forces(raw[0]);
      else if (key==='do-thi-van-toc-thoi-gian') graph(raw[0]);
      else if (key==='sai-so-phep-do') measurement(raw[0],number(raw[1]),raw[2]);
      else calculators[key](...raw.map(number));
    } catch (e) {
      answer.textContent = e.message;
    }
  }
  if (units) {
    setUnits();
    fields[0].addEventListener('input',setUnits);
    box.querySelector('#swap').onclick = () => {
      [fields[2].value, fields[3].value] = [fields[3].value, fields[2].value];
      update();
    };
  }
  box.querySelector('#sample').onclick = () => {
    fields.forEach((f,i)=>f.value=defaults[i]);
    if (units) setUnits();
    update();
  };
  fields.forEach(f=>f.addEventListener('input',update));
  update();
})();

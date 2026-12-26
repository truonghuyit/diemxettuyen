(() => {
  const form = document.querySelector('.bench form');
  if (!form) return;
  const key = document.body.dataset.tool;
  const fields = [...form.querySelectorAll('input,textarea,select')];
  const scope = document.querySelector('#scope'), answer = document.querySelector('#answer');
  const fmt = n => n === 0 ? '0' : (Math.abs(n) >= 1e9 || (n && Math.abs(n)<1e-5)
    ? n.toExponential(5).replace('.',',') : n.toLocaleString('vi-VN',{maximumSignificantDigits:7,useGrouping:false})).replaceAll('-','−');
  const option = i => fields[i].selectedIndex;
  function check(ok, msg) { if (!ok) throw new Error(msg); }
  function number(value) {
    const text = value.trim().replace(',','.');
    check(/^(?:\d+\.?\d*|\.\d+)$/.test(text),'Nhập số không âm, ví dụ 3,3.');
    const n = Number(text);
    check(n <= 1e9 && (n === 0 || n >= 1e-9),'Nhập 0 hoặc giá trị từ 10⁻⁹ đến 10⁹.');
    return n;
  }
  function positive(...values) { check(values.every(x=>x>0),'Các đại lượng trong phép chia và thông số linh kiện phải lớn hơn 0.'); }
  function whole(...values) { check(values.every(Number.isInteger),'Số lượng, mã và số xung phải là số nguyên.'); }
  function percent(...values) { check(values.every(x=>x<=100),'Tỉ lệ phần trăm không vượt quá 100%.'); }
  const M = bits => 2**parseInt(bits,10)-1;
  const ohms = r => r>=1e6 ? fmt(r/1e6)+' MΩ' : r>=1000 ? fmt(r/1000)+' kΩ' : fmt(r)+' Ω';
  const mint = '#7aebc0', gold = '#ffc66d';
  function label(x,y,txt,color=mint) {
    return '<text x="'+x+'" y="'+y+'" fill="'+color+'">'+txt+'</text>';
  }
  function path(d,color=mint,w=3) {
    return '<path d="'+d+'" stroke="'+color+'" stroke-width="'+w+'" stroke-linejoin="round" fill="none"/>';
  }
  function picture(content) {
    // SVG chỉ dùng số đã kiểm tra, giá trị suy ra và nhãn cố định.
    scope.innerHTML = '<svg viewBox="0 0 500 176" aria-hidden="true" text-anchor="middle">'+content+'</svg>';
  }
  function show(name,value,...notes) {
    answer.replaceChildren();
    [name,value,...notes].forEach((txt,i)=>{
      const el = document.createElement(i===1?'strong':'p');
      el.textContent = txt;
      answer.append(el);
    });
  }
  function scale(fraction,left,right) {
    const x = 36+428*fraction;
    picture(path('M36 80H464','#517871',9)+path('M36 80H'+x,mint,9)+
      Array.from({length:11},(_,i)=>path('M'+(36+42.8*i)+' 92v10','#a9cac3',1)).join('')+
      path('M'+x+' 53v40',gold,4)+label(95,131,left)+label(405,131,right)+label(250,38,fmt(fraction*100)+' %',gold));
  }
  function wave(duty) {
    let d = 'M34 132';
    for(let i=0;i<3;i++){
      const x=34+144*i;
      if(duty>0) d+='V46H'+(x+144*duty);
      if(duty<1) d+='V132H'+(x+144);
    }
    picture(path('M34 22V132H478','#81a59e',1)+path(d,gold,4)+label(250,164,'3 chu kì'));
  }
  function divider(top,bottom,volts) {
    picture(path('M180 12V31M180 65V110M180 144V165M180 88H308')+
      '<rect x="164" y="31" width="32" height="34" stroke="'+mint+'" fill="none" stroke-width="3"/>'+
      '<rect x="164" y="110" width="32" height="34" stroke="'+mint+'" fill="none" stroke-width="3"/>'+
      '<circle cx="180" cy="88" r="6" fill="'+gold+'"/>'+label(94,56,top)+label(94,136,bottom)+label(388,96,volts,gold));
  }
  function wheel(deg,txt) {
    const a=deg*Math.PI/180;
    picture('<circle cx="144" cy="88" r="68" stroke="'+mint+'" fill="none" stroke-width="3"/>'+
      path('M144 88h68','#9cbbb3',1)+path('M144 88l'+(66*Math.cos(a))+' '+(-66*Math.sin(a)),gold,6)+
      '<circle cx="144" cy="88" r="9" fill="'+mint+'"/>'+label(354,96,txt,gold));
  }

  const models = {
    'ma-mau-dien-tro'(){
      const palette = ['#181b23','#854329','#df272d','#ff8b21','#ffdf38','#268558','#1766d7','#8342b4','#90939a','#fff','#bf8b24','#c8cdd2'];
      const five = option(0)===1;
      fields[3].parentElement.hidden = !five;
      const digits = [option(1)+1,option(2)];
      if (five) digits.push(option(3));
      const mantissa = Number(digits.join('')), factor = option(4);
      const power = factor<10 ? factor : 9-factor;
      const tol = [5,10,1,2,0.5,0.25,0.1,0.05][option(5)];
      const r = mantissa*10**power, delta = r*tol/100;
      const bands = [...digits,factor,[10,11,1,2,5,6,7,8][option(5)]];
      const positions = five ? [128,178,228,278,368] : [128,199,270,368];
      const stripes = bands.map((c,i)=>{
        const x = positions[i];
        return '<rect x="'+(x-12)+'" y="50" width="24" height="76" fill="'+palette[c]+'"/>'+
          label(x,157,i<digits.length?c:i===digits.length?'×'+(power>2?'10'+'⁰¹²³⁴⁵⁶⁷⁸⁹'[power]:fmt(10**power)):'±'+fmt(tol)+'%',i===digits.length+1?gold:mint);
      }).join('');
      picture(path('M10 88H490','#b4c9c4',10)+
        '<path d="M104 40H148L166 50H330L350 40H395Q421 40 421 66V110Q421 136 395 136H350L330 126H166L148 136H104Q79 136 79 110V66Q79 40 104 40Z" fill="#e5c694"/>'+
        stripes+'<rect x="89" y="57" width="322" height="11" rx="5" fill="white" opacity=".22"/>'+
        path('M102 20H383l-9 -7M383 20l-9 7','#b3d1c6',2));
      show('Điện trở danh định',ohms(r)+' ±'+fmt(tol)+'%',mantissa+' × '+fmt(10**power)+' Ω',
        'Khoảng đo dự kiến từ '+ohms(r-delta)+' đến '+ohms(r+delta)+'.');
    },
    'dien-tro-cho-led'(u,v,n,i) {
      whole(n); positive(v,n,i);
      const drop = u-v*n;
      check(drop>0,'Điện áp nguồn phải lớn hơn tổng sụt áp của nhánh LED.');
      const r = drop*1000/i;
      const decade = 10**Math.floor(Math.log10(r));
      const nominal = [1,1.2,1.5,1.8,2.2,2.7,3.3,3.9,4.7,5.6,6.8,8.2,10].map(x=>x*decade).find(x=>x>=r*(1-1e-12));
      picture(path('M65 115V68H136M231 68H320M356 68H436V115')+
        '<rect x="136" y="51" width="95" height="34" stroke="'+mint+'" stroke-width="3" fill="none"/>'+
        path('M320 48V88L356 68ZM356 48V88M343 39l15 -15h-9m9 0v9M364 39l15 -15h-9m9 0v9',gold)+
        label(65,143,fmt(u)+' V')+label(184,35,ohms(nominal))+label(340,116,'LED × '+n,gold)+label(436,143,'GND'));
      show('Điện trở E12 làm tròn lên',ohms(nominal),'R tính được = '+ohms(r),
        'Dòng dự kiến ≈ '+fmt(drop*1000/nominal)+' mA','Công suất điện trở ≈ '+fmt(drop*drop*1000/nominal)+' mW');
    },
    'cong-suat-dinh-luat-ohm'(_,u,r,i) {
      const mode=option(0);
      if(mode===0){ positive(r); i=u*1000/r; }
      if(mode===1){ positive(r); u=r*i/1000; }
      if(mode===2){ positive(i,u); r=u*1000/i; }
      const values=[fmt(i)+' mA',fmt(u)+' V',ohms(r)];
      picture(label(250,47,'U = I × R',gold)+path('M50 85H450')+label(250,125,values.join('   ·   ')));
      show(fields[0].value,values[mode],'U = '+values[1]+' · I = '+values[0]+' · R = '+values[2],'P = '+fmt(u*i)+' mW');
    },
    'dien-tro-tuong-duong'(_,raw,u){
      const values=raw.trim().split(/[\s;]+/).map(number);
      check(values.length>=2 && values.length<=12,'Nhập từ 2 đến 12 điện trở.');
      positive(...values);
      const series = option(0)===1;
      const sum = values.reduce((s,r)=>s+(series?r:1/r),0);
      const total=series?sum:1/sum;
      let diagram='';
      values.forEach((r,i)=>{
        const x = 30+(i+.5)*440/values.length;
        diagram += series ? '<rect x="'+(x-13)+'" y="70" width="26" height="26" fill="#103f39" stroke="'+mint+'" stroke-width="3"/>' :
          path('M'+x+' 35v35m0 26v35')+'<rect x="'+(x-10)+'" y="70" width="20" height="26" fill="none" stroke="'+gold+'" stroke-width="3"/>';
      });
      picture(path(series?'M30 83H470':'M30 35H470M30 131H470')+diagram+label(250,161,fields[0].value));
      show('Điện trở tương đương',ohms(total),'Dòng toàn mạch ≈ '+fmt(u/total*1000)+' mA',
        ...values.map((r,i)=>'R'+(i+1)+' · '+fmt(series?u*r/total:u)+' V · '+fmt(u*1000/(series?total:r))+' mA'));
    },
    'mach-chia-ap'(u,a,b,load){
      positive(a,b);
      const eq=load?1/(1/b+1/load):b, out=u*eq/(a+eq);
      divider(ohms(a),ohms(eq),fmt(out)+' V');
      show('Điện áp đầu ra',fmt(out)+' V','Khi bỏ tải ≈ '+fmt(u*b/(a+b))+' V','Nhánh dưới tương đương '+ohms(eq));
    },
    'mach-rc'(r,c,u,t){
      positive(r,c,u);
      const tau=r*c/1000, fraction=-Math.expm1(-t/tau);
      const curve=Array.from({length:101},(_,i)=>(40+i*4.2)+','+(138+110*Math.expm1(-i/20))).join(' ');
      picture(path('M40 20V138H470')+'<polyline points="'+curve+'" fill="none" stroke="'+gold+'" stroke-width="4"/>'+
        (t<=5*tau?'<circle cx="'+(40+t/tau*84)+'" cy="'+(138-110*fraction)+'" r="7" fill="white"/>':'')+
        label(40,163,'0')+label(124,163,'τ')+label(460,163,'5τ'));
      show('Điện áp trên tụ',fmt(u*fraction)+' V','τ = '+fmt(tau)+' s','Đạt '+fmt(fraction*100)+'% điện áp nguồn.');
    },
    'adc-dien-ap'(_,bits,u,code,v){
      positive(u);
      const max=M(bits);
      if(option(0)===0){
        whole(code);
        check(code<=max,'Mã phải từ 0 đến '+max+'.');
        v=code*u/max;
      } else {
        check(v<=u,'Điện áp vượt toàn thang.');
        code=Math.round(v/u*max);
      }
      scale(code/max,'0',max);
      show(option(0)?'Mã ADC gần nhất':'Điện áp ước tính',option(0)?String(code):fmt(v)+' V',
        'Mã '+code+' / '+max+' · Điện áp theo mã ≈ '+fmt(code*u/max)+' V','Bước nội suy ≈ '+fmt(u/max*1000)+' mV');
    },
    'pwm'(percentHigh,f,u,bits){
      percent(percentHigh); positive(f,u);
      const max=M(bits), code=Math.round(percentHigh*max/100), duty=code/max;
      wave(duty);
      show('Mã điều khiển',code+' / '+max,'Chu kì '+fmt(1000/f)+' ms · Mức cao '+fmt(100*duty)+'%',
        'Bật '+fmt(1e6*duty/f)+' µs · Tắt '+fmt(1e6*(1-duty)/f)+' µs','Điện áp trung bình ≈ '+fmt(u*duty)+' V');
    },
    'quang-tro-ldr'(light,dark,r,bits){
      positive(light,dark,r);
      check(dark>light,'Điện trở khi tối phải lớn hơn khi sáng.');
      const read = x=>Math.round(M(bits)*r/(x+r)), a=read(light), b=read(dark);
      check(a>b,'Hai mã trùng nhau. Thử thay điện trở cố định hoặc tăng độ phân giải.');
      const threshold=Math.ceil((a+b)/2);
      divider('LDR',ohms(r*1000),'A0');
      show('Điều kiện bật đèn','ADC < '+threshold,'Lúc sáng '+a+' · Lúc tối '+b,'Khoảng cách hai mã = '+(a-b));
    },
    'sieu-am-hc-sr04'(us,speed,threshold){
      check(us>0,'Chưa có xung Echo hợp lệ.'); positive(speed,threshold);
      const d=us*speed/20000;
      picture(path('M70 46V130M430 26V150M82 66H413l-12 -9M413 66l-12 9M413 110H82l12 -9M82 110l12 9')+
        label(250,48,'Phát')+label(250,141,'Nhận sau '+fmt(us)+' µs',gold));
      show('Khoảng cách',fmt(d)+' cm','d = '+fmt(us)+' × '+fmt(speed)+' / 20 000',
        d<threshold?'Cảnh báo · gần hơn ngưỡng.':'Vật ở ngưỡng hoặc xa hơn.');
    },
    'encoder-banh-xe'(ticks,ppr,ratio,d,t){
      whole(ticks,ppr); positive(ppr,ratio,d,t);
      const n=ticks/ppr/ratio, s=n*Math.PI*d;
      wheel(n%1*360,fmt(n)+' vòng');
      show('Quãng đường',fmt(s)+' cm','Bánh quay '+fmt(n)+' vòng · '+fmt(n*60/t)+' RPM','Tốc độ ≈ '+fmt(s/t)+' cm/s');
    },
    'servo-goc-xung'(angle,max,start,end,t){
      positive(max,start,end,t);
      check(angle<=max && max<=360,'Góc cần quay không vượt góc cuối, tối đa 360°.');
      check(start!==end && Math.max(start,end)<t*1000,'Hai mốc xung phải khác nhau và ngắn hơn chu kì.');
      const us=start+(end-start)*angle/max;
      wheel(angle,fmt(angle)+'°');
      show('Độ rộng xung',fmt(us)+' µs','Tần số '+fmt(1000/t)+' Hz','Mức cao chiếm '+fmt(us/t/10)+'% chu kì.');
    },
    'dong-co-buoc'(step,micro,angle,hz){
      positive(step,micro,hz); whole(micro);
      check(step<=360,'Một bước đủ không vượt 360°.');
      const n=Math.round(angle*micro/step);
      check(Number.isSafeInteger(n),'Số xung quá lớn.');
      const real=n*step/micro;
      wheel(real%360,fmt(real)+'°');
      show('Số xung cần phát',String(n),'Góc đạt được ≈ '+fmt(real)+'°','Thời gian '+fmt(n/hz)+' s');
    },
    'robot-quay-tai-cho'(angle,width,d,ppr){
      positive(width,d,ppr); whole(ppr);
      const n=Math.sign(angle)*Math.round(Math.abs(angle)*width*ppr/(360*d));
      check(Number.isSafeInteger(n),'Số xung quá lớn.');
      const real=n*360*d/(width*ppr);
      wheel(real%360,fmt(real)+'°');
      show('Xung trái / phải',fmt(-n)+' / '+fmt(n),'Góc sau làm tròn ≈ '+fmt(real)+'°',
        'Mỗi bánh lăn khoảng '+fmt(Math.abs(n)*Math.PI*d/ppr)+' cm.');
    },
    'thoi-luong-pin'(capacity,usable,standby,run,active){
      positive(capacity,usable); percent(usable,active);
      const avg=(standby*(100-active)+run*active)/100;
      check(avg>0,'Cần dòng trung bình lớn hơn 0.');
      scale(active/100,'Chờ','Chạy');
      show('Thời lượng ước tính',fmt(capacity*usable/100/avg)+' giờ','Dòng trung bình '+fmt(avg)+' mA',
        'Dung lượng khả dụng '+fmt(capacity*usable/100)+' mAh');
    }
  };

  function update(){
    scope.replaceChildren();
    answer.replaceChildren();
    if(key==='cong-suat-dinh-luat-ohm') fields.forEach((el,i)=>el.parentElement.hidden=i===[3,1,2][option(0)]);
    if(key==='adc-dien-ap') fields.forEach((el,i)=>el.parentElement.hidden=i===4-option(0));
    try {
      const args=fields.map((el,i)=>{
        if(el.parentElement.hidden) return null;
        if(el.tagName!=='INPUT') return el.value;
        const raw=el.value.trim().replace('−','-');
        if(key==='robot-quay-tai-cho' && i===0 && raw.startsWith('-')) return -number(raw.slice(1));
        return number(raw);
      });
      models[key](...args);
    } catch(e) {
      if(e.name!=='Error') throw e;
      answer.textContent=e.message;
    }
  }
  form.addEventListener('submit',e=>e.preventDefault());
  form.addEventListener('input',update);
  form.addEventListener('reset',()=>setTimeout(update,0));
  update();
})();

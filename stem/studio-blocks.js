// STEM Lab R1 · the same block definitions feed the simulator and both exports.
function studioToolbox(number,slot){
  const menu=(name,values)=>({type:'field_dropdown',name,options:values.map((v,i)=>[v,String(i)])});
  const pin=()=>({type:'field_dropdown',name:'pin',options:[['Chọn GPIO',''],...[2,13,38,41,42,48].map(n=>['GPIO '+n,String(n)])]});
  const field=(name,text)=>({type:'field_input',name,text});
  const num=(name,value)=>number(name,value,0,9999);
  const variable=()=>menu('key',['A','B','C']);
  const fn=()=>menu('key',['F1','F2','F3']);
  const index=()=>number('key',1,1,8);
  const rgb=['r','g','b'].map((k,i)=>number(k,i===1?60:0,0,255));
  const defs=[
    ['makerADC','Đọc ADC · GPIO 4',[],173,true],
    ['makerRange','Khoảng cách HC-SR04 (cm)',[],173,true],
    ['makerServo','Servo GPIO 13 · %1 °',[number('n',90,0,180)],215],
    ['say','In ra Terminal %1',[field('text','Xin chào STEM Lab')],165],
    ['pixel','NeoPixel %1  Đỏ %2 Lục %3 Lam %4',[pin(),...rgb],290],
    ['pinOut','Ghi %1 mức %2',[pin(),menu('n',['THẤP','CAO'])],215],
    ['pinIn','Đọc Digital %1',[pin()],215,true],
    ['mathR1','%1 %2 %3',[num('a',10),menu('op',['+','−','×']),num('b',5)],225,true],
    ['setVar','Đặt %1 bằng %2',[variable(),num('n',1)],25],
    ['addVar','Tăng %1 thêm %2',[variable(),num('n',1)],25],
    ['getVar','Biến %1',[variable()],25,true],
    ['setItem','Danh sách · đặt mục %1 bằng %2',[index(),num('n',10)],15],
    ['getItem','Danh sách · mục %1',[index()],15,true],
    ['defineR1','Định nghĩa %1 %2',[fn(),slot('yes')],265],
    ['callR1','Gọi %1',[fn()],265],
    ['ledLoop','Lặp mãi · đèn và văn bản %1',[slot('yes')],125]
  ];
  Blockly.defineBlocksWithJsonArray([{type:'makerStart',colour:'#53833f',message0:'Chương trình ESP32-S3',message1:'Cài đặt %1',args1:[slot('init')],message2:'Vòng lặp %1',args2:[slot('repeat')]}]);
  Blockly.defineBlocksWithJsonArray(defs.map(([type,message0,args0,colour,value])=>({
    type,message0,args0,colour,...(value?{output:'Number'}:type==='defineR1'?{}:
      {previousStatement:null,...(type==='ledLoop'?{}:{nextStatement:null})})
  })));
  const group=(name,colour,types)=>({kind:'category',name,colour,contents:types.split(' ').map(type=>({kind:'block',type}))});
  return {kind:'categoryToolbox',contents:[
    {kind:'search',name:'Tìm khối',contents:[]},
    group('Cơ bản','#238773','say delay report stop'),
    group('Robot R1','#356da4','forward backward left right stop motorLeft motorRight'),
    group('Tay gắp','#9654af','open close autoPick carryTo autoDrop sortColor sortBatch itemColor returnHome'),
    group('Dò line · PID','#a45582','line pid pidPlus calibrateLine autoSearch recoverLine avoidLine'),
    group('Ngã rẽ','#ae5f39','junction junctionCount junctionKind resetCount turnNth atLeft atRight'),
    group('Mê cung','#7750ac','mazeStart mazeGo mazeBack mazeHome mazeNode'),
    group('MPU6050','#247c83','yaw gyroZ'),
    {kind:'sep'},
    group('Chân I/O','#356da4','pinOut pinIn'),
    group('Logic','#7652af','branch junction'),
    group('Vòng lặp','#388551','repeat untilLimit ledLoop delay'),
    group('Toán','#566aac','mathR1 report'),
    group('Văn bản','#238773','say report'),
    group('Danh sách','#b25236','setItem getItem report'),
    group('Biến','#bf7428','setVar addVar getVar report'),
    group('Hàm','#8552a9','defineR1 callR1'),
    {kind:'sep'},
    group('HC-SR04','#237a77','distanceCm report branch avoidLine'),
    group('NeoPixel','#9946ab','pixel delay ledLoop')
  ]};
}

function extensionCode(b){
  const f=k=>b.getFieldValue(k);
  const pin=f('pin');
  if(pin==='')throw Error('Chọn chân GPIO đã đấu dây cho I/O hoặc NeoPixel.');
  const key=Number(f('key'))+(b.type.endsWith('Item')?2:0);
  switch(b.type){
    case 'makerADC':return 'Maker.adc()';
    case 'makerRange':return 'Maker.rangeCm()';
    case 'makerServo':return 'Maker.servo('+f('n')+')';
    case 'say':
      if(!/^[\p{L}\p{N} .-]{0,80}$/u.test(f('text')))throw Error('Chỉ in chữ, số, khoảng trắng, dấu chấm hoặc gạch ngang, tối đa 80 ký tự.');
      return 'Serial.println("'+f('text')+'")';
    case 'pixel':return 'Robot.pixel('+[pin,f('r'),f('g'),f('b')].join(', ')+')';
    case 'pinOut':return 'Robot.writePin('+pin+', '+f('n')+')';
    case 'pinIn':return 'Robot.readPin('+pin+')';
    case 'mathR1':return 'Robot.math('+[f('a'),f('op'),f('b')].join(', ')+')';
    case 'getVar':case 'getItem':return 'Robot.value('+key+')';
    case 'setVar':case 'setItem':return 'Robot.store('+key+', '+f('n')+')';
    case 'addVar':return 'Robot.add('+key+', '+f('n')+')';
    default:return '';
  }
}

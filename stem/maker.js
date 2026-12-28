function makerToolbox(){
  const groups=[
    ['Chuyển động','makerServo delay'],
    ['Điện tử','pixel pinOut delay'],
    ['Cảm biến','makerADC makerRange pinIn report'],
    ['Giao tiếp','say report'],
    ['Điều khiển','branch repeat untilLimit delay'],
    ['Phép toán','mathR1 report'],
    ['Biến','setVar addVar getVar report'],
    ['Hàm','defineR1 callR1'],
    ['Chân GPIO','pinOut pinIn makerADC'],
    ['Cổng Serial','say report'],
    ['Danh sách','setItem getItem report'],
    ['NeoPixel','pixel delay']
  ];
  return {kind:'categoryToolbox',contents:[{kind:'search',name:'Tìm khối',contents:[]},
    ...groups.map(([name,list])=>({kind:'category',name,contents:list.split(' ').map(type=>({kind:'block',type}))}))]};
}

function makerPreview(url){
  const $=id=>document.getElementById(id);
  let worker,timer,wipe=false;
  const inputs=()=>({pin:+$('inputPin').value,high:$('inputHigh').checked,adc:+$('adcIn').value,cm:+$('rangeIn').value});
  const log=$('makerLog');
  function stop(msg='Đã dừng mô phỏng'){
    clearTimeout(timer);worker?.terminate();worker=null;
    $('makerRun').disabled=false;$('makerStop').disabled=true;
    $('makerStatus').textContent=msg;
  }
  function show({pixel,digital,servo}){
    const [p,r,g,b]=pixel||[48,0,0,0],color=r||g||b?'rgb('+[r,g,b]+')':'#ccd7de';
    $('pixelLight').style.background=$('boardLed').style.background=color;
    $('pixelText').textContent=pixel?'GPIO '+p+' · '+[r,g,b].join(', '):'Tắt';
    $('digitalLight').style.background=digital?.[1]?'#ed7428':'#ccd7de';
    $('digitalText').textContent=digital?'GPIO '+digital[0]+' · '+(digital[1]?'HIGH':'LOW'):'Tắt';
    $('servoArm').style.transform='rotate('+((servo??90)-90)+'deg)';
    $('servoText').textContent=(servo??90)+'°';
  }
  function reset(){
    stop('Sẵn sàng · Chạy thử dùng mã C++');
    wipe=false;log.textContent='';show({});
  }
  function run(source){
    reset();
    if(source.startsWith('// ')||source.includes('missingSensor()'))return stop(source.includes('missingSensor()')?'Cần gắn khối đọc cảm biến.':source.slice(3));
    const active=worker=new Worker(url);
    $('makerRun').disabled=true;$('makerStop').disabled=false;
    $('makerStatus').textContent='Đang chạy · Mô phỏng C++';
    const send=()=>{active.postMessage({inputs:inputs(),wipe});wipe=false};
    active.onerror=e=>{if(worker===active)stop(e.message)};
    active.onmessage=({data})=>{
      if(worker!==active)return;
      if(data.error)return stop(data.error);
      show(data);
      if(!wipe&&log.textContent!==data.serial){log.textContent=data.serial;log.scrollTop=log.scrollHeight}
      timer=setTimeout(send,data.wait);
    };
    active.postMessage({maker:true,code:source,inputs:inputs()});
  }
  $('makerWipe').onclick=()=>{wipe=true;log.textContent=''};
  $('makerStop').onclick=()=>stop();
  $('makerReset').onclick=reset;
  $('adcIn').oninput=()=>$('adcValue').textContent=$('adcIn').value;
  $('rangeIn').oninput=()=>$('rangeValue').textContent=$('rangeIn').value+' cm';
  return {run,reset};
}

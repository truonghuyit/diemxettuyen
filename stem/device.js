function showLineEyes(row,bits){
  const key=bits.join('');
  if(row.dataset.bits===key)return;
  row.dataset.bits=key;
  bits.forEach((bit,i)=>{
    const eye=row.children[i]||row.appendChild(document.createElement('span'));
    eye.textContent='L'+(i+1)+' · '+bit;
    eye.classList.toggle('on',!!bit);
  });
}
const junctionNames=['Chưa xác định','Ngã ba trái','Ngã ba phải','Ngã ba chữ T','Ngã tư'];
function lineFrame(text){
  const m=/^LINE8 ([01]{8}) (\d{1,6}) ([01]) (\d{1,4})(?: ([0-4]))?\r?$/.exec(text);
  return m&&{bits:Array.from(m[1],Number),count:Number(m[2]),level:m[3]==='1'?'HIGH':'LOW',lost:Number(m[4]),kind:Number(m[5]||0)};
}
function setupDevice(readCode){
  const $=id=>document.getElementById(id);
  const local=location.origin==='http://127.0.0.1:1341';
  const usb=!!navigator.serial && window.isSecureContext;
  const log=$('buildLog'), progress=$('progress'), state=$('portState');
  let image=null, busy=false, port=null, reader=null, writing=false, loop=null;
  let queue=Promise.resolve();
  const repl=setupRepl(data=>{
    const target=port;
    const task=queue.then(async()=>{
      if(!target||target!==port||!port.writable)throw Error('USB đã ngắt');
      const writer=port.writable.getWriter();
      writing=true;update();
      try{await writer.write(typeof data==='string'?new TextEncoder().encode(data):data)}
      finally{writer.releaseLock();writing=false;update()}
    });
    queue=task.catch(()=>{});
    return task;
  },update);
  const snapshot=()=>JSON.stringify({mode:$('firmMode').value,port:$('usbMode').value,
    code:$('firmMode').value!=='test'?readCode():''});
  const error=e=>e.name==='NotFoundError'?'Đã hủy chọn cổng.':e.message||String(e);
  function update(){
    $('compile').disabled=busy||!local;
    $('flash').disabled=busy||!!port||!usb||!image;
    repl.update(!!port,busy||writing,usb,state.textContent);
    $('connect').disabled=busy||!usb||writing||repl.active;
    $('connect').textContent=port?'Đóng cổng':'Mở cổng';
    $('baud').disabled=busy||!!port;
    $('transmit').disabled=!port||busy||writing||repl.active;
    $('firmMode').disabled=$('usbMode').disabled=busy;
    $('pinNotes').hidden=$('firmMode').value!=='robot';
    $('makerNotes').hidden=$('firmMode').value!=='maker';
    $('robotMode').disabled=$('makerMode').disabled=busy||repl.active;
  }
  function invalidate(){
    if(image && image.key!==snapshot()){
      image=null;$('compiled').textContent='';
      if(!busy)log.textContent='Đã thay đổi cấu hình hoặc mã. Hãy biên dịch lại.';
    }
    update();
  }
  $('localHelp').hidden=local;
  if(!usb)state.textContent='Web Serial không khả dụng. Mở Studio USB trên Chrome hoặc Edge máy tính.';
  $('firmMode').onchange=$('usbMode').onchange=invalidate;
  $('compile').onclick=async()=>{
    const key=snapshot();
    busy=true;image=null;update();
    $('compiled').textContent='';
    log.textContent='Arduino CLI đang biên dịch… Lần đầu có thể mất vài phút.';
    progress.hidden=false;progress.removeAttribute('value');
    try{
      const res=await fetch('/compile',{method:'POST',headers:{'Content-Type':'application/json'},body:key});
      const data=await res.json();
      if(!res.ok)throw Error(data.error);
      if(key!==snapshot())throw Error('Mã đã thay đổi. Hãy biên dịch lại.');
      const files=data.images.map(({address,data,checksum})=>({address,data:atob(data),checksum}));
      if(files.length!==4||files.some(({address,data,checksum},i)=>address!==[0,32768,57344,65536][i]||!data.length||!(/^[0-9a-f]{32}$/).test(checksum)))
        throw Error('Bộ firmware không đầy đủ.');
      image={key,files};
      $('compiled').textContent=data.sketch;
      log.textContent='Biên dịch thành công · '+files[3].data.length+' byte ứng dụng. Kiểm tra mã trước khi nạp.';
    }catch(e){log.textContent=error(e)}
    finally{busy=false;progress.hidden=true;invalidate()}
  };
  $('flash').onclick=async()=>{
    const current=image;
    if(!current||current.key!==snapshot()||port||busy)return invalidate();
    const label=$('firmMode').selectedOptions[0].textContent;
    if(!confirm(label+'\nGhi đè firmware ESP32-S3? Robot có thể chạy ngay khi khởi động lại.'))return;
    busy=true;update();
    let transport;
    try{
      const selected=await navigator.serial.requestPort();
      log.textContent='Đang nhận diện chip…';
      const {ESPLoader,Transport}=await import('./vendor-r1/esptool-057.js');
      transport=new Transport(selected);
      const loader=new ESPLoader({transport,baudrate:115200,terminal:{
        clean(){},writeLine(s){log.textContent=s},write(s){log.textContent=s}
      }});
      await loader.main();
      if(loader.chip.CHIP_NAME!=='ESP32-S3')throw Error('Sai chip. Chỉ nạp cho ESP32-S3.');
      if(snapshot()!==current.key)throw Error('Mã đã thay đổi. Hủy nạp.');
      progress.hidden=false;
      await loader.writeFlash({fileArray:current.files,flashSize:'keep',flashMode:'keep',flashFreq:'keep',
        calculateMD5Hash(bytes){
          const part=current.files.find(f=>f.data===bytes);
          if(!part)throw Error('Dữ liệu ghi khác bản đã biên dịch.');
          return part.checksum;
        },
        eraseAll:false,compress:true,reportProgress(i,w,total){
          progress.value=25*(i+w/total);
          log.textContent='Đang ghi phần '+(i+1)+'/4 · '+Math.round(w*100/total)+'%';
        }});
      await loader.after('hard_reset');
      log.textContent='Đã ghi firmware. Chọn lại cổng trong Serial Monitor sau khi bo khởi động.';
    }catch(e){log.textContent=error(e)}
    finally{
      try{await transport?.disconnect()}catch(e){log.textContent+=' · '+error(e)}
      busy=false;progress.hidden=true;invalidate();
    }
  };

  async function receive(p){
    const decoder=new TextDecoder(),monitor=$('monitor');
    let pending='',stale;
    $('realPanel').hidden=true;
    let message='Đã đóng cổng.';
    try{
      reader=p.readable.getReader();
      while(true){
        const {value,done}=await reader.read();
        if(done)break;
        const text=decoder.decode(value,{stream:true});
        repl.receive(text);
        const rows=(pending+text).split('\n');
        pending=rows.pop().slice(-128);
        for(const row of rows){
          const frame=lineFrame(row);
          if(!frame)continue;
          $('realPanel').hidden=false;
          showLineEyes($('realEyes'),frame.bits);
          $('realState').textContent='Giao điểm '+frame.count+' · '+frame.level+(frame.kind?' · '+junctionNames[frame.kind]:'')+(frame.lost?' · Đang tìm vạch':'');
          clearTimeout(stale);
          stale=setTimeout(()=>$('realState').textContent+=' · Mẫu cuối, chưa có dữ liệu mới',750);
        }
        monitor.textContent=(monitor.textContent+text).slice(-32768);
        monitor.scrollTop=monitor.scrollHeight;
      }
    }catch(e){message='Mất kết nối · '+error(e)}
    finally{
      clearTimeout(stale);$('realPanel').hidden=true;
      reader?.releaseLock();reader=null;
      try{await p.close()}catch(e){message=error(e)}
      port=null;state.textContent=message;update();
    }
  }
  $('connect').onclick=async()=>{
    if(busy||writing||repl.active)return;
    busy=true;update();
    try{
      if(port){
        await reader?.cancel();await loop;
      }else{
        const selected=await navigator.serial.requestPort();
        await selected.open({baudRate:Number($('baud').value)});
        port=selected;state.textContent='Đang kết nối · '+$('baud').value+' baud';
        loop=receive(port);
      }
    }catch(e){state.textContent=error(e)}
    finally{busy=false;update()}
  };
  $('pyConnect').onclick=()=>{
    if(!port)$('baud').value='115200';
    $('connect').click();
  };
  $('wipe').onclick=()=>{$('monitor').textContent=''};
  $('send').onsubmit=async e=>{
    e.preventDefault();
    if(busy||writing||repl.active||!port?.writable)return;
    writing=true;update();
    let writer;
    try{
      writer=port.writable.getWriter();
      const end=['\n','\r\n',''][$('ending').selectedIndex];
      await writer.write(new TextEncoder().encode($('sendText').value+end));
      $('sendText').value='';
    }catch(e){state.textContent=error(e)}
    finally{writer?.releaseLock();writing=false;update()}
  };
  window.addEventListener('pagehide',()=>reader?.cancel().catch(()=>{}));
  update();
  return {invalidate,get locked(){return busy||repl.active}};
}

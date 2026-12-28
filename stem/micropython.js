// Only consume the finite statement set produced by Blockly, never edited C++.
function pythonFromBlocks(cpp,maker=false){
  const body=cpp.split('void loop() {\n')[1];
  const fail=msg=>'# Lỗi khối: '+msg+'\nraise ValueError("Kiểm tra lại khối")';
  if(!body)return fail(cpp.slice(3));
  if(body.includes('missingSensor'))return fail('Thiếu cảm biến');
  if(maker){
    const init=cpp.split('Serial.begin(115200);\n')[1]?.split('\n}\n\nvoid loop()')[0];
    if(init===undefined||init.includes('missingSensor'))return fail('Kiểm tra phần cài đặt');
    const convert=part=>pythonFromBlocks('void loop() {\n'+part+'\n}')
      .split('\n').slice(2,-3).map(s=>s.replace(/Robot\.waitMs\(/g,'sleep_ms('));
    const setup=convert(init).map(s=>s.slice(4));
    const cycle=convert(body.trimEnd().slice(0,-1));
    return ['# STEM Lab · Maker','from time import sleep_ms',...setup,'','while True:',...cycle,'    sleep_ms(1)',''].join('\n');
  }
  const out=['# STEM Lab · Robot R1','try:'];
  if(/Robot\.itemColor\(/.test(body))out.push('    Robot.startColor()');
  if(/Robot\.(yaw|gyroZ|pivotLeft|pivotRight)\(/.test(body))out.push('    Robot.startIMU()');
  if(/Robot\.(line|calibrateLine|autoSearch|resetCount|junctionCount|junctionKind|pidPlus)\(/.test(body))out.push('    Robot.startLineMonitor()');
  let depth=1;
  const emit=s=>out.push('    '.repeat(depth)+s);
  const close=()=>{if(out.at(-1).endsWith(':'))emit('pass');depth--};
  for(const line of body.trimEnd().slice(0,-1).split('\n')){
    const s=line.trim();
    if(!s)continue;
    const loop=s.match(/^for \(int (\w+) = 0; \1 < (\d+)(?: && (.+))?; \1\+\+\) \{$/);
    if(loop){
      emit('for '+loop[1]+' in range('+loop[2]+'):');depth++;
      if(loop[3])emit('if not ('+loop[3]+'): break');
    }else if(s==='while (true) {'){emit('while True:');depth++}
    else if(s==='}')close();
    else if(s==='} else {'){close();emit('else:');depth++}
    else if(s.startsWith('if (')&&s.endsWith(') {')){emit('if '+s.slice(4,-3)+':');depth++}
    else if(/^((?:Robot|Maker)\.\w+|delay|Serial\.println)\(.*\);$/.test(s))
      emit(s.slice(0,-1).replace('Serial.println','print').replace(/^delay/,'Robot.waitMs'));
    else return fail(s);
  }
  if(out.at(-1)==='    Robot.stop()')out.pop();
  close();
  return out.join('\n')+'\nfinally:\n    Robot.stop()\n';
}
function pythonScript(){
  const code=document.getElementById('pyCode').value;
  if(document.body.classList.contains('maker'))return /\bMaker\./.test(code)?JSON.parse(document.getElementById('makerDriver').textContent)+'\n'+code:code;
  return /\bRobot\./.test(code)?JSON.parse(document.getElementById('pyDriver').textContent)+'\n'+code:code;
}

function setupRepl(write,refresh){
  const $=id=>document.getElementById(id);
  const log=$('pyLog'),enc=new TextEncoder();
  let phase='',buf='',timer,session=0,connected=false;
  function print(s){
    log.textContent=(log.textContent+s).slice(-24576);
    log.scrollTop=log.scrollHeight;
  }
  function set(next,timeout=0){
    clearTimeout(timer);phase=next;buf='';
    if(timeout)timer=setTimeout(()=>abort('Bo không phản hồi. Kiểm tra cổng và firmware MicroPython.'),timeout);
    refresh();
  }
  function abort(msg){
    session++;print('\n'+msg+'\n');
    const raw=phase;
    set('');
    if(connected&&raw)write('\x03\x02').catch(e=>print(e.message));
  }
  async function send(s){
    try{await write(s)}catch(e){abort(e.message)}
  }
  async function upload(){
    const id=session,bytes=enc.encode(program);
    set('Đang gửi mã');
    for(let i=0;i<bytes.length;i+=192){
      if(id!==session)return;
      await send(bytes.slice(i,i+192));
      await new Promise(r=>setTimeout(r,10));
    }
    if(id!==session)return;
    set('Chờ xác nhận',5000);await send('\x04');
  }
  let program='';
  function run(code){
    if(!connected||phase)return;
    if(!code.trim()||code.includes('# Lỗi khối:')||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(code)){
      print('\nKiểm tra mã hoặc các khối còn thiếu.\n');return;
    }
    program=code;session++;
    print('\n→ Gửi chương trình vào RAM\n');
    set('Đang vào REPL',4000);send('\r\x03\x03\r\x01');
  }
  function receive(text){
    if(!phase){print(text);return}
    buf+=text;
    if(phase==='Đang vào REPL'){
      buf=buf.slice(-256);
      if(/raw REPL; CTRL-B to exit\r?\n>$/.test(buf))upload();
      return;
    }
    if(phase==='Chờ xác nhận'){
      if(buf.length<2)return;
      if(!buf.startsWith('OK'))return abort('Bo không nhận mã.');
      const rest=buf.slice(2);set('Đang chạy');buf=rest;
    }
    while(phase==='Đang chạy'||phase==='Luồng lỗi'){
      const end=buf.indexOf('\x04');
      if(end<0){print(buf);buf='';return}
      print(buf.slice(0,end));
      const rest=buf.slice(end+1);
      if(phase==='Luồng lỗi'){
        set('');print('\n');send('\x02');return;
      }
      set('Luồng lỗi');buf=rest;
    }
  }
  $('pyRun').onclick=()=>{
    const script=pythonScript();
    if(!script.includes('Robot.')||confirm('Chạy trên R1 thật? Kiểm tra đúng chân L298N và kê bánh xe khỏi mặt bàn trước khi thử.'))run(script);
  };
  $('pyDebug').onclick=()=>run('import sys\nprint(sys.implementation)\n');
  $('pyStop').onclick=()=>{
    if(phase==='Đang chạy')send('\x03');
    else if(phase)abort('Đã hủy gửi mã.');
    else send('\x03');
  };
  $('pyClear').onclick=()=>{log.textContent=''};
  $('pyForm').onsubmit=e=>{
    e.preventDefault();
    if(!connected||phase)return;
    send($('pyInput').value+'\r');$('pyInput').value='';
  };
  return {receive,get active(){return !!phase},update(open,busy,usb,status){
    if(!open&&connected){session++;clearTimeout(timer);phase='';print('\n'+status+'\n')}
    connected=open;
    $('pyState').textContent=!usb?'Cần Chrome/Edge và HTTPS hoặc localhost':phase||(open?'Đã nối USB · '+$('baud').value+' baud':status);
    $('pyConnect').textContent=open?'Đóng USB':'Kết nối USB';
    $('pyConnect').disabled=!usb||busy||!!phase;
    $('pySend').disabled=$('pyInput').disabled=$('pyDebug').disabled=$('pyRun').disabled=!open||busy||!!phase;
    $('pyStop').disabled=!open;
  }};
}

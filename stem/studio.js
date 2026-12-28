(()=>{
const $=id=>document.getElementById(id), cfg=JSON.parse($('config').textContent);
const labels={forward:'Tiến',backward:'Lùi',left:'Quay trái',right:'Quay phải',delay:'Chờ',stop:'Dừng',close:'Đóng tay gắp',open:'Mở tay gắp'};
const types=Object.keys(labels);
const number=(name,value,min,max)=>({type:'field_number',name,value,min,max,precision:1});
const slot=name=>({type:'input_statement',name});
const readSlot={type:'input_value',name:'read',check:'Number'};
const condition=[readSlot,{type:'field_dropdown',name:'op',options:['==','!=','<','>','<=','>='].map(x=>[x,x])},number('limit',1,-9999,9999)];
const sensorLabels={line:'Dò line · kênh %1',distanceCm:'Siêu âm (cm)',yaw:'MPU6050 · góc (°)',gyroZ:'MPU6050 · tốc độ Z (°/s)'};
sensorLabels.itemColor='Màu vật · 1 đỏ / 2 lục / 3 lam';
sensorLabels.junctionCount='Số giao điểm đã qua';
sensorLabels.junctionKind='Loại giao điểm · 1 trái / 2 phải / 3 chữ T / 4 ngã tư';
sensorLabels.mazeNode='Mốc mê cung vừa ghi';
const labyrinth=mazeMap(cfg.mazeEdges);
tracks.maze=labyrinth.paths;
tracks.sorting=[[[10,60],[158,60]],[[20,60],[20,72]],...cfg.columns.flatMap(cx=>[
  [[cx,19],[cx,110]],...[38,82,100].map(y=>[[cx-9,y],[cx+9,y]])
])];
const ruleDefaults={Mark:10,Pick:5,Right:25,Wrong:10,Time:0};
const blankArena=()=>({lines:[],obstacles:[],movers:[],checkpoints:[],goods:[],zones:[],rules:{...ruleDefaults},start:[20,60,0]});
let tool='move',gesture=null,controls=[],preview=null;
let arenaSpec=blankArena(),editing=false,revision=0;
let pilot=null;
try{
  const saved=JSON.parse(localStorage.getItem('stem.arena')||'[]');
  arenaSpec=parseArena(saved);
}catch{}
tracks.custom=arenaSpec.lines;
let sim={speed:1,grip:1,battery:1,noise:0,fault:-1,seed:0,applied:false};
let telemetrySamples=[];
const control=[
  {type:'mazeStart',message0:'Bắt đầu ghi nhớ · Mốc 5'},
  {type:'mazeGo',message0:'Đường ngắn nhất tới mốc %1',args0:[number('n',9,0,14)]},
  {type:'mazeBack',message0:'Lần ngược đường đã nhớ'},
  {type:'mazeHome',message0:'Về mốc 5 · Đường ngắn nhất'},
  {type:'turnNth',message0:'Rẽ %1 tại giao điểm thứ %2',args0:[
    {type:'field_dropdown',name:'side',options:[['trái','left'],['phải','right']]},number('n',2,1,20)]},
  {type:'returnHome',message0:'Về xuất phát sau 3 kiện'},
  {type:'calibrateLine',message0:'Hiệu chuẩn 8 mắt · L4–L5 trên vạch'},
  {type:'resetCount',message0:'Đặt số giao điểm về 0'},
  {type:'autoSearch',message0:'Bật tự tìm lại vạch · tối đa 1,5 s'},
  {type:'pidPlus',message0:'PID nâng cao %1 %% %2 Kp %3 Ki %4 Kd %5 %6 Giới hạn lái %7 Giảm tốc %8',
    args0:[number('n',40,0,100),{type:'input_dummy'},number('p',12,0,100),number('i',2,0,100),number('d',10,0,100),
      {type:'input_dummy'},number('cap',35,0,100),number('slow',6,0,100)]},
  {type:'sortBatch',message0:'Tự gắp và phân loại 3 kiện'},
  {type:'sortColor',message0:'Giao theo màu · quay lại đường chính'},
  {type:'motorLeft',message0:'Động cơ trái %1 %%',args0:[number('n',40,-100,100)]},
  {type:'motorRight',message0:'Động cơ phải %1 %%',args0:[number('n',40,-100,100)]},
  {type:'pid',message0:'Dò PID %1 %% %2 Kp %3 Ki %4 Kd %5',args0:[number('n',40,0,100),{type:'input_dummy'},number('p',12,0,100),number('i',2,0,100),number('d',10,0,100)]},
  {type:'atLeft',message0:'Đến ngã rẽ · rẽ trái'},
  {type:'atRight',message0:'Đến ngã rẽ · rẽ phải'},
  {type:'avoidLine',message0:'Tránh %1 khi ≤ %2 cm',args0:[
    {type:'field_dropdown',name:'side',options:[['trái','left'],['phải','right']]},number('n',21,18,25)]},
  {type:'recoverLine',message0:'Tiến tìm lại vạch · PID'},
  {type:'autoPick',message0:'Tự gắp · siêu âm 4 cm'},
  {type:'carryTo',message0:'Chở đến trạm %1 · PID',args0:[
    {type:'field_dropdown',name:'side',options:cfg.stations.map(([id,label])=>[label,id])}]},
  {type:'autoDrop',message0:'Thả tại vạch trạm · lùi xe'},
  {type:'branch',message0:'Nếu %1 %2 %3 thì %4 nếu không %5',args0:[...condition,slot('yes'),slot('no')]},
  {type:'repeat',message0:'Lặp %1 lần %2',args0:[number('n',5,1,100),slot('yes')]},
  {type:'untilLimit',message0:'Trong khi %1 %2 %3 tối đa %4 lần %5',args0:[...condition,number('n',10,1,100),slot('yes')]},
  {type:'report',message0:'In Serial %1',args0:[readSlot]}
];
Blockly.defineBlocksWithJsonArray([
  {type:'junction',message0:'Gặp ngã rẽ (1/0)',output:'Number',colour:169},
  {type:'start',message0:'Khi bắt đầu',nextStatement:null,colour:'#16856f'},
  ...Object.entries(sensorLabels).map(([type,message0])=>({type,message0,output:'Number',colour:169,
    args0:type==='line'?[number('channel',4,1,8)]:[]})),
  ...control.map(b=>({...b,previousStatement:null,nextStatement:null,colour:315})),
  ...types.map((type,i)=>({
    type,message0:labels[type]+(i<4?' %1 %%':i===4?' %1 ms':''),
    args0:i<5?[number('n',i===4?1000:60,0,i===4?60000:100)]:[],
    previousStatement:null,nextStatement:null,colour:i<4?'#316fc1':i<6?'#b45d1b':'#9054bf'
  }))
]);
const theme=Blockly.Theme.defineTheme('stemlab',{base:Blockly.Themes.Classic,
  componentStyles:{workspaceBackgroundColour:'#ffffff',toolboxBackgroundColour:'#f8fafc',toolboxForegroundColour:'#294555',
    flyoutBackgroundColour:'#eff5f8',flyoutForegroundColour:'#163944',flyoutOpacity:.98,scrollbarColour:'#678492',scrollbarOpacity:.5,insertionMarkerColour:'#78e4c3'},
  fontStyle:{family:'inherit',weight:'600',size:14}});
const robotTools=studioToolbox(number,slot);
const ws=Blockly.inject('blocks',{theme,media:'./blockly/media/',sounds:false,trashcan:true,maxBlocks:100,
  toolbox:robotTools,
  grid:{spacing:22,length:2,colour:'#c7d7df'},zoom:{controls:true,startScale:innerWidth<550?.65:1}});
decorateStudioToolbox();
let compactWorkspace=innerWidth<550;
new ResizeObserver(()=>{
  if($('blocks').hidden)return;
  Blockly.svgResize(ws);
  if(compactWorkspace!==(innerWidth<550)){
    compactWorkspace=!compactWorkspace;
    ws.setScale(compactWorkspace?.65:1);
    ws.scrollCenter();
  }
}).observe($('blocks'));
const serial=Blockly.serialization.workspaces, code=$('code'), lesson=$('lesson');
let manual=false, index=0;
let maker=false,peek='',switching=false;
const draftKey=()=>(maker?'maker.':'r1.')+index;
const drafts=new Map();
const robotOptions=lesson.innerHTML;
const pyHelp=document.querySelector('.pyHelp'),robotHelp=pyHelp.textContent;
function showPeek(){
  $('peekCode').hidden=!peek;
  $('peekCode').textContent=peek==='py'?pyCode.value:peek==='cpp'?code.value:'';
  $('peekCpp').setAttribute('aria-pressed',peek==='cpp');
  $('peekPy').setAttribute('aria-pressed',peek==='py');
}
$('peekCpp').onclick=()=>{peek=peek==='cpp'?'':'cpp';showPeek()};
$('peekPy').onclick=()=>{peek=peek==='py'?'':'py';showPeek()};
let manualPy=false;
const pyCode=$('pyCode');
let debugFrames=[],debugCursor=-1,debugLive=false,judgeBusy=false,checkpointHits=[];
function debugSnapshot(sample){
  if(!debugLive)return;
  const frame={x,y,angle,elapsed,travel,held,closed,line:[...sample.line],distanceCm:sample.distanceCm,drive:[...wheels],event:''};
  const last=debugFrames.at(-1);
  if(last&&Math.abs(last.x-x)<.01&&Math.abs(last.y-y)<.01&&last.elapsed===elapsed)return;
  debugFrames.push(frame);debugCursor=debugFrames.length-1;
}
function renderDebugFrame(i){
  if(!debugFrames.length)return;
  debugCursor=Math.max(0,Math.min(debugFrames.length-1,i));
  const f=debugFrames[debugCursor];
  [x,y,angle,elapsed,travel,held,closed,wheels]=[f.x,f.y,f.angle,f.elapsed,f.travel,f.held,f.closed,[...f.drive]];
  draw();
  $('debugInfo').textContent='Bước '+(debugCursor+1)+'/'+debugFrames.length+' · '+(elapsed/1000).toFixed(2)+' s';
}
function paintDebug(){
  $('debugTable').textContent=debugFrames.slice(-80).map((f,i)=>
    (i+1)+'. '+(f.elapsed/1000).toFixed(2)+'s · X '+f.x.toFixed(1)+' · Y '+f.y.toFixed(1)+' · L '+f.line.join('')+' · '+f.drive.join('/')).join('\n')||'Chưa có nhật ký';
  $('debugInfo').textContent=debugFrames.length?'Đã ghi '+debugFrames.length+' bước':'Chưa có lượt chạy';
}
function judgeCurrent(){
  const source=manual?code.value:generate();
  const checks=[
    ['Dò line 8 kênh',/Robot\.(pid|pidPlus)\(/.test(source)&&/Robot\.line\(|Robot\.junction/.test(source)],
    ['An toàn khi mất line',/Robot\.stop\(\)/.test(source)&&/Robot\.abortRoute\(\)/.test(source)],
    ['Gắp và giao hàng',/Robot\.(open|close)\(\)/.test(source)&&/junction/.test(source)],
    ['Mê cung ghi nhớ',/Robot\.maze(Start|Mark)\(/.test(source)&&/Robot\.pid/.test(source)]
  ];
  const points=checks.reduce((n,c)=>n+(c[1]?25:0),0);
  $('judgeTotal').textContent=points+'/100 điểm';
  $('judgeCases').innerHTML=checks.map(([name,ok])=>'<div class="judgeCase '+(ok?'pass':'fail')+'"><b>'+(ok?'✓':'○')+' '+name+'</b><br><small>'+(ok?'Đạt tiêu chí mã':'Thiếu khối hoặc lệnh cần thiết')+'</small></div>').join('');
}
function effectiveSpeed(){return cfg.speed*sim.speed*sim.battery}
function drawTelemetry(){
  const canvas=$('telemetry'),c=canvas.getContext('2d');
  c.clearRect(0,0,canvas.width,canvas.height);c.strokeStyle='#c5d7dd';c.lineWidth=1;
  for(let y=25;y<canvas.height;y+=25){c.beginPath();c.moveTo(0,y);c.lineTo(canvas.width,y);c.stroke()}
  const max=Math.max(1,telemetrySamples.length-1);
  const line=(key,color,scale)=>{c.strokeStyle=color;c.beginPath();telemetrySamples.forEach((s,i)=>{
    const px=i/max*canvas.width,py=canvas.height/2-s[key]*scale;
    i?c.lineTo(px,py):c.moveTo(px,py);
  });c.stroke()};
  line('left','#bd5716',.55);line('right','#087565',.55);line('error','#2868c1',8);
  c.fillStyle='#274556';c.font='12px monospace';c.fillText('L/R % · PID error',10,16);
}
function setSimOutputs(){
  $('simSpeedOut').textContent=Math.round(sim.speed*100)+'%';
  $('simGripOut').textContent=Math.round(sim.grip*100)+'%';
  $('simBatteryOut').textContent=Math.round(sim.battery*100)+'%';
  $('simNoiseOut').textContent=Math.round(sim.noise*100)+'%';
  $('simNote').textContent='Tốc độ '+Math.round(sim.speed*100)+'% · bám '+Math.round(sim.grip*100)+'% · pin '+Math.round(sim.battery*100)+'% · nhiễu '+Math.round(sim.noise*100)+'%'+(sim.fault>=0?' · hỏng L'+(sim.fault+1):'');
}
async function runJudge(){
  if(judgeBusy)return;
  judgeBusy=true;$('judgeRun').disabled=true;
  Object.assign(sim,{speed:1,grip:1,battery:1,noise:0,fault:-1,seed:0,applied:false});setSimOutputs();
  const source=manual?code.value:generate();
  if(source.startsWith('// ')){judgeCurrent();judgeBusy=false;$('judgeRun').disabled=false;return}
  const savedTrack=$('track').value,savedLesson=lesson.value;
  const cases=[
    ['Đường thẳng','straight',15000],
    ['Giao điểm','junctions',15000],
    ['Mê cung','maze',45000],
    ['Giao hàng','delivery',30000]
  ];
  let earned=0;
  $('judgeCases').innerHTML=cases.map(c=>'<div class="judgeCase"><b>'+c[0]+'</b><br><small>Đang chạy…</small></div>').join('');
  const cards=[...$('judgeCases').children];
  for(let i=0;i<cases.length;i++){
    const [name,track,limit]=cases[i];
    $('track').value=track;clear();$('run').click();
    const started=performance.now();
    await new Promise(resolve=>{
      const check=()=>{
        if($('stop').disabled||performance.now()-started>limit+5000)return resolve();
        setTimeout(check,60);
      };check();
    });
    const pass=$('status').textContent.includes('Đạt mục tiêu');
    if(pass)earned+=25;
    cards[i].className='judgeCase '+(pass?'pass':'fail');
    cards[i].innerHTML='<b>'+(pass?'✓':'○')+' '+name+'</b><br><small>'+($('status').textContent||'Không hoàn tất')+'</small>';
  }
  $('judgeTotal').textContent=earned+'/100 điểm';
  $('track').value=savedTrack;lesson.value=savedLesson;clear();
  judgeBusy=false;$('judgeRun').disabled=false;
}
function generate(){
  const expandMaze=mazePlanner(labyrinth);
  let budget=500;
  const stack=new Set();
  function chain(b,depth){
    const lines=[],pad='  '.repeat(depth);
    for(;b;b=b.getNextBlock()){
      if(--budget<0||depth>6)throw Error('Quá nhiều lệnh hoặc quá 6 cấp lồng nhau.');
      const name=b.type,n=b.getFieldValue('n')??'',sensor=b.getInputTargetBlock('read');
      if(maker&&!allowedMaker.has(name)||!maker&&name.startsWith('maker'))throw Error('Khối không thuộc chế độ hiện tại.');
      if(sensor&&(maker?!allowedMaker.has(sensor.type):sensor.type.startsWith('maker')))throw Error('Cảm biến không thuộc chế độ hiện tại.');
      const read=sensor?extensionCode(sensor)||'Robot.'+sensor.type+'('+(sensor.getFieldValue('channel')??'')+')':'missingSensor()';
      const test=read+' '+b.getFieldValue('op')+' '+b.getFieldValue('limit');
      const ext=extensionCode(b);
      if(ext)lines.push(pad+ext+';');
      else if(name==='callR1'){
        const key=b.getFieldValue('key'),defs=ws.getBlocksByType('defineR1').filter(x=>x.getFieldValue('key')===key);
        if(defs.length!==1||stack.has(key))throw Error('Hàm F'+(+key+1)+' cần đúng một định nghĩa và không được gọi đệ quy.');
        stack.add(key);lines.push(...chain(defs[0].getInputTargetBlock('yes'),depth));stack.delete(key);
      }else if(name==='ledLoop'){
        const body=chain(b.getInputTargetBlock('yes'),depth+1);
        if(depth!==1||stack.size||body.some(x=>!/^\s*(Robot\.pixel|Serial\.println\("|delay\()/.test(x))||!body.some(x=>/^\s*delay\([1-9]\d{2,}\)/.test(x)))
          throw Error('Đặt lặp mãi cuối chương trình, chỉ dùng NeoPixel, văn bản và ít nhất một chờ ≥ 100 ms.');
        lines.push(pad+'Robot.stop();',pad+'while (true) {',...body,pad+'}');
      }else if(name.startsWith('maze')){
        if(depth!==1)throw Error('Đặt các khối mê cung ngoài điều kiện và vòng lặp.');
        lines.push(...expandMaze(name,n).map(s=>pad+s));
      }
      else if(routeBlocks.includes(name))lines.push(...routeCode(name,depth,b.getFieldValue('side'),n).map(s=>pad+s));
      else if(name==='pid'||name==='pidPlus'){
        const keys=name==='pid'?['n','p','i','d']:['n','p','i','d','cap','slow'];
        lines.push(pad+'Robot.'+name+'('+keys.map(k=>b.getFieldValue(k)).join(', ')+');');
      }
      else if(name==='report')lines.push(pad+'Serial.println('+read+');');
      else if(['branch','repeat','untilLimit'].includes(name)){
        const id='i'+depth,guard=name==='untilLimit'?' && '+test:'';
        lines.push(pad+(name==='branch'?'if ('+test+') {':'for (int '+id+' = 0; '+id+' < '+n+guard+'; '+id+'++) {'));
        lines.push(...chain(b.getInputTargetBlock('yes'),depth+1));
        if(name==='branch'&&b.getInputTargetBlock('no')){
          lines.push(pad+'} else {',...chain(b.getInputTargetBlock('no'),depth+1));
        }
        lines.push(pad+'}');
      }else lines.push(pad+(name==='delay'?'':'Robot.')+name+'('+n+');');
    }
    return lines;
  }
  try{
    if(maker){
      const start=ws.getBlocksByType('makerStart')[0];
      if(!start)throw Error('Thiếu khối Chương trình ESP32-S3.');
      const part=slot=>chain(start.getInputTargetBlock(slot),1).join('\n').replace(/\bRobot\.(?=\w+\()/g,'Maker.');
      return '#include "StemMaker.h"\n\nvoid setup() {\n  Serial.begin(115200);\n'+part('init')+'\n}\n\nvoid loop() {\n'+part('repeat')+'\n  delay(1);\n}';
    }
    return '#include "STEMNEX.h"\n\nvoid setup() {\n  Robot.begin();\n}\n\nvoid loop() {\n'+chain(ws.getBlocksByType('start')[0]?.getNextBlock(),1).join('\n')+'\n}';
  }catch(e){return '// '+e.message}
}
function save(){
  const generated=generate();
  if(!manual) code.value=generated;
  if(!manualPy)pyCode.value=pythonFromBlocks(generated,maker);
  showPeek();
  device.invalidate();
  $('source').textContent=manual?'Đang dùng C++ chỉnh tay. Chọn “Dùng mã từ khối” để thay thế.':'Chạy mã từ các khối nối với “Khi bắt đầu”.';
  try{
    if(!$('pyPanel').hidden)$('source').textContent=manualPy?'Bản Python chỉnh tay · Dùng mã từ khối để tạo lại.':'Python từ khối · Chạy một lượt rồi dừng động cơ.';
    if(maker){
      if(!$('pyPanel').hidden&&!manualPy)$('source').textContent='MicroPython · Cài đặt một lần, sau đó lặp liên tục.';
      else if($('pyPanel').hidden&&!manual)$('source').textContent='Cài đặt chạy một lần. Vòng lặp chạy liên tục cho đến khi dừng.';
    }
    const draft={blocks:serial.save(ws),manual,code:code.value,manualPy,python:pyCode.value};
    drafts.set(draftKey(),draft);
    localStorage.setItem(draftKey(),JSON.stringify(draft));
    localStorage.setItem(maker?'maker.current':'r1.current',index);
    $('saved').textContent='Đã lưu trên máy';
  }catch{$('saved').textContent='Không lưu được bản nháp'}
}
function load(reset=false){
  if(maker){
    makerBoard.reset();index=Number(lesson.value);
    const [,task,start]=cfg.maker[index];
    $('task').textContent=task;
    let draft=drafts.get(draftKey());
    try{draft??=JSON.parse(localStorage.getItem(draftKey()))}catch{}
    if(reset)draft=null;
    serial.load(structuredClone(draft?.blocks||{blocks:{languageVersion:0,blocks:[start]}}),ws);
    manual=!!draft?.manual;manualPy=!!draft?.manualPy;
    code.value=draft?.code??'';pyCode.value=draft?.python??'';
    save();return;
  }
  if(editing)leaveEditor();
  index=Number(lesson.value);
  const [,task,commands]=cfg.lessons[index];
  $('task').textContent=task;
  let draft,legacy;
  try{
    draft=drafts.get(draftKey())??JSON.parse(localStorage.getItem(draftKey()));
    if(!index) legacy=localStorage.getItem('stem.studio.code');
  }catch{}
  if(reset){draft=null;legacy=null}
  const start={type:'start',x:22,y:26,deletable:false};
  let tail=start;
  for(const command of commands){
    const block=Array.isArray(command)?{type:command[0],...(command[1]?{fields:{n:command[1]}}:{})}:command;
    tail.next={block};tail=block;
  }
  serial.load(draft?.blocks||{blocks:{languageVersion:0,blocks:[start]}},ws);
  manual=draft?.manual??!!legacy;
  manualPy=!!draft?.manualPy;
  pyCode.value=draft?.python??'';
  code.value=draft?.code??legacy??'';
  $('barrier').checked=index===4||index===7||(index>=9&&index<cfg.deliveryStart);
  $('track').value=index>=cfg.lineStart?'digital':index>=cfg.sortStart?'sorting':index>=cfg.deliveryStart?'delivery':index>=9?'race':index>=7?'curve':'straight';
  if(index>=cfg.junctionStart)$('track').value=index===cfg.homeLesson?'sorting':'junctions';
  if(index>=cfg.mazeStart)$('track').value='maze';
  if(index>=cfg.ioStart)$('track').value='straight';
  save();clear();
}
function editor(cpp,py=false){
  $('blocks').hidden=cpp||py;code.hidden=!cpp;
  $('pyPanel').hidden=!py;
  $('pyTab').setAttribute('aria-pressed',py);
  $('download').textContent=py?'Tải .py':'Tải .ino';
  $('device').textContent=py?'Nạp C++':'Nạp code';
  $('cppTab').setAttribute('aria-pressed',cpp);
  $('blocksTab').setAttribute('aria-pressed',!cpp&&!py);
  if(!cpp&&!py){Blockly.svgResize(ws);ws.scrollCenter()}
  save();
}
$('pyTab').onclick=()=>editor(false,true);
pyCode.oninput=()=>{manualPy=true;save()};
$('cppTab').onclick=()=>editor(true);
$('blocksTab').onclick=()=>editor(false);
$('generate').onclick=()=>{
  if(!$('pyPanel').hidden){
    if(!manualPy||confirm('Thay mã Python đã chỉnh bằng mã từ khối?')){manualPy=false;save()}
    return;
  }
  if(manual&&!confirm('Thay mã C++ đã chỉnh bằng mã từ khối?'))return;
  manual=false;save();editor(true);
};
code.oninput=()=>{manual=true;save()};
$('reset').onclick=()=>{if(confirm('Khôi phục bài mẫu và bỏ bản nháp bài này?'))load(true)};
lesson.onchange=()=>{save();load();if(!$('blocks').hidden)ws.scrollCenter()};
$('device').onclick=()=>{$('upload').open=true;$('upload').scrollIntoView()};
$('download').onclick=()=>{
  save();
  const a=document.createElement('a');
  const py=!$('pyPanel').hidden;
  const cpp=maker?code.value.replace('#include "StemMaker.h"',()=>JSON.parse($('makerHeader').textContent)):code.value;
  a.href=URL.createObjectURL(new Blob([py?pythonScript():cpp],{type:'text/plain'}));
  a.download=maker?'STEMLab_Maker.'+(py?'py':'ino'):py?'STEMLab_R1.py':'STEMNEX_R1.ino';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
const ctx=$('arena').getContext('2d');
let x,y,angle,cargo,held,closed,trail,worker,timer,frame,elapsed;
let match;
let maze;
function updateMaze(){
  $('mazePanel').hidden=!maze;
  if(!maze)return;
  const steps=Math.max(0,maze.path.length-1);
  const target=maze.practice?'Luyện tập':'Thi đấu';
  $('mazePoints').textContent=target+' · '+maze.points+'/100 điểm';
  $('mazeClock').textContent='Còn '+((45000-elapsed)/1000).toFixed(2)+' s';
  $('mazeRoute').textContent=(maze.path.join(' → ')||'Chờ ghi nhớ')+' · '+steps*35+' cm';
}
function mazeAction(s){
  const pos=[x,y];
  if(s.setting==='mazeStart'){
    if(maze.path.length||distance(pos,labyrinth.nodes[5])>5)return false;
    maze.path.push(5);return true;
  }
  if(maze.path.at(-1)!==s.from||!labyrinth.links[s.from].includes(s.to)||
      distance(pos,labyrinth.nodes[s.to])>5)return false;
  maze.path.push(s.to);
  if(s.to===maze.target&&!maze.arrived){
    maze.arrived=true;maze.points=maze.oneWay?100:maze.practice?50:40;
  }
  return true;
}
let parcels,gripped,returned,order=[3,1,2];
const nearJaw=()=>parcels?.find(p=>distance(p.pos,tip())<=3);
function prepareSort(){
  returned=false;
  gripped=null;
  $('sortPanel').hidden=$('track').value!=='sorting';
  $('parcels').replaceChildren();
  if($('sortPanel').hidden)return null;
  return cfg.columns.slice(0,index===cfg.sortStart?1:3).map((cx,i)=>{
    const id=order[i], [name,color,y]=cfg.colors[id-1];
    const card=document.createElement('div'),label=document.createElement('b'),info=document.createElement('span');
    label.textContent=(i+1)+' · '+name;label.style.color=color;
    card.append(label,info);$('parcels').append(card);
    return {id,color,pos:[cx+12,60],goal:[cx,y],info};
  });
}
function sortScore(id){
  let total=0;
  for(const p of parcels){
    const points=p.delivered?30:p.picked?5:0;
    total+=points;
    p.info.textContent=points+'/30 · '+(p.delivered?'Đúng ô':p===gripped?'Đang giữ':p.picked?'Sai ô':'Chờ gắp');
  }
  const bonus=index===cfg.homeLesson?10:0;
  $('sortTotal').textContent=(total+(returned?bonus:0))+'/'+(30*parcels.length+bonus)+' điểm · Còn '+((45000-elapsed)/1000).toFixed(2)+' s'+(returned?' · Đã về đích':'');
  $('colorRead').textContent='Màu '+id+' · '+(cfg.colors[id-1]?.[0]||'Chưa rõ');
}
function updateScore(){
  $('scoreboard').hidden=!match;
  if(!match)return;
  const {picked,moved,finished,station}=match;
  const points=(picked?20:0)+(moved?30:0)+(finished?40:0)+(finished&&elapsed<=15000?10:0);
  $('points').textContent=points+' / 100 điểm';
  $('clock').textContent='Còn '+((30000-elapsed)/1000).toFixed(2)+' s';
  $('stage').textContent='Trạm '+station[1]+' · '+(finished?'Đã giao':held?moved?'Chờ thả':'Đang vận chuyển':picked?'Đã thả ngoài đích':'Chờ gắp');
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const tip=()=>[x+12*Math.cos(angle),y+12*Math.sin(angle)];
let travel=0,view,collision;
let gyroZ=0;
let wheels=[0,0],pid=null;
const sonarOffset=5; // cm from the axle in the lesson simulator
let eyes;
const physicalBits=()=>readLine(tracks[$('track').value],x,y,angle);
const highSignal=()=>$('polarity').value==='high';
function lineBits(){
  let bits=physicalBits();
  bits=highSignal()===eyes.high?bits:bits.map(b=>1-b);
  if(sim.applied){
    if(sim.fault>=0)bits[sim.fault]=0;
    for(let i=0;i<bits.length;i++){
      const noise=((sim.seed*17+i*29)%100)/100;
      if(noise<sim.noise)bits[i]=bits[i]?0:1;
    }
    sim.seed=(sim.seed+1)%10000;
  }
  return bits;
}
function resetCrossings(){
  eyes.count=eyes.streak=eyes.kind=eyes.branches=0;
  eyes.cross=lineBits().reduce((a,b)=>a+b)>=5;
}
function mobileBoxes(ms){
  if($('track').value!=='custom'||!arenaSpec.movers.length)return [];
  return arenaSpec.movers.map(([a,b,u,v,period])=>{
    const t=1-Math.abs(1-2*((ms/(period*1000))%1));
    return [a+(u-a)*t,b+(v-b)*t,10,10];
  });
}
function sensors(){
  const moving=mobileBoxes(elapsed);
  const c=Math.cos(angle),s=Math.sin(angle);
  const line=lineBits();
  const ox=x+sonarOffset*c,oy=y+sonarOffset*s;
  let range=0;
  for(let r=0;r<=220;r+=.5){
    // Snap sub-micron drift at a threshold so frame timing cannot add a loop.
    const u=Math.round((ox+r*c)*1e6)/1e6,v=Math.round((oy+r*s)*1e6)/1e6;
    if(u<=0||u>=cfg.width||v<=0||v>=cfg.height||
      ($('barrier').checked&&Math.abs(u-90)<=4&&Math.abs(v-60)<=12)||
      (maze&&labyrinth.touches(u,v))||customObstacleHit(u,v,moving)||(cargo&&!held&&distance(cargo,[u,v])<=3)||
      parcels?.some(p=>p!==gripped&&distance(p.pos,[u,v])<=3)){range=Math.round(r);break}
  }
  return {line,junctionCount:eyes.count,junctionKind:eyes.kind||0,distanceCm:range,yaw:Math.round(angle*180/Math.PI),gyroZ,itemColor:nearJaw()?.id||0};
}
function customObstacleHit(px,py,moving){
  if($('track').value!=='custom')return false;
  const inside=o=>Math.abs(px-o[0])<=o[2]/2&&Math.abs(py-o[1])<=o[3]/2;
  return arenaSpec.obstacles.some(inside)||moving.some(inside);
}
function gradeArena(){
  const score=$('arenaScore');
  score.hidden=editing||$('track').value!=='custom'||!parcels;
  if(score.hidden)return;
  const r=arenaSpec.rules,marks=checkpointHits.filter(Boolean).length;
  if(pilot){
    const passed=pilot.targets.filter(i=>checkpointHits[i]).length;
    score.textContent='PID · '+passed+'/'+pilot.targets.length+' mốc · '+(travel/100).toFixed(2)+' m · '+(elapsed/1000).toFixed(2)+' s · '+pilot.gaps+' lần mất vạch';
    $('raceInfo').textContent=pilot.phase;
    return;
  }
  const picked=parcels.filter(p=>p.picked).length;
  let right=0,wrong=0;
  for(const p of parcels){
    if(!p.picked||p===gripped)continue;
    const zone=arenaSpec.zones.findLast(([a,b,w,h])=>Math.abs(p.pos[0]-a)<=w/2&&Math.abs(p.pos[1]-b)<=h/2);
    if(zone)zone[4]===p.id?right++:wrong++;
  }
  const total=marks*r.Mark+picked*r.Pick+right*r.Right-wrong*r.Wrong;
  score.innerHTML='<strong>'+total+' điểm</strong> · Mốc '+marks+'/'+checkpointHits.length+' · Đã gắp '+picked+' · Đúng màu '+right+' · Sai màu '+wrong;
  if(r.Time)score.insertAdjacentHTML('afterbegin','<time>Còn '+Math.max(0,r.Time-elapsed/1000).toFixed(2)+' s</time>');
}
function draw(cameraMode){
  const barrier=$('barrier').checked;
  const sample=sensors();
  telemetrySamples.push({left:wheels[0]||0,right:wheels[1]||0,error:pid?.previous||0});
  if(telemetrySamples.length>300)telemetrySamples.shift();
  drawTelemetry();
  debugSnapshot(sample);
  paintDebug();
  showLineEyes($('eyes'),sample.line);
  $('lineState').textContent='Giao điểm '+eyes.count+' · '+(eyes.calibrated?'Đã hiệu chuẩn ':'Mặc định ')+(eyes.high?'HIGH':'LOW')+
    (eyes.kind?' · '+junctionNames[eyes.kind]:'')+(pid?.lost?' · Đang tìm vạch':eyes.recovered?' · Đã tìm lại vạch':'');
  $('sensors').textContent='L1–8  '+sample.line.join(' ')+' · '+sample.distanceCm+' cm · '+sample.yaw+'° · '+gyroZ+'°/s';
  const track=tracks[$('track').value];
  $('drive').textContent='Trái '+wheels[0]+'% · Phải '+wheels[1]+'%'+(pid?' · PID · e = '+pid.previous.toFixed(2):'')+(sample.line.reduce((a,b)=>a+b)>=5?' · Ngã rẽ':'');
  const goal=match?.station[2]??cfg.lessons[index][3];
  updateScore();
  gradeArena();
  if(parcels&&$('track').value!=='custom')sortScore(sample.itemColor);
  updateMaze();
  const showBeam=$('beamToggle').getAttribute('aria-pressed')==='true';
  const hitOffsetCm=sonarOffset+sample.distanceCm;
  const moving=mobileBoxes(elapsed);
  view?.({x,y,angle,travel,cargo,parcels,maze,home:index===cfg.homeLesson,closed,barrier,sample,track,goal,showBeam,hitOffsetCm,spec:arenaSpec,revision,editing,hits:checkpointHits,controls,preview,tool,moving,raceTrail:pilot?trail:null},cameraMode);
  ctx.setTransform(5,0,0,5,0,0);
  ctx.fillStyle='#e1edf3';ctx.fillRect(0,0,cfg.width,cfg.height);
  ctx.lineWidth=.25;ctx.strokeStyle='#bfd0db';ctx.beginPath();
  for(let a=0;a<=180;a+=10){ctx.moveTo(a,0);ctx.lineTo(a,120);ctx.moveTo(0,a);ctx.lineTo(180,a)}
  ctx.stroke();
  function disc([a,b],r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fill();
  }
  if(track===tracks.custom&&arenaSpec.mat)paintRaceMat(ctx,arenaSpec);
  ctx.strokeStyle='#050b0c';ctx.lineWidth=2;ctx.lineCap=ctx.lineJoin='round';
  for(const path of track){ctx.beginPath();for(const p of path)ctx.lineTo(...p);ctx.stroke()}
  if(match){
    ctx.lineWidth=1;
    for(const point of [cfg.pickup,...cfg.stations.map(s=>s[2])]){
      ctx.strokeStyle=point===cfg.pickup?'#088c74':'#83a6a2';
      ctx.beginPath();ctx.arc(...point,5.5,0,Math.PI*2);ctx.stroke();
    }
  }
  if(barrier){ctx.fillStyle='#e05a37';ctx.fillRect(86,48,8,24)}
  ctx.font='bold 3px monospace';
  if(maze){
    ctx.fillStyle='#b2cdc4';
    for(const [a,b,w,h] of labyrinth.walls)ctx.fillRect(a-w/2,b-h/2,w,h);
    ctx.font='bold 3.5px monospace';
    labyrinth.nodes.forEach(([a,b],id)=>{
      ctx.fillStyle=id===maze.target?'#b75703':id===5?'#00765f':'#1a4758';
      ctx.fillText(String(id),a+4,b-4);
      if(id===maze.target||id===5){
        ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.9;
        ctx.beginPath();ctx.arc(a,b,6,0,2*Math.PI);ctx.stroke();
      }
    });
  }else if($('track').value==='custom'){
    for(const [a,b,w,h,id] of arenaSpec.zones){
      ctx.save();ctx.strokeStyle=ctx.fillStyle=cfg.colors[id-1][1];ctx.globalAlpha=.32;
      ctx.fillRect(a-w/2,b-h/2,w,h);ctx.globalAlpha=1;ctx.lineWidth=.6;ctx.strokeRect(a-w/2,b-h/2,w,h);ctx.restore();
    }
    for(const [a,b,w,h] of arenaSpec.obstacles){ctx.fillStyle='#df6c4c';ctx.fillRect(a-w/2,b-h/2,w,h)}
    for(const [a,b] of moving){ctx.fillStyle='#ffb338';ctx.fillRect(a-5,b-5,10,10)}
    arenaSpec.checkpoints.forEach(([a,b],i)=>{
      ctx.strokeStyle=checkpointHits[i]?'#61e6a1':'#ffc15d';ctx.lineWidth=1;
      ctx.beginPath();ctx.arc(a,b,4.5,0,2*Math.PI);ctx.stroke();
      ctx.fillStyle='#915217';ctx.fillText('C'+(i+1),a+(a>160?-10:5),b-5);
    });
  }else if(parcels){
    if(index===cfg.homeLesson){
      ctx.strokeStyle='#ffbd43';ctx.lineWidth=1;ctx.beginPath();ctx.arc(20,60,5.5,0,2*Math.PI);ctx.stroke();
    }
    for(const cx of cfg.columns)for(const [name,color,cy] of cfg.colors){
      disc([cx,cy],6,color);disc([cx,cy],5,'#e1edf3');
      ctx.fillStyle=color;ctx.fillText(name,cx+7,cy+1);
    }
  }else{
    disc(goal,6,'#ffa54d');disc(goal,5,'#593e26');
    ctx.fillStyle='#b75703';ctx.fillText('ĐÍCH',goal[0]-4,goal[1]-9);
  }
  ctx.strokeStyle='#81e9be';ctx.lineWidth=.65;ctx.beginPath();
  for(const p of trail)ctx.lineTo(...p);
  ctx.stroke();
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.fillStyle='#081e1a';ctx.fillRect(-5,-8,10,16);
  ctx.fillStyle='#ecaa58';ctx.fillRect(-7,-5,14,10);
  ctx.fillStyle='#102c29';ctx.fillRect(-5,-3,8,6);
  ctx.fillStyle='white';ctx.fillText('R1',-3,1);
  for(const sign of [-1,1]){
    ctx.fillStyle='#cbe0d8';ctx.fillRect(5,sign*(closed?3:5)-.5,8,1);
    for(let i=-4;i<=4;i+=2)ctx.fillRect(i,sign*6.5-1,.4,2);
  }
  ctx.restore();
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.strokeStyle='#ffc15d';ctx.lineWidth=.25;ctx.setLineDash([1,1]);
  if(showBeam){
    ctx.beginPath();ctx.moveTo(sonarOffset,0);ctx.lineTo(hitOffsetCm,0);ctx.stroke();
  }
  sample.line.forEach((on,i)=>disc([4,(i-3.5)*.85],.36,on?'#66ff94':'#52616a'));
  ctx.restore();
  if(cargo){disc(cargo,2.6,'#fff');disc(cargo,2,'#e76b43')}
  for(const p of parcels||[]){disc(p.pos,3,'#fff');disc(p.pos,2.6,p.color)}
  $('tele').textContent='X '+x.toFixed(1)+' cm   ·   Y '+y.toFixed(1)+' cm   ·   '+Math.round(angle*180/Math.PI)+'°   ·   '+(elapsed/1000).toFixed(2)+' s   ·   '+(held?'Đang giữ vật':closed?'Gắp đóng':'Gắp mở');
}
function stop(msg){
  if(pilot&&pilot.running){pilot.running=false;pilot.phase=pilot.finished?'Đã về đích':'Đã dừng PID'}
  $('raceRun').disabled=!collision;
  $('raceChoice').disabled=false;
  $('shuffle').disabled=false;
  gyroZ=0;
  wheels=[0,0];pid=null;
  if(trail)draw();
  debugLive=false;
  worker?.terminate();clearTimeout(timer);cancelAnimationFrame(frame);
  $('run').disabled=!collision;$('stop').disabled=true;$('status').textContent=msg;
}
function clear(){
  pilot=null;
  $('raceInfo').textContent='Mô phỏng · 8 mắt';
  if($('track').value!=='custom'||!arenaSpec.mat)$('raceChoice').value='';
  $('arena').parentElement.classList.toggle('raceMat',$('track').value==='custom'&&!!arenaSpec.mat);
  $('ioPreview').hidden=true;
  stop('Sẵn sàng');x=20;y=60;angle=elapsed=travel=0;held=closed=false;
  telemetrySamples=[];sim.seed=0;
  if(!debugLive){debugFrames=[];debugCursor=-1;paintDebug()}
  eyes={count:0,cross:false,streak:0,next:10,high:false,search:false};
  match=$('track').value==='delivery'?{station:cfg.stations[index-cfg.deliveryStart]??cfg.stations[0]}:null;
  parcels=prepareSort();
  if($('track').value==='custom'){
    [x,y,angle]=arenaSpec.start;angle*=Math.PI/180;
    parcels=arenaSpec.goods.map(([a,b,id])=>({id,color:cfg.colors[id-1][1],pos:[a,b]}));
  }
  const lessonNo=index-cfg.mazeStart;
  maze=$('track').value==='maze'?{target:lessonNo===0?1:9,oneWay:lessonNo===1,
    practice:lessonNo===0||lessonNo===1,path:[],points:0}:null;
  checkpointHits=arenaSpec.checkpoints.map(()=>false);
  cargo=match?[...cfg.pickup]:!parcels&&!maze&&index===2?[60,60]:null;trail=[[x,y]];$('serial').textContent='';draw();
}
function animate(segments,done){
  let last=performance.now(),i=0;
  function step(now){
    let remaining=now-last;last=now;
    if(pilot)remaining=Math.min(remaining,120);
    while(i<segments.length && remaining>0){
      const prev=[x,y,angle,travel,held,closed];
      const s=segments[i];
      if(s.setting){
        if(s.setting==='io'){
          const box=$('ioPreview');box.hidden=false;
          box.firstElementChild.style.background=s.color;
          box.lastElementChild.textContent=s.label;
        }else if(s.setting.startsWith('maze')){
          if(!maze||!mazeAction(s)){stop('Sai mốc · Kiểm tra sa bàn và đường đi.');return}
        }else if(s.setting==='resetCount')resetCrossings();
        else {eyes.search=true;if(pid)pid.search=true}
        i++;continue;
      }
      if(s.pid&&!s.started){s.started=true;pid={gains:s.pid,sum:0,previous:0,next:0,search:eyes.search}}
      if(s.motion==='pid'&&pid.next<=0){
        const lost=pid.lost;
        const pair=pilot?pilot.step(lineBits(),x,y,angle,travel):followLine(pid,lineBits());
        if(lost&&!pid.lost)eyes.recovered=true;
        if(!pair){stop('Mất vạch · Đã dừng động cơ');return}
        wheels=pair;pid.next=pilot?10:20;
      }
      const limit=$('track').value==='sorting'||maze?45000:match?30000:
        $('track').value==='custom'&&arenaSpec.rules.Time?arenaSpec.rules.Time*1000:Infinity;
      const dt=Math.min(remaining,s.ms,eyes.next,pid?.next??10,limit-elapsed),amount=dt*s.speed/100000;
      if(pid)pid.next=Math.max(0,pid.next-dt);
      if(dt)gyroZ=Math.round(cfg.turn*sim.grip*s.speed/100*(s.motion==='left'?-1:s.motion==='right'?1:0));
      if(s.motion==='close'){
        closed=true;held=parcels?!!nearJaw():!!cargo&&distance(cargo,tip())<=3;
      }else if(s.motion==='open')held=closed=false;
      else {
        if(s.motion!=='pid'){
          pid=null;
          if(s.side)wheels=s.side==='motorLeft'?[s.left,wheels[1]]:[wheels[0],s.right];
          else if(s.motion!=='wheels')wheels=[s.left,s.right];
        }
        if(s.motion==='pid'||s.motion==='wheels'){
          const [nx,ny,na,d]=advanceDrive(x,y,angle,...wheels,dt,effectiveSpeed(),sim.grip);
          if(dt)gyroZ=Math.round((na-angle)*180000/(Math.PI*dt));
          x=nx;y=ny;angle=na;travel+=d;
        }else if(['left','right'].includes(s.motion))angle+=amount*cfg.turn*sim.grip*Math.PI/180*(s.motion==='right'?1:-1);
        else if(s.motion!=='stop'){
          const d=amount*effectiveSpeed()*(s.motion==='forward'?1:-1);
          x+=d*Math.cos(angle);y+=d*Math.sin(angle);
          travel+=d;
        }
      }
      const moving=mobileBoxes(elapsed+dt);
      const hit=maze&&(labyrinth.touches(x,y,8)||labyrinth.touches(...tip(),2))?'Chạm tường mê cung':
        (customObstacleHit(x,y,moving)||customObstacleHit(...tip(),moving))?'Chạm vật cản tùy chỉnh':collision(x,y,angle,held,$('barrier').checked);
      if(hit){[x,y,angle,travel,held,closed]=prev;draw();stop(hit);return}
      if(travel!==prev[3])trail.push([x,y]);
      if($('track').value==='custom')arenaSpec.checkpoints.forEach((p,k)=>{
        if(!checkpointHits[k]&&distance([x,y],p)<=6)checkpointHits[k]=true;
      });
      if(parcels){
        if(held){
          gripped??=nearJaw();
          gripped.picked=true;gripped.delivered=false;gripped.pos=tip();
        }else if(gripped){
          if(gripped.goal)gripped.delivered=distance(gripped.pos,gripped.goal)<=5;
          gripped=null;
        }
      }else if(held)cargo=tip();
      elapsed+=dt;remaining-=dt;s.ms-=dt;if(!s.ms)i++;
      eyes.next-=dt;
      if(eyes.next<=0){
        eyes.next=10;
        if(!s.calibrate)countEdge(eyes,lineBits());
      }
      if(s.calibrate&&!s.ms){
        if(physicalBits().join('')!=='00011000'){
          stop('Hiệu chuẩn thất bại · Chỉ đặt L4 và L5 trên vạch.');return;
        }
        eyes.high=highSignal();eyes.calibrated=true;resetCrossings();
      }
      if(elapsed>=limit){stop('Hết giờ · Đã dừng robot');return}
      if(pilot&&pilot.complete(x,y,travel)){
        pilot.finished=pilot.targets.every(k=>checkpointHits[k]);
        stop(pilot.finished?'PID hoàn thành · '+pilot.targets.length+'/'+pilot.targets.length+' mốc · '+(elapsed/1000).toFixed(2)+' s':'Đến đích nhưng còn thiếu mốc');
        return;
      }
      if(match){
        if(held){
          match.picked=true;
          if(distance(cargo,cfg.pickup)>=40)match.moved=true;
        }
      }
    }
    draw();
    if(i===segments.length){
      if(pilot){stop('Quá thời gian dò vạch');return}
      if(!done){sendSample();return}
      gyroZ=0;draw();
      if(maze){
        const end=maze.oneWay?maze.target:5;
        const ok=maze.arrived&&maze.path.at(-1)===end&&distance([x,y],labyrinth.nodes[end])<=5;
        if(ok)maze.points=maze.practice||maze.path.length-1===2*labyrinth.shortest(5,maze.target).length?100:80;
        stop(ok?'Đạt mục tiêu!':maze.arrived?'Cần trở về mốc 5.':'Chưa đến mốc '+maze.target+'.');return;
      }
      if($('track').value==='custom'){
        stop('Hoàn thành · '+checkpointHits.filter(Boolean).length+'/'+checkpointHits.length+' mốc · Đã gắp '+parcels.filter(p=>p.picked).length+'/'+parcels.length+' kiện');return;
      }
      if(parcels){
        const count=parcels.filter(p=>p.delivered).length;
        if(index===cfg.homeLesson&&count===parcels.length){
          returned=distance([x,y],[20,60])<=5;
          stop(returned?'Đạt mục tiêu!':'Đã giao đủ · Cần quay về xuất phát');return;
        }
        stop(count===parcels.length?'Đạt mục tiêu!':'Đã giao đúng '+count+'/'+parcels.length+' kiện');
        return;
      }
      const error=distance(cargo||[x,y],match?.station[2]??cfg.lessons[index][3]);
      if(match)match.finished=match.moved&&!held&&error<=5;
      stop(error<=5&&!held?'Đạt mục tiêu!':held?'Hãy mở tay gắp tại đích.':'Còn cách đích '+error.toFixed(1)+' cm');
    }else frame=requestAnimationFrame(step);
  }
  frame=requestAnimationFrame(step);
}
const url=URL.createObjectURL(new Blob([JSON.parse($('runtime').textContent)],{type:'text/javascript'}));
function sendSample(code){
  timer=setTimeout(()=>stop('Chương trình chạy quá lâu.'),2000);
  worker.postMessage({...sensors(),code});
}
$('run').onclick=()=>{
  if(!manual&&generate().startsWith('// ')){stop(generate().slice(3));return}
  if(!manual&&generate().includes('missingSensor()')){
    stop('Kéo khối cảm biến vào ô trống trước khi chạy.');return;
  }
  leaveEditor();
  save();clear();debugFrames=[];debugCursor=-1;debugLive=true;paintDebug();
  $('run').disabled=true;$('stop').disabled=false;$('status').textContent='Đang chạy…';
  $('raceRun').disabled=$('raceChoice').disabled=true;
  $('shuffle').disabled=true;
  worker=new Worker(url);
  worker.onerror=e=>stop(e.message||'Không thể chạy chương trình');
  worker.onmessage=({data})=>{
    clearTimeout(timer);
    if(data.error)return stop(data.error);
    $('serial').textContent=data.serial;animate(data.segments,data.done);
  };
  sendSample(code.value);
};
$('clear').onclick=clear;$('stop').onclick=()=>stop('Đã dừng');
try{lesson.value=localStorage.getItem('r1.current')||'0'}catch{}
if(lesson.selectedIndex<0)lesson.selectedIndex=0;
const device=setupDevice(()=>manual?code.value:generate());
const makerBoard=makerPreview(url);
const allowedMaker=new Set(makerToolbox().contents.flatMap(group=>group.contents.map(b=>b.type)));
$('makerRun').onclick=()=>{save();makerBoard.run(code.value)};
let robotSelection=lesson.value,makerSelection='0',lastTrack,lastBarrier;
try{makerSelection=localStorage.getItem('maker.current')||'0'}catch{}
function switchMode(next){
  if(next===maker||device.locked||judgeBusy||switching)return;
  switching=true;
  try{
    save();
    const cpp=!code.hidden,py=!$('pyPanel').hidden;
    if(maker){makerSelection=lesson.value;makerBoard.reset()}
    else{
      robotSelection=lesson.value;lastTrack=$('track').value;lastBarrier=$('barrier').checked;
      leaveEditor();stop('Đã dừng');
      if(document.body.classList.contains('focusArena'))$('expandView').click();
    }
    maker=next;
    document.body.classList.toggle('maker',maker);
    $('robotMode').setAttribute('aria-pressed',!maker);
    $('makerMode').setAttribute('aria-pressed',maker);
    $('makerPane').hidden=!maker;
    document.querySelector('.simulator').hidden=maker;
    $('boardName').lastChild.textContent=maker?'Maker · ESP32-S3':'R1 · ESP32-S3';
    pyHelp.textContent=maker?'ESP32-S3 cần cài MicroPython · USB 115200 · Chạy trong RAM. Thư viện Maker tự kèm khi chạy và tải .py. Chạy thử trên bo mô phỏng dùng C++.':robotHelp;
    const firmware=$('firmMode');
    firmware.options[1]=new Option(maker?'Maker · Mã đang soạn':'R1 · Mã đang soạn',maker?'maker':'robot');
    firmware.selectedIndex=maker?1:0;
    if(maker)lesson.replaceChildren(...cfg.maker.map(([name],i)=>new Option(String(i+1).padStart(2,'0')+' · '+name,i)));
    else lesson.innerHTML=robotOptions;
    lesson.value=maker?makerSelection:robotSelection;
    if(lesson.selectedIndex<0)lesson.selectedIndex=0;
    ws.getToolbox().clearSelection();
    ws.updateToolbox(maker?makerToolbox():robotTools);
    decorateStudioToolbox();
    load();editor(cpp,py);
    if(!maker&&lastTrack){$('track').value=lastTrack;$('barrier').checked=lastBarrier;clear()}
    try{localStorage.setItem('studio.mode',maker?'maker':'robot')}catch{}
  }finally{switching=false}
}
$('makerMode').onclick=()=>switchMode(true);
$('robotMode').onclick=()=>switchMode(false);
load();editor(manual);
$('barrier').onchange=clear;
$('beamToggle').onclick=function(){
  this.setAttribute('aria-pressed',this.getAttribute('aria-pressed')!=='true');
  draw();
};
$('track').onchange=()=>{leaveEditor();clear()};
$('polarity').onchange=clear;

$('simToggle').onclick=()=>{$('simPanel').hidden=!$('simPanel').hidden;setSimOutputs()};
$('simClose').onclick=()=>$('simPanel').hidden=true;
$('simApply').onclick=()=>{
  sim.speed=Number($('simSpeed').value)/100;
  sim.grip=Number($('simGrip').value)/100;
  sim.battery=Number($('simBattery').value)/100;
  sim.noise=Number($('simNoise').value)/100;
  sim.fault=Number($('simFault').value);sim.applied=true;setSimOutputs();clear();
};
$('simReset').onclick=()=>{
  Object.assign(sim,{speed:1,grip:1,battery:1,noise:0,fault:-1,seed:0,applied:false});
  $('simSpeed').value=100;$('simGrip').value=100;$('simBattery').value=100;$('simNoise').value=0;$('simFault').value='-1';
  setSimOutputs();clear();
};
$('debugToggle').onclick=()=>{$('debugPanel').hidden=!$('debugPanel').hidden;paintDebug()};
$('judgeToggle').onclick=()=>{$('judgePanel').hidden=!$('judgePanel').hidden;judgeCurrent()};

$('debugClose').onclick=()=>$('debugPanel').hidden=true;
$('judgeClose').onclick=()=>$('judgePanel').hidden=true;
$('debugBack').onclick=()=>renderDebugFrame(debugCursor-1);
$('debugNext').onclick=()=>renderDebugFrame(debugCursor+1);
$('debugClear').onclick=()=>{debugFrames=[];debugCursor=-1;paintDebug();draw()};
$('debugReplay').onclick=()=>{
  if(!debugFrames.length)return;
  let i=0;debugLive=false;
  const play=()=>{renderDebugFrame(i++);if(i<debugFrames.length)setTimeout(play,80)};
  play();
};
const canvas=$('twin'), historyArena=[], futureArena=[];
function bezier([a,b,c]){
  return Array.from({length:65},(_,i)=>{
    const t=i/64,u=1-t;
    return a.map((v,k)=>+(v*u*u+2*b[k]*u*t+c[k]*t*t).toFixed(3));
  });
}
const rectTool=k=>k==='obstacles'||k==='zones';
const instructions={
  movers:'Kéo từ điểm đầu đến điểm cuối. Khối vàng 10 × 10 cm đi và về trong một chu kỳ khi chạy.',
  curve:'Chạm điểm đầu, điểm điều khiển rồi điểm cuối. Nhấn Esc để hủy.',
  resize:'Kéo một góc trắng của vật cản hoặc vùng giao để đổi kích thước.',
  zones:'Chọn màu rồi kéo tạo vùng giao. Nếu chồng nhau, vùng tạo sau được ưu tiên.',
  move:'Kéo robot, vật cản, kiện hàng hoặc mốc đến vị trí mới.',
  line:'Giữ và kéo để vẽ vạch. Tắt bám lưới để vẽ đường cong tự do.',
  obstacles:'Chạm để đặt vật cản 12 × 12 cm. Kéo để tạo hình chữ nhật.',
  goods:'Chọn màu rồi chạm để đặt kiện. Chuyển sang Di chuyển để kéo kiện.',
  checkpoints:'Chạm để đặt mốc kiểm tra. Robot đi qua mốc sẽ đổi màu vòng.',
  erase:'Chạm vào vật thể hoặc nét line để xóa. Có thể hoàn tác.'
};
function selectTool(name){
  $('periodField').hidden=name!=='movers';
  controls=[];preview=null;
  tool=name;
  for(const b of $('arenaTools').children)b.setAttribute('aria-pressed',b.dataset.paint===name);
  $('arenaHelp').textContent=instructions[name];
  if(editing)draw();
}
document.addEventListener('keydown',e=>{if(editing&&e.key==='Escape')selectTool('move')});
for(const key of Object.keys(ruleDefaults)){
  const field=$('pts'+key);
  field.onchange=()=>{
    const before=JSON.stringify(arenaSpec);
    arenaSpec.rules[key]=Math.max(0,Math.min(999,Math.round(+field.value)));
    commitArena(before);
  };
}
for(const b of $('arenaTools').children)b.onclick=()=>selectTool(b.dataset.paint);
cfg.arenas.forEach((a,i)=>$('presetArena').add(new Option(a.name,i)));
cfg.arenas.forEach((a,i)=>{
  if(!a.mat)return;
  $('raceChoice').add(new Option(a.divider?'Hai làn · Đội đỏ':a.name,String(i)));
  if(a.divider)$('raceChoice').add(new Option('Hai làn · Đội xanh',i+'b'));
});
function selectRace(){
  const choice=$('raceChoice').value;
  if(!choice)return;
  const before=JSON.stringify(arenaSpec);
  arenaSpec=parseArena(structuredClone(cfg.arenas[parseInt(choice,10)]));
  if(choice.endsWith('b'))arenaSpec.start=[150,96,180];
  $('barrier').checked=false;
  commitArena(before);
  if(view&&!editing)mode('overview');
}
$('raceChoice').onchange=selectRace;
function runRace(){
  if(!collision||judgeBusy)return;
  if($('track').value!=='custom'||!arenaSpec.mat){
    $('raceChoice').selectedIndex=1;selectRace();
  }
  leaveEditor();clear();
  eyes.high=highSignal();eyes.calibrated=true;
  pilot=pid=racePilot(arenaSpec);
  pilot.running=true;
  pilot.targets=arenaSpec.checkpoints.flatMap(([u],i)=>
    !arenaSpec.divider||(u<90)===(x<90)?[i]:[]);
  debugFrames=[];debugCursor=-1;debugLive=true;
  $('run').disabled=$('raceRun').disabled=$('raceChoice').disabled=true;
  $('stop').disabled=false;
  $('status').textContent='PID tự động · Đang chạy mô phỏng';
  if(view&&$('flat').getAttribute('aria-pressed')!=='true')mode('overview');
  animate([{motion:'pid',speed:0,ms:120000}],true);
}
$('raceRun').onclick=runRace;
$('tryPID').onclick=()=>{runRace();canvas.scrollIntoView({block:'center'})};
$('roundArena').onclick=()=>{
  const lines=roundCourse(arenaSpec.lines);
  if(lines.reduce((n,path)=>n+path.length,0)>10000){
    $('arenaNote').textContent='Quá 10.000 điểm sau khi bo góc.';return;
  }
  const before=JSON.stringify(arenaSpec);
  arenaSpec.lines=lines;commitArena(before);
};
$('presetArena').onchange=e=>{
  if(!e.target.value)return;
  const before=JSON.stringify(arenaSpec);
  arenaSpec=parseArena(structuredClone(cfg.arenas[e.target.value]));
  $('raceChoice').value=arenaSpec.mat?e.target.value:'';
  if(cfg.arenas[e.target.value].round)arenaSpec.lines=roundCourse(arenaSpec.lines);
  e.target.value='';selectTool('move');commitArena(before);
};
function renderArenaData(){
  $('tryPID').hidden=!arenaSpec.mat;
  for(const key of Object.keys(ruleDefaults))$('pts'+key).value=arenaSpec.rules[key];
  $('arenaData').textContent=JSON.stringify(arenaSpec,null,2);
  $('heading').value=arenaSpec.start[2];
  $('undoArena').disabled=!historyArena.length;
  $('redoArena').disabled=!futureArena.length;
}
function editRefresh(){
  revision++;tracks.custom=arenaSpec.lines;
  $('track').value='custom';clear();
}
function commitArena(before){
  controls=[];preview=null;
  if(before!==JSON.stringify(arenaSpec)){
    historyArena.push(before);
    futureArena.length=0;
    if(historyArena.length>40)historyArena.shift();
    $('arenaNote').textContent='Thay đổi chưa lưu';
  }
  editRefresh();renderArenaData();
}
function leaveEditor(){
  if(!editing)return;
  editing=false;gesture=null;
  $('arena').after(canvas);$('arenaPanel').hidden=true;
  mode('overview');
}
$('arenaToggle').onclick=()=>{
  if(editing){leaveEditor();return}
  if(!view||judgeBusy)return;
  $('barrier').checked=false;
  editing=true;$('arenaPanel').hidden=false;
  $('arenaStage').append(canvas);canvas.hidden=false;
  selectTool('move');editRefresh();renderArenaData();
  $('arenaPanel').scrollIntoView({block:'start'});
};
$('arenaClose').onclick=leaveEditor;
$('tryArena').onclick=()=>{
  leaveEditor();$('run').click();canvas.scrollIntoView({block:'center'});
};
$('heading').onchange=()=>{
  const before=JSON.stringify(arenaSpec);
  arenaSpec.start[2]=Number($('heading').value);commitArena(before);
};
function restoreArena(from,to,message){
  if(!from.length||gesture)return;
  to.push(JSON.stringify(arenaSpec));
  arenaSpec=JSON.parse(from.pop());editRefresh();renderArenaData();
  $('arenaNote').textContent=message;
}
$('undoArena').onclick=()=>restoreArena(historyArena,futureArena,'Đã hoàn tác');
$('redoArena').onclick=()=>restoreArena(futureArena,historyArena,'Đã làm lại');
const clampArena=(n,min,max)=>Math.max(min,Math.min(n,max));
function point(e){
  const step=$('snapGrid').checked?5:1;
  return canvas.arenaPoint(e).map((v,i)=>clampArena(Math.round(v/step)*step,0,i?120:180));
}
function pick(p){
  for(const key of ['goods','movers','obstacles','checkpoints','zones']){
    const i=arenaSpec[key].findLastIndex(o=>rectTool(key)?
      Math.abs(p[0]-o[0])<=o[2]/2+1&&Math.abs(p[1]-o[1])<=o[3]/2+2:distance(p,o)<=5);
    if(i>=0)return [key,i];
  }
  if(distance(p,arenaSpec.start)<=11)return ['start',0];
  const i=arenaSpec.lines.findLastIndex(path=>path.some(([a,b],j)=>{
    if(!j)return false;
    const [u,v]=path[j-1],dx=a-u,dy=b-v;
    const t=clampArena(((p[0]-u)*dx+(p[1]-v)*dy)/(dx*dx+dy*dy||1),0,1);
    return distance([u+t*dx,v+t*dy],p)<3;
  }));
  return i>=0?['lines',i]:[];
}
canvas.addEventListener('pointerdown',e=>{
  if(!editing||gesture||e.button!==0)return;
  const p=point(e),[key,i]=pick(canvas.arenaPoint(e)),before=JSON.stringify(arenaSpec);
  const [a,b]=p;
  if(tool==='curve'){
    controls.push(p);
    if(controls.length===3){
      if(distance(controls[0],p)>0)arenaSpec.lines.push(bezier(controls));
      commitArena(before);selectTool('curve');
    }else{
      $('arenaHelp').textContent=controls.length===1?'Chọn điểm điều khiển để uốn cong.':'Chọn điểm cuối để hoàn tất đường cong.';
      draw();
    }
    return;
  }
  if(tool==='resize'){
    const cursor=canvas.arenaPoint(e);
    for(const kind of ['obstacles','zones'])for(const obj of arenaSpec[kind]){
      const [cx,cy,w,h]=obj;
      for(const sx of [-1,1])for(const sy of [-1,1]){
        if(distance(cursor,[cx+sx*w/2,cy+sy*h/2])>4)continue;
        gesture={id:e.pointerId,before,p:[cx-sx*w/2,cy-sy*h/2],obj,key:kind,resize:true};
        canvas.setPointerCapture(e.pointerId);return;
      }
    }
    return;
  }
  if(tool==='erase'){
    if(key&&key!=='start')arenaSpec[key].splice(i,1);
    commitArena(before);return;
  }
  let obj;
  if(tool==='move'){
    if(!key||key==='lines')return;
    obj=key==='start'?arenaSpec.start:arenaSpec[key][i];
  }else{
    obj=tool==='line'?[p]:rectTool(tool)?[clampArena(a,6,174),clampArena(b,6,114),12,12]:
      tool==='goods'?[clampArena(a,3,177),clampArena(b,3,117),Number($('parcelColor').value)]:p.slice();
    if(tool==='zones')obj.push(Number($('parcelColor').value));
    if(tool==='movers'){
      const u=clampArena(a,5,175),v=clampArena(b,5,115);
      obj=[u,v,u,v,clampArena(Math.round(+$('periodArena').value)||5,1,120)];
    }
    arenaSpec[tool==='line'?'lines':tool].push(obj);
  }
  canvas.setPointerCapture(e.pointerId);
  gesture={id:e.pointerId,before,p,obj,key:tool==='move'?key:tool,initial:obj.slice()};
  editRefresh();
});
canvas.addEventListener('pointermove',e=>{
  if(!editing)return;
  const p=point(e);
  $('arenaCoords').textContent='X '+p[0]+' · Y '+p[1]+' cm';
  if(tool==='curve'&&controls.length===2){preview=bezier([...controls,p]);draw();return}
  if(gesture?.id!==e.pointerId)return;
  const {obj,key,p:[a,b],initial}=gesture;
  const dx=p[0]-a,dy=p[1]-b;
  if(key==='line'){
    if(distance(obj.at(-1),p)<1)return;
    obj.push(p);
  }else if(key==='movers'){
    if(tool==='movers'){
      obj[2]=clampArena(p[0],5,175);obj[3]=clampArena(p[1],5,115);
    }else{
      for(const k of [0,1]){
        const delta=clampArena(k?dy:dx,5-Math.min(initial[k],initial[k+2]),(k?115:175)-Math.max(initial[k],initial[k+2]));
        obj[k]=initial[k]+delta;obj[k+2]=initial[k+2]+delta;
      }
    }
  }else if(rectTool(tool)||gesture.resize){
    if(Math.abs(dx)<2||Math.abs(dy)<2)return;
    obj.splice(0,4,a+dx/2,b+dy/2,Math.abs(dx),Math.abs(dy));
    $('arenaCoords').textContent=Math.abs(dx)+' × '+Math.abs(dy)+' cm';
  }else{
    const r=key==='start'?13:key==='goods'?3:0;
    const w=rectTool(key)?obj[2]/2:r,h=rectTool(key)?obj[3]/2:r;
    obj[0]=clampArena(initial[0]+dx,w,180-w);obj[1]=clampArena(initial[1]+dy,h,120-h);
  }
  editRefresh();
});
function endEdit(e){
  if(gesture?.id!==e.pointerId)return;
  const {before,key,obj}=gesture;gesture=null;
  if(e.type!=='pointerup'||key==='line'&&obj.length<2||key==='movers'&&obj[0]===obj[2]&&obj[1]===obj[3])arenaSpec=JSON.parse(before);
  commitArena(before);
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,endEdit);
$('addLine').onclick=()=>{
  const before=JSON.stringify(arenaSpec);
  const kind=$('arenaKind').value;
  const x1=Number($('ax1').value),y1=Number($('ay1').value),x2=Number($('ax2').value),y2=Number($('ay2').value);
  if(kind==='line'&&(x1!==x2||y1!==y2)&&[x1,y1,x2,y2].every((n,i)=>n>=0&&n<=(i%2?120:180))){
    arenaSpec.lines.push([[x1,y1],[x2,y2]]);
  }else if(kind==='obstacle'&&x1>=0&&x1<=180&&y1>=0&&y1<=120&&x2>0&&y2>0){
    arenaSpec.obstacles.push([x1,y1,x2,y2]);
  }else if(kind==='checkpoint'&&x1>=0&&x1<=180&&y1>=0&&y1<=120){
    arenaSpec.checkpoints.push([x1,y1]);
  }
  commitArena(before);
};
$('clearArena').onclick=()=>{
  const before=JSON.stringify(arenaSpec);arenaSpec=blankArena();commitArena(before);
};
$('saveArena').onclick=()=>{
  try{localStorage.setItem('stem.arena',JSON.stringify(arenaSpec));$('arenaNote').textContent='Đã lưu trên máy'}
  catch{$('arenaNote').textContent='Không lưu được. Hãy xuất JSON.'}
};
function parseArena(raw){
  const data=Array.isArray(raw)?{lines:raw}:raw;
  if(!data||!Array.isArray(data.lines)||(data.width??180)!==180||(data.height??120)!==120)
    throw Error('Cần sa bàn 180 × 120 cm có danh sách line.');
  const {lines,obstacles=[],checkpoints=[],goods=[],start=[20,60,0]}=data;
  const zones=data.zones??[],movers=data.movers??[],rules={...ruleDefaults,...data.rules};
  const point=(p,n)=>Array.isArray(p)&&p.length===n&&p.every(Number.isFinite)&&
    p[0]>=0&&p[0]<=180&&p[1]>=0&&p[1]<=120;
  const valid=(list,test)=>Array.isArray(list)&&list.length<=500&&list.every(test);
  let count=0;
  if(!valid(lines,path=>Array.isArray(path)&&path.length>=2&&(count+=path.length)<=10000&&path.every(p=>point(p,2)))||
    !valid(obstacles,p=>point(p,4)&&p[2]>0&&p[2]<=180&&p[3]>0&&p[3]<=120)||
    !valid(goods,p=>point(p,3)&&[1,2,3].includes(p[2]))||
    !valid(movers,p=>point(p,5)&&[0,2].every(i=>p[i]>=5&&p[i]<=175&&p[i+1]>=5&&p[i+1]<=115)&&p[4]>=1&&p[4]<=120)||
    !valid(zones,p=>point(p,5)&&p[2]>=2&&p[3]>=2&&p[0]>=p[2]/2&&p[0]+p[2]/2<=180&&p[1]>=p[3]/2&&p[1]+p[3]/2<=120&&[1,2,3].includes(p[4]))||
    !Object.values(rules).every(n=>Number.isInteger(n)&&n>=0&&n<=999)||
    !valid(checkpoints,p=>point(p,2))||!point(start,3)||![0,90,180,270].includes(start[2]))
    throw Error('Kiểm tra tọa độ, loại vật thể hoặc số lượng điểm.');
  const extras=data.mat===true?{mat:true,divider:data.divider===true,ring:data.ring===true,finish:point(data.finish,2)?data.finish:null}:{};
  return {lines,obstacles,movers,checkpoints,goods,start,zones,rules,...extras};
}
$('importArena').onclick=()=>$('arenaFile').click();
$('arenaFile').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.value='';
  try{
    if(file.size>1000000)throw Error('Tệp vượt quá 1 MB.');
    const next=parseArena(JSON.parse(await file.text()));
    if(!editing||gesture)return;
    const before=JSON.stringify(arenaSpec);
    arenaSpec=next;commitArena(before);
    $('arenaNote').textContent='Đã nhập sân. Bấm Lưu sa bàn để giữ trên máy.';
  }catch(err){
    $('arenaNote').textContent='Không thể nhập. '+(err instanceof SyntaxError?'JSON không hợp lệ.':err.message);
  }
};
$('exportArena').onclick=()=>{
  const blob=new Blob([JSON.stringify({width:180,height:120,...arenaSpec},null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='stemlab-arena.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
renderArenaData();
$('judgeRun').onclick=runJudge;
setSimOutputs();
$('shuffle').onclick=()=>{order.push(order.shift());clear()};
function mode(id){
  $('arena').hidden=id!=='flat';$('twin').hidden=id==='flat';
  for(const key of cameraModes)$(key).setAttribute('aria-pressed',key===id);
  draw(id);
}
const cameraModes=['orbit','driver','overview','flat'];
for(const key of cameraModes)$(key).onclick=()=>mode(key);
arenaPhysics(cfg).then(fn=>{
  collision=fn;$('run').disabled=$('raceRun').disabled=false;$('engine').textContent='Rapier 2D';
}).catch(e=>{console.error(e);$('engine').textContent='Lỗi tải Rapier'});
motionView($('twin'),cfg).then(fn=>{
  view=fn;$('arenaToggle').disabled=$('orbit').disabled=$('overview').disabled=$('driver').disabled=false;mode('orbit');
}).catch(e=>{console.error(e);$('orbit').title='Không tải được mô hình hoặc WebGL';$('orbit').textContent='3D không khả dụng'});
ws.addChangeListener(e=>{if(!switching&&!e.isUiEvent)save()});
let reopenMaker=false;
try{reopenMaker=localStorage.getItem('studio.mode')==='maker'}catch{}
if(reopenMaker)switchMode(true);
})();

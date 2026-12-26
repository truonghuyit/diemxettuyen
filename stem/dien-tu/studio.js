(() => {
  const $ = id => document.getElementById(id);
  const key = 'circuitkit.blocks.v1';
  const number = (value,min,max) => ({type:'field_number',name:'N',value,min,max,precision:1});
  const slot = name => ({type:'input_statement',name});
  const defs = {
    start:{message0:'Khi bắt đầu',colour:'#17644f'},
    forward:{message0:'Tiến %1 cm',args0:[number(40,1,200)],colour:'#176bb3'},
    back:{message0:'Lùi %1 cm',args0:[number(20,1,200)],colour:'#176bb3'},
    left:{message0:'Rẽ trái %1 °',args0:[number(90,1,360)],colour:'#176bb3'},
    right:{message0:'Rẽ phải %1 °',args0:[number(90,1,360)],colour:'#176bb3'},
    on:{message0:'Bật LED 13',colour:'#a45015'},
    off:{message0:'Tắt LED 13',colour:'#a45015'},
    wait:{message0:'Chờ %1 ms',args0:[number(500,1,10000)],colour:'#854a95'},
    repeat:{message0:'Lặp %1 lần %2',args0:[number(4,1,50),slot('DO')],colour:'#854a95'},
    sensor:{message0:'Nếu A0 < %1 %2 nếu không %3',args0:[number(512,0,1023),slot('DO'),slot('ELSE')],colour:'#007674'}
  };
  const types=Object.keys(defs);
  Blockly.defineBlocksWithJsonArray(types.map(k=>({
    type:'ck_'+k,...defs[k],nextStatement:null,...(k==='start'?{}:{previousStatement:null})
  })));
  const ws=Blockly.inject('blocks',{
    toolbox:{kind:'flyoutToolbox',contents:types.slice(1).map(t=>({kind:'block',type:'ck_'+t}))},
    media:'./blockly/media/',sounds:false,trashcan:true,maxBlocks:100,
    move:{scrollbars:true,drag:true,wheel:true},grid:{spacing:20,length:2,colour:'#c2d9ce',snap:true},
    zoom:{controls:true,startScale:innerWidth < 600 ? 0.66 : 0.91,minScale:.45,maxScale:1.5}
  });
  new ResizeObserver(()=>Blockly.svgResize(ws)).observe($('blocks'));
  const demo={
    square:[['on'],['repeat',4,[['forward',60],['right',90]]],['off']],
    blink:[['repeat',5,[['on'],['wait',400],['off'],['wait',400]]]],
    sensor:[['repeat',40,[['sensor',512,[['on']],[['off']]],['wait',250]]]],
    zigzag:[['forward',80],['right',135],['forward',110],['left',135],['forward',80]],
    blank:[]
  };
  let selected='square', last='', program=null, frame=0, steps=0;
  let x,y,angle,distance,light,trace;
  const status = msg => $('state').textContent=msg;
  const format = n=>n.toLocaleString('vi-VN',{maximumFractionDigits:1});
  function draw(){
    $('bot').setAttribute('transform','translate('+x+' '+y+') rotate('+angle+')');
    $('track').setAttribute('d',trace+' L'+x+' '+y);
    $('lamp').setAttribute('fill',light?'#ff602c':'#23453e');
    $('led').textContent=light?'LED bật':'LED tắt';
    $('distance').textContent=format(distance)+' cm';
    $('heading').textContent='Góc '+format(((angle%360)+360)%360)+'°';
  }
  function halt(message){
    cancelAnimationFrame(frame);
    frame=0; program=null;
    ws.highlightBlock(null);
    $('step').disabled=false;
    $('stop').disabled=true;
    $('run').disabled=false; $('run').textContent='▶ Chạy';
    status(message);
  }
  function reset(){
    halt('Sẵn sàng chạy từ khối đầu tiên.');
    x=130;y=90;angle=distance=steps=0;light=false;trace='M130 90';
    draw();
  }
  function create(k,n){
    const b=ws.newBlock('ck_'+k);
    if(n!==undefined)b.setFieldValue(String(n),'N');
    b.initSvg(); b.render();
    return b;
  }
  function attach(conn,list){
    for(const [type,n,body,other] of list){
      const b=create(type,n);
      conn.connect(b.previousConnection);
      if(body)attach(b.getInput('DO').connection,body);
      if(other)attach(b.getInput('ELSE').connection,other);
      conn=b.nextConnection;
    }
  }
  function read(b){
    const rows=[];
    for(;b;b=b.getNextBlock()){
      if(!b.isEnabled())continue;
      const k=b.type.slice(3);
      const node=[k];
      if(b.getField('N'))node.push(+b.getFieldValue('N'));
      for(const id of ['DO','ELSE'])if(b.getInput(id))node.push(read(b.getInputTargetBlock(id)));
      rows.push(node);
    }
    return rows;
  }
  function snapshot(){
    return ws.getTopBlocks(true).map(b=>({x:b.getRelativeToSurfaceXY().x,y:b.getRelativeToSurfaceXY().y,
      start:b.type==='ck_start',rows:read(b.type==='ck_start'?b.getNextBlock():b)}));
  }
  function validate(groups){
    if(!Array.isArray(groups)||groups.filter(g=>g.start===true).length!==1)throw Error('Thiếu khối bắt đầu.');
    let count=1;
    function verify(rows,depth){
      if(!Array.isArray(rows)||depth>30)throw Error('Cấu trúc khối không hợp lệ.');
      for(const row of rows){
        if(++count>100 || !Array.isArray(row) || !types.slice(1).includes(row[0]))throw Error('Khối không hợp lệ hoặc quá 100 khối.');
        const args=defs[row[0]].args0||[];
        if(row.length!==args.length+1)throw Error('Thiếu thông tin khối.');
        args.forEach((arg,i)=>{
          const v=row[i+1];
          if(arg.type==='input_statement')verify(v,depth+1);
          else if(!Number.isInteger(v)||v<arg.min||v>arg.max)throw Error('Giá trị khối nằm ngoài giới hạn.');
        });
      }
    }
    for(const group of groups){
      if(typeof group.start!=='boolean'||![group.x,group.y].every(n=>Number.isFinite(n)&&Math.abs(n)<50000))throw Error('Vị trí không hợp lệ.');
      verify(group.rows,0);
    }
  }
  function load(groups,name){
    validate(groups);
    Blockly.Events.disable();
    try{
      ws.clear();
      for(const group of groups){
        let first;
        if(group.start){
          first=create('start');
          first.setDeletable(false);first.setMovable(false);
          attach(first.nextConnection,group.rows);
        }else if(group.rows.length){
          const temp=create('start');
          attach(temp.nextConnection,group.rows);
          first=temp.getNextBlock();
          temp.nextConnection.disconnect();
          temp.dispose(false);
        }
        if(first)first.moveBy(group.x,group.y);
      }
      ws.clearUndo();
    }finally{Blockly.Events.enable();}
    selected=name;
    $('demo').value=name;
    ws.scroll(0,0);
    reset(); sync();
  }
  function sample(name){
    load([{start:true,x:20,y:24,rows:demo[name]}],name);
  }
  function sketch(rows){
    const lines=[];
    let driving=false;
    function emit(seq,pad='  ',level=0){
      for(const [k,n,body,no] of seq){
        if(k==='repeat'){
          const i='i'+level;
          lines.push(pad+'for (int '+i+' = 0; '+i+' < '+n+'; ++'+i+') {');
          emit(body,pad+'  ',level+1);
          lines.push(pad+'}');
        } else if(k==='sensor'){
          lines.push(pad+'if (analogRead(A0) < '+n+') {');
          emit(body,pad+'  ',level+1);
          lines.push(pad+'} else {');
          emit(no,pad+'  ',level+1);
          lines.push(pad+'}');
        } else if(k==='wait')lines.push(pad+'delay('+n+');');
        else if(k==='on'||k==='off')lines.push(pad+'digitalWrite(13, '+(k==='on'?'HIGH':'LOW')+');');
        else {
          driving=true;
          const wheels={forward:'1, 1',back:'-1, -1',left:'-1, 1',right:'1, -1'}[k];
          const rate=k==='forward'||k==='back'?'CM_PER_SEC':'DEG_PER_SEC';
          lines.push(pad+'drive('+wheels+', round(1000.0 * '+n+' / '+rate+'));');
        }
      }
    }
    emit(rows);
    const engine=driving?`#include <Servo.h>
// Servo quay liên tục, hai bánh lắp đối xứng.
Servo leftWheel, rightWheel;
const float CM_PER_SEC = 20.0;
const float DEG_PER_SEC = 90.0;
void drive(int left, int right, unsigned long ms) {
  leftWheel.writeMicroseconds(1500 + 200 * left);
  rightWheel.writeMicroseconds(1500 - 200 * right);
  delay(ms);
  leftWheel.writeMicroseconds(1500);
  rightWheel.writeMicroseconds(1500);
}
`:'';
    return engine+'\nvoid setup() {\n  pinMode(13, OUTPUT);\n'+
      (driving?'  leftWheel.attach(9);\n  rightWheel.attach(10);\n':'')+lines.join('\n')+'\n}\n\nvoid loop() {}\n';
  }
  function sync(){
    const groups=snapshot(), data=JSON.stringify(groups);
    $('sketch').textContent=sketch(groups.find(g=>g.start)?.rows||[]);
    if(groups.length>1)status('Chỉ chạy các khối nối với “Khi bắt đầu”.');
    try{localStorage.setItem(key,JSON.stringify({groups,name:selected}));}
    catch{$('persistence').textContent='Không thể tự lưu. Hãy tải khối về máy.';}
    last=data;
  }

  function* sequence(b){
    for(;b;b=b.getNextBlock()){
      if(!b.isEnabled())continue;
      if(++steps>5000)throw Error('Đã dừng sau 5 000 lệnh. Hãy giảm số vòng lặp.');
      const type=b.type.slice(3), n=+b.getFieldValue('N');
      if(type==='repeat'){
        for(let i=0;i<n;i++)yield* sequence(b.getInputTargetBlock('DO'));
      }else if(type==='sensor'){
        yield* sequence(b.getInputTargetBlock(+$('analog').value<n?'DO':'ELSE'));
      }else yield {type,n,id:b.id};
    }
  }
  function advance(single){
    let next;
    try{next=program.next();}
    catch(e){return halt(e.message);}
    if(next.done)return halt(steps?'Hoàn thành · '+format(distance)+' cm.':'Hãy ghép lệnh dưới khối bắt đầu.');
    const {type,n,id}=next.value;
    ws.highlightBlock(id);
    const turn=type==='right'?n:type==='left'?-n:0;
    const cm=type==='forward'?n:type==='back'?-n:0;
    const ms=type==='wait'?n:Math.abs(turn)*1000/90+Math.abs(cm)*50;
    const x0=x,y0=y,a0=angle,d0=distance,theta=angle*Math.PI/180;
    const start=performance.now();
    if(type==='on'||type==='off')light=type==='on';
    status(defs[type].message0.replace('%1',n));
    function render(now){
      const p=single||!ms?1:Math.max(0,Math.min(1,(now-start)/ms));
      x=x0+2*cm*Math.cos(theta)*p;y=y0+2*cm*Math.sin(theta)*p;
      distance=d0+Math.abs(cm)*p;angle=a0+turn*p;
      draw();
      if(p<1){frame=requestAnimationFrame(render);return;}
      if(cm)trace+=' L'+x+' '+y;
      if(!single)frame=requestAnimationFrame(()=>advance(false));
    }
    render(start);
  }
  function start(single){
    tab(false);
    if(!program){
      const roots=ws.getBlocksByType('ck_start',false);
      if(roots.length!==1)return status('Chỉ dùng một khối Khi bắt đầu.');
      reset();
      program=sequence(roots[0].getNextBlock());
    }
    $('stop').disabled=false;
    $('step').disabled=!single;$('run').disabled=!single;
    advance(single);
    if(single && program)$('run').textContent='▶ Tiếp tục';
  }
  function tab(code){
    $('simView').hidden=code;$('codeView').hidden=!code;
    $('simTab').setAttribute('aria-pressed',String(!code));
    $('codeTab').setAttribute('aria-pressed',String(code));
  }
  function download(name,data){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}));
    a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  $('codeTab').onclick=()=>tab(true);
  $('simTab').onclick=()=>tab(false);
  $('run').onclick=()=>start(false);
  $('step').onclick=()=>start(true);
  $('stop').onclick=()=>halt('Đã dừng. Bấm Chạy để bắt đầu lại.');
  $('undo').onclick=()=>ws.undo(false);
  $('reset').onclick=reset;
  $('analog').oninput=()=>{$('reading').value=$('analog').value;};
  $('copyCode').onclick=async()=>{
    try{await navigator.clipboard.writeText($('sketch').textContent);status('Đã sao chép mã Arduino.');}
    catch{status('Hãy chọn và sao chép mã trong khung.');}
  };
  $('ino').onclick=()=>download('CircuitKit.ino',$('sketch').textContent);
  $('saveBlocks').onclick=()=>download('CircuitKit.json',JSON.stringify(snapshot(),null,2));
  $('loadBlocks').onclick=()=>$('json').click();
  function replaceOK(){
    return selected!=='custom'||confirm('Thay các khối đang chỉnh sửa? Tải tệp JSON trước nếu muốn giữ bản cũ.');
  }
  $('json').onchange=async e=>{
    const file=e.target.files[0]; e.target.value='';
    if(!file)return;
    try{
      if(file.size>200000)throw Error('Tệp quá lớn.');
      const groups=JSON.parse(await file.text());
      validate(groups);
      if(replaceOK())load(groups,'custom');
    }catch{status('Không mở được tệp. Chọn tệp JSON tải từ CircuitKit, tối đa 100 khối.');}
  };
  $('demo').onchange=()=>{
    if(!replaceOK()){$('demo').value=selected;return;}
    sample($('demo').value);tab(false);
  };
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved)load(saved.groups,Object.hasOwn(demo,saved.name)?saved.name:'custom');
    else sample('square');
  }catch{sample('square');}
  ws.addChangeListener(e=>{
    if(e.isUiEvent || ws.isDragging() || JSON.stringify(snapshot())===last)return;
    halt('Đã cập nhật chương trình.');
    selected='custom';$('demo').value=selected;
    sync();
  });
})();

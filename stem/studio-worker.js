// Chạy biệt lập, gửi lại các đoạn chuyển động theo thời gian ảo.
let resume;
onmessage = ({data}) => {
  if(resume)return resume(data);
  if(data.maker){
    try{simulateMaker(data)}catch(e){postMessage({error:e.message})}
    return;
  }
  let motion='stop', speed=0, elapsed=0, ticks=0;
  let left=0,right=0,pid=null;
  const segments=[],memory=[];
  const values=Array(11).fill(0),pins=new Map();
  let machine;
  function robot(name,args,line){
    const [k,v,b,c]=args;
    if(name==='math')return [k+b,k-b,k*b][v];
    if(name==='value')return values[k];
    if(name==='store'||name==='add'){values[k]=v+(name==='add'?values[k]:0);return 0}
    if(name==='readPin')return pins.get(k)||0;
    if(name==='pixel'||name==='writePin'){
      const led=name==='pixel';
      if(!led)pins.set(k,v);
      segments.push({setting:'io',ms:0,color:led?'rgb('+[v,b,c]+')':v?'#84ffac':'#182120',
        label:'GPIO '+k+(led?' · NeoPixel RGB '+[v,b,c].join(', '):' · '+(v?'HIGH':'LOW'))});
      return 0;
    }
    if(name==='mazeNode'&&!args.length)return memory.at(-1)??-1;
    if(name==='mazeStart'&&!args.length){
      memory.length=0;memory.push(5);
      motion='stop';speed=left=right=0;pid=null;
      segments.push({motion,speed,left,right,ms:0},{setting:'mazeStart',ms:0});
      machine.out('MAZE 5\n');return 0;
    }
    if(name==='mazeMark'&&args.length===3){
      const [from,to,back]=args;
      if(memory.at(-1)!==from||!Number.isInteger(to)||to<0||to>14||![0,1].includes(back)||
         (back?memory.at(-2)!==to:memory.length>=33))throw Error('Đường đi không khớp bộ nhớ.');
      if(back)memory.pop();else memory.push(to);
      segments.push({setting:'mazeMark',from,to,ms:0});
      machine.out('MAZE '+to+'\n');return 0;
    }
    if(name==='junctionCount'&&!args.length)return data.junctionCount;
    if(name==='junctionKind'&&!args.length)return data.junctionKind;
    if(name==='calibrateLine'&&!args.length){
      motion='stop';left=right=speed=0;pid=null;
      segments.push({motion,left,right,speed,ms:160,calibrate:true});
      return {pause:160};
    }
    if(['resetCount','autoSearch'].includes(name)&&!args.length){
      if(name==='resetCount')data.junctionCount=data.junctionKind=0;
      segments.push({setting:name,ms:0});
      return 0;
    }
    if(name==='itemColor'&&!args.length)return data.itemColor||0;
    if(name==='seesLine'&&!args.length)return Number(data.line.some(Boolean));
    if(name==='abortRoute'&&!args.length)throw Error('Không tìm được vạch hoặc lối đi an toàn. Đã dừng.');
    if(['pivotLeft','pivotRight'].includes(name)&&!args.length){
      const sign=name==='pivotRight'?1:-1;
      segments.push({motion:sign>0?'right':'left',speed:50,left:50*sign,right:-50*sign,ms:1000});
      motion='stop';speed=left=right=0;
      segments.push({motion,speed,left,right,ms:0});
      return {pause:1000};
    }
    if(name==='junction'&&!args.length)return Number(data.line.reduce((a,b)=>a+b,0)>=5);
    if(['motorLeft','motorRight','pid','pidPlus'].includes(name)){
      const auto=name.startsWith('pid');
      if(args.length!==(name==='pidPlus'?6:auto?4:1)||args.some(v=>!Number.isInteger(v)||v>100||v<(auto?0:-100)))
        throw Error('Dòng '+line+' · Kiểm tra tốc độ và hệ số PID.');
      motion=auto?'pid':'wheels';
      pid=auto?args:null;
      if(!auto){
        if(name==='motorLeft')left=args[0];else right=args[0];
        segments.push({motion,left,right,side:name,ms:0});
      }else segments.push({motion,pid,ms:0});
      return 0;
    }
    if(['line','distanceCm','yaw','gyroZ'].includes(name)){
      if(name==='line' && args.length===1 && Number.isInteger(args[0]) && args[0]>=1 && args[0]<=8)
        return data.line[args[0]-1];
      if(name!=='line' && !args.length)return data[name];
      throw Error('Dòng '+line+' · Kiểm tra tham số cảm biến.');
    }
    const moves=['forward','backward','left','right'];
    const moving=moves.includes(name);
    if(!moving && !['begin','stop','open','close'].includes(name))
      throw Error('Dòng '+line+' · Chưa hỗ trợ Robot.'+name);
    if(args.length!==Number(moving) || moving && (!Number.isFinite(args[0]) || args[0]<0 || args[0]>100))
      throw Error('Dòng '+line+' · Kiểm tra số đối số và tốc độ 0–100%.');
    if(name==='open'||name==='close') segments.push({motion:name,ms:0});
    else {
      motion=moving?name:'stop'; speed=args[0]||0;
      left=['left','backward'].includes(name)?-speed:speed;
      right=['right','backward'].includes(name)?-speed:speed;
      segments.push({motion,left,right,speed,ms:0});
    }
    return 0;
  }
  try {
    machine=new ArduinoSim.Machine({robot,singleLoop:true});
    machine.load(data.code);
    const program=machine.main();
    resume=sample=>{
      data=sample;
      try{
      while(true){
      const {value:step,done}=program.next();
      if(done){postMessage({segments,serial:machine.serial,done:true});return}
      if(step.delay){
        elapsed+=step.delay;
        segments.push({motion,speed,left,right,ms:step.delay});
      }
      elapsed+=step.pause||0;
      if(++ticks>4000 || segments.length>2000 || elapsed>60000)
        throw Error('Quá giới hạn 60 giây mô phỏng hoặc quá nhiều lệnh.');
      if(step.delay||step.pause){postMessage({segments:segments.splice(0),serial:machine.serial});return}
      }
      }catch(e){postMessage({error:e.message||String(e)})}
    };
    resume(data);
  } catch(e){postMessage({error:e.message||String(e)})}
};

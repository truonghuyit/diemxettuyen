function simulateMaker(data){
  const values=Array(11).fill(0), pins=new Map();
  let inputs=data.inputs, pixel,digital,servo;
  function write(p,v){digital=[p,v];pins.set(p,v)}
  const read=p=>p===inputs.pin?Number(inputs.high):pins.get(p)||0;
  const hw={read,write,pinMode(){},analog:()=>inputs.adc,
    robot(name,[k,v,b,c]){
      switch(name){
        case 'value':return values[k];
        case 'store':values[k]=v;break;
        case 'add':values[k]+=v;break;
        case 'math':return [k+b,k-b,k*b][v];
        case 'pixel':pixel=[k,v,b,c];break;
        case 'servo':servo=k;break;
        case 'adc':return inputs.adc;
        case 'rangeCm':return inputs.cm;
        case 'readPin':return read(k);
        case 'writePin':write(k,v);break;
        default:throw Error('Maker chưa hỗ trợ '+name);
      }
      return 0;
    }};
  const machine=new ArduinoSim.Machine(hw);
  machine.load(data.code.replace(/\bMaker\.(?=\w+\()/g,'Robot.'));
  const program=machine.main();
  resume=msg=>{
    try{
      inputs=msg.inputs;
      if(msg.wipe)machine.serial='';
      const step=program.next();
      postMessage({pixel,digital,servo,serial:machine.serial.slice(-4000),wait:Math.max(10,step.value?.delay||0)});
    }catch(e){postMessage({error:e.message})}
  };
  resume(data);
}

// Eight digital eyes at 10 ms. Odometry is used for gap distance, finish
// gates and two deliberate turns at the roundabout, not for setting poses.
function racePilot(spec,base=44){
  const clamp=(v,low,high)=>Math.max(low,Math.min(high,v));
  const state={previous:0,sum:0,next:0,lost:0,gaps:0,phase:'Dò line',junctions:0};
  const finish=spec.finish||spec.start;
  const ring=spec.ring;
  let stage=ring?'entry':'normal',filtered=0,derivative=0,turn=0,speed=0;
  let blindAt=0,wideUntil=-1,wide=false,lastCross=-10;
  const dist=(x,y,p)=>Math.hypot(x-p[0],y-p[1]);
  function reset(){
    filtered=derivative=turn=speed=state.previous=state.sum=state.lost=0;
    wideUntil=-1;wide=false;
  }
  state.complete=(x,y,d)=>d>35&&dist(x,y,finish)<1.3&&stage==='normal';
  state.step=(bits,x,y,heading,d)=>{
    const remaining=dist(x,y,finish);
    if(stage==='entry'&&x>=69){stage='turnIn';reset()}
    if(stage==='circle'&&heading>2*Math.PI&&y>=60&&x>100){stage='turnOut';reset()}
    if(stage==='turnIn'||stage==='turnOut'){
      const diff=(stage==='turnIn'?-Math.PI/2:2*Math.PI)-heading;
      if(Math.abs(diff)>.025){
        state.phase=stage==='turnIn'?'Vào vòng xuyến':'Ra vòng xuyến';
        const steer=Math.sign(diff)*clamp(Math.abs(diff)*50,5,26);
        return [steer,-steer];
      }
      stage=stage==='turnIn'?'circle':'normal';reset();
    }
    let count=0,weight=0;
    bits.forEach((b,i)=>{if(b){count++;weight+=i-3.5}});
    if(count>=5){
      if(d-lastCross>6){state.junctions++;lastCross=d}
      wideUntil=d+1.4;
    }
    const junction=count>=5||d<wideUntil;
    let target=base;
    if(!count){
      if(!state.lost){blindAt=d;state.gaps++}
      state.lost+=10;
      if(d-blindAt>8||state.lost>1300)return null;
      state.phase='Qua vạch đứt';target=base*.65;turn*=.8;
    }else if(junction){
      state.phase='Giữ hướng qua giao điểm';
      target=base*.7;turn*=.84;wide=true;
    }else{
      if(state.lost||wide){state.lost=0;wide=false;derivative=0;filtered=state.previous=0}
      const error=weight/count;
      filtered+=.42*(error-filtered);
      derivative=.62*derivative+.38*(filtered-state.previous);
      state.sum=clamp(.975*state.sum+filtered,-14,14);
      state.previous=filtered;
      target=base*clamp(1-.27*Math.abs(filtered)-.4*Math.abs(derivative),.48,1);
      const correction=clamp(13*filtered+.32*state.sum+32*derivative,-34,34);
      turn+=.42*(correction-turn);
      state.phase=Math.abs(filtered)>.42?'Ôm cua':'Dò line';
    }
    if(stage==='entry')target=Math.min(target,9+Math.max(0,69-x)*4);
    if(stage==='circle'&&heading>2*Math.PI)target=Math.min(target,10+Math.abs(y-60)*4);
    if(d>35&&remaining<10&&stage==='normal')target=Math.min(target,7+3*remaining);
    speed+=clamp(target-speed,-2.4,1.4);
    return [speed+turn,speed-turn].map(v=>+clamp(v,-100,100).toFixed(2));
  };
  return state;
}

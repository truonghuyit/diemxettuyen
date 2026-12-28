// centimetres, positive yaw clockwise. Both renderers share these centre lines.
const tracks={
  junctions:[[[10,60],[125,60]],[[45,18],[45,60]],[[70,60],[70,102]],
    [[95,18],[95,102]],[[125,18],[125,102]]],
  digital:[[[10,60],[60,60]],[[66,60],[168,60]],...[45,90,140].map(x=>[[x,40],[x,80]])],
  delivery:[[[10,60],[150,60]],[[118,15],[118,105]],[[107,38],[129,38]],[[107,82],[129,82]]],
  race:[[[10,60],[170,60]],[[45,14],[45,106]],[[140,14],[140,106]],
    ...[-1,1].map(sign=>Array.from({length:96},(_,j)=>[45+j,60+sign*(43+6*Math.sin(j*Math.PI/47.5))]))],
  straight:[[[10,60],[126,60]]],
  curve:[Array.from({length:161},(_,i)=>{
    const x=i+10,t=Math.min(1,Math.max(0,(x-30)/120));
    return [x,48+12*Math.cos(2*Math.PI*t)];
  }),[[90,36],[90,9]],[[90,36],[90,47]]]
};
function readLine(track,x,y,a){
  const c=Math.cos(a),s=Math.sin(a);
  return Array.from({length:8},(_,i)=>{
    const lateral=(i-3.5)*.85;
    // A wheel step can span several animation frames. Discard floating point
    // drift before testing a sensor exactly on the edge of a 2 cm stripe.
    const u=Math.round((x+4*c-lateral*s)*1e6)/1e6;
    const v=Math.round((y+4*s+lateral*c)*1e6)/1e6;
    for(const points of track){
      for(let j=1;j<points.length;j++){
        const [ax,ay]=points[j-1],[bx,by]=points[j];
        if(u<Math.min(ax,bx)-1||u>Math.max(ax,bx)+1||
           v<Math.min(ay,by)-1||v>Math.max(ay,by)+1)continue;
        const dx=bx-ax,dy=by-ay;
        if(!dx&&!dy)continue;
        const t=Math.max(0,Math.min(1,((u-ax)*dx+(v-ay)*dy)/(dx*dx+dy*dy)));
        if((u-ax-t*dx)**2+(v-ay-t*dy)**2<=1)return 1;
      }
    }
    return 0;
  });
}
function followLine(state,bits){
  const [base,p,i,d,cap=Infinity,slow=0]=state.gains;
  let count=0,weight=0;
  bits.forEach((bit,j)=>{if(bit){count++;weight+=2*j-7}});
  if(!count){
    const ms=state.lost||0;
    if(!state.search||ms>=1500)return null;
    const turn=(state.previous<0?-20:20)*(ms>=600&&ms<1200?-1:1);
    state.lost=ms+20;
    return ms<300?[20,20]:[turn,-turn];
  }
  if(state.lost)state.lost=state.sum=state.previous=0;
  const error=count>=5?0:weight/(2*count);
  state.sum=Math.max(-100,Math.min(100,state.sum+error));
  const raw=p*error+i*state.sum/100+d*(error-state.previous);
  const delta=Math.sign(raw)*Math.min(cap,Math.round(Math.abs(raw)));
  const speed=Math.max(0,base-Math.round(Math.abs(error)*slow));
  state.previous=error;
  return [speed+delta,speed-delta].map(v=>Math.min(100,Math.max(-100,v)));
}
function countEdge(state,bits){
  const cross=bits.reduce((n,b)=>n+b,0)>=5;
  if(cross===state.cross)state.streak=0;
  else if(++state.streak>=2){
    state.cross=cross;state.streak=0;
    if(cross){
      state.count++;state.branches=state.kind=0;
    }else if(state.branches){
      const straight=bits[3]||bits[4];
      state.kind=state.branches===3?(straight?4:3):(straight?state.branches:0);
      state.branches=0;
    }
  }
  if(state.cross&&cross){
    if(bits[0]&&bits[1])state.branches|=1;
    if(bits[6]&&bits[7])state.branches|=2;
  }
}
function advanceDrive(x,y,a,left,right,ms,speed,grip=1){
  const dist=(left+right)*speed*ms/200000;
  const turn=(left-right)*speed*grip*ms/1020000;
  const chord=turn?dist*2*Math.sin(turn/2)/turn:dist;
  return [x+chord*Math.cos(a+turn/2),y+chord*Math.sin(a+turn/2),a+turn,dist];
}

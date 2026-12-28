// Round only degree-two joints. Never bridge a gap or round a branch.
function roundCourse(lines){
  const paths=lines.map(path=>path.slice()),degree=new Map();
  const key=p=>p.join(',');
  for(const path of paths)path.forEach((p,i)=>{
    degree.set(key(p),(degree.get(key(p))||0)+(i&&i<path.length-1?2:1));
  });
  const rounded=[];
  while(paths.length){
    const path=paths.shift();
    for(let side=0;side<2;side++){
      while(degree.get(key(path.at(-1)))===2&&key(path[0])!==key(path.at(-1))){
        const end=key(path.at(-1));
        const i=paths.findIndex(p=>key(p[0])===end||key(p.at(-1))===end);
        if(i<0)break;
        const next=paths.splice(i,1)[0];
        if(key(next[0])!==end)next.reverse();
        path.push(...next.slice(1));
      }
      path.reverse();
    }
    const closed=key(path[0])===key(path.at(-1)),out=[];
    if(closed)path.pop();
    for(let i=0;i<path.length;i++){
      const p=path[i],a=path[i-1]||(closed?path.at(-1):null),b=path[i+1]||(closed?path[0]:null);
      if(!a||!b||degree.get(key(p))!==2){out.push(p);continue}
      const l=Math.hypot(a[0]-p[0],a[1]-p[1]),r=Math.hypot(b[0]-p[0],b[1]-p[1]);
      const dot=((a[0]-p[0])*(b[0]-p[0])+(a[1]-p[1])*(b[1]-p[1]))/(l*r);
      if(Math.min(l,r)<2||dot<-.993||dot>.95){out.push(p);continue}
      const cut=Math.min(12,l*.44,r*.44);
      for(let j=0;j<=20;j++){
        const t=j/20;
        out.push(p.map((v,k)=>+(v+cut*((1-t)**2*(a[k]-v)/l+t*t*(b[k]-v)/r)).toFixed(3)));
      }
    }
    if(closed)out.push(out[0]);
    rounded.push(out);
  }
  return rounded;
}

// The markings are visual only. The digital sensors use the black centre lines.
function paintRaceMat(ctx,spec){
  ctx.save();
  ctx.fillStyle='#fff';ctx.fillRect(0,0,180,120);
  for(let i=0;i<60;i++){
    ctx.fillStyle=i%2?'#e6aa42':'#252950';
    for(const y of [0,117])ctx.fillRect(i*3,y,3,3);
    if(i<40)for(const x of [0,177])ctx.fillRect(x,i*3,3,3);
  }
  if(spec.divider){
    ctx.fillStyle='#eaf2ff';ctx.fillRect(87,3,6,114);
    ctx.fillStyle='#97b5e7';for(let y=4;y<116;y+=5)ctx.fillRect(89.8,y,.4,3);
  }
  ctx.font='bold 3.2px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const [i,[x,y]] of spec.goods.entries()){
    ctx.fillStyle='#fff5e7';ctx.fillRect(x-4,y-4,8,8);
    ctx.strokeStyle='#a87b47';ctx.lineWidth=.3;ctx.strokeRect(x-4,y-4,8,8);
    ctx.fillStyle='#354453';ctx.fillText('Trạm '+String.fromCharCode(65+i),x+(x>90?-12:12),y);
  }
  for(const [i,[x,y,w,h,id]] of spec.zones.entries()){
    ctx.fillStyle=['','#ffe3df','#d4f6e8','#d8eaff'][id];ctx.fillRect(x-w/2,y-h/2,w,h);
    ctx.fillStyle='#192638';ctx.fillText('Khu '+(i+1),x,y+(y<90?-3.6:3.6));
  }
  function start(x,y,label){
    ctx.strokeStyle='#c54738';ctx.lineWidth=.4;ctx.beginPath();ctx.arc(x,y,7,0,2*Math.PI);ctx.stroke();
    ctx.fillStyle='#a63524';ctx.fillText(label,x<20?x+20:x,y+12);
  }
  if(spec.divider){start(30,96,'Đội đỏ');start(150,96,'Đội xanh')}
  else start(...spec.start.slice(0,2),spec.finish?'Xuất phát':'Xuất phát / Đích');
  if(spec.finish){
    const [x,y]=spec.finish;
    ctx.fillStyle='#daf2e8';ctx.fillRect(x-6,y-6,12,12);
    ctx.strokeStyle='#198363';ctx.strokeRect(x-6,y-6,12,12);
    ctx.fillStyle='#166952';ctx.fillText('Đích',x,y+10);
  }
  ctx.restore();
}

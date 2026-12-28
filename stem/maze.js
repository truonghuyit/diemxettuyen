// The same graph drives Blockly, the painted lines and scoring. One edge = 35 cm.
function mazeMap(edges){
  const nodes=Array.from({length:15},(_,i)=>[20+35*(i%5),25+35*Math.floor(i/5)]);
  const links=nodes.map(()=>[]);
  const paths=edges.map(([a,b])=>{
    links[a].push(b);links[b].push(a);
    return [nodes[Math.min(a,b)],nodes[Math.max(a,b)]];
  });
  // Short transverse marks make bends and dead ends detectable by the 8 eyes.
  for(const [x,y] of nodes)paths.push([[x-5,y],[x+5,y]],[[x,y-5],[x,y+5]]);
  function shortest(from,to){
    const queue=[from],prev=new Map([[from,null]]);
    for(const u of queue){
      if(u===to){
        const route=[];
        for(let v=u;v!==from;v=prev.get(v))route.unshift(v);
        return route;
      }
      for(const v of links[u])if(!prev.has(v)){prev.set(v,u);queue.push(v)}
    }
    throw Error('Không có đường đi giữa hai mốc.');
  }
  const walls=[];
  nodes.forEach(([x,y],id)=>{
    if(id%5<4&&!links[id].includes(id+1))walls.push([x+17.5,y,2,35]);
    if(id<10&&!links[id].includes(id+5))walls.push([x,y+17.5,35,2]);
  });
  function touches(x,y,r=0){
    return walls.some(([a,b,w,h])=>Math.abs(a-x)<=w/2+r&&Math.abs(b-y)<=h/2+r);
  }
  return {nodes,links,paths,shortest,walls,touches};
}
function mazePlanner(map){
  let history=[],heading=0;
  return function expand(name,n){
    if(name==='mazeStart'){
      history=[5];heading=0;
      return ['Robot.mazeStart();'];
    }
    if(!history.length)throw Error('Thêm khối bắt đầu ghi nhớ tại mốc 5 trước khi đi.');
    const back=name==='mazeBack';
    const route=back?history.slice(0,-1).reverse():
      map.shortest(history.at(-1),name==='mazeHome'?5:n);
    const code=[];
    for(const next of route){
      const from=history.at(-1);
      const direction=[1,5,-1,-5].indexOf(next-from);
      const turn=(direction-heading+4)%4;
      code.push('if (Robot.mazeNode() != '+from+') {','  Robot.abortRoute();','}');
      if(turn===3)code.push('Robot.pivotLeft();');
      else for(let k=0;k<turn;k++)code.push('Robot.pivotRight();');
      code.push('Robot.pid(30, 12, 2, 10);',
        'for (int i41 = 0; i41 < 40 && Robot.junction() == 0; i41++) {',
        '  delay(40);','}','Robot.stop();',
        'if (Robot.junction() == 0) {','  Robot.abortRoute();','}',
        'Robot.forward(30);','delay(200);','Robot.stop();',
        'Robot.mazeMark('+from+', '+next+', '+Number(back)+');');
      if(back)history.pop();else history.push(next);
      heading=direction;
    }
    return code;
  };
}

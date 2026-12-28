// Expand blocks into the same bounded C++ statements for both targets.
const routeBlocks=['atLeft','atRight','avoidLine','recoverLine','autoPick','carryTo','autoDrop','sortColor','sortBatch','turnNth','returnHome'];
function routeCode(name,level,side,threshold){
  const lines=[],counter='i'+(level+20);
  const waitFor=(condition,limit,ms)=>{
    lines.push('for (int '+counter+' = 0; '+counter+' < '+limit+' && '+condition+'; '+counter+'++) {',
      '  delay('+ms+');','}','Robot.stop();');
  };
  const requireClear=cm=>lines.push('if (Robot.distanceCm() < '+cm+') {','  Robot.abortRoute();','}');
  const go=ms=>lines.push('Robot.forward(30);','delay('+ms+');','Robot.stop();');
  const pid='Robot.pid(40, 12, 2, 10);';
  const recover=()=>{
    lines.push('Robot.forward(30);');
    waitFor('Robot.seesLine() == 0',80,25);
    lines.push('if (Robot.seesLine() == 0) {','  Robot.abortRoute();','}');
    go(185); // sensor row is 4 cm ahead of the turn centre
  };
  const checkMarker=()=>lines.push('if (Robot.junction() == 0) {','  Robot.abortRoute();','}');
  const seekMarker=(limit=95)=>{
    lines.push('Robot.pid(30, 12, 2, 10);');
    waitFor('Robot.junction() == 0',limit,40);
    checkMarker();
  };
  if(name==='turnNth'||name==='returnHome'){
    const home=name==='returnHome',n=home?3:threshold;
    lines.push('Robot.stop();');
    if(home)lines.push('Robot.pivotLeft();','Robot.pivotLeft();');
    lines.push('Robot.resetCount();','Robot.pid(30, 12, 2, 10);');
    waitFor('Robot.junctionCount() < '+n,100,50);
    lines.push('if (Robot.junctionCount() != '+n+') {','  Robot.abortRoute();','}');
    // Move the axle onto the intersection and observe whether a line continues.
    go(150);
    lines.push('Serial.println(Robot.junctionKind());');
    if(home){
      lines.push('if (Robot.junctionKind() != 1) {','  Robot.abortRoute();','}');
    }else{
      lines.push('if (Robot.junctionKind() == 0) {','  Robot.abortRoute();','}',
        'if (Robot.junctionKind() == '+(side==='left'?2:1)+') {','  Robot.abortRoute();','}',
        side==='left'?'Robot.pivotLeft();':'Robot.pivotRight();',pid);
    }
  }else if(name==='sortBatch'){
    lines.push('for (int '+counter+' = 0; '+counter+' < 3; '+counter+'++) {',
      ...routeCode('autoPick',level+1).map(s=>'  '+s),
      ...routeCode('sortColor',level+1).map(s=>'  '+s),'}');
  }else if(name==='sortColor'){
    // Each column has red on the left, blue on the right, green beyond blue.
    lines.push('Robot.stop();','Serial.println(Robot.itemColor());');
    for(const id of [1,2,3]){
      const left=id===1,far=id===2;
      lines.push('if (Robot.itemColor() == '+id+') {',left?'Robot.pivotLeft();':'Robot.pivotRight();');
      seekMarker(30);
      if(far){go(400);seekMarker(15)}
      lines.push('Robot.open();','delay(450);','Robot.backward(30);',
        'delay('+(far?1020:300)+');');
      waitFor('Robot.junction() == 0',25,40);
      checkMarker();
      go(140);
      lines.push(left?'Robot.pivotRight();':'Robot.pivotLeft();','} else {');
    }
    lines.push('Robot.abortRoute();','}','}','}');
  }else if(name==='autoPick'){
    lines.push('Robot.stop();','Robot.open();','delay(350);','Robot.pid(15, 12, 2, 10);');
    waitFor('Robot.distanceCm() > 4',45,80);
    requireClear(2);
    lines.push('if (Robot.distanceCm() > 5) {','  Robot.abortRoute();','}',
      'Robot.close();','delay(450);');
  }else if(name==='carryTo'){
    seekMarker();
    if(side==='left'||side==='right'){
      go(200);
      lines.push(side==='left'?'Robot.pivotLeft();':'Robot.pivotRight();');
      seekMarker();
    }
  }else if(name==='autoDrop'){
    lines.push('Robot.stop();');
    checkMarker();
    lines.push('Robot.open();','delay(450);','Robot.backward(20);','delay(300);','Robot.stop();');
  }else if(name==='atLeft'||name==='atRight'){
    lines.push(pid);
    waitFor('Robot.junction() == 0',100,40);
    lines.push('if (Robot.junction() == 0) {','  Robot.abortRoute();','}');
    go(200);
    lines.push(name==='atLeft'?'Robot.pivotLeft();':'Robot.pivotRight();',pid);
  }else if(name==='recoverLine'){
    recover();lines.push(pid);
  }else{
    const out=side==='left'?'Robot.pivotLeft();':'Robot.pivotRight();';
    const back=side==='left'?'Robot.pivotRight();':'Robot.pivotLeft();';
    lines.push(pid);
    waitFor('Robot.distanceCm() > '+threshold,30,75);
    lines.push('if (Robot.distanceCm() <= '+threshold+') {',out);
    requireClear(40);go(1200);
    lines.push(back);
    requireClear(62);go(2200);
    lines.push(back);
    recover();
    lines.push(out,'}',pid);
  }
  return lines;
}

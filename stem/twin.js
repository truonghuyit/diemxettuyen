// Studio uses centimetres, with arena Y mapped to Three's Z axis.
// The supplied robot-kep.glb is loaded with this small, dependency-free GLB
// reader so the static Studio does not need a bundler or an external loader.
const robotKepUrl=document.currentScript.dataset.model;
async function loadRobotKep(T,robot,wheels,jaws){
  const buf=window.ROBOT_KEP_GLB
    ? Uint8Array.from(atob(window.ROBOT_KEP_GLB.split(',')[1]),c=>c.charCodeAt(0)).buffer
    : await fetch(robotKepUrl).then(r=>{if(!r.ok)throw Error('Không tải được mô hình robot');return r.arrayBuffer()});
  const dv=new DataView(buf),jsonLen=dv.getUint32(12,true),json=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jsonLen)));
  let p=12+8+jsonLen,bin=null;
  while(p<buf.byteLength){const n=dv.getUint32(p,true),type=dv.getUint32(p+4,true);if(type===0x004e4942)bin=new Uint8Array(buf,p+8,n);p+=8+n}
  if(!bin)throw Error('GLB thiếu vùng dữ liệu mesh');
  const views=json.bufferViews||[], access=json.accessors||[];
  // robot_kep.glb uses packed float attributes and unsigned short indices.
  function attribute(id){
    const a=access[id], v=views[a.bufferView], size={SCALAR:1,VEC2:2,VEC3:3}[a.type];
    const Type={5123:Uint16Array,5126:Float32Array}[a.componentType];
    if(!Type||!size||v.byteStride)throw Error('Định dạng dữ liệu robot chưa hỗ trợ');
    const offset=bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0);
    return new T.BufferAttribute(new Type(buf,offset,a.count*size),size);
  }
  const images=await Promise.all(json.images.map(async im=>{
    const v=views[im.bufferView], start=v.byteOffset||0;
    const uri=URL.createObjectURL(new Blob([bin.subarray(start,start+v.byteLength)],{type:im.mimeType}));
    try{
      const texture=await new T.TextureLoader().loadAsync(uri);
      texture.flipY=false;
      texture.colorSpace=T.SRGBColorSpace;
      texture.wrapS=texture.wrapT=T.RepeatWrapping;
      return texture;
    }finally{URL.revokeObjectURL(uri)}
  }));
  const materials=json.materials.map(m=>{
    const p=m.pbrMetallicRoughness||{}, c=p.baseColorFactor||[1,1,1,1];
    return new T.MeshStandardMaterial({
      color:new T.Color(...c.slice(0,3)),opacity:c[3],transparent:m.alphaMode==='BLEND',
      roughness:p.roughnessFactor??1,metalness:p.metallicFactor??1,
      map:p.baseColorTexture?images[json.textures[p.baseColorTexture.index].source]:null,
      emissive:new T.Color(...(m.emissiveFactor||[0,0,0])),side:T.DoubleSide
    });
  });
  function build(i,parent){
    const node=json.nodes[i], group=new T.Group();
    group.name=node.name;
    if(node.translation)group.position.fromArray(node.translation);
    if(node.rotation)group.quaternion.fromArray(node.rotation);
    if(node.scale)group.scale.fromArray(node.scale);
    parent.add(group);
    if(node.mesh!=null)for(const primitive of json.meshes[node.mesh].primitives){
      const geo=new T.BufferGeometry(), a=primitive.attributes;
      geo.setAttribute('position',attribute(a.POSITION));
      if(a.NORMAL!=null)geo.setAttribute('normal',attribute(a.NORMAL));
      if(a.TEXCOORD_0!=null)geo.setAttribute('uv',attribute(a.TEXCOORD_0));
      if(primitive.indices!=null)geo.setIndex(attribute(primitive.indices));
      if(!geo.attributes.normal)geo.computeVertexNormals();
      group.add(new T.Mesh(geo,materials[primitive.material]));
    }
    for(const child of node.children||[])build(child,group);
  }
  const model=new T.Group();
  for(const root of json.scenes[json.scene??0].nodes)build(root,model);
  for(const side of ['trai','phai']){
    const wheel=model.getObjectByName('banh_xe_'+side), jaw=model.getObjectByName('cang_gap_'+side);
    if(!wheel||!jaw||!model.getObjectByName('than_robot'))throw Error('Thiếu bộ phận robot');
    wheels.push(wheel);
    jaws.push({obj:jaw,side:side==='trai'?1:-1});
  }
  // Metres to centimetres, forward +Z to +X. Origin is on the ground.
  model.scale.setScalar(100);
  model.rotation.y=Math.PI/2;
  robot.add(model);
}
async function motionView(canvas,cfg){
  const T=THREE;
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setSize(900,600,false);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1.5,.4,650);
  scene.background=new T.Color(0xf7fafc);
  scene.add(new T.HemisphereLight(0xf2ffff,0xb7c9df,1.9));
  const sun=new T.DirectionalLight(0xffeed6,2.4);
  sun.position.set(60,100,40);scene.add(sun);
  function mesh(geometry,color,parent=scene){
    const obj=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.61,metalness:.14,side:T.DoubleSide}));
    parent.add(obj);return obj;
  }
  const robot=new T.Group(),wheels=[],jaws=[];
  await loadRobotKep(T,robot,wheels,jaws);
  scene.add(robot);
  canvas.dataset.model='robot-kep.glb';
  const cargo=mesh(new T.CylinderGeometry(3,3,6,48).translate(0,3,0),0xf4b83f);
  const floor=mesh(new T.BoxGeometry(180,1,120),0xd7e7ef);
  floor.position.set(90,-.5,60);
  const lines=[];
  for(let i=0;i<=180;i+=10){
    lines.push(i,.03,0,i,.03,120);
    if(i<=120)lines.push(0,.03,i,180,.03,i);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(lines,3));
  const grid=new T.LineSegments(g,new T.LineBasicMaterial({color:0xb4cbd6}));
  scene.add(grid);
  const printCanvas=document.createElement('canvas');
  printCanvas.width=1800;printCanvas.height=1200;
  const printCtx=printCanvas.getContext('2d');
  printCtx.scale(10,10);
  const matTexture=new T.CanvasTexture(printCanvas);
  matTexture.colorSpace=T.SRGBColorSpace;
  matTexture.anisotropy=4;
  const mat=new T.Mesh(new T.PlaneGeometry(180,120),new T.MeshBasicMaterial({map:matTexture}));
  mat.rotation.x=-Math.PI/2;mat.position.set(90,.035,60);scene.add(mat);
  const target=mesh(new T.RingGeometry(5,6,48),0xffab35);target.rotation.x=-Math.PI/2;
  const mazeGroup=new T.Group(),map=mazeMap(cfg.mazeEdges);
  scene.add(mazeGroup);
  for(const [x,z,w,h] of map.walls){
    mesh(new T.BoxGeometry(w,5,h),0x94b8ae,mazeGroup).position.set(x,2.5,z);
    mesh(new T.BoxGeometry(w,.3,h),0xe4efe7,mazeGroup).position.set(x,5.15,z);
  }
  const start=mesh(new T.RingGeometry(5,6,48),0x49ffc4,mazeGroup);
  start.rotation.x=-Math.PI/2;start.position.set(20,.1,60);
  map.nodes.forEach(([x,z],id)=>{
    const sheet=document.createElement('canvas');sheet.width=sheet.height=96;
    const pen=sheet.getContext('2d');
    pen.fillStyle='#103732';pen.beginPath();pen.arc(48,48,46,0,Math.PI*2);pen.fill();
    pen.font='bold 55px Arial';pen.fillStyle='#ffffff';pen.textAlign='center';
    pen.fillText(String(id),48,67);
    const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(sheet)}));
    sprite.scale.set(7,7,1);sprite.position.set(x+7,1,z-7);mazeGroup.add(sprite);
  });
  const sortPads=cfg.columns.flatMap(cx=>cfg.colors.map(([,color,z])=>{
    const pad=mesh(new T.RingGeometry(5,6.3,48),color);
    pad.rotation.x=-Math.PI/2;pad.position.set(cx,.1,z);
    return pad;
  }));
  const packages=cfg.columns.map(()=>mesh(cargo.geometry,0xffffff));
  const bays=[cfg.pickup,...cfg.stations.map(s=>s[2])].map(([x,z],i)=>{
    const ring=mesh(new T.RingGeometry(5,6,48),i?0x83a6a2:0x46ffbc);
    ring.rotation.x=-Math.PI/2;
    ring.position.set(x,.085,z);
    return ring;
  });
  const obstacle=mesh(new T.BoxGeometry(8,9,24),0xe05a37);obstacle.position.set(90,4.5,60);
  const customGroup=new T.Group();scene.add(customGroup);
  // Append a thin ribbon behind the axle without rebuilding the course mesh.
  const ribbonGeometry=new T.BufferGeometry();
  const ribbonPoints=new T.BufferAttribute(new Float32Array(6000*18),3);
  ribbonPoints.setUsage(T.DynamicDrawUsage);
  ribbonGeometry.setAttribute('position',ribbonPoints);
  const ribbon=new T.Mesh(ribbonGeometry,new T.MeshBasicMaterial({color:0x42efb2,side:T.DoubleSide}));
  ribbon.frustumCulled=false;customGroup.add(ribbon);
  let lastTrail=null,read=0,used=0,anchor;
  function updateRibbon(path){
    ribbon.visible=!!path;
    if(!path)return;
    if(lastTrail!==path){lastTrail=path;used=0;read=1;anchor=path[0]}
    while(read<path.length&&used<ribbonPoints.count){
      const [x,z]=anchor,[u,v]=path[read++];
      const length=Math.hypot(u-x,v-z);
      if(length<.4)continue;
      const a=.35*(v-z)/length,b=.35*(x-u)/length;
      ribbonPoints.array.set([x+a,.16,z+b,x-a,.16,z-b,u+a,.16,v+b,
        u+a,.16,v+b,x-a,.16,z-b,u-a,.16,v-b],used*3);
      used+=6;anchor=[u,v];
    }
    ribbonGeometry.setDrawRange(0,used);
    ribbonPoints.needsUpdate=true;
  }
  const editorCam=new T.OrthographicCamera(-96,96,64,-64,.1,500);
  editorCam.position.set(90,200,110);editorCam.lookAt(90,0,60);
  editorCam.updateMatrixWorld();
  const ray=new T.Raycaster(), ground=new T.Plane(new T.Vector3(0,1,0),0);
  canvas.arenaPoint=e=>{
    const r=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height),editorCam);
    const p=ray.ray.intersectPlane(ground,new T.Vector3());
    return [p.x,p.z];
  };
  const courses=new Map();
  function courseGeometry(track){
    const vertices=[];
    // Fill the outside wedge of each join, including separately drawn strokes.
    const rim=Array.from({length:21},(_,j)=>[Math.cos(j*Math.PI/10),Math.sin(j*Math.PI/10)]);
    const caps=new Set();
    function cap(x,z){
      const k=x+','+z;
      if(caps.has(k))return;
      caps.add(k);
      for(let j=1;j<rim.length;j++)vertices.push(x,.07,z,x+rim[j][0],.07,z+rim[j][1],x+rim[j-1][0],.07,z+rim[j-1][1]);
    }
    for(const path of track){
      for(let i=1;i<path.length;i++){
        const [ax,az]=path[i-1],[bx,bz]=path[i];
        const length=Math.hypot(bx-ax,bz-az);
        if(!length)continue;
        if(i===1)cap(ax,az);
        if(i===path.length-1)cap(bx,bz);
        else{
          const [cx,cz]=path[i+1];
          // A single wedge suffices at the tiny bends of a sampled curve.
          const next=Math.hypot(cx-bx,cz-bz);
          if(!next||((bx-ax)*(cx-bx)+(bz-az)*(cz-bz))<.98*length*next)cap(bx,bz);
          else{
            const side=Math.sign((bx-ax)*(cz-bz)-(bz-az)*(cx-bx));
            if(side){
              const p=[bx+side*(bz-az)/length,.07,bz+side*(ax-bx)/length];
              const q=[bx+side*(cz-bz)/next,.07,bz+side*(bx-cx)/next];
              vertices.push(bx,.07,bz,...(side>0?q:p),...(side>0?p:q));
            }
          }
        }
        const dx=(bz-az)/length,dz=(ax-bx)/length;
        const a=[ax+dx,.07,az+dz],b=[ax-dx,.07,az-dz];
        const c=[bx+dx,.07,bz+dz],d=[bx-dx,.07,bz-dz];
        vertices.push(...a,...b,...c,...c,...b,...d);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();
    return geo;
  }
  for(const track of Object.values(tracks))if(track!==tracks.custom)courses.set(track,mesh(courseGeometry(track),0x050a0b));
  const pathMesh=mesh(new T.BufferGeometry(),0x050a0b,customGroup);
  const boxes=[],rings=[],movingBoxes=[];
  const zones=[],handles=[];
  const draft=mesh(new T.BufferGeometry(),0xfac95f,customGroup);
  const handleGeo=new T.BoxGeometry(3,1,3);
  function editorGuides(spec){
    let n=0;
    function handle(x,z){
      if(!handles[n]){
        handles[n]=new T.Mesh(handleGeo,new T.MeshBasicMaterial({color:0xffffff,depthTest:false}));
        handles[n].renderOrder=4;customGroup.add(handles[n]);
      }
      const h=handles[n++];h.visible=true;h.position.set(x,.3,z);
    }
    if(state.editing&&state.tool==='resize'){
      for(const [a,b,w,h] of [...spec.obstacles,...spec.zones])
        for(const dx of [-w/2,w/2])for(const dz of [-h/2,h/2])handle(a+dx,b+dz);
    }
    if(state.editing)state.controls.forEach(p=>handle(...p));
    for(;n<handles.length;n++)handles[n].visible=false;
    draft.visible=state.editing&&!!state.preview;
    if(draft.visible){
      draft.geometry.dispose();draft.geometry=courseGeometry([state.preview]);draft.position.y=.1;
    }
  }
  let revision=-1;
  function updateCustom(spec){
    while(movingBoxes.length<spec.movers.length){
      const cube=mesh(new T.BoxGeometry(10,7,10),0xffb338,customGroup);
      const guide=mesh(new T.BoxGeometry(1,.06,.65),0xffc35e,customGroup);
      const end=mesh(new T.RingGeometry(1.5,2.2,24),0xffc35e,customGroup);
      end.rotation.x=-Math.PI/2;
      movingBoxes.push({cube,guide,end});
    }
    movingBoxes.forEach(({cube,guide,end},i)=>{
      const path=spec.movers[i];
      cube.visible=!!path;
      guide.visible=end.visible=!!path&&state.editing;
      if(!path)return;
      const [a,b,u,v]=path,[x,z]=state.moving[i];
      cube.position.set(x,3.5,z);
      guide.scale.x=Math.hypot(u-a,v-b);
      guide.position.set((a+u)/2,.2,(b+v)/2);
      guide.rotation.y=-Math.atan2(v-b,u-a);
      end.position.set(u,.24,v);
    });
    editorGuides(spec);
    while(zones.length<spec.zones.length){
      const pad=mesh(new T.BoxGeometry(1,.02,1),0xffffff,customGroup);
      pad.material.transparent=true;pad.material.opacity=.4;pad.material.depthWrite=false;
      const edge=new T.LineSegments(new T.EdgesGeometry(pad.geometry),new T.LineBasicMaterial());
      pad.add(edge);zones.push(pad);
    }
    zones.forEach((pad,i)=>{
      const z=spec.zones[i];pad.visible=!!z;
      if(!z)return;
      const [x,y,w,h,id]=z;
      pad.position.set(x,.1,y);pad.scale.set(w,1,h);
      pad.material.color.set(cfg.colors[id-1][1]);
      pad.children[0].material.color.copy(pad.material.color);
    });
    if(revision!==state.revision){
      revision=state.revision;
      if(spec.mat){paintRaceMat(printCtx,spec);matTexture.needsUpdate=true}
      pathMesh.geometry.dispose();pathMesh.geometry=courseGeometry(spec.lines);
    }
    while(boxes.length<spec.obstacles.length)boxes.push(mesh(new T.BoxGeometry(1,5,1),0xdf6c4c,customGroup));
    boxes.forEach((box,i)=>{
      const o=spec.obstacles[i];box.visible=!!o;
      if(o){box.position.set(o[0],2.5,o[1]);box.scale.set(o[2],1,o[3])}
    });
    while(rings.length<spec.checkpoints.length)rings.push(mesh(new T.RingGeometry(4,5,32),0xffc15d,customGroup));
    rings.forEach((cp,i)=>{
      const p=spec.checkpoints[i];cp.visible=!!p;
      if(p){cp.rotation.x=-Math.PI/2;cp.position.set(p[0],.1,p[1]);cp.material.color.setHex(state.hits[i]?0x61e6a1:0xffc15d)}
    });
  }
  // Local metres, +Z forward. The two HC-SR04 rims share the same front plane.
  const sonar=robot.getObjectByName('cam_bien_sieu_am');
  robot.updateMatrixWorld(true);
  const face=new T.Box3().setFromObject(sonar,true);
  const origin=face.getCenter(new T.Vector3());
  origin.x=face.max.x; // model +Z is world +X before the first pose
  sonar.worldToLocal(origin);
  const beam=new T.Mesh(new T.CylinderGeometry(.0006,.0006,1,12)
    .rotateX(Math.PI/2).translate(0,0,.5),new T.MeshBasicMaterial({color:0xff971a}));
  beam.position.copy(origin);
  sonar.add(beam);
  // The GLB groups the eight downward-facing lenses into one glass mesh.
  // Local +X is left (L1). Lens centres are 1.9 mm off each channel centre.
  const bar=robot.getObjectByName('thanh_do_line');
  const lenses=bar.children.find(o=>o.isMesh&&o.material.transparent);
  const positions=lenses.geometry.attributes.position;
  const lensColors=new T.BufferAttribute(new Float32Array(positions.count*3),3);
  lenses.geometry.setAttribute('color',lensColors);
  lenses.material=new T.MeshBasicMaterial({vertexColors:true});
  const channels=Array.from({length:8},(_,i)=>({
    x:(3.5-i)*.011, vertices:[], active:null
  }));
  for(let v=0;v<positions.count;v++){
    const i=Math.round(3.5-(positions.getX(v)-.0019)/.011);
    channels[i].vertices.push(v);
  }
  // Repeat the reading flush on the front lip so it is visible above the mat.
  const ledShape=new T.BoxGeometry(.006,.0024,.001);
  for(const channel of channels){
    const led=new T.Mesh(ledShape,new T.MeshBasicMaterial());
    led.position.set(channel.x,-.008,.029);
    bar.add(led);
    channel.color=led.material.color;
  }
  const shadow=mesh(new T.CircleGeometry(8,48),0x032722);
  shadow.material.transparent=true;shadow.material.opacity=.18;shadow.rotation.x=-Math.PI/2;
  const hit=mesh(new T.SphereGeometry(.34,16,10),0xffdb49);
  hit.material.emissive.setHex(0xffb600);
  const badge=document.createElement('canvas');
  badge.width=256;badge.height=84;
  const pen=badge.getContext('2d'), texture=new T.CanvasTexture(badge);
  texture.colorSpace=T.SRGBColorSpace;
  const label=new T.Sprite(new T.SpriteMaterial({map:texture,depthTest:false,depthWrite:false}));
  label.renderOrder=10;
  scene.add(label);
  let lastRange;
  function drawRange(cm){
    if(lastRange===cm)return;
    lastRange=cm;
    pen.clearRect(0,0,256,84);
    pen.beginPath();pen.roundRect(3,3,250,78,20);
    pen.fillStyle='#102e32';pen.fill();
    pen.lineWidth=5;pen.strokeStyle='#ffdf54';pen.stroke();
    pen.fillStyle='#ffefab';pen.font='bold 49px Arial';pen.textAlign='center';
    pen.fillText(cm+' cm',128,59);
    texture.needsUpdate=true;
  }
  let yaw=.77,pitch=.52,radius=39,mode='orbit',drag,state;
  function render(){
    if(!state||canvas.hidden)return;
    const {x,y,angle,travel,goal,closed,barrier}=state;
    courses.forEach((obj,key)=>obj.visible=key===state.track);
    bays.forEach(r=>r.visible=state.track===tracks.delivery &&
      (r.position.x!==goal[0]||r.position.z!==goal[1]));
    robot.position.set(x,0,y);robot.rotation.y=-angle;
    shadow.position.set(x,.09,y);
    for(const w of wheels){
      const side=w.name.endsWith('trai')?1:-1;
      w.rotation.x=(travel+side*angle*5.15)/(cfg.wheelMM/20);
    }
    for(const {obj,side} of jaws)obj.rotation.y=closed?0:side*T.MathUtils.degToRad(24);
    cargo.visible=!!state.cargo;
    mazeGroup.visible=!!state.maze;
    customGroup.visible=state.track===tracks.custom;
    updateRibbon(state.raceTrail);
    mat.visible=customGroup.visible&&!!state.spec.mat;
    grid.visible=!mat.visible;
    if(customGroup.visible)updateCustom(state.spec);
    target.visible=!customGroup.visible&&(!state.parcels||state.home);
    sortPads.forEach(p=>p.visible=!customGroup.visible&&!!state.parcels);
    while(packages.length<(state.parcels?.length||0))packages.push(mesh(cargo.geometry,0xffffff));
    packages.forEach((obj,i)=>{
      const p=state.parcels?.[i];
      obj.visible=!!p;
      if(p){
        obj.position.set(p.pos[0],0,p.pos[1]);
        obj.material.color.set(p.color);
      }
    });
    if(state.cargo)cargo.position.set(state.cargo[0],0,state.cargo[1]);
    const aimPoint=state.maze?map.nodes[state.maze.target]:goal;
    target.position.set(aimPoint[0],.1,aimPoint[1]);obstacle.visible=barrier;
    const {sample}=state;
    // Preserve the simulated hit point and the existing lessons' distance readings.
    const length=state.hitOffsetCm-face.max.x;
    beam.visible=!state.editing&&state.showBeam&&length>0;
    beam.scale.z=Math.max(0,length)/100;
    channels.forEach((channel,i)=>{
      if(channel.active===sample.line[i])return;
      channel.active=sample.line[i];
      const color=channel.color.setHex(channel.active?0x39ff84:0x42545d);
      for(const v of channel.vertices)lensColors.setXYZ(v,color.r,color.g,color.b);
      lensColors.needsUpdate=true;
    });
    const wide=mode==='overview',driver=mode==='driver',c=Math.cos(angle),s=Math.sin(angle);
    camera.fov=driver?64:40;
    camera.updateProjectionMatrix();
    if(driver){
      camera.position.set(x+5*c,17,y+5*s);
      camera.lookAt(x+30*c,3,y+30*s);
    }else{
      const aim=wide?new T.Vector3(90,0,60):new T.Vector3(x+6*c,3,y+6*s);
      const r=wide?235:radius,p=wide?1.19:pitch,a=wide?0:yaw;
      camera.position.set(Math.sin(a)*Math.cos(p)*r,Math.sin(p)*r,Math.cos(a)*Math.cos(p)*r).add(aim);
      camera.lookAt(aim);
    }
    hit.visible=label.visible=beam.visible;
    if(beam.visible){
      beam.localToWorld(hit.position.set(0,0,1));
      drawRange(sample.distanceCm);
      const height=camera.position.distanceTo(hit.position)*Math.tan(camera.fov*Math.PI/360)*.115;
      label.scale.set(height*3.05,height,1);
      label.position.copy(hit.position);
      label.position.y+=Math.max(1.6,height);
      if(wide)label.position.z-=height;
    }
    renderer.render(scene,state.editing?editorCam:camera);
  }
  canvas.onpointerdown=e=>{if(state.editing)return;canvas.setPointerCapture(e.pointerId);drag=e};
  canvas.onpointermove=e=>{
    if(!drag)return;
    yaw-=(e.clientX-drag.clientX)*.01;
    pitch=Math.max(.12,Math.min(1.55,pitch+(e.clientY-drag.clientY)*.01));
    drag=e;if(mode!=='orbit')document.getElementById('orbit').click();render();
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onwheel=e=>{if(state.editing)return;e.preventDefault();if(mode!=='orbit')document.getElementById('orbit').click();radius=Math.min(220,Math.max(24,radius*Math.exp(e.deltaY*.001)));render()};
  return (s,nextMode)=>{state=s;if(nextMode)mode=nextMode;render()};
}
async function arenaPhysics(cfg){
  const R=window.RAPIER;
  await R.init();
  const world=new R.World({x:0,y:0});
  const box=(x,y,w,h)=>world.createCollider(R.ColliderDesc.cuboid(w,h).setTranslation(x,y));
  box(-1,60,1,62);box(cfg.width+1,60,1,62);
  box(90,-1,92,1);box(90,cfg.height+1,92,1);
  const obstacle=box(90,60,4,12);
  world.step();
  const hull=new R.Cuboid(9.5,7),load=new R.Ball(3);
  return (x,y,a,held,barrier)=>{
    const hit=(offset,shape)=>world.intersectionWithShape(
      {x:x+offset*Math.cos(a),y:y+offset*Math.sin(a)},a,shape,
      undefined,undefined,undefined,undefined,c=>barrier||c.handle!==obstacle.handle);
    const contact=hit(2.5,hull)||(held&&hit(12,load));
    return contact?(contact.handle===obstacle.handle?'Chạm vật cản':'Chạm biên sa bàn'):'';
  };
}

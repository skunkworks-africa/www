import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const root=document.querySelector('[data-capability-explorer]');
const stage=root?.querySelector('[data-capability-scene]');
const controls=[...root.querySelectorAll('[data-capability-node]')];
const keys=['products','solutions','academy'];
const palette={navy:0x03033a,blue:0x1e6bd0,white:0xffffff,steel:0xd8dee8};
const accents=[palette.blue,palette.white,palette.steel];
const positions=[[-3.25,0,1.8],[3.15,0,1.55],[0,0,-3.4]];
const names=['Digital commerce','Enterprise delivery','Knowledge campus'];
const canvas=document.createElement('canvas');canvas.className='capability-explorer__canvas';canvas.setAttribute('aria-hidden','true');stage.prepend(canvas);
let renderer,composer;
try {
  const context=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,powerPreference:'low-power'});
  if(!context)throw Error('WebGL 2 unavailable');
  renderer=new T.WebGLRenderer({canvas,context,antialias:true});
} catch {canvas.remove();root.dataset.renderer='fallback';}
if(renderer)start();

function start(){
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  const scene=new T.Scene();scene.background=new T.Color(palette.navy);scene.fog=new T.FogExp2(palette.navy,.028);
  const camera=new T.PerspectiveCamera(42,1,.1,100);camera.position.set(11,11,13);
  scene.add(new T.HemisphereLight(0xd8e8ff,0x030312,2.2));
  const keyLight=new T.DirectionalLight(0xffffff,4);keyLight.position.set(-5,10,6);scene.add(keyLight);
  const blueLight=new T.PointLight(palette.blue,45,22,2);blueLight.position.set(2,5,-2);scene.add(blueLight);
  const box=new T.BoxGeometry(1,1,1), sphere=new T.SphereGeometry(1,32,20);
  const material=(color,extra={})=>new T.MeshStandardMaterial({color,metalness:.65,roughness:.34,...extra});
  const metal=material(0x26385b),dark=material(0x080c28),silver=material(palette.steel,{roughness:.23});
  const neon=(color,intensity=2)=>material(color,{emissive:color,emissiveIntensity:intensity,metalness:.2,roughness:.25});
  const interactive=[],animated=[],labels=[],models={};
  const scratch=new T.Object3D(),point=new T.Vector3();
  let serial=1;
  const random=()=>{serial=(serial*1664525+1013904223)>>>0;return serial/4294967296;};

  function block(parent,x,y,z,w,h,d,mat,hitKey){
    const mesh=new T.Mesh(box,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);
    if(hitKey){mesh.userData.key=hitKey;interactive.push(mesh);}return mesh;
  }
  function ring(parent,radius,y,color,width=.025){
    const mesh=new T.Mesh(new T.TorusGeometry(radius,width,6,96),new T.MeshBasicMaterial({color}));
    mesh.rotation.x=-Math.PI/2;mesh.position.y=y;parent.add(mesh);return mesh;
  }
  function windows(color){
    const c=document.createElement('canvas');c.width=128;c.height=256;const ctx=c.getContext('2d');
    ctx.fillStyle='#081126';ctx.fillRect(0,0,128,256);
    for(let y=5;y<256;y+=12)for(let x=4;x<128;x+=12){
      ctx.fillStyle=random()>.35?(random()>.7?'#ffffff':'#80baff'):'#142647';ctx.fillRect(x,y,5,5);
    }
    const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
    return material(0xaac6e8,{map:texture,emissiveMap:texture,emissive:color,emissiveIntensity:1.25,roughness:.27});
  }
  function towers(parent,key,color,kind){
    const config=kind===0?[[-.7,-.5,.6,1.3,.65],[.25,-.55,.7,2.05,.65],[-.65,.45,.85,.75,.8],[.55,.5,.8,1.05,.75]]:
      kind===1?[[-.65,0,.65,2.7,.8],[.25,-.5,.65,1.8,.75],[.6,.45,.7,2.15,.7]]:
      [[-.65,-.4,.65,1.8,.7],[.45,-.45,.8,.85,.6],[-.1,.5,1.7,.55,.6]];
    const glass=windows(color),roofs=neon(color,.65);
    const buildings=new T.InstancedMesh(box,glass,config.length),caps=new T.InstancedMesh(box,roofs,config.length);
    for(let i=0;i<config.length;i++){
      const [x,z,w,h,d]=config[i];scratch.position.set(x,h/2+.2,z);scratch.scale.set(w,h,d);scratch.updateMatrix();buildings.setMatrixAt(i,scratch.matrix);
      scratch.position.y=h+.23;scratch.scale.set(w+.025,.06,d+.025);scratch.updateMatrix();caps.setMatrixAt(i,scratch.matrix);
    }
    buildings.userData.key=key;parent.add(buildings,caps);interactive.push(buildings);
    if(kind===2){
      const dome=new T.Mesh(new T.SphereGeometry(.58,32,16,0,Math.PI*2,0,Math.PI/2),material(0x749fd0,{metalness:.8,roughness:.2}));
      dome.position.set(.2,.2,.02);parent.add(dome);ring(parent,.59,.21,color);
    }
    const halo=ring(parent,1.55,.15,color,.015);halo.material.transparent=true;halo.material.opacity=.25;
    return {glass,roofs,halo};
  }
  function core(parent){
    const g=new T.Group();parent.add(g);
    block(g,0,.1,0,1.4,.2,1.4,metal);
    const body=new T.Mesh(new T.CylinderGeometry(.42,.65,3.25,8),material(0x7eade1,{metalness:.8,roughness:.2}));body.position.y=1.8;g.add(body);
    for(let i=0;i<8;i++){const angle=i*Math.PI/4;block(g,Math.cos(angle)*.48,1.85,Math.sin(angle)*.48,.045,3.1,.045,neon(palette.blue,1.8));}
    ring(g,.7,.3,palette.blue);ring(g,.52,3.4,palette.white);
    block(g,0,3.8,0,.035,.8,.035,neon(palette.white,3));
    const beacon=new T.Mesh(sphere,neon(palette.blue,3.5));beacon.scale.setScalar(.16);beacon.position.y=4.2;g.add(beacon);
    animated.push(time=>beacon.scale.setScalar(.15+Math.sin(time*1.5)*.015));
    return g;
  }
  function flow(parent,end,color){
    const curve=new T.CubicBezierCurve3(new T.Vector3(0,.22,0),new T.Vector3(end[0]*.25,.3,end[2]*.3),new T.Vector3(end[0]*.75,.6,end[2]*.85),new T.Vector3(end[0],.25,end[2]));
    const path=new T.Mesh(new T.TubeGeometry(curve,40,.025,5,false),neon(color,.8));parent.add(path);
    const particles=new T.InstancedMesh(sphere,new T.MeshBasicMaterial({color}),12);parent.add(particles);
    animated.push(time=>{if(!parent.visible)return;for(let i=0;i<12;i++){curve.getPointAt((time*.13+i/12)%1,point);scratch.position.copy(point);scratch.scale.setScalar(i%3===0?.045:.025);scratch.updateMatrix();particles.setMatrixAt(i,scratch.matrix);}particles.instanceMatrix.needsUpdate=true;});
  }
  function createDistricts(parent,mode){
    const nodes=[];
    for(let i=0;i<3;i++){
      const group=new T.Group();group.position.fromArray(positions[i]);parent.add(group);
      const base=block(group,0,.05,0,2.55,.15,2.2,dark,keys[i]);
      const mats=towers(group,keys[i],accents[i],i);
      flow(parent,positions[i],accents[i]);nodes.push({group,base,...mats});
      const shaft=new T.Mesh(new T.ConeGeometry(.65,4,20,1,true),new T.MeshBasicMaterial({color:accents[i],transparent:true,opacity:.025,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));shaft.position.y=2.25;group.add(shaft);
    }
    models[mode]={group:parent,nodes};
  }
  const city=new T.Group();scene.add(city);core(city);createDistricts(city,'city');
  const ground=new T.Mesh(new T.CylinderGeometry(6.2,6.3,.22,80),dark);ground.position.y=-.1;city.add(ground);
  ring(city,6.05,.02,palette.blue,.018);
  const outer=[];
  for(let i=0;i<44;i++){
    const angle=i*Math.PI*2/44,radius=4.6+random()*.7,h=.25+random()*.8;
    outer.push([Math.sin(angle)*radius,h/2+.02,Math.cos(angle)*radius,.25+random()*.32,h,.25+random()*.32]);
  }
  const outskirts=new T.InstancedMesh(box,windows(palette.blue),outer.length);
  outer.forEach((v,i)=>{scratch.position.set(...v.slice(0,3));scratch.scale.set(...v.slice(3));scratch.updateMatrix();outskirts.setMatrixAt(i,scratch.matrix);});city.add(outskirts);
  const grid=new T.GridHelper(30,60,0x1e6bd0,0x152452);grid.position.y=-.25;grid.material.transparent=true;grid.material.opacity=.22;city.add(grid);
  const drones=new T.InstancedMesh(box,neon(palette.white,1.5),3);city.add(drones);
  animated.push(time=>{for(let i=0;i<3;i++){const a=time*.08+i*2.1;scratch.position.set(Math.sin(a)*4.7,2.6+Math.sin(time*.4+i)*.3,Math.cos(a)*4.7);scratch.scale.set(.13,.035,.2);scratch.rotation.set(0,a,0);scratch.updateMatrix();drones.setMatrixAt(i,scratch.matrix);}drones.instanceMatrix.needsUpdate=true;scratch.rotation.set(0,0,0);});

  const platform=new T.Group();platform.visible=false;scene.add(platform);core(platform);createDistricts(platform,'platform');
  const deck=new T.Mesh(new T.CylinderGeometry(5.5,5.1,.4,6),metal);deck.position.y=-.2;platform.add(deck);ring(platform,5.1,.025,palette.blue,.035);
  const underside=new T.Mesh(new T.ConeGeometry(5.1,1.7,6),dark);underside.rotation.z=Math.PI;underside.position.y=-1.2;platform.add(underside);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;const thruster=new T.Mesh(new T.CylinderGeometry(.2,.3,.35,16),neon(palette.blue,3));thruster.position.set(Math.cos(a)*4.3,-.6,Math.sin(a)*4.3);platform.add(thruster);}
  // Soft cloud sprites below the architecture; generated locally, no image requests.
  const cloudCanvas=document.createElement('canvas');cloudCanvas.width=128;cloudCanvas.height=128;const cc=cloudCanvas.getContext('2d');
  const gradient=cc.createRadialGradient(64,64,0,64,64,64);gradient.addColorStop(0,'rgba(216,222,232,.4)');gradient.addColorStop(1,'rgba(216,222,232,0)');cc.fillStyle=gradient;cc.fillRect(0,0,128,128);
  const cloudTexture=new T.CanvasTexture(cloudCanvas);
  for(let i=0;i<18;i++){const cloud=new T.Sprite(new T.SpriteMaterial({map:cloudTexture,transparent:true,opacity:.35,depthWrite:false}));cloud.position.set((random()-.5)*17,-2.8-random(),(random()-.5)*17);cloud.scale.set(5+random()*5,2+random()*3,1);platform.add(cloud);}

  const orbit=new T.Group();orbit.visible=false;scene.add(orbit);
  const star=new T.Mesh(sphere,neon(palette.blue,1.4));star.scale.setScalar(.7);star.position.y=1;orbit.add(star);
  ring(orbit,1.1,1,palette.blue,.04);ring(orbit,5,.05,palette.blue,.012);
  const planets=[];
  for(let i=0;i<3;i++){
    const group=new T.Group();group.position.fromArray(positions[i]);group.position.y=.65;orbit.add(group);
    const planet=new T.Mesh(sphere,material(accents[i],{metalness:.7,roughness:.24,emissive:accents[i],emissiveIntensity:.17}));planet.scale.setScalar(.82);planet.userData.key=keys[i];group.add(planet);interactive.push(planet);
    const lattice=new T.Mesh(new T.IcosahedronGeometry(.85,1),new T.MeshBasicMaterial({color:accents[i],wireframe:true,transparent:true,opacity:.25}));group.add(lattice);
    const halo=ring(group,1.15,0,accents[i],.018);halo.rotation.z=.28;
    planets.push({group,glass:planet.material,roofs:planet.material,halo});flow(orbit,[positions[i][0],.65,positions[i][2]],accents[i]);
  }
  models.orbit={group:orbit,nodes:planets};
  const starsGeometry=new T.BufferGeometry(),stars=new Float32Array(900);
  for(let i=0;i<stars.length;i+=3){stars[i]=(random()-.5)*45;stars[i+1]=2+random()*15;stars[i+2]=(random()-.5)*45;}
  starsGeometry.setAttribute('position',new T.BufferAttribute(stars,3));const starfield=new T.Points(starsGeometry,new T.PointsMaterial({color:palette.steel,size:.025,transparent:true,opacity:.55}));orbit.add(starfield);

  const overlay=document.createElement('div');overlay.className='capability-explorer__labels';overlay.setAttribute('aria-hidden','true');stage.append(overlay);
  const coreLabel=document.createElement('span');coreLabel.className='capability-explorer__district-label capability-explorer__district-label--core';coreLabel.textContent='SK Core';overlay.append(coreLabel);
  for (const [index, name] of names.entries()) {
    const label = document.createElement('button');
    label.type = 'button';
    label.tabIndex = -1; // The persistent district buttons provide the keyboard targets.
    label.className = 'capability-explorer__district-label';
    label.textContent = name;
    label.addEventListener('click', () => controls.find(button => button.dataset.capabilityNode === keys[index])?.click());
    overlay.append(label);
    labels.push(label);
  }
  const modes=[...root.querySelectorAll('[data-capability-view]')],motionButton=root.querySelector('[data-capability-motion]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let mode='city',selected=root.dataset.active,hover=null,paused=false,lost=false,visible=true,skipped=false;
  let frame=0,last=0,time=0,width=0,height=0,drag=null,yaw=0,pitch=0;
  const look=new T.Vector3(0,.8,0),desiredLook=new T.Vector3(),desiredEye=new T.Vector3(),projected=new T.Vector3(),pointer=new T.Vector2(),raycaster=new T.Raycaster();
  const stop=()=>{if(frame)cancelAnimationFrame(frame);frame=0;last=0;};
  const moving=()=>!paused&&!reduced.matches&&!navigator.connection?.saveData;
  const onScreen=()=>{const r=stage.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;};
  function schedule(){if(!frame&&!lost&&visible&&!skipped&&!document.hidden&&width>0&&onScreen())frame=requestAnimationFrame(draw);}
  function selectMode(key,persist=true){
    mode=Object.hasOwn(models,key)?key:'city';for(const [name,m] of Object.entries(models))m.group.visible=name===mode;
    root.dataset.capabilityView=mode;for(const button of modes)button.setAttribute('aria-pressed',String(button.dataset.capabilityView===mode));
    if(persist){const url=new URL(location.href);if(mode==='city')url.searchParams.delete('capabilityView');else url.searchParams.set('capabilityView',mode);history.replaceState({},'',url);}
    hover=null;schedule();
  }
  function syncMotion(){motionButton.disabled=reduced.matches;motionButton.textContent=reduced.matches?'Reduced motion':moving()?'Pause motion':'Play motion';motionButton.setAttribute('aria-pressed',String(!moving()));schedule();}
  modes.forEach(button=>button.addEventListener('click',()=>selectMode(button.dataset.capabilityView)));
  motionButton.addEventListener('click',()=>{paused=!paused;syncMotion();});reduced.addEventListener('change',syncMotion);
  controls.forEach(button=>{button.addEventListener('pointerenter',()=>{hover=button.dataset.capabilityNode;schedule();});button.addEventListener('pointerleave',()=>{hover=null;schedule();});button.addEventListener('focus',()=>{hover=button.dataset.capabilityNode;schedule();});button.addEventListener('blur',()=>{hover=null;schedule();});});
  root.addEventListener('capabilitychange',()=>{selected=root.dataset.active;schedule();});
  root.addEventListener('capabilityreset',()=>{yaw=0;pitch=0;schedule();});
  function resize(){
    const rect=stage.getBoundingClientRect();width=rect.width;height=Math.max(1,rect.height);
    const ratio=Math.min(devicePixelRatio||1,width<600?1.25:1.75,Math.sqrt(1400000/(width*height)));
    renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);camera.aspect=width/height;camera.fov=width<480?48:42;camera.updateProjectionMatrix();
    if(!composer&&width>=600&&renderer.extensions.has('EXT_color_buffer_float')){
      composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));composer.addPass(new UnrealBloomPass(new T.Vector2(width,height),.25,.35,1.3));composer.addPass(new OutputPass());
    }
    if(composer){composer.setPixelRatio(Math.min(ratio,1.25));composer.setSize(width,height);}
    root.dataset.sceneQuality=width<600?'balanced':'cinematic';schedule();
  }
  let travel = 0;
  function updateTravel() {
    const track = root.getBoundingClientRect();
    const stageHeight = stage.getBoundingClientRect().height;
    const stickyTop = parseFloat(getComputedStyle(root.querySelector('.map-frame')).top) || 0;
    travel = Math.max(0, Math.min(1, (stickyTop - track.top) / Math.max(1, track.height - stageHeight)));
    if (moving()) schedule();
  }
  window.addEventListener('scroll', updateTravel, { passive: true });
  new ResizeObserver(updateTravel).observe(root);
  function draw(now){
    frame=0;if(lost||!visible||skipped||document.hidden||!onScreen())return;
    const elapsed=last?now-last:34;
    if(moving()&&elapsed<32){schedule();return;}
    const dt=Math.min(elapsed,64)/1000;last=now;if(moving())time+=dt;
    const active=keys.indexOf(selected),model=models[mode];
    desiredLook.set(0,.8,0);
    if(active>=0){model.nodes[active].group.getWorldPosition(desiredLook);desiredLook.multiplyScalar(.72);desiredLook.y=1.05;}
    const base=Math.max(mode==='orbit'?13.5:14.5,15/Math.max(.7,camera.aspect));
    const progress = moving() ? travel : 0;
    const radius = base * (active >= 0 ? .7 : 1) * (1 - progress * .26);
    const angle = .76 + yaw + progress * .62 + (moving() ? Math.sin(time * .10) * .075 : 0);
    desiredEye.set(Math.sin(angle)*radius+desiredLook.x,desiredLook.y+radius*(.64+pitch),Math.cos(angle)*radius+desiredLook.z);
    const ease=!moving()?1:1-Math.exp(-dt*5.5);
    camera.position.lerp(desiredEye,ease);look.lerp(desiredLook,ease);camera.lookAt(look);
    let transitioning=camera.position.distanceToSquared(desiredEye)>.0001||look.distanceToSquared(desiredLook)>.0001;
    for(let i=0;i<3;i++){
      const node=model.nodes[i],on=keys[i]===selected||keys[i]===hover;
      const scale=keys[i]===selected?1.17:1;node.group.scale.y+=(scale-node.group.scale.y)*(moving()?.18:1);
      if(Math.abs(scale-node.group.scale.y)>.001)transitioning=true;
      node.glass.emissiveIntensity=mode==='orbit'?(on?.35:.12):(on?.9:.65);node.halo.material.opacity=on?.95:.28;
      node.group.getWorldPosition(projected);projected.y+=mode==='orbit'?1.1:3.15;projected.project(camera);
      labels[i].style.transform=`translate(${(projected.x+1)*width/2}px,${(1-projected.y)*height/2}px) translate(-50%,-50%)`;
      labels[i].classList.toggle('is-active',on);
    }
    projected.set(0,mode==='orbit'?2.2:4.8,0).project(camera);
    coreLabel.style.transform=`translate(${(projected.x+1)*width/2}px,${(1-projected.y)*height/2}px) translate(-50%,-50%)`;
    for(const animate of animated)animate(time);
    orbit.rotation.y=mode==='orbit'?time*.035:0;platform.rotation.y=mode==='platform'?Math.sin(time*.12)*.035:0;
    if(composer&&width>=600)composer.render();else renderer.render(scene,camera);
    root.dataset.renderer='three';root.querySelector('[data-capability-view-controls]').hidden=false;
    if(moving()||transitioning)schedule();
  }
  function hit(event){const rect=canvas.getBoundingClientRect();pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);return raycaster.intersectObjects(interactive.filter(m=>m.parent?.visible!==false&&models[mode].group.getObjectById(m.id)),false)[0]?.object.userData.key||null;}
  stage.addEventListener('pointerdown',event=>{if(event.button!==0||event.target.closest('button,a'))return;drag={id:event.pointerId,x:event.clientX,y:event.clientY,yaw,pitch,moved:false,touch:event.pointerType==='touch'};if(!drag.touch)stage.setPointerCapture(event.pointerId);});
  stage.addEventListener('pointermove',event=>{
    if(event.target.closest('button,a'))return;
    if(drag?.id===event.pointerId){const dx=event.clientX-drag.x,dy=event.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;if(drag.moved&&!drag.touch){yaw=drag.yaw+dx/240;pitch=Math.max(-.2,Math.min(.3,drag.pitch+dy/700));hover=null;schedule();}}
    else if(event.pointerType!=='touch'){hover=hit(event);stage.classList.toggle('has-district-hover',Boolean(hover));schedule();}
  });
  stage.addEventListener('pointerup',event=>{if(drag?.id!==event.pointerId)return;const wasDrag=drag.moved;drag=null;if(!wasDrag){const key=hit(event);if(key)controls.find(b=>b.dataset.capabilityNode===key)?.click();}});
  const cancel=()=>{drag=null;hover=null;schedule();};stage.addEventListener('pointercancel',cancel);stage.addEventListener('lostpointercapture',()=>{drag=null;});stage.addEventListener('pointerleave',()=>{if(!drag){hover=null;schedule();}});
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();lost=true;stop();root.dataset.renderer='fallback';root.querySelector('[data-capability-view-controls]').hidden=true;});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;resize();schedule();});
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visible?schedule():stop();}).observe(stage);
  root.addEventListener('contentvisibilityautostatechange',event=>{skipped=event.skipped;skipped?stop():schedule();});
  document.addEventListener('visibilitychange',()=>document.hidden?stop():schedule());
  window.addEventListener('pagehide',stop);window.addEventListener('pageshow',schedule);window.addEventListener('resize',resize,{passive:true});
  selectMode(new URL(location.href).searchParams.get('capabilityView'),false);syncMotion();resize();
  root.querySelector('[data-capability-view-controls]').hidden=false;
}

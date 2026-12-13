import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const main = document.querySelector('#main');
const canvas = main.querySelector('canvas');
const entrance = main.querySelector('#entrance');
const leave = main.querySelector('#leave');
const hall = main.querySelector('.hall-links');
const title = main.querySelector('h1');
const guidance = main.querySelector('#guidance');
const status = main.querySelector('[role=status]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const token = role => getComputedStyle(document.documentElement).getPropertyValue('--sk-' + role).trim();

function fallback() {
  delete main.dataset.campus;
  canvas.hidden = true;
  entrance.hidden = leave.hidden = true;
  hall.hidden = false;
  title.textContent = 'Skunkworks Academy';
  guidance.textContent = 'Choose an Academy destination.';
}

function buildCampus(scene) {
  const surface = (role, roughness, metalness = 0) =>
    new T.MeshStandardMaterial({color:token(role), roughness, metalness});
  const stone = surface('group-warm-gray', .84);
  const topStone = surface('group-warm-white', .73);
  const frame = surface('group-charcoal', .38, .45);
  const slate = surface('group-carbon', .82);
  const metal = surface('group-warm-gray', .24, .88);
  const glazing = surface('group-charcoal', .11, .64);
  const floor = surface('group-warm-gray', .43);
  // Fine aggregate gives daylight a surface to catch on steps and columns.
  const grain = document.createElement('canvas'); grain.width=grain.height=128;
  const grainContext=grain.getContext('2d'), pixels=grainContext.createImageData(128,128);
  let seed=31;
  for(let i=0;i<pixels.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const value=204+(seed%52);
    pixels.data.set([value,value,value,255],i);
  }
  grainContext.putImageData(pixels,0,0);
  const stoneGrain=new T.CanvasTexture(grain);
  stoneGrain.colorSpace=T.SRGBColorSpace; stoneGrain.wrapS=stoneGrain.wrapT=T.RepeatWrapping;
  stoneGrain.repeat.set(4,4);
  for (const mat of [stone,topStone,floor]) {
    mat.map=stoneGrain; mat.bumpMap=stoneGrain; mat.bumpScale=.022;
  }
  const leaf=surface('group-charcoal',.96);
  const crown=new T.IcosahedronGeometry(1,1);
  const cube = new T.BoxGeometry();
  const cylinder = new T.CylinderGeometry(1,1,1,24);
  const joints = new T.Object3D();
  const instances = new Map();
  function part(mat,x,y,z,w,h,d,geometry=cube) {
    joints.position.set(x,y,z); joints.scale.set(w,h,d); joints.updateMatrix();
    if (!instances.has(mat)) instances.set(mat,new Map());
    const byGeometry = instances.get(mat);
    if (!byGeometry.has(geometry)) byGeometry.set(geometry,[]);
    byGeometry.get(geometry).push(joints.matrix.clone());
  }
  // Ground joints and the risers give the approach a visible human scale.
  part(stone,0,-.18,0,96,.32,80);
  for (let z=1;z<21;z+=1.3) {
    for (let x=-3;x<=3;x++) part(topStone,x*1.1,.006,z,1.085,.035,1.285);
  }
  for (let step=0;step<4;step++) {
    part(stone,0,.075*(step+1),3.15-step*.48,9,.15*(step+1),.52);
    part(topStone,0,.15*(step+1),3.17-step*.48,9.04,.035,.5);
  }
  part(topStone,0,.27,.63,14,.6,1.98);
  part(floor,0,.25,-8,14,.62,17);
  // A central doorway stays open through the facade, allowing the camera inside.
  for (const side of [-1,1]) {
    part(stone,side*4.35,2.52,-.12,5.9,4,.56);
    part(stone,side*7.3,2.6,-8,.42,4.2,16);
    for (const x of [2.65,4.65,6.45]) {
      part(frame,side*x,2.42,.18,1.32,2.38,.12);
      part(glazing,side*x,2.42,.26,1.15,2.18,.07);
      part(metal,side*x,2.42,.31,.035,2.18,.04);
      part(metal,side*x,2.5,.31,1.15,.045,.04);
      part(topStone,side*x,1.18,.32,1.49,.12,.28);
    }
    for(const x of [2.15,4.45]) {
      part(topStone,side*x,.74,1.35,.67,.3,.67);
      part(stone,side*x,2.48,1.35,.24,3.28,.24,cylinder);
      part(topStone,side*x,4.19,1.35,.65,.22,.65);
    }
    for(let z=5;z<=13;z+=4) {
      part(stone,side*4.7,.22,z,1.4,.45,2.2);
      part(slate,side*4.7,.46,z,1.24,.06,2.04);
      part(frame,side*4.7,1.15,z,.09,1.45,.09,cylinder);
      part(leaf,side*4.7,2.32,z,.69,.92,.68,crown);
      for(let i=0;i<7;i++){
        const angle=i*2.4+z;
        part(leaf,side*4.7+.37*Math.cos(angle),2.16+.16*i,z+.32*Math.sin(angle),.45,.51,.46,crown);
      }
      part(frame,side*3.9,.35,z-.2,.13,.6,.13);
      part(stone,side*3.9,.66,z-.2,.5,.12,1.55);
    }
  }
  part(frame,0,4.55,-.08,14.8,.38,.7);
  part(stone,0,4.54,1.12,10.4,.57,2.18);
  part(topStone,0,4.85,1.12,10.65,.13,2.35);
  part(topStone,0,3.98,-.12,2.8,1.08,.57);
  const triangle = new T.Shape();
  triangle.moveTo(-5.14,0); triangle.lineTo(5.14,0); triangle.lineTo(0,1.58); triangle.closePath();
  const pediment = new T.Mesh(new T.ExtrudeGeometry(triangle,{depth:1.5,bevelEnabled:false}),stone);
  pediment.position.set(0,4.92,.58); pediment.castShadow=true; scene.add(pediment);

  // Clerestory, skylight strips and a coffered ceiling over the learning hall.
  part(stone,0,3.1,-16,14.6,5.4,.42);
  for(const side of [-1,1]) part(topStone,side*5.1,5.05,-8,4.7,.32,16);
  for(let z=-2;z>=-15;z-=2) {
    part(frame,0,5.04,z,14.8,.18,.16);
    for(const side of [-1,1]) {
      part(metal,side*6.98,2.75,z,.12,4.24,.14);
      part(glazing,side*6.95,3.36,z-.82,.08,1.54,1.47);
      part(stone,side*5.95,.84,z,.6,.46,1.05);
    }
  }
  for (const x of [-4.6,0,4.6]) {
    part(frame,x,2.16,-15.72,3.5,3.15,.19);
    part(stone,x,2.16,-15.59,3.22,2.85,.09);
    if(x<0){
      for(let shelf=0;shelf<3;shelf++){
        const y=1.13+shelf*.7;
        part(frame,x,y,-15.35,2.92,.09,.33);
        for(let book=0;book<12;book++){
          const height=.32+(book*5+shelf*7)%11*.021;
          part(book%3?slate:topStone,x-1.28+book*.23,y+.045+height/2,-15.35,.17,height,.26);
        }
      }
    }else if(x===0){
      part(frame,x,1.4,-15.04,2.72,.13,.8);
      for(const dx of [-.67,.67]){
        part(metal,dx,1.82,-15.1,.11,.78,.1);
        part(slate,dx,2.14,-15.1,1.04,.7,.12);
        part(glazing,dx,2.14,-15.01,.94,.59,.03);
      }
    }else{
      for(const dx of [-.84,0,.84]){
        part(frame,x+dx,2.36,-15.45,.66,.92,.11);
        part(topStone,x+dx,2.36,-15.38,.54,.78,.035);
        for(let line=0;line<3;line++) part(metal,x+dx,2.46-line*.1,-15.35,.34-line*.045,.02,.02);
      }
    }
    part(topStone,x,3.88,-15.5,3.72,.14,.48);
    part(slate,x,.58,-11.3,1.6,.022,7.2);
  }

  function inscription(text,width,height,x,y,z) {
    const board=document.createElement('canvas'); board.width=1536; board.height=192;
    const ink=board.getContext('2d'); ink.fillStyle=token('group-charcoal'); ink.fillRect(0,0,1536,192);
    ink.fillStyle=token('group-warm-white'); ink.font='600 94px Segoe UI, sans-serif';
    ink.textAlign='center'; ink.textBaseline='middle'; ink.fillText(text,768,96,1430);
    const texture=new T.CanvasTexture(board); texture.colorSpace=T.SRGBColorSpace;
    const sign=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
    sign.position.set(x,y,z); scene.add(sign);
  }
  inscription('SKUNKWORKS  ACADEMY',6.4,.52,0,4.54,2.22);
  inscription('LEARNING HALL',5,.64,0,4.57,-15.73);

  const doors = [-1,1].map(side=>{
    const pivot=new T.Group(); pivot.position.set(side*1.4,.57,.22); scene.add(pivot);
    function doorPart(material,x,y,z,w,h,d) {
      const mesh=new T.Mesh(cube,material); mesh.scale.set(w,h,d); mesh.position.set(-side*x,y,z);
      mesh.castShadow=true; pivot.add(mesh);
    }
    doorPart(frame,.7,1.41,0,1.39,2.82,.13);
    doorPart(glazing,.7,1.57,.08,1.22,2.23,.03);
    doorPart(metal,1.18,1.25,.15,.055,.64,.09);
    return pivot;
  });
  for (const [material,byGeometry] of instances) {
    for (const [geometry,matrices] of byGeometry) {
      const mesh=new T.InstancedMesh(geometry,material,matrices.length);
      matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
      mesh.castShadow=mesh.receiveShadow=true; scene.add(mesh);
    }
  }
  return doors;
}

function start() {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
  renderer.outputColorSpace=T.SRGBColorSpace; renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene();
  const studio=new RoomEnvironment(), generator=new T.PMREMGenerator(renderer);
  scene.environment=generator.fromScene(studio,.045).texture;
  studio.dispose(); generator.dispose();
  const sky=new T.HemisphereLight(token('group-warm-white'),token('group-charcoal'),1.25);
  scene.add(sky);
  const sun=new T.DirectionalLight(token('group-warm-white'),2.8); sun.position.set(-9,13,10);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-16,right:16,top:15,bottom:-16,near:.5,far:55}); sun.shadow.normalBias=.015;
  scene.add(sun);
  const hallLight=new T.PointLight(token('group-warm-white'),45,24,2);
  hallLight.position.set(0,4.4,-10);scene.add(hallLight);
  const doors=buildCampus(scene);
  const camera=new T.PerspectiveCamera(52,1,.08,125), point=new T.Vector3();
  const ray=new T.Raycaster(), mouse=new T.Vector2();
  const smooth=t=>t*t*(3-2*t);
  const clamp=t=>Math.max(0,Math.min(1,t));
  const links=[...hall.querySelectorAll('a')];
  let inside=location.hash==='#hall', passage=inside?1:0, approach=0, direction=0, frame=0, previousTime=0;
  let frozenApproach=0, lastHeight=0;
  // The Academy portal's reviewed v3 wave sequence, twelve frames at 240 ms each.
  let companion, waveStarted, greetedHall;
  new T.TextureLoader().load('/academy-campus/skunkie-wave.webp', texture => {
    texture.colorSpace=T.SRGBColorSpace;
    texture.generateMipmaps=false;
    texture.minFilter=T.LinearFilter;
    texture.repeat.set(1/12,1);
    companion=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}));
    companion.scale.set(1.2,1.6,1); scene.add(companion); schedule();
  });
  function schedule() { if (!frame && !document.hidden && !canvas.hidden) frame=requestAnimationFrame(render); }
  function theme() {
    const bg=new T.Color(token('bg')); scene.background=bg; scene.fog=new T.FogExp2(bg,.017);
    const dark=bg.r<.15; sky.intensity=dark?.60:1.25; sun.intensity=dark?1.15:2.8;
    scene.environmentIntensity=dark?.42:.8; schedule();
  }
  function project(x,y,z,element) {
    point.set(x,y,z).project(camera);
    element.style.left=((point.x+1)*50)+'%';
    element.style.top=((1-point.y)*50)+'%';
  }
  function resize(){
    const {width,height}=canvas.getBoundingClientRect();
    if(!width||!height)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(1500000/(width*height))));
    renderer.setSize(width,height,false); camera.aspect=width/height;
    camera.fov=camera.aspect<.85?63:52; camera.updateProjectionMatrix(); schedule();
  }
  function scroll(){
    if(inside || direction)return;
    const span=main.offsetHeight-canvas.clientHeight;
    approach=reduced.matches||span<=1?0:clamp(scrollY/span); schedule();
  }
  function screenState(focus=false) {
    const atHall=passage===1 && inside;
    main.dataset.campus=inside?'hall':'courtyard';
    hall.hidden=!atHall; leave.hidden=!atHall; entrance.hidden=inside||direction!==0;
    title.textContent=atHall?'Learning hall':'Academy courtyard';
    guidance.textContent=atHall?'Choose your next step.':reduced.matches?'Select the entrance.':'Scroll toward the steps or select the entrance.';
    if(focus) (atHall?links[0]:entrance).focus({preventScroll:true});
  }
  function render(now){
    frame=0;
    if(direction){
      const dt=previousTime?Math.min((now-previousTime)/1000,.08):0;
      passage=reduced.matches?(inside?1:0):clamp(passage+direction*dt/2.1);
      if(passage===(inside?1:0)){
        direction=0; screenState(true);
        status.textContent=inside?'You entered the learning hall.':'You returned to the courtyard.';
      }
    }
    previousTime=now;
    const walking=smooth(clamp((passage-.18)/.82));
    const outdoor=inside||direction?frozenApproach:approach;
    const distance=T.MathUtils.lerp(camera.aspect<.85?19:15,5.7,outdoor);
    const camZ=T.MathUtils.lerp(distance,-5.7,walking);
    const eye=T.MathUtils.lerp(1.68,2.24,clamp((4-camZ)/2));
    camera.position.set(T.MathUtils.lerp(.72*(1-outdoor),0,walking),eye,camZ);
    camera.lookAt(0,T.MathUtils.lerp(2.8,2.32,walking),T.MathUtils.lerp(.1,-15.5,walking));
    camera.updateMatrixWorld();
    const open=smooth(clamp(passage/.44))*Math.PI*.49;
    doors[0].rotation.y=open; doors[1].rotation.y=-open;
    let waving=false;
    if(companion){
      const inHall=passage>.65;
      if(inHall!==greetedHall){greetedHall=inHall;waveStarted=now;}
      const elapsed=now-waveStarted;
      const pose=reduced.matches?0:Math.min(11,Math.floor(elapsed/240));
      companion.material.map.offset.x=pose/12;
      if(inHall) companion.position.set(-2.25,1.36,-11.3);
      else companion.position.set(-1.8,1.18,2.55);
      waving=!reduced.matches&&pose<11;
    }
    project(0,1.99,.33,entrance);
    links.forEach((link,i)=>project((i-1)*4.6,2.44,-15.3,link));
    renderer.render(scene,camera);
    if(direction||waving)schedule();
  }
  function transition(toHall, updateHistory=true){
    if(toHall===inside)return;
    if(toHall)frozenApproach=approach;
    inside=toHall; direction=inside?1:-1; previousTime=0;
    if(updateHistory){
      const url=new URL(location.href);url.hash=inside?'hall':'';
      history.pushState(null,'',url);
    }
    // Capture the courtyard camera before shortening the scrolling region.
    if(!inside) approach=frozenApproach;
    screenState(); window.scrollTo({top:0,behavior:'instant'});
    if(!inside && !reduced.matches){
      window.scrollTo({top:approach*(main.offsetHeight-canvas.clientHeight),behavior:'instant'});
    }
    schedule();
  }
  entrance.addEventListener('click',()=>transition(true));
  leave.addEventListener('click',()=>transition(false));
  canvas.addEventListener('click',event=>{
    if(inside||direction)return;
    const rect=canvas.getBoundingClientRect();
    mouse.set(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height);
    ray.setFromCamera(mouse,camera);
    if(ray.intersectObjects(doors,true).length)transition(true);
  });
  window.addEventListener('hashchange',()=>transition(location.hash==='#hall',false));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&inside&&!document.querySelector('dialog[open]'))transition(false);});
  window.addEventListener('scroll',scroll,{passive:true});
  new ResizeObserver(()=>{resize(); if(lastHeight!==canvas.clientHeight){lastHeight=canvas.clientHeight;scroll();}}).observe(canvas);
  new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);
  reduced.addEventListener('change',()=>{screenState();scroll();schedule();});
  document.addEventListener('visibilitychange',()=>{previousTime=0;schedule();});
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();if(frame)cancelAnimationFrame(frame);frame=0;fallback();});
  canvas.addEventListener('webglcontextrestored',()=>{canvas.hidden=false;direction=0;passage=inside?1:0;screenState();resize();theme();});
  screenState(); resize(); theme(); scroll();
}

try { start(); } catch { fallback(); }

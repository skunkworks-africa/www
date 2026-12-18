/* Real WebGL geometry; native HTML controls are projected onto each card face.
   Static GPU buffers; no framework, remote textures or continuous idle loop. */
(() => {
  const root = document.querySelector('[data-capability-explorer]');
  const scene = root?.querySelector('[data-capability-scene]');
  if (!scene) return;
  const nodes = [...scene.querySelectorAll('[data-capability-node]')];
  const core = scene.querySelector('.capability-explorer__core');
  const canvas = document.createElement('canvas');
  canvas.className = 'capability-explorer__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  scene.prepend(canvas);
  const gl = canvas.getContext('webgl', { alpha: false, antialias: true, depth: true, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
  if (!gl) { canvas.remove(); root.dataset.renderer = 'fallback'; return; }

  // Column-major transforms, compatible with GLSL and CSS matrix3d.
  const identity = () => new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  function multiply(a,b,out) {
    for(let c=0;c<4;c++) for(let r=0;r<4;r++) out[c*4+r]=a[r]*b[c*4]+a[r+4]*b[c*4+1]+a[r+8]*b[c*4+2]+a[r+12]*b[c*4+3];
    return out;
  }
  function pose(out,x,y,z,rx=0,ry=0,rz=0) {
    const a=Math.cos(rx), b=Math.sin(rx), c=Math.cos(ry), d=Math.sin(ry), e=Math.cos(rz), f=Math.sin(rz);
    out.set([c*e,c*f,-d,0,b*d*e-a*f,b*d*f+a*e,b*c,0,a*d*e+b*f,a*d*f-b*e,a*c,0,x,y,z,1]);
    return out;
  }
  function project(m,x,y,z,out) {
    const w=m[3]*x+m[7]*y+m[11]*z+m[15];
    out[0]=(m[0]*x+m[4]*y+m[8]*z+m[12])/w;
    out[1]=(m[1]*x+m[5]*y+m[9]*z+m[13])/w;
  }
  // Map native controls to the perspective quadrilateral of a GPU card.
  function placeControl(node,points) {
    const [x0,y0,x1,y1,x2,y2,x3,y3]=points;
    const dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3;
    const dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3;
    const det=dx1*dy2-dx2*dy1;
    if(Math.abs(det)<0.01) return;
    const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det;
    node.style.transform=`matrix3d(${(x1-x0+g*x1)/180},${(y1-y0+g*y1)/180},0,${g/180},${(x3-x0+h*x3)/110},${(y3-y0+h*y3)/110},0,${h/110},0,0,1,0,${x0},${y0},0,1)`;
  }
  function meshBox(width,height,depth,bevel) {
    const vertices=[];
    const ring=(x,y,z)=>[[-x,y,z],[x,y,z],[x,-y,z],[-x,-y,z]];
    const rings=[ring(width/2-bevel,height/2-bevel,depth/2),ring(width/2,height/2,depth/2-bevel),ring(width/2,height/2,-depth/2+bevel),ring(width/2-bevel,height/2-bevel,-depth/2)];
    const triangle=(a,b,c)=>{
      const u=b.map((v,i)=>v-a[i]),v=c.map((x,i)=>x-a[i]);
      const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
      for(const point of [a,b,c])vertices.push(...point,...n.map(x=>x/l));
    };
    const quad=(a,b,c,d)=>{triangle(a,b,c);triangle(a,c,d);};
    // Winding is immaterial: both sides render, normals point outward.
    quad(rings[0][3],rings[0][2],rings[0][1],rings[0][0]);
    for(let r=0;r<3;r++)for(let j=0;j<4;j++)quad(rings[r][j],rings[r][(j+1)%4],rings[r+1][(j+1)%4],rings[r+1][j]);
    quad(...rings[3]);
    return new Float32Array(vertices);
  }
  function lines() {
    const out=[];
    const line=(a,b)=>{for(const p of [a,b])out.push(...p,0,1,0);};
    for(let i=-12;i<=12;i++){line([i*.3,-2.15,-4],[i*.3,-2.15,4]);line([-4,-2.15,i*.3],[4,-2.15,i*.3]);}
    for(const radius of [2.2,2.65])for(let i=0;i<96;i++){
      const a=i*Math.PI/48,b=(i+1)*Math.PI/48;
      line([Math.cos(a)*radius,-2.12,Math.sin(a)*radius],[Math.cos(b)*radius,-2.12,Math.sin(b)*radius]);
    }
    return new Float32Array(out);
  }
  let program,position,normal,uniform,meshes=[];
  let available=false,frame=0,visible=true,skipped=false,drag=null;
  let width=0,height=0,pixelRatio=0;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const view=identity(),projection=identity(),vp=identity(),world=identity(),model=identity(),mvp=identity();
  const corner=new Float32Array(2),points=new Float32Array(8);
  const rotation=[-.06,-.14],target=[-.06,-.14],lift=[0,0,0];
  let bg=[1,1,1],ink=[.07,.07,.07],lineColor=[.85,.85,.85],boundary=[.46,.46,.46],surface=[.94,.94,.94];
  function color(value,fallback){
    value=value.trim();
    if(/^#[\da-f]{6}$/i.test(value))return [1,3,5].map(i=>parseInt(value.slice(i,i+2),16)/255);
    const n=value.match(/[\d.]+/g);return n?.length>=3?n.slice(0,3).map(x=>Number(x)/255):fallback;
  }
  function theme(){
    bg=color(getComputedStyle(root).backgroundColor,bg);
    ink=color(getComputedStyle(nodes[0]).color,ink);
    // The node's colour may be inverted when selected; use the section text.
    ink=color(getComputedStyle(root).color,ink);
    lineColor=bg.map((v,i)=>v*.89+ink[i]*.11);
    surface=bg.map((v,i)=>v*.92+ink[i]*.08);
    boundary=color(getComputedStyle(root).getPropertyValue('--sk-control-border'),ink);
    schedule();
  }
  function shader(type,source){
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw new Error('Shader unavailable');}
    return s;
  }
  function dispose(){
    for(const m of meshes)gl.deleteBuffer(m.buffer);
    meshes=[];if(program)gl.deleteProgram(program);program=null;
  }
  function fallback(){
    available=false;stop();root.dataset.renderer='fallback';
    for(const node of nodes){node.style.removeProperty('transform');node.style.removeProperty('z-index');}
  }
  function setup(){
    dispose();
    const shaders=[];
    try {
      shaders.push(shader(gl.VERTEX_SHADER,`attribute vec3 position;attribute vec3 normal;uniform mat4 model;uniform mat4 viewProjection;varying vec3 n;varying vec3 p;varying vec3 local;void main(){vec4 world=model*vec4(position,1.0);p=world.xyz;local=position;n=mat3(model)*normal;gl_Position=viewProjection*world;}`));
      shaders.push(shader(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 n;varying vec3 p;varying vec3 local;uniform vec3 color;uniform vec3 border;uniform vec3 eye;uniform float unlit;uniform float bevelOutline;void main(){vec3 N=normalize(n);vec3 L=normalize(vec3(-3.0,5.0,6.0)-p);vec3 V=normalize(eye-p);float diffuse=max(dot(N,L),0.0);float spec=pow(max(dot(N,normalize(L+V)),0.0),48.0)*0.23;float rim=pow(1.0-abs(dot(N,V)),3.0)*0.08;vec3 lit=color*(0.62+0.38*diffuse)+vec3(spec+rim);float edge=max(step(0.925,abs(local.x)),step(0.51,abs(local.y)))*bevelOutline;gl_FragColor=vec4(mix(mix(lit,color,unlit),border,edge),1.0);}`));
      program=gl.createProgram();for(const s of shaders)gl.attachShader(program,s);gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Program unavailable');
      position=gl.getAttribLocation(program,'position');normal=gl.getAttribLocation(program,'normal');
      uniform=Object.fromEntries(['model','viewProjection','color','eye','unlit','border','bevelOutline'].map(k=>[k,gl.getUniformLocation(program,k)]));
      for(const data of [meshBox(1.95,1.12,.20,.055),meshBox(.68,.68,.68,.08),lines()]){
        const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);meshes.push({buffer,count:data.length/6});
      }
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
      available=true;pixelRatio=0;theme();schedule();
    } catch {
      fallback();dispose();
    } finally {for(const s of shaders)gl.deleteShader(s);}
  }
  function drawMesh(mesh,matrix,color,unlit=false,mode=gl.TRIANGLES){
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);
    gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,3,gl.FLOAT,false,24,0);
    gl.enableVertexAttribArray(normal);gl.vertexAttribPointer(normal,3,gl.FLOAT,false,24,12);
    gl.uniformMatrix4fv(uniform.model,false,matrix);gl.uniform3fv(uniform.color,color);gl.uniform1f(uniform.unlit,unlit?1:0);gl.uniform1f(uniform.bevelOutline,mesh===meshes[0]?1:0);
    gl.drawArrays(mode,0,mesh.count);
  }
  function placeFace(node,matrix,x,y,z){
    for(let j=0;j<4;j++){
      project(matrix,j===0||j===3?-x:x,j<2?y:-y,z,corner);
      points[j*2]=(corner[0]+1)*width/2;points[j*2+1]=(1-corner[1])*height/2;
    }
    placeControl(node,points);
  }
  let last=0;
  function draw(now){
    frame=0;
    if(!available||!visible||skipped||document.hidden||width<=0||height<=0)return;
    const dt=Math.min(64,now-last||16);last=now;
    const ease=reduce.matches?1:1-Math.exp(-dt/75);
    let moving=false;
    for(let i=0;i<2;i++){rotation[i]+=(target[i]-rotation[i])*ease;if(Math.abs(target[i]-rotation[i])>.0001)moving=true;}
    const narrow=width<480;
    const selected=root.dataset.active;
    for(let i=0;i<3;i++){const goal=nodes[i].dataset.capabilityNode===selected?1:0;lift[i]+=(goal-lift[i])*ease;if(Math.abs(goal-lift[i])>.0001)moving=true;}
    const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(1600000/Math.max(1,width*height)));
    if(pixelRatio!==ratio){pixelRatio=ratio;canvas.width=Math.max(1,Math.floor(width*ratio));canvas.height=Math.max(1,Math.floor(height*ratio));gl.viewport(0,0,canvas.width,canvas.height);}
    const aspect=width/Math.max(1,height),f=1/Math.tan(Math.PI/9),distance=narrow?7.4:Math.max(6.2,5.7*f/(2*aspect));
    projection.fill(0);projection[0]=f/aspect;projection[5]=f;projection[10]=-1.004;projection[11]=-1;projection[14]=-.2004;
    pose(view,0,0,-distance);pose(world,0,0,0,rotation[0],rotation[1]);multiply(projection,view,vp);
    gl.clearColor(...bg,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
    gl.uniformMatrix4fv(uniform.viewProjection,false,vp);gl.uniform3f(uniform.eye,0,0,distance);
    gl.uniform3fv(uniform.border,boundary);
    drawMesh(meshes[2],world,lineColor,true,gl.LINES);
    pose(model,narrow?-1.3:0,-.05,-.65,.22,.6,.1);multiply(world,model,mvp);drawMesh(meshes[1],mvp,ink);
    multiply(vp,mvp,model);if(core)placeFace(core,model,.34,.34,.342);
    for(let i=0;i<3;i++){
      const x=narrow?[-.55,.55,-.2][i]:[-1.5,1.5,.12][i];
      const y=narrow?[1.42,0,-1.42][i]:[.6,.6,-.85][i];
      const z=narrow?[0,-.15,.35][i]:[0,-.35,.7][i];
      pose(model,x,y+lift[i]*.12,z+lift[i]*.24,.025,[-.13,.14,-.08][i],0);
      multiply(world,model,mvp);drawMesh(meshes[0],mvp,nodes[i].dataset.capabilityNode===selected?ink:surface);
      nodes[i].style.zIndex=String(i+1);
      multiply(vp,mvp,model);
      placeFace(nodes[i],model,.975,.56,.102);
    }
    root.dataset.renderer='webgl';
    if(moving)schedule();
  }
  function schedule(){if(!frame&&available&&visible&&!skipped&&!document.hidden)frame=requestAnimationFrame(draw);}
  function stop(){if(frame)cancelAnimationFrame(frame);frame=0;}
  new ResizeObserver(([entry])=>{width=entry.contentRect.width;height=entry.contentRect.height;pixelRatio=0;schedule();}).observe(scene);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visible?schedule():stop();}).observe(scene);
  root.addEventListener('contentvisibilityautostatechange',event=>{skipped=event.skipped;skipped?stop():schedule();});
  document.addEventListener('visibilitychange',()=>{document.hidden?stop():schedule();});
  reduce.addEventListener('change',schedule);
  window.addEventListener('resize',()=>{pixelRatio=0;schedule();},{passive:true});
  new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class','style']});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',theme);
  root.addEventListener('capabilitychange',schedule);
  root.addEventListener('capabilityreset',()=>{target[0]=-.06;target[1]=-.14;schedule();});
  scene.addEventListener('pointerdown',event=>{
    if(!available||event.button!==0||event.pointerType==='touch'||event.target.closest('button,a'))return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,rx:target[0],ry:target[1]};
    scene.setPointerCapture(event.pointerId);scene.classList.add('is-dragging');
  });
  scene.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    target[0]=Math.max(-.24,Math.min(.24,drag.rx+(event.clientY-drag.y)/650));
    target[1]=Math.max(-.38,Math.min(.38,drag.ry+(event.clientX-drag.x)/650));schedule();
  });
  function endDrag(event){if(drag?.id===event.pointerId){drag=null;scene.classList.remove('is-dragging');}}
  scene.addEventListener('pointerup',endDrag);scene.addEventListener('pointercancel',endDrag);scene.addEventListener('lostpointercapture',endDrag);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fallback();meshes=[];program=null;});
  canvas.addEventListener('webglcontextrestored',setup);
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',schedule);
  setup();
})();

// A perspective lens for the site, and a measured orthographic overview indoors.
// The fallback images and their interactive markers use these same camera matrices.
function houseView(T,mode,portrait=false) {
  const plot=mode==='plot', inside=mode==='inside'||mode==='cutaway'||plot, rear=mode==='garden';
  if(mode==='kitchen'){
    const camera=new T.PerspectiveCamera(54,2,.028,260);
    const position=(w,h,zoom,panX,panY,azimuth,elevation)=>{
      camera.position.set(-2.87+panX,1.43+panY,-1.03+Math.max(0,1.35-w/h)*.65);
      camera.rotation.set(-elevation,azimuth,0,'YXZ');
      camera.aspect=w/h;
      const span=Math.min(3.2,Math.max(1.86,3.8/camera.aspect))/zoom;
      camera.fov=Math.atan(span/3)*360/Math.PI;
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      return h/span;
    };
    return {camera,position,azimuth:.315,elevation:.297};
  }
  const camera=inside?new T.OrthographicCamera(-12,12,8,-8,.1,180):new T.PerspectiveCamera(32,2,.15,300);
  const position=(w,h,zoom,panX,panY,azimuth,elevation)=>{
    const ratio=w/h, distance=plot?65:inside?44:25;
    const c=Math.cos(elevation);
    const target=new T.Vector3(0,inside?1.1:2.20,plot?-9:0);
    camera.position.set(c*Math.sin(azimuth),Math.sin(elevation),c*Math.cos(azimuth)).multiplyScalar(distance).add(target);
    camera.lookAt(target);
    const shift = new T.Vector3(-panX,panY,0).applyQuaternion(camera.quaternion);
    if(!inside)shift.y=Math.max(.4-camera.position.y,shift.y);
    camera.position.add(shift);
    camera.updateMatrixWorld();
    const a=Math.abs(Math.sin(azimuth)),b=Math.abs(Math.cos(azimuth));
    const span=plot?Math.max(27*b+44*a+1,(Math.sin(elevation)*(27*a+44*b)+5*c+1)*ratio):
      mode==='inside'?Math.max(15.6,8.35*ratio):inside?Math.max(16.6,10.7*ratio):Math.max(23.4,10.0*ratio);
    const density=w*zoom/span;
    if(inside){
      camera.left=-w/2/density;camera.right=-camera.left;
      camera.top=h/2/density;camera.bottom=-camera.top;
    }else{
      camera.aspect=ratio;
      camera.fov=Math.atan(h/(2*density*distance))*360/Math.PI;
    }
    camera.updateProjectionMatrix();
    return density;
  };
  if(plot)return {camera,position,azimuth:portrait?.13:1.28,elevation:.78};
  if(mode==='inside')return {camera,position,azimuth:0,elevation:Math.PI/2};
  return {camera,position,azimuth:inside?.14:rear?Math.PI+.43:.53,elevation:inside?1.075:rear?.081:.084};
}

function modelViewer(canvas,onCamera,mode='outside') {
  const T=THREE;
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
  if(!gl)return null;
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setClearColor(0,0);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene();
  const house=createHouse(T,invalidate);
  const ceiling=new T.Mesh(new T.BoxGeometry(14.20,.10,7.3),new T.MeshLambertMaterial({color:0xfff9ec}));
  ceiling.position.y=2.65;
  scene.add(ceiling);
  const bounce=roomLighting(T,house,ceiling,invalidate);
  const shade=contactPass(T,renderer);
  const reflect=interiorReflections(T,scene,renderer);
  function shaded(model,camera,scale){
    reflect(camera,mode==='walk');
    shade(model,camera,scale);
  }
  const sky=new T.HemisphereLight(0xe4eeff,0xdaceb7,1.44);
  const taskLight=new T.PointLight(0xffdeb0,.48,1.38,1.7);
  taskLight.position.set(-4.12,1.61,-2.8);
  const daylight=new T.PointLight(0xdcecff,1.75,3.8,1.2);
  daylight.position.set(-3.06,1.7,-2.94);
  scene.add(taskLight,daylight);
  const accents=[];
  for(const [x,y,z,colour,intensity,reach] of [
    [-4.7,1.65,2.77,0xfff0cf,2.5,4.6],[.76,1.65,2.77,0xffefcd,2.1,4.7],[4.68,1.65,2.77,0xfff0d7,2.5,4.7],
    [3.98,1.8,-2.86,0xe0f3ff,1.55,3.2],[-1.28,2.22,.33,0xffddaa,.9,3.6],
    [.51,.76,.045,0xff9240,.27,1.8],[-5.66,2.18,-1.96,0xffdfa6,1.05,3.7],
    [-3.88,.94,.98,0xffd497,.26,1.7],[3.1,.94,.25,0xffd497,.19,1.42],
    [.28,2.28,-2.16,0xffe6ca,1.12,2.7],[-2.65,2.16,-1.85,0xffefda,1.05,2.8]
  ]){
    const light=new T.PointLight(colour,intensity,reach,1.75);
    light.position.set(x,y,z);accents.push(light);scene.add(light);
  }
  const sun=new T.DirectionalLight(0xffefd5,3.04);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:11,bottom:-11,near:.2,far:48});
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias=-.00015; sun.shadow.normalBias=.012;
  scene.add(sky,sun,house.site);

  // The sky and ground are projected on a single dome. Its flattened base blends
  // into the modelled grass outside the immediate garden, even when orbiting.
  let landscapeReady=false;
  const domeGeo=new T.SphereGeometry(114,160,100);
  domeGeo.scale(1,1,-1);
  const points=domeGeo.getAttribute('position'), point=new T.Vector3(), horizon=5;
  for(let i=0;i<points.count;i++){
    point.fromBufferAttribute(points,i);
    if(point.y>=0){points.setY(i,point.y*.71);continue;}
    const y=point.y,limit=-1.5*horizon;
    point.multiplyScalar(y<limit?-horizon/y:1-y*y/(3*limit*limit));
    point.toArray(points.array,3*i);
  }
  const heading=.175;
  const panorama=new T.TextureLoader().load(document.querySelector('#meadow').src,image=>{
    // A lower resolution environment keeps the prefiltered reflections light.
    const light=document.createElement('canvas');
    light.width=1024;light.height=512;
    light.getContext('2d').drawImage(image.image,0,0,1024,512);
    const env=new T.CanvasTexture(light);
    env.mapping=T.EquirectangularReflectionMapping;
    env.colorSpace=T.SRGBColorSpace;
    scene.environment=env;
    scene.environmentRotation.y=heading;
    scene.environmentIntensity=.68;
    landscapeReady=true;
    invalidate();
  });
  panorama.colorSpace=T.SRGBColorSpace;
  house.glass.uniforms.outdoors.value=panorama;
  house.glass.uniforms.yaw.value=heading;
  const dome=new T.Mesh(domeGeo,new T.MeshBasicMaterial({map:panorama,depthWrite:false, toneMapped:false}));
  dome.frustumCulled=false;dome.renderOrder=-15;dome.position.y=horizon-.177;dome.rotation.y=heading;
  house.yard.add(dome);

  let view,azimuth,elevation,zoom,panX,panY,width,height,density,frame,room='living';
  let settle, moving=false, fullQuality=1;
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const project=(x,y,z)=>{
    const p=new T.Vector3(x,y,z).project(view.camera);
    return [(1+p.x)*width/2,(1-p.y)*height/2];
  };
  function render(){
    frame=0;
    if(!canvas.clientWidth||!landscapeReady)return;
    const ratio=moving?Math.min(fullQuality,1,Math.sqrt(600000/(width*height))):fullQuality;
    if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
    density=view.position(width,height,zoom,panX,panY,azimuth,elevation);
    shaded(scene,view.camera,density);
    onCamera({azimuth,elevation,zoom,project,mode,camera:view.camera,location:view.roomName?.()});
  }
  function invalidate(){if(!frame)frame=requestAnimationFrame(render)}
  // Reduce fragment work while moving. The stationary view always returns
  // to the full-resolution render, including its contact shadows.
  function motion(){
    moving=true;
    clearTimeout(settle);
    settle=setTimeout(()=>{moving=false;invalidate()},240);
    invalidate();
  }
  function setShutters(closed){
    for(const leaf of house.shutters)leaf.visible=closed;
    daylight.visible=['kitchen','walk','cutaway','inside'].includes(mode)&&!closed;
    renderer.shadowMap.needsUpdate=true;
    invalidate();
  }
  function reset(newMode=mode,newRoom=room){
    clearTimeout(settle);moving=false;
    mode=newMode;room=newRoom;
    const walking=mode==='walk', kitchen=mode==='kitchen'||walking, inside=mode==='inside'||mode==='cutaway'||kitchen;
    const plot=mode==='plot';
    house.plot.visible=plot;
    house.grassMesh.visible=house.approach.visible=dome.visible=!plot;
    if(plot&&!house.plot.userData.planted){
      plantGarden(T,house.plot,true);
      house.plot.userData.planted=true;
    }
    house.roof.visible=!inside;
    house.interior.visible=inside;
    for(const group of house.south)group.visible=mode!=='cutaway';
    house.lowWall.visible=mode==='cutaway';
    house.headers.visible=mode!=='inside';
    house.overhead.visible=kitchen||mode==='cutaway';
    house.curtains.visible=!kitchen;
    house.walkTrim.visible=kitchen;
    ceiling.visible=kitchen;
    ceiling.castShadow=kitchen;
    taskLight.visible=kitchen;
    daylight.visible=inside&&!house.shutters[0].visible;
    for(const light of accents)light.visible=inside;
    house.yard.visible=!inside||kitchen;
    renderer.shadowMap.needsUpdate=true;
    bounce(kitchen?4.14:inside?2.9:0);
    scene.environmentIntensity=kitchen?.44:.68;
    sky.intensity=kitchen?.59:inside?.78:1.42;
    sun.intensity=kitchen?2.83:inside?1.44:3.23;
    Object.assign(sun.shadow,{bias:kitchen?-.000045:-.00015,normalBias:kitchen?.004:.012});
    sun.target.position.set(0,0,plot?-9:0);
    sun.target.updateMatrixWorld();
    Object.assign(sun.shadow.camera,plot?{left:-28,right:28,top:28,bottom:-28,far:95}:
      kitchen?{left:-8.4,right:8.4,top:5,bottom:-5,far:38}:{left:-14,right:14,top:11,bottom:-11,far:48});
    sun.shadow.camera.updateProjectionMatrix();
    sun.position.set(...(plot?[-22,34,8]:kitchen?[-6.3,6.2,17]:inside?[-4,29,6]:[-14.5,12,10.7]));
    view=walking?walkView(T,room):houseView(T,mode,canvas.clientWidth<canvas.clientHeight);
    azimuth=view.azimuth;
    elevation=view.elevation;
    zoom=1;panX=panY=0;
    invalidate();
  }
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    if (!width || !height)return;
    fullQuality=Math.min(2,Math.max(1.5,devicePixelRatio),2700/width,Math.sqrt(2400000/(width*height)));
    renderer.setPixelRatio(fullQuality);
    renderer.setSize(width,height,false);
    invalidate();
  }
  function magnify(ratio){
    zoom=clamp(zoom*ratio,['kitchen','walk'].includes(mode)?.82:.6,3.8);
    motion();
  }
  function orbit(dx,dy){
    if(mode==='walk'){
      // Positive camera yaw faces left. walkView applies pitch with a minus sign.
      azimuth-=dx*.004;
      elevation=clamp(elevation+dy*.004,-1.36,1.36);
    }else if(mode==='kitchen'){
      azimuth=clamp(azimuth+dx*.004,-1.04,1.33);
      elevation=clamp(elevation-dy*.004,-.55,1.12);
    }else{
      azimuth-=dx*.007;
      elevation=clamp(elevation+dy*.006,mode==='plot'?.2:['inside','cutaway'].includes(mode)?.035:-.062,Math.PI/2);
    }
    motion();
  }
  function pan(dx,dy){
    if(!density)return;
    if(mode==='walk'){orbit(dx,dy);return}
    if(mode==='kitchen'){
      panX=clamp(panX-dx/density,-1.23,1.32);panY=clamp(panY+dy/density,-.48,.63);
    }else{
      const limit=mode==='plot'?23:10;
      panX=clamp(panX+dx/density,-limit,limit); panY=clamp(panY+dy/density,-limit,limit);
    }
    motion();
  }
  const fingers=new Map();
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,e);
  };
  canvas.onpointermove=e=>{
    const old=fingers.get(e.pointerId);
    if(!old)return;
    const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY;
    if(fingers.size>1) {
      const other=[...fingers.values()].find(v=>v.pointerId!==e.pointerId);
      const dist=ev=>Math.hypot(ev.clientX-other.clientX,ev.clientY-other.clientY);
      if(dist(old)>1)magnify(dist(e)/dist(old));
      pan(dx/2,dy/2);
    }else if(e.buttons===2||e.shiftKey)pan(dx,dy);
    else orbit(dx,dy);
    fingers.set(e.pointerId,e);
  };
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>fingers.delete(e.pointerId);
  canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-clamp(e.deltaY,-150,150)*.0019))};
  canvas.ondblclick=()=>reset();
  canvas.onkeydown=e=>{
    if(mode==='walk')return;
    const commands={ArrowLeft:()=>orbit(30,0),ArrowRight:()=>orbit(-30,0),ArrowUp:()=>orbit(0,22),ArrowDown:()=>orbit(0,-22),
      '=':()=>magnify(1.2),'+':()=>magnify(1.2),'-':()=>magnify(1/1.2),'0':()=>reset()};
    if(commands[e.key]){e.preventDefault();commands[e.key]()}
  };
  new ResizeObserver(resize).observe(canvas);
  reset();resize();
  function move(forward,right,turn){
    if(mode!=='walk')return;
    azimuth+=turn;
    if(view.step(forward,right,azimuth)||turn)motion();
  }
  // Offline film rendering uses the same scene, lighting and contact shadows.
  function capture(camera,scale,time){
    cancelAnimationFrame(frame);
    frame=0;
    if(mode==='walk')house.animateFire(time);
    shaded(scene,camera,scale);
  }
  return {reset,magnify,resize,render,orbit,setShutters,move,capture};
}
// Contact shading from the visible surface depth. A small screen-space kernel
// keeps the ribs of the roof, window reveals and furniture grounded on orbit.
function contactPass(T,renderer){
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:4});
  const uniforms={
    surface:{value:target.texture},depth:{value:target.depthTexture},
    inverseProjection:{value:null},pixel:{value:new T.Vector2()},radius:{value:0}
  };
  const filter=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,blending:T.NoBlending,
    vertexShader:`
      varying vec2 coord;
      void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D surface,depth;
      uniform mat4 inverseProjection;
      uniform vec2 pixel;
      uniform float radius;
      vec3 viewPoint(vec2 position){
        vec4 p=inverseProjection*vec4(position*2.-1.,texture2D(depth,position).r*2.-1.,1.);
        return p.xyz/p.w;
      }
      void main(){
        vec4 base=texture2D(surface,coord);
        vec3 p=viewPoint(coord);
        float sum=0.;
        if(p.z > -90. && base.a>.9){
          vec3 a=viewPoint(coord+vec2(pixel.x,0.))-p;
          vec3 b=p-viewPoint(coord-vec2(pixel.x,0.));
          vec3 c=viewPoint(coord+vec2(0.,pixel.y))-p;
          vec3 d=p-viewPoint(coord-vec2(0.,pixel.y));
          vec3 norm=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
          float offset=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;
          vec2 dir=vec2(cos(offset),sin(offset));
          for(int i=0;i<16;i++){
            float r=(float(i)+1.)*.0625;
            vec3 delta=viewPoint(coord+dir*pixel*(1.2+radius*r*r))-p;
            float dist=length(delta);
            float contact=max(0.,dot(norm,delta)-.003)/max(.001,dist);
            sum+=contact*(1.-smoothstep(.06,.64,dist));
            dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
          }
        }
        base.rgb*=max(.36,1.-sum*.099);
        gl_FragColor=base;
        #include <colorspace_fragment>
        gl_FragColor.rgb*=gl_FragColor.a;
      }
    `
  });
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),filter));
  const size=new T.Vector2();
  let firstFrame=true;
  return (model,view,density)=>{
    renderer.getDrawingBufferSize(size);
    target.setSize(size.x,size.y);
    uniforms.pixel.value.set(1/size.x,1/size.y);
    uniforms.radius.value=Math.min(75,density*renderer.getPixelRatio()*.47);
    uniforms.inverseProjection.value=view.projectionMatrixInverse;
    renderer.setRenderTarget(target);
    renderer.render(model,view);
    renderer.setRenderTarget(null);
    renderer.render(scene,camera);
    // Some WebGL drivers present a transparent first composite. Repeat only
    // the screen pass before the preview disappears, leaving the model cached.
    if(firstFrame){
      firstFrame=false;
      renderer.render(scene,camera);
    }
  };
}
// The same rectangle packing runs in the offline baker and the WebGL viewer.
// Centred UVs and a two-pixel border keep neighbouring surfaces from bleeding.
function roomLighting(T,house,ceiling,invalidate){
  const patches=[],materials=[],triangles=[];
  const width=2048,height=1024,margin=2;
  const baking=!invalidate;
  const texture=baking?null:new T.Texture(document.getElementById('bounce'));
  if(texture){
    texture.flipY=false;
    texture.channel=1;
    texture.generateMipmaps=false;
    texture.minFilter=T.LinearFilter;
    texture.needsUpdate=true;
    texture.image.addEventListener('load',()=>{texture.needsUpdate=true;invalidate()},{once:true});
  }
  function collect(mesh){
    if(!mesh.isMesh||mesh.material.transparent||mesh.material.isMeshBasicMaterial||
        mesh.material.isShaderMaterial||mesh.material.userData.appliance)return;
    const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry;
    const world=geometry.getAttribute('position').clone().applyMatrix4(mesh.matrixWorld);
    if(baking)triangles.push(world.array);
    const uv=new T.BufferAttribute(new Float32Array(world.count*2),2);
    for(let i=0;i<world.count;i++)uv.setXY(i,2/width,2/height);
    let used=false;
    for(let i=0;i+5<world.count;i+=3){
      // Three's plane, box and rounded-box grids all use a,b,c / b,d,c.
      const point=k=>new T.Vector3().fromBufferAttribute(world,i+k);
      const a=point(0),b=point(1),c=point(2),d=point(4);
      const u=c.clone().sub(a),v=b.clone().sub(a);
      const w=u.length(),h=v.length();
      if(w<.075||h<.075||w*h<.024||b.distanceToSquared(point(3))>1e-8||
          c.distanceToSquared(point(5))>1e-8||d.distanceToSquared(b.clone().add(u))>1e-8)continue;
      const normal=new T.Vector3().crossVectors(v,u).normalize();
      const center=a.clone().lerp(d,.5);
      // Skip the exterior faces, wall tops and slab edges.
      if(center.y<.03||center.y>2.601||Math.abs(center.x)>6.82||Math.abs(center.z)>3.40||
          (center.y>2.59&&normal.y>0))continue;
      const nx=Math.max(3,Math.ceil(w*30)),ny=Math.max(3,Math.ceil(h*30));
      patches.push({nx,ny,a,u,v,normal,uv,i});
      used=true;
      i+=3;
    }
    if(used&&!baking){
      mesh.geometry=geometry;
      geometry.setAttribute('uv1',uv);
      mesh.material=mesh.material.clone();
      mesh.material.lightMap=texture;
      materials.push(mesh.material);
    }
  }
  house.site.updateMatrixWorld(true);ceiling.updateMatrixWorld();
  for(const root of [house.shell,house.interior,house.headers,house.overhead,ceiling]){
    root.traverseVisible(mesh=>{if(mesh!==house.lowWall&&mesh.parent!==house.lowWall)collect(mesh)});
  }
  patches.sort((a,b)=>b.ny-a.ny);
  let x=0,y=5,row=0;
  for(const p of patches){
    const {nx,ny,uv,i}=p;
    if(x+nx+2*margin>width){y+=row;x=0;row=0}
    p.x=x+margin;p.y=y+margin;
    if(p.y+ny+margin>height)throw Error('Interior light map is full');
    for(const [k,s,t] of [[0,0,0],[1,0,1],[2,1,0],[3,0,1],[4,1,1],[5,1,0]]){
      uv.setXY(i+k,(p.x+s*nx)/width,(p.y+t*ny)/height);
    }
    x+=nx+2*margin;row=Math.max(row,ny+2*margin);
  }
  if(baking){
    return {width,height,margin,triangles,patches:patches.map(({x,y,nx,ny,a,u,v,normal})=>
      [x,y,nx,ny,...a.toArray(),...u.toArray(),...v.toArray(),...normal.toArray()])};
  }
  return intensity=>{for(const m of materials)m.lightMapIntensity=intensity};
}

// Render a small off-axis view through each visible reflective surface. The
// mirrored eye and the four physical edges define the frustum, with its near
// plane at the glass so geometry behind the wall cannot enter the reflection.
function interiorReflections(T,scene,renderer){
  const virtual=new T.PerspectiveCamera();
  const panes=new T.Group();
  scene.add(panes);
  function add(x,y,z,w,h,angle,light,res){
    const target=new T.WebGLRenderTarget(res,Math.round(res*h/w));
    const surface=new T.MeshBasicMaterial({map:target.texture,color:light});
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),surface);
    mesh.position.set(x,y,z);mesh.rotation.y=angle;
    const normal=new T.Vector3(Math.sin(angle),0,Math.cos(angle));
    const along=new T.Vector3(normal.z,0,-normal.x);
    panes.add(mesh);
    return camera=>{
      const eye=camera.position;
      const offset=eye.clone().sub(mesh.position);
      const near=offset.dot(normal);
      // Test all corners, so a partially visible pane keeps reflecting even
      // when its centre has moved past the edge of the frame.
      const corners=[];
      for(const sign of [-1,1])for(const side of [-1,1]){
        const corner=mesh.position.clone().addScaledVector(along,sign*w/2);
        corner.y+=side*h/2;
        corners.push(corner.project(camera));
      }
      mesh.visible=near>.04&&offset.length()<5&&
        !['x','y','z'].some(axis=>corners.every(c=>c[axis]>1)||corners.every(c=>c[axis]<-1));
      if(!mesh.visible)return;
      const middle=offset.dot(along),top=-offset.y+h/2;
      virtual.position.copy(eye).addScaledVector(normal,-2*near);
      virtual.lookAt(virtual.position.clone().add(normal));
      virtual.near=near+.003;virtual.far=45;
      virtual.projectionMatrix.makePerspective(middle-w/2,middle+w/2,top,top-h,virtual.near,virtual.far);
      virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert();
      virtual.updateMatrixWorld();
      renderer.setRenderTarget(target);
      renderer.render(scene,virtual);
    };
  }
  const mirror=add(2.99,1.5,-3.102,.555,.724,0,0xeeeef1,384);
  const television=add(-.641,.96,1.82,1.153,.647,Math.PI/2,0x44484c,320);
  for(const mesh of panes.children){
    const map=mesh.material.map;
    map.repeat.x=-1;map.offset.x=1;
  }
  return (camera,active)=>{
    panes.visible=false;
    if(!active)return;
    mirror(camera);television(camera);
    panes.visible=true;
    renderer.setRenderTarget(null);
  };
}

// Metres, +X east, +Z south. Finished floor is zero. Geometry is batched once per material.
function createHouse(T, onTextureLoad) {
  const site = new T.Group(), roof = new T.Group(), shell = new T.Group(), interior = new T.Group();
  const headers=new T.Group(), overhead=new T.Group(), curtains=new T.Group(), shutters=[];
  const walkTrim=new T.Group();
  site.add(shell, roof, interior, headers, overhead, curtains,walkTrim);
  const frontTrim=new T.Group(), lowWall=new T.Group(), south=[frontTrim];
  interior.add(frontTrim,lowWall);
  let seed = 12676;
  const rand = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const {PI, sin, cos} = Math, pitch = PI / 6;
  const basic = options => new T.MeshBasicMaterial(options);
  const matte = (color, map = null) => new T.MeshLambertMaterial({color, map});
  const texture = (w, h, draw) => {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    draw(canvas.getContext('2d'), w, h);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  };
  function grain(ctx, w, h, strength) {
    const pixels = ctx.getImageData(0,0,w,h), data = pixels.data;
    for(let i=0; i<data.length; i+=4) {
      const noise = (rand() - .5) * strength;
      for(let j=0; j<3; j++) data[i+j] += noise;
    }
    ctx.putImageData(pixels,0,0);
  }
  function gradient(c, w, h, stops) {
    const g = c.createLinearGradient(0,0,0,h);
    stops.forEach(([s,v]) => g.addColorStop(s,v));
    c.fillStyle=g; c.fillRect(0,0,w,h);
  }
  function woodMap(n, lightness) {
    return texture(512,512,(c,w,h)=>{
      const step=w/n;
      for(let i=0;i<n;i++) {
        const v=lightness+rand()*12;
        c.fillStyle='hsl('+(26+rand()*5)+' 43% '+v+'%)';
        c.fillRect(i*step,0,step+1,h);
        for(let j=0;j<90;j++) {
          c.fillStyle=rand()<.4?'rgba(255,235,174,.07)':'rgba(55,23,9,.08)';
          c.fillRect((i+rand())*step, rand()*h, rand()*2, rand()*h);
        }
        c.fillStyle='rgba(52,30,15,.74)'; c.fillRect(i*step,0,step*.065,h);
        c.fillStyle='rgba(255,231,184,.62)'; c.fillRect(i*step+step*.065,0,step*.022,h);
      }
      grain(c,w,h,15);
    });
  }
  // Glass and fabric sit on different planes. Each pane reflects the actual sky.
  function curtainMap(i){
    return texture(768,512,(c,w,h)=>{
      gradient(c,w,h,[[0,'#1c1e1d'],[.46,'#3f3831'],[.82,'#282922'],[1,'#584838']]);
      for(let x=0;x<w;x++){
        const edge=x<(108+25*i)||x>w-(184-29*i);
        const fold=sin(x*.148+sin(x*.027)*2)*32+sin(x*.292)*9+sin(x*.73)*4+rand()*6;
        c.fillStyle=edge?'rgb('+(154+fold)+','+(142+fold)+','+(120+fold)+')':'rgba(210,186,149,'+(.065+fold/760)+')';
        c.fillRect(x,0,1,h);
      }
      gradient(c,w,h,[[0,'rgba(22,17,11,.58)'],[.3,'rgba(9,12,17,.005)'],[.83,'rgba(34,28,21,.14)'],[1,'rgba(20,14,9,.5)']]);
      grain(c,w,h,6);
    });
  }
  const metal=(color,roughness=.38,metalness=.5)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const plaster = matte('#fff9ec',texture(512,512,(c,w,h)=>{
    c.fillStyle='#fffcf7';c.fillRect(0,0,w,h);
    grain(c,w,h,18);
  }));
  const wood = matte(0xffffff,woodMap(9,43)), cedar=matte(0xffffff,woodMap(20,46));
  const decking = matte(0xffffff,woodMap(48,49));
  const trim = metal('#35383b'), bronze=metal('#232629',.29), zinc=metal('#555b5d',.25),
        offwhite=matte('#fff9ea'), clay=matte('#b87652'), sand=matte('#c4b8a5'),
        stone=matte('#d6cdbd'), pale=matte('#e4ded2'), darkStone=matte('#68645c'),
        textile=matte('#ddd3bb'), cushion=matte('#b3b09b'), walnut=matte('#9b6b46');
  const matteLeaf=matte("#637345"), matteSage=matte("#81896a");
  const battens = [42,45,47,50].map(v=>matte(0xffffff,woodMap(1,v)));
  const seam = metal('#50585b',.32);
  const sheet = metal('#ffffff',.55,.29);
  sheet.map = texture(512,512,(c,w,h)=>{
    gradient(c,w,h,[[0,'#383c40'],[.5,'#464a4d'],[1,'#404447']]); grain(c,w,h,12);
  });
  const matteBorder=metal('#a2aab3',.27,.68);
  const pv=metal('#ffffff',.145,.35);
  pv.map=texture(384,576,(c,w,h)=>{
    gradient(c,w,h,[[0,'#111a30'],[.56,'#18243a'],[1,'#24314b']]);
    for(let i=0;i<6;i++)for(let j=0;j<12;j++){
      c.strokeStyle='rgba(179,191,202,.50)'; c.lineWidth=1.6;
      c.beginPath(); c.roundRect(i*64+1,j*48+1,62,46,5); c.stroke();
      c.fillStyle='rgba(157,171,187,.36)';
      for(let k=1;k<7;k++)c.fillRect(i*64+k*9.15,j*48+1,.7,46);
    }
    c.fillStyle='#748192';c.fillRect(0,h/2,w,2);
  });
  const drapes=[0,1,2].map(i=>basic({map:curtainMap(i)}));
  // Reflect the panorama at each glass surface. The projected horizon follows
  // the head movement between the door, ground and the nearby tree canopy.
  const glass=new T.ShaderMaterial({
    uniforms:{outdoors:{value:null},yaw:{value:0}},transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 vWorld;
      varying vec3 vNormalView;
      void main(){
        vWorld=(modelMatrix*vec4(position,1.)).xyz;
        vNormalView=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
      }`,
    fragmentShader:`
      varying vec3 vWorld;
      varying vec3 vNormalView;
      uniform sampler2D outdoors;
      uniform float yaw;
      void main(){
        vec3 direction=normalize(vWorld-cameraPosition);
        vec3 face=normalize(vNormalView);
        vec3 op=reflect(direction,face);
        float y=(vWorld.y-1.42)*.067;
        vec2 uv=vec2(fract(.5+(atan(op.z,op.x)+yaw)*.15915494),clamp(.5+(asin(op.y)*.52+y+.086)*.31831,.04,.96));
        vec3 scenery=texture2D(outdoors,uv).rgb;
        float grazing=pow(1.-abs(dot(face,direction)),3.);
        vec3 light=scenery*vec3(.69,.84,.92)+vec3(.012,.017,.024);
        gl_FragColor=vec4(light,.42+.45*grazing);
        #include <colorspace_fragment>
      }`
  });
  const tileGrass=new T.TextureLoader().load(document.querySelector('#lawn').src,onTextureLoad);
  tileGrass.anisotropy=8; tileGrass.colorSpace=T.SRGBColorSpace;
  tileGrass.wrapS=tileGrass.wrapT=T.RepeatWrapping;
  tileGrass.repeat.set(28,28);
  const turf=matte(0xffffff,tileGrass);
  turf.vertexColors=true;
  const contact=basic({map:texture(512,512,(c,w,h)=>{
    c.shadowColor='#382714'; c.shadowBlur=15;
    c.fillStyle='#382714'; c.fillRect(23,23,w-46,h-46);
  }),transparent:true,opacity:.38,depthWrite:false});
  // Static batches retain separate roof and interior visibility.
  const batches = new Map(), unit = new T.BoxGeometry(1,1,1), plane = new T.PlaneGeometry(1,1);
  function put(group, geo, mat, x,y,z, width,height,depth, rx=0,ry=0,rz=0) {
    if (!batches.has(group)) batches.set(group,new Map());
    const batch = batches.get(group);
    if (!batch.has(mat)) batch.set(mat,[]);
    const obj = geo.clone();
    obj.scale(width,height,depth);
    if(rx) obj.rotateX(rx);
    if(ry) obj.rotateY(ry);
    if(rz) obj.rotateZ(rz);
    obj.translate(x,y,z);
    batch.get(mat).push(obj.index ? obj.toNonIndexed() : obj);
  }
  const box=(g,m,...a)=>put(g,unit,m,...a);
  const flat=(g,m,x,y,z,w,d)=>put(g,plane,m,x,y,z,w,d,1,-PI/2);
  const round=(g,m,x,y,z,r,h,top=r,rx=0)=>put(g,new T.CylinderGeometry(top,r,h,24),m,x,y,z,1,1,1,rx);
  const shade=(g,x,y,z,w,d)=>flat(g,contact,x,y,z,w*1.16,d*1.17);
  const baseShadow=contact.clone();
  baseShadow.opacity=.20;
  // ±0.00 is the top of the plinth. Recesses for rendered floor finishes
  // are illustrative. Lower both landscapes together, keeping sills fixed.
  const grade=-.300, landscapeGrade=-.16, landscapeOffset=grade-landscapeGrade;
  flat(interior,baseShadow,0,grade-.005,0,15.92,8.35);
  // Landscape plinth, front and rear paving.
  const yard=new T.Group(), approach=new T.Group(); site.add(yard);yard.add(approach);
  const lawn=new T.PlaneGeometry(72,72,110,110);
  const pos=lawn.attributes.position;
  const colors=[];
  for(let n=0;n<pos.count;n++){
    const x=pos.getX(n),z=pos.getY(n);
    const r=Math.hypot(x,z);
    const tone=.77+.06*sin(x*1.6-z*.5)+.07*sin(z*2.7+x*.7)+.09*sin(z*.44-x*.26)+.10*rand();
    const softness=Math.max(0,Math.min(1,(r-14+1.6*sin(x*.93)*cos(z*.78))/13));
    // Sink the edges into the projected meadow with irregular ground contours.
    pos.setZ(n,landscapeGrade-softness*.055);
    colors.push(tone*1.03,tone,tone*.94,1-softness);
  }
  turf.transparent=true;
  turf.depthWrite=true;
  lawn.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  const grassMesh=new T.Mesh(lawn,turf);
  grassMesh.rotation.x=-PI/2;grassMesh.receiveShadow=true;
  grassMesh.renderOrder=-5;
  yard.add(grassMesh);
  shade(yard,0,-.153,0,14.67,7.88);
  // The wall face starts at zero. The plinth extends just below the soil.
  box(shell,darkStone,0,grade/2,0,14.15,.06-grade,7.25);
  const paving=matte('#d1c9bb',texture(512,256,(c,w,h)=>{
    c.fillStyle='#faf9f5';c.fillRect(0,0,w,h);grain(c,w,h,26);
    c.strokeStyle='#c9c4b8';c.lineWidth=7;c.strokeRect(0,0,w,h);
    for(let i=0;i<1100;i++){
      c.fillStyle='rgba(87,78,59,.18)';c.fillRect(rand()*w,rand()*h,rand()*2.2,rand()*2);
    }
  }));
  shade(yard,3.025,-.152,4.62,7.27,1.93);
  // Local landscape coordinates. Two separate raised landings and one
  // intermediate step down to the paths. Keep the rear drain west of paving.
  const paver=(group,x,z,w,top)=>{
    const base=grade-.02;
    shade(group,x,-.15,z,w+.055,.59);
    box(group,paving,x,(base+top)/2-landscapeOffset,z,w,top-base,top>-.20 ? .585 : .565);
  };
  for(let i=0;i<16;i++){
    const frontZ=3.96+i*.59;
    paver(i>10?approach:yard,-1.53,frontZ,1.62,i<2?-.02:i===2?-.14:-.26);
    paver(yard,-.60,-frontZ,i<4?3.16:1.78,i<3?-.02:i===3?-.14:-.26);
  }
  box(yard,walnut,3.025,-.111,4.62,7.35,.098,1.9);
  flat(yard,decking,3.025,-.06,4.62,7.35,1.9);
  for(let i=0;i<4;i++){
    const x=[-.65,1.8,4.25,6.70][i];
    box(yard,walnut,x,-.107,4.64,.01,.095,1.87);
  }
  // Surface-mounted box and guides stay outside the wall insulation.
  // Only the moving slats and bottom rail change between the two states.
  const slat=metal('#a19e8e',.51,.18);
  const obscure=matte('#d0dede');
  function externalShutter(face,c,base,head,w){
    const height=head-base;
    box(face,trim,c,head+.09,.09,w+.10,.18,.18);
    box(face,zinc,c,head+.10,.181,w+.088,.145,.006);
    box(face,bronze,c,head+.008,.088,w+.04,.016,.136);
    for(const s of [-1,1]){
      box(face,trim,c+s*(w/2+.021),(head+base)/2,.028,.052,height,.056);
      box(face,bronze,c+s*(w/2-.009),(head+base)/2,.025,.01,height,.023);
    }
    const leaf=new T.Group();
    leaf.name='Insulated shutter';
    face.add(leaf);shutters.push(leaf);
    const pitch=(height-.049)/Math.round(height/.046);
    box(leaf,trim,c,(head+base)/2,.016,w,height,.011);
    for(let i=0;i<Math.round(height/.046);i++){
      box(leaf,slat,c,head-(i+.5)*pitch,.03,w-.012,pitch-.003,.016,.058);
    }
    box(leaf,trim,c,base+.025,.031,w,.05,.024);
    box(leaf,bronze,c,base,.028,w,.012,.021);
    leaf.visible=false;
  }
  // Facades local to each elevation. Outer reveal 120 mm to glass.
  function facade(length, x,z, angle, openings) {
    const face=new T.Group(); shell.add(face); face.position.set(x,0,z); face.rotation.y=angle;
    const lintel=new T.Group(), curtain=new T.Group();
    for(const g of [lintel,curtain]){g.position.copy(face.position);g.rotation.y=angle}
    headers.add(lintel); curtains.add(curtain);
    if(angle===0)south.push(face,lintel,curtain);
    const block=(mat,x,y,d,w,h,b)=>box(face,mat,x,y,d,w,h,b);
    const wall=(a,b,base,top)=>{if(b>a&&top>base)block(plaster,(a+b)/2,(base+top)/2,-.25,b-a,top-base,.5)};
    let cursor = -length/2;
    openings.forEach(([center,width,base,head,i])=>{
      const a=center-width/2,b=center+width/2,h=head-base,mid=(head+base)/2;
      wall(cursor,a,0,2.60); wall(a,b,0,base);
      box(lintel,plaster,center,(head+2.6)/2,-.25,width,2.6-head,.5);cursor=b;
      if(base===0) {
        block(bronze,center,mid,-.145,width,h,.143);
        block(wood,center,mid,-.065,width-.12,h-.12,.048);
        block(bronze,center+width*.29,1.12,-.044,.053,.68,.018);
        for(const y of [.89,1.35])block(zinc,center+width*.29,y,-.031,.03,.03,.04);
        block(wood,center,mid,-.218,width-.12,h-.12,.024);
        block(trim,center+width*.29,1.12,-.013,.028,.56,.052);
        block(bronze,center,0,-.04,width,.034,.29);
        if(angle===0){
          for(let side of [-1,1]){
            block(cedar,center+side*(width/2+.24),1.3,.022,.48,2.6,.044);
            block(bronze,center+side*(width/2+.25),1.68,.083,.086,.255,.11);
            block(offwhite,center+side*(width/2+.25),1.55,.083,.083,.012,.095);
          }
          block(wood,center,2.425,.022,width,.35,.044);
        }
      } else {
        if(angle!==0)externalShutter(face,center,base,head,width);
        if(i==='wc'){
          block(obscure,center,mid,-.147,width-.05,h-.05,.015);
          block(offwhite,center,base+.048,-.222,width-.03,.055,.064);
          block(zinc,center-.21,base+.06,-.264,.108,.022,.03);
        }else box(curtain,drapes[i],center,mid,-.409,width-.01,h-.01,.018);
        block(glass,center,mid,-.124,width-.055,h-.055,.008);
        // Drip edge, frame rebates and slender external glazing beads.
        block(zinc,center,base-.034,.102,width+.10,.055,.022);
        block(bronze,center,head-.027,-.03,width,.045,.099);
        for(const s of [-1,1]){
          block(zinc,center+s*(width-.155)/2,mid,-.073,.016,h-.145,.024);
          block(trim,center,mid+s*(h-.15)/2,-.068,width-.124,.016,.018);
        }
        for(const s of [-1,1]){
          block(bronze,center+s*(width-.085)/2,mid,-.111,.085,h,.135);
          block(bronze,center,mid+s*(h-.083)/2,-.111,width,.083,.135);
        }
        block(trim,center,base-.034,-.01,width+.08,.047,.225);
        const divisions=width>2 ? 3 : 1;
        for(let j=1;j<divisions;j++){
          block(bronze,a+width*j/divisions,mid,-.096,.061,h,.094);
          block(zinc,a+width*j/divisions-.026,mid,-.046,.009,h-.09,.009);
        }
      }
    });
    wall(cursor,length/2,0,2.60);
  }
  facade(14.20,0,3.65,0,[[-4.67,2.50,.45,2.25,0],[-1.535,.87,0,2.25],[.76,2.50,.45,2.25,1],[4.68,2.50,.45,2.25,2]]);
  facade(14.20,0,-3.65,PI,[[-3.98,1.12,1.20,2.25,2],[-.3,.94,0,2.25],[1.70,.94,0,2.25],[3.06,1.12,1.20,2.25,1]]);
  facade(6.30,7.1,0,PI/2,[[-1.46,1.12,.90,2.25,2],[2.47,.60,1.70,2.25,'wc']]);
  facade(6.30,-7.1,0,-PI/2,[[1.46,1.12,.90,2.25,0]]);
  // The cutaway slices the front wall at sill level so the occupied rooms
  // are visible without changing the full model or the measured floor plan.
  for(const [left,right] of [[-7.10,-1.97],[-1.10,7.10]]){
    box(lowWall,plaster,(left+right)/2,.225,3.40,right-left,.45,.50);
  }
  for(const x of [-4.67,.76,4.68]){
    box(lowWall,walnut,x,.463,3.28,2.5,.026,.32);
    box(lowWall,trim,x,.47,3.53,2.5,.04,.14);
    box(lowWall,zinc,x,.446,3.679,2.56,.022,.158);
  }
  box(lowWall,wood,-1.535,.023,3.40,.87,.046,.50);

  // Exterior lights at the two independent garden exits.
  for(const x of [-2.32,-.70]){
    box(shell,bronze,x,1.73,-3.718,.108,.27,.12);
    box(shell,pale,x,1.665,-3.722,.109,.068,.121);
  }

  // The outside soffit is 0.95 m beyond the south glass and 2.60 m above the floor.
  // Raise the roof above a separate shading soffit. At the outer face
  // this leaves ~161 mm over the nominal 478 mm ceiling assembly.
  const heelLift=.16, eave=3.65-.12+.95, ridge=2.60+heelLift+eave*Math.tan(pitch), halfSlope=eave/cos(pitch);
  box(roof,plaster,0,2.839,0,14.20,.478,7.3);
  for (const side of [-1,1]) {
    const rot = pitch*side;
    box(roof,wood,0,2.612,side*4.065,15.10,.024,.83);
    box(roof,trim,0,2.60+heelLift/2,side*(eave-.02),15.10,heelLift,.04);
    box(roof,bronze,0,2.599,side*4.35,15.07,.004,.046);
    for(const end of [-1,1]){
      // Close the verge between the fascia and sloping roof.
      for(let j=0;j<7;j++){
        const d=(j+.5)*.83/7, h=heelLift+d*Math.tan(pitch);
        box(roof,walnut,end*7.51,2.60+h/2,side*(eave-d),.075,h,.83/7);
      }
    }
    const slope=(mat,x,d,up,w,h,len)=>{
      box(roof,mat,x,ridge-d*sin(pitch)+up*cos(pitch),side*(d*cos(pitch)+up*sin(pitch)),w,h,len,rot);
    };
    slope(wood,0,halfSlope/2,.016,15.10,.032,halfSlope);
    slope(sheet,0,halfSlope/2,.102,15.13,.14,halfSlope);
    for(let a=-16;a<=16;a++) {
      slope(seam,a*.456,halfSlope/2,.204,.031,.072,halfSlope);
      slope(trim,a*.456+.018,halfSlope/2,.178,.018,.02,halfSlope);
    }
    for(const end of [-1,1]){
      slope(trim,end*7.565,halfSlope/2,.09,.078,.235,halfSlope+.045);
      slope(walnut,end*7.39,halfSlope/2,-.05,.08,.105,halfSlope-.08);
    }
    slope(trim,0,halfSlope-.015,.07,15.14,.167,.09);
    box(roof,zinc,0,2.674+heelLift,side*(eave+.068),15.18,.13,.115);
    box(roof,trim,0,2.73+heelLift,side*(eave+.132),15.20,.025,.02);
    for(const end of [-1,1]){
      const z=side*3.732, bend=2.245+heelLift;
      round(roof,trim,end*6.92,(bend+grade)/2,z,.052,bend-grade);
      round(roof,zinc,end*6.92,grade+.07,z,.077,.14);
      for(let n=0;n<3;n++) {
        box(roof,zinc,end*6.92,.17+n*.94,z,.132,.034,.144);
      }
      round(roof,trim,end*6.92,2.44+heelLift,side*4.143,.053,.97,.053,side*1.103);
    }
    // Vertical timber cladding follows each gable.
    for(let i=-26;i<=26;i++){
      const z=i*.1376, h=ridge-2.60-Math.abs(z)*Math.tan(pitch)+.008;
      box(roof,battens[Math.floor(rand()*4)],side*7.055,2.6+h/2,z,.135,h,.134);
    }
  }
  box(roof,trim,0,ridge+.19,0,15.21,.09,.275);
  for(let i=0;i<6;i++) for(let j=0;j<2;j++) {
    const x=(i-2.5)*1.17, d=halfSlope*.50+.42+(j-.5)*1.8;
    const panel=(m,up,w,h,l)=>box(roof,m,x,ridge-d*sin(pitch)+up*cos(pitch),d*cos(pitch)+up*sin(pitch),w,h,l,pitch);
    panel(bronze,.285,1.13,.083,1.76);
    panel(matteBorder,.332,1.129,.012,1.758);
    panel(pv,.342,1.094,.012,1.717);
  }
  // The stack runs continuously from the room collar through the cold attic.
  // The terminal height and listed penetration assembly need specialist design.
  const collar=2.60, stackTop=6.215+heelLift;
  box(roof,zinc,.19,(stackTop+collar)/2,-.72,.47,stackTop-collar,.48);
  box(roof,trim,.19,6.19+heelLift,-.72,.55,.105,.55);
  round(roof,bronze,.19,6.337+heelLift,-.72,.158,.205);
  round(roof,trim,.19,6.451+heelLift,-.72,.21,.044);
  // Chimney apron and metal flashing.
  box(roof,trim,.19,5.08+heelLift,-.72,.69,.096,.76,-pitch);
  box(roof,zinc,.19,5.18+heelLift,-.72,.53,.105,.62,-pitch);
  // Indicative vent zones on the north slope, matching the roof plan.
  // Reserve the offsets at the window, structure and attic air inlets.
  // Centre each flashing between two standing seams.
  for(const start of [3.224,10.064,12.800]){
    const x=start-7.10, z=-3.65+.64;
    const surface=ridge+z*Math.tan(pitch)+.172/cos(pitch);
    box(roof,trim,x,surface+.009,z,.31,.026,.39,-pitch);
    round(roof,zinc,x,surface+.062,z,.108,.13,.073);
    const ventTop=surface+.605;
    round(roof,trim,x,(ventTop+collar)/2,z,.059,ventTop-collar);
    round(roof,zinc,x,surface+.584,z,.076,.042);
    round(roof,trim,x,surface+.634,z,.093,.045,.065);
  }
  // Terrace seating, table and pots.
  const outdoorCloth=matte('#e6dfd0',texture(256,256,(c,w,h)=>{
    c.fillStyle='#f9efdd';c.fillRect(0,0,w,h);grain(c,w,h,35);
  }));
  const softBox=(x,y,z,w,h,d,angle=0)=>put(yard,new T.RoundedBoxGeometry(w,h,d,3,.046),outdoorCloth,x,y,z,1,1,1,0,0,angle);
  for(const s of [-1,1]){
    const x=2.84+s*.99;
    shade(yard,x,-.057,4.7,.86,.8);
    for(const a of [-1,1]) for(const b of [-1,1]){
      box(yard,trim,x+a*.32,.15,4.70+b*.32,.041,.42,.041);
    }
    for(const a of [-1,1])box(yard,walnut,x,.43,4.70+a*.365,.78,.062,.047);
    box(yard,walnut,x,.274,4.70,.78,.102,.744);
    softBox(x,.36,4.70,.71,.116,.68);
    softBox(x+s*.31,.57,4.7,.118,.41,.69,-s*.22);
    box(yard,walnut,x+s*.39,.51,4.7,.054,.52,.76,0,0,-s*.22);
  }
  round(yard,trim,2.84,.17,4.69,.13,.46,.075);
  round(yard,wood,2.84,.415,4.69,.403,.051);
  // Two stoneware cups on the terrace.
  for(const s of [-1,1]){
    const x=2.84+s*.17,z=4.69+s*.08;
    round(yard,offwhite,x,.49,z,.04,.096,.053);
    round(yard,walnut,x,.539,z,.046,.002);
    put(yard,new T.TorusGeometry(.025,.006,6,12),offwhite,x+s*.055,.493,z,1,1,1);
  }
  for(const x of [.02,6.17,-2.61]){
    const z=x<0?4.1:4.54;
    shade(yard,x,x<0?-.148:-.056,z,.48,.48);
    round(yard,clay,x,.122,z,.165,.49,.236);
    round(yard,clay,x,.35,z,.241,.045,.243);
    round(yard,darkStone,x,.37,z,.21,.012);
    for(let i=0;i<42;i++){
      const a=i/42*PI*2, r=rand()*.23;
      put(yard,new T.SphereGeometry(1,6,6),i%2?matteLeaf:matteSage,x+r*sin(a),.505+rand()*.17,z+r*cos(a),.047,.30,.034,r*5,a);
    }
  }

  seed=271405;
  // Interior dimensions use the same NW reference as the plan, in centimetres.
  const part=(x1,z1,x2,z2,m=offwhite,h=2.6,y=0)=>
    box(interior,m,(x1+x2)/200-7.1,y+h/2,(z1+z2)/200-3.65,(x2-x1)/100,h,(z2-z1)/100);
  // Honed stone. Low-contrast mineral bands break up the tile surface.
  const tile = metal('#ffffff',.59,.05);
  tile.map=texture(2640,1260,(c,w,h)=>{
    c.scale(2,2);
    w/=2;h/=2;
    c.fillStyle='#77736b'; c.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=60)for(let j=0;j<h;j+=60){
      c.fillStyle='hsl(28 5% '+(31+rand()*3.5)+'%)'; c.fillRect(i,j,59.5,59.5);
      c.save();c.beginPath();c.rect(i,j,59.5,59.5);c.clip();
      const seed=i*81+j*31;
      for(let k=0;k<75;k++){
        c.strokeStyle=k%3?'#ece7de06':'#0805060a';
        c.lineWidth=.24+.66*(1+sin(k*.7));
        const start=j+(k*34%85)-18;
        c.beginPath();c.moveTo(i,start);
        for(let x=0;x<=61;x+=2)c.lineTo(i+x,start+x*.24+sin(x*.15+seed+k)*1.6+sin(x*.73+k)*.45);
        c.stroke();
      }
      c.restore();
    }
    // Subtle contact shadows along the base of walls and fixed furniture.
    c.save(); c.translate(-50,-50);
    c.shadowBlur=18; c.shadowColor='rgba(25,17,14,.62)';
    c.strokeStyle='rgba(56,44,31,.52)'; c.lineWidth=7;
    c.strokeRect(48,48,1324,634);
    for(const [x,z,r,b] of [[234,50,248,150],[234,244,248,315],[600,50,612,199],
      [50,315,475,329],[598,315,864,329],[453,434,467,680],[608,457,622,680],
      [866,50,880,199],[977,375,991,680],[1084,196,1370,210],[1172,50,1186,84]])
      c.strokeRect(x+3,z+3,r-x-6,b-z-6);
    c.fillStyle='rgba(39,31,24,.34)';
    for(const [x,z,w,d] of [[81,57,120,65],[248,50,232,65],[660,199,204,130],[622,467,44,160],
      [1098,210,230,59],[1328,210,41,155],[882,52,84,85],[974,50,71,48],[1346,88,24,57],
      [879,446,95,193],[1014,192.5,60,55],[341,445,106,203],[996,425,212,160]]) c.fillRect(x,z,w,d);
    c.restore();grain(c,2*w,2*h,16);
  });
  flat(interior,tile,0,.033,0,13.2,6.30);
  for(const [x,z,x2,z2] of [[234,50,248,150],[234,244,248,315],
    [600,50,612,199],[866,50,880,199],[600,199,660,213],[864,199,880,213],
    [50,315,475,329],[598,315,660,329],[453,329,467,340],[453,434,467,680],[467,457,511,471],
    [598,457,608,471],[608,457,622,680],[1172,50,1186,84],[1172,178,1186,196],
    [1084,196,1370,210],[1084,210,1098,273],[970,259,1084,273],[977,273,991,281],
    [977,375,991,680],[864,259,876,273]])part(x,z,x2,z2);
  for(const [x,z,x2,z2] of [[234,150,248,244],[475,315,598,329],[453,340,467,434],
    [511,457,598,471],[1172,84,1186,178],[876,259,970,273],[977,281,991,375]])
    box(headers,offwhite,(x+x2)/200-7.1,2.4,(z+z2)/200-3.65,(x2-x)/100,.4,(z2-z)/100);
  // Interior pieces use centimetres in all three axes and the same NW reference.
  const furnish=(geometry,material,x,y,z,rx=0,ry=0,rz=0)=>
    put(interior,geometry,material,x/100-7.1,y/100,z/100-3.65,.01,.01,.01,rx,ry,rz);
  function piece(m,x,y,z,w,h,d,r=0,ry=0,rx=0,rz=0) {
    if(r) furnish(new T.RoundedBoxGeometry(w,h,d,1,r),m,x,y,z,rx,ry,rz);
    else box(interior,m,x/100-7.1,y/100,z/100-3.65,w/100,h/100,d/100,rx,ry,rz);
  }
  const cylinder=(m,x,y,z,r,h,top=r,n=12)=>
    furnish(new T.CylinderGeometry(top,r,h,n),m,x,y,z);
  function link(m,x,y,z,x2,y2,z2,r=1.5,top=r){
    const vector=new T.Vector3(x2-x,y2-y,z2-z);
    const geo=new T.CylinderGeometry(top,r,vector.length(),8);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),vector.normalize()));
    furnish(geo,m,(x+x2)/2,(y+y2)/2,(z+z2)/2);
  }
  function turned(m,x,y,z,profile,scaleX=1,scaleZ=1){
    const geo=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),20);
    furnish(geo.scale(scaleX,1,scaleZ),m,x,y,z);
  }
  const oak=metal('#fffcf6',.63,.02);
  oak.map=texture(512,512,(c,w,h)=>{
    c.fillStyle='#b88d65'; c.fillRect(0,0,w,h);
    for(let i=0;i<800;i++){
      const radius=i/8;
      c.strokeStyle=i%3?'#6c442621':'#ffe6b32e';
      c.lineWidth=.8+.42*cos(i*13.5);
      c.beginPath();
      for(let y=0;y<=h;y+=9){
        const x=172+3.7*radius+6*sin(radius*.2+y*.025)+sin(y*.036)*2;
        c.lineTo(x-180+41*Math.exp(-((y-292)**2)/17000)*sin(.045*radius),y);
      }
      c.stroke();
    }
    for(let i=0;i<800;i++){
      const x=rand()*w, y=rand()*h;
      c.strokeStyle=rand()<.5?'rgba(75,44,21,.14)':'rgba(255,235,180,.19)';
      c.lineWidth=.25+rand()*2; c.beginPath(); c.moveTo(x,y);
      c.quadraticCurveTo(x+rand()*12-6,y+70,x+rand()*5-2.5,y+rand()*260); c.stroke();
    }
    grain(c,w,h,11);
  });
  function weave(base,pattern){
    return matte(0xffffff,texture(384,384,(c,w,h)=>{
      c.fillStyle=base; c.fillRect(0,0,w,h);
      if(pattern)pattern(c,w,h);
      c.lineWidth=.8;
      for(let i=0;i<w;i+=3){
        c.strokeStyle='rgba(62,48,30,.12)'; c.beginPath(); c.moveTo(i,0); c.lineTo(i,h); c.stroke();
        c.strokeStyle='rgba(255,255,255,.15)'; c.beginPath(); c.moveTo(0,i); c.lineTo(w,i); c.stroke();
      }
      grain(c,w,h,21);
    }));
  }
  const cream=weave('#f2ece1'), moss=weave('#79856d'), linen=weave('#d4c2aa'), russet=weave('#b86744');
  const striped=weave('#e5d7bc',(c,w,h)=>{
    for(let i=0;i<w;i+=48){c.fillStyle='#846952';c.fillRect(i,0,9,h);c.fillRect(i+14,0,2,h);}
  });
  const copper=matte('#ad784b'), forest=matte('#355544');
  const porcelain=new T.MeshPhongMaterial({color:'#fffdf8',shininess:45,specular:'#555350'});
  const steel=metal('#c7cbc9',.23,.73);
  const oatRug=weave('#d8cbb1',(c,w,h)=>{
    for(const i of [9,15,23,29]){
      c.strokeStyle=i===15?'#b78562':'#958769'; c.lineWidth=i===15?6:1.75;
      c.strokeRect(i,i,w-2*i,h-2*i);
    }
    for(let x=64;x<w-32;x+=64)for(let y=64;y<h-32;y+=64){
      c.strokeStyle='#baa584'; c.beginPath(); c.moveTo(x,y-15); c.lineTo(x+12,y);
      c.lineTo(x,y+15); c.lineTo(x-12,y); c.closePath(); c.stroke();
      c.fillStyle='#aa8461'; c.fillRect(x-2,y-2,4,4);
    }
  });
  function runner(x,z,w,d){
    piece(oatRug,x,4.05,z,w,1.3,d);
    for(const end of [-1,1]) for(let i=0;i<22;i++)
      piece(textile,x+(i-10.5)*w/23,3.8,z+end*(d/2+1.9),w/42,.7,4.2+rand()*2);
  }
  function book(x,y,z,m,a=0,w=22,d=28){
    piece(m,x,y+1.55,z,w,3.1,d,.3,a);
    piece(pale,x,y+1.55,z,w+.14,2.4,d-.35,0,a);
  }
  // Pinch and loft a rounded textile shell, keeping a soft stitched edge.
  function pillow(m,x,y,z,w,h,d,ry=0,rx=0,rz=0){
    const geo=new T.SphereGeometry(1,36,22), pts=geo.attributes.position;
    const curve=(a,e)=>Math.sign(a)*Math.pow(Math.abs(a),e);
    for(let i=0;i<pts.count;i++){
      const a=curve(pts.getX(i),.48), b=curve(pts.getY(i),.77), f=curve(pts.getZ(i),.48);
      const pleat=.94+.055*sin(a*12+f*7)*Math.pow(Math.max(Math.abs(a),Math.abs(f)),5);
      const crease=.075*Math.cos(a*18+2*f)*Math.exp(-((Math.abs(f)-.93)**2)/.025);
      pts.setXYZ(i,a*w*.5,b*h*(pleat+crease)*.5,f*d*.5);
      geo.attributes.uv.setXY(i,.5+.48*a,.5+.48*f);
    }
    geo.computeVertexNormals(); furnish(geo,m,x,y,z,rx,ry,rz);
  }
  const plantColors=[forest,matteLeaf,matteSage].map(m=>{
    const leaf=m.clone(); leaf.side=T.DoubleSide;
    leaf.map=texture(128,192,(c,w,h)=>{
      const green=c.createLinearGradient(0,0,w,0);
      green.addColorStop(0,'#8e9b86');green.addColorStop(.51,'#f8ffe1');green.addColorStop(.54,'#ccd5b9');green.addColorStop(1,'#fdfbe6');
      c.fillStyle=green;c.fillRect(0,0,w,h);c.fillStyle='#faf9c34d';c.fillRect(62,0,3,h);
      c.strokeStyle='#ecefc538';c.lineWidth=1.2;
      for(let y=25;y<h+45;y+=22)for(const edge of [2,126]){
        c.beginPath();c.moveTo(64,y);c.quadraticCurveTo(edge,y-23,edge,y-55);c.stroke();
      }
    });
    return leaf;
  });
  function plant(x,y,z,size=1,pot=clay){
    const base=y+27*size;
    cylinder(pot,x,y+13*size,z,10.5*size,26*size,15*size,16);
    cylinder(pot,x,base-1.6*size,z,15.7*size,3.4*size,15.7*size,16);
    cylinder(darkStone,x,base+.25*size,z,14*size,.4*size,14*size,16);
    for(let i=0;i<15;i++){
      const a=i*2.4, r=(7+rand()*10)*size, h=(8+i*2.6+rand()*12)*size;
      const ex=x+sin(a)*r, ez=z+cos(a)*r;
      link(forest,x,base-2,z,ex,base+h,ez,.42*size,.24*size);
      const leaf=new T.PlaneGeometry(1,1,6,9), pts=leaf.attributes.position;
      const length=(17+rand()*13)*size, rise=i/15;
      for(let j=0;j<pts.count;j++){
        const v=pts.getY(j)+.5, u=pts.getX(j);
        pts.setXYZ(j,u*length*(.02+.53*sin(v*PI)),
          length*(.18*sin(v*PI)+v*(rise-.35)-.19*Math.abs(u)+.045*sin(19*v+i)*u),length*v*(1-.5*rise));
      }
      leaf.computeVertexNormals();
      furnish(leaf,plantColors[i%3],ex,base+h,ez,0,a);
    }
  }
  function faucet(x,y,z){
    cylinder(steel,x,y+10,z,1.7,20);
    link(steel,x,y+19,z,x,y+19,z+14,1.1);
    cylinder(steel,x,y+17.6,z+14,1.3,4);
    link(steel,x,y+12,z,x+5,y+15,z,.9);
  }
  // Framed landscape print, with linen mat and a recessed print surface.
  const print=matte(0xffffff,texture(384,512,(c,w,h)=>{
    c.fillStyle='#eee1ce'; c.fillRect(0,0,w,h);
    c.fillStyle='#bd643e'; c.beginPath(); c.arc(245,159,67,0,PI*2); c.fill();
    ['#c5b798','#8e996f','#44564b'].forEach((col,i)=>{
      c.fillStyle=col; c.beginPath(); c.moveTo(0,h);
      for(let x=0;x<=w;x++) c.lineTo(x,245+79*i+49*cos(i*4+x/70)+10*sin(x/15+i));
      c.lineTo(w,h); c.fill();
    });
    grain(c,w,h,19);
  }));
  function framed(x,y,z,w,h,angle=0){
    piece(walnut,x,y,z,w,h,3.5,0,angle);
    const layer=(m,d,W,H)=>put(interior,plane,m,(x+sin(angle)*d)/100-7.1,y/100,(z+cos(angle)*d)/100-3.65,W/100,H/100,1,0,angle);
    layer(pale,1.9,w-4,h-4); layer(print,2,w-15,h-15);
  }
  // The heater itself forms each room wall. The partitions stop at its jambs.
  // Above the cap, indicate independent closures to the ceiling so there is
  // no open path over the heater from the loading room or bathroom.
  for(const [x,z,x2,z2] of [[660,199,864,213],[660,213,674,329],[850,213,864,273]])
    box(headers,offwhite,(x+x2)/200-7.1,2.395,(z+z2)/200-3.65,(x2-x)/100,.41,(z2-z)/100);
  part(660.6,199,863.4,328.4,clay,2.12);
  piece(darkStone,762,9,264,204,15,130,1.2);
  piece(stone,762,215.5,264,204,7,130,1.6);
  piece(darkStone,762,210,264,204,3,130);
  const ceramic=['#b3704e','#a86144','#bb7450','#b56b4a'].map((colour,k)=>{
    const glaze=metal(colour,.45+.026*k,.03);
    glaze.map=texture(256,256,(c,w,h)=>{
      c.fillStyle='#fefbf5';c.fillRect(0,0,w,h);
      const pool=c.createRadialGradient(113,131,105,128,128,172);
      pool.addColorStop(0,'#80594400');pool.addColorStop(1,'#752f1f20');
      c.fillStyle=pool;c.fillRect(0,0,w,h);
      for(let i=0;i<1400;i++){
        c.fillStyle=i%3?'#5e381b22':'#fff4d666';
        c.fillRect(128+sin(i*11+k)*124,128+sin(i*31)*123,.85,1.3);
      }
    });
    glaze.bumpMap=glaze.map;glaze.bumpScale=.0008;
    return glaze;
  });
  for(let row=0;row<8;row++)for(let col=0;col<7;col++){
    const tile=ceramic[Math.floor(rand()*4)];
    if(col>=2&&col<=4&&row>=1&&row<=3)continue;
    piece(tile,684.75+25.4*col,28.5+24*row,327.1,25,23.6,3.8,.85);
  }
  // Continuous fired-clay casing around the corners, in the same courses as
  // the living face. The west and east surfaces finish at x=660 and 864 cm.
  for(let row=0;row<8;row++){
    const y=28.5+24*row;
    for(const [x,w] of [[666.025,11.65],[856.875,13.85]])
      piece(ceramic[row%4],x,y,327.1,w,23.6,3.8,.65);
    for(const [x,a,b,count] of [[661.9,213,315,4],[862.1,213,259,2],[862.1,273,325.2,2]]){
      const pitch=(b-a)/count;
      for(let col=0;col<count;col++)
        piece(ceramic[(row*3+col+Math.floor(row/3))%4],x,y,a+pitch*(col+.5),3.8,23.6,pitch-.4,.85);
    }
  }
  // Return the masonry to the edge of each adjoining wall.
  for(const [x,z,z2] of [[660,199,213],[660,315,325.2],[863.4,199,213],[863.4,259,273]])
    part(x,z,x+.6,z2,clay,1.92,.165);
  // Only the utility side has a loading door. The living pane is locked.
  // Recessed ceramic sight glass, iron reveal, recessed keyed latch and hinges.
  piece(trim,761,76.5,329,76,71.8,3.5,.75);
  piece(bronze,761,76.5,331,72.8,68.2,2,.9);
  piece(zinc,761,76.5,332.2,66.1,59.6,.7,.5);
  // Luminous, turbulent plumes rise behind a static bed of split logs.
  // Continuous noise keeps the fire coherent while the camera moves.
  const hearth=new T.ShaderMaterial({
    uniforms:{seconds:{value:1.75}},
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform float seconds;
      float hash(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
      }
      float turbulence(vec2 p){
        float n=0.,scale=.55;
        for(int i=0;i<5;i++){
          n+=scale*noise(p);
          p=mat2(1.77,-1.06,1.06,1.77)*p+4.71;
          scale*=.52;
        }
        return n;
      }
      vec3 plume(vec2 p,float t){
        vec2 q=vec2(p.x*6.,p.y*2.7-t*1.12);
        float bend=(noise(q*.76)-.5)*(.4+p.y);
        float flame=turbulence(q+vec2(bend*1.47,0.));
        float fuel=.47+.12*sin(p.x*26.+bend*5.)+.18*sin(p.x*13.+bend*3.);
        float v=flame+fuel*.39-.27-p.y*.52-1.11*abs(p.x-.51)*(.37+p.y);
        vec3 hot=vec3(1.,.092,.003)*smoothstep(-.075,.07,v);
        hot+=vec3(.34,.61,.038)*smoothstep(.055,.185,v);
        hot+=vec3(.22,.38,.48)*smoothstep(.16,.33,v);
        return hot*(1.-smoothstep(.76,1.,p.y));
      }
      vec3 logWood(vec3 base,vec2 p,vec2 centre,float slope,float length,float width){
        p-=centre;
        p.y-=slope*p.x;
        vec2 bark=vec2(p.x*17.,p.y*80.);
        float n=turbulence(bark);
        float edge=min(length-abs(p.x),width-abs(p.y))+.016*(n-.5);
        float coal=max(0.,.75-n)*.4+smoothstep(.61,.74,n)*.76;
        vec3 wood=vec3(.022,.008,.003)+coal*vec3(.85,.055,.002);
        wood+=vec3(.91,.18,.011)*exp(-abs(edge)*172.)*smoothstep(.21,.76,n);
        return mix(base,wood,smoothstep(-.003,.003,edge));
      }
      void main(){
        vec2 p=coord;
        vec3 fire=vec3(.017,.006,.003)+vec3(.5,.058,.004)*exp(-length((p-vec2(.5,.23))*3.6));
        fire+=plume(p,seconds);
        fire=logWood(fire,p,vec2(.44,.185),-.132,.336,.064);
        fire=logWood(fire,p,vec2(.55,.135),.21,.343,.06);
        fire=logWood(fire,p,vec2(.46,.057),-.04,.392,.057);
        fire+=plume(vec2(p.x+.04,p.y*2.1+.13),seconds*.82+5.)*.85;
        vec2 edge=min(p,1.-p);
        float shade=smoothstep(.0,.11,edge.x)*smoothstep(0.,.085,edge.y);
        gl_FragColor=vec4(fire*(.38+.62*shade),1.);
        #include <colorspace_fragment>
      }`
  });
  const animateFire=time=>{hearth.uniforms.seconds.value=time};
  put(interior,plane,hearth,.51,.765,-.317,.636,.57,1);
  piece(new T.MeshPhongMaterial({color:'#937663',transparent:true,opacity:.16,shininess:85}),761,76.5,333.4,64,57.4,.4);
  for(const yy of [54,99])cylinder(trim,725.7,yy,332.4,1.35,8);
  piece(zinc,795.6,76.5,332.2,2.1,2.1,.9,.24);
  piece(bronze,795.6,76.5,332.75,.48,1.2,.19);
  for(const cx of [696,794]){
    piece(trim,cx,31,197.7,20,21,3,.6);
    piece(zinc,cx,31,195.9,16,17,1.2,.55);
    piece(bronze,cx,31,195,5,1.5,.8);
  }
  piece(bronze,749.5,81,197,61,64,5,1.8);
  piece(zinc,749.5,81,194.6,55,58,1.5);
  piece(bronze,749.5,81,193.5,47,50,1.2);
  piece(steel,776,81,192.4,2.6,30,3,.6);
  for(const y of [59,103])cylinder(trim,720,y,194,2,9);
  piece(trim,749.5,32,197.6,43,20,3,.55);
  piece(zinc,749.5,32,195.9,39,16,1.2,.55);
  piece(steel,749.5,32,194.7,15,1.7,1.8,.4);
  cylinder(trim,729,239.5,293,17,41,17,24);
  cylinder(zinc,729,220.3,293,22,2.6,21,24);
  cylinder(bronze,729,223.5,293,18.3,4,18.3,24);
  cylinder(zinc,729,259.5,293,17.4,1.2,17.4,24);
  cylinder(bronze,729,260.2,293,15.2,.7,15.2,24);
  // Pantry with a chest freezer, timber shelving and direct access from the kitchen.
  part(81,57,201,122,zinc,.085);
  part(81,57,201,122,pale,.78,.085);
  part(81,57,201,122,trim,.025,.865);
  part(80,56,202,123,offwhite,.065,.89);
  part(130,121,152,125,zinc,.028,.91);
  for(let level=0;level<5;level++){
    part(51,135,82,308,wood,.036,.16+level*.42);
    part(82,280,228,308,wood,.036,.16+level*.42);
  }
  for(const z of [135,218,305])part(51,z,82,z+3,cedar,1.92);
  for(const x of [92,158,225])part(x,280,x+3,308,cedar,1.92);
  for(let i=0;i<5;i++)round(interior,i%2?clay:matteSage,-6.45,1.96,-2.14+i*.23,.082,.17);
  // Dry goods and baskets stay to one side of the freezer lid.
  for(let i=0;i<8;i++){
    const z=150+i*18,h=17+i%3*3;
    cylinder([cream,copper,matteSage][i%3],69,104+h/2,z,7,h,7,18);
    cylinder(walnut,69,105+h,z,7.1,2.4,7.1,18);
    piece(pale,76,105+h/2,z,.36,7,7);
    for(let n=0;n<3;n++)piece(walnut,76.2,107+h/2-n*1.3,z,.15,.47,4-n*.5);
  }
  for(const z of [155,193,253,289]){
    piece(linen,67,31,z,26,22,32,1.5);
    piece(walnut,80.3,36,z,.75,3,11,.3);
  }

  // Two equipment bays inside the heater room, with the original loading aisle between them.
  // Symbolic equipment and removable fronts. No battery location is assumed.
  part(613,76,618,193,stone,2.16);
  part(618,87,650,152,pale,1.04,.71);
  part(650,87,652,152,trim,.21,1.06);
  part(651,96,653,110,matteSage,.08,1.12);
  part(612,71,670,76,stone,2.25);
  part(666,76,670,198,zinc,2.25);
  part(808,62,864,190,stone,.09);
  // Back panel on the wet wall. Pumps pull out toward the aisle.
  part(864,62,866,190,matteSage,1.8,.50);
  part(815,69,856,122,pale,.74,.12);
  part(815,69,856,122,matteSage,.05,.86);
  round(interior,matteSage,1.28,.59,-2.13,.207,.96);
  round(interior,zinc,1.28,1.091,-2.13,.162,.042);
  for(let i=0;i<2;i++)round(interior,i?zinc:matteSage,1.20+i*.22,1.05,-3.09,.028,1.96);

  // East wet wall. The two brackets carry the cylinder independently of the
  // pump cabinet. The valves and underside face the clear loading aisle.
  const enamel=metal('#f2f1e9',.32,.08);
  // Removable appliances use live room lights and contact shadows, so their
  // positions can change without repacking the baked light map for the room.
  const washerBase=trim.clone();
  enamel.userData.appliance=washerBase.userData.appliance=true;
  const coldValve=matte('#3466a0'),hotValve=matte('#b3533c');
  for(const height of [163,218])piece(steel,862,height,97,8,7,30,.6);
  cylinder(enamel,836,192,97,25,89,25,48);
  cylinder(enamel,836,238,97,25,3,22,48);
  cylinder(steel,836,236.4,97,25.1,.55,25.1,48);
  cylinder(enamel,836,146,97,22,3,25,48);
  cylinder(trim,836,144,97,15.5,1,15.5,32);
  piece(trim,810.9,166,97,1.1,15,10,.5);
  link(steel,809.6,164,97,811,164,97,2.9);
  piece(basic({color:0x7dcca3}),810.2,170,97,.6,1.2,6);
  for(const [z,m] of [[90,coldValve],[104,hotValve]]){
    cylinder(steel,836,141,z,2,5);
    cylinder(copper,836,132,z,1.05,13);
    cylinder(m,836,132,z,1.9,3);
    piece(m,832.5,132,z,7,1.2,2);
    link(copper,836,126,z,863,126,z,1.05);
    link(steel,862,126,z,866,126,z,2.6);
  }

  // Under-counter appliance bays. Coordinates match the measured kitchen elevation.
  // West to east: buffer 20, cooking 60, prep 30, sink 60, dishwasher 62 cm.
  const stainless=metal('#c9cdca',.33,.49), obsidian=metal('#171c21',.145,.43);
  const applianceGlass=metal('#263641',.115,.52);
  const dialText=basic({color:'#e4eeea'});
  function dial(m,x,y,z,r,d){
    furnish(new T.CylinderGeometry(r,r,d,48),m,x,y,z,PI/2);
  }
  function display(x,y,z,digits,color,angle=0){
    const map=texture(256,80,c=>{
      c.fillStyle='#182227';c.fillRect(0,0,256,80);
      c.fillStyle=color;c.font='500 55px monospace';c.textAlign='center';c.fillText(digits,128,59);
    });
    furnish(plane.clone().scale(10,3.2,1),basic({map}),x,y,z,0,angle);
  }
  part(249,51,417,106,trim,.10,.03);
  for(const [x,w,count] of [[258,20,1],[343,30,3],[388,60,1]]){
    const sink=x===388;
    piece(walnut,x,sink?42:50,80,w-.12,sink?60:76,59);
    for(let j=0;j<count;j++){
      const h=76/count,y=12+h*(j+.5);
      piece(sink?matteSage:oak,x,y,111.7,w-.5,h-.55,2.7,.45);
      piece(bronze,x,y+h/2-5.3,114,w*.6,1.1,1.8,.5);
    }
  }
  // Slim veins and aggregate on the pale counter.
  const counter=metal('#f5eee4',.36,.018);
  counter.map=texture(512,512,(c,w,h)=>{
    c.fillStyle='#e6e2d9';c.fillRect(0,0,w,h);grain(c,w,h,13);
    for(let i=0;i<3200;i++){
      c.fillStyle=i%2?'#aba69644':'#fffef580';
      c.fillRect(rand()*w,rand()*h,rand()*4,rand()*3);
    }
  });
  for(const [x,z,x2,z2] of [[248,50,365,115],[411,50,480,115],[365,50,411,62],[365,103,411,115]])
    part(x,z,x2,z2,counter,.055,.88);
  for(const z of [62,103]){
    piece(steel,388,93.7,z,48,.5,2);
    piece(zinc,388,85.5,z,46,16,1);
  }
  for(const x of [365,411]){
    piece(steel,x,93.7,82.5,2,.5,41);
    piece(steel,x,85.5,82.5,1,16,41);
  }
  piece(matteBorder,388,77,82.5,46,2,41,1);
  cylinder(darkStone,393,78.2,83,3.1,.4);
  faucet(388,93.5,56);
  // Soap dispenser and a pair of capped oil bottles.
  cylinder(forest,421,100.2,62,3.4,13.4,3.4,28);
  cylinder(steel,421,107.8,62,1.5,2);
  link(steel,421,109,62,417.3,109,62,.42);
  for(const [x,z,h] of [[255,58,18],[264,59,16]]){
    turned(forest,x,93.5,z,[[0,0],[3.6,0],[3.8,1],[3.8,h-4],[1.6,h],[1.3,h+5]]);
    cylinder(copper,x,h+99,z,1.55,3);
  }
  // Four-zone induction hob and separate built-in electric oven.
  piece(obsidian,298,94,83,58,1,50,.48);
  for(const x of [284,312]) for(const z of [71,93]){
    cylinder(zinc,x,94.57,z,9.3,.12,9.3,36);
    cylinder(obsidian,x,94.66,z,8.95,.09,8.95,36);
  }
  for(let i=-2;i<=2;i++)piece(steel,298+4*i,94.64,105,1.3,.13,.55);
  cylinder(forest,284,101,71,8,12,9.5,24);
  cylinder(steel,284,107.3,71,9.8,1,8.6,24);
  cylinder(bronze,284,109.1,71,2.4,3);
  for(const dx of [-11,11])piece(bronze,284+dx,104,71,5,1.2,4);
  piece(oak,298,19,111.7,59.5,13.4,2.7,.38);
  piece(trim,298,56.5,81,59.9,61,61);
  piece(obsidian,298,56.5,112.3,59.5,60,2.6,.6);
  piece(steel,298,80.8,113.95,59.4,11,.9,.4);
  display(298,80.8,114.46,'18:42','#fbb579');
  for(const x of [277,319]){
    dial(trim,x,80.8,114.8,3.3,1.3);
    dial(steel,x,80.8,116,2.8,1.8);
    piece(bronze,x,82.3,117,.25,1.6,.18);
    piece(zinc,x,70,115,2,2,4);
  }
  piece(steel,298,70,117.5,50,2.8,2.5,1.15);
  piece(applianceGlass,298,47.5,113.8,47,30,.5,.24);
  for(let j=0;j<3;j++)piece(zinc,298,40+j*6,114.09,43,.34,.1);
  piece(zinc,298,28,114,59,1.5,1);
  // 60 cm under-counter dishwasher with a recessed pull and drop-down door.
  piece(trim,449,9,84,57,11.2,51);
  piece(stainless,449,51,85,59.8,73,56.5,.65);
  piece(steel,449,81,113.25,59.7,13,1.3,.42);
  piece(zinc,449,74.5,113.52,59.4,.32,.6);
  piece(zinc,449,69,113.25,30,5.6,.6,.28);
  piece(steel,449,71,113.75,29.3,.96,1.26,.42);
  dial(trim,425.5,81,114,2.1,.46);
  dial(stainless,425.5,81,114.3,1.76,.31);
  piece(obsidian,449,81,114,17,6.6,.54,.24);
  display(449,81,114.3,'1:45','#f0c98e');
  for(const x of [466,473]){
    piece(trim,x,81,114.2,4.2,1.35,.76,.35);
    dial(x===466?dialText:zinc,x,83,114,.33,.32);
  }
  // Glazed backsplash, wall-mounted hood and lit work area.
  const backsplash=['#a2bbad','#bac6b3','#9eafa2'].map(colour=>metal(colour,.26,.04));
  for(let i=0;i<23;i++)for(let j=0;j<(i<9?7:2);j++)
    piece(backsplash[(i+j*7+Math.floor(rand()*3))%3],253+10*i,100+13*j,50.61,9.8,12.76,1.1,.36);
  const above=(m,x,y,z,w,h,d)=>box(overhead,m,x/100-7.1,y/100,z/100-3.65,w/100,h/100,d/100);
  above(trim,298,204,67,34,73,28);
  above(bronze,298,167,73,70,6,43);
  above(zinc,298,165,73,70.3,.7,43.3);
  above(dialText,298,163.7,85,49,.3,2);
  for(let j=0;j<4;j++)above(steel,314+j*4,167.5,94.6,2,.5,.34);
  piece(oak,343,94.2,87,23,1.45,35,.65,.13);
  cylinder(cream,342,104,59,6,21,6);
  for(let i=0;i<3;i++)link(oak,342,112,59,336+6*i,124+i*2,56+i*3,1,1.7);
  plant(457,93.5,67,.53,offwhite);
  // Window reveals, skirting, internal pull and a hanging tea towel.
  piece(oak,404,120.8,34,113,2.2,38,.85);
  for(const x of [349,459])piece(offwhite,x,173,23,4,105,7);
  for(const y of [122,223])piece(offwhite,404,y,23,112,4,7);
  piece(steel,455,171,29,1.5,13,3,.6);
  piece(trim,499,105,26,4,17,2);
  piece(steel,504,105,29,12,1.5,2,.7);
  piece(oak,486,8,51,12,10,1.3);
  for(const [a,b] of [[50,150],[244,315]])piece(oak,248.9,8,(a+b)/2,1.7,10,b-a);
  piece(striped,394,62,115.6,17,39,1.5,.7);
  piece(striped,394,81,114.7,17,2,3.3,.8);

  function seat(x,z,angle){
    const place=(a,b)=>[x+a*cos(angle)+b*sin(angle),z+b*cos(angle)-a*sin(angle)];
    for(const a of [-1,1]) for(const b of [-1,1]){
      const [x0,z0]=place(a*19,b*20),[x1,z1]=place(a*15,b*16);
      link(oak,x0,3.3,z0,x1,44,z1,1.4,2.2);
    }
    piece(oak,x,45,z,43,4,43,2,angle);
    piece(linen,x,48,z,41,5,40,2.4,angle);
    for(const a of [-17,17]){
      const [x0,z0]=place(a,-18),[x1,z1]=place(a,-23);
      link(oak,x0,44,z0,x1,83,z1,1.55);
    }
    const [backX,backZ]=place(0,-22.5);
    piece(oak,backX,76,backZ,44,16,4,1.9,angle,-.12);
  }
  piece(oak,366,77,266,83,4,92,1.8);
  for(const x of [338,394])for(const z of [234,298])
    link(walnut,x+(x-366)*.22,3.3,z+(z-266)*.19,x,76,z,2.1,3.4);
  seat(304,265,PI/2); seat(428,266,-PI/2);
  for(const s of [-1,1]){
    const x=366+21*s;
    cylinder(linen,x,79.25,264,17,.4,17,20);
    turned(porcelain,x,79.5,264,[[0,0],[7,0],[13,1.6],[13,2.2],[8,1],[0,1]]);
    piece(cream,x,81.7,264,8,1.1,17,.5,.05*s);
    piece(steel,x,80,283,18,.7,1);
    cylinder(forest,x-6*s,83.5,238,3.8,9,4.2);
    cylinder(walnut,x-6*s,88.1,238,3.4,.15);
  }
  plant(365,79,301,.36,clay);

  // Bathroom and WC. A raised tray and a transparent screen leave the shower legible.
  const showerGlass=new T.MeshPhongMaterial({color:'#b8d7cf',transparent:true,opacity:.23,depthWrite:false,shininess:90});
  const bathTile=matte(0xffffff,texture(256,512,(c,w,h)=>{
    c.fillStyle='#deddd2';c.fillRect(0,0,w,h);
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      c.fillStyle='hsl(146 16% '+(51+rand()*12)+'%)';c.fillRect(i*32+1,j*64+1,30,62);
    }
    grain(c,w,h,9);
  }));
  piece(bathTile,924,116,50.6,86,220,1);
  piece(bathTile,880.6,116,94,1,220,86);
  piece(porcelain,924,7,94,84,8,84,2.4);
  piece(pale,924,11.1,94,76,.7,77,.3);
  cylinder(steel,925,11.6,76,4,.6);
  piece(showerGlass,967,102,94,1,188,85);
  for(const z of [52,136])piece(steel,967,102,z,1.8,189,1.9);
  piece(steel,967,197,94,2,2,86);
  link(steel,924,87,54,924,210,54,1.4);
  link(steel,924,210,54,924,210,85,1.5);
  cylinder(steel,924,208,85,11,3,11,20);
  link(steel,910,98,57,938,98,57,2.5);
  piece(oak,1009.5,55,74,71,55,48,1);
  for(const y of [41,68])piece(oak,1009.5,y,98,70,26,2);
  piece(pale,1009.5,84.5,74,72,5,50,1.4);
  turned(porcelain,1009,87,77,[[0,0],[12,0],[20,5],[21,11],[19,11],[17,6],[9,2],[0,2]]);
  cylinder(steel,1009,89.3,77,2.3,.45);
  faucet(1009,87,54);
  cylinder(forest,1037,94,65,4,14);
  piece(copper,1037,102,65,2.7,3.7,3);
  piece(copper,1037,104,67,2.7,1.5,6);
  piece(walnut,1009,150,52,61,78,3,1.5);
  piece(steel,1009,150,54,56,73,1.2);
  plant(981,87,61,.38,stone);
  link(steel,1102,100,191,1154,100,191,1.4);
  piece(striped,1128,79,188,34,45,3.5,1.4);
  // Bathroom front-loader on the existing low plinth. Space behind
  // and at the east side of the machine is reserved for accessible hoses.
  part(1004,179,1084,259,zinc,.085);
  piece(washerBase,1044,11.2,220,56,5.4,50,.7);
  piece(enamel,1044,53.2,220,60,80,55,1.1);
  piece(enamel,1044,87.2,192.4,59.7,11.8,1.2,.5);
  piece(steel,1044,81.2,192.2,59.5,.4,.7);
  piece(pale,1063,87.2,191.6,17,9,.6,.3);
  piece(zinc,1063,85.6,191.1,12,.9,.3);
  piece(obsidian,1026,88.2,191.6,17,5.6,.6,.28);
  display(1026,88.2,191.2,'0:45','#ace7ff',PI);
  for(let n=0;n<6;n++)dial(zinc,1019+2.7*n,83.7,191.5,.52,.33);
  dial(trim,1045,87.2,191.6,4.35,1.3);
  dial(enamel,1045,87.2,190.5,3.74,2.1);
  piece(steel,1045,89.4,189.3,.4,2.25,.25);
  for(let n=0;n<12;n++){
    const a=PI*n/6;
    dial(zinc,1045+5.25*sin(a),87.2+5.2*cos(a),191.6,.25,.35);
  }
  dial(steel,1044,50.2,192,23.2,2);
  dial(bronze,1044,50.2,191,21.8,3);
  dial(zinc,1044,50.2,189.5,18.3,2);
  dial(applianceGlass,1044,50.2,188.4,16.75,1);
  furnish(new T.TorusGeometry(21.85,.56,8,56),steel,1044,50.2,189);
  furnish(new T.TorusGeometry(15.7,.66,8,56),obsidian,1044,50.2,187.6);
  furnish(new T.SphereGeometry(1,36,24).scale(15,15,2.6),applianceGlass,1044,50.2,188.2);
  dial(steel,1024,20.2,192.4,4.7,.5);
  dial(enamel,1024,20.2,192,4.45,.52);
  // Side service point, above the casing so the shutoff stays in reach.
  piece(steel,1083,100,218,1.5,14,17,.6);
  link(steel,1078,101,214,1083,101,214,1.6);
  piece(coldValve,1077.5,101,214,1.6,2.6,7,.6);
  link(zinc,1079,99,214,1079,85,214,1);
  link(zinc,1079,85,214,1079,65,251,1);
  link(zinc,1079,65,251,1066,66,247,1);
  piece(porcelain,1359,43,117,20,80,47,4);
  piece(porcelain,1358,84,117,22,3,48,1.3);
  cylinder(steel,1358,85.8,117,3.5,.9);
  turned(porcelain,1328,3.4,117,[[0,0],[14,0],[12,13],[18,26],[19,39],[0,39]],1.37,1);
  piece(steel,1346,44,117,7,3,27,1.3);
  furnish(new T.CylinderGeometry(18.5,18.5,3.8,24).scale(1.34,1,1),porcelain,1326,46,117);
  part(1098,210,1328,267,oak,2.17); part(1328,210,1370,365,oak,2.17);
  for(let i=0;i<4;i++){
    piece(i%2?pale:stone,1126.75+57.5*i,110,268,57,212,2);
    piece(walnut,1126.75+57.5*i+(i%2?-23:23),101,270,2,68,2,.75);
  }
  // Beds have a curved, draped cover over the mattress. Local +Z points towards the foot.
  function bed(x,z,width,length,angle,duvet,throwMat){
    const place=(a,b)=>[x+a*cos(angle)+b*sin(angle),z+b*cos(angle)-a*sin(angle)];
    function frame(m,a,y,b,w,h,d,r=0){
      const [cx,cz]=place(a,b);
      piece(m,cx,y,cz,w,h,d,r,angle);
    }
    const [cx,cz]=place(0,length/2);
    shade(interior,cx/100-7.1,.035,cz/100-3.65,(angle?length:width)/100,(angle?width:length)/100);
    for(const a of [-1,1])for(const b of [14,length-14]){
      const [lx,lz]=place(a*(width/2-13),b);
      cylinder(walnut,lx,11,lz,3.8,16,5.3);
    }
    frame(oak,0,25.5,length/2,width,17,length,2.1);
    frame(oak,0,48,3,width+1,82,6,2.6);
    frame(linen,0,64,7,width-8,43,6,2.8);
    frame(cream,0,46,length/2+4,width-4,24,length-8,7.2);
    for(const a of width<120?[0]:[-width*.238,width*.238]){
      const [px,pz]=place(a,34);
      pillow(cream,px,67,pz,width<120?82:70,22,47,angle+(a>0?.046:-.04),.2);
      const [tx,tz]=place(a+3,52);
      pillow(a>0?striped:linen,tx,69,tz,width<120?56:64,17,34,angle+(a>0?-.035:.05),.15);
    }
    const drape=(m,start,end,lift,sweep)=>{
      const geo=new T.PlaneGeometry(1,1,52,40), p=geo.attributes.position;
      for(let i=0;i<p.count;i++){
        const u=p.getX(i)*2, v=.5-p.getY(i);
        const across=u*(width/2+19+lift*.28);
        const down=start+(end-start)*v+1.9*sin(u*6+v*1.6)+u*sweep;
        // A quarter-circle return at each edge, then a short vertical drop.
        const bend=(v,edge)=>v<edge?v:edge+9*sin(Math.min(PI/2,(v-edge)/9));
        const fall=(v,edge)=>{
          const a=Math.max(0,v-edge);
          return 9*(1-cos(Math.min(PI/2,a/9)))+Math.max(0,a-PI*4.5);
        };
        const edge=width/2-6+lift*.48;
        const side=fall(Math.abs(across),edge), foot=fall(down,length-7);
        const fold=1.3*sin(u*13+down*.026)+.7*sin(29*u-down*.071)+.62*sin(u*4+down*.19)
          +.22*sin(down*.51+u*12)+.26*sin(39*u+sin(down*.13));
        const gather=1.5*Math.exp(-70*(v-.055)**2);
        const y=65+lift+fold+gather-Math.max(side,foot)-Math.min(side,foot)*.36;
        p.setXYZ(i,Math.sign(u)*(bend(Math.abs(across),edge)+side*.042*fold),
          y,bend(down,length-7)+foot*.065*sin(17*u));
      }
      geo.computeVertexNormals();
      const cloth=m.clone(); cloth.side=T.DoubleSide;
      furnish(geo,cloth,x,0,z,0,angle);
    };
    drape(duvet,59,length+19,0,1.8);
    drape(cream,59,80,2.9,1.8);
    drape(throwMat,length-54,length-15,3.8,-3.6);
  }
  bed(393,445,106,203,0,moss,striped);
  bed(996,505,160,212,PI/2,linen,russet);
  runner(262,551,76,156); runner(1251,506,67,156);
  for(const [x,z] of [[1023.5,391.5],[1023.5,614.5],[313.5,467.5]]){
    piece(walnut,x,16,z,32,25,32);
    piece(oak,x,42,z,43,31,43,1.5);
    piece(oak,x,58,z,45,3,45,1.3);
    const side=x>500?1:0;
    piece(walnut,x+21.5*side,42,z+21.5*(1-side),side?2:43,28,side?43:2);
    piece(copper,x+23*side,42,z+23*(1-side),side?3:12,1.6,side?12:3);
    const lx=x-4,lz=z-4;
    cylinder(copper,lx,60.5,lz,9,2);
    cylinder(copper,lx,76,lz,1.2,30);
    cylinder(cream,lx,91,lz,16,19,10.5,20);
    cylinder(stone,lx,100.8,lz,9.7,.45,9.7,20);
    cylinder(porcelain,lx,101.2,lz,5,.55,5,16);
  }
  // Desk, reading lamp, notebook computer, books and a framed landscape.
  piece(oak,159.5,77,366,139,4,50,1.8);
  piece(oak,111,40,365,39,70,44,1.4);
  for(let i=0;i<3;i++){
    piece(pale,111,17+i*23,387,38,22,2);
    piece(walnut,111,23+i*23,388,10,1.8,1.6);
  }
  for(const z of [348,382])link(walnut,222,3.3,z,213,76,z,2.2,3.1);
  seat(165,403,PI);
  piece(zinc,163,79.8,372,38,1.5,25,.6);
  piece(trim,163,80.65,367,32,.4,12);
  for(let i=0;i<4;i++)piece(matteBorder,163,80.9,362+i*3,30,.2,.3);
  piece(matteBorder,163,80.7,379,11,.3,6);
  piece(bronze,163,91.8,356,38,24,1.8,.7,0,-.24);
  piece(matteBorder,163,92,357,35,21,.35,0,0,-.24);
  cylinder(forest,108,80.5,354,9,3);
  link(copper,108,81,354,108,116,354,1);
  link(copper,108,116,354,126,125,362,1);
  cylinder(forest,126,120,362,8,11,3.8,16);
  book(203,79,373,russet,-.1,17,24);
  book(203,82.1,373,forest,.07,17,22);
  plant(215,79,352,.38,stone);
  plant(99,3.4,433,1.14,clay);
  plant(1314,3.4,419,1.25,stone);
  framed(162,164,331,81,91);
  framed(993,158,505,89,82,PI/2);

  // Lounge. Leave a strip of the south floor clear for winter sun.
  runner(796,539,197,158);
  piece(walnut,646,27,547,39,43,152);
  piece(oak,646,38,547,44,36,160,1);
  for(let i=0;i<3;i++)piece(i===1?walnut:oak,668.4,38,494+53*i,2,34,52,.8);
  for(let i=0;i<12;i++)piece(oak,670,38,524+i*4.2,1.7,33,1.65);
  piece(bronze,643,96,547,4,69,120,1.4);
  piece(metal('#171b21',.34,.1),645.3,96,547,.7,65,116);
  for(const z of [513,581])piece(bronze,645,59,z,24,6,3);
  plant(650,56,477,.43,clay);
  book(646,56,616,forest,.05,25,14);
  for(const x of [886,964]) for(const z of [452,632])cylinder(walnut,x,10,z,2.6,13,3.5);
  piece(moss,925,23,542,101,21,201,6);
  piece(moss,961,54,542,22,70,200,9);
  for(const z of [450,634])piece(moss,922,44,z,95,52,16,6);
  for(const z of [500,585]){
    piece(moss,917,41,z,84,21,84.5,8);
    piece(moss,947,70,z,25,48,85,11,0,0,-.17);
  }
  pillow(russet,919,69,487,46,16,47,.07,.07,1.05);
  pillow(striped,906,65,496,40,14,39,-.18,.03,.87);
  pillow(cream,918,70,596,45,16,46,-.08,-.08,1.1);
  plant(932,3.4,407,.79,clay);
  framed(975,153,548,86,88,-PI/2);
  // Piping follows the rounded front edges of the upholstered seat pads.
  const piping=matte('#67745a');
  for(const z of [500,585])for(const y of [35.5,46.8]){
    link(piping,875.7,y,z-34,875.7,y,z+34,.31);
    for(const s of [-1,1]){
      link(piping,883,y,z+s*41.7,930,y,z+s*41.7,.31);
      for(let i=0;i<8;i++){
        const point=j=>[883-7.3*cos(j*PI/16),y,z+s*(34+7.7*sin(j*PI/16))];
        link(piping,...point(i),...point(i+1),.31);
      }
    }
  }
  // Splayed legs sit on the rug. A turned lip under the table edge catches light.
  for(const x of [746,798]) for(const z of [504,578])
    link(walnut,x+(x-772)*.18,4.6,z+(z-541)*.13,x,39,z,1.9,3.6);
  piece(walnut,772,39,541,72,3,98,1.4);
  piece(oak,772,42,541,79,4,105,1.9);
  book(758,44,519,forest,-.11,25,32);
  book(757,47.1,519,cream,.08,23,29);
  cylinder(copper,791,44.5,523,6.6,1);
  cylinder(porcelain,791,49,523,3.6,8.5,5);
  cylinder(walnut,791,53.35,523,4.2,.3);
  furnish(new T.TorusGeometry(2.65,.58,9,24),porcelain,795.8,49,523);
  for(const side of [-1,1])furnish(new T.TorusGeometry(2.5,.57,9,24),forest,366+19*side,83.5,238);
  turned(clay,783,44,568,[[0,0],[6,0],[9,9],[7,15],[3,18],[3.5,22],[2.5,22],[2.4,18]]);
  for(let i=0;i<5;i++){
    const a=2.4*i;
    const x=783+sin(a)*10, z=568+cos(a)*10;
    link(forest,783,65,568,x,81+i*2,z,.33,.2);
    furnish(new T.SphereGeometry(1,6,4).scale(2.4,6,1.7),matteSage,x,83+i*2,z,.7,a);
  }
  // Low shoe bench inside the entry, away from both door swings.
  piece(oak,484,43,599,28,4,88,1.6);
  piece(linen,484,48,599,28,7,87,3.3);
  for(const z of [560,638])piece(oak,484,23,z,24,39,3);
  piece(oak,484,15,599,24,3,81);
  piece(oak,469,165,600,3.8,13,72,1.5);
  for(const z of [574,591,608,625]){
    link(bronze,470.5,164,z,476,166,z,1.15);
    link(bronze,476,166,z,478.5,170,z,1.1);
  }
  pillow(moss,481,66,605,21,28,44,.03,0,-.36);
  // Small wall accessories keep the privacy window and its control unobstructed.
  piece(oak,1359,111,118,22,3,55,1);
  plant(1357,112.5,131,.41,stone);
  link(bronze,1316,78,50,1316,78,63,1.3);
  link(bronze,1316,78,63,1297,78,63,1);
  furnish(new T.CylinderGeometry(6.7,6.7,11,30),offwhite,1306,78,63,0,0,PI/2);
  interiorFinishes({T,interior,overhead,walkTrim,frontTrim,put,piece,furnish,cylinder,link,box,oak,steel,offwhite,bronze,trim,matte,walnut,porcelain,cream,forest,linen,copper});
  const plot=plotModel({T,site,box,put,round,shade,matte,wood,walnut,trim,zinc,stone,turf,texture,grain});
  for(const [group,materials] of batches){
    for(const [m,meshes] of materials){
      const mesh=new T.Mesh(T.mergeGeometries(meshes),m);
      mesh.castShadow=!m.transparent&&group!==walkTrim;
      mesh.receiveShadow=!m.transparent;
      group.add(mesh);
    }
  }
  yard.position.y=plot.position.y=landscapeOffset;
  plantGarden(T,yard);
  return {site,shell,roof,interior,animateFire,yard,plot,grassMesh,approach,glass,headers,curtains,shutters,overhead,walkTrim,lowWall,south};
}

// Plan coordinates in centimetres from the north-west corner, matching house.js.
// For wall details u runs along the wall and d points into the room.
function interiorFinishes({T,interior,overhead,walkTrim,frontTrim,put,piece,furnish,cylinder,link,box,oak,steel,offwhite,bronze,trim,matte,walnut,porcelain,cream,forest,linen,copper}) {
  const floor=3.3, paint=matte('#e7e2d7'), gasket=matte('#494841');
  const sides=[-1,1];
  function wall(axis,edge,sign=1) {
    const vertical=axis==='z',south=!vertical&&edge===680;
    const point=(u,d)=>vertical?[edge+sign*d,u]:[u,edge+sign*d];
    function block(m,u,y,d,w,h,b,group=interior){
      const [x,z]=point(u,d);
      box(south?frontTrim:group,m,x/100-7.1,y/100,z/100-3.65,(vertical?b:w)/100,h/100,(vertical?w:b)/100);
    }
    function stud(m,u,y,d,length,r){
      const [x,z]=point(u,d),[x2,z2]=point(u,d+length);
      if(south)box(frontTrim,m,x/100-7.1,y/100,(z+z2)/200-3.65,r/50,r/50,length/100);
      else link(m,x,y,z,x2,y,z2,r);
    }
    return {block,stud};
  }

  // Stop the low skirting at casings, built-ins and wet-room tiles.
  // The wall by the kitchen counter has its own existing skirting.
  function skirt(axis,side,runs,material=oak){
    for(const [edge,a,b] of runs){
      const {block}=wall(axis,edge,side);
      block(material,(a+b)/2,8.15,.78,b-a,9.7,1.56);
    }
  }
  skirt('x',1,[[50,50,234],[50,591,600],[329,50,453],[329,467,471],
    [471,467,507],[471,602,608],[273,864,872],[273,974,977]]);
  skirt('x',-1,[[315,50,234],[315,248,471],[457,467,507],[457,602,608],
    [680,50,453],[680,467,509],[680,604,608],[680,622,977],[680,991,1370]]);
  skirt('z',1,[[50,50,134],[50,329,680],[467,329,336],[467,438,457],[467,471,680],
    [622,457,680],[991,273,277],[991,379,680]]);
  skirt('z',-1,[[234,50,146],[234,248,315],[453,329,336],[453,438,680],
    [600,50,213],[608,471,680],[977,273,277],[977,379,680],[1370,365,680]]);
  skirt('x',1,[[50,968,1172],[50,1186,1370],[50,612,689],[50,791,866]],paint);
  skirt('x',1,[[329,602,660]],porcelain);
  skirt('x',-1,[[315,602,660]],porcelain);
  skirt('x',-1,[[196,1084,1172],[196,1186,1370],[259,864,872],[259,974,1004]],paint);
  skirt('z',1,[[880,138,213],[1186,50,80],[1186,182,196]],paint);
  skirt('z',-1,[[1172,50,80],[1172,182,196],[1370,50,93],[1370,141,196]],paint);

  // The plan shows six hinged openings plus the kitchen slider. Leave the
  // passage clear. Heads and tracks disappear along with the cut-plane lintels.
  function jamb(axis,edge,a,b,hinge,room,frame=oak) {
    const {block}=wall(axis,edge),top=220,h=top-floor,mid=floor+h/2;
    for(const side of sides){
      const end=side<0?a:b;
      block(frame,end-side*.82,mid,0,1.64,h,14.2);
      for(const face of sides)
        block(frame,end+side*1.35,mid,face*7.84,5.25,h,1.52);
      if(!hinge)continue;
      block(frame===oak?walnut:steel,end-side*2.08,mid,-room*1.8,.9,h,2.4);
      if(side===hinge){
        for(const y of [26,107,196]){
          block(steel,end-side*1.85,y,room*4.55,.5,8,5.1);
          const x=axis==='x'?end-side*1.95:edge+room*7.3;
          const z=axis==='x'?edge+room*7.3:end-side*1.95;
          cylinder(steel,x,y,z,.62,8);
        }
      }else{
        block(steel,end-side*1.82,106,room*2.6,.4,12,4.7);
        block(gasket,end-side*2.06,107,room*2.65,.14,3.8,1.6);
      }
    }
    block(frame,(a+b)/2,219,0,b-a-3.28,2,14.2,overhead);
    for(const face of sides)
      block(frame,(a+b)/2,221.96,face*7.84,b-a+8,3.92,1.52,overhead);
    if(!hinge)for(const d of [-3,3])block(trim,(a+b)/2,217.45,d,b-a-3.3,1.1,2.2,overhead);
  }
  jamb('z',241,150,244,1,-1);   // pantry
  jamb('x',322,475,598,0,0);    // kitchen
  jamb('z',460,340,434,1,-1);   // west bedroom
  jamb('x',464,511,598,1,1);    // entrance hall
  jamb('z',1179,84,178,1,1);    // WC
  jamb('x',266,876,970,1,-1,steel); // bathroom jamb next to the heater
  jamb('z',984,281,375,-1,1);   // east bedroom

  // The heater warms the living room. Only room air crosses these two
  // door assemblies. The transom faces leave with the lintels in plan view.
  const grilleBack=matte('#343932'), slat=matte('#d5d4cb');
  function transferFace(axis,edge,side,u,y,group) {
    const {block}=wall(axis,edge,side);
    const strip=(material,offset,w,h,d,b)=>block(material,u,y+offset,d,w,h,b,group);
    strip(gasket,0,60.6,16.6,.24,.48);
    strip(paint,0,60,16,.55,.72);
    strip(grilleBack,0,56.5,13.3,.96,.16);
    for(let i=-3;i<=3;i++)strip(slat,i*1.82,56.3,.59,1.21,.66);
    for(const pos of [-28.9,28.9])block(steel,u+pos,y,1.02,.52,.52,.2,group);
  }
  // Open leaves match the plan swings. The low transfer is in the leaf
  // so furniture on the two bedroom walls cannot cover a fixed return.
  for(const [x,z,cx,cz,hand] of [[460,387,412,431,-1],[984,328,1030,284,1]]){
    const leaf=wall('x',cz);
    leaf.block(oak,cx,111,0,91,213,4.4);
    for(const side of sides){
      transferFace('z',x+side*7,side,z,floor+240,overhead);
      transferFace('x',cz+side*2.2,side,cx,floor+30,interior);
      leaf.block(steel,cx+hand*37,106,side*2.65,4.7,6,.9);
      leaf.block(bronze,cx+hand*37,106,side*5,1.9,1.9,4.4);
      leaf.block(bronze,cx+hand*32,106,side*7,12,1.7,1.9);
    }
  }

  // Exterior door leaves are already fitted in the shell. Their inside faces
  // are 27 cm back from the plaster, with the kitchen lever already modelled.
  function exteriorDoor(edge,sign,a,b,kitchen=false) {
    const {block,stud}=wall('x',edge,sign);
    const mid=(225+floor)/2,w=b-a;
    for(const end of [a,b]){
      const s=end===a?-1:1;
      block(oak,end+s*1.45,mid,.85,5.2,225-floor,1.7);
      block(woodEdge,end-s*1.1,mid,-11.5,2.2,225-floor,23);
      block(bronze,end-s*2.6,mid,-24,5.2,225-floor,4.7);
    }
    block(oak,(a+b)/2,227,.85,w+8.1,4,1.7,overhead);
    block(woodEdge,(a+b)/2,223.9,-11.5,w-4.4,2.2,23,overhead);
    block(bronze,(a+b)/2,222.4,-24,w-10.4,5.2,4.7,overhead);
    block(steel,(a+b)/2,floor+.25,-14,w-4.4,.5,28);
    if(kitchen)return;
    const u=a+11;
    block(trim,u,105,-26.4,4.5,17,1.4);
    stud(steel,u,108,-25.8,4.5,1.05);
    block(steel,u+5,108,-21.5,12,1.55,2.1);
    stud(steel,u,100,-25.8,1.4,1.48);
    block(trim,u,100,-24.25,.4,1.4,.36);
  }
  const woodEdge=matte('#cba983');
  exteriorDoor(680,-1,513,600);
  exteriorDoor(50,1,493,587,true);
  exteriorDoor(50,1,693,787);

  // Sills return to the glass rebate. Split the broad southern sashes at the
  // same mullions as the outer frame. Keep the high WC tilt handle exposed.
  function windowTrim(axis,edge,sign,c,w,base,wet=false) {
    const {block,stud}=wall(axis,edge,sign);
    const top=225,h=top-base,mid=base+h/2,wc=w===60;
    block(wet?porcelain:oak,c,base+1.15,-14.5,w+5,2.3,36);
    for(const s of sides){
      const u=c+s*(w/2-2.7);
      block(paint,u,mid,-29,5.4,h,6.6);
      block(gasket,u-s*3,mid,-31,.8,h-12,1.4);
      block(paint,c+s*(w/2+.5),mid+1,.65,3,h-2,1.3);
    }
    block(paint,c,222.1,-29,w-10.8,5.8,6.6,overhead);
    block(gasket,c,218.9,-31,w-11,.8,1.4,overhead);
    block(paint,c,226,.65,w+4,2,1.3,overhead);
    if(!wc){
      block(paint,c,base+5,-29,w-10.8,5.4,6.6);
      block(gasket,c,base+8,-31,w-11,.8,1.4);
    }
    if(w>200){
      for(const s of sides)block(paint,c+s*w/6,mid,-30,5.6,h-13,6.2);
    }
    if(wc){
      // Low remote actuator beside the cistern for the high tilt window.
      block(paint,77,122,1.4,6,18,2.8);
      block(steel,77,122,3.35,3.7,13,1.2);
      block(trim,77,122,4.25,4.6,1.1,.8);
    }else{
      const handle=c+w/2-3, y=Math.max(110,base+39);
      block(steel,handle,y,-25.4,2.8,7.2,.9);
      stud(steel,handle,y,-25.2,4,1);
      block(steel,handle,y-5.3,-21.3,1.65,12.5,1.7);
    }
  }
  for(const x of [243,786,1178])windowTrim('x',680,-1,x,250,45);
  windowTrim('x',50,1,1108,112,120,true);
  windowTrim('z',50,1,511,112,90);
  windowTrim('z',1370,-1,511,112,90);
  windowTrim('z',1370,-1,118,60,170,true);

  // Selected points on finished wall faces from the electrical plan.
  function plate(axis,side,edge,u,height,socket=false){
    const {block,stud}=wall(axis,edge,side), y=floor+height;
    block(paint,u,y,.48,8.4,8.4,.96);
    block(gasket,u,y,1,5.75,5.75,.15);
    block(porcelain,u,y,1.18,5.45,5.45,.42);
    if(socket){
      stud(steel,u,y,1.35,.2,2.05);
      stud(paint,u,y,1.54,.12,1.72);
      for(const dir of sides)stud(bronze,u+dir*.94,y,1.65,.12,.27);
    }else{
      block(offwhite,u,y+1.4,1.55,5.32,2.54,.36);
      block(steel,u,y-1.6,1.4,1.05,.23,.09);
    }
  }
  for(const [axis,side,edge,u] of [
    ['z',-1,234,133],['z',-1,600,150],['x',-1,315,453],['z',1,670,109],
    ['z',-1,977,390],['x',1,50,1206],['x',1,329,427],['x',-1,457,613],
    ['z',1,991,390],['x',-1,680,491],['x',-1,457,490]
  ]){
    const hallSwitch=axis==='z'&&edge===977;
    plate(axis,side,edge,u,hallSwitch?116:105); // Stagger opposite hall and bedroom switches.
  }
  for(const [axis,side,edge,u,y] of [
    ['z',1,50,83,110],['z',1,248,134,113],['z',1,248,269,30],['z',-1,600,193,30],
    ['x',1,329,114,94],['x',1,329,196,94],['z',1,50,417,30],['z',1,50,644,30],
    ['z',-1,608,575,30],['z',1,991,649,30],['z',1,991,421,74],
    ['z',-1,1370,404,30],['z',-1,1370,645,30],['z',-1,977,424,30],['z',-1,977,658,30]
  ])plate(axis,side,edge,u,y,true);

  // Surface fixtures belong only to the walk. The viewer controls room lighting.
  const diffuser=new T.MeshBasicMaterial({color:'#fff1d2'});
  for(const [cx,cz,size] of [[134,182,21],[453,178,33],[321,145,20],[741,139,22],
    [1070,128,26],[1272,114,19],[203,525,37],[785,531,41],[557,365,24],
    [1167,519,37],[547,569,22]]){
    const x=cx/100-7.1,z=cz/100-3.65,w=size/100;
    box(walkTrim,trim,x,2.588,z,w-.025,.024,w-.025);
    box(walkTrim,paint,x,2.568,z,w,.031,w);
    box(walkTrim,diffuser,x,2.548,z,w-.035,.013,w-.035);
  }
}

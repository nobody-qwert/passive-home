// Coordinates in centimetres from the same northwest corner as the floor plan.
// The heater room has a garden entrance only. Its preset provides separate access.
const walkRooms = {
  living:'Living room', kitchen:'Kitchen', west:'Bedroom 1', east:'Bedroom 2',
  entry:'Entrance', bath:'Bathroom', wc:'WC', pantry:'Pantry', utility:'Heater room'
};
// Two additional viewpoints within existing rooms. Keep room names and
// fallback previews associated with the actual room.
const heaterViews = {
  'kitchen-wall':{room:'kitchen',label:'Kitchen wall',pose:[476,245,660,264,111]},
  'bath-wall':{room:'bath',label:'Bathroom wall',pose:[982,211,864,231,114]}
};

function walkView(T,room='living'){
  const camera=new T.PerspectiveCamera(64,2,.025,260);
  // Eye position on the plan, then the point of interest (east, south, height).
  const poses={
    living:  [843,646,768,354,89],
    kitchen: [491,293,366,91,92],
    west:    [114,626,320,442,97],
    east:    [1272,621,1070,447,95],
    entry:   [568,497,536,665,98],
    bath:    [991,126,1040,202,79],
    wc:      [1207,162,1360,112,131],
    pantry:  [207,253,118,123,101],
    utility: [695,158,837,107,152]
  };
  const pose=heaterViews[room]?.pose??poses[room]??poses.living;
  const [startX,startZ,aimX,aimZ,aimHeight]=pose;
  const eye=155, azimuth=Math.atan2(startX-aimX,startZ-aimZ);
  const elevation=Math.atan2(eye-aimHeight,Math.hypot(startX-aimX,startZ-aimZ));
  let x=startX,z=startZ;

  // Interior partitions match the solids in createHouse. Open doorways have
  // lintels, so only their jambs block the walker at eye level.
  const walls=[
    [234,50,248,150],[234,244,248,315],[600,50,612,199],[866,50,880,199],
    [600,199,660,213],[864,199,880,213],
    [50,315,475,329],[598,315,660,329],[453,329,467,340],[453,434,467,680],
    [467,457,511,471],[598,457,608,471],[608,457,622,680],
    [1172,50,1186,84],[1172,178,1186,196],[1084,196,1370,210],
    [1084,210,1098,273],[970,259,1084,273],[977,273,991,281],
    [977,375,991,680],[864,259,876,273],
    // Bedroom doors shown open against their stops.
    [366,428,458,434],[984,281,1076,287]
  ];
  const furniture=[
    // Masonry heater and firebox, dry bay and wet bay with wall cylinder.
    [660,199,864,329],[716,191,783,199],[612,71,670,199],[808,62,866,190],
    // Kitchen worktop, dining furniture, freezer and pantry shelving.
    [248,50,480,118],[324,220,408,312],[280,243,453,288],
    [80,56,202,123],[50,135,82,308],[82,280,228,309],
    // Shower, basin, laundry plinth, then WC.
    [880,50,968,137],[974,50,1046,99],[1004,179,1084,259],[1300,92,1370,142],
    // West bedroom, then east bedroom and wardrobe.
    [340,445,447,649],[291,445,336,490],[90,341,229,391],[143,391,187,428],[84,418,114,448],
    [996,425,1209,585],[1001,369,1046,414],[1001,592,1046,637],
    [1098,210,1328,271],[1328,210,1370,365],[1297,402,1331,436],
    // Entry bench, media cabinet, coffee table, sofa and planter.
    [470,555,498,643],[624,467,671,627],[732,488,812,594],[874,441,974,643],[917,392,947,422]
  ];
  const radius=20;
  const blocks=walls.concat(furniture).map(([a,b,c,d])=>[a-radius,b-radius,c+radius,d+radius]);

  // Sweep one axis at a time so an oblique step slides along a wall. Short
  // substeps preserve a diagonal trajectory even at low frame rates.
  function step(forward,right,yaw){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const dx=100*(right*c-forward*s),dz=-100*(forward*c+right*s);
    const distance=Math.hypot(dx,dz);
    if(!Number.isFinite(distance)||!distance)return false;
    const steps=Math.ceil(distance/5);
    const startX=x,startZ=z;
    for(let i=0;i<steps;i++){
      let nx=Math.max(50+radius,Math.min(1370-radius,x+dx/steps));
      for(const [a,b,c,d] of blocks){
        if(z<=b||z>=d)continue;
        if(x<=a&&nx>a)nx=a;
        if(x>=c&&nx<c)nx=c;
      }
      let nz=Math.max(50+radius,Math.min(680-radius,z+dz/steps));
      for(const [a,b,c,d] of blocks){
        if(nx<=a||nx>=c)continue;
        if(z<=b&&nz>b)nz=b;
        if(z>=d&&nz<d)nz=d;
      }
      if(nx===x&&nz===z)break;
      x=nx;z=nz;
    }
    return x!==startX||z!==startZ;
  }

  function roomName(){
    if(z<322&&x<241)return walkRooms.pantry;
    if(z<322&&x<(z>=213?660:606))return walkRooms.kitchen;
    if(z<200&&x<873)return walkRooms.utility;
    if(z<266&&x>873)return x>1179?walkRooms.wc:walkRooms.bath;
    if(x<460)return walkRooms.west;
    if(x>984)return walkRooms.east;
    if(z>464&&x<615)return walkRooms.entry;
    return walkRooms.living;
  }
  function position(w,h,zoom,panX,panY,yaw,pitch){
    camera.position.set(x/100-7.1,eye/100,z/100-3.65);
    camera.rotation.set(-pitch,yaw,0,'YXZ');
    camera.aspect=w/h;
    // Keep the horizon legible on a phone and avoid stretching wide displays.
    const span=Math.min(2.28,Math.max(1.16,2.38/camera.aspect))/zoom;
    camera.fov=Math.atan(span/2)*360/Math.PI;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return h/span;
  }
  position(2,1,1,0,0,azimuth,elevation);
  return {camera,position,azimuth,elevation,step,roomName};
}

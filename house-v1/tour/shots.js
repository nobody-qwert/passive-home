// Coordinates in model metres. Each shot has a start and end camera pose
// [east, elevation, south, target x/y/z, vertical field of view].
function makeFilm(source,viewer,script){
  const W=1920,H=1080;
  const shots=[
    ['outside',[10,4.6,20.8, 0,2.1,0,32],[-.7,2.65,19, 0,2.1,0,32],
      'ROMANIA    /    PASSIVE HOUSE CONCEPT','Casa Mureș',[-3.4,2.67,4.58],'0.95 m overhang',155,-146],
    ['walk',[1.34,1.52,2.89, .04,1.05,-.38,62],[1.2,1.43,1.07, .39,.98,-.38,65],
      'WOOD HEAT    /    LIVING ROOM','Heat stored in masonry',[.51,1.31,-.34],'Wood loaded from behind',142,-123],
    ['outside',[-5.8,9.8,10.5, 0,3.8,2.45,39],[1.5,8,11, 0,3.72,2.52,39],
      'SOLAR POWER    /    12 × 460 W','5.52 kWp + battery',[1.9,4.36,2.1],'Surplus to 144 L tank',156,-126],
    ['walk',[-1.78,1.53,.61, -2.35,1.07,-2.86,65],[-2.34,1.45,-1.47, -3.32,1.02,-2.85,66],
      'KITCHEN    /    WC DRAINS SEPARATELY','Tested well water',[-3.23,.99,-2.81],'Sink + washer to greywater',136,-156],
    ['plot',[27,52,2, -3,0,-12.1,31],[34,47,-8, -3,0,-12.1,29],
      'ROOF RUNOFF    /    WC FIRST','Rainwater for the garden',[-9.8,0,-6.85],'5,000 L tank',142,-112],
    ['plot',[7.1,3.15,-15.6, 4.23,.69,-10.86,45],[9.2,5.9,-16.3, 3.72,.74,-10.25,41],
      'BACKUP POWER    /    OUTDOOR PAD','6 kW petrol generator',[4.6,.73,-11.35],'Bypass for critical loads',139,-126],
    ['outside',[-7.6,3.65,19, 0,2.06,0,32],[-10,4.11,21, 0,2.06,0,32],
      'CASA MUREȘ    /    DESIGN GOAL','Off-grid essentials']
  ];
  const layer=()=>Object.assign(document.createElement('canvas'),{width:W,height:H});
  const film=layer(),g=film.getContext('2d',{alpha:false,willReadFrequently:true});
  const previous=layer().getContext('2d',{willReadFrequently:true});
  // Read the resolved framebuffer before compositing labels. An asynchronous
  // drawImage of a WebGL canvas can return an empty layer on GPU switches.
  const gl=source.getContext('webgl2');
  const pixels=new Uint8Array(W*H*4),image=new ImageData(W,H);
  function photograph(scale,time){
    if(gl.drawingBufferWidth!==W||gl.drawingBufferHeight!==H)throw Error('Incorrect capture size');
    for(let attempt=0;attempt<3;attempt++){
      viewer.capture(camera,scale,time);
      gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      let covered=0,low=255,high=0;
      for(let y=24;y<H;y+=48)for(let x=24;x<W;x+=48){
        const p=4*(y*W+x);
        if(pixels[p+3]<240)continue;
        covered++;
        low=Math.min(low,pixels[p+1]);high=Math.max(high,pixels[p+1]);
      }
      if(covered<250||high-low<32||gl.getError()!==gl.NO_ERROR)continue;
      // Flip WebGL's bottom-up rows. Blend premultiplied edge pixels against
      // the pale plot backdrop before writing opaque pixels to the 2D layer.
      for(let y=0;y<H;y++){
        const row=pixels.subarray(y*4*W,(y+1)*4*W);
        for(let x=0;x<row.length;x+=4)if(row[x+3]!==255){
          const a=1-row[x+3]/255;
          row[x]=Math.min(255,row[x]+226*a);
          row[x+1]=Math.min(255,row[x+1]+232*a);
          row[x+2]=Math.min(255,row[x+2]+222*a);
          row[x+3]=255;
        }
        image.data.set(row,(H-1-y)*4*W);
      }
      g.putImageData(image,0,0);
      return;
    }
    throw Error('Invalid 3D frame at '+time+' seconds');
  }
  const starts=[...script.map(cue=>cue.frame),653,720];
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const gold='#ffe293',ink='#14372f';
  let index=-1,camera;
  const project=xyz=>{
    const v=new THREE.Vector3(...xyz).project(camera);
    return [(v.x+1)*W/2,(1-v.y)*H/2];
  };
  function line(points,colour,width){
    g.beginPath();
    for(const [x,y] of points)g.lineTo(x,y);
    g.strokeStyle=colour;g.lineWidth=width;g.lineJoin=g.lineCap='round';g.stroke();
  }
  function dot(x,y,colour){
    g.beginPath();g.arc(x,y,11,0,2*Math.PI);
    g.fillStyle=colour;g.fill();g.strokeStyle=ink;g.lineWidth=4;g.stroke();
  }
  function pin(anchor,caption,dx,dy,opacity){
    g.save();
    g.globalAlpha=opacity;
    g.font='550 35px Inter';
    const width=Math.ceil(g.measureText(caption).width)+54;
    const [x,y]=project(anchor);
    const px=Math.min(W-width-65,Math.max(65,x+dx)),py=Math.max(95,y+dy);
    const leader=[[x,y],[px-28,py],[px+6,py]];
    line(leader,ink+'88',6);line(leader,'#fffdf3',3);
    dot(x,y,gold);
    g.fillStyle=ink;g.beginPath();g.roundRect(px,py-39,width,78,13);g.fill();
    g.fillStyle='white';g.fillText(caption,px+27,py+13);
    g.restore();
  }
  function garden(t){
    const points=[[-9.8,.1,-6.85],[-8.5,.1,-6.85],[-8.5,.1,-10.85],[-8.5,.1,-18.85],[2.5,.1,-18.85],[2.5,.1,-17.85]].map(project);
    const flow=clamp((t-.05)/.74);
    g.save();
    const length=points.slice(1).reduce((s,[x,y],i)=>s+Math.hypot(x-points[i][0],y-points[i][1]),0);
    g.setLineDash([flow*length,length]);
    line(points,ink,13);line(points,'#86fbea',7);
    for(const i of [2,5])if(flow>=(i===2?.2:1))dot(...points[i],'#86fbea');
    g.restore();
  }
  return (frame,preview)=>{
    const i=starts.findLastIndex(time=>time<=frame);
    const [mode,from,to,section,title,...label]=shots[i];
    if(i!==index){
      previous.drawImage(film,0,0);
      viewer.reset(mode);
      index=i;
    }
    const local=frame-starts[i],duration=starts[i+1]-starts[i];
    const t=local/(duration-1),progress=t*.55+.45*ease(t);
    const [x,y,z,tx,ty,tz,lens]=from.map((v,k)=>v+(to[k]-v)*progress);
    const ortho=i===4;
    camera=ortho?new THREE.OrthographicCamera(-lens/2,lens/2,lens*9/32,-lens*9/32,.1,180)
      :new THREE.PerspectiveCamera(lens,16/9,.025,260);
    camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    photograph(ortho?1280/lens:360/(Math.tan(lens*Math.PI/360)*Math.hypot(tx-x,ty-y,tz-z)),frame/24);
    if(i===4)garden(t);
    const shade=g.createLinearGradient(0,580,0,H);
    shade.addColorStop(0,'#0c201c00');shade.addColorStop(.79,'#071c18c7');shade.addColorStop(1,'#051511dd');
    g.fillStyle=shade;g.fillRect(0,580,W,500);
    if(label.length)pin(...label,ease((local-6)/9)*ease((duration-local)/10));
    g.save();
    const enter=i===0?1:ease(local/9);
    g.globalAlpha=enter;
    g.translate(99,18*(1-enter));
    g.fillStyle=gold;g.font='650 30px Inter';g.letterSpacing='4px';
    g.fillText(section,3,871);
    g.letterSpacing='-3px';g.font=i===0?'600 112px Inter':'600 89px Inter';g.fillStyle='white';g.fillText(title,0,988);
    g.restore();
    if(!preview&&i&&local<11){
      g.globalAlpha=1-ease((local+1)/12);
      g.drawImage(previous.canvas,0,0);g.globalAlpha=1;
    }
    return film.toDataURL('image/jpeg',.965).split(',')[1];
  };
}

// Site coordinates are metres east and north from the southwest corner.
// The existing 3D house is centred on E12.50, N10.15.
function plotModel({T,site,box,put,round,shade,matte,wood,walnut,trim,zinc,stone,turf,texture,grain}) {
  const plot=new T.Group();
  site.add(plot);
  const x=e=>e-12.5, z=n=>10.15-n;
  const land=(m,e,n,y,w,d,h,angle=0)=>box(plot,m,x(e),y-.16,z(n),w,h,d,0,angle);
  const post=(m,e,n,y,r,h,top=r)=>round(plot,m,x(e),y-.16,z(n),r,h,top);
  const shadow=(e,n,w,d)=>shade(plot,x(e),-.147,z(n),w,d);
  const earth=matte('#7b6853'),sand=matte('#decdb2'), gravel=matte(0xffffff,texture(384,384,(c,w,h)=>{
    c.fillStyle='#cec4ae';c.fillRect(0,0,w,h);grain(c,w,h,54);
  }));
  const lawn=turf.map.clone();
  lawn.repeat.set(10,16);lawn.needsUpdate=true;
  const grass=matte(0xb9c99c,lawn);
  land(earth,12.5,20,-.26,25,40,.44);
  land(grass,12.5,20,-.023,25,40,.046);
  land(zinc,12.5,-1.34,-.16,25,2.68,.31);
  for(let i=0;i<8;i++)land(stone,1.58+3.12*i,-2,.006,1.49,.082,.022);
  land(stone,12.5,-.2,.015,25,.4,.08);
  // Fence and two openings on the street. Leave the eastern service lane clear.
  function fence(e,n,w,d,count,h=1.02){
    for(let i=0;i<=count;i++)land(walnut,e+i*w/count,n+i*d/count,h/2,.095,.095,h);
    for(const level of [.24,.68,.94])land(wood,e+w/2,n+d/2,level*h,w+.045,d+.045,.081);
  }
  for(const e of [.055,24.945])fence(e,.05,0,39.9,22);
  fence(.055,39.95,24.89,0,14);
  fence(.05,.06,9.95,0,6,.72);
  fence(11.95,.06,10,0,6,.72);
  land(gravel,23.53,14.55,.018,2.79,29.1,.035);
  for(const e of [22.78,24.29])land(sand,e,14.55,.038,.36,29.1,.009);
  // Path into the kitchen garden, with loose surface above the services.
  const path=(a,b,c,d,w)=>{
    const l=Math.hypot(c-a,d-b);
    land(gravel,(a+c)/2,(b+d)/2,.022,l+.16,w,.035,Math.atan2(d-b,c-a));
  };
  path(11.8,23,11.8,34.4,1.16);
  path(11.8,34.4,16.9,34.4,1.15);
  path(11.8,24,17.1,24,.9);
  path(17.1,24,17.1,21.5,.9);
  path(15,29,4.7,29,.92);
  path(5,29,5,21,.78);
  path(4.7,29,2.5,34.9,.76);
  // Kitchen garden. Keep access strips between the shallow raised beds.
  const leaf=['#5f7c42','#788941','#adc36d','#73955b','#a1b452'].map(m=>matte(m));
  let seed=76287;
  const pick=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const crown=new T.SphereGeometry(1,8,5);
  function bush(e,n,r,h,i){
    put(plot,crown,leaf[i%5],x(e),h*.52-.13,z(n),r,h*.7,r*.9,.12,pick()*3,.23);
  }
  for(const [e,centres] of [[6.15,[23,26.4]],[9.6,[31.9]],[13.62,[26.15,31.1]],[16.38,[26.15,31.1]]]){
    for(const n of centres){
      shadow(e,n,1.5,3.2);
      land(walnut,e,n,.18,1.47,3.22,.36);
      land(earth,e,n,.35,1.31,3.06,.08);
      for(const side of [-1,1]){
        land(wood,e+side*.69,n,.4,.12,3.25,.1);
        for(let i=0;i<7;i++){
          const r=.18+pick()*.14, xx=e+.32*side,nn=n-1.23+i*.41;
          put(plot,crown,leaf[Math.floor(n+side+e)%5],x(xx),.30+r/2,z(nn),r,.21+pick()*.15,r,.2,pick()*3,.3);
        }
      }
    }
  }
  function pond(e,n,w,d,water){
    const edge=matte('#a9a679'),blue=matte(water);
    put(plot,crown,edge,x(e),-.14,z(n),w,.12,d,0,.1);
    put(plot,crown,blue,x(e),-.071,z(n),w*.92,.082,d*.86,0,.1);
    for(let i=0;i<49;i++){
      const a=i/49*Math.PI*2, r=.85+pick()*.14;
      const xx=e+w*Math.sin(a)*r,nn=n+d*Math.cos(a)*r;
      const scale=.1+pick()*.15;
      if(i%3===0)bush(xx,nn,scale,.3+pick()*.47,i);
      else put(plot,crown,i%4?stone:earth,x(xx),-.075,z(nn),scale,scale*.76,scale*.83,.2,a);
    }
    for(let i=0;i<12;i++){
      const a=pick()*6.28;
      post(leaf[i%3],e+.47*w*Math.cos(a),n+.51*d*Math.sin(a),.189,.048+pick()*.074,.015);
    }
  }
  // Illustrative lined basin for treated greywater in the former tank area.
  // Keep the 1.80 × 2.60 m outline clear of the separate WC line to the east.
  const basin=new T.CylinderGeometry(1,1,1,64);
  put(plot,basin,trim,x(20.1),-.096,z(24.8),.90,.13,1.30);
  put(plot,basin,matte('#4c8885'),x(20.1),-.029,z(24.8),.83,.008,1.23);
  // Separate roof-water overflow garden on the west side.
  pond(2.22,20.36,1.19,.81,'#7f9e84');
  for(let i=0;i<33;i++)bush(.59+pick()*.35,2+i*.92,.39+pick()*.33,.56+pick()*.72,i);
  for(let i=0;i<32;i++)bush(6.7+i*.53,39.2,.49+pick()*.34,.68+pick()*.72,i);
  for(let i=0;i<23;i++)bush(24.35,30+i*.41,.37+pick()*.28,.69+pick()*.37,i);
  // Surface fittings only for the buried systems.
  const rain=matte('#196658'),fresh=matte('#457999');
  for(const [e,n,m] of [[2.7,17,rain],[22,28,trim]]){
    post(stone,e,n,.022,.73,.11);
    post(m,e,n,.089,.51,.08);
    for(let i=-3;i<=3;i++)land(zinc,e,n+i*.1,.13,.61,.03,.025);
    post(zinc,e+.6,n+.39,.255,.063,.51);
    post(m,e+.6,n+.39,.53,.105,.05);
  }
  post(stone,2.50,37.5,.045,1.65,.12);
  post(stone,2.50,37.5,.53,.50,.92);
  post(fresh,2.50,37.5,1.04,.55,.13);
  fence(.82,35.81,1.09,0,1,.75);
  fence(3.09,35.81,1.09,0,1,.75);
  land(wood,2.50,35.81,.38,1.13,.07,.63);
  land(zinc,2.94,35.76,.58,.14,.08,.07);
  fence(.82,39.18,3.36,0,3,.75);
  for(const e of [.82,4.18])fence(e,35.81,0,3.37,3,.75);
  for(const [e,n] of [[4,21],[15,28]]){
    land(gravel,e,n,.055,.87,.82,.1);
    land(walnut,e,n,.57,.17,.19,1.14);
    post(rain,e+.119,n,.52,.039,.96);
    land(rain,e+.115,n-.129,.95,.08,.28,.09);
    post(zinc,e+.115,n-.23,.89,.036,.13);
    land(stone,e,n-.108,.72,.16,.03,.15);
  }
  // Portable generator shown in use on the open pad. A cover is only for storage.
  const e=17.1,n=21.5,orange=matte('#d96d21');
  land(stone,e,n,.075,2.1,1.8,.146);
  shadow(e,n,.94,.87);
  land(trim,e,n,.25,.87,.62,.08);
  land(zinc,e-.21,n,.49,.33,.41,.37);
  land(trim,e+.15,n,.46,.37,.45,.32);
  land(orange,e,n,.77,.77,.52,.18);
  post(trim,e+.15,n,.886,.09,.07);
  land(zinc,e-.08,n-.32,.51,.4,.092,.29);
  for(const s of [-1,1]){
    land(trim,e,n+s*.31,.88,.92,.039,.044);
    for(const side of [-1,1])land(trim,e+side*.43,n+s*.31,.51,.045,.045,.74);
    round(plot,trim,x(e+.3),.13,z(n)+s*.32,.15,.096,.15,Math.PI/2);
    round(plot,zinc,x(e+.3),.13,z(n)+s*.38,.065,.028,.065,Math.PI/2);
    round(plot,trim,x(e-.18),.34,z(n)+s*.225,.149,.095,.149,Math.PI/2);
    round(plot,orange,x(e-.18),.34,z(n)+s*.279,.114,.019,.114,Math.PI/2);
    for(let i=0;i<5;i++)land(zinc,e+.15,n+s*.23,.38+i*.04,.29,.03,.013);
  }
  land(trim,e-.43,n,.88,.044,.66,.044);
  land(trim,e+.43,n,.88,.044,.66,.044);
  plot.visible=false;
  return plot;
}

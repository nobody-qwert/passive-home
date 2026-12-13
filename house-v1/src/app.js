(() => {
  const $ = sel => document.querySelector(sel);
  const all = sel => [...document.querySelectorAll(sel)];
  const pages = {
    tour: ['House tour', 'Off-grid design · 30 seconds'],
    model: ['Passive House', ''],
    walk: ['Walkthrough', 'Furnished interior · Eye level'],
    plan: ['Floor plan', 'Ground floor · Dimensions in metres'],
    electrics: ['Electrical plan', 'Outlets, lighting and accessible cable routes'],
    plumbing: ['Plumbing plan', 'Water, drains and service access · Select a pipe layer to trace its route'],
    heater: ['Masonry heater', 'Room faces, firebox and counterflow channels'],
    site: ['Site plan', '1,000 m² · Illustrative 25 × 40 m plot'],
    water: ['Water & drainage', 'Well supply, rainwater flushing and frost protection'],
    maintenance: ['Maintenance', 'Accessible pipework and inspection points'],
    solar: ['Solar study', 'South elevation · 46.54° N reference latitude'],
    brief: ['Design brief', 'Project requirements and verification'],
    measurements: ['Measurements', 'Room areas and proposed openings'],
    materials: ['Materials', 'Proposed build-ups and selection criteria'],
    bom: ['Bill of materials', 'Earlier estimate · Design changes pending'],
    installation: ['Installation', 'Envelope details and inspection sequence'],
    systems: ['Energy systems', 'Heating, solar power and generator backup'],
    sketches: ['Source sketches', 'Five studies from the original design']
  };
  const main=$('main'), body=document.body, title=$('#title'), subtitle=$('#subtitle');
  const locationLine=subtitle.innerHTML, compact=matchMedia('(max-width: 900px)');
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const pressed=(el,state)=>el.setAttribute('aria-pressed',String(state));
  function select(group,key,selected) {
    all(group+' button').forEach(button=>pressed(button,button.dataset[key]===selected));
  }
  let page='', viewer=null, mode='outside', shuttersClosed=false, lastMode='outside', room='living';
  function menu(show){
    body.classList.toggle('nav-open',show);
    main.inert=show;
    $('#openNav').setAttribute('aria-expanded',String(show));
    if(show)$('#closeNav').focus();
  }
  function focusView(show) {
    body.classList.toggle('focus',show);
    const button=$('#full'), label=show?'Exit expanded view':'Expand view';
    pressed(button,show);
    button.title=label;
    button.setAttribute('aria-label',label);
    $('#full use').setAttribute('href',show?'#i-shrink':'#i-expand');
  }
  const showTour=createTour();
  const detailViews={installation:'section',roof:'roof',loads:'loads',threshold:'threshold',
    'shutter-detail':'shutter','kitchen-detail':'kitchen',review:'review'};
  const detailHash=id=>Object.keys(detailViews).find(key=>detailViews[key]===id);
  function showDetail(id){
    select('#sections','detail',id);
    all('[data-diagram]').forEach(el=>el.hidden=el.dataset.diagram!==id);
    $('#installation-notes').hidden=id==='roof'||id==='review';
  }
  function route(){
    const hash=location.hash.slice(1);
    const subviews={plot:'model',backup:'systems','garden-pipes':'plumbing',connections:'plumbing'};
    const detail=Object.hasOwn(detailViews,hash)?detailViews[hash]:null;
    if(detail)showDetail(detail);
    const face=Object.hasOwn(heaterViews,hash);
    const next=face?'walk':detail?'installation':Object.hasOwn(subviews,hash)?subviews[hash]:Object.hasOwn(pages,hash)?hash:'tour';
    if(face)room=$('#walkRoom').value=hash;
    if(hash==='plot')lastMode='plot';
    if(next==='plumbing'&&hash!=='connections')$(hash==='garden-pipes'?'#pl-outdoor':'#pl-indoor').checked=true;
    const model=next==='model'||next==='walk', isViewer=model||next==='plan';
    const nextMode=next==='walk'?'walk':lastMode,changed=mode!==nextMode;
    stopWalk();
    if(model)mode=nextMode;
    menu(false);
    focusView(false);
    hideDetail();
    main.dataset.page=page=next;
    all('.view').forEach(el=>el.hidden=el.id!==(model?'model':page));
    all('nav a').forEach(link=>{
      if(link.hash==='#'+page)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    title.textContent=pages[page][0];
    document.title=pages[page][0]+' · Casa Mureș';
    if(page==='model')subtitle.innerHTML=locationLine;
    else subtitle.textContent=pages[page][1];
    all('[data-for]').forEach(el=>el.hidden=el.dataset.for!==page);
    $('#full').hidden=!isViewer;
    $('#zoom').hidden=!isViewer||page==='walk';
    $('#print').hidden=model||page==='tour';
    showTour(page==='tour');
    $(model?'#model':'#'+page).scrollTop=0;
    if(model) {
      select('#modes','mode',lastMode);
      showPreview();
      canvas.setAttribute('aria-label',page==='walk'?'Interior. Drag to look, WASD to walk or use arrows to turn and walk.':'House model. Use arrow keys to rotate, plus and minus to zoom, and zero to reset.');
      if(!viewer)requestAnimationFrame(startViewer);
      else {
        if(changed||face)viewer.reset(mode,room);
        viewer.resize();
      }
    }
    if(hash==='backup'||hash==='connections')$('#'+hash).scrollIntoView({block:'start'});
    if(location.hash) title.focus({preventScroll:true});
  }
  window.addEventListener('hashchange',route);
  all('nav a').forEach(a=>a.onclick=()=>menu(false));
  $('#openNav').onclick=()=>menu(true);
  $('#closeNav').onclick=$('#backdrop').onclick=()=>{menu(false);$('#openNav').focus()};
  $('#collapse').onclick=()=>{
    const collapsed=body.classList.toggle('compact');
    const btn=$('#collapse');
    btn.title=collapsed?'Expand sidebar':'Collapse sidebar';
    btn.setAttribute('aria-label',btn.title);
    btn.setAttribute('aria-expanded',String(!collapsed));
  };
  compact.onchange=()=>{
    menu(false);
    if(compact.matches && body.classList.contains('compact'))$('#collapse').click();
  };
  $('#full').onclick=()=>focusView(!body.classList.contains('focus'));
  $('#print').onclick=()=>window.print();
  all('[data-detail]').forEach(button=>button.onclick=()=>{
    const id=button.dataset.detail;
    showDetail(id);
    history.replaceState(null,'','#'+detailHash(id));
  });

  all('.detail').forEach(figure=>{
    const button=document.createElement('button');
    button.className='diagram-zoom text-btn';
    button.innerHTML='[icon:expand] Enlarge drawing';
    pressed(button,false);
    button.onclick=()=>{
      const large=figure.classList.toggle('large');
      pressed(button,large);
      button.innerHTML=large?'[icon:shrink] Fit drawing':'[icon:expand] Enlarge drawing';
      figure.scrollLeft=figure.scrollTop=0;
    };
    figure.after(button);
    if(figure.dataset.diagram){
      button.hidden=figure.hidden;
      new MutationObserver(()=>{button.hidden=figure.hidden})
        .observe(figure,{attributes:true,attributeFilter:['hidden']});
    }
  });

  // Attach details to model coordinates rather than fixed screen pixels.
  const info={
    generator:[[4.6,.72,-11.35], '6 kW generator','Run dry and uncovered on the open pad. Remove the storage cover before starting. Use a compatible charger or an independent transfer to essential loads. Check clearances to homes, vents and openings.','backup'],
    well:[[-10,.86,-27.35], 'Well','Test and treat the water before feeding the kitchen, bathroom and hot water cylinder. Confirm groundwater direction and sanitary setbacks.','garden-pipes'],
    cistern:[[-9.8,.08,-6.85], 'Buried cistern','Filtered roof water supplies the WC and garden through separate pumps. Keep the cover accessible for service.','garden-pipes'],
    pond:[[7.6,-.06,-14.65], 'Greywater pond · study only','A lined 1.80 × 2.60 m basin could receive treated kitchen and bathroom water if approved. Check well protection, winter disposal and access to the adjacent WC pipe.','garden-pipes'],
    wastewater:[[9.5,-.02,-17.85], 'WC collection','Only the toilet drains here. Keep this line separate from greywater and leave the east lane clear for pump-out. Check sewer availability first.','garden-pipes'],
    tapA:[[-8.5,.86,-10.85], 'Garden tap A','Seasonal rainwater for the west beds. Isolate and drain the line before frost.','garden-pipes'],
    tapB:[[2.5,.86,-17.85], 'Garden tap B','Non-potable rainwater for the east beds. Irrigation stops before the WC reserve is reached.','garden-pipes'],
    roof: [[-3.5,5.08,-1.02], 'Timber roof','The raised heels leave room for ceiling insulation and ventilation. Trusses span between the long walls. Check the chimney opening, bracing and solar fixings.','roof'],
    pv: [[.97,4.20,2.75], 'South roof array','Twelve 460 W modules give 5.52 kWp DC. Surplus electricity can heat the water cylinder.','systems'],
    sun: [[-4.67,1.31,3.54], 'South glazing','A 0.95 m overhang shades this opening at midsummer noon. Compare double and triple glazing for winter comfort.','solar'],
    wall: [[7.11,1.48,-.64], 'Insulated wall','The plinth rises 300 mm above finished ground. Continue insulation over the ring beam and slab edge. Seal inside with plaster.','installation'],
    gutter: [[-6.92,1.56,-3.76], 'Roof drainage','Both roof slopes feed the buried cistern. Filtered rainwater can supply the toilet through its own pump.','water'],
    kitchen: [[-1.70,1.16,-3.65], 'Kitchen garden door','The kitchen exit shifts 0.67 m west to make space for the inverter bay. Keep the sill insulated and drained.','installation'],
    service: [[.30,1.16,-3.65], 'Heater room entrance','The garden door serves the pumps and inverter. Keep the path to the wood loading hatch clear.','maintenance'],
    north: [[3.98,1.68,-3.65], 'Insulated shutters','The kitchen, bathroom, east WC and both bedroom side windows have insulated exterior shutters. Lower them on cold nights and reopen for daylight.','installation','shutter'],
    wcWindow:[[7.12,1.98,-2.47], 'East WC window','A high 600 × 550 mm tilting window with privacy glass and an insulated shutter. Keep the WC extract running with the window shut.','measurements'],
    cooking:[[-4.12,.76,-2.48], 'Electric cooking','A 600 mm induction hob sits above a separate electric oven. Check hob ventilation and hood clearance with the selected appliances.','installation','kitchen'],
    dishwasher:[[-2.61,.64,-2.51], 'Dishwasher','A 600 mm dishwasher sits in the 620 mm bay. Allow space for hoses and the open door. The drain joins the kitchen greywater branch.','installation','kitchen'],
    sink:[[-3.22,.97,-2.85], 'Kitchen services','Use tested well water for the sink and dishwasher. Keep valves in the sink cupboard and traps accessible above the floor.','maintenance'],
    pantry: [[-5.68,.96,-2.76], 'Cămară cu congelator','The 4.88 m² pantry opens directly into the kitchen. Keep the freezer lid, socket and ventilation clear.','plan'],
    electric: [[-.74,1.77,-2.51], 'PV inverter','The west bay in the heater room keeps the inverter away from the pumps. Check heat, dust and service clearances. Battery siting needs separate review.','systems'],
    cylinder: [[1.26,2.4,-2.68], 'Wall-mounted hot water cylinder','Up to 100 L, 2 kW, above the well unit on the east wall of the heater room. Verify the partition, brackets and clearance for servicing from below.','connections'],
    pumps: [[1.28,1.1,-2.03], 'Water pumps','The wet bay holds the rainwater station and well pressure equipment. Keep service access below the cylinder and protect pump controls from leaks.','water'],
    stove: [[.52,2.22,-1.03], 'Masonry heater','The masonry faces the kitchen and bathroom directly. A locked ceramic pane faces the living room. Load wood and sweep from the utility room.','heater'],
    mass: [[1.14,.05,.80], 'Heat-storing floor','Dark matt tiles absorb winter sun and transfer heat to the screed or concrete below.','materials'],
    washer: [[3.34,.94,-1.46], 'Bathroom washing machine','The 60 × 55 cm front-loader faces the basin. Cold well water enters through a side shutoff. A separate trap connects to bathroom greywater.','plumbing'],
    bedroom: [[4,.78,1.36], 'Bedroom 2','14.81 m² on the original drawing. A high transfer duct and low door grille form a proposed fan-free loop with the hall.','systems'],
    bedroomWest: [[-2.50,2.43,.22], 'Bedroom 1 air transfer','Warm hall air can enter above the door while cooler air returns through the low door grille. Check capacity with both bedroom doors closed.','systems']
  };
  const pins=$('#pins'), note=$('#annotation'), preview=$('#previews'), canvas=$('canvas');
  let activePin=null,lastCamera=null;
  function hideDetail(){
    activePin=null;note.hidden=true;
    all('.pin').forEach(b=>b.setAttribute('aria-expanded','false'));
  }
  $('#annotation button').onclick=hideDetail;
  $('#scene').addEventListener('pointerdown',e=>{if(!e.target.closest('#annotation, .pin'))hideDetail()});
  $('#markers').onclick=()=>{
    hideDetail();pins.hidden=!pins.hidden;pressed($('#markers'),!pins.hidden);
  };
  for(const [key,[point,label,copy,target]] of Object.entries(info)){
    const pin=document.createElement('button');
    pin.innerHTML='[icon:plus]';pin.className='pin';pin.id='pin-'+key;pin.hidden=true;
    pin.setAttribute('aria-label',label);
    pin.setAttribute('aria-controls','annotation');
    pin.setAttribute('aria-expanded','false');
    pin.title=label;
    pin.onclick=()=>{
      if(activePin===key){hideDetail();return}
      hideDetail();activePin=key;pin.setAttribute('aria-expanded','true');
      $('#annotation strong').textContent=label;
      $('#annotation p').textContent=copy;
      const detail=info[key][4];
      const links={roof:'Roof structure',kitchen:'Kitchen drawing',shutter:'Shutter detail',backup:'Backup power','garden-pipes':'Garden plumbing',connections:'Water connections'};
      $('#annotation a').textContent=(links[detail||target]||pages[target][0])+' →';
      const dest=detail?detailHash(detail):target;
      $('#annotation a').href='#'+dest;
      note.hidden=false;updatePins(lastCamera);
    };
    pins.append(pin);
  }
  function updatePins(camera){
    lastCamera=camera;
    const {azimuth,elevation,project}=camera;
    const front=Math.cos(azimuth), side=Math.sin(azimuth);
    const width=$('#scene').clientWidth,height=$('#scene').clientHeight;
    $('#directions').setAttribute('transform','rotate('+(azimuth*180/Math.PI)+')');
    if(mode==='walk'){
      const {x,z}=camera.camera.position;
      $('#walkMarker').setAttribute('transform','translate('+(710+100*x)+' '+(365+100*z)+') rotate('+(-azimuth*180/Math.PI)+')');
      const where=camera.location||walkRooms[room];
      if($('#walkPosition').textContent!==where)$('#walkPosition').textContent=where;
      return;
    }
    const show=mode==='plot'?['generator','well','cistern','pond','wastewater','tapA','tapB','pv']:
      mode==='kitchen'?['cooking','dishwasher','sink']:['inside','cutaway'].includes(mode)?
      ['pantry','electric','pumps','stove','mass','cylinder','washer','bedroom','bedroomWest','cooking','wcWindow']:[
      ...(front>.18?['pv']:[]),
      ...(front>.44 && elevation<.83?['sun']:[]),
      ...(side>.25 && elevation<.96?['wall']:[]),
      ...(side>.7 && elevation<.86?['wcWindow']:[]),
      ...(front<-.57 && elevation<.82?['kitchen','service','north','gutter','roof']:[])
    ];
    const placed=[];
    for(const [key,[point]] of Object.entries(info)) {
      const pin=$('#pin-'+key);
      const [x,y]=project(...point);
      pin.hidden=!show.includes(key)||x<15||x>width-15||y<17||y>height-17||
         (!$('#shutters').hidden && x<200 && y<65)||
         placed.some(([u,v])=>Math.hypot(u-x,v-y)<30);
      if(!pin.hidden){
        placed.push([x,y]);
        pin.style.left=x+'px';pin.style.top=y+'px';
      }
      if(key===activePin){
        if(pin.hidden)hideDetail();
        else{
          note.style.left=clamp(x-note.offsetWidth/2,10,width-note.offsetWidth-10)+'px';
          note.style.top=clamp(y>note.offsetHeight+25?y-note.offsetHeight-21:y+21,0,height-note.offsetHeight)+'px';
        }
      }
    }
  }

  // Simple touch and pointer pan/zoom for the measured SVG and still-image fallback.
  function panZoom(element,content,redraw) {
    let zoom=1,x=0,y=0,distance=0,moved=0;
    const fingers=new Map();
    function draw(){
      const w=element.clientWidth,h=element.clientHeight;
      x=clamp(x,-w*(zoom-1)/2,w*(zoom-1)/2);
      y=clamp(y,-h*(zoom-1)/2,h*(zoom-1)/2);
      content.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')';
      if(redraw)redraw(w,h,zoom,x,y);
    }
    function magnify(ratio,px=0,py=0){
      const target=clamp(zoom*ratio,1,6);
      x=px+(x-px)*target/zoom;y=py+(y-py)*target/zoom;
      zoom=target;draw();
    }
    const length=()=>{const [a,b]=fingers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
    element.onpointerdown=e=>{
      if(e.target.closest('button,a,#annotation')){moved=0;return;}
      e.target.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId,e);moved=0;
      if(fingers.size===2)distance=length();
    };
    element.onpointermove=e=>{
      const old=fingers.get(e.pointerId);
      if(!old)return;
      const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY;
      moved+=Math.hypot(dx,dy);
      fingers.set(e.pointerId,e);
      if(fingers.size===2){
        const d=length();if(distance>0)magnify(d/distance);distance=d;
      }else if(zoom>1){x+=dx;y+=dy;draw()}
    };
    element.onpointerup=element.onpointercancel=element.onlostpointercapture=e=>fingers.delete(e.pointerId);
    element.addEventListener('click',e=>{if(moved>5 && e.detail)e.stopPropagation()},true);
    element.onwheel=e=>{
      e.preventDefault();
      const bounds=element.getBoundingClientRect();
      magnify(Math.exp(-clamp(e.deltaY,-150,150)*.002),e.clientX-bounds.left-bounds.width/2,e.clientY-bounds.top-bounds.height/2);
    };
    new ResizeObserver(draw).observe(element);
    return {magnify,resize:draw,reset(){zoom=1;x=y=0;draw()}};
  }
  function stillViewer(){
    canvas.hidden=true;preview.hidden=false;
    main.classList.add('still-only');
    $('#walkTip').textContent='Earlier room views · See the floor plan for current details.';
    $('#gestures').textContent='Earlier views · See updated plans';
    $('#gestures').classList.add('still');
    const views=all('#previews img[data-tall]').map(img=>({img,wide:img.src,tall:img.dataset.tall}));
    const plotImage=$('#previews img[data-view="plot"]'),widePlot=plotImage.src;
    let portrait=false,tallPlot=false;
    return panZoom($('#scene'),preview,(w,h,zoom,tx,ty)=>{
      if(!w||!h)return;
      // Both crops share the same horizontal field of view and centre.
      if(portrait!==(w/h<1440/725)){
        portrait=!portrait;
        preview.classList.toggle('portrait',portrait);
        for(const view of views)view.img.src=portrait?view.tall:view.wide;
      }
      if(tallPlot!==(w<h)){
        tallPlot=w<h;
        plotImage.src=tallPlot?plotImage.dataset.portrait:widePlot;
      }
      const vertical=mode==='plot'&&tallPlot;
      const [pw,ph]=vertical?[800,1250]:[1440,725];
      const {azimuth,elevation,position,camera}=mode==='walk'?walkView(THREE,heaterViews[room]?.room??room):houseView(THREE,mode,vertical);
      position(pw,ph,1,0,0,azimuth,elevation);
      const exterior=mode==='outside'||mode==='garden';
      const scale=zoom*(portrait&&exterior?Math.max(w,h/2)/pw:Math.min(w/pw,h/ph));
      const project=(x,y,z)=>{
        const point=new THREE.Vector3(x,y,z).project(camera);
        return [w/2+tx+pw/2*scale*point.x,h/2+ty-ph/2*scale*point.y];
      };
      updatePins({azimuth,elevation,project,camera});
    });
  }
  function startViewer(){
    if(viewer||!['model','walk'].includes(page))return;
    try{viewer=modelViewer(canvas,c=>{preview.hidden=true;updatePins(c)},mode)}
    catch(err){console.warn('Using rendered house views.',err)}
    if(!viewer)viewer=stillViewer();
    else {
      if(mode==='walk'&&room!=='living')viewer.reset(mode,room);
      viewer.setShutters(shuttersClosed);
      canvas.addEventListener('webglcontextlost',event=>{
        event.preventDefault();preview.hidden=false;canvas.hidden=true;
        pins.hidden=true;hideDetail();
      });
      canvas.addEventListener('webglcontextrestored',()=>{
        canvas.hidden=false;pins.hidden=$('#markers').getAttribute('aria-pressed')!=='true';
        viewer.resize();viewer.reset(mode,room);
      });
    }
  }
  function showPreview(){
    const overhead=['inside','cutaway','plot'].includes(mode);
    $('#shutters').hidden=overhead||mode==='walk';
    $('#scene').classList.toggle('overhead',overhead);
    const name=mode==='walk'?'walk-'+(heaterViews[room]?.room??room):mode+(!overhead&&shuttersClosed?'-closed':'');
    all('#previews img').forEach(img=>img.hidden=img.dataset.view!==name);
  }
  $('#shutters').onclick=()=>{
    hideDetail();
    shuttersClosed=!shuttersClosed;
    const toggle=$('#shutters'),action=shuttersClosed?'Open':'Close';
    pressed(toggle,shuttersClosed);
    toggle.title=action+' all five shutters on the north, east and west windows';
    toggle.setAttribute('aria-label',action+' five insulated shutters');
    $('#shutters span').textContent=shuttersClosed?'Closed':'Open';
    showPreview();
    viewer?.setShutters?.(shuttersClosed);
  };
  all('[data-mode]').forEach(button=>button.onclick=()=>{
    mode=button.dataset.mode;
    if(mode==='plot'||location.hash==='#plot')history.replaceState(null,'',mode==='plot'?'#plot':'#model');
    hideDetail();
    lastMode=mode;showPreview();
    select('#modes','mode',mode);
    viewer?.reset(mode);
  });
  for(const id of ['pl-indoor','pl-outdoor'])$('#'+id).onchange=()=>{
    history.replaceState(null,'',id==='pl-indoor'?'#plumbing':'#garden-pipes');
  };
  const planView=panZoom($('#drawing'),$('#drawing>svg'));
  const currentViewer=()=>page==='plan'?planView:viewer;
  $('#plus').onclick=()=>currentViewer()?.magnify(1.23);
  $('#minus').onclick=()=>currentViewer()?.magnify(1/1.23);
  $('#reset').onclick=()=>{hideDetail();currentViewer()?.reset()};
  // The walkthrough reuses the 3D scene and keeps its own pose and controls.
  const held=new Map(), walkKeys={KeyW:'forward',KeyS:'back',KeyA:'left',KeyD:'right',
    ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'turnLeft',ArrowRight:'turnRight'};
  let walkFrame=0,lastTick=0;
  for(const [key,name] of Object.entries(walkRooms))$('#walkRoom').add(new Option(name,key));
  const faces=document.createElement('optgroup');
  faces.label='Masonry heater';
  for(const [key,face] of Object.entries(heaterViews))faces.append(new Option(face.label,key));
  $('#walkRoom').append(faces);
  $('#walkRoom').value=room;
  function enterRoom(){
    stopWalk();
    room=$('#walkRoom').value;
    history.replaceState(null,'',heaterViews[room]?'#'+room:'#walk');
    showPreview();
    viewer?.reset('walk',room);
    if(!canvas.hidden)canvas.focus({preventScroll:true});
  }
  $('#walkRoom').onchange=$('#restartWalk').onclick=enterRoom;
  $('#walkMap').onclick=e=>pressed(e.currentTarget,e.currentTarget.getAttribute('aria-pressed')!=='true');
  function stopWalk(){
    held.clear();cancelAnimationFrame(walkFrame);walkFrame=0;
    all('[data-walk]').forEach(b=>b.classList.remove('down'));
  }
  function tickWalk(now){
    if(!held.size||page!=='walk'||main.inert||!viewer?.move)return stopWalk();
    const dt=Math.max(.001,Math.min(.10,(now-lastTick)*.001));lastTick=now;
    const has=key=>Number([...held.values()].includes(key));
    const f=has('forward')-has('back'),r=has('right')-has('left');
    const speed=1.38*dt/Math.max(1,Math.hypot(f,r));
    viewer.move(f*speed,r*speed,dt*1.72*(has('turnLeft')-has('turnRight')));
    walkFrame=requestAnimationFrame(tickWalk);
  }
  function hold(key,action){
    held.set(key,action);
    if(!walkFrame){
      lastTick=performance.now()-42;
      tickWalk(performance.now());
    }
  }
  all('[data-walk]').forEach(button=>{
    button.onpointerdown=e=>{
      e.preventDefault();button.setPointerCapture(e.pointerId);
      button.classList.add('down');hold(e.pointerId,button.dataset.walk);
    };
    button.onpointercancel=button.onlostpointercapture=button.onpointerup=e=>{
      button.classList.remove('down');held.delete(e.pointerId);
    };
    button.onclick=e=>{
      if(e.detail===0){
        const d=button.dataset.walk;
        viewer?.move?.(d==='forward'?.2:d==='back'?-.2:0,d==='right'?.2:d==='left'?-.2:0,0);
      }
    };
  });
  document.addEventListener('keydown',e=>{
    if(page!=='walk'||main.inert||!viewer?.move||e.target=== $('#walkRoom')||e.ctrlKey||e.altKey||e.metaKey)return;
    if(walkKeys[e.code]){e.preventDefault();hold(e.code,walkKeys[e.code])}
    if(e.code==='Digit0')enterRoom();
  });
  document.addEventListener('keyup',e=>held.delete(e.code));
  window.addEventListener('blur',stopWalk);
  document.addEventListener('visibilitychange',stopWalk);
  all('[data-layer]').forEach(b=>b.onclick=()=>{
    const layer=$('#'+b.dataset.layer), enabled=layer.style.display==='none';
    layer.style.display=enabled?'':'none';
    pressed(b,enabled);
    if(b.dataset.layer==='airflow'){
      const link=$('#planLink');
      for(const el of all('#fp-bedroom-swings,#fp-area-note'))el.style.display=enabled?'none':'';
      link.href=enabled?'#systems':'#measurements';
      link.firstChild.nodeValue=enabled?'Bedroom heating ':'Measurements ';
      $('#readout').textContent=enabled
        ?'Winter concept · Orange shows warm air above each door. Blue shows the low return through the closed door.'
        :'Select a room to inspect its area and use.';
      all('[data-room]').forEach(el=>{el.classList.remove('selected');pressed(el,false)});
    }
  });
  const roomNotes={
    pantry:'Pantry with a chest freezer, shelves and a direct door to the kitchen.',
    kitchen:'1.02 m of exposed heater masonry on the east side. The 2.32 m counter holds the hob, oven, sink and dishwasher. Insulated north shutter.',
    utility:'Inverter west. The wall-mounted cylinder sits above the pumps in the east wet bay. Keep the loading aisle clear.',
    heater:'Core area only. The 2.04 × 1.30 m casing forms the kitchen and bathroom walls. Load and service from the utility room.',
    bath:'46 cm of exposed heater masonry beside the door. Washer in an 80 × 80 cm bay with accessible shutoff and trap. Insulated north shutter.',
    wc:'High east window, 0.60 × 0.55 m, for occasional airing. Privacy glass, insulated shutter and continuous extract.',
    wardrobe:'The 2.20 m² label is from the sketch. The drawn return measures about 1.85 m². Check the cabinetry layout.',
    west:'South glazing and a shuttered west window. Trial high duct from the hall with a low door return.',
    east:'The 14.81 m² sketch label differs from the drawn 14.99 m². Check the wardrobe return. South glazing and shuttered east window.',
    entry:'South vestibule with two successive doors.',
    living:'South glazing and a fire view through sealed ceramic glass. Verify usable living area.'
  };
  all('[data-room]').forEach(room=>{
    const d=room.dataset;
    room.tabIndex=0;
    room.setAttribute('role','button');
    room.setAttribute('aria-label',d.name+', '+d.area+' square metres');
    pressed(room,false);
    room.onclick=()=>{
      all('[data-room]').forEach(el=>{el.classList.toggle('selected',el===room);pressed(el,el===room)});
      const name=document.createElement('strong');
      const estimate=['kitchen','utility','bath'].includes(d.room);
      name.textContent=d.name+' · '+(estimate?'≈ ':'')+d.area+' m²';
      $('#readout').replaceChildren(name,roomNotes[d.room]);
    };
    room.onkeydown=e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();room.onclick()}
    };
  });

  // Local solar noon, true-south profile. Use representative declinations for each month.
  const month=$('#month'),depth=$('#depth');
  function solarStudy(){
    const i=+month.value, overhang=+depth.value;
    const date=['21 Jan','21 Feb','Equinox · Mar','21 Apr','21 May','Solstice · Jun','21 Jul','21 Aug','Equinox · Sep','21 Oct','21 Nov','Solstice · Dec'][i];
    const altitude=90-46.54+[-20.0,-10.9,0,11.8,20.2,23.44,20.4,12.0,0,-10.9,-20.0,-23.44][i];
    const slope=Math.tan(altitude*Math.PI/180);
    const drop=overhang*slope;
    const shaded=clamp((drop-.35)/1.8,0,1);
    $('#altitude').textContent=altitude.toFixed(1)+'°';
    $('#shaded').textContent=Math.round(100*shaded)+'%';
    $('#sunlit').textContent=(100-Math.round(100*shaded))+'%';
    $('#dateText').textContent=date;$('#depthText').textContent=overhang.toFixed(2)+' m';
    month.setAttribute('aria-valuetext',date);depth.setAttribute('aria-valuetext',$('#depthText').textContent);
    const scale=244/2.6,edge=271-overhang*scale, shadow=89+drop*scale;
    const rayStartX=Math.max(16,edge-56/slope),rayStartY=89-(edge-rayStartX)*slope;
    const rayEndY=Math.min(shadow,344),rayEndX=edge+(rayEndY-89)/slope;
    const path=(id,segments)=>$('#'+id).setAttribute('d',segments);
    path('roofLine','M'+edge+' 89v-11h152v11Z M267 78H630V89H267Z');
    path('projectionLine','M'+edge+' 77V60m0 7H271m-4 4 8-8M'+(edge-4)+' 71l8-8');
    $('#projectionText').setAttribute('x',(edge+271)/2);$('#projectionText').textContent=$('#depthText').textContent;
    $('#sunDisc').setAttribute('cx',rayStartX);$('#sunDisc').setAttribute('cy',rayStartY);
    path('sunRay','M'+rayStartX+' '+rayStartY+' L'+rayEndX+' '+rayEndY);
    const top=clamp(shadow,123,291);
    const topHit=Math.min(630,271+(333-top)/slope);
    const farY=Math.min(333,top+359*slope);
    const lowerHit=271+(333-291)/slope;
    path('lightBeam',top<291?'M271 '+top+' L'+topHit+' '+farY+' V333 H'+lowerHit+' L271 291Z':'');
    path('windowShade','M271 123V'+top);
  }
  depth.oninput=month.oninput=solarStudy;
  $('#restore').onclick=()=>{month.value=5;depth.value=.95;solarStudy()};
  solarStudy();

  const waterStates={
    rain:['Rainwater','The WC pump draws from the buried rainwater cistern. The well supplies the kitchen, bathroom and hot water cylinder.'],
    low:['Well via air gap','The garden branch closes. Well water drops into a small backup tank across the air gap. The pump returns to rainwater when the cistern recovers.'],
    fault:['No refill','With the WC pump off, only the water already in the flush tank is available. The separate well supply can still serve the taps if it has power.']
  };
  function showSupply(state){
    select('#waterModes','supply',state);
    $('.water-demo').dataset.state=state;
    $('#supplyStatus').textContent=waterStates[state][0];
    $('#supplyNote').textContent=waterStates[state][1];
  }
  all('[data-supply]').forEach(button=>button.onclick=()=>showSupply(button.dataset.supply));
  showSupply('rain');
  function rainBudget(){
    const mm=Number($('#rainfall').value),litres=15.13*8.96*.8*mm;
    const storage=+$('#storage').value, occupants=+$('#occupants').value, flush=+$('#flushVolume').value;
    const daily=occupants*5*flush, stored=Math.min(storage,litres);
    $('#rainDepth').textContent=mm+' mm';
    $('#rainYield').textContent=(litres/1000).toFixed(2)+' m³';
    $('#storageText').textContent=storage.toLocaleString('en-GB')+' L';
    $('#occupantsText').textContent=occupants;
    $('#flushText').textContent=flush+' L';
    $('#wcDemand').textContent=daily+' L/day';
    $('#wcDays').textContent=(stored/daily).toFixed(1)+' days';
    $('#retained').textContent=Math.round(stored).toLocaleString('en-GB')+' L retained above the cut-off';
    all('.rain input').forEach(el=>el.setAttribute('aria-valuetext',$('.range-label output[for="'+el.id+'"]').textContent));
  }
  all('.rain input').forEach(el=>el.oninput=rainBudget);
  rainBudget();

  const modal=$('#lightbox'),photo=$('#lightbox img'),sketches=all('#gallery img');
  let imageIndex=0;
  function openDrawing(n){
    imageIndex=(n+sketches.length)%sketches.length;
    const reference=sketches[imageIndex];
    photo.src=reference.src;photo.alt=reference.alt;
    photo.classList.remove('big');
    $('.dialog-title strong').textContent=photo.alt;
    if(!modal.open)modal.showModal();
  }
  all('[data-enlarge]').forEach(el=>el.onclick=e=>{e.preventDefault();openDrawing(+el.dataset.enlarge)});
  all('[data-step]').forEach(el=>el.onclick=()=>openDrawing(imageIndex+Number(el.dataset.step)));
  photo.onclick=()=>photo.classList.toggle('big');
  $('#closeLightbox').onclick=()=>modal.close();
  modal.onclick=e=>{if(e.target===modal)modal.close()};
  document.addEventListener('keydown',e=>{
    if(modal.open) {
      if(e.key==='ArrowRight')openDrawing(imageIndex+1);
      if(e.key==='ArrowLeft')openDrawing(imageIndex-1);
    }else if(e.key==='Escape'){
      if(body.classList.contains('nav-open'))$('#closeNav').click();
      else if(activePin)hideDetail();
      else focusView(false);
    }
  });
  route();
})();

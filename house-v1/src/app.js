(() => {
  const $ = sel => document.querySelector(sel);
  const all = sel => [...document.querySelectorAll(sel)];
  const pages = {
    model: ['Passive House', ''],
    plan: ['Floor plan', 'Ground floor · Dimensions in metres'],
    electrics: ['Electrical plan', 'Outlets, lighting and accessible cable routes'],
    site: ['Site plan', '1,000 m² · Illustrative 25 × 40 m plot'],
    water: ['Water & drainage', 'Well supply, rainwater flushing and frost protection'],
    maintenance: ['Maintenance', 'Accessible pipework and inspection points'],
    solar: ['Solar study', 'South elevation · 46.54° N reference latitude'],
    brief: ['Design brief', 'Project requirements and verification'],
    measurements: ['Measurements', 'Room areas and proposed openings'],
    materials: ['Materials', 'Proposed build-ups and selection criteria'],
    installation: ['Installation', 'Envelope details and inspection sequence'],
    systems: ['Energy systems', 'Wood heating, hot water and roof solar'],
    sketches: ['Source sketches', 'Five studies from the original design']
  };
  const main=$('main'), body=document.body, title=$('#title'), subtitle=$('#subtitle');
  const locationLine=subtitle.innerHTML, compact=matchMedia('(max-width: 900px)');
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const pressed=(el,state)=>el.setAttribute('aria-pressed',String(state));
  function select(group,key,selected) {
    all(group+' button').forEach(button=>pressed(button,button.dataset[key]===selected));
  }
  let page='', viewer=null, mode='outside';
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
  function route(){
    const hash=location.hash.slice(1);
    const next=Object.hasOwn(pages,hash)?hash:'model';
    const isViewer=next==='model'||next==='plan';
    menu(false);
    focusView(false);
    hideDetail();
    main.dataset.page=page=next;
    all('.view').forEach(el=>el.hidden=el.id!==page);
    all('nav a').forEach(link=>{
      if(link.hash==='#'+page)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    title.textContent=pages[page][0];
    document.title=pages[page][0]+' · Casa Mureș';
    if(page==='model')subtitle.innerHTML=locationLine;
    else subtitle.textContent=pages[page][1];
    all('[data-for]').forEach(el=>el.hidden=el.dataset.for!==page);
    $('#full').hidden=$('#zoom').hidden=!isViewer;
    $('#print').hidden=page==='model';
    $('#'+page).scrollTop=0;
    if(page==='model') {
      if(!viewer)requestAnimationFrame(startViewer);
      else viewer.resize();
    }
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
    select('#sections','detail',id);
    all('[data-diagram]').forEach(el=>el.hidden=el.dataset.diagram!==id);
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
    pv: [[.97,4.04,2.75], 'South roof array','Twelve 460 W modules give 5.52 kWp DC. Surplus electricity can heat the water cylinder.','systems'],
    sun: [[-4.67,1.31,3.54], 'South glazing','A 0.95 m overhang shades this opening at midsummer noon. Compare double and triple glazing for winter comfort.','solar'],
    wall: [[7.11,1.48,-.64], 'Insulated wall','Keep the outer insulation continuous over ring beams and the slab edge. Seal the inside with continuous plaster.','installation'],
    gutter: [[-6.92,1.56,-3.76], 'Roof drainage','Both roof slopes feed the buried cistern. Filtered rainwater can supply the toilet through its own pump.','water'],
    kitchen: [[-1.70,1.16,-3.65], 'Kitchen garden door','The kitchen exit shifts 0.67 m west to make space for the inverter bay. Keep the sill insulated and drained.','installation'],
    service: [[.30,1.16,-3.65], 'Heater room entrance','The garden door serves the pumps and inverter. Keep the path to the wood loading hatch clear.','maintenance'],
    north: [[3.98,1.68,-3.65], 'North windows','Keep a small window in the kitchen and bathroom. The original drawing had four rear windows.','measurements'],
    pantry: [[-5.68,.96,-2.76], 'Cămară cu congelator','The 4.88 m² pantry opens directly into the kitchen. Keep the freezer lid, socket and ventilation clear.','plan'],
    electric: [[-.74,1.77,-2.51], 'PV inverter','The west bay in the heater room keeps the inverter away from the pumps. Check heat, dust and service clearances. Battery siting needs separate review.','systems'],
    pumps: [[1.27,1.14,-2.57], 'Water pumps','The east bay holds the rainwater station and well pressure equipment. Keep service panels and valves accessible from the garden door.','water'],
    stove: [[.52,2.22,-1.03], 'Masonry heater','The 1.77 m² heater allocation sits beside the utility room. Confirm its weight, output and clearances.','systems'],
    mass: [[1.14,.05,.80], 'Heat-storing floor','Dark matt tiles absorb winter sun and transfer heat to the screed or concrete below.','materials'],
    cylinder: [[3.34,1.84,-1.46], 'Hot water cylinder','Trial 0.80 × 0.80 m space next to the bathroom wall. Keep the service face and replacement route clear. Verify the appliance and electrical zones.','systems'],
    bedroom: [[4,.78,1.36], 'Bedroom 2','14.81 m² on the original drawing. Check overheating and room temperature with the door closed.','plan']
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
      $('#annotation a').textContent=pages[target][0]+' →';
      $('#annotation a').href='#'+target;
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
    const show=mode==='inside'?['pantry','electric','pumps','stove','mass','cylinder','bedroom']:[
      ...(front>.18?['pv']:[]),
      ...(front>.44 && elevation<.83?['sun']:[]),
      ...(side>.25 && elevation<.96?['wall']:[]),
      ...(front<-.57 && elevation<.82?['kitchen','service','north','gutter']:[])
    ];
    const placed=[];
    for(const [key,[point]] of Object.entries(info)) {
      const pin=$('#pin-'+key);
      const [x,y]=project(...point);
      pin.hidden=!show.includes(key)||x<15||x>width-15||y<17||y>height-17||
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
    $('#gestures').textContent='Rendered views · WebGL unavailable';
    $('#gestures').classList.add('still');
    const views=all('#previews img[data-tall]').map(img=>({img,wide:img.src,tall:img.dataset.tall}));
    let portrait=false;
    return panZoom($('#scene'),preview,(w,h,zoom,tx,ty)=>{
      if(!w||!h)return;
      // Both crops share the same horizontal field of view and centre.
      if(portrait!==(w/h<1440/725)){
        portrait=!portrait;
        preview.classList.toggle('portrait',portrait);
        for(const view of views)view.img.src=portrait?view.tall:view.wide;
      }
      const {azimuth,elevation,position,camera}=houseView(THREE,mode);
      position(1440,725,1,0,0,azimuth,elevation);
      const scale=zoom*(portrait&&mode!=='inside'?Math.max(w,h/2)/1440:Math.min(w/1440,h/725));
      const project=(x,y,z)=>{
        const point=new THREE.Vector3(x,y,z).project(camera);
        return [w/2+tx+720*scale*point.x,h/2+ty-362.5*scale*point.y];
      };
      updatePins({azimuth,elevation,project});
    });
  }
  function startViewer(){
    if(viewer||page!=='model')return;
    try{viewer=modelViewer(canvas,c=>{preview.hidden=true;updatePins(c)},mode)}
    catch(err){console.warn('Using rendered house views.',err)}
    if(!viewer)viewer=stillViewer();
    else {
      canvas.addEventListener('webglcontextlost',event=>{
        event.preventDefault();preview.hidden=false;canvas.hidden=true;
        pins.hidden=true;hideDetail();
      });
      canvas.addEventListener('webglcontextrestored',()=>{
        canvas.hidden=false;pins.hidden=$('#markers').getAttribute('aria-pressed')!=='true';
        viewer.resize();viewer.reset(mode);
      });
    }
  }
  all('[data-mode]').forEach((button,index)=>button.onclick=()=>{
    mode=button.dataset.mode;
    hideDetail();
    all('#previews img').forEach((img,i)=>img.hidden=index!==i);
    select('#modes','mode',mode);
    viewer?.reset(mode);
  });
  const planView=panZoom($('#drawing'),$('#drawing>svg'));
  const currentViewer=()=>page==='plan'?planView:viewer;
  $('#plus').onclick=()=>currentViewer()?.magnify(1.23);
  $('#minus').onclick=()=>currentViewer()?.magnify(1/1.23);
  $('#reset').onclick=()=>{hideDetail();currentViewer()?.reset()};
  all('[data-layer]').forEach(b=>b.onclick=()=>{
    const layer=$('#'+b.dataset.layer), enabled=layer.style.display==='none';
    layer.style.display=enabled?'':'none';
    pressed(b,enabled);
  });
  const roomNotes={
    pantry:'Pantry with a chest freezer, shelves and a direct door to the kitchen.',
    kitchen:'Well-fed sink, pantry door and garden exit. Check the shorter worktop.',
    utility:'Inverter west, pumps east. Keep the wood loading aisle clear. Verify fit and fire separation.',
    heater:'Wood loading from the north only. Closed radiant face toward the living room.',
    bath:'Tested well water serves the basin, shower and hot water cylinder (DHW).',
    wc:'Rainwater for flushing, with automatic well backup across a physical air gap.',
    wardrobe:'Storage along the north wall of Bedroom 2.',
    west:'South and west glazing. Provide exterior shade for late sun.',
    east:'South and east glazing. Check morning heat gain.',
    entry:'South vestibule with two successive doors.',
    living:'South glazing and a radiant heater face. Verify usable living area.'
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

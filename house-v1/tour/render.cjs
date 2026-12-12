// Run from house-v1. Frames and synthesis files stay outside the published site.
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const preview=process.argv.includes('--preview'),bake=process.argv.includes('--geometry');
const stills=process.argv.includes('--stills');
const out=path.join(process.argv[2],stills?'stills':preview?'preview':'frames');
fs.mkdirSync(out,{recursive:true});
const cues=require('./script.json');
const read64=name=>fs.readFileSync(name).toString('base64');

(async()=>{
  const browser=await chromium.launch({
    executablePath:process.env.BROWSER || undefined,
    args:['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl','--enable-unsafe-swiftshader']
  });
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    page.on('pageerror',console.error);
    page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,320))});
    await page.setContent('<style>body{margin:0}canvas{width:100%;height:100%}</style><canvas></canvas>');
    await page.evaluate(async ({fonts,images})=>{
      for(const [name,data] of fonts){
        const face=new FontFace('Inter','url(data:font/woff2;base64,'+data+')',{weight:'100 900',
          unicodeRange:name==='ext'?'U+0100-024F':'U+0000-00FF,U+2000-2FFF'});
        document.fonts.add(await face.load());
      }
      for(const [id,data] of images){
        const img=Object.assign(new Image(),{src:'data:image/webp;base64,'+data,id,hidden:true});
        document.body.appendChild(img); await img.decode();
      }
    },{
      fonts:['latin','ext'].map(id=>[id,read64('assets/vendor/inter-latin'+(id==='ext'?'-ext':'')+'-wght-normal.woff2')]),
      images:[['meadow','meadow'],['lawn','turf'],...(bake?[]:[['bounce','bounce']])].map(([id,f])=>[id,read64('assets/'+f+'.webp')])
    });
    for(const file of ['assets/vendor/three.min.js','src/plants.js','src/plot.js','src/finish.js',
      'src/house.js','src/walk.js','src/viewer.js','tour/shots.js']){
      await page.addScriptTag({content:fs.readFileSync(file,'utf-8').replace('export function','function')});
    }
    if(bake){
      const layout=await page.evaluate(()=>{
        const house=createHouse(THREE,()=>{});
        const ceiling=new THREE.Mesh(new THREE.BoxGeometry(14.20,.10,7.3),new THREE.MeshLambertMaterial());
        ceiling.position.y=2.65;
        const {triangles,...layout}=roomLighting(THREE,house,ceiling);
        const parts=[];
        for(const buffer of triangles){
          const bytes=new Uint8Array(buffer.buffer);
          for(let offset=0;offset<bytes.length;offset+=32768)
            parts.push(String.fromCharCode(...bytes.subarray(offset,offset+32768)));
        }
        return {...layout,bytes:btoa(parts.join(''))};
      });
      const {bytes,...atlas}=layout;
      fs.writeFileSync(path.join(process.argv[2],'rooms.f32'),Buffer.from(bytes,'base64'));
      fs.writeFileSync(path.join(process.argv[2],'atlas.json'),JSON.stringify(atlas));
      return;
    }
    await page.evaluate(script=>{
      const canvas=document.querySelector('canvas');
      const viewer=window.viewer=modelViewer(canvas,()=>{window.camReady=true});
      if(!viewer)throw Error('WebGL 2 required');
      window.capture=makeFilm(canvas,viewer,script);
    },cues);
    await page.waitForFunction(()=>window.camReady);
    if(stills){
      for(const [width,height,modes] of [
        [1440,725,['plot','inside','cutaway','kitchen','kitchen-closed']],
        [800,1250,['plot-tall']],
        [1440,725,['walk-living','walk-kitchen','walk-entry','walk-west','walk-east',
                   'walk-bath','walk-wc','walk-pantry','walk-utility']]
      ]){
        await page.setViewportSize({width,height});
        for(const name of modes){
          const png=await page.evaluate(name=>{
            const [mode,room]=name.split('-');
            const canvas=document.querySelector('canvas');
            viewer.resize();
            viewer.setShutters(room==='closed');
            viewer.reset(mode,mode==='walk'?room:'living');
            const copy=Object.assign(document.createElement('canvas'),{width:canvas.width,height:canvas.height});
            const render=frameReader(canvas,copy.getContext('2d',{willReadFrequently:true}),true);
            render(()=>viewer.render(),name);
            return copy.toDataURL('image/png').split(',')[1];
          },name);
          fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(png,'base64'));
        }
      }
      return;
    }
    const frames=preview?cues.flatMap(({frame},i)=>[.13,.53,.96].map(t=>frame+Math.floor(((cues[i+1]?.frame??720)-frame)*t)))
      :Array.from({length:720},(_,i)=>i);
    for(const frame of frames){
      const jpeg=await page.evaluate(([i,preview])=>window.capture(i,preview),[frame,preview]);
      fs.writeFileSync(path.join(out,String(frame).padStart(4,'0')+'.jpg'),Buffer.from(jpeg,'base64'));
      if(preview || frame%48===0)console.log(frame);
    }
  }finally{await browser.close()}
})();

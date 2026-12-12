function createTour(){
  const player=document.querySelector('#tourPlayer'),video=player.querySelector('video');
  const get=id=>document.getElementById('tour'+id);
  const play=get('Play'),volume=get('Volume'),expand=get('Expand'),seek=get('Seek');
  const sound=get('Sound'),start=get('Start'),caption=get('Caption');
  const script=JSON.parse(get('Script').textContent);
  let active=false,attempt=0,autoplayMuted=false,current=-1,animation;
  const time=s=>'0:'+String(Math.floor(s)).padStart(2,'0');
  get('Download').href=video.src;
  const chapters=script.map(({title,frame})=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=title;
    button.title='Play from '+time(frame/24);
    button.onclick=()=>{video.currentTime=frame/24;begin()};
    get('Chapters').appendChild(button);
    return button;
  });
  function icon(button,id,label){
    button.querySelector('use').setAttribute('href','#i-'+id);
    button.title=label;
    button.setAttribute('aria-label',label);
  }
  function controls(){
    icon(play,video.ended?'reset':video.paused?'play':'pause',video.ended?'Replay tour':video.paused?'Play tour':'Pause tour');
    icon(volume,video.muted?'muted':'sound',video.muted?'Unmute narration':'Mute narration');
    sound.hidden=!autoplayMuted||!video.muted;
    start.hidden=!video.paused||video.ended||!!video.error;
  }
  function sync(){
    const t=video.currentTime;
    seek.value=t;
    seek.style.setProperty('--played',(t/30*100)+'%');
    const clock=time(t);
    if(get('Time').textContent!==clock){
      get('Time').textContent=clock;
      seek.setAttribute('aria-valuetext',clock+' of 0:30');
    }
    const index=script.reduce((j,cue,i)=>t*24+.001>=cue.frame?i:j,0);
    if(current!==index){
      current=index;
      chapters.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
      caption.textContent=script[index].line;
    }
  }
  function tick(){
    sync();
    if(!video.paused)animation=requestAnimationFrame(tick);
  }
  function failed(){
    if(!video.error)return;
    cancelAnimationFrame(animation);
    caption.textContent='This browser cannot play the film. Download the MP4 to watch it in a video player.';
    sound.hidden=start.hidden=true;
    player.querySelector('.tour-tools').hidden=get('Chapters').hidden=true;
  }
  async function begin(auto=false){
    const token=++attempt;
    try{
      await video.play();
    }catch(error){
      if(!active||token!==attempt)return;
      if(auto&&error.name==='NotAllowedError'&&!video.muted){
        video.muted=autoplayMuted=true;
        controls();
        return begin();
      }
      failed();
      controls();
    }
  }
  function toggle(){
    if(video.paused)begin();
    else video.pause();
  }
  video.onclick=play.onclick=start.onclick=toggle;
  seek.oninput=()=>{video.currentTime=Number(seek.value);sync()};
  sound.onclick=()=>{
    autoplayMuted=video.muted=false;
    video.currentTime=0;
    begin();
  };
  volume.onclick=()=>{
    autoplayMuted=false;
    video.muted=!video.muted;
  };
  video.onvolumechange=controls;
  video.onplay=()=>{cancelAnimationFrame(animation);controls();tick()};
  video.onpause=video.onended=()=>{cancelAnimationFrame(animation);controls();sync()};
  video.onseeked=sync;
  video.onerror=failed;
  expand.hidden=!document.fullscreenEnabled&&!video.webkitEnterFullscreen;
  expand.onclick=()=>{
    if(document.fullscreenElement)document.exitFullscreen();
    else if(document.fullscreenEnabled)player.requestFullscreen();
    else video.webkitEnterFullscreen();
  };
  document.addEventListener('fullscreenchange',()=>icon(expand,document.fullscreenElement?'shrink':'expand',
    document.fullscreenElement?'Exit full screen':'Full screen'));
  icon(expand,'expand','Full screen');
  return show=>{
    if(active===show)return;
    active=show;
    if(!active){
      ++attempt;
      video.pause();
      return;
    }
    if(video.error)return failed();
    if(autoplayMuted)autoplayMuted=video.muted=false;
    video.currentTime=0;
    sync();controls();
    begin(true);
  };
}

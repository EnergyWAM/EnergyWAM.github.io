import {initForecasts} from './forecasts';
import {videoAsset} from '../data/media';

const $=<T extends HTMLElement=HTMLElement>(selector:string,root:ParentNode=document)=>root.querySelector<T>(selector)!;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const mobile=matchMedia('(max-width: 700px)');
const media=(url:string)=>(window as Window & {media?:Record<string,string>}).media?.[url]||url;

function trackScene(video:HTMLVideoElement,jump:(start:number)=>void){
  const scenes=Array.from(document.querySelectorAll<HTMLElement>('.teaser-scenes [data-start]'));
  let active=scenes[0];
  function show(time:number){
    let next=scenes[0];
    for(const scene of scenes){
      if(time<Number(scene.dataset.start))break;
      next=scene;
    }
    if(next===active)return;
    active.removeAttribute('aria-current');
    next.setAttribute('aria-current','step');
    active=next;
  }
  for(const scene of scenes){
    const start=Number(scene.dataset.start);
    const control=scene.querySelector('button')||scene;
    control.addEventListener('click',()=>{
      show(start);
      jump(start);
    });
  }
  video.addEventListener('emptied',()=>show(0));
  for(const event of ['loadeddata','seeked','pause']){
    video.addEventListener(event,()=>show(video.currentTime));
  }
  // WebKit can emit only timeupdate for consecutive seeks while paused.
  const frameSync=typeof video.requestVideoFrameCallback==='function';
  video.addEventListener('timeupdate',()=>{
    if(!frameSync||video.paused)show(video.currentTime);
  });
  if(frameSync){
    const onFrame:VideoFrameRequestCallback=(_,frame)=>{
      // Firefox can report cumulative frame timestamps when a video loops.
      const position=frame.mediaTime % video.duration;
      show(!video.paused&&Number.isFinite(position) ? position : video.currentTime);
      video.requestVideoFrameCallback(onFrame);
    };
    video.requestVideoFrameCallback(onFrame);
  }
}

function playback(root:HTMLElement){
  const video=$<HTMLVideoElement>('video',root);
  const button=$<HTMLButtonElement>('button',root);
  const error=$('.error',root);
  const name=root.dataset.movie!;
  const codecs=video.canPlayType('video/webm; codecs="vp9"')?['webm','mp4']:['mp4','webm'];
  let formats=codecs.slice();
  let source='';
  let visible=false,requested=!reduced.matches,loaded=false;
  let pendingSeek=0;
  video.muted=true;
  video.defaultMuted=true;
  video.onloadedmetadata=()=>{
    if(pendingSeek>0&&Number.isFinite(video.duration)&&pendingSeek<video.duration){
      video.currentTime=pendingSeek;
    }
    pendingSeek=0;
  };
  function chooseSource(){
    const next=mobile.matches?(name==='energy'?'portrait':name+'-mobile'):name;
    if(source===next)return;
    const switched=source!=='';
    source=next;
    if(name==='energy'||!video.hasAttribute('data-poster'))video.poster=media(videoAsset(source+'.webp'));
    else video.dataset.poster=videoAsset(source+'.webp');
    formats=codecs.slice();
    button.hidden=false;
    error.hidden=true;
    if(loaded){
      const resume=Number.isFinite(video.currentTime)&&video.currentTime>0?video.currentTime:0;
      pendingSeek=switched?resume:0;
      video.removeAttribute('src');
      video.load();
      loaded=false;
    }
    sync();
  }
  function state(playing:boolean){
    button.dataset.playing=String(playing);
    button.setAttribute('aria-label',(playing?'Pause ':'Play ')+(name==='energy'?'planning demo':root.dataset.label+' video'));
  }
  state(false);
  function load(){
    video.src=media(videoAsset(source+'.'+formats.shift()));
    loaded=true;
  }
  function sync(){
    const play=visible&&requested&&!document.hidden;
    video.autoplay=play;
    if(!play){video.pause();return}
    if(!loaded)load();
    void video.play().catch(()=>state(!video.paused));
  }
  if(name==='energy'){
    trackScene(video,start=>{
      if(!loaded){
        pendingSeek=start;
        load();
        if(visible&&requested&&!document.hidden)sync();
        return;
      }
      if(video.readyState>=1){
        pendingSeek=0;
        video.currentTime=start;
      }else{
        pendingSeek=start;
      }
    });
  }
  video.onplaying=()=>{if(visible&&requested&&!document.hidden)state(true);else video.pause()};
  video.onpause=()=>state(false);
  video.onerror=()=>{
    if(formats.length){load();sync();return}
    state(false);button.hidden=true;error.hidden=false;
  };
  chooseSource();
  mobile.addEventListener('change',chooseSource);
  button.onclick=()=>{requested=video.paused;sync()};
  reduced.addEventListener('change',()=>{requested=!reduced.matches;sync()});
  document.addEventListener('visibilitychange',sync);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting&&entry.intersectionRatio>=.05;
    sync();
  },{threshold:[0,.05]}).observe(root);
}

function initBenchmarks(){
  const controls=[...document.querySelectorAll<HTMLButtonElement>('.score[aria-controls]')];
  for(const button of controls){
    const panel=document.getElementById(button.getAttribute('aria-controls')!)!;
    button.onclick=()=>{
      const open=panel.hidden;
      for(const other of controls){
        const selected=other===button && open;
        other.setAttribute('aria-expanded',String(selected));
        document.getElementById(other.getAttribute('aria-controls')!)!.hidden=!selected;
      }
      if(open && panel.getBoundingClientRect().top>window.innerHeight*.55){
        $('.metrics').scrollIntoView({block:'start'});
      }
    };
    panel.onkeydown=event=>{
      if(event.key==='Escape'){
        button.click();
        button.focus();
      }
    };
  }
}

function initFields(){
  const header=$('.field');
  const well=$<HTMLImageElement>('h1 .well');
  const still=well.getAttribute('src')!;
  const loop=media(well.dataset.loop!);
  const sync=()=>{
    const animate=!header.hasAttribute('data-paused')&&!reduced.matches&&!document.hidden;
    const next=animate?loop:still;
    if(well.getAttribute('src')!==next)well.src=next;
  };
  well.onerror=()=>{
    if(well.getAttribute('src')!==still)well.src=still;
  };
  const fields=new IntersectionObserver(entries=>{
    for(const entry of entries){
      entry.target.toggleAttribute('data-paused',!entry.isIntersecting);
      if(entry.target===header)sync();
    }
  });
  document.querySelectorAll('.field,.atmosphere').forEach(el=>fields.observe(el));
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
}

export function init(){
  initFields();
  initBenchmarks();
  initForecasts(media,reduced);
  const posters=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const el=entry.target as HTMLVideoElement;
      if(el.dataset.poster){el.poster=media(el.dataset.poster);delete el.dataset.poster}
      posters.unobserve(el);
    }
  },{rootMargin:'420px'});
  document.querySelectorAll('[data-poster]').forEach(el=>posters.observe(el));
  document.querySelectorAll<HTMLElement>('.movie').forEach(playback);
  const dialog=$<HTMLDialogElement>('dialog');
  $('.framework').onclick=()=>dialog.showModal();
  $('button',dialog).onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  let copyTimer=0;
  $('#copy').onclick=async()=>{
    const code=$('pre code'),label=$('#copy span');
    try{
      await navigator.clipboard.writeText(code.textContent!);
      label.textContent='Copied';
    }catch{
      const range=document.createRange();
      range.selectNodeContents(code);
      const selection=getSelection();
      selection?.removeAllRanges();selection?.addRange(range);
      label.textContent='Selected · use Copy';
    }
    window.clearTimeout(copyTimer);
    copyTimer=window.setTimeout(()=>label.textContent='Copy',2200);
  };
}

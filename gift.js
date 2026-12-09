(() => {
  const dialog = document.getElementById('gift-album');
  const stage = document.getElementById('gift-media-stage');
  const viewport = document.getElementById('gift-media-viewport');
  const counter = document.getElementById('gift-counter');
  const title = document.getElementById('gift-media-title');
  const openButton = document.getElementById('gift-open');
  const closeButton = document.getElementById('gift-close');
  const previous = document.getElementById('gift-prev');
  const next = document.getElementById('gift-next');
  const minus = document.getElementById('gift-minus');
  const plus = document.getElementById('gift-plus');
  const reset = document.getElementById('gift-reset');
  const read = id => {
    try { const list=JSON.parse(document.getElementById(id)?.textContent || '[]'); return Array.isArray(list)?list:[]; }
    catch { return []; }
  };
  const supplied=read('gift-media');
  const validItems = list => list
    .filter(x=>x && typeof x.src==='string' && ((x.type==='image' && /^data:image\/(jpeg|png|webp);base64,/i.test(x.src)) || (x.type==='video' && /^data:video\/(mp4|webm);base64,/i.test(x.src))));
  let items=validItems(supplied.length ? supplied : read('tree-photos').map(p=>({...p,type:'image'})));
  let index=0, scale=1, media=null, lastFocus=null, resumeAudio=null, pinchDistance=0;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function zoomBy(factor) {
    if (!dialog.open || !media) return;
    const old=scale;
    const cx=(viewport.scrollLeft+viewport.clientWidth/2)/Math.max(1,stage.offsetWidth);
    const cy=(viewport.scrollTop+viewport.clientHeight/2)/Math.max(1,stage.offsetHeight);
    scale=clamp(scale*factor,1,4);
    stage.style.width=scale*100+'%'; stage.style.height=scale*100+'%';
    reset.textContent=Math.round(scale*100)+'%';
    minus.disabled=scale<=1; plus.disabled=scale>=4;
    if(old!==scale){viewport.scrollLeft=cx*stage.offsetWidth-viewport.clientWidth/2;viewport.scrollTop=cy*stage.offsetHeight-viewport.clientHeight/2;}
  }
  function stopVideo(){if(media?.tagName==='VIDEO')media.pause();}
  function render(){
    stopVideo(); media=null; stage.replaceChildren(); scale=1; stage.style.width='100%';stage.style.height='100%';viewport.scrollTop=viewport.scrollLeft=0;
    reset.textContent='100%';minus.disabled=true;plus.disabled=!items.length;
    counter.textContent=items.length?(index+1)+' / '+items.length:'♡';
    previous.disabled=next.disabled=items.length<2;
    if(!items.length){title.textContent='一份小小的心意'; const empty=document.createElement('div');empty.className='gift-empty';empty.textContent='愿你收到这个冬天所有的温柔与好运。圣诞快乐 ♡';stage.append(empty);return;}
    const item=items[index];title.textContent=item.name || (item.type==='video'?'我们的影片':'珍藏的回忆');
    media=document.createElement(item.type==='video'?'video':'img');media.className='gift-media';
    if(item.type==='video'){media.controls=true;media.playsInline=true;media.preload='metadata';}
    else{media.alt=title.textContent;media.draggable=false;}
    media.src=item.src; media.addEventListener('error',()=>{title.textContent='此媒体无法播放，请尝试其他照片或 MP4 / WebM 视频。';});
    stage.append(media);
  }
  function move(step){if(!dialog.open||items.length<2)return; index=(index+step+items.length)%items.length;render();}
  function openAt(requested=0){
    if(dialog.open)return;lastFocus=document.activeElement;index=clamp(Number.isInteger(requested)?requested:0,0,Math.max(0,items.length-1));render();
    dialog.showModal(); document.body.classList.add('gift-is-open');
    const audio=document.documentElement.dataset.previewAudio==='true' && window.frameElement ? window.parent.noelPreviewAudio : document.getElementById('soundtrack');
    if(audio && !audio.paused){resumeAudio=audio;audio.pause();}
    window.dispatchEvent(new Event('noel:gift-open'));closeButton.focus();
  }
  function open(){openAt(0);}
  function close(){if(dialog.open)dialog.close();}
  dialog.addEventListener('close',()=>{if(dialog.open)return;stopVideo();stage.replaceChildren();media=null;document.body.classList.remove('gift-is-open');if(resumeAudio){resumeAudio.play().catch(()=>{});resumeAudio=null;}lastFocus?.focus?.();});
  dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
  openButton.addEventListener('click',open);closeButton.addEventListener('click',close);
  previous.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
  minus.addEventListener('click',()=>zoomBy(1/1.25));plus.addEventListener('click',()=>zoomBy(1.25));reset.addEventListener('click',()=>zoomBy(1/scale));
  viewport.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.002));},{passive:false});
  viewport.addEventListener('touchstart',e=>{if(e.touches.length===2){pinchDistance=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);}},{passive:true});
  viewport.addEventListener('touchmove',e=>{if(e.touches.length===2){e.preventDefault();const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);if(pinchDistance>0)zoomBy(d/pinchDistance);pinchDistance=d;}},{passive:false});
  viewport.addEventListener('touchend',()=>{pinchDistance=0;});
  viewport.addEventListener('touchcancel',()=>{pinchDistance=0;});
  dialog.addEventListener('keydown',e=>{if(e.target?.tagName==='VIDEO')return;if(e.key==='ArrowRight'){e.preventDefault();move(1);}else if(e.key==='ArrowLeft'){e.preventDefault();move(-1);}else if(e.key==='+'||e.key==='='){zoomBy(1.25);}else if(e.key==='-'){zoomBy(1/1.25);}});
  function setItems(list) {
    items=validItems(Array.isArray(list)?list:[]);
    openButton.textContent=items.length?'🎁 打开礼物 · '+items.length:'🎁 打开礼物';
    if(dialog.open){index=Math.min(index,Math.max(0,items.length-1));render();}
    window.dispatchEvent(new CustomEvent("noel:gift-items",{detail:items.slice()}));
  }
  window.noelGift={open,openAt,close,zoomBy,move,setItems,get items(){return items.slice();},get isOpen(){return dialog.open;},get count(){return items.length;}};
  setItems(items);
  window.addEventListener('noel:open-gift',open);
  document.getElementById('scene-expand').addEventListener('click',()=>window.noelInput.setGestureSpread(1));
  document.getElementById('scene-gather').addEventListener('click',()=>window.noelInput.setGestureSpread(0));
  document.getElementById('scene-zoom-in').addEventListener('click',()=>window.noelInput.zoomBy(1.17));
  document.getElementById('scene-zoom-out').addEventListener('click',()=>window.noelInput.zoomBy(1/1.17));
  document.getElementById('scene-rotate').addEventListener('click',()=>window.noelInput.rotateBy(110,0));
  document.getElementById('scene-heart').addEventListener('click',()=>window.noelInput.heartBurst());
})();
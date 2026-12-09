/* Clickable media constellations, with a shared reversible particle animation. */
(() => {
  const root=document.createElement('div');
  root.id='gift-galaxy';
  root.setAttribute('aria-label','星河礼物');
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  root.append(canvas);
  document.body.append(root);
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const ease=t=>t*t*(3-2*t);
  const lerp=(a,b,t)=>a+(b-a)*t;
  const colors={rose:'#ff9cce',gold:'#ffc36f',ice:'#83d7ff',pine:'#7beaaf',festive:'#d6a9ff'};
  const accent=()=>document.documentElement.dataset.treeColor || colors[document.documentElement.dataset.treeTheme] || colors.rose;
  let nodes=[],items=[],generation=0,w=0,h=0,ratio=1,ready=false,last=0;
  function resize(){
    w=innerWidth;h=innerHeight;ratio=Math.min(devicePixelRatio||1,1.5);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);
  }
  addEventListener('resize',resize);resize();
  function makeDots(){
    const dots=[];
    // Isometric cube: two sides and a diamond lid, each made from actual points.
    for(let face=0;face<3;face++){
      for(let u=0;u<=10;u++)for(let v=0;v<=10;v++){
        const a=u/10,b=v/10;
        let x,y,ribbon;
        if(face===0){x=-.48+a*.48;y=-.16+a*.23+b*.52;ribbon=Math.abs(a-.5)<.12;}
        else if(face===1){x=a*.48;y=.07-a*.23+b*.52;ribbon=Math.abs(a-.5)<.12;}
        else{x=(a-b)*.48;y=-.16+(a+b-1)*.23;ribbon=Math.abs(a-.5)<.12||Math.abs(b-.5)<.12;}
        dots.push({x,y,bright:ribbon||u===0||u===10||v===0||v===10,face});
      }
    }
    for(let side of [-1,1])for(let j=0;j<28;j++){
      const t=j/27*Math.PI*2;
      dots.push({x:side*(.17+.17*Math.cos(t)),y:-.39+.095*Math.sin(t),bright:true,face:2});
    }
    return dots;
  }
  const dots=makeDots();
  function makeNode(item,index){
    const button=document.createElement('button');
    button.type='button';button.className='galaxy-gift';
    button.setAttribute('aria-label',item ? '打开回忆 '+(index+1)+'：'+(item.name||''):'打开礼物');
    const gift=document.createElement('canvas');gift.className='galaxy-box';gift.width=116;gift.height=116;
    const pen=gift.getContext('2d');
    const c=accent();pen.clearRect(0,0,116,116);
    for(const d of dots){
      pen.fillStyle=d.bright?'#fff0c6':c;
      pen.globalAlpha=d.bright?.94:d.face===0?.56:d.face===1?.82:.72;
      pen.beginPath();pen.arc(58+d.x*91,48+d.y*91,d.bright?1.45:1.17,0,Math.PI*2);pen.fill();
    }
    const star=document.createElement('span');star.className='galaxy-star';
    const thumb=document.createElement('img');thumb.alt='';thumb.draggable=false;
    if(item?.type==='image')thumb.src=item.src;else thumb.hidden=true;
    const symbol=document.createElement('span');symbol.className='galaxy-symbol';symbol.textContent=item?.type==='video'?'▶':'✦';
    if(item?.type==='image')symbol.hidden=true;
    star.append(thumb,symbol);
    button.append(gift,star);
    button.addEventListener('click',()=>window.noelGift?.openAt(item?index:0));
    root.append(button);
    const particles=Array.from({length:28},(_,i)=>({angle:i/28*Math.PI*2+(Math.random()-.5)*.24,radius:25+Math.random()*63,size:.7+Math.random()*1.8,phase:Math.random()*6.28}));
    return {button,gift,star,thumb,symbol,particles,item,index};
  }
  async function poster(node,stamp){
    if(!node.item||node.item.type!=='video')return;
    const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';
    try{
      await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('poster timeout')),5500);
        v.onloadeddata=()=>{clearTimeout(timer);resolve();};
        v.onerror=()=>{clearTimeout(timer);reject(Error('poster unavailable'));};
        v.src=node.item.src;
      });
      if(stamp!==generation||!v.videoWidth)return;
      const c=document.createElement('canvas'),s=Math.min(1,320/Math.max(v.videoWidth,v.videoHeight));
      c.width=Math.max(1,Math.round(v.videoWidth*s));c.height=Math.max(1,Math.round(v.videoHeight*s));
      c.getContext('2d').drawImage(v,0,0,c.width,c.height);
      node.thumb.src=c.toDataURL('image/jpeg',.78);node.thumb.hidden=false;
    }catch{}finally{v.pause();v.removeAttribute('src');v.load();}
  }
  function rebuild(list){
    if(list.length===items.length && nodes.length && list.every((x,i)=>x.src===items[i].src&&x.name===items[i].name))return;
    items=list.slice(0,13);const stamp=++generation;
    for(const n of nodes)n.button.remove();
    nodes=(items.length?items:[null,null,null]).map(makeNode);
    (async()=>{for(const n of nodes){if(stamp!==generation)break;await poster(n,stamp);}})();
  }
  addEventListener('noel:gift-items',e=>rebuild(e.detail||[]));
  rebuild(window.noelGift?.items||[]);
  document.addEventListener('noel:tree-ready',()=>{ready=true;},{once:true});
  function draw(now){
    requestAnimationFrame(draw);
    if(now-last<32)return;last=now;
    const input=window.noelInput;
    if(!input)return;
    const s=clamp(input.gestureScatter||0),p=ease(clamp((s-.03)/.91)),open=window.noelGift?.isOpen;
    root.dataset.state=s>.90?'stars':s<.05?'gifts':'transition';
    root.style.visibility=open?'hidden':'visible';
    ctx.clearRect(0,0,w,h);
    if(open)return;
    const narrow=w/h<.8, count=nodes.length;
    const yaw=input.yaw||0,zoom=input.zoom||1;
    const giftSize=Math.min(narrow?53:68,Math.max(narrow?35:42,w/(narrow?8.1:14)));
    const starSize=Math.min(narrow?62:83,Math.max(40,w/(narrow?6.7:13)));
    const show=ready||s>.04;
    for(let i=0;i<count;i++){
      const n=nodes[i],row=Math.floor(i/(narrow?5:7)),columns=narrow?5:7;
      const inRow=Math.min(columns,count-row*columns),col=i%columns;
      const spacing=Math.min(w*(narrow?.155:.09),giftSize*1.12);
      const phase=i*2.39996;
      const gx=w/2+(col-(inRow-1)/2)*spacing+(row%2?spacing*.18:0)+Math.sin(yaw*.73+phase)*giftSize*.13;
      const gy=h*(narrow?.51:.685)+row*(giftSize*.78)+Math.cos(yaw*.73+phase)*giftSize*.12;
      // Evenly spaced constellation rows, with gentle orbital drift.
      const cols=narrow?3:5, sr=Math.floor(i/cols), sc=i%cols, sn=Math.min(cols,count-sr*cols);
      const rows=Math.ceil(count/cols);
      const sx=w/2+(sc-(sn-1)/2)*(w*(narrow?.29:.176))+Math.sin(yaw*.73+phase)*w*.032;
      const sy=h*(narrow?.18:.19)+sr*(h*(narrow?.127:.205))+Math.sin(phase)*h*.037+Math.cos(yaw*.73+phase)*h*.017;
      const arc=Math.sin(p*Math.PI)*Math.min(h*.10,76);
      const x=lerp(gx,sx,p),y=lerp(gy,sy,p)-arc;
      const size=lerp(giftSize,starSize*(.85+.15*Math.sin(phase+1)),p)*clamp(zoom,.85,1.12);
      n.button.style.transform='translate3d('+(x-size/2)+'px,'+(y-size/2)+'px,0)';
      n.button.style.width=n.button.style.height=size+'px';
      n.button.style.opacity=show?'1':'0';
      n.button.style.pointerEvents=show?'auto':'none';
      n.button.tabIndex=show?0:-1;
      n.gift.style.opacity=String(1-ease(clamp((s-.04)/.46)));
      n.gift.style.transform='scale('+(1+.22*Math.sin(p*Math.PI))+')';
      n.star.style.opacity=String(ease(clamp((s-.31)/.49)));
      n.button.dataset.kind=s>.75?'star':'gift';
      n.star.style.transform='scale('+lerp(.35,1,ease(clamp((s-.15)/.75)))+')';
      const intensity=reduce.matches?0:Math.sin(p*Math.PI);
      if(intensity>.008){
        ctx.globalCompositeOperation='lighter';
        for(const q of n.particles){
          const radius=q.radius*intensity;
          const px=x+Math.cos(q.angle)*radius,py=y+Math.sin(q.angle)*radius;
          ctx.globalAlpha=intensity*(.68+.32*Math.sin(now*.008+q.phase));
          ctx.strokeStyle=q.size>1.8?'#ffe1a0':accent();ctx.lineWidth=q.size;
          ctx.beginPath();ctx.moveTo(px-Math.cos(q.angle)*radius*.23,py-Math.sin(q.angle)*radius*.23);ctx.lineTo(px,py);ctx.stroke();
        }
        ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      }
    }
  }
  requestAnimationFrame(draw);
})();
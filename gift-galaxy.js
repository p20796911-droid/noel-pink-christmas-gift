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
  root.style.setProperty('--galaxy-ink',accent());
  let nodes=[],items=[],w=0,h=0,ratio=1,last=0;
  function resize(){
    w=innerWidth;h=innerHeight;ratio=Math.min(devicePixelRatio||1,1.5);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);
  }
  addEventListener('resize',resize);resize();
  function makeNode(item,index){
    const button=document.createElement('button');
    button.type='button';button.className='galaxy-gift';
    button.setAttribute('aria-label',item ? '打开回忆 '+(index+1)+'：'+(item.name||''):'打开礼物');
    const star=document.createElement('span');star.className='galaxy-star';
    star.setAttribute('aria-hidden','true');
    const glint=document.createElement('span');glint.className='galaxy-glint';
    star.append(glint);
    button.append(star);
    button.addEventListener('click',e=>{e.stopPropagation();if((window.noelInput?.gestureScatter||0)>.70)window.noelGift?.openAt(index);});
    root.append(button);
    const particles=Array.from({length:28},(_,i)=>({angle:i/28*Math.PI*2+(Math.random()-.5)*.24,radius:25+Math.random()*63,size:.7+Math.random()*1.8,phase:Math.random()*6.28}));
    return {button,star,particles,item,index};
  }
  function rebuild(list){
    if(list.length===items.length && nodes.length && list.every((x,i)=>x.src===items[i].src&&x.name===items[i].name))return;
    items=list.slice(0,13);
    for(const n of nodes)n.button.remove();
    nodes=items.map(makeNode);
  }
  addEventListener('noel:gift-items',e=>rebuild(e.detail||[]));
  rebuild(window.noelGift?.items||[]);
  function draw(now){
    requestAnimationFrame(draw);
    if(now-last<16)return;last=now;
    const input=window.noelInput;
    if(!input)return;
    const s=clamp(input.gestureScatter||0),p=ease(clamp((s-.03)/.91)),open=window.noelGift?.isOpen;
    root.dataset.state=s>.90?'stars':s<.05?'gifts':'transition';
    root.style.visibility=open?'hidden':'visible';
    ctx.clearRect(0,0,w,h);
    if(open)return;
    const narrow=w/h<.8, count=nodes.length;
    const yaw=input.yaw||0;
    const origin=window.noelGiftOrigin?.() || {x:w/2,y:h*.72};
    const starSize=Math.min(narrow?40:49,Math.max(34,w/(narrow?10:23)));
    const placed=[];
    const show=s>.10;
    for(let i=0;i<count;i++){
      const n=nodes[i];
      const phase=i*2.39996;
      const gx=origin.x,gy=origin.y;
      // Choose points on the actual helix, never push stars off it to resolve overlap.
      const nominal=.08+.84*(i+.5)/Math.max(1,count);
      const gap=starSize*.95;
      const candidates=[n.anchor??nominal,nominal];
      for(let k=1;k<=26;k++) candidates.push(nominal+k*.012,nominal-k*.012);
      for(let k=0;k<=80;k++) candidates.push(.035+k*.0115);
      let projected=null,best=-Infinity;
      for(const anchor of candidates){
        if(anchor<.035||anchor>.96)continue;
        const q=window.noelGalaxyProject?.(i,count,anchor);
        if(!q)continue;
        const edge=Math.min(q.x-starSize*.65,w-starSize*.65-q.x,q.y-Math.max(45,starSize*.65),h-Math.max(112,starSize)-q.y);
        const spacing=placed.length?Math.min(...placed.map(v=>Math.hypot(q.x-v.x,q.y-v.y))):gap*2;
        const score=Math.min(0,edge)*5+Math.min(0,spacing-gap)*3-Math.abs(anchor-nominal)*18;
        if(edge>=0&&spacing>=gap){projected=q;n.anchor=anchor;break;}
        if(score>best){best=score;projected=q;n.anchor=anchor;}
      }
      const fallbackX=w/2+Math.cos(phase+yaw*.73)*w*.32;
      const fallbackY=h*.42+Math.sin(phase+yaw*.73)*h*.25;
      const sx=clamp(projected?.x ?? fallbackX,starSize*.65,w-starSize*.65);
      const sy=clamp(projected?.y ?? fallbackY,Math.max(45,starSize*.65),h-Math.max(112,starSize));
      placed.push({x:sx,y:sy});
      const arc=Math.sin(p*Math.PI)*Math.min(h*.10,76);
      const x=lerp(gx,sx,p),y=lerp(gy,sy,p)-arc;
      const apparent=clamp(projected?.scale ?? 1,.75,1.15);
      const size=lerp(10,starSize*(.94+.06*Math.sin(phase+1))*apparent,p);
      const pulse=reduce.matches?1:.86+.14*Math.sin(now*.0011+phase);
      n.button.style.setProperty('--star-brightness',String(pulse));
      n.button.style.transform='translate3d('+(x-size/2)+'px,'+(y-size/2)+'px,0)';
      n.button.style.width=n.button.style.height=size+'px';
      n.button.style.opacity=show?'1':'0';
      n.button.style.pointerEvents=s>.70?'auto':'none';
      n.button.tabIndex=s>.70?0:-1;
      n.star.style.opacity=String(ease(clamp((s-.08)/.58)));
      n.button.dataset.kind='star';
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
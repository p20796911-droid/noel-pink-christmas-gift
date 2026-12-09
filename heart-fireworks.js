/* Brief pink-gold fireworks; analytic paths, bounded particle count, no idle rendering. */
(() => {
  const canvas=document.createElement('canvas');
  canvas.id='heart-fireworks';canvas.setAttribute('aria-hidden','true');
  Object.assign(canvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'4',display:'none'});
  document.body.append(canvas);
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mobile=matchMedia('(pointer: coarse)').matches;
  const palettes=[['#ff9acf','#ffcae6','#fff0f8'],['#ffbc52','#ffdc8e','#fff5cd'],['#ff8fcb','#ffd18b','#fff4e2']];
  let w=0,h=0,raf=0,started=-Infinity,bursts=[];
  function resize(){w=innerWidth;h=innerHeight;const d=Math.min(devicePixelRatio||1,1.4);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);}
  function makeBurst(x,y,delay,palette,radius){
    const n=mobile?74:116, sparks=[];
    for(let i=0;i<n;i++){
      const angle=i/n*Math.PI*2+(Math.random()-.5)*.08;
      sparks.push({angle,speed:.55+Math.random()*.53,life:2.2+Math.random()*.8,phase:Math.random()*6.28,size:1.05+Math.random()*1.1,color:palettes[palette][i%3]});
    }
    return {x,y,delay,palette,radius,sparks};
  }
  function position(b,s,a){
    const r=Math.min(w,h)*b.radius*s.speed*(1-Math.exp(-1.55*Math.max(0,a)));
    return [b.x*w+Math.cos(s.angle)*r,b.y*h+Math.sin(s.angle)*r+12*a*a];
  }
  function draw(now){
    const t=(now-started)/1000;ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    for(const b of bursts){
      const age=t-b.delay;if(age<0||age>3.65)continue;
      const x=b.x*w,y=b.y*h,colors=palettes[b.palette];
      if(age<.55){
        const q=age/.55,py=h*.82+(y-h*.82)*q;
        const trail=Math.min(60,h*.12);
        const g=ctx.createLinearGradient(x,py,x,py+trail);g.addColorStop(0,colors[2]);g.addColorStop(.32,colors[0]);g.addColorStop(1,'transparent');
        ctx.globalAlpha=.95;ctx.strokeStyle=g;ctx.lineWidth=2.7;ctx.beginPath();ctx.moveTo(x,py);ctx.lineTo(x,py+trail);ctx.stroke();
        ctx.fillStyle=colors[2];ctx.beginPath();ctx.arc(x,py,2.8,0,Math.PI*2);ctx.fill();continue;
      }
      const a=age-.55;
      if(a<.30){
        const r=6+Math.min(w,h)*.07*(a/.30);
        const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#ffffff');g.addColorStop(.23,colors[1]);g.addColorStop(1,'transparent');
        ctx.globalAlpha=(1-a/.30)*.7;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
      }
      for(const s of b.sparks){
        if(a>s.life)continue;
        const [sx,sy]=position(b,s,a),[px,py]=position(b,s,Math.max(0,a-.19));
        const fade=Math.pow(Math.max(0,1-a/s.life),.65),twinkle=.75+.25*Math.sin(a*26+s.phase);
        ctx.globalAlpha=fade*.43;ctx.strokeStyle=s.color;ctx.lineWidth=s.size*3.2;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(sx,sy);ctx.stroke();
        ctx.globalAlpha=fade*twinkle;ctx.lineWidth=s.size;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(sx,sy);ctx.stroke();
        ctx.fillStyle='#fff7e5';ctx.fillRect(sx-s.size*.45,sy-s.size*.45,s.size,s.size);
      }
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    if(t<5.2){raf=requestAnimationFrame(draw);}else{raf=0;ctx.clearRect(0,0,w,h);canvas.style.display='none';canvas.dataset.active='false';}
  }
  function launch(event){
    if(reduced.matches||document.hidden||window.noelGift?.isOpen)return;
    if(event?.type==='noel:heart-appeared'&&performance.now()-started<1000)return;
    cancelAnimationFrame(raf);resize();canvas.style.display='block';
    const narrow=w/h<.8;
    bursts=[makeBurst(narrow?.19:.24,.30,0,0,.25),makeBurst(narrow?.81:.76,.32,.24,1,.24),makeBurst(.5,.17,.65,2,.21),makeBurst(.17,.48,1.12,1,.20),makeBurst(.83,.48,1.38,0,.20)];
    started=performance.now();canvas.dataset.active='true';raf=requestAnimationFrame(draw);
  }
  addEventListener('noel:heart-appeared',launch);
  addEventListener('noel:gesture-heart',launch);
  addEventListener('resize',()=>{if(raf)resize();});
})();
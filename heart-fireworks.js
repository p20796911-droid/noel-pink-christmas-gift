/* Side-mounted chrysanthemum fireworks inspired by the supplied Bilibili reference. */
(() => {
  const canvas=document.createElement('canvas');
  canvas.id='heart-fireworks';
  canvas.setAttribute('aria-hidden','true');
  Object.assign(canvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'4',display:'none'});
  (document.querySelector('.stage')||document.body).append(canvas);
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mobile=matchMedia('(pointer: coarse)').matches;
  const gold=['#ffb83f','#ffd16a','#ffe7a0','#fff4cf','#e99532'];
  const rose=['#ff527c','#ff83aa','#ffb3d0','#ffd5e5'];
  let w=0,h=0,raf=0,started=-Infinity,bursts=[];
  const rand=(a,b)=>a+Math.random()*(b-a);
  function resize(){
    w=innerWidth;h=innerHeight;
    const d=Math.min(devicePixelRatio||1,1.35);
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    ctx.setTransform(d,0,0,d,0,0);
  }
  function addRing(out,n,lo,hi,colors,life,size,phase=0){
    for(let i=0;i<n;i++){
      const angle=(i/n)*Math.PI*2+phase+rand(-.018,.018);
      out.push({
        angle,radius:rand(lo,hi),
        gravity:rand(10,22),life:rand(life[0],life[1]),
        start:rand(0,.055),size:rand(size[0],size[1]),
        color:colors[Math.floor(Math.random()*colors.length)],
        trail:rand(.14,.22),twinkle:rand(5,15),phase:rand(0,Math.PI*2)
      });
    }
  }
  function makeBurst(x,y,delay,scale){
    const sparks=[];
    const unit=Math.min(w,h)*scale;
    addRing(sparks,mobile?88:148,unit*.34,unit*.46,gold,[2.45,3.0],[.9,1.65]);
    addRing(sparks,mobile?30:52,unit*.17,unit*.28,rose,[2.0,2.55],[1.0,1.65],.025);
    addRing(sparks,mobile?20:34,unit*.26,unit*.38,['#fff5d6','#ffe5a2','#ffc46c'],[1.65,2.25],[.75,1.3],.04);
    return {x,y,delay,sparks};
  }
  function point(b,s,t){
    const drag=Math.exp(-s.drag*t);
    const r=s.radius*(1-Math.exp(-2.8*t));
    return [
      b.x*w+Math.cos(s.angle)*r,
      b.y*h+Math.sin(s.angle)*r+0.5*s.gravity*t*t
    ];
  }
  function drawRocket(b,age){
    const q=Math.max(0,Math.min(1,age/.62));
    const x=b.x*w,y=(.88+(b.y-.88)*q)*h;
    const tail=Math.min(58,h*.11);
    const gradient=ctx.createLinearGradient(x,y+tail,x,y);
    gradient.addColorStop(0,'rgba(255,191,91,0)');
    gradient.addColorStop(.55,'rgba(255,192,94,.45)');
    gradient.addColorStop(1,'rgba(255,247,215,1)');
    ctx.globalAlpha=.9;ctx.strokeStyle=gradient;ctx.lineWidth=2.3;
    ctx.beginPath();ctx.moveTo(x,y+tail);ctx.lineTo(x,y);ctx.stroke();
    ctx.fillStyle='#fff3cf';ctx.beginPath();ctx.arc(x,y,2.1,0,Math.PI*2);ctx.fill();
  }
  function draw(now){
    const elapsed=(now-started)/1000;
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation='lighter';
    ctx.lineCap='round';
    for(const b of bursts){
      const age=elapsed-b.delay;
      if(age<0||age>3.35)continue;
      if(age<.62){drawRocket(b,age);continue;}
      const t=age-.62;
      const x=b.x*w,y=b.y*h;
      if(t<.34){
        const radius=5+Math.min(w,h)*.055*(t/.34);
        const glow=ctx.createRadialGradient(x,y,0,x,y,radius);
        glow.addColorStop(0,'rgba(255,255,239,.95)');
        glow.addColorStop(.22,'rgba(255,205,113,.72)');
        glow.addColorStop(1,'rgba(255,153,83,0)');
        ctx.globalAlpha=1-t/.34;
        ctx.fillStyle=glow;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
      }
      for(const s of b.sparks){
        const local=t-s.start;
        if(local<0||local>s.life)continue;
        const [sx,sy]=point(b,s,local);
        const [px,py]=point(b,s,Math.max(0,local-s.trail));
        const fade=Math.pow(Math.max(0,1-local/s.life),.78);
        const twinkle=.74+.26*Math.sin(local*s.twinkle+s.phase);
        ctx.globalAlpha=fade*.24;
        ctx.strokeStyle=s.color;ctx.lineWidth=s.size*3.1;
        ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(sx,sy);ctx.stroke();
        ctx.globalAlpha=fade*twinkle;
        ctx.lineWidth=s.size;
        ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(sx,sy);ctx.stroke();
        ctx.globalAlpha=fade*.88;
        ctx.fillStyle=s.color;
        ctx.beginPath();ctx.arc(sx,sy,s.size*.72,0,Math.PI*2);ctx.fill();
      }
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    if(elapsed<5.0){
      raf=requestAnimationFrame(draw);
    }else{
      raf=0;ctx.clearRect(0,0,w,h);canvas.style.display='none';canvas.dataset.active='false';
    }
  }
  function launch(event){
    if(reduced.matches||document.hidden||window.noelGift?.isOpen)return;
    if(event?.type==='noel:heart-appeared'&&performance.now()-started<1000)return;
    cancelAnimationFrame(raf);resize();canvas.style.display='block';
    if(w/h<.8){
      bursts=[
        makeBurst(.105,.34,0,.48),
        makeBurst(.895,.37,.10,.48),
        makeBurst(.12,.54,.82,.34),
        makeBurst(.88,.55,1.0,.34)
      ];
    }else{
      bursts=[
        makeBurst(.135,.32,0,.54),
        makeBurst(.865,.34,.10,.54),
        makeBurst(.135,.55,.82,.43),
        makeBurst(.865,.56,1.0,.43)
      ];
    }
    started=performance.now();
    canvas.dataset.active='true';
    raf=requestAnimationFrame(draw);
  }
  addEventListener('noel:heart-appeared',launch);
  addEventListener('noel:gesture-heart',launch);
  addEventListener('resize',()=>{if(raf)resize();});
})();
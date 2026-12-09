/* A short, silent fireworks finale. No additional assets or permanent render loop. */
(() => {
  const canvas = document.createElement('canvas');
  canvas.id = 'heart-fireworks';
  canvas.setAttribute('aria-hidden','true');
  Object.assign(canvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'3'});
  document.body.append(canvas);
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mobile=matchMedia('(pointer: coarse)').matches;
  const colors=['#ffc5e3','#ff83c1','#ffe2a0','#ffc469','#fff5df'];
  let w=0,h=0,raf=0,started=-Infinity,last=0,bursts=[],sparks=[];
  function resize(){w=innerWidth;h=innerHeight;const d=Math.min(devicePixelRatio||1,1.4);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);}
  function explode(b){
    const n=mobile?54:82, r=Math.min(w,h)*(.115+Math.random()*.047);
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2+(Math.random()-.5)*.09, v=r*(.55+Math.random()*.48);
      sparks.push({x:b.x*w,y:b.y*h,px:b.x*w,py:b.y*h,vx:Math.cos(a)*v,vy:Math.sin(a)*v,age:0,life:1.25+Math.random()*.8,color:colors[(i+b.tint)%colors.length],size:.7+Math.random()*1.1});
    }
  }
  function draw(now){
    const t=(now-started)/1000,dt=Math.min(.04,(now-last)/1000);last=now;
    ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter';
    for(const b of bursts){
      const age=t-b.delay;
      if(age<0||b.done)continue;
      if(age<.55){
        const q=age/.55,x=b.x*w,y=h*.78+(b.y*h-h*.78)*q;
        ctx.globalAlpha=.85;ctx.strokeStyle=colors[b.tint];ctx.lineWidth=1.6;
        ctx.beginPath();ctx.moveTo(x,y+Math.min(35,h*.05));ctx.lineTo(x,y);ctx.stroke();
      }else{b.done=true;explode(b);}
    }
    for(const s of sparks){
      s.age+=dt;s.px=s.x;s.py=s.y;s.x+=s.vx*dt;s.y+=s.vy*dt;
      s.vx*=Math.pow(.37,dt);s.vy=s.vy*Math.pow(.37,dt)+34*dt;
      const fade=Math.max(0,1-s.age/s.life);
      ctx.globalAlpha=fade*(.67+.33*Math.sin(s.age*23+s.vx));
      ctx.strokeStyle=s.color;ctx.lineWidth=s.size;
      ctx.beginPath();ctx.moveTo(s.px,s.py);ctx.lineTo(s.x,s.y);ctx.stroke();
      ctx.fillStyle=s.color;ctx.fillRect(s.x-s.size*.4,s.y-s.size*.4,s.size,s.size);
    }
    sparks=sparks.filter(s=>s.age<s.life);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    if(sparks.length||bursts.some(b=>!b.done)){raf=requestAnimationFrame(draw);}else{raf=0;ctx.clearRect(0,0,w,h);canvas.dataset.active='false';}
  }
  function launch(){
    if(reduced.matches||document.hidden||window.noelGift?.isOpen)return;
    if(performance.now()-started<1300)return;
    cancelAnimationFrame(raf);resize();sparks=[];
    const narrow=w/h<.8;
    bursts=[{x:narrow?.19:.30,y:.29,delay:0,tint:0},{x:narrow?.81:.70,y:.33,delay:.18,tint:2},{x:.49,y:.18,delay:.48,tint:4}];
    if(!mobile)bursts.push({x:.17,y:.43,delay:.82,tint:2},{x:.83,y:.40,delay:1.02,tint:1});
    started=last=performance.now();canvas.dataset.active='true';raf=requestAnimationFrame(draw);
  }
  addEventListener('noel:heart-appeared',launch);
  addEventListener('noel:gesture-heart',launch);
  addEventListener('resize',()=>{if(raf)resize();});
})();
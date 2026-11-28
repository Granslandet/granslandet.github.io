export function newYearPhase(now) {
  // Swedish New Year's midnight is 23:00 UTC on December 31.
  const year = new Date(now).getUTCFullYear();
  let midnight = Date.UTC(year, 11, 31, 23);
  if (now >= midnight + 30 * 60000) midnight = Date.UTC(year + 1, 11, 31, 23);
  const start = midnight - 5 * 60000;
  const peakEnd = midnight + 10 * 60000;
  const end = midnight + 30 * 60000;
  if (now < start) return { mode: null, next: start };
  if (now < midnight) return { mode: 'normal', next: midnight };
  if (now < peakEnd) return { mode: 'peak', next: peakEnd };
  return { mode: 'normal', next: end };
}

export function fireworks(scene, mode) {
  const doc = scene.ownerDocument;
  const sky = doc.createElement('canvas');
  sky.width=1774; sky.height=887;
  sky.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  sky.setAttribute('aria-hidden','true');
  scene.querySelector('img').after(sky);
  const ctx=sky.getContext('2d');

  let request=0;
  function line(x,y,x2,y2,alpha,width,color='255,212,150') {
    ctx.strokeStyle='rgba('+color+','+alpha+')';
    ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
  }

    const pastels=['255,182,147','255,157,202','155,209,255','157,244,210'];
    const bursts=[[0,1428,284,66],[6,1668,237,53],[11.6,1574,275,39],[13.2,1640,220,57]];
    if (mode === 'peak') bursts.push(
      [.35,1572,207,49],[2.8,1704,275,42],[5.8,1495,267,51],
      [8.8,1606,231,46],[11.9,1453,206,49],[13.65,1712,286,39]
    );
    const sparks=bursts.map(()=>Array.from({length:48},(_,i)=>({
      angle:(i+Math.random()*.8)*Math.PI/24,
      speed:.55+Math.random()*.45, light:.4+Math.random()*.55
    })));
    const start=performance.now();
    function draw(time) {
      const elapsed=((time-start)/1000)%17;
      ctx.clearRect(0,0,sky.width,sky.height);
      bursts.forEach(([delay,x,y,size],n)=>{
        const t=elapsed-delay;
        if(t<0 || t>3.4) return;
        if(t<1.25) {
          const progress=1-Math.pow(1-t/1.25,1.45);
          const head=y+(413-y)*(1-progress);
          const drift=n===0 ? 40 : 7;
          const headX=x-drift*(1-progress);
          if(n===0) {
            const glow=ctx.createRadialGradient(headX,head,0,headX,head,19);
            glow.addColorStop(0,'rgba(255,213,179,.66)');
            glow.addColorStop(.32,'rgba(255,184,153,.25)');
            glow.addColorStop(1,'rgba(255,184,153,0)');
            ctx.fillStyle=glow;
            ctx.fillRect(headX-19,head-19,38,38);
          }
          const trail=n===0 ? 24 : 11;
          line(headX-trail*drift/(413-y),head+trail,headX,head,.95,n===0 ? 3.5 : 2.3);
          return;
        }
        const age=t-1.25, fade=Math.pow(Math.max(0,1-age/2.15),.92);
        const spread=size*(1-Math.exp(-age*2.1));
        const color=pastels[n % pastels.length];
        const radius=5+spread*.88;
        const halo=ctx.createRadialGradient(x,y,0,x,y,radius);
        halo.addColorStop(0,'rgba('+color+','+(.35*fade)+')');
        halo.addColorStop(1,'rgba('+color+',0)');
        ctx.fillStyle=halo;
        ctx.fillRect(x-radius,y-radius,2*radius,2*radius);
        for(const spark of sparks[n]){
          const dx=Math.cos(spark.angle)*spread*spark.speed;
          const dy=Math.sin(spark.angle)*spread*spark.speed;
          const fall=age*age*6;
          line(x+.79*dx,y+.79*dy+fall,x+dx,y+dy+fall,Math.min(1,fade*spark.light*1.45),2.7,color);
        }
        if(n===1 || n===3) for(let i=0;i<7;i++){
          const cx=x+Math.sin(i*4+.8*age)*4;
          line(cx-i*.6,430+i*3,cx+2+i*.6,430+i*3,fade*.23,1.35,color);
        }
      });
      request=requestAnimationFrame(draw);
    }

  request=requestAnimationFrame(draw);
  return () => { cancelAnimationFrame(request); sky.remove(); };
}

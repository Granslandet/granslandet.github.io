import { hours } from './vader-2010.js';
const clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone:'Europe/Stockholm', month:'2-digit', day:'2-digit', hour:'2-digit', hourCycle:'h23'
});
const hourMs = 3600000;
export function weatherAt(now) {
  const parts = Object.fromEntries(clock.formatToParts(now).map(p => [p.type,p.value]));
  const day = parts.month === '02' ? Math.min(28,Number(parts.day)) : Number(parts.day);
  const index = (Date.UTC(2010,Number(parts.month)-1,day,Number(parts.hour))-Date.UTC(2010,0,1))/hourMs;
  return Number(hours[index]);
}
function rainLayer(scene,doc){
  const canvas=doc.createElement('canvas');
  // The animated patch covers only the lamppost and wet intersection.
  const left=125, top=325;
  canvas.width=305; canvas.height=495;
  canvas.style.cssText='position:absolute;pointer-events:none;left:'+100*left/1774+'%;top:'+100*top/887+'%;width:'+100*305/1774+'%;height:'+100*495/887+'%';
  canvas.setAttribute('aria-hidden','true');
  scene.insertBefore(canvas,scene.querySelector('a'));
  const ctx=canvas.getContext('2d');
  ctx.translate(-left,-top);
  const drops=Array.from({length:135},()=>({
    x:Math.random()*250, y:Math.random()*186, speed:165+Math.random()*120,
    length:5+Math.random()*7, alpha:.24+Math.random()*.42
  }));
  const pools=[[263,640,27,9],[265,672,41,11],[242,731,42,12],[287,777,32,10]];
  const rings=Array.from({length:14},(_,i)=>{
    const [x,y,rx,ry]=pools[i%pools.length];
    return {x,y,rx,ry,offset:Math.random()*6,period:2.3+Math.random()*2.8};
  });
  function paint(t) {
    ctx.clearRect(left,top,canvas.width,canvas.height);
    for(const drop of drops){
      const depth=(drop.y+t*drop.speed)%186;
      const y=342+depth, x=153+(drop.x+depth*.19)%250;
      const spread=10+depth*.32;
      const beam=Math.exp(-Math.pow((x-272+depth*.10)/spread,2));
      const alpha=drop.alpha*beam*Math.min(1,depth/14)*Math.pow(1-depth/186,1.2);
      if(alpha<.014) continue;
      ctx.strokeStyle='rgba(249,230,195,'+alpha+')';
      ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+drop.length*.19,y+drop.length);ctx.stroke();
    }
    for(const ring of rings){
      const clock=t+ring.offset;
      const age=clock%ring.period;
      if(age>=1) continue;
      const cycle=Math.floor(clock/ring.period);
      const x=ring.x+ring.rx*Math.sin(2.4*cycle+ring.offset*9);
      const y=ring.y+ring.ry*Math.sin(4.1*cycle+ring.offset);
      ctx.strokeStyle='rgba(220,214,196,'+(.47*Math.sin(Math.PI*age)*(1-age))+')';
      ctx.beginPath();ctx.ellipse(x,y,1+age*10,.45+age*2.2,0,0,Math.PI*2);ctx.stroke();
    }
  }
  return {canvas,paint};
}
function snowLayer(scene,doc){
  const canvas=doc.createElement('canvas');
  canvas.width=1774; canvas.height=887;
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  canvas.setAttribute('aria-hidden','true');
  scene.insertBefore(canvas,scene.querySelector('a'));
  const ctx=canvas.getContext('2d');
  // Each plane has its own fall speed, drift and depth of field.
  const flakes=[];
  function addFlakes(count,near){
    for(let i=0;i<count;i++){
      const size=Math.random();
      flakes.push({
        x:Math.random()*canvas.width, y:Math.random()*canvas.height,
        radius:near ? 1.7+size*1.8 : .7+size*.75,
        speed:near ? 28+size*17 : 11+size*11,
        drift:near ? 10+size*7 : 4+size*4,
        sway:near ? 7+size*6 : 2+size*4,
        phase:Math.random()*Math.PI*2, near
      });
    }
  }
  addFlakes(146,false);
  addFlakes(23,true);
  addFlakes(292,false);
  addFlakes(46,true);
  addFlakes(876,false);
  addFlakes(138,true);
  function paint(t,count,scale){
    ctx.clearRect(0,0,canvas.width,canvas.height);

    for(let i=0;i<count;i++){
      const flake=flakes[i];
      const x=(flake.x+t*flake.drift+flake.sway*(1+Math.sin(t*.58+flake.phase)))%(canvas.width+12)-6;
      const y=(flake.y+t*flake.speed)%(canvas.height+12)-6;
      const lamp=Math.exp(-(((x-270)/65)**2+((y-388)/85)**2));
      const alpha=(flake.near ? .46 : .43)+lamp*.26;
      const r=flake.radius*scale;
      const softness=ctx.createRadialGradient(x,y,0,x,y,r);
      softness.addColorStop(0,'rgba(239,236,224,'+alpha+')');
      softness.addColorStop(.42,'rgba(231,230,222,'+alpha*.82+')');
      softness.addColorStop(1,'rgba(225,226,222,0)');
      ctx.fillStyle=softness;
      ctx.fillRect(x-r,y-r,2*r,2*r);
    }
  }
  return {canvas,paint};
}
export function startWeather(scene){
  const doc=scene.ownerDocument;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const counts=[0,0,169,507,1521], scales=[1,1,1,1.12,1.12**2];
  let rain,snow,frame,timer;
  function refresh(){
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    for(const layer of [rain,snow]) if(layer) layer.canvas.hidden=true;
    if(doc.hidden || motion.matches) return;
    const now=Date.now(), elapsed=now%hourMs;
    const current=weatherAt(now);
    const previous=elapsed<120000 ? weatherAt(now-hourMs) : current;
    const blending=current!==previous;
    const boundary=now-elapsed;
    timer=setTimeout(refresh,blending ? 120000-elapsed : hourMs-elapsed);
    if(!current && !previous) return;
    const showRain=current===1 || previous===1;
    const showSnow=current>=2 || previous>=2;
    if(showRain){rain ??= rainLayer(scene,doc); rain.canvas.hidden=false;}
    if(showSnow){snow ??= snowLayer(scene,doc); snow.canvas.hidden=false;}
    let last=-Infinity;
    function animate(time){
      if(time-last>=32){
        last=time;
        const mix=blending ? Math.min(1,Math.max(0,(Date.now()-boundary)/120000)) : 1;
        if(showRain){
          rain.canvas.style.opacity=(1-mix)*Number(previous===1)+mix*Number(current===1);
          rain.paint(time/1000);
        }
        if(showSnow){
          const count=Math.round(counts[previous]*(1-mix)+counts[current]*mix);
          snow.paint(time/1000,count,scales[previous]*(1-mix)+scales[current]*mix);
        }
      }
      frame=requestAnimationFrame(animate);
    }
    frame=requestAnimationFrame(animate);
  }
  motion.addEventListener('change',refresh);
  doc.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',refresh);
  refresh();
}

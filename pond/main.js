import * as T from 'three';
import { Surface, waterMaterial } from './water.js';
import { makeTurtle, resources, leaves } from './models.js';

const canvas=document.querySelector('#pond');
const root=document.documentElement;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const visible=()=>!document.hidden && !root.matches('.is-project,.is-works,.is-lab,.is-crew');
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const {sin,cos,hypot,atan2}=Math;
const loader=new T.TextureLoader();
const ignoresWater=e=>!visible() || reduce.matches || e.target.closest('a,button,.projects,.menu-panel,.about,.contact-panel');
// One audio update per accepted input, even when a long stroke needs several drops.
const soundRipple=e=>canvas.dispatchEvent(new CustomEvent('pond-ripple',{detail:e}));
const waterScale=(w,h)=>Math.max(Math.max(w,h)/3, Math.min(w,h)*Math.min(1.46,Math.sqrt(Math.max(w,h)/Math.min(w,h)*.89)));

async function pond() {
  const context=canvas.getContext('webgl2',{alpha:false,antialias:false});
  if (!context) return fallback();
  const [floor,turtle]=await Promise.all(['spring','green-turtle'].map(name=>loader.loadAsync('pond/'+name+'.png')));
  floor.colorSpace=turtle.colorSpace=T.SRGBColorSpace;
  const renderer=new T.WebGLRenderer({canvas,context,alpha:false});
  renderer.autoClear=false;
  const pool=new T.Scene(), surface=new T.Scene(), floating=new T.Scene();
  const camera=new T.OrthographicCamera(0,1,1,0,1,4000);
  camera.position.z=1800;
  const target=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace});
  const water=waterMaterial(target.texture);
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),water);
  screen.frustumCulled=false;
  surface.add(screen);
  const bed=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:floor}));
  pool.add(bed);
  const key=new T.DirectionalLight(0xfff4cd,2.5);
  key.position.set(-.6,1,1.5);
  pool.add(key,new T.HemisphereLight(0xd8fff9,0x87cabc,1.72));
  const assets=resources(turtle);
  const pads=leaves(floating,pool,assets);
  let w,h,unit,grid,time=0,frame,last,dirty=true;
  const swimmers=[
    [.485,.52,.83,.216,0xfff6d9],
    [.783,.385,-2.21,.157,0xc7ffeb],
    [.197,.553,-1.08,.144,0xe7faae],
    [.605,.165,2.58,.128,0xffcf99],
    [.867,.787,2.96,.107,0xd2ebac],
  ].map(([u,v,angle,size,tint],i)=>({
    u,v,angle,size,pose:makeTurtle(pool,assets,tint,i),phase:.34+i*1.87,
    speed:0,alarm:0,turn:0,attention:0,seed:1.8*i,depth:i*74-130
  }));
  const portrait=[[.416,.581],[.691,.367],[.219,.309],[.711,.81],[.175,.791]];
  function resize() {
    const W=canvas.clientWidth,H=canvas.clientHeight;
    if (!W || !H) return;
    const reset=!w || (w<h)!==(W<H);
    w=W; h=H;
    unit=waterScale(w,h);
    if(reset) swimmers.forEach((s,i)=>{
      const [u,v]=w<h?portrait[i]:[s.u,s.v];
      s.x=u; s.y=v;
    });
    const dpr=Math.min(Math.max(devicePixelRatio,1.25),1.8,Math.sqrt(1800000/(w*h)));
    renderer.setSize(Math.round(w*dpr),Math.round(h*dpr),false);
    target.setSize(canvas.width,canvas.height);
    camera.right=w; camera.top=h; camera.updateProjectionMatrix();
    const bw=Math.max(w,h*floor.image.width/floor.image.height);
    const bh=bw*floor.image.height/floor.image.width;
    bed.position.set(w*.60-bw*.10,h*.5,-1300);
    bed.scale.set(bw,bh,1);
    grid?.map.dispose();
    grid=new Surface(w,h,unit);
    water.uniforms.ripples.value=grid.map;
    water.uniforms.aspect.value.set(w/unit,h/unit);
    dirty=false;
  }

  function swim(s,dt) {
    const x=s.x*w,y=s.y*h,size=unit*s.size;
    let ax=cos(s.angle),ay=sin(s.angle);
    // Look ahead at the bank and at neighbouring shells before steering.
    const margin=Math.min(Math.max(size*1.36,unit*.18),w*.35,h*.35);
    ax+=clamp((margin-x)/margin,0,1)*2.6-clamp((x+margin-w)/margin,0,1)*2.6;
    ay+=clamp((margin-y)/margin,0,1)*2.6-clamp((y+margin-h)/margin,0,1)*2.6;
    for(const other of swimmers) {
      if(other===s) continue;
      const dx=x-other.x*w+.36*unit*(s.speed*cos(s.angle)-other.speed*cos(other.angle));
      const dy=y-other.y*h+.36*unit*(s.speed*sin(s.angle)-other.speed*sin(other.angle));
      const d=hypot(dx,dy)||.01;
      const push=clamp(1-d/((s.size+other.size)*unit*1.01),0,1)*4;
      ax+=dx/d*push; ay+=dy/d*push;
    }
    if(s.alarm>0) {
      const dx=s.x-s.threatX,dy=s.y-s.threatY;
      const power=s.alarm*3.9/(hypot(dx*w,dy*h)||1);
      ax+=dx*w*power; ay+=dy*h*power;
      s.alarm=Math.max(0,s.alarm-dt*.85);
    }
    const drift=.17*sin(.78*time+s.seed)+.09*sin(1.42*time+s.seed);
    const diff=atan2(ay,ax)-s.angle+drift;
    const rate=1.55+5.5*s.alarm;
    const turn=clamp(atan2(sin(diff),cos(diff))*3,-rate,rate);
    s.turn+=(turn-s.turn)*(1-Math.exp(-dt*7));
    s.angle+=dt*s.turn;
    // Ease into a glide with the foreflippers outstretched between strokes.
    const glide=.5+.5*cos(time*.84+s.seed);
    s.phase+=dt*((1.97+.19*cos(s.seed))*(1-.54*glide*Math.max(0,sin(s.phase)))+s.alarm*4.65);
    const pace=(.043+.012*sin(time*.6+s.seed)+s.alarm*.22)*(1-.25*cos(s.phase));
    s.speed+=(pace-s.speed)*(1-Math.exp(-dt*5));
    s.x=clamp(s.x+cos(s.angle)*unit*s.speed*dt/w,.015,.985);
    s.y=clamp(s.y+sin(s.angle)*unit*s.speed*dt/h,.015,.985);
    // Look briefly toward nearby disturbances before banking away.
    let attention=0;
    if(s.alarm>0) {
      const direction=atan2((s.threatY-s.y)*h,(s.threatX-s.x)*w);
      attention=sin(direction-s.angle)*Math.min(1,s.alarm);
    }
    s.attention+=(attention-s.attention)*(1-Math.exp(-dt*11));
    s.pose(s.x*w,s.y*h,size,s.angle,s.phase,clamp(s.turn*.5,-1,1),s.depth,time,s.attention);
  }

  function draw(now) {
    frame=0;
    if (!visible() || context.isContextLost()) return;
    if (dirty) resize();
    if (!grid) return;
    const dt=reduce.matches || !last ? 0 : Math.min(.075,(now-last)/1000);
    last=now; time+=dt;
    grid.update(dt);
    water.uniforms.time.value=time;
    for(const s of swimmers) swim(s,dt);
    for(const place of pads) place(w,h,unit,time);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(pool,camera);
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(surface,camera);
    renderer.render(floating,camera);
    if(!reduce.matches) frame=requestAnimationFrame(draw);
  }
  function resume() {
    if(!visible()) {
      cancelAnimationFrame(frame); frame=0; last=0;
    } else if(!frame) {
      last=0;
      frame=requestAnimationFrame(draw);
    }
  }
  new ResizeObserver(()=>{dirty=true;resume();}).observe(canvas);
  canvas.addEventListener('webglcontextrestored',()=>{dirty=true;resume();});
  let previous;
  function disturb(e) {
    if(!grid || ignoresWater(e)) {
      previous=null; return;
    }
    const x=e.clientX,y=h-e.clientY, tap=e.type==='pointerdown';
    if (previous && e.timeStamp-previous.t>160) previous=null;
    const step=unit*.045;
    const moved=previous ? hypot(x-previous.x,y-previous.y) : step;
    if (!tap && moved<step && previous && e.timeStamp-previous.t<90) return;
    const count=tap?1:Math.min(5,Math.max(1,Math.floor(moved/step)));
    for(let j=0;j<count;j++) {
      const u=j/count, px=u?x+(previous.x-x)*u:x, py=u?y+(previous.y-y)*u:y;
      grid.drop(px/w,py/h,tap?2.8:.87);
    }
    previous={x,y,t:e.timeStamp};
    soundRipple(e);
    for(const s of swimmers) {
      const distance=hypot(s.x*w-x,s.y*h-y)/unit;
      const radius=(tap ? .33 : .15)+s.size*.42;
      if(distance<radius) {
        s.threatX=x/w; s.threatY=y/h;
        s.alarm=Math.max(s.alarm,(tap?1.13:.85)*(1-.54*distance/radius));
      }
    }
  }
  for(const event of ['pointerdown','pointermove']) window.addEventListener(event,disturb,{passive:true});
  window.addEventListener('pointerout',e=>{if(!e.relatedTarget) previous=null;});
  document.addEventListener('visibilitychange',resume);
  reduce.addEventListener('change',resume);
  new MutationObserver(resume).observe(root,{attributes:true,attributeFilter:['class']});
  resume();
}

// On machines without hardware acceleration, use the same waves to refract
// a pre-rendered view of the pond. Spend no CPU while the surface is still.
function fallback() {
  const layer=document.createElement('canvas');
  layer.style.cssText='position:absolute;inset:0;width:100%;height:100%';
  canvas.after(layer);
  const ctx=layer.getContext('2d',{willReadFrequently:true});
  if (!ctx) return;
  let width,height,grid,source,output,last,frame,lastMove=0;
  const picture=new Image();
  function resize() {
    const w=layer.clientWidth,h=layer.clientHeight;
    if(!w || !h) return;
    const ratio=Math.min(1,Math.sqrt(800000/(w*h)));
    width=layer.width=Math.round(w*ratio);
    height=layer.height=Math.round(h*ratio);
    grid=new Surface(w,h,waterScale(w,h));
    source=null;
    picture.src='pond/'+(w<h?'tall':'wide')+'.webp';
  }
  picture.onload=()=>{
    const scale=Math.max(width/picture.width,height/picture.height);
    const w=picture.width*scale,h=picture.height*scale;
    ctx.drawImage(picture,(width-w)/2,(height-h)/2,w,h);
    source=ctx.getImageData(0,0,width,height);
    output=ctx.createImageData(width,height);
  };
  function draw(now) {
    frame=0;
    if(!source || !visible() || reduce.matches) {
      if(source) ctx.putImageData(source,0,0);
      return;
    }
    grid.update(Math.min(.075,(now-last)/1000));
    last=now;
    if(!grid.remaining) { ctx.putImageData(source,0,0); return; }
    const src=source.data,dst=output.data;
    const scale=waterScale(width,height)*.00013;
    for(let y=0,i=0;y<height;y++) {
      const row=Math.floor((1-(y+.5)/height)*grid.h)*grid.w;
      for(let x=0;x<width;x++,i+=4) {
        const k=4*(row+Math.floor(x*grid.w/width));
        const dx=grid.pixels[k]-128,dy=grid.pixels[k+1]-128;
        const u=clamp(Math.round(x+dx*scale),0,width-1);
        const v=clamp(Math.round(y-dy*scale),0,height-1);
        const p=4*(u+v*width), shine=Math.max(0,dy-dx)*.48;
        dst[i]=src[p]+shine*.6;
        dst[i+1]=src[p+1]+shine;
        dst[i+2]=src[p+2]+shine;
        dst[i+3]=255;
      }
    }
    ctx.putImageData(output,0,0);
    frame=requestAnimationFrame(draw);
  }
  function disturb(e) {
    if(!source || ignoresWater(e)) return;
    const tap=e.type==='pointerdown';
    if (!tap && e.timeStamp-lastMove<70) return;
    lastMove=e.timeStamp;
    grid.drop(e.clientX/layer.clientWidth,1-e.clientY/layer.clientHeight,tap?2.8:.87);
    soundRipple(e);
    if(!frame) {last=performance.now();frame=requestAnimationFrame(draw);}
  }
  new ResizeObserver(resize).observe(layer);
  for(const event of ['pointerdown','pointermove']) window.addEventListener(event,disturb,{passive:true});
}

let started=false;
function start() {
  if (!started && visible()) {
    started=true;
    pond().catch(error=>{console.error(error); fallback();});
  }
}
new MutationObserver(start).observe(root,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',start);
start();

import * as T from 'three';
import { texture, waterMaterial } from './water.js';
import { Surface, clamp, waterScale } from './surface.js';
import { makeTurtle, resources, leaves } from './models.js';

const {sin,cos,hypot,atan2}=Math;
async function loadTexture(name) {
  const response = await fetch(new URL(name + '.webp', import.meta.url));
  if (!response.ok) throw new Error(response.statusText);
  const bitmap = await createImageBitmap(await response.blob(), { imageOrientation: 'flipY' });
  const texture = new T.Texture(bitmap);
  texture.colorSpace = T.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export async function startPond(canvas, context, notify) {
  const [floor,turtle]=await Promise.all(['spring','green-turtle'].map(loadTexture));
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
  let w,h,unit,grid,rippleMap,time=0,frame,last,dirty=true;
  let state={width:0,height:0,dpr:1,active:false,reduced:false};
  let showing=false;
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
    const {width:W,height:H,dpr}=state;
    if (!W || !H) return;
    const reset=!w || (w<h)!==(W<H);
    w=W; h=H;
    unit=waterScale(w,h);
    if(reset) swimmers.forEach((s,i)=>{
      const [u,v]=w<h?portrait[i]:[s.u,s.v];
      s.x=u; s.y=v;
    });
    const scale=Math.min(dpr, 1.2, Math.sqrt(850000/(w*h)));
    renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);
    target.setSize(canvas.width,canvas.height);
    camera.right=w; camera.top=h; camera.updateProjectionMatrix();
    const bw=Math.max(w,h*floor.image.width/floor.image.height);
    const bh=bw*floor.image.height/floor.image.width;
    bed.position.set(w*.60-bw*.10,h*.5,-1300);
    bed.scale.set(bw,bh,1);
    rippleMap?.dispose();
    grid=new Surface(w,h,unit);
    rippleMap=texture(new Uint8Array(grid.pixels.buffer),grid.w,grid.h);
    water.uniforms.ripples.value=rippleMap;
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
    if (!state.active || context.isContextLost()) return;
    if (!dirty && last && now-last<31 && !state.reduced) {
      frame=requestAnimationFrame(draw);
      return;
    }
    if (dirty) resize();
    if (!grid) return;
    const dt=state.reduced || !last ? 0 : Math.min(.075,(now-last)/1000);
    last=now; time+=dt;
    if (grid.remaining) {
      grid.update(dt);
      rippleMap.needsUpdate=true;
    }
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
    if (!showing) { showing=true; notify({ type:'ready' }); }
    if(!state.reduced) frame=requestAnimationFrame(draw);
  }
  function resume() {
    if(!state.active) {
      cancelAnimationFrame(frame); frame=0; last=0;
    } else if(!frame) {
      last=0;
      frame=requestAnimationFrame(draw);
    }
  }
  // Compile shaders before the first frame so the poster stays visible while
  // the graphics driver prepares the scene.
  await Promise.all([pool, surface, floating].map(scene=>renderer.compileAsync(scene,camera)));
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    showing=false; notify({ type:'poster' });
  });
  canvas.addEventListener('webglcontextrestored',()=>{dirty=true;resume();});
  let previous;
  function disturb({x,y:screenY,timeStamp,type}) {
    if(!grid || !state.active || state.reduced) return;
    const y=h-screenY, tap=type==='pointerdown';
    if (previous && timeStamp-previous.t>160) previous=null;
    const step=unit*.045;
    const moved=previous ? hypot(x-previous.x,y-previous.y) : step;
    if (!tap && moved<step && previous && timeStamp-previous.t<90) return;
    const count=tap?1:Math.min(5,Math.max(1,Math.floor(moved/step)));
    for(let j=0;j<count;j++) {
      const u=j/count, px=u?x+(previous.x-x)*u:x, py=u?y+(previous.y-y)*u:y;
      grid.drop(px/w,py/h,tap?2.8:.87);
    }
    previous={x,y,t:timeStamp};
    notify({ type:'ripple', event:{clientX:x, clientY:screenY, type, timeStamp} });
    for(const s of swimmers) {
      const distance=hypot(s.x*w-x,s.y*h-y)/unit;
      const radius=(tap ? .33 : .15)+s.size*.42;
      if(distance<radius) {
        s.threatX=x/w; s.threatY=y/h;
        s.alarm=Math.max(s.alarm,(tap?1.13:.85)*(1-.54*distance/radius));
      }
    }
  }
  return {
    setState(next) {
      dirty ||= next.width!==state.width || next.height!==state.height || next.dpr!==state.dpr;
      state=next;
      if (!state.active) previous=null;
      resume();
    },
    disturb,
    endStroke() { previous=null; },
  };
}

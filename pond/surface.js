export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export function waterScale(width, height) {
  const short = Math.min(width, height);
  const long = Math.max(width, height);
  return Math.max(long / 3, short * Math.min(1.46, Math.sqrt(long / short * .89)));
}

// Damped 2D wave equation. The independent grid resolution keeps the cost of
// multiple overlapping splashes constant on high-DPI screens.
export class Surface {
  constructor(width,height,unit) {
    this.w = Math.ceil(205*width/unit);
    this.h = Math.ceil(205*height/unit);
    const n = this.w*this.h;
    this.now = new Float32Array(n);
    this.past = new Float32Array(n);
    this.damping = new Float32Array(n);
    this.pixels = new Uint8ClampedArray(n*4).fill(128);
    for (let i=0;i<n;i++) {
      const x=i%this.w, y=Math.floor(i/this.w);
      const edge=Math.min(x,y,this.w-1-x,this.h-1-y);
      this.damping[i]=.985 - Math.max(0,8-edge)**2*.003;
    }
    this.echoes=[];
    this.remaining=0;
    this.elapsed=0;
  }
  drop(u,v,force) {
    // A tap produces a short train of capillary waves behind the main crest.
    if(force>2) {
      this.echoes.push({u,v,force:1.62,steps:9},{u,v,force:.94,steps:17});
    }
    const cx=u*this.w, cy=v*this.h;
    for (let y=Math.max(1,Math.floor(cy)-9); y<Math.min(this.h-1,cy+10);y++) {
      for (let x=Math.max(1,Math.floor(cx)-9);x<Math.min(this.w-1,cx+10);x++) {
        const r2=(x-cx)**2 + (y-cy)**2;
        const t=r2/(force>1 ? 13 : 7);
        this.now[y*this.w+x] += force*(1-t)*Math.exp(-t);
      }
    }
    this.remaining=145;
  }
  update(dt) {
    if (!this.remaining) return;
    this.elapsed += dt;
    const {w,h,damping,pixels} = this;
    while (this.elapsed>=1/60 && this.remaining) {
      for(let k=this.echoes.length-1;k>=0;k--) {
        const echo=this.echoes[k];
        if(--echo.steps===0) {
          this.drop(echo.u,echo.v,echo.force);
          this.echoes.splice(k,1);
        }
      }
      const a=this.now, b=this.past;
      for (let y=1;y<h-1;y++) for (let i=y*w+1;i<(y+1)*w-1;i++) {
        const lap=a[i+1]+a[i-1]+a[i-w]+a[i+w]-4*a[i];
        b[i] = a[i] + (a[i]-b[i]+.4225*lap)*damping[i];
      }
      this.now=b; this.past=a;
      this.remaining--; this.elapsed-=1/60;
    }
    const a=this.now, fade=Math.min(1,this.remaining/36);
    if (!this.remaining) { a.fill(0); this.past.fill(0); }
    for (let i=w+1;i<(h-1)*w-1;i++) {
      pixels[4*i]=128+(a[i+1]-a[i-1])*128*fade;
      pixels[4*i+1]=128+(a[i+w]-a[i-w])*128*fade;
      pixels[4*i+2]=128+a[i]*58*fade;
    }
  }
}

import * as THREE from 'three';

export function texture(data, w, h) {
  const map = new THREE.DataTexture(data, w, h);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// Sum 18 periodic waves. Refract a uniform grid of sunlight rays through their
// slopes and accumulate flux where the rays converge on the bottom.
export function sunlight() {
  const n = 256, mask = n-1, tau = Math.PI * 2, size = n*n;
  const u = new Float32Array(size), v = new Float32Array(size);
  const flux = new Float32Array(size), rgba = new Uint8ClampedArray(size*4);
  for (let k = 0; k < 18; k++) {
    const a = 2.4*k, f = 3 + (k*7 % 10);
    const x = Math.round(Math.cos(a)*f), y = Math.round(Math.sin(a)*f);
    const s = Float32Array.from({ length:n }, (_, i)=> Math.sin(i*tau/n + 8*k)/f);
    for (let j = 0, p = 0; j < n; j++) {
      for (let i = 0; i < n; i++, p++) {
        const c = s[(x*i+y*j)&mask];
        u[p] += x*c; v[p] += y*c;
      }
    }
  }
  for (let p=0; p<size; p++) {
    const x = (p % n) + u[p]*3.6, y = Math.floor(p/n) + v[p]*3.6;
    const ix = Math.floor(x), iy = Math.floor(y);
    const dx = x-ix, dy = y-iy;
    for (let j=0; j<2; j++) for (let i=0; i<2; i++) {
      flux[((iy+j)&mask)*n + ((ix+i)&mask)] += (i?dx:1-dx)*(j?dy:1-dy);
    }
  }
  for (let i=0;i<size;i++) {
    let value = 0;
    for (let j=-1;j<=1;j++) for (let k=-1;k<=1;k++)
      value += flux[(i+j*n+k+size)%size];
    rgba[i*4] = 128 + u[i]*17;
    rgba[i*4+1] = 128 + v[i]*17;
    rgba[i*4+2] = Math.max(0, value/9 - 1)*36;
    rgba[i*4+3] = 255;
  }
  const map = texture(new Uint8Array(rgba.buffer),n,n);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

export function waterMaterial(sceneTexture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      sceneMap:{value:sceneTexture}, sun:{value:sunlight()}, ripples:{value:null},
      time:{value:0}, aspect:{value:new THREE.Vector2()}
    },
    depthWrite:false, depthTest:false,
    vertexShader:`
      varying vec2 st;
      void main() {
        st=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform float time;
      uniform vec2 aspect;
      uniform sampler2D sun,sceneMap,ripples;
      void main() {
        vec2 world=st*aspect;
        vec3 wave=texture2D(ripples,st).rgb-vec3(128./255.);
        vec3 a=texture2D(sun,world*.93+time*vec2(.012,.018)).rgb;
        vec3 b=texture2D(sun,world.yx*1.16+time*vec2(-.021,.009)).rgb;
        vec2 swell=(a.rg+b.gr-1.);
        vec2 uv=st+(swell*.008+wave.xy*.034)/aspect;
        vec3 col=texture2D(sceneMap,clamp(uv,.001,.999)).rgb;
        vec2 drift=world*.84+(b.rg-.5)*.048+wave.xy*.027;
        float rays=texture2D(sun,drift-time*vec2(.013,.007)).b;
        rays+=.54*texture2D(sun,drift.yx*.84+time*vec2(.009,-.015)+.036*a.rg).b;
        float exposure=smoothstep(.13,1.26,st.x*.62+(1.-st.y)*.72+.34*swell.x);
        rays=pow(rays,1.48);
        col*=vec3(.84,.97,1.05)*(.89+.23*exposure+.26*swell.y);
        col+=vec3(.001,.013,.017);
        col+=(col+vec3(.022,.043,.028))*vec3(.7,1.,.89)*rays*(.19+2.25*exposure);
        float light=dot(wave.xy,vec2(-.72,.69))+.58*wave.z;
        col*=clamp(1.+light*1.8,.45,1.45);
        col+=vec3(.53,.94,.9)*(max(0.,light)*.6+dot(wave.xy,wave.xy)*.76);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
}

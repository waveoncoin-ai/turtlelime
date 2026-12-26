import * as T from 'three';

const pi=Math.PI, tau=pi*2;
export function paint(n,draw) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  draw(canvas.getContext('2d'),n);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

function mesh(parent,geo,mat,x=0,y=0,z=0) {
  const m=new T.Mesh(geo,mat);
  m.position.set(x,y,z);
  parent.add(m);
  return m;
}

function patch(cols,rows,sample) {
  const positions=[],uvs=[],faces=[];
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
    const [x,y,z,u,v]=sample(i/cols,j/rows);
    positions.push(x,y,z); uvs.push(u,v);
    const k=i+j*(cols+1);
    if(i<cols && j<rows) faces.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

// Dimensions are in units of one shell length. The surface profiles below
// are measured in the 1536 x 1024 dorsal texture, nose at the top.
const length=728, mid=768, origin=588;
const joint=(x,y,z)=>new T.Vector3(x/length,(origin-y)/length,z/length);

// Each rib stores station, two contour edges, thickness above the centre
// and centre height. Interpolate the ribs and close the underside in 3D.
function section(profile,t) {
  const p=t*(profile.length-1), i=Math.floor(p), f=p-i;
  const row=k=>profile[Math.min(profile.length-1,Math.max(0,k))];
  const a=row(i-1),b=row(i),c=row(i+1),d=row(i+2);
  return b.map((v,k)=>v+.5*f*(c[k]-a[k]+f*(2*a[k]-5*v+4*c[k]-d[k]
    +f*(3*(v-c[k])+d[k]-a[k]))));
}

function loft(profile,pivot,axis,side=1,kind='skin') {
  const hull=kind==='shell';
  const geom=patch(hull?64:32,profile.length*3,(u,v)=>{
    const [station,low,high,thickness,level]=section(profile,v);
    const angle=u*tau, cross=Math.cos(angle), up=Math.sin(angle);
    const shift=(high-low)*cross*.5;
    const centre=(high+low)*.5;
    const x=axis==='x'?station:centre-shift;
    const y=axis==='x'?centre-shift:station;
    const depth=up<0 && hull ? up*.55 : up;
    // The keel and the ivory lip of the shell catch light as it banks.
    const keel=hull && up>0 ? thickness*.055*Math.exp(-Math.abs(x)*.045) : 0;
    const z=level+thickness*depth+keel;
    // Keep the hidden shoulder and hip roots inside the shell as the limbs turn.
    const root=axis==='x' && x<185;
    const texX=root ? 185+.53*(185-x) : x;
    return [x/length-pivot.x,(origin-y)/length-pivot.y,z/length-(axis==='x'?0:pivot.z),
      (mid+side*texX)/1536,1-y/1024];
  });
  // Match normals across the longitudinal seam of a closed rib.
  const normal=geom.attributes.normal;
  const cols=hull?64:32;
  for(let i=0;i<normal.count;i+=cols+1) {
    const n=new T.Vector3().fromBufferAttribute(normal,i)
      .add(new T.Vector3().fromBufferAttribute(normal,i+cols)).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
    normal.setXYZ(i+cols,n.x,n.y,n.z);
  }
  // Soft occlusion where the limbs and neck tuck under the shell.
  const colors=[];
  for(let i=0;i<normal.count;i++) {
    const pos=geom.attributes.position;
    const reach=axis==='x'?pos.getX(i):pos.getY(i);
    const light=hull ? .78+.22*Math.max(0,normal.getZ(i))
      : .54+.46*T.MathUtils.smoothstep(reach,0,.14);
    colors.push(light,light,light);
  }
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return geom;
}

const hullProfile=[
  [970,-4,4,2,-5],[953,-46,46,17,-6],[917,-100,100,42,-4],
  [889,-151,151,66,-2],[841,-203,203,87,-1],[786,-245,245,112,1],
  [731,-275,275,130,2],[659,-301,301,145,3],[572,-314,314,150,4],
  [510,-307,307,148,4],[444,-288,288,133,3],[382,-258,258,113,3],
  [335,-224,224,93,3],[293,-173,173,67,2],[263,-118,118,40,0],
  [245,-62,62,18,-1],[240,-6,6,2,-2]
];
// The neck narrows at the nape and widens behind the eyes. Keep the beak
// short and blunt with a raised brow.
const skullProfile=[
  [314,-56,56,34,-42],[264,-84,84,54,-39],[236,-91,91,62,-26],
  [207,-82,82,64,-17],[181,-75,75,64,-8],[148,-73,73,66,-3],
  [111,-72,72,68,1],[80,-66,66,65,2],[55,-59,59,57,1],
  [37,-44,44,42,1],[24,-29,29,28,0],[15,-14,14,13,-3],[13,-2,2,2,-6]
];
// Spanwise profiles of the leading and trailing edges of the foreflippers.
const foreProfile=[
  [78,337,341,2,-2],[124,306,365,30,-1],[173,281,362,44,0],[221,248,369,45,4],
  [269,227,357,38,5],[308,214,356,32,5],[373,209,369,28,1],
  [441,217,382,22,-6],[509,232,383,17,-13],[570,254,396,14,-24],
  [628,284,406,11,-31],[681,320,426,9,-40],[718,357,433,7,-46],
  [741,390,437,5,-49],[750,411,434,3,-52],[752,425,429,1,-53]
];
const hindProfile=[
  [97,834,839,2,0],[139,813,883,22,0],[189,812,924,32,-1],[238,820,959,27,-4],
  [279,843,980,21,-9],[320,858,998,17,-14],[353,875,1000,13,-15],
  [383,901,1000,10,-17],[402,937,998,7,-19],[411,967,992,5,-23],[413,979,982,1,-24]
];
const shoulder=joint(162,323,-53), hip=joint(171,840,-48);
const nape=joint(0,269,0);

function foreFlipper(side) {
  const g=loft(foreProfile,shoulder,'x',side);
  const indices=[],weights=[];
  const x=g.attributes.position;
  // Smooth bone weights let the tips lag the power stroke without stretching
  // the scales or opening a gap where the wrist meets the flipper.
  for(let i=0;i<x.count;i++) {
    const span=x.getX(i);
    const elbow=T.MathUtils.smoothstep(span,.13,.42);
    const wrist=T.MathUtils.smoothstep(span,.43,.74);
    indices.push(0,1,2,0);
    weights.push(1-elbow,elbow-wrist,wrist,0);
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  return g;
}

export function resources(turtle) {
  const shadow=paint(256,(c,n)=>{
    const g=c.createRadialGradient(128,128,0,128,128,128);
    g.addColorStop(0,'#000f12'); g.addColorStop(.58,'#000f12ef');
    g.addColorStop(.81,'#000d1070'); g.addColorStop(1,'#000d1000');
    c.fillStyle=g; c.fillRect(0,0,n,n);
  });
  return {
    turtle, shadow, plane:new T.PlaneGeometry(),
    dome:loft(hullProfile,new T.Vector3(),'y',1,'shell'),
    skull:loft(skullProfile,nape,'y'),
    eye:new T.SphereGeometry(1,32,20),
    tail:loft([[1009,-1,1,1,-61],[991,-8,8,7,-55],[965,-14,14,12,-51],
      [933,-19,19,14,-50]],new T.Vector3(),'y'),
    sides:[-1,1].map(side=>({
      side,fore:foreFlipper(side),hind:loft(hindProfile,hip,'x',side)
    }))
  };
}

// The eye is a curved globe in a raised socket. Its iris tracks the gaze
// underneath a moving lid, so the reflection stays on the cornea.
function eyeMaterial(side) {
  return new T.ShaderMaterial({
    uniforms:{
      gaze:{value:new T.Vector2()},lid:{value:0},side:{value:side}
    },
    vertexShader:`
      varying vec3 globe;
      void main(){
        globe=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 globe;
      uniform vec2 gaze;
      uniform float side,lid;
      void main(){
        vec2 p=globe.xy;
        float d=length(p);
        vec2 iris=p-gaze;
        float r=length(iris), a=atan(iris.y,iris.x);
        float fibres=.76+.15*sin(31.*a+5.*r)+.09*cos(53.*a);
        vec3 gold=vec3(.24,.11,.028)*fibres*(1.-smoothstep(.48,.66,r));
        vec3 black=vec3(.003,.007,.006);
        vec3 eye=black+gold*smoothstep(.37,.42,r);
        eye+=vec3(.016,.031,.046)*pow(max(0.,globe.z),4.)*smoothstep(-.32,.6,p.y);
        vec2 glint=p-vec2(-.22*side,.29);
        eye+=vec3(.95,1.1,1.1)*exp(-dot(glint,glint)*82.);
        float opening=.74*sqrt(max(0.,1.-p.y*p.y/.74));
        float edge=abs(p.x+.082*side+side*(.16*p.y*p.y+.07*lid))-opening*(1.-lid);
        vec3 skin=mix(vec3(.038,.025,.014),vec3(.19,.124,.059),smoothstep(.0,.19,edge));
        skin*=.9+.1*cos(48.*edge+3.*sin(4.*p.y));
        skin*=.63+.34*globe.z+.12*p.y;
        vec3 color=mix(eye,skin,smoothstep(-.052,.036,edge+.044*lid));
        color=mix(color,vec3(.23,.172,.084),smoothstep(.83,.99,d));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  });
}

function armRig(body,geometry,mat,side) {
  const arm=new T.SkinnedMesh(geometry,mat);
  const upper=new T.Bone(),elbow=new T.Bone(),wrist=new T.Bone();
  elbow.position.set(.25,.05,0);
  wrist.position.set(.27,-.018,-.024);
  upper.add(elbow); elbow.add(wrist); arm.add(upper);
  // Bind in arm-local space before mirroring and attaching to the body.
  arm.bind(new T.Skeleton([upper,elbow,wrist]));
  arm.position.copy(shoulder);
  arm.position.x*=side;
  arm.scale.x=side;
  arm.frustumCulled=false;
  body.add(arm);
  return {upper,elbow,wrist};
}

export function makeTurtle(scene,assets,tint,index) {
  const root=new T.Group(),body=new T.Group(),head=new T.Group();
  scene.add(root);root.add(body);body.add(head);
  const base={map:assets.turtle, bumpMap:assets.turtle, vertexColors:true, side:T.DoubleSide};
  const skin=new T.MeshStandardMaterial({...base,bumpScale:.16,roughness:.77});
  const shell=new T.MeshStandardMaterial({...base,color:tint,bumpScale:-.43,roughness:.59});
  const dome=mesh(body,assets.dome,shell);
  dome.scale.set([.963,1,.945,1.008,.99][index],1,1+.06*Math.sin(index*4));
  mesh(body,assets.tail,skin);
  head.position.copy(nape);
  mesh(head,assets.skull,skin);
  const shadow=new T.Group();
  scene.add(shadow);
  const shade=new T.MeshBasicMaterial({map:assets.shadow,transparent:true,opacity:.83,depthWrite:false});
  function blob(x,y,w,h) {
    const m=mesh(shadow,assets.plane,shade,x,y,0);
    m.scale.set(w,h,1);
    return m;
  }
  blob(0,0,1.26,1.52);
  const faceShade=blob(0,.595,.38,.56);
  const limbs=assets.sides.map(({side,fore,hind})=>{
    const eye=mesh(head,assets.eye,eyeMaterial(side),side*.075,.273,.039);
    eye.rotation.set(-.16,side*.86,-side*.15,'YXZ');
    eye.scale.set(.037,.044,.019);
    const rig=armRig(body,fore,skin,side);
    const leg=mesh(body,hind,skin,side*hip.x,hip.y,hip.z);
    leg.scale.x=side;
    const footShade=blob(side*.37,-.465,.47,.26);
    footShade.rotation.z=-side*.58;
    return {side,rig,leg,eye:eye.material.uniforms,shade:blob(0,0,1.02,.32)};
  });
  const seed=index*2.43;
  let nextBlink=2.6+index*1.37, blinkCount=0;
  return function pose(x,y,size,bearing,phase,bank,depth,time,attention) {
    const stroke=Math.sin(phase),lift=Math.cos(phase);
    const breath=Math.sin(time*1.1+seed);
    const glance=Math.tanh(3*Math.sin(time*.94+seed)+1.3*Math.sin(time*2.3+seed));
    const turn=bank*.34+.107*glance+.14*attention;
    root.position.set(x,y,depth);
    root.rotation.z=bearing-pi/2;
    root.scale.setScalar(size);
    body.rotation.set(.05*lift+.018*breath,-bank*.24+.026*Math.sin(phase*.5),.014*stroke);
    head.position.y=nape.y+.012*breath-.016*stroke;
    head.rotation.set(.065+.091*breath-.038*lift,-.11*bank,turn);
    shadow.position.set(x+size*.18,y-size*.32,-1250);
    shadow.scale.setScalar(size);
    shadow.rotation.z=root.rotation.z;
    faceShade.position.x=-Math.sin(turn)*.24;

    // Each turtle has its own blink interval and glance direction.
    const elapsed=time-nextBlink;
    const blink=T.MathUtils.smoothstep(elapsed,0,.086)*(1-T.MathUtils.smoothstep(elapsed,.132,.32));
    if(elapsed>.32) nextBlink=time+5.3+1.9*Math.sin(++blinkCount*3.76+seed);
    for(const {rig,leg,eye,side,shade} of limbs) {
      eye.lid.value=blink;
      eye.gaze.value.set(-.076*side-.107*glance-.12*attention,
        .03+.14*Math.sin(time*1.34+seed)+side*(bank*.11+attention*.20));

      // Both paddles pull down and back. The outer joints flex in sequence
      // on recovery and the hind flippers steer independently through a turn.
      const reach=1-side*bank*.19;
      const sweep=(-.14+.49*stroke)*reach+side*bank*.19;
      rig.upper.rotation.set(-.23*lift,-.39*lift*reach,sweep,'ZYX');
      rig.elbow.rotation.set(-.27*Math.cos(phase-.38),-.22*Math.cos(phase-.45),
        -.04+.16*Math.sin(phase-.41),'ZYX');
      rig.wrist.rotation.set(-.18*Math.cos(phase-.73),-.19*Math.cos(phase-.91),
        -.08+.17*Math.sin(phase-.86),'ZYX');
      leg.rotation.z=side*(.036-.095*Math.sin(phase-.55))+bank*.36;
      leg.rotation.x=.2*lift+side*bank*.18;
      const cast=sweep-.065+.08*Math.sin(phase-.4);
      shade.rotation.z=side*(cast-.19);
      shade.position.set(side*(.225+.39*Math.cos(cast)),.36+.39*Math.sin(cast),0);
      shade.scale.x=1.04-.11*lift*lift;
    }
  };
}

function leafTexture(seed) {
  return paint(512,(c,n)=>{
    c.translate(256,256);
    const radius=t=>245+4*Math.sin(5*t+seed)+2*Math.cos(13*t)+1.4*Math.sin(29*t+seed);
    c.beginPath(); c.moveTo(-21,0);
    for(let i=0;i<=480;i++){
      const a=.13+(tau-.26)*i/480;
      c.lineTo(Math.cos(a)*radius(a),Math.sin(a)*radius(a));
    }
    c.closePath();
    const base=c.createRadialGradient(-21,0,3,-14,0,258);
    base.addColorStop(0,'#afb855'); base.addColorStop(.2,'#609046');
    base.addColorStop(.68,'#40793f'); base.addColorStop(.92,'#477539');
    base.addColorStop(1,'#9a743b');
    c.fillStyle=base;c.fill(); c.strokeStyle='#764421'; c.lineWidth=5;c.stroke();
    c.clip();
    for(let i=0;i<31;i++) {
      const a=tau*i/31, b=a+.20;
      c.beginPath(); c.moveTo(-21,0);
      c.lineTo(290*Math.cos(a),290*Math.sin(a));
      c.lineTo(290*Math.cos(b),290*Math.sin(b)); c.closePath();
      c.fillStyle='rgba(190,196,99,'+(.12*Math.random())+')'; c.fill();
      c.save();c.translate(-21,0);c.rotate(a);
      c.strokeStyle='#d5cb7b6b';c.lineWidth=1.5;
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(150,5,275,0);c.stroke();
      c.strokeStyle='#dae9973d';c.lineWidth=.75;
      for(let k=45;k<275;k+=9) for(const s of [-1,1]){
        c.beginPath(); c.moveTo(k,2);c.quadraticCurveTo(k+22,7*s,k+35,k*.105*s);c.stroke();
      }
      c.restore();
    }
    for(let i=0;i<11500;i++) {
      c.fillStyle=i%2?'#dae47520':'#032f221a';
      c.fillRect(Math.random()*n-256,Math.random()*n-256,Math.random()*3,2);
    }
    const light=c.createLinearGradient(-170,-190,155,170);
    light.addColorStop(0,'#ebef991a');light.addColorStop(1,'#00180c82');
    c.fillStyle=light;c.fillRect(-256,-256,512,512);
    for(const [x,y,r] of [[-44,60,6],[-52,72,3],[142,-75,9],[164,-88,4],[122,-63,2]]) {
      const g=c.createRadialGradient(x-r*.35,y-r*.4,.1,x,y,r);
      g.addColorStop(0,'#ffffffda');g.addColorStop(.3,'#bfd8b42c');g.addColorStop(.78,'#12271679');g.addColorStop(1,'#c6e8b280');
      c.fillStyle=g; c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    }
  });
}

export function leaves(floating,scene,assets) {
  const maps=[0,1,2].map(leafTexture);
  // x,y offsets are measured inward from the nearest side of the pool.
  const layout=[[.025,.008,1,.19,1.1],[.112,.001,1,.14,3.9],[.008,.10,0,.22,3.2],[.131,.034,0,.128,-1.2],
    [1,.32,.006,.181,-1.35],[1,.477,.155,.125,-1.9],[1,.515,.046,.214,2.37]];
  return layout.map(([side,y,inset,diameter,angle],i)=>{
    const leaf=mesh(floating,assets.plane,new T.MeshBasicMaterial({
      transparent:true,map:maps[i%3],color:[0xbdc5a4,0xf6e7a4,0xb5d1b0][i%3]}));
    const shade=mesh(scene,assets.plane,new T.MeshBasicMaterial({
      map:assets.shadow,transparent:true,opacity:.76,depthWrite:false}));
    return (w,h,unit,time)=>{
      const d=unit*diameter, x=side===1 ? w-inset*unit : side*unit;
      const base=i<2 ? h-y*unit : i<4 ? y*unit+(w<h ? Math.min(175,h*.19) : 0) : y*h;
      leaf.position.set(x+Math.sin(time*.39+i)*unit*.004,base+Math.cos(time*.33+i)*unit*.004,i);
      leaf.rotation.z=angle+.035*Math.cos(time*.24+i);
      leaf.scale.set(d,d*.966,1);
      shade.position.set(leaf.position.x+d*.07,leaf.position.y-d*.15,1200);
      shade.scale.setScalar(d*1.44);
    };
  });
}

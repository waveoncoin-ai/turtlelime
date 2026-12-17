"use client";

import React, { useEffect, useRef, useState } from "react";

interface HeroAnimatedTurtleProps {
  compactMeshUrl?: string;
  hdMeshUrl?: string;
  fallbackMeshUrl?: string;
  compactTextureUrl?: string;
  hdTextureUrl?: string;
  prefersReducedMotion?: boolean;
}

interface DecodedMesh {
  vertexBytes: Uint8Array<ArrayBuffer>;
  indexBytes: Uint8Array<ArrayBuffer>;
  indexCount: number;
  isUint16: boolean;
}

const VS = `#version 300 es
layout(location=0) in vec3 xyz;
layout(location=1) in vec4 normalWeight;
layout(location=2) in vec2 uv;
uniform vec4 pose,view;
uniform vec3 framing;
out vec3 N,P;
out vec2 tex;
mat2 rot(float r){float c=cos(r),s=sin(r);return mat2(c,s,-s,c);}
void main(){
 vec3 p=xyz/60000.,n=normalWeight.xyz; P=p; tex=uv;
 float arm=normalWeight.w;
 float a=pose.z*arm;
 vec3 pivot=vec3(.015+sign(arm)*.137,-.105,.265);
 p-=pivot;
 p.yz=rot(-abs(a)*.83)*p.yz;
 p.xy=rot(a*.66)*p.xy;
 n.yz=rot(-abs(a)*.83)*n.yz;
 n.xy=rot(a*.66)*n.xy;
 p+=pivot;
 p.xy+=vec2(.092*a,.055*abs(a));
 float head=smoothstep(-.032,.064,P.y)*smoothstep(-.04,.13,P.z);
 vec3 neck=vec3(.014,.015,.222);
 p-=neck;
 p.xy=rot(head*pose.x)*p.xy;n.xy=rot(head*pose.x)*n.xy;
 p.yz=rot(head*pose.y)*p.yz;n.yz=rot(head*pose.y)*n.yz;
 p+=neck;p.y+=head*pose.w;
 p.y+=view.z*(p.y+.45);p.x*=1.-view.z*.43;
 p.z-=.058;
 p.xz=rot(-view.x)*p.xz;n.xz=rot(-view.x)*n.xz;
 p.yz=rot(view.y)*p.yz;n.yz=rot(view.y)*n.yz;
 float w=1.-.28*p.z;
 gl_Position=vec4(p.x*framing.x,(p.y+.006)*framing.y+framing.z*w,-p.z,w);
 N=n;
}`;

const FS = `#version 300 es
precision highp float;
uniform sampler2D albedo;
uniform vec2 lids;
in vec3 N,P;
in vec2 tex;
out vec4 pixel;
void main(){
 vec3 c=texture(albedo,tex).rgb;
 vec3 n=normalize(N);
 float key=max(0.,dot(n,normalize(vec3(-.44,.63,.85))));
 float rim=pow(1.-max(0.,n.z),3.);
 c=c*(.79+.265*key+.07*n.y)+vec3(.078,.095,.034)*rim;
 bool left=P.x<0.;
 vec2 e=left?(P.xy-vec2(-.138,.207))/vec2(.054,.051):(P.xy-vec2(.093,.229))/vec2(.066,.068);
 float blink=left?lids.x:lids.y;
 float lid=.03-.39*e.x*e.x;
 float delta=e.y-lid;
 float close=1.-smoothstep(blink-.055,blink+.055,1.-min(1.,abs(delta)*.93));
 float mask=(1.-smoothstep(1.08,1.46,length(e)))*smoothstep(.24,.28,P.z)*smoothstep(.0,.12,blink);
 mask*=1.-smoothstep(1.05,1.20,e.y);
 vec3 skin=mix(vec3(.903,.86,.49),vec3(1.,.976,.70),smoothstep(.115,.31,P.y));
 skin*=1.-(left?.027:.055)*e.x*e.x-.044*max(e.x,0.);
 float line=(1.-smoothstep(.038,.083,abs(delta)))*(1.-smoothstep(.67,.85,abs(e.x)));
 c=mix(c,mix(skin,vec3(.115,.095,.041),line*blink),mask*max(close,smoothstep(.86,.97,blink)));
 pixel=vec4(c,1.);
}`;

const sin = Math.sin;
const cos = Math.cos;
const pi = Math.PI;

function smooth(a: number, b: number, t: number): number {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

function pulse(t: number, a: number, b: number, r = 0.11): number {
  return smooth(a - r, a, t) * (1 - smooth(b, b + r, t));
}

async function decodeMeshBuffer(rawBuf: ArrayBuffer): Promise<DecodedMesh> {
  let buf = rawBuf;
  const head = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
  // If gzip-compressed, decode natively via Web Streams DecompressionStream
  if (head.length >= 2 && head[0] === 0x1f && head[1] === 0x8b) {
    const ds = new DecompressionStream("gzip");
    buf = await new Response(new Blob([buf]).stream().pipeThrough(ds)).arrayBuffer();
  }

  const bytes = new Uint8Array(buf);
  const view = new DataView(buf);

  // Check for "TMS1" compact SoA-delta container
  if (
    bytes.length >= 16 &&
    bytes[0] === 0x54 &&
    bytes[1] === 0x4d &&
    bytes[2] === 0x53 &&
    bytes[3] === 0x31
  ) {
    const verts = view.getUint32(4, true);
    const indexCount = view.getUint32(8, true);
    const flags = view.getUint32(12, true);
    const isUint16 = (flags & 1) === 1;

    const dx = new Int16Array(buf, 16, verts);
    const dy = new Int16Array(buf, 16 + verts * 2, verts);
    const dz = new Int16Array(buf, 16 + verts * 4, verts);
    const dnx = new Int8Array(buf, 16 + verts * 6, verts);
    const dny = new Int8Array(buf, 16 + verts * 7, verts);
    const dnz = new Int8Array(buf, 16 + verts * 8, verts);
    const nw = new Int8Array(buf, 16 + verts * 9, verts);
    const du = new Uint16Array(buf, 16 + verts * 10, verts);
    const dv = new Uint16Array(buf, 16 + verts * 12, verts);

    const outVertsBuf = new ArrayBuffer(verts * 14);
    const outView = new DataView(outVertsBuf);
    let px = 0;
    let py = 0;
    let pz = 0;
    let pnx = 0;
    let pny = 0;
    let pnz = 0;
    let pu = 0;
    let pv = 0;

    for (let i = 0; i < verts; i++) {
      const o = i * 14;
      px = ((px + dx[i]) << 16) >> 16;
      py = ((py + dy[i]) << 16) >> 16;
      pz = ((pz + dz[i]) << 16) >> 16;
      pnx = ((pnx + dnx[i]) << 24) >> 24;
      pny = ((pny + dny[i]) << 24) >> 24;
      pnz = ((pnz + dnz[i]) << 24) >> 24;
      pu = (pu + du[i]) & 0xffff;
      pv = (pv + dv[i]) & 0xffff;

      outView.setInt16(o, px, true);
      outView.setInt16(o + 2, py, true);
      outView.setInt16(o + 4, pz, true);
      outView.setInt8(o + 6, pnx);
      outView.setInt8(o + 7, pny);
      outView.setInt8(o + 8, pnz);
      outView.setInt8(o + 9, nw[i]);
      outView.setUint16(o + 10, pu, true);
      outView.setUint16(o + 12, pv, true);
    }

    const iBase = 16 + verts * 14;
    if (isUint16) {
      const dIdx = new Uint16Array(buf, iBase, indexCount);
      const outIdx = new Uint16Array(indexCount);
      let pIdx = 0;
      for (let i = 0; i < indexCount; i++) {
        pIdx = (pIdx + dIdx[i]) & 0xffff;
        outIdx[i] = pIdx;
      }
      return {
        vertexBytes: new Uint8Array(outVertsBuf),
        indexBytes: new Uint8Array(outIdx.buffer),
        indexCount,
        isUint16: true,
      };
    }

    const dIdx = new Int32Array(buf, iBase, indexCount);
    const outIdx = new Uint32Array(indexCount);
    let pIdx = 0;
    for (let i = 0; i < indexCount; i++) {
      pIdx = (pIdx + dIdx[i]) >>> 0;
      outIdx[i] = pIdx;
    }
    return {
      vertexBytes: new Uint8Array(outVertsBuf),
      indexBytes: new Uint8Array(outIdx.buffer),
      indexCount,
      isUint16: false,
    };
  }

  // Fallback raw uncompressed format ([verts, indexCount, interleaved verts, uint32 indices])
  const verts = view.getUint32(0, true);
  const indexCount = view.getUint32(4, true);
  const split = 8 + verts * 14;
  return {
    vertexBytes: new Uint8Array(buf.slice(8, split)),
    indexBytes: new Uint8Array(buf.slice(split)),
    indexCount,
    isUint16: false,
  };
}

export function HeroAnimatedTurtle({
  compactMeshUrl = "/models/turtle-animated-mobile.tmesh",
  hdMeshUrl = "/models/turtle-animated-hd.tmesh",
  fallbackMeshUrl = "/models/turtle-animated.bin",
  compactTextureUrl = "/models/turtle-animated-albedo-1k.jpg",
  hdTextureUrl = "/models/turtle-animated-albedo-2k.jpg",
  prefersReducedMotion = false,
}: HeroAnimatedTurtleProps) {
  const modelCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const musicCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const cv = modelCanvasRef.current;
    const fx = musicCanvasRef.current;
    if (!cv || !fx) return;

    const ctx = fx.getContext("2d");
    const gl = cv.getContext("webgl2", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
    });
    if (!gl || !ctx) {
      setFailed(true);
      return;
    }

    let disposed = false;
    let raf = 0;
    let isInView = true;
    const abortCtrl = new AbortController();

    const compileShader = (kind: number, src: string) => {
      const sh = gl.createShader(kind);
      if (!sh) throw new Error("Failed to create shader");
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const msg = gl.getShaderInfoLog(sh) || "Shader compile error";
        gl.deleteShader(sh);
        throw new Error(msg);
      }
      return sh;
    };

    let program: WebGLProgram | null = null;
    let vShader: WebGLShader | null = null;
    let fShader: WebGLShader | null = null;
    let vbo: WebGLBuffer | null = null;
    let ibo: WebGLBuffer | null = null;
    let tex: WebGLTexture | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let visibilityObserver: IntersectionObserver | null = null;
    let onWindowKeyDown: ((e: KeyboardEvent) => void) | null = null;
    let onWindowPointerMove: ((e: PointerEvent) => void) | null = null;
    let onVisibilityChange: (() => void) | null = null;
    let img: HTMLImageElement | null = null;

    const navConn = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    const slowNetwork =
      Boolean(navConn?.saveData) ||
      navConn?.effectiveType === "2g" ||
      navConn?.effectiveType === "slow-2g" ||
      navConn?.effectiveType === "3g";
    const useCompact = window.innerWidth < 900 || slowNetwork;
    const supportsGzipStream = typeof DecompressionStream !== "undefined";
    const selectedMeshUrl = supportsGzipStream
      ? useCompact
        ? compactMeshUrl
        : hdMeshUrl
      : fallbackMeshUrl;
    const selectedTextureUrl = useCompact ? compactTextureUrl : hdTextureUrl;

    (async () => {
      try {
        const imagePromise = new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          img = el;
          el.decoding = "async";
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error("Failed to load turtle texture"));
          el.src = selectedTextureUrl;
        });

        const meshPromise = fetch(selectedMeshUrl, {
          signal: abortCtrl.signal,
        }).then(async (res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return decodeMeshBuffer(await res.arrayBuffer());
        });

        const [loadedImg, mesh] = await Promise.all([imagePromise, meshPromise]);
        if (disposed) return;

        vShader = compileShader(gl.VERTEX_SHADER, VS);
        fShader = compileShader(gl.FRAGMENT_SHADER, FS);
        program = gl.createProgram();
        if (!program) throw new Error("Failed to create program");
        gl.attachShader(program, vShader);
        gl.attachShader(program, fShader);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          throw new Error(gl.getProgramInfoLog(program) || "Program link error");
        }
        gl.useProgram(program);

        const U = {
          pose: gl.getUniformLocation(program, "pose"),
          view: gl.getUniformLocation(program, "view"),
          framing: gl.getUniformLocation(program, "framing"),
          lids: gl.getUniformLocation(program, "lids"),
          albedo: gl.getUniformLocation(program, "albedo"),
        };

        vbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, mesh.vertexBytes, gl.STATIC_DRAW);

        ibo = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indexBytes, gl.STATIC_DRAW);

        const indexType = mesh.isUint16 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT;
        const attribs: Array<[number, number, number, number]> = [
          [0, 3, gl.SHORT, 0],
          [1, 4, gl.BYTE, 6],
          [2, 2, gl.UNSIGNED_SHORT, 10],
        ];
        for (const [i, n, t, offset] of attribs) {
          gl.enableVertexAttribArray(i);
          gl.vertexAttribPointer(i, n, t, i !== 0, 14, offset);
        }

        tex = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGB,
          gl.RGB,
          gl.UNSIGNED_BYTE,
          loadedImg
        );
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(
          gl.TEXTURE_2D,
          gl.TEXTURE_MIN_FILTER,
          gl.LINEAR_MIPMAP_LINEAR
        );
        gl.uniform1i(U.albedo, 0);

        gl.enable(gl.DEPTH_TEST);
        gl.clearColor(0, 0, 0, 0);

        let drag: [number, number, number, number] | null = null;
        let turn = 0;
        let pitch = 0;
        let hover = 0;
        let yaw = 0;
        let paused = prefersReducedMotion;
        let time = paused ? 2.6 : 0;
        let stamp = 0;
        let dirty = true;

        const schedule = () => {
          if (!disposed && !raf && isInView && !document.hidden) {
            raf = requestAnimationFrame(tick);
          }
        };

        const resize = () => {
          if (disposed) return;
          const maxDpr = window.innerWidth < 768 ? 1.5 : 2.1;
          const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
          const cw = Math.max(1, Math.round(cv.clientWidth * dpr));
          const ch = Math.max(1, Math.round(cv.clientHeight * dpr));
          if (cv.width !== cw || cv.height !== ch) {
            cv.width = fx.width = cw;
            cv.height = fx.height = ch;
          }
          gl.viewport(0, 0, cv.width, cv.height);
          dirty = true;
          schedule();
        };

        // Fine musical accents move in front of and behind the ear cups.
        const drawMusic = (
          t: number,
          x: number,
          y: number,
          size: number,
          angle: number,
          amount: number
        ) => {
          ctx.clearRect(0, 0, fx.width, fx.height);
          if (amount < 0.001) return;
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(size, size);
          ctx.rotate(-angle * 0.48);
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.shadowColor = "#c5ff38";
          ctx.shadowBlur = size * 0.018;
          ctx.strokeStyle = "#fdffce";
          ctx.fillStyle = "#ffffe6";
          const phase = (t - 3.7) * 4.9;
          for (let i = 0; i < 86; i++) {
            const a = phase - i * 0.029;
            if (sin(a) < 0 && Math.abs(cos(a)) < 0.81) continue;
            ctx.globalAlpha = amount * (1 - i / 86) * 0.95;
            ctx.lineWidth = 0.001 + 0.005 * (1 - i / 86);
            ctx.beginPath();
            ctx.ellipse(0, 0, 0.378, 0.11, -0.27, a - 0.032, a);
            ctx.stroke();
          }
          for (let i = 0; i < 3; i++) {
            const a = phase * 0.51 + 2.094 * i;
            const dx = 0.378 * cos(a);
            const dy = 0.17 * sin(a) - 0.085;
            if (Math.abs(dx) < 0.298) continue;
            ctx.save();
            ctx.globalAlpha = amount * smooth(0.298, 0.36, Math.abs(dx));
            ctx.translate(dx, dy);
            ctx.rotate(-0.35 + 0.23 * sin(a));
            ctx.lineWidth = 0.005;
            ctx.beginPath();
            ctx.ellipse(0, 0, 0.012, 0.008, -0.32, 0, 2 * pi);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(0.009, 0);
            ctx.lineTo(0.009, -0.045);
            ctx.quadraticCurveTo(0.014, -0.035, 0.029, -0.034);
            ctx.stroke();
            ctx.restore();
          }
          ctx.globalAlpha = amount * Math.pow(Math.max(0, sin(phase * 1.5)), 3);
          ctx.lineWidth = 0.006;
          for (let i = -1; i <= 1; i++) {
            const a = -0.73 + 0.38 * i;
            ctx.beginPath();
            ctx.moveTo(0.29 + cos(a) * 0.018, -0.17 + sin(a) * 0.018);
            ctx.lineTo(0.29 + cos(a) * 0.053, -0.17 + sin(a) * 0.053);
            ctx.stroke();
          }
          ctx.restore();
        };

        const renderScene = (t: number) => {
          const beat = (t - 3.55) * pi * 1.56;
          const groove = pulse(t, 3.91, 8.59, 0.48);
          const jump = 1 - Math.pow(Math.min(1, t / 1.54), 2);
          const land = Math.max(0, t - 1.54);
          const squash =
            t < 1.54 ? 0 : -0.142 * sin(land * 12) * Math.exp(-land * 5.7);
          const zoom = 1 + 0.19 * pulse(t, 7.62, 8.45, 0.57);
          const scale =
            Math.min(1.46, (1.47 * cv.width) / Math.max(1, cv.height)) * zoom;
          const breath = sin(((t - 2.48) * 4 * pi) / 7.52);
          const bob = 0.006 * breath + 0.009 * groove * cos(beat * 2);
          const roll =
            0.148 * groove * sin(beat) -
            0.036 * sin(land * 9) * Math.exp(-land * 3);
          const nod =
            0.054 * groove * cos(beat * 2) + 0.16 * pulse(t, 1.72, 1.82, 0.18);
          const offset =
            jump * 2.12 + scale * 0.022 * pulse(t, 1.84, 1.86, 0.18);
          const common = Math.max(
            pulse(t, 1.74, 1.85),
            pulse(t, 3.83, 4.54, 0.18),
            pulse(t, 6.4, 6.5),
            pulse(t, 7.4, 7.64),
            pulse(t, 8.52, 8.59)
          );
          gl.uniform2f(U.lids, common, Math.max(common, pulse(t, 6.55, 7.06)));
          gl.uniform4f(
            U.pose,
            roll,
            nod,
            1.06 * (1 - smooth(1.37, 1.91, t)),
            bob
          );
          gl.uniform4f(
            U.view,
            yaw + 0.058 * groove * cos(beat),
            pitch + 0.045,
            squash + 0.007 * breath,
            0
          );
          gl.uniform3f(
            U.framing,
            (scale * cv.height) / Math.max(1, cv.width),
            scale,
            offset
          );
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          gl.drawElements(gl.TRIANGLES, mesh.indexCount, indexType, 0);

          const unit = scale * cv.height * 0.5;
          drawMusic(
            t,
            cv.width / 2 + unit * (0.025 - 0.195 * roll + 0.17 * sin(yaw)),
            cv.height * 0.5 - unit * (0.225 + bob),
            unit,
            roll,
            groove * (1 - smooth(0.35, 1.25, Math.abs(yaw)))
          );
        };

        const tick = (now: number) => {
          raf = 0;
          if (disposed || !isInView || document.hidden) return;
          const dt = stamp ? Math.min(0.15, Math.max(0, (now - stamp) / 1000)) : 0;
          stamp = now;
          if (!paused) {
            time += dt;
            if (time >= 10) time = 2.48 + (time - 10);
          }
          const dy = turn + hover - yaw;
          yaw += dy * (1 - Math.exp(-12 * dt));
          if (!paused || dirty || drag || Math.abs(dy) > 0.00001) {
            renderScene(time);
          }
          dirty = false;
          if (!paused || drag || Math.abs(dy) > 0.00001) {
            schedule();
          }
        };

        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(cv);

        visibilityObserver = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              isInView = entry.isIntersecting;
              if (isInView) {
                stamp = performance.now();
                dirty = true;
                schedule();
              }
            }
          },
          { threshold: 0.01 }
        );
        visibilityObserver.observe(cv);

        cv.onpointerdown = (e) => {
          if (e.button !== 0) return;
          cv.setPointerCapture(e.pointerId);
          drag = [e.clientX, e.clientY, turn, pitch];
        };

        cv.onlostpointercapture = () => {
          drag = null;
        };

        onWindowPointerMove = (e: PointerEvent) => {
          if (drag) {
            turn = drag[2] + (e.clientX - drag[0]) * 0.008;
            pitch = Math.max(
              -0.6,
              Math.min(0.6, drag[3] + (e.clientY - drag[1]) * 0.005)
            );
            dirty = true;
            schedule();
          } else if (!paused && isInView) {
            hover = (e.clientX / window.innerWidth - 0.5) * 0.34;
            schedule();
          }
        };
        window.addEventListener("pointermove", onWindowPointerMove, {
          passive: true,
        });

        cv.onpointerleave = () => {
          hover = 0;
          schedule();
        };

        cv.ondblclick = () => {
          turn = 0;
          pitch = 0;
          hover = 0;
          time = 0;
          paused = false;
          dirty = true;
          stamp = performance.now();
          schedule();
        };

        onWindowKeyDown = (e: KeyboardEvent) => {
          const target = e.target as HTMLElement | null;
          if (
            target &&
            (target.tagName === "INPUT" ||
              target.tagName === "TEXTAREA" ||
              target.tagName === "SELECT" ||
              target.isContentEditable)
          ) {
            return;
          }
          if (e.code === "Space" && !e.repeat && isInView) {
            paused = !paused;
            e.preventDefault();
            dirty = true;
            stamp = performance.now();
            schedule();
          }
        };
        window.addEventListener("keydown", onWindowKeyDown);

        onVisibilityChange = () => {
          if (!document.hidden && isInView) {
            stamp = performance.now();
            dirty = true;
            schedule();
          }
        };
        document.addEventListener("visibilitychange", onVisibilityChange);

        resize();
        setReady(true);
        schedule();
      } catch {
        if (!disposed) {
          setFailed(true);
        }
      }
    })();

    return () => {
      disposed = true;
      abortCtrl.abort();
      if (raf) cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      visibilityObserver?.disconnect();
      if (onWindowKeyDown) window.removeEventListener("keydown", onWindowKeyDown);
      if (onWindowPointerMove) {
        window.removeEventListener("pointermove", onWindowPointerMove);
      }
      if (onVisibilityChange) {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
      if (img) {
        img.onload = null;
        img.onerror = null;
      }
      cv.onpointerdown = null;
      cv.onlostpointercapture = null;
      cv.onpointerleave = null;
      cv.ondblclick = null;

      if (vbo) gl.deleteBuffer(vbo);
      if (ibo) gl.deleteBuffer(ibo);
      if (tex) gl.deleteTexture(tex);
      if (vShader) gl.deleteShader(vShader);
      if (fShader) gl.deleteShader(fShader);
      if (program) gl.deleteProgram(program);
    };
  }, [
    compactMeshUrl,
    hdMeshUrl,
    fallbackMeshUrl,
    compactTextureUrl,
    hdTextureUrl,
    prefersReducedMotion,
  ]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <canvas
        ref={modelCanvasRef}
        aria-label="Animated turtle in headphones. Drag to turn, press Space to pause or double click to replay."
        className={`absolute inset-0 z-10 block h-full w-full touch-none cursor-grab active:cursor-grabbing transition-opacity duration-500 ease-in-out ${
          ready && !failed ? "opacity-100" : "opacity-0"
        }`}
      />

      <canvas
        ref={musicCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 block h-full w-full"
      />

      {!ready && !failed && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="flex items-center gap-2.5 rounded-full border border-[#d2ff00]/35 bg-[#0e2a08]/65 px-4 py-2 text-xs font-medium tracking-wide text-[#e8f8cf] backdrop-blur-md">
            <span className="h-2 w-2 animate-ping rounded-full bg-[#d2ff00]" />
            <span>Loading Turtle...</span>
          </div>
        </div>
      )}
    </div>
  );
}

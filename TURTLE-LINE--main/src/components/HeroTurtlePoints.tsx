"use client";

import React, { useEffect, useRef, useState } from "react";

interface HeroTurtlePointsProps {
  dataUrl?: string;
  prefersReducedMotion?: boolean;
}

const ENTRANCE_DURATION_SEC = 1.9;

function easeInOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}

const VS = `
precision highp float;
attribute vec3 aPos,aCol,aNormal;
attribute float aTip;
uniform mat3 uR;
uniform float uT,uAspect,uScale,uSize,uDropY;
uniform mediump float uLines;
varying vec3 color;
varying float opacity;
void main(){
 vec3 p=aPos/60000.;
 float phase=dot(p,vec3(11.,4.,8.));
 float breath=sin(1.55*uT);
 p.y+=.004*breath*(p.y+.45);
 p.x+=.004*sin(uT*.87)*smoothstep(-.1,.3,p.y);
 p+=aNormal*aTip*(.005+.002*sin(uT*1.6+phase));
 vec3 q=uR*(p-vec3(0.,0.,.054));
 vec3 n=normalize(uR*aNormal);
 float depth=1.-q.z*.30;
 gl_Position=vec4(q.x*uScale/uAspect,(q.y+.006)*uScale+uDropY*depth,-q.z,depth);
 float grain=fract(sin(dot(aPos.xy,vec2(.174,.431)))*427.3);
 gl_PointSize=uSize*(.78+.38*grain)/depth;
 float key=max(0.,dot(n,normalize(vec3(-.46,.72,.82))));
 float edge=pow(1.-max(0.,n.z),3.);
 color=aCol*(.75+.33*key+.065*n.y)*(.88+.19*grain)+vec3(.075,.088,.035)*edge;
 color+=vec3(.04,.05,.015)*pow(max(0.,dot(n,normalize(vec3(-.32,.58,1.)))),18.);
 opacity=smoothstep(-.31,.10,n.z);
 if(uLines>0.)opacity*=mix(.34,.03,aTip);
}`;

const FS = `
precision mediump float;
uniform float uLines;
varying vec3 color;
varying float opacity;
void main(){
 float alpha=opacity;
 if(uLines<.5){
  float r=length(gl_PointCoord-.5);
  alpha*=1.-smoothstep(.34,.50,r);
 }
 if(alpha<.035)discard;
 gl_FragColor=vec4(color*alpha,alpha);
}`;

export function HeroTurtlePoints({
  dataUrl = "/models/turtle-points.bin",
  prefersReducedMotion = false,
}: HeroTurtlePointsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;

    const gl = cv.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
    });
    if (!gl) {
      setFailed(true);
      return;
    }

    let disposed = false;
    let raf = 0;
    let isInView = true;
    const abortCtrl = new AbortController();

    const compileShader = (type: number, code: string) => {
      const sh = gl.createShader(type);
      if (!sh) throw new Error("Failed to create shader");
      gl.shaderSource(sh, code);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const err = gl.getShaderInfoLog(sh) || "Shader compile error";
        gl.deleteShader(sh);
        throw new Error(err);
      }
      return sh;
    };

    let program: WebGLProgram | null = null;
    let vShader: WebGLShader | null = null;
    let fShader: WebGLShader | null = null;
    let ptsBuf: WebGLBuffer | null = null;
    let connBuf: WebGLBuffer | null = null;
    let hairBuf: WebGLBuffer | null = null;
    let tipsBuf: WebGLBuffer | null = null;

    let resizeObserver: ResizeObserver | null = null;
    let visibilityObserver: IntersectionObserver | null = null;

    let paused = prefersReducedMotion;
    let onWindowKeyDown: ((e: KeyboardEvent) => void) | null = null;
    let onWindowPointerMove: ((e: PointerEvent) => void) | null = null;

    (async () => {
      try {
        const res = await fetch(dataUrl, { signal: abortCtrl.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const arrayBuf = await res.arrayBuffer();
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
          uR: gl.getUniformLocation(program, "uR"),
          uT: gl.getUniformLocation(program, "uT"),
          uAspect: gl.getUniformLocation(program, "uAspect"),
          uScale: gl.getUniformLocation(program, "uScale"),
          uSize: gl.getUniformLocation(program, "uSize"),
          uDropY: gl.getUniformLocation(program, "uDropY"),
          uLines: gl.getUniformLocation(program, "uLines"),
        };

        const bytes = new Uint8Array(arrayBuf);
        const xyz = new Int16Array(bytes.buffer);
        const count = Math.floor(bytes.length / 12);

        const lines: number[] = [];
        for (let i = 1; i < count; i++) {
          const k = i * 6;
          for (let j = 1; j <= Math.min(i, 6); j++) {
            const l = k - j * 6;
            const d =
              (xyz[k] - xyz[l]) ** 2 +
              (xyz[k + 1] - xyz[l + 1]) ** 2 +
              (xyz[k + 2] - xyz[l + 2]) ** 2;
            if (d > 120 ** 2 && d < 410 ** 2) {
              lines.push(i - j, i);
              break;
            }
          }
        }

        const posLoc = gl.getAttribLocation(program, "aPos");
        const colLoc = gl.getAttribLocation(program, "aCol");
        const normLoc = gl.getAttribLocation(program, "aNormal");
        const tipLoc = gl.getAttribLocation(program, "aTip");

        const bind = (buf: WebGLBuffer | null) => {
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.enableVertexAttribArray(posLoc);
          gl.vertexAttribPointer(posLoc, 3, gl.SHORT, false, 12, 0);
          gl.enableVertexAttribArray(colLoc);
          gl.vertexAttribPointer(colLoc, 3, gl.UNSIGNED_BYTE, true, 12, 6);
          gl.enableVertexAttribArray(normLoc);
          gl.vertexAttribPointer(normLoc, 3, gl.BYTE, true, 12, 9);
        };

        const makeBuffer = (
          bufData: ArrayBufferView,
          target: number = gl.ARRAY_BUFFER
        ) => {
          const b = gl.createBuffer();
          gl.bindBuffer(target, b);
          gl.bufferData(target, bufData, gl.STATIC_DRAW);
          return b;
        };

        ptsBuf = makeBuffer(bytes);
        connBuf = gl.getExtension("OES_element_index_uint")
          ? makeBuffer(new Uint32Array(lines), gl.ELEMENT_ARRAY_BUFFER)
          : null;

        const strands = Math.floor(count / 16);
        const fibers = new Uint8Array(strands * 24);
        const ends = new Uint8Array(strands * 2);
        for (let i = 0; i < strands; i++) {
          const p = bytes.subarray(i * 192, i * 192 + 12);
          fibers.set(p, i * 24);
          fibers.set(p, i * 24 + 12);
          ends[2 * i + 1] = 1;
        }

        hairBuf = makeBuffer(fibers);
        tipsBuf = makeBuffer(ends);

        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.clearColor(0, 0, 0, 0);

        let time = 0;
        let last = performance.now();
        let entranceElapsed = prefersReducedMotion ? ENTRANCE_DURATION_SEC : 0;
        let yaw = 0;
        let pitch = 0.045;
        let turn = 0;
        let tilt = 0;
        let drag: [number, number, number, number] | null = null;
        let hoverX = 0;
        let hoverY = 0;

        const schedule = () => {
          if (!disposed && !raf && isInView && !document.hidden) {
            last = performance.now();
            raf = requestAnimationFrame(frame);
          }
        };

        const resize = () => {
          if (disposed) return;
          const dpr = Math.min(1.75, window.devicePixelRatio || 1);
          const cw = Math.max(1, Math.round(cv.clientWidth * dpr));
          const ch = Math.max(1, Math.round(cv.clientHeight * dpr));
          if (cv.width !== cw || cv.height !== ch) {
            cv.width = cw;
            cv.height = ch;
          }
          gl.viewport(0, 0, cv.width, cv.height);
          schedule();
        };

        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(cv);

        visibilityObserver = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              isInView = entry.isIntersecting;
              if (isInView) schedule();
            }
          },
          { threshold: 0.01 }
        );
        visibilityObserver.observe(cv);

        cv.onpointerdown = (e) => {
          if (e.button !== 0) return;
          cv.setPointerCapture(e.pointerId);
          drag = [e.clientX, e.clientY, turn, tilt];
          hoverX = 0;
          hoverY = 0;
        };

        onWindowPointerMove = (e: PointerEvent) => {
          if (drag) {
            turn = drag[2] + (e.clientX - drag[0]) * 0.009;
            tilt = Math.max(
              -0.8,
              Math.min(0.8, drag[3] + (e.clientY - drag[1]) * 0.006)
            );
            schedule();
          } else if (!paused && isInView) {
            hoverX = (e.clientX / window.innerWidth - 0.5) * 0.45;
            hoverY = (e.clientY / window.innerHeight - 0.5) * 0.2;
            schedule();
          }
        };
        window.addEventListener("pointermove", onWindowPointerMove, {
          passive: true,
        });

        cv.onlostpointercapture = () => {
          drag = null;
        };
        cv.onpointerleave = () => {
          hoverX = 0;
          hoverY = 0;
          schedule();
        };
        cv.ondblclick = () => {
          turn = 0;
          tilt = 0;
          hoverX = 0;
          hoverY = 0;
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
            schedule();
          }
        };
        window.addEventListener("keydown", onWindowKeyDown);

        const frame = (now: number) => {
          raf = 0;
          if (disposed || !isInView || document.hidden) return;

          const dt = Math.min(0.05, Math.max(0, (now - last) * 0.001));
          last = now;
          if (!paused) {
            time += dt;
            entranceElapsed = Math.min(
              ENTRANCE_DURATION_SEC,
              entranceElapsed + dt
            );
          }

          const dropProgress = easeInOutCubic(
            entranceElapsed / ENTRANCE_DURATION_SEC
          );
          const dropY = prefersReducedMotion ? 0 : (1 - dropProgress) * 1.4;

          const tx = turn + hoverX + 0.083 * Math.sin(time * 0.46);
          const ty = 0.045 + tilt + hoverY + 0.023 * Math.sin(time * 0.61);
          const ease = 1 - Math.exp(-dt * 11);
          yaw += (tx - yaw) * ease;
          pitch += (ty - pitch) * ease;

          const co = Math.cos(yaw);
          const si = Math.sin(yaw);
          const c = Math.cos(pitch);
          const s = Math.sin(pitch);
          const aspect = cv.width / Math.max(1, cv.height);
          const scale = Math.min(1.69, aspect * 1.65);

          gl.depthMask(true);
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          gl.uniformMatrix3fv(U.uR, false, [
            co,
            s * si,
            -c * si,
            0,
            c,
            s,
            si,
            -s * co,
            c * co,
          ]);
          gl.uniform1f(U.uT, time);
          gl.uniform1f(U.uAspect, aspect);
          gl.uniform1f(U.uScale, scale);
          gl.uniform1f(U.uDropY, dropY);

          const pointSize = Math.max(1.9, scale * cv.height * 0.00295);
          bind(ptsBuf);
          gl.disableVertexAttribArray(tipLoc);
          gl.vertexAttrib1f(tipLoc, 0);

          // Depth-only splats keep the shell from showing through the face
          gl.colorMask(false, false, false, false);
          gl.depthRange(0.018, 1);
          gl.uniform1f(U.uSize, pointSize * 1.65);
          gl.uniform1f(U.uLines, 0);
          gl.drawArrays(gl.POINTS, 0, count);

          gl.colorMask(true, true, true, true);
          gl.depthRange(0, 1);
          gl.uniform1f(U.uSize, pointSize);
          gl.uniform1f(U.uLines, 0);
          gl.drawArrays(gl.POINTS, 0, count);

          gl.depthMask(false);
          gl.uniform1f(U.uLines, 1);
          if (connBuf) {
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, connBuf);
            gl.drawElements(gl.LINES, lines.length, gl.UNSIGNED_INT, 0);
          }

          bind(hairBuf);
          gl.bindBuffer(gl.ARRAY_BUFFER, tipsBuf);
          gl.enableVertexAttribArray(tipLoc);
          gl.vertexAttribPointer(tipLoc, 1, gl.UNSIGNED_BYTE, false, 0, 0);
          gl.drawArrays(gl.LINES, 0, strands * 2);

          if (
            !paused ||
            entranceElapsed < ENTRANCE_DURATION_SEC ||
            Math.abs(tx - yaw) + Math.abs(ty - pitch) > 0.0001
          ) {
            schedule();
          }
        };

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
      cv.onpointerdown = null;
      cv.onlostpointercapture = null;
      cv.onpointerleave = null;
      cv.ondblclick = null;

      if (ptsBuf) gl.deleteBuffer(ptsBuf);
      if (connBuf) gl.deleteBuffer(connBuf);
      if (hairBuf) gl.deleteBuffer(hairBuf);
      if (tipsBuf) gl.deleteBuffer(tipsBuf);
      if (vShader) gl.deleteShader(vShader);
      if (fShader) gl.deleteShader(fShader);
      if (program) gl.deleteProgram(program);
    };
  }, [dataUrl, prefersReducedMotion]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        aria-label="Interactive point-line turtle mascot. Drag to turn, double-click to reset, press Space to pause."
        className={`relative z-10 block h-full w-full touch-none cursor-grab active:cursor-grabbing transition-opacity duration-500 ease-in-out ${
          ready && !failed ? "opacity-100" : "opacity-0"
        }`}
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

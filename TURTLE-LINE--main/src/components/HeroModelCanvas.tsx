"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

interface HeroModelCanvasProps {
  modelUrl?: string;
  prefersReducedMotion?: boolean;
}

const ENTRANCE_DURATION_SEC = 2.2;

function easeInOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}

function createShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.05,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, "rgba(7, 22, 4, 0.55)");
    grad.addColorStop(0.5, "rgba(10, 32, 6, 0.25)");
    grad.addColorStop(1, "rgba(10, 32, 6, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function HeroModelCanvas({
  modelUrl = "/models/hero-turtle.glb?v=3",
  prefersReducedMotion = false,
}: HeroModelCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;
    let isInView = true;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0.25, 5.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "pan-y";
    container.appendChild(renderer.domElement);

    // Studio PBR environment lighting
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const ambientLight = new THREE.AmbientLight(0xdff8c4, 0.65);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfffbe8, 1.55);
    keyLight.position.set(3.2, 4.5, 4.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xb8ff3b, 1.2);
    rimLight.position.set(-3.8, 2.2, -3.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x7be02c, 0.55);
    fillLight.position.set(0, -2.5, 2.5);
    scene.add(fillLight);

    // Soft studio contact shadow underneath the 3D model
    const shadowTexture = createShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(2.8, 2.8);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = -1.25;
    scene.add(shadowMesh);

    const modelPivot = new THREE.Group();
    scene.add(modelPivot);

    // Pointer interaction state (gentle parallax + drag-to-rotate)
    let pointerNormX = 0;
    let pointerNormY = 0;
    let dragYawOffset = 0;
    let isDragging = false;
    let lastDragX = 0;

    const handlePointerMove = (e: PointerEvent) => {
      pointerNormX = (e.clientX / window.innerWidth) * 2 - 1;
      pointerNormY = (e.clientY / window.innerHeight) * 2 - 1;
      if (isDragging) {
        const dx = e.clientX - lastDragX;
        lastDragX = e.clientX;
        dragYawOffset += dx * 0.008;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      isDragging = true;
      lastDragX = e.clientX;
    };

    const handlePointerUp = () => {
      isDragging = false;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointerup", handlePointerUp);

    let restY = -0.04;
    let modelHalfHeight = 1.05;
    const updateCameraFraming = (w: number, h: number) => {
      const aspect = w / Math.max(h, 1);
      camera.aspect = aspect;
      const isCompact = w < 768;
      camera.position.z = isCompact ? 6.1 : 5.2;
      camera.position.y = isCompact ? 0.16 : 0.2;
      restY = isCompact ? 0.08 : -0.04;
      shadowMesh.position.y = restY - modelHalfHeight - 0.03;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    updateCameraFraming(width, height);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: w, height: h } = entry.contentRect;
        if (w > 0 && h > 0) {
          updateCameraFraming(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    // Pause 3D rendering when Hero is scrolled off-screen so lower sections scroll smoothly
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          isInView = entry.isIntersecting;
        }
      },
      { threshold: 0.01 }
    );
    visibilityObserver.observe(container);

    let loadedRoot: THREE.Object3D | null = null;
    let animationStartMs: number | null = null;

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;

        const root = gltf.scene;
        // Align turtle's face toward camera (+Z): the Tripo/MeshLoot GLB faces +X in source coordinates
        const isTripoMesh = Boolean(
          root.getObjectByName("tripo_node_9c536a74-56d1-45f4-b5aa-522e14c9a4f9")
        );
        root.rotation.y = isTripoMesh ? -Math.PI / 2 : 0;
        root.updateMatrixWorld(true);

        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const targetSize = 2.45;
        const scaleFactor = targetSize / maxDim;

        root.scale.setScalar(scaleFactor);
        root.position.set(
          -center.x * scaleFactor,
          -center.y * scaleFactor,
          -center.z * scaleFactor
        );

        modelHalfHeight = (size.y * scaleFactor) / 2;
        shadowMesh.position.y = restY - modelHalfHeight - 0.03;

        modelPivot.add(root);
        loadedRoot = root;

        const startDropOffset = 3.6;
        modelPivot.position.y = prefersReducedMotion
          ? restY
          : restY + startDropOffset;
        modelPivot.rotation.set(0, 0, 0);

        animationStartMs = performance.now();
        setModelLoaded(true);
      },
      undefined,
      () => {
        if (!disposed) {
          setLoadFailed(true);
        }
      }
    );

    const renderLoop = (nowMs: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(renderLoop);

      if (!isInView || document.hidden) {
        return;
      }

      if (loadedRoot && animationStartMs !== null) {
        const elapsedSec = (nowMs - animationStartMs) / 1000;

        if (prefersReducedMotion) {
          modelPivot.position.y = restY;
          modelPivot.rotation.set(0, dragYawOffset, 0);
          shadowMat.opacity = 0.72;
          shadowMesh.scale.setScalar(1);
        } else if (elapsedSec < ENTRANCE_DURATION_SEC) {
          // Smooth front-facing top-to-bottom ease-in-out entrance
          const progress = elapsedSec / ENTRANCE_DURATION_SEC;
          const eased = easeInOutCubic(progress);
          const startDropOffset = 3.6;

          modelPivot.position.y = restY + startDropOffset * (1 - eased);
          modelPivot.rotation.x +=
            (pointerNormY * 0.05 * eased - modelPivot.rotation.x) * 0.08;
          modelPivot.rotation.y +=
            (dragYawOffset + pointerNormX * 0.12 * eased - modelPivot.rotation.y) *
            0.08;
          modelPivot.rotation.z = 0;

          shadowMat.opacity = 0.12 + 0.6 * eased;
          const shadowScale = 0.52 + 0.48 * eased;
          shadowMesh.scale.set(shadowScale, shadowScale, 1);
        } else {
          // Gentle continuous ease-in-out vertical float + subtle front-facing cursor sway
          const floatTime = elapsedSec - ENTRANCE_DURATION_SEC;
          const floatOffset = Math.sin(floatTime * 1.35) * 0.08;
          const idleYaw = Math.sin(floatTime * 0.55) * 0.08;

          modelPivot.position.y = restY + floatOffset;

          const targetRotX = pointerNormY * 0.06;
          const targetRotY = idleYaw + dragYawOffset + pointerNormX * 0.15;

          modelPivot.rotation.x += (targetRotX - modelPivot.rotation.x) * 0.06;
          modelPivot.rotation.y += (targetRotY - modelPivot.rotation.y) * 0.06;
          modelPivot.rotation.z +=
            (Math.sin(floatTime * 0.85) * 0.015 - modelPivot.rotation.z) * 0.05;

          const shadowFactor = 1 - floatOffset * 0.85;
          shadowMat.opacity = 0.72;
          shadowMesh.scale.set(shadowFactor, shadowFactor, 1);
        }
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(renderLoop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const materials = Array.isArray(obj.material)
            ? obj.material
            : [obj.material];
          for (const mat of materials) {
            if (!mat) continue;
            for (const value of Object.values(mat)) {
              if (value instanceof THREE.Texture) {
                value.dispose();
              }
            }
            mat.dispose();
          }
        }
      });

      shadowTexture.dispose();
      envTarget.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [modelUrl, prefersReducedMotion]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Lush Green Studio Backdrop (matches original hero green atmosphere) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(139, 217, 36, 0.95) 0%, rgba(92, 166, 22, 0.94) 36%, rgba(45, 98, 12, 0.97) 68%, rgba(15, 44, 7, 1) 100%)",
        }}
      />

      {/* Soft Studio Floor Horizon Glow */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%]"
        style={{
          background:
            "linear-gradient(to bottom, rgba(114, 194, 30, 0) 0%, rgba(102, 182, 24, 0.34) 40%, rgba(28, 76, 10, 0.72) 100%)",
        }}
      />

      {/* Subtle Floating Lime Bokeh Accents */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="animate-pulse-glow absolute left-[16%] top-[22%] h-24 w-24 rounded-full bg-[#d2ff00]/20 blur-2xl" />
        <span className="animate-float-slow absolute right-[18%] top-[18%] h-28 w-28 rounded-full bg-[#b8f527]/20 blur-2xl" />
        <span className="animate-pulse-glow absolute left-[34%] top-[14%] h-10 w-10 rounded-full bg-[#e6ff8a]/30 blur-md" />
        <span className="animate-float-slow absolute right-[30%] bottom-[30%] h-16 w-16 rounded-full bg-[#d2ff00]/20 blur-xl" />
        <span className="animate-pulse-glow absolute left-[24%] bottom-[26%] h-12 w-12 rounded-full bg-[#c9ff4d]/25 blur-lg" />
      </div>

      {/* Interactive 3D WebGL Canvas */}
      <div
        ref={containerRef}
        aria-label="Interactive 3D MeshLoot studio model"
        className={`relative z-10 h-full w-full cursor-grab active:cursor-grabbing transition-opacity duration-500 ease-in-out ${
          modelLoaded && !loadFailed ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Subtle loading pill while the 3D model streams */}
      {!modelLoaded && !loadFailed && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="flex items-center gap-2.5 rounded-full border border-[#d2ff00]/35 bg-[#0e2a08]/65 px-4 py-2 text-xs font-medium tracking-wide text-[#e8f8cf] backdrop-blur-md">
            <span className="h-2 w-2 animate-ping rounded-full bg-[#d2ff00]" />
            <span>Loading 3D Model...</span>
          </div>
        </div>
      )}
    </div>
  );
}

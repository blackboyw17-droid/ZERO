import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildEmblemComposite, createEmblemTextures } from './three/emblemGeometry';

interface Zero3DOpeningStageProps {
  readyToEnter: boolean;
  onComplete: () => void;
}

const TOTAL_SHOWCASE_MS = 3000;
const FADE_OUT_LEAD_MS = 320;

// Pre-allocated math helpers outside render loop (zero per-frame GC)
const _camTarget = new THREE.Vector3(0, 0, 0);

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const Zero3DOpeningStage: React.FC<Zero3DOpeningStageProps> = ({
  readyToEnter,
  onComplete,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const readyRef = useRef(readyToEnter);
  const completedRef = useRef(false);
  const fadingRef = useRef(false);
  const mountStartRef = useRef<number>(performance.now());
  const onCompleteRef = useRef(onComplete);

  const [exiting, setExiting] = useState(false);

  readyRef.current = readyToEnter;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!readyToEnter || completedRef.current) return;
    const elapsed = performance.now() - mountStartRef.current;
    if (elapsed >= TOTAL_SHOWCASE_MS) {
      fadingRef.current = true;
      setExiting(true);
      const t = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current();
        }
      }, FADE_OUT_LEAD_MS);
      return () => window.clearTimeout(t);
    }
  }, [readyToEnter]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      onCompleteRef.current();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // Scene & matching horizon fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04060a);
    scene.fog = new THREE.FogExp2(0x04060a, 0.042);

    // Procedural Studio Environment (RoomEnvironment) on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Responsive camera framing for portrait mobile & wide viewports
    const isPortrait = width < 520;
    const fov = isPortrait ? 45 : 35;
    const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 60);
    camera.position.set(-2.3, -0.75, isPortrait ? 8.4 : 7.0);
    camera.lookAt(_camTarget);

    // 3-point warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x090d16, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.75);
    keyLight.position.set(3.8, 5.2, 4.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -3.4;
    keyLight.shadow.camera.right = 3.4;
    keyLight.shadow.camera.top = 3.4;
    keyLight.shadow.camera.bottom = -3.4;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.75);
    rimLight.position.set(-4.4, -1.6, -3.8);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.72);
    fillLight.position.set(-3.4, 2.2, 3.0);
    scene.add(fillLight);

    // Studio Area Softboxes & Selective Post-Processing on GPU
    let warmSoftbox: THREE.RectAreaLight | null = null;
    let coolSoftbox: THREE.RectAreaLight | null = null;
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();

      warmSoftbox = new THREE.RectAreaLight(0xfff4e6, 5.8, 5.6, 1.7);
      warmSoftbox.position.set(3.4, 2.8, 4.2);
      warmSoftbox.lookAt(0, 0, 0);
      scene.add(warmSoftbox);

      coolSoftbox = new THREE.RectAreaLight(0x38bdf8, 4.2, 5.0, 1.4);
      coolSoftbox.position.set(-3.6, -2.4, 3.4);
      coolSoftbox.lookAt(0, 0, 0);
      scene.add(coolSoftbox);

      composer = new EffectComposer(renderer);
      const renderPass = new RenderPass(scene, camera);
      composer.addPass(renderPass);

      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.38, // subtle luxury bloom
        0.52,
        0.84
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    // Procedural Textures & 9-Part Slashed Circular Emblem (zero "ZERO" text)
    const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const textures = createEmblemTextures(maxAniso);
    const emblem = buildEmblemComposite(textures, isSoftwareGl);
    scene.add(emblem.root);

    // Contact shadow plane beneath sculpture
    const shadowGeo = new THREE.PlaneGeometry(5.8, 5.8);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -2.25;
    scene.add(shadowPlane);

    // Matte dark studio floor
    const stageGeo = new THREE.CircleGeometry(16, 48);
    const stageMat = new THREE.MeshStandardMaterial({
      color: 0x05070b,
      roughness: 0.88,
      metalness: 0.14,
    });
    const stageMesh = new THREE.Mesh(stageGeo, stageMat);
    stageMesh.rotation.x = -Math.PI / 2;
    stageMesh.position.y = -2.28;
    stageMesh.receiveShadow = !isSoftwareGl;
    scene.add(stageMesh);

    // Optical depth dust particles
    const particleCount = 96;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2 * 4;
      const rad = 2.2 + (i % 9) * 0.52;
      pPositions[i * 3] = Math.cos(angle) * rad;
      pPositions[i * 3 + 1] = ((i % 15) - 7) * 0.36;
      pPositions[i * 3 + 2] = Math.sin(angle) * rad - 1.4;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.095,
      map: textures.particleMap,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Initial dramatic separated pose along 45-degree diagonal axis
    const diagNorm = Math.SQRT1_2;
    let sepDist = 1.68;
    let pointerYaw = 0;
    let pointerPitch = 0;
    let currentYaw = -1.15;
    let currentPitch = 0.45;
    let pointerDown = false;
    let lastPx = 0;
    let lastPy = 0;

    emblem.upperHalfGroup.position.set(-diagNorm * sepDist, diagNorm * sepDist, 0.48);
    emblem.lowerHalfGroup.position.set(diagNorm * sepDist, -diagNorm * sepDist, -0.48);
    emblem.innerCollar.scale.setScalar(0.12);
    emblem.innerGlowRing.scale.setScalar(0.12);
    emblem.innerCore.scale.setScalar(0.12);
    emblem.outerHaloGroup.scale.setScalar(1.38);
    emblem.outerHaloGroup.rotation.set(0.65, -0.75, 0.9);
    emblem.root.scale.setScalar(0.62);

    const onPointerDown = (e: PointerEvent) => {
      pointerDown = true;
      lastPx = e.clientX;
      lastPy = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (pointerDown) {
        const dx = e.clientX - lastPx;
        const dy = e.clientY - lastPy;
        lastPx = e.clientX;
        lastPy = e.clientY;
        pointerYaw += dx * 0.009;
        pointerPitch = THREE.MathUtils.clamp(pointerPitch + dy * 0.007, -0.55, 0.55);
      } else {
        const nx = (e.clientX / (container.clientWidth || 1)) * 2 - 1;
        const ny = (e.clientY / (container.clientHeight || 1)) * 2 - 1;
        pointerYaw = nx * 0.28;
        pointerPitch = ny * 0.2;
      }
    };
    const onPointerUp = () => {
      pointerDown = false;
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.fov = w < 520 ? 45 : 35;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const pr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h);
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.resolution.set(w, h);
    };
    window.addEventListener('resize', onResize);

    // 3.0-second real-time choreography + software-WebGL afterDraw pacing
    const mountStartMs = performance.now();
    mountStartRef.current = mountStartMs;
    let frameId = 0;
    let disposed = false;
    let lastTickMs = mountStartMs;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function renderFrame() {
      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    }

    function tick() {
      if (disposed) return;
      const nowMs = performance.now();
      const wallElapsedMs = nowMs - mountStartMs;
      const tSec = wallElapsedMs / 1000;
      const delta = Math.min((nowMs - lastTickMs) / 1000, 0.05);
      lastTickMs = nowMs;

      // Act 1 (0 -> 1.15s): Halves glide cleanly into 45-degree precision lock
      sepDist = THREE.MathUtils.damp(sepDist, 0, 5.8, delta);
      const zSep = sepDist * 0.3;
      emblem.upperHalfGroup.position.set(-diagNorm * sepDist, diagNorm * sepDist, zSep);
      emblem.lowerHalfGroup.position.set(diagNorm * sepDist, -diagNorm * sepDist, -zSep);

      // Machined bore core & glow ring snap smoothly into center
      const coreTarget = tSec > 0.12 ? 1 : 0.12;
      const coreScale = THREE.MathUtils.damp(emblem.innerCollar.scale.x, coreTarget, 6.2, delta);
      emblem.innerCollar.scale.setScalar(coreScale);
      emblem.innerGlowRing.scale.setScalar(coreScale);
      emblem.innerCore.scale.setScalar(coreScale);

      // Outer gimbal halo & 36 instanced chrono ticks align flush with emblem
      const haloScale = THREE.MathUtils.damp(emblem.outerHaloGroup.scale.x, 1.0, 4.8, delta);
      emblem.outerHaloGroup.scale.setScalar(haloScale);
      emblem.outerHaloGroup.rotation.x = THREE.MathUtils.damp(emblem.outerHaloGroup.rotation.x, 0, 4.2, delta);
      emblem.outerHaloGroup.rotation.y = THREE.MathUtils.damp(emblem.outerHaloGroup.rotation.y, 0, 4.2, delta);
      emblem.outerHaloGroup.rotation.z = THREE.MathUtils.damp(
        emblem.outerHaloGroup.rotation.z,
        tSec * 0.22,
        4.2,
        delta
      );
      emblem.outerHaloSecondary.rotation.z = -tSec * 0.35;

      // Optical surge pulse right as crescent halves lock at ~1.05s
      const lockPulse = Math.exp(-Math.pow((tSec - 1.1) / 0.35, 2));
      emblem.seamGlowMat.emissiveIntensity = 1.05 + lockPulse * 1.65;
      emblem.glowRingMat.emissiveIntensity = 0.95 + lockPulse * 1.85;

      // Act 3 (2.35s -> 3.00s): Cinematic forward dolly push into auto-open
      const isFinale = tSec >= 2.35;
      const targetRootScale = isFinale ? 1.09 : 1.0;
      const heroScale = THREE.MathUtils.damp(emblem.root.scale.x, targetRootScale, 5.0, delta);
      emblem.root.scale.setScalar(heroScale);

      const heroArcYaw = Math.sin(Math.min(tSec / 2.4, 1) * Math.PI) * 0.32;
      currentYaw = THREE.MathUtils.damp(currentYaw, pointerYaw + heroArcYaw, 4.4, delta);
      currentPitch = THREE.MathUtils.damp(
        currentPitch,
        pointerPitch + Math.cos(tSec * 1.4) * 0.06,
        4.4,
        delta
      );

      emblem.root.rotation.y = currentYaw;
      emblem.root.rotation.x = currentPitch;
      emblem.root.position.y = Math.sin(tSec * 1.8) * 0.055;

      // Sweeping studio key light & softboxes across concentric brushed grooves
      keyLight.position.x = 3.8 * Math.cos(tSec * 1.05) + 0.8;
      keyLight.position.y = 4.6 + Math.sin(tSec * 1.2) * 0.6;
      if (warmSoftbox) {
        warmSoftbox.position.x = 3.8 * Math.cos(tSec * 0.85);
        warmSoftbox.lookAt(0, 0, 0);
      }
      if (coolSoftbox) {
        coolSoftbox.position.x = -3.6 * Math.cos(tSec * 0.75);
        coolSoftbox.lookAt(0, 0, 0);
      }
      particles.rotation.y = tSec * 0.14;

      // Camera swoops from dramatic oblique start -> hero framing -> finale push
      const vw = container?.clientWidth || window.innerWidth;
      const baseZ = vw < 520 ? 6.15 : 4.95;
      const targetCamZ = isFinale ? baseZ - 0.65 : baseZ;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, 0, 4.2, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.08, 4.2, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 4.2, delta);
      camera.lookAt(_camTarget);

      renderFrame();

      // Strict 3.0-second auto-open timeline
      if (
        wallElapsedMs >= TOTAL_SHOWCASE_MS - FADE_OUT_LEAD_MS &&
        readyRef.current &&
        !fadingRef.current
      ) {
        fadingRef.current = true;
        setExiting(true);
      }
      if (wallElapsedMs >= TOTAL_SHOWCASE_MS && readyRef.current && !completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current();
        return;
      }

      if (!disposed) {
        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      renderFrame();
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);

      emblem.dispose();
      textures.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      stageGeo.dispose();
      stageMat.dispose();
      pGeo.dispose();
      pMat.dispose();
      if (bloomPass) bloomPass.dispose();
      if (composer) composer.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[70] bg-[#04060a] select-none overflow-hidden transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Pure Unobstructed 100% 3D Viewport (Zero text, zero buttons, zero blur over WebGL) */}
      <div
        ref={mountRef}
        className="absolute inset-0 cursor-grab active:cursor-grabbing touch-none"
      />
    </div>
  );
};

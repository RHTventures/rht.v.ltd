import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Eye, EyeOff, Pause, Play, RotateCcw } from 'lucide-react';

type CameraPreset = 'architectural' | 'elevated' | 'closeup';
type LightingMood = 'obsidian' | 'warm-studio';

interface HeroMonolithSceneProps {
  className?: string;
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  architectural: { pos: [0.4, 1.85, 6.2], target: [0, 1.3, 0] },
  elevated: { pos: [3.6, 3.6, 4.9], target: [0, 1.2, 0] },
  closeup: { pos: [-1.4, 1.5, 3.8], target: [0, 1.45, 0] },
};

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const shade = 110 + Math.floor(Math.sin(y * 0.7) * 18 + (y % 7) * 4);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 256, 1);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0,0,0,0.72)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.32)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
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

export const HeroMonolithScene: React.FC<HeroMonolithSceneProps> = ({ className = '' }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [preset, setPreset] = useState<CameraPreset>('architectural');
  const [mood, setMood] = useState<LightingMood>('obsidian');
  const [paused, setPaused] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const stateRef = useRef({
    preset: 'architectural' as CameraPreset,
    mood: 'obsidian' as LightingMood,
    paused: false,
    pointerX: 0,
    pointerY: 0,
  });

  useEffect(() => {
    stateRef.current.preset = preset;
    stateRef.current.mood = mood;
    stateRef.current.paused = paused;
  }, [preset, mood, paused]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);

    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'h' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || reducedMotion) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07080a);
    scene.fog = new THREE.FogExp2(0x07080a, 0.055);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || 1280) / (container.clientHeight || 720),
      0.1,
      100
    );
    camera.position.set(...CAMERA_PRESETS.architectural.pos);

    // Three-point warm/cool studio lighting rig
    const keyLight = new THREE.DirectionalLight(0xffe1bd, 2.4);
    keyLight.position.set(5, 7, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiFill = new THREE.HemisphereLight(0x9bbce6, 0x10131a, 0.75);
    scene.add(hemiFill);

    const rimLight = new THREE.DirectionalLight(0xc8a97e, 1.35);
    rimLight.position.set(-5, 3, -4);
    scene.add(rimLight);

    const brushedBump = createBrushedMetalTexture();
    const contactShadowTex = createContactShadowTexture();

    // Shared PBR materials with distinct roughness/metalness contrast (>= 0.25 spread)
    const obsidianStoneMat = new THREE.MeshStandardMaterial({
      color: 0x11141c,
      roughness: 0.72,
      metalness: 0.18,
      bumpMap: brushedBump,
      bumpScale: 0.008,
    });
    const brushedTitaniumMat = new THREE.MeshPhysicalMaterial({
      color: 0x262c38,
      roughness: 0.34,
      metalness: 0.88,
      clearcoat: 0.25,
      bumpMap: brushedBump,
      bumpScale: 0.004,
    });
    const satinBrassMat = new THREE.MeshPhysicalMaterial({
      color: 0xc8a97e,
      roughness: 0.18,
      metalness: 0.94,
      clearcoat: 0.45,
      anisotropy: 0.7,
    });
    const smokedGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x1b2230,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: isSoftwareGl ? 0.38 : 0.62,
      clearcoat: 1.0,
      depthWrite: false,
    });

    // Architectural stone floor + grounded radial contact shadow
    const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(18, 48), obsidianStoneMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(2.35, 48),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.018;
    scene.add(contactShadow);

    // Composite 9-Part Hero Sculptural Monolith & Venture Gyroscope (pivoted at bottom-center y=0)
    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    // Part 1 & 2: Two-tier LatheGeometry architectural plinth sitting flush at y=0
    const plinthProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(1.45, 0.0),
      new THREE.Vector2(1.4, 0.14),
      new THREE.Vector2(1.12, 0.18),
      new THREE.Vector2(1.06, 0.34),
      new THREE.Vector2(0.0, 0.34),
    ];
    const plinthGeo = new THREE.LatheGeometry(plinthProfile, 48);
    const plinthMesh = new THREE.Mesh(plinthGeo, obsidianStoneMat);
    plinthMesh.castShadow = true;
    plinthMesh.receiveShadow = true;
    heroGroup.add(plinthMesh);

    // Part 3: Satin brass base inlay collar
    const collarGeo = new THREE.TorusGeometry(1.13, 0.024, 16, 64);
    const collarMesh = new THREE.Mesh(collarGeo, satinBrassMat);
    collarMesh.rotation.x = Math.PI / 2;
    collarMesh.position.y = 0.19;
    heroGroup.add(collarMesh);

    // Part 4: Primary beveled ExtrudeGeometry octagonal monolith core
    const octShape = new THREE.Shape();
    const r = 0.56;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) octShape.moveTo(x, y);
      else octShape.lineTo(x, y);
    }
    octShape.closePath();
    const coreGeo = new THREE.ExtrudeGeometry(octShape, {
      depth: 1.9,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.05,
      bevelSegments: 4,
    });
    coreGeo.rotateX(-Math.PI / 2);
    const monolithGroup = new THREE.Group();
    monolithGroup.position.y = 0.52;
    heroGroup.add(monolithGroup);

    const coreMesh = new THREE.Mesh(coreGeo, brushedTitaniumMat);
    coreMesh.castShadow = true;
    coreMesh.receiveShadow = true;
    monolithGroup.add(coreMesh);

    // Part 5: Smoked glass crown architectural jacket
    const glassGeo = new THREE.CylinderGeometry(0.68, 0.68, 1.35, 8, 1, true);
    const glassMesh = new THREE.Mesh(glassGeo, smokedGlassMat);
    glassMesh.position.y = 1.0;
    glassMesh.renderOrder = 3;
    monolithGroup.add(glassMesh);

    // Part 6: Brass vertical architectural ribs (4 precision flutes)
    const ribGeo = new THREE.BoxGeometry(0.04, 1.85, 0.09);
    for (let i = 0; i < 4; i++) {
      const rib = new THREE.Mesh(ribGeo, satinBrassMat);
      const angle = (i * Math.PI) / 2;
      rib.position.set(Math.cos(angle) * 0.58, 0.96, Math.sin(angle) * 0.58);
      rib.rotation.y = -angle;
      monolithGroup.add(rib);
    }

    // Parts 7 & 8: Dual concentric precision gyroscope rings representing multi-brand ecosystem
    const ringOuterGroup = new THREE.Group();
    ringOuterGroup.position.y = 1.48;
    heroGroup.add(ringOuterGroup);

    const ringOuterGeo = new THREE.TorusGeometry(1.75, 0.026, 20, 96);
    const ringOuterMesh = new THREE.Mesh(ringOuterGeo, satinBrassMat);
    ringOuterMesh.rotation.x = Math.PI * 0.36;
    ringOuterGroup.add(ringOuterMesh);

    const ringInnerGroup = new THREE.Group();
    ringInnerGroup.position.y = 1.48;
    heroGroup.add(ringInnerGroup);

    const ringInnerGeo = new THREE.TorusGeometry(1.32, 0.018, 16, 80);
    const ringInnerMesh = new THREE.Mesh(ringInnerGeo, brushedTitaniumMat);
    ringInnerMesh.rotation.x = -Math.PI * 0.28;
    ringInnerMesh.rotation.z = Math.PI * 0.18;
    ringInnerGroup.add(ringInnerMesh);

    // Part 9: Three composite brand satellite nodes orbiting on the outer ring
    const satelliteColors = [0xc8a97e, 0x7ea88e, 0xd1a77a];
    const satelliteGeo = new THREE.OctahedronGeometry(0.11, 0);
    const satelliteCollarGeo = new THREE.TorusGeometry(0.15, 0.012, 10, 32);
    satelliteColors.forEach((hex, idx) => {
      const nodeGroup = new THREE.Group();
      const angle = (idx / satelliteColors.length) * Math.PI * 2;
      nodeGroup.position.set(Math.cos(angle) * 1.75, Math.sin(angle) * 1.75 * Math.cos(Math.PI * 0.36), Math.sin(angle) * 1.75 * Math.sin(Math.PI * 0.36));
      const mat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.22, metalness: 0.85 });
      nodeGroup.add(new THREE.Mesh(satelliteGeo, mat));
      nodeGroup.add(new THREE.Mesh(satelliteCollarGeo, brushedTitaniumMat));
      ringOuterGroup.add(nodeGroup);
    });

    // Instanced subtle architectural dust nodes (> 20 repeated elements -> InstancedMesh)
    const particleCount = 72;
    const particleGeo = new THREE.BoxGeometry(0.025, 0.025, 0.025);
    const particleMat = new THREE.MeshStandardMaterial({ color: 0xc8a97e, roughness: 0.4, metalness: 0.8 });
    const instancedParticles = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < particleCount; i++) {
      const radius = 2.6 + (i % 7) * 0.55;
      const theta = (i / particleCount) * Math.PI * 2 * 3;
      const y = 0.4 + ((i * 19) % 34) * 0.1;
      dummy.position.set(Math.cos(theta) * radius, y, Math.sin(theta) * radius);
      dummy.rotation.set(i * 0.3, i * 0.5, 0);
      const scale = 0.75 + ((i % 5) * 0.12);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      instancedParticles.setMatrixAt(i, dummy.matrix);
    }
    instancedParticles.computeBoundingSphere();
    scene.add(instancedParticles);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pre-allocated scratch vectors for zero-GC render loop
    const _targetCamPos = new THREE.Vector3(...CAMERA_PRESETS.architectural.pos);
    const _currentLookAt = new THREE.Vector3(...CAMERA_PRESETS.architectural.target);
    const _targetLookAt = new THREE.Vector3(...CAMERA_PRESETS.architectural.target);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      stateRef.current.pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      stateRef.current.pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = container.clientWidth || 1280;
      const h = container.clientHeight || 720;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!stateRef.current.paused) {
        elapsed += dt;
        monolithGroup.rotation.y = elapsed * 0.16;
        ringOuterGroup.rotation.y = -elapsed * 0.22;
        ringInnerGroup.rotation.y = elapsed * 0.31;
        ringInnerGroup.rotation.x = Math.sin(elapsed * 0.4) * 0.14;
        instancedParticles.rotation.y = elapsed * 0.03;
      }

      const activePreset = CAMERA_PRESETS[stateRef.current.preset];
      _targetCamPos.set(
        activePreset.pos[0] + stateRef.current.pointerX * 0.45,
        activePreset.pos[1] - stateRef.current.pointerY * 0.22,
        activePreset.pos[2]
      );
      _targetLookAt.set(...activePreset.target);

      const dampFactor = 1 - Math.exp(-4.5 * dt);
      camera.position.lerp(_targetCamPos, dampFactor);
      _currentLookAt.lerp(_targetLookAt, dampFactor);
      camera.lookAt(_currentLookAt);

      if (stateRef.current.mood === 'warm-studio') {
        keyLight.intensity = THREE.MathUtils.lerp(keyLight.intensity, 3.1, dampFactor);
        rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, 1.9, dampFactor);
      } else {
        keyLight.intensity = THREE.MathUtils.lerp(keyLight.intensity, 2.4, dampFactor);
        rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, 1.35, dampFactor);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      brushedBump.dispose();
      contactShadowTex.dispose();
      envTarget.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      renderer.dispose();
    };
  }, [reducedMotion]);

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#07080A] ${className}`}>
      {reducedMotion || webglUnavailable ? (
        <div
          data-testid="hero-3d-fallback"
          className="w-full h-full bg-gradient-to-br from-[#07080A] via-[#10141D] to-[#19140E] flex items-center justify-center"
        >
          <div className="w-64 h-64 rounded-full border border-[#C8A97E]/25 flex items-center justify-center">
            <div className="w-40 h-40 rounded-full border border-white/10" />
          </div>
        </div>
      ) : (
        <div
          ref={mountRef}
          data-testid="hero-3d-canvas"
          className="w-full h-full"
          aria-label="Interactive 3D RHT Ventures architectural monolith"
        />
      )}

      {/* Collapsible compact bottom control dock (solid rgba surface, no backdrop-filter over WebGL) */}
      {!reducedMotion && !webglUnavailable && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[94vw]">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            aria-label={dockOpen ? 'Hide 3D scene controls' : 'Show 3D scene controls'}
            className="px-3 py-1 rounded-md text-[11px] font-medium text-[#C8A97E] bg-[#0B0D12]/90 border border-white/10 hover:border-[#C8A97E]/50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            {dockOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {dockOpen ? 'Hide Scene Controls' : 'Scene Controls'}
          </button>

          {dockOpen && (
            <div className="flex flex-wrap items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#0B0D12]/92 border border-white/10 text-xs">
              <div className="flex items-center gap-1">
                {(['architectural', 'elevated', 'closeup'] as CameraPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPreset(p)}
                    className={`px-2.5 py-1 rounded-md capitalize transition-colors whitespace-nowrap ${
                      preset === p
                        ? 'bg-[#C8A97E] text-[#07080A] font-medium'
                        : 'text-[#98A0AE] hover:text-[#F4F5F7]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <span className="text-white/15" aria-hidden="true">|</span>
              <button
                type="button"
                onClick={() => setMood((m) => (m === 'obsidian' ? 'warm-studio' : 'obsidian'))}
                className="px-2.5 py-1 rounded-md text-[#98A0AE] hover:text-[#F4F5F7] transition-colors whitespace-nowrap"
              >
                Light: {mood === 'obsidian' ? 'Obsidian' : 'Warm Studio'}
              </button>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Resume 3D motion' : 'Pause 3D motion'}
                className="px-2 py-1 rounded-md text-[#98A0AE] hover:text-[#F4F5F7] transition-colors inline-flex items-center gap-1 whitespace-nowrap"
              >
                {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {paused ? 'Resume' : 'Pause'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreset('architectural');
                  setMood('obsidian');
                  setPaused(false);
                }}
                aria-label="Reset 3D camera"
                className="p-1.5 rounded-md text-[#98A0AE] hover:text-[#F4F5F7] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

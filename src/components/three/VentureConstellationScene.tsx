import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { BrandEntity } from '../../types/cms';

interface VentureConstellationSceneProps {
  brands: BrandEntity[];
  activeSlug: string | null;
  onSelectBrand: (slug: string) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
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

export const VentureConstellationScene: React.FC<VentureConstellationSceneProps> = ({
  brands,
  activeSlug,
  onSelectBrand,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const activeSlugRef = useRef(activeSlug);
  const onSelectRef = useRef(onSelectBrand);

  useEffect(() => {
    activeSlugRef.current = activeSlug;
    onSelectRef.current = onSelectBrand;
  }, [activeSlug, onSelectBrand]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || reducedMotion || brands.length === 0) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || 960, container.clientHeight || 420);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090b10);
    scene.fog = new THREE.FogExp2(0x090b10, 0.055);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 960) / (container.clientHeight || 420),
      0.1,
      100
    );
    camera.position.set(0, 3.4, 7.6);
    camera.lookAt(0, 0.4, 0);

    const key = new THREE.DirectionalLight(0xffe4c4, 2.2);
    key.position.set(5, 8, 5);
    scene.add(key);
    scene.add(new THREE.HemisphereLight(0x8cb4e6, 0x0d1016, 0.8));

    // Central Parent Hub (Composite 4-part RHT Ventures Core)
    const hubGroup = new THREE.Group();
    const hubMat = new THREE.MeshStandardMaterial({ color: 0x222834, roughness: 0.35, metalness: 0.86 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc8a97e, roughness: 0.2, metalness: 0.94 });
    const hubBase = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 0.26, 32), hubMat);
    hubBase.position.y = 0.13;
    hubGroup.add(hubBase);
    const hubTower = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.05, 8), hubMat);
    hubTower.position.y = 0.75;
    hubGroup.add(hubTower);
    const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.025, 16, 48), brassMat);
    hubRing.rotation.x = Math.PI / 2;
    hubRing.position.y = 0.72;
    hubGroup.add(hubRing);
    scene.add(hubGroup);

    // Orbital track ring
    const orbitRadius = 3.1;
    const track = new THREE.Mesh(
      new THREE.TorusGeometry(orbitRadius, 0.012, 12, 96),
      new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.5, metalness: 0.7 })
    );
    track.rotation.x = Math.PI / 2;
    track.position.y = 0.35;
    scene.add(track);

    // Brand Nodes (Composite 3-part pedestals colored with each brand's isolated accent)
    const interactables: THREE.Object3D[] = [];
    const nodePositions = new Map<string, THREE.Vector3>();
    const nodeMeshes: { slug: string; group: THREE.Group; baseAngle: number }[] = [];

    brands.forEach((brand, index) => {
      const angle = (index / brands.length) * Math.PI * 2 - Math.PI / 4;
      const x = Math.cos(angle) * orbitRadius;
      const z = Math.sin(angle) * orbitRadius;
      const accentHex = new THREE.Color(brand.theme?.accent || '#C8A97E');

      const nodeGroup = new THREE.Group();
      nodeGroup.position.set(x, 0, z);

      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.5, 0.18, 24),
        new THREE.MeshStandardMaterial({ color: 0x161a24, roughness: 0.7, metalness: 0.2 })
      );
      pedestal.position.y = 0.09;
      nodeGroup.add(pedestal);

      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.34, 0),
        new THREE.MeshPhysicalMaterial({
          color: accentHex,
          roughness: 0.22,
          metalness: 0.85,
          clearcoat: 0.6,
        })
      );
      gem.position.y = 0.72;
      gem.userData = { brandSlug: brand.slug };
      nodeGroup.add(gem);

      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.46, 0.018, 12, 48),
        new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.28, metalness: 0.9 })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.36;
      nodeGroup.add(halo);

      // Raycast hit proxy
      const hitProxy = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 12, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitProxy.position.y = 0.6;
      hitProxy.userData = { brandSlug: brand.slug };
      nodeGroup.add(hitProxy);
      interactables.push(hitProxy);

      nodePositions.set(brand.slug, new THREE.Vector3(x, 0.6, z));
      nodeMeshes.push({ slug: brand.slug, group: nodeGroup, baseAngle: angle });
      scene.add(nodeGroup);
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      const slug = hits[0]?.object?.userData?.brandSlug;
      if (typeof slug === 'string') {
        onSelectRef.current(slug);
      }
    };
    renderer.domElement.addEventListener('click', onClick);

    const onResize = () => {
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);

    const _targetCam = new THREE.Vector3(0, 3.4, 7.6);
    const _targetLook = new THREE.Vector3(0, 0.4, 0);
    const _currentLook = new THREE.Vector3(0, 0.4, 0);

    let disposed = false;
    let isVisible = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      if (disposed || !isVisible) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed || !isVisible) {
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

    function renderFrame(advance: boolean) {
      const now = performance.now();
      const dt = advance ? Math.min(0.05, (now - lastTime) / 1000) : 0;
      lastTime = now;
      elapsed += dt;

      hubGroup.rotation.y = elapsed * 0.2;
      nodeMeshes.forEach((n, idx) => {
        const gem = n.group.children[1];
        if (gem) {
          gem.rotation.y = elapsed * 0.6 + idx;
          gem.position.y = 0.72 + Math.sin(elapsed * 1.4 + idx) * 0.07;
        }
      });

      const activePos = activeSlugRef.current ? nodePositions.get(activeSlugRef.current) : null;
      if (activePos) {
        _targetCam.set(activePos.x * 1.55, 2.3, activePos.z * 1.55 + 3.4);
        _targetLook.copy(activePos);
      } else {
        _targetCam.set(0, 3.4, 7.6);
        _targetLook.set(0, 0.4, 0);
      }

      const damp = advance ? 1 - Math.exp(-4.2 * dt) : 1;
      camera.position.lerp(_targetCam, damp);
      _currentLook.lerp(_targetLook, damp);
      camera.lookAt(_currentLook);

      renderer.render(scene, camera);
    }

    function tick() {
      if (disposed || !isVisible) return;
      renderFrame(true);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    // Render one crisp initial frame, then animate only while visible in viewport
    renderFrame(false);

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              const nextVisible = Boolean(entry?.isIntersecting);
              if (nextVisible === isVisible) return;
              isVisible = nextVisible;
              if (isVisible) {
                lastTime = performance.now();
                tick();
              } else {
                cancelAnimationFrame(frameId);
                clearTimeout(frameId);
              }
            },
            { threshold: 0.05 }
          )
        : null;

    if (observer) {
      observer.observe(container);
    } else {
      isVisible = true;
      tick();
    }

    return () => {
      disposed = true;
      isVisible = false;
      observer?.disconnect();
      resizeObserver?.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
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
  }, [brands, reducedMotion]);

  if (reducedMotion) {
    return (
      <div className="h-[360px] rounded-xl border border-white/8 bg-[#0D0F14] flex flex-wrap items-center justify-center gap-4 p-6">
        {brands.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => onSelectBrand(b.slug)}
            className="px-4 py-3 rounded-lg border border-white/10 bg-[#131720] text-sm text-[#F4F5F7]"
          >
            {b.name}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[420px] rounded-2xl overflow-hidden border border-[var(--rht-border)] bg-[#090B10]">
      <div
        ref={mountRef}
        data-testid="ventures-3d-canvas"
        className="w-full h-full min-h-[420px] cursor-pointer"
        aria-label="Interactive 3D portfolio brand constellation"
      />
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-wrap sm:flex-nowrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0B0D12]/92 border border-white/10 max-w-[94%]">
        <button
          type="button"
          onClick={() => onSelectBrand('')}
          className={`px-2.5 py-1 rounded text-xs transition-colors whitespace-nowrap ${
            !activeSlug ? 'bg-[#C8A97E] text-[#07080A] font-medium' : 'text-[#98A0AE] hover:text-[#F4F5F7]'
          }`}
        >
          Overview
        </button>
        {brands.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => onSelectBrand(b.slug)}
            className={`px-2.5 py-1 rounded text-xs transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
              activeSlug === b.slug
                ? 'bg-white/12 text-[#F4F5F7] font-medium'
                : 'text-[#98A0AE] hover:text-[#F4F5F7]'
            }`}
          >
            <span
              className="w-2 h-2 rounded-sm shrink-0"
              style={{ backgroundColor: b.theme.accent }}
              aria-hidden="true"
            />
            {b.name}
          </button>
        ))}
      </div>
    </div>
  );
};

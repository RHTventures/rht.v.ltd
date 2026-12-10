import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { computeLaptopPose } from './laptopKinematics';
import {
  createBrushedMetalTexture,
  createContactShadowTexture,
  createLidEmblemTexture,
  paintWorkspaceScreen,
} from './laptopScreenTexture';

export interface ThreeLaptopStageProps {
  /** Ref containing live normalized scroll progress [0..1] */
  progressRef: React.MutableRefObject<number>;
  /** Currently selected GenAI workspace source displayed on the 3D OLED screen */
  selectedSourceId: string;
  /** Respect user prefers-reduced-motion */
  reducedMotion: boolean;
  /** Callback to let parent request an immediate re-render when scroll updates */
  onRegisterRenderTrigger?: (trigger: () => void) => void;
}

const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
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

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

export const ThreeLaptopStage: React.FC<ThreeLaptopStageProps> = ({
  progressRef,
  selectedSourceId,
  reducedMotion,
  onRegisterRenderTrigger,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const screenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const screenTextureRef = useRef<THREE.CanvasTexture | null>(null);
  const renderTriggerRef = useRef<(() => void) | null>(null);
  const reducedMotionRef = useRef<boolean>(reducedMotion);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
    renderTriggerRef.current?.();
  }, [reducedMotion]);

  // Repaint the 3D OLED screen CanvasTexture whenever the selected source changes
  useEffect(() => {
    if (screenCanvasRef.current && screenTextureRef.current) {
      paintWorkspaceScreen(screenCanvasRef.current, selectedSourceId);
      screenTextureRef.current.needsUpdate = true;
      renderTriggerRef.current?.();
    }
  }, [selectedSourceId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    // Renderer setup (Three.js r160+ PBR color pipeline)
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x040807, 0);

    const initW = Math.max(container.clientWidth, 320);
    const initH = Math.max(container.clientHeight, 260);
    renderer.setSize(initW, initH, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    // Scene & subtle horizon fog blending into #040807
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x040807, 0.045);

    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 40);

    // Mandatory Studio PMREM Environment Map (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Balanced 3-Point Studio Lighting Rig + Softbox
    const hemiLight = new THREE.HemisphereLight(0xb8d9ce, 0x08120f, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.9);
    keyLight.position.set(4.2, 6.5, 4.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      const d = 3.2;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    // Emerald-mint rim backlight outlining the chamfered aluminum lid silhouette
    const rimLight = new THREE.DirectionalLight(0x34d399, 1.45);
    rimLight.position.set(-3.6, 3.2, -4.4);
    scene.add(rimLight);

    // Soft cool fill on the opposite flank
    const fillLight = new THREE.DirectionalLight(0xc9e4dc, 0.65);
    fillLight.position.set(-4.5, 2.2, 3.0);
    scene.add(fillLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xeefcf6, 2.2, 4.2, 1.6);
      softbox.position.set(0, 4.2, 1.2);
      softbox.lookAt(0, 0.3, 0);
      scene.add(softbox);
    }

    // Track disposable resources
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      textures.push(t);
      return t;
    };

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Procedural Textures
    const brushedTex = trackTex(createBrushedMetalTexture());
    brushedTex.anisotropy = maxAnisotropy;

    const shadowTex = trackTex(createContactShadowTexture());
    const emblemTex = trackTex(createLidEmblemTexture());
    emblemTex.anisotropy = maxAnisotropy;

    // Live OLED GenAI Workspace Screen CanvasTexture (2048x1280 for razor-sharp UI)
    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 2048;
    screenCanvas.height = 1280;
    paintWorkspaceScreen(screenCanvas, selectedSourceId);
    screenCanvasRef.current = screenCanvas;

    const screenTexture = trackTex(new THREE.CanvasTexture(screenCanvas));
    screenTexture.colorSpace = THREE.SRGBColorSpace;
    screenTexture.anisotropy = maxAnisotropy;
    screenTexture.minFilter = THREE.LinearMipmapLinearFilter;
    screenTexture.magFilter = THREE.LinearFilter;
    screenTextureRef.current = screenTexture;

    // Shared Studio PBR Materials (varied roughness/metalness per surface class)
    const aluminumMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x26312d,
        metalness: 0.88,
        roughness: 0.27,
        bumpMap: brushedTex,
        bumpScale: 0.0022,
        clearcoat: 0.18,
        clearcoatRoughness: 0.35,
      }),
    );

    const lidShellMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x222c28,
        metalness: 0.9,
        roughness: 0.24,
        bumpMap: brushedTex,
        bumpScale: 0.0018,
        clearcoat: 0.22,
        clearcoatRoughness: 0.28,
      }),
    );

    const darkAnodizedMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0d1210,
        metalness: 0.45,
        roughness: 0.58,
      }),
    );

    const matteWellMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x080c0b,
        metalness: 0.08,
        roughness: 0.86,
      }),
    );

    const keycapMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x121816,
        metalness: 0.06,
        roughness: 0.72,
      }),
    );

    const trackpadMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1c2522,
        metalness: 0.32,
        roughness: 0.14,
        clearcoat: 0.85,
        clearcoatRoughness: 0.1,
      }),
    );

    const rubberMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x070908,
        metalness: 0.02,
        roughness: 0.94,
      }),
    );

    const bezelGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x050807,
        metalness: 0.12,
        roughness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      }),
    );

    const screenMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        map: screenTexture,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );

    const keyBacklightMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.16,
      }),
    );

    // =========================================================================
    // COMPOSITE 12-PART PROCEDURAL 3D LAPTOP MODEL (MacBook-Pro proportions)
    // =========================================================================
    const BASE_W = 3.24;
    const BASE_D = 2.22;
    const BASE_H = 0.082;
    const BEVEL_T = 0.014;
    const FOOT_H = 0.012;
    const DECK_TOP_Y = FOOT_H + BASE_H + BEVEL_T * 2;

    const laptopRoot = new THREE.Group();
    scene.add(laptopRoot);

    // 1. Contact Shadow Ground Disc (anchors laptop firmly in #040807 space)
    const shadowGeo = trackGeo(new THREE.CircleGeometry(2.65, 48));
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      }),
    );
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.position.set(0, 0.002, 0.04);
    laptopRoot.add(contactShadow);

    // Subtle matte studio shadow-catcher floor beneath laptop (GPU shadow receiver)
    const floorGeo = trackGeo(new THREE.PlaneGeometry(10, 10));
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = trackMat(
      new THREE.ShadowMaterial({
        opacity: 0.32,
      }),
    );
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = 0.001;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    // 2. Primary Silhouette: CNC-Machined Beveled Base Unibody Deck
    const baseShape = createRoundedRectShape(BASE_W, BASE_D, 0.12);
    const baseGeo = trackGeo(
      new THREE.ExtrudeGeometry(baseShape, {
        depth: BASE_H,
        bevelEnabled: true,
        bevelThickness: BEVEL_T,
        bevelSize: 0.014,
        bevelSegments: 4,
        curveSegments: 16,
      }),
    );
    baseGeo.rotateX(Math.PI / 2);
    baseGeo.translate(0, FOOT_H + BASE_H + BEVEL_T, 0);
    const baseMesh = new THREE.Mesh(baseGeo, aluminumMat);
    baseMesh.castShadow = !isSoftwareGl;
    baseMesh.receiveShadow = !isSoftwareGl;
    laptopRoot.add(baseMesh);

    // 3. Four Grounded Rubber Feet (sits flush on y = 0)
    const footGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.092, FOOT_H, 20));
    const footOffsets: [number, number][] = [
      [-BASE_W / 2 + 0.28, -BASE_D / 2 + 0.24],
      [BASE_W / 2 - 0.28, -BASE_D / 2 + 0.24],
      [-BASE_W / 2 + 0.28, BASE_D / 2 - 0.24],
      [BASE_W / 2 - 0.28, BASE_D / 2 - 0.24],
    ];
    footOffsets.forEach(([fx, fz]) => {
      const foot = new THREE.Mesh(footGeo, rubberMat);
      foot.position.set(fx, FOOT_H / 2, fz);
      laptopRoot.add(foot);
    });

    // 4. Front Thumb-Scoop Opening Notch
    const notchGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.024, 0.055));
    const notchMesh = new THREE.Mesh(notchGeo, darkAnodizedMat);
    notchMesh.position.set(0, DECK_TOP_Y - 0.011, BASE_D / 2 - 0.008);
    laptopRoot.add(notchMesh);

    // 5. Side USB-C / MagSafe Port Accents (left & right chassis edges)
    const portGeo = trackGeo(new THREE.BoxGeometry(0.014, 0.024, 0.078));
    [-0.62, -0.44, -0.26].forEach((pz) => {
      const leftPort = new THREE.Mesh(portGeo, rubberMat);
      leftPort.position.set(-BASE_W / 2 - 0.01, FOOT_H + BASE_H * 0.56, pz);
      laptopRoot.add(leftPort);
    });
    [-0.58, -0.36].forEach((pz) => {
      const rightPort = new THREE.Mesh(portGeo, rubberMat);
      rightPort.position.set(BASE_W / 2 + 0.01, FOOT_H + BASE_H * 0.56, pz);
      laptopRoot.add(rightPort);
    });

    // 6. Recessed Keyboard Well + Subtle Under-Key Backlight Glow Plane
    const wellW = 2.48;
    const wellD = 0.96;
    const wellZ = -0.26;
    const wellGeo = trackGeo(new THREE.BoxGeometry(wellW, 0.008, wellD));
    const wellMesh = new THREE.Mesh(wellGeo, matteWellMat);
    wellMesh.position.set(0, DECK_TOP_Y + 0.001, wellZ);
    wellMesh.receiveShadow = !isSoftwareGl;
    laptopRoot.add(wellMesh);

    const backlightGeo = trackGeo(new THREE.PlaneGeometry(wellW - 0.06, wellD - 0.06));
    backlightGeo.rotateX(-Math.PI / 2);
    const backlightMesh = new THREE.Mesh(backlightGeo, keyBacklightMat);
    backlightMesh.position.set(0, DECK_TOP_Y + 0.006, wellZ);
    laptopRoot.add(backlightMesh);

    // 7. InstancedMesh Chiclet Keycap Matrix (6 realistic rows)
    interface KeySpec {
      x: number;
      z: number;
      w: number;
      d: number;
    }
    const keys: KeySpec[] = [];
    const innerW = wellW - 0.1;
    const innerD = wellD - 0.1;
    const rowCount = 6;
    const rowGap = 0.024;
    const colGap = 0.022;
    const rowDepth = (innerD - rowGap * (rowCount - 1)) / rowCount;

    const rowLayouts: number[][] = [
      // Row 0: Esc + F1..F12 + Touch ID (14 keys)
      [1.3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.15],
      // Row 1: Number row + Delete (14 keys)
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.65],
      // Row 2: Tab + QWERTY (14 keys)
      [1.55, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.1],
      // Row 3: Caps + ASDF + Return (13 keys)
      [1.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.85],
      // Row 4: Shift + ZXCV + Shift (12 keys)
      [2.3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.35],
      // Row 5: Bottom row with wide Spacebar + Arrow block (10 keys)
      [1.05, 1.05, 1.05, 1.35, 5.2, 1.35, 1.05, 1.0, 1.0, 1.0],
    ];

    rowLayouts.forEach((weights, rowIdx) => {
      const totalWeight = weights.reduce((sum, w) => sum + w, 0);
      const availW = innerW - colGap * (weights.length - 1);
      const unitW = availW / totalWeight;
      const z = wellZ - innerD / 2 + rowDepth / 2 + rowIdx * (rowDepth + rowGap);

      let cursorX = -innerW / 2;
      weights.forEach((weight) => {
        const kw = weight * unitW;
        keys.push({
          x: cursorX + kw / 2,
          z,
          w: kw,
          d: rowIdx === 0 ? rowDepth * 0.78 : rowDepth,
        });
        cursorX += kw + colGap;
      });
    });

    const unitKeyGeo = trackGeo(new THREE.BoxGeometry(1, 0.016, 1));
    const keyInstanced = new THREE.InstancedMesh(unitKeyGeo, keycapMat, keys.length);
    const dummy = new THREE.Object3D();
    keys.forEach((k, idx) => {
      dummy.position.set(k.x, DECK_TOP_Y + 0.012, k.z);
      dummy.scale.set(k.w, 1, k.d);
      dummy.updateMatrix();
      keyInstanced.setMatrixAt(idx, dummy.matrix);
    });
    keyInstanced.instanceMatrix.needsUpdate = true;
    keyInstanced.computeBoundingSphere();
    laptopRoot.add(keyInstanced);

    // 8. Left & Right Speaker Grille Strips flanking keyboard
    const speakerGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.004, wellD - 0.08));
    [-1, 1].forEach((side) => {
      const grille = new THREE.Mesh(speakerGeo, darkAnodizedMat);
      grille.position.set(side * (wellW / 2 + 0.16), DECK_TOP_Y + 0.002, wellZ);
      laptopRoot.add(grille);
    });

    // 9. Recessed Glass Force Touch Trackpad
    const padW = 1.08;
    const padD = 0.68;
    const padZ = 0.64;
    const padFrameGeo = trackGeo(new THREE.BoxGeometry(padW + 0.02, 0.004, padD + 0.02));
    const padFrame = new THREE.Mesh(padFrameGeo, darkAnodizedMat);
    padFrame.position.set(0, DECK_TOP_Y + 0.001, padZ);
    laptopRoot.add(padFrame);

    const padGeo = trackGeo(new THREE.BoxGeometry(padW, 0.006, padD));
    const padMesh = new THREE.Mesh(padGeo, trackpadMat);
    padMesh.position.set(0, DECK_TOP_Y + 0.003, padZ);
    laptopRoot.add(padMesh);

    // 10. Precision Cylindrical Clutch Hinge Barrel along rear deck edge
    const hingeZ = -BASE_D / 2 + 0.065;
    const hingeGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 2.26, 24));
    hingeGeo.rotateZ(Math.PI / 2);
    const hingeMesh = new THREE.Mesh(hingeGeo, darkAnodizedMat);
    hingeMesh.position.set(0, DECK_TOP_Y + 0.012, hingeZ);
    laptopRoot.add(hingeMesh);

    // =========================================================================
    // HINGED DISPLAY LID ASSEMBLY (pivots cleanly from closed -> 105° open)
    // =========================================================================
    const LID_W = 3.22;
    const LID_H = 2.12;
    const LID_T = 0.042;
    const LID_BEVEL = 0.01;

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, DECK_TOP_Y + 0.018, hingeZ);
    laptopRoot.add(lidPivot);

    // 11. CNC-Milled Aluminum Outer Lid Shell
    const lidShape = createRoundedRectShape(LID_W, LID_H, 0.11);
    const lidGeo = trackGeo(
      new THREE.ExtrudeGeometry(lidShape, {
        depth: LID_T,
        bevelEnabled: true,
        bevelThickness: LID_BEVEL,
        bevelSize: 0.01,
        bevelSegments: 3,
        curveSegments: 16,
      }),
    );
    // Align bottom edge to y = 0 (hinge) and front face to z = 0
    lidGeo.translate(0, LID_H / 2 + 0.015, -LID_T - LID_BEVEL);
    const lidShellMesh = new THREE.Mesh(lidGeo, lidShellMat);
    lidShellMesh.castShadow = !isSoftwareGl;
    lidShellMesh.receiveShadow = !isSoftwareGl;
    lidPivot.add(lidShellMesh);

    // Engraved CartStacks Lid Emblem on back shell (visible when closed!)
    const emblemGeo = trackGeo(new THREE.PlaneGeometry(1.06, 0.53));
    const emblemMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: emblemTex,
        transparent: true,
        opacity: 0.85,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const emblemMesh = new THREE.Mesh(emblemGeo, emblemMat);
    emblemMesh.position.set(0, LID_H / 2 + 0.02, -LID_T - LID_BEVEL * 2 - 0.002);
    // Orient right-side-up when lid is closed facing the front viewer
    emblemMesh.rotation.x = Math.PI;
    lidPivot.add(emblemMesh);

    // 12. Edge-to-Edge Glossy Black Glass Display Bezel + Camera Notch + OLED Panel
    const bezelShape = createRoundedRectShape(LID_W - 0.04, LID_H - 0.04, 0.09);
    const bezelGeo = trackGeo(new THREE.ShapeGeometry(bezelShape, 16));
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelGlassMat);
    bezelMesh.position.set(0, LID_H / 2 + 0.015, 0.002);
    lidPivot.add(bezelMesh);

    // OLED Display Screen Surface (16:10 aspect matching 2048x1280 CanvasTexture)
    const SCREEN_W = LID_W - 0.16;
    const SCREEN_H = SCREEN_W * (1280 / 2048); // exact 16:10 = 1.9125
    const screenGeo = trackGeo(new THREE.PlaneGeometry(SCREEN_W, SCREEN_H));
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, LID_H / 2 + 0.032, 0.005);
    lidPivot.add(screenMesh);

    // MacBook-style Top Camera Housing Notch + Tiny Emerald Camera Lens Dot
    const camNotchGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.064, 0.006));
    const camNotch = new THREE.Mesh(camNotchGeo, bezelGlassMat);
    camNotch.position.set(0, LID_H / 2 + 0.032 + SCREEN_H / 2 - 0.028, 0.007);
    lidPivot.add(camNotch);

    const camLensGeo = trackGeo(new THREE.CircleGeometry(0.014, 16));
    const camLensMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.72,
      }),
    );
    const camLens = new THREE.Mesh(camLensGeo, camLensMat);
    camLens.position.set(0, LID_H / 2 + 0.032 + SCREEN_H / 2 - 0.028, 0.011);
    lidPivot.add(camLens);

    // Subtle Emerald-Tinted Screen Spill Light washing the keyboard deck & palm rest
    const screenSpillLight = new THREE.PointLight(0x6ee7b7, 0.0, 3.6, 2.0);
    screenSpillLight.position.set(0, DECK_TOP_Y + 0.55, 0.15);
    laptopRoot.add(screenSpillLight);

    // Subtle Pointer Drag-to-Inspect Orbit Offset (damps smoothly back toward 0 on release)
    let isDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let targetYawOffset = 0;
    let targetPitchOffset = 0;
    let currentYawOffset = 0;
    let currentPitchOffset = 0;
    let smoothedProgress = reducedMotionRef.current ? 1 : progressRef.current;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      container.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      targetYawOffset = THREE.MathUtils.clamp(targetYawOffset + dx * 0.0055, -0.65, 0.65);
      targetPitchOffset = THREE.MathUtils.clamp(targetPitchOffset + dy * 0.0035, -0.22, 0.28);
      requestRender();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      try {
        container.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if pointer capture already ended
      }
      // Gently spring back to neutral presentation framing
      targetYawOffset = 0;
      targetPitchOffset = 0;
      requestRender();
    };

    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointercancel', onPointerUp);

    // =========================================================================
    // ON-DEMAND COALESCED RENDERER WITH SOFTWARE-WEBGL PACING (afterDraw)
    // =========================================================================
    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastFrameTime = performance.now();

    function applyScenePose(dt: number): boolean {
      const targetProgress = reducedMotionRef.current ? 1 : progressRef.current;

      if (reducedMotionRef.current || isSoftwareGl) {
        smoothedProgress = targetProgress;
        currentYawOffset = targetYawOffset;
        currentPitchOffset = targetPitchOffset;
      } else {
        const lambda = 11;
        smoothedProgress = THREE.MathUtils.damp(smoothedProgress, targetProgress, lambda, dt);
        currentYawOffset = THREE.MathUtils.damp(currentYawOffset, targetYawOffset, 8, dt);
        currentPitchOffset = THREE.MathUtils.damp(currentPitchOffset, targetPitchOffset, 8, dt);
      }

      const pose = computeLaptopPose(smoothedProgress);

      lidPivot.rotation.x = pose.lidRotationX;
      laptopRoot.rotation.y = pose.chassisYawRad + currentYawOffset;
      laptopRoot.rotation.x = pose.chassisPitchRad + currentPitchOffset;

      // Responsive camera pullback on narrower containers so the full laptop never clips
      const aspect = camera.aspect;
      const narrowBoost = aspect < 1.35 ? (1.35 - aspect) * 2.15 : 0;

      _camPos.set(
        pose.cameraPos[0],
        pose.cameraPos[1] + narrowBoost * 0.16,
        pose.cameraPos[2] + narrowBoost,
      );
      _camTarget.set(pose.cameraTarget[0], pose.cameraTarget[1], pose.cameraTarget[2]);
      camera.position.copy(_camPos);
      camera.lookAt(_camTarget);

      // Dynamic OLED screen brightness & keyboard glow spill
      const lum = 0.18 + pose.screenBrightness * 0.82;
      screenMat.color.setRGB(lum, lum, lum);
      screenSpillLight.intensity = pose.screenBrightness * 0.65;
      keyBacklightMat.opacity = 0.04 + pose.screenBrightness * 0.16;

      // Keep settling smoothly until damped values converge
      const needsMoreFrames =
        !reducedMotionRef.current &&
        !isSoftwareGl &&
        (Math.abs(smoothedProgress - targetProgress) > 0.0012 ||
          Math.abs(currentYawOffset - targetYawOffset) > 0.0012 ||
          Math.abs(currentPitchOffset - targetPitchOffset) > 0.0012);

      return needsMoreFrames;
    }

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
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

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame((now) => {
        if (disposed) return;
        const dt = Math.min((now - lastFrameTime) / 1000, 0.08);
        lastFrameTime = now;
        renderDirty = false;

        const keepGoing = applyScenePose(dt);
        renderer.render(scene, camera);

        const done = () => {
          if (disposed) return;
          renderBusy = false;
          if (renderDirty || keepGoing) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    renderTriggerRef.current = requestRender;
    onRegisterRenderTrigger?.(requestRender);

    // Pre-warm shaders once on hardware GPUs
    applyScenePose(0.016);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 280);
      const h = Math.max(Math.floor(entry.contentRect.height), 220);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      requestRender();
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      renderTriggerRef.current = null;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerUp);

      envTarget.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="genai-3d-laptop-canvas"
      className="relative h-[320px] sm:h-[460px] md:h-[540px] lg:h-[600px] w-full cursor-grab active:cursor-grabbing select-none touch-pan-y"
    />
  );
};

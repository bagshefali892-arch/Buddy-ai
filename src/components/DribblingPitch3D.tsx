import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DribbleMove, DribblePhase, PitchPoint } from '../data/dribblingMoves';
import { buildArticulatedPlayer, updatePlayerBiomechanics } from './playerRig3D';

export type CameraPreset = 'broadcast' | 'overhead' | 'ground';

interface DribblingPitch3DProps {
  move: DribbleMove;
  phase: DribblePhase;
  phaseProgress: number;
  isPlaying: boolean;
  showDefender: boolean;
  showTrails: boolean;
  strikePulse: number;
  cameraPreset: CameraPreset;
  onPitchStrike: () => void;
}

// Convert 2D SVG pitch coords (560x340) into 3D world coords (width 22m x depth 13.5m)
const PITCH_W = 22;
const PITCH_D = 13.5;

function toWorldX(svgX: number): number {
  return (svgX / 560 - 0.5) * PITCH_W;
}

function toWorldZ(svgY: number): number {
  return (svgY / 340 - 0.5) * PITCH_D;
}

function lerpPoint2D(a: PitchPoint, b: PitchPoint, t: number): PitchPoint {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

// Module-scope reusable math helpers (zero GC inside animation loop)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _rollAxis = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _quatDelta = new THREE.Quaternion();

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  broadcast: { pos: [-1.8, 9.2, 13.4], target: [0.4, 0.7, 0.0] },
  overhead: { pos: [0.0, 17.6, 2.2], target: [0.0, 0.0, 0.0] },
  ground: { pos: [-6.8, 2.2, 6.8], target: [1.4, 0.75, 0.0] },
};

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createPitchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Alternating lush heritage turf mowing stripes
    const stripes = 14;
    const sw = canvas.width / stripes;
    for (let i = 0; i < stripes; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#23643E' : '#1E5736';
      ctx.fillRect(i * sw, 0, sw + 1, canvas.height);
    }

    // Subtle organic grass grain variation
    for (let i = 0; i < 6500; i += 1) {
      const gx = Math.random() * canvas.width;
      const gy = Math.random() * canvas.height;
      const alpha = Math.random() * 0.045;
      ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,240,${alpha})` : `rgba(8,28,16,${alpha})`;
      ctx.fillRect(gx, gy, 3 + Math.random() * 5, 2);
    }

    // Crisp painted pitch chalk lines
    ctx.strokeStyle = 'rgba(248, 246, 241, 0.86)';
    ctx.lineWidth = 10;
    const padX = 76;
    const padY = 74;
    const innerW = canvas.width - padX * 2;
    const innerH = canvas.height - padY * 2;
    ctx.strokeRect(padX, padY, innerW, innerH);

    // Halfway line
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, padY);
    ctx.lineTo(canvas.width / 2, canvas.height - padY);
    ctx.stroke();

    // Center circle & spot
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, 175, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(248, 246, 241, 0.9)';
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, 14, 0, Math.PI * 2);
    ctx.fill();

    // Right attacking penalty area & 6-yard box
    const penW = 290;
    const penH = 660;
    ctx.strokeRect(canvas.width - padX - penW, (canvas.height - penH) / 2, penW, penH);
    const sixW = 108;
    const sixH = 310;
    ctx.strokeRect(canvas.width - padX - sixW, (canvas.height - sixH) / 2, sixW, sixH);

    // Penalty spot & D arc
    ctx.beginPath();
    ctx.arc(canvas.width - padX - 205, canvas.height / 2, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(
      canvas.width - padX - 205,
      canvas.height / 2,
      155,
      Math.PI * 0.68,
      Math.PI * 1.32,
      false,
    );
    ctx.stroke();

    // Corner arcs
    const corners: Array<[number, number, number, number]> = [
      [padX, padY, 0, Math.PI / 2],
      [canvas.width - padX, padY, Math.PI / 2, Math.PI],
      [padX, canvas.height - padY, -Math.PI / 2, 0],
      [canvas.width - padX, canvas.height - padY, Math.PI, Math.PI * 1.5],
    ];
    for (const [cx, cy, a0, a1] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, 40, a0, a1);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createFootballTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Classic stitched panel football
    ctx.fillStyle = '#F7F4EC';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Seam grid lines
    ctx.strokeStyle = 'rgba(28, 26, 23, 0.25)';
    ctx.lineWidth = 2.5;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }

    // Classic dark pentagon patches evenly distributed
    const patches = [
      [64, 58],
      [192, 58],
      [320, 58],
      [448, 58],
      [0, 128],
      [128, 128],
      [256, 128],
      [384, 128],
      [512, 128],
      [64, 198],
      [192, 198],
      [320, 198],
      [448, 198],
    ];
    ctx.fillStyle = '#1E1D1B';
    for (const [px, py] of patches) {
      ctx.beginPath();
      for (let k = 0; k < 5; k += 1) {
        const ang = (k / 5) * Math.PI * 2 - Math.PI / 2;
        const rx = px + Math.cos(ang) * 26;
        const ry = py + Math.sin(ang) * 26;
        if (k === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function buildTrainingCone(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.42,
    metalness: 0.05,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.03, 20), baseMat);
  base.position.y = 0.015;
  base.receiveShadow = true;
  g.add(base);

  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.22, 0.14, 20, 1, true), baseMat);
  dome.position.y = 0.095;
  dome.castShadow = true;
  g.add(dome);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 8, 18), baseMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.165;
  g.add(rim);

  return g;
}

function buildGoalFrame(): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xf4f2ec,
    roughness: 0.25,
    metalness: 0.65,
  });
  const netMat = new THREE.MeshStandardMaterial({
    color: 0xf8f6f1,
    roughness: 0.9,
    metalness: 0.0,
    transparent: true,
    opacity: 0.26,
    wireframe: true,
    side: THREE.DoubleSide,
  });

  const goalW = 5.2;
  const goalH = 2.05;
  const goalD = 1.65;

  const postGeo = new THREE.CylinderGeometry(0.065, 0.065, goalH, 14);
  const leftPost = new THREE.Mesh(postGeo, postMat);
  leftPost.position.set(0, goalH / 2, -goalW / 2);
  leftPost.castShadow = true;
  g.add(leftPost);

  const rightPost = new THREE.Mesh(postGeo, postMat);
  rightPost.position.set(0, goalH / 2, goalW / 2);
  rightPost.castShadow = true;
  g.add(rightPost);

  const barGeo = new THREE.CylinderGeometry(0.065, 0.065, goalW + 0.13, 14);
  barGeo.rotateX(Math.PI / 2);
  const crossbar = new THREE.Mesh(barGeo, postMat);
  crossbar.position.set(0, goalH, 0);
  crossbar.castShadow = true;
  g.add(crossbar);

  // Back support stanchions
  const rearBarGeo = new THREE.CylinderGeometry(0.04, 0.04, goalD, 10);
  rearBarGeo.rotateZ(Math.PI / 2);
  const topLeft = new THREE.Mesh(rearBarGeo, postMat);
  topLeft.position.set(goalD / 2, goalH, -goalW / 2);
  const topRight = new THREE.Mesh(rearBarGeo, postMat);
  topRight.position.set(goalD / 2, goalH, goalW / 2);
  g.add(topLeft, topRight);

  // Wireframe mesh netting
  const backNet = new THREE.Mesh(new THREE.PlaneGeometry(goalW, goalH, 16, 6), netMat);
  backNet.rotation.y = -Math.PI / 2;
  backNet.position.set(goalD, goalH / 2, 0);
  g.add(backNet);

  const topNet = new THREE.Mesh(new THREE.PlaneGeometry(goalD, goalW, 5, 16), netMat);
  topNet.rotation.x = Math.PI / 2;
  topNet.position.set(goalD / 2, goalH, 0);
  g.add(topNet);

  const sideNetGeo = new THREE.PlaneGeometry(goalD, goalH, 5, 6);
  const sideNetL = new THREE.Mesh(sideNetGeo, netMat);
  sideNetL.position.set(goalD / 2, goalH / 2, -goalW / 2);
  const sideNetR = new THREE.Mesh(sideNetGeo, netMat);
  sideNetR.position.set(goalD / 2, goalH / 2, goalW / 2);
  g.add(sideNetL, sideNetR);

  return g;
}

function buildCornerFlag(): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.032, 1.35, 10),
    new THREE.MeshStandardMaterial({ color: 0xf8f6f1, roughness: 0.35, metalness: 0.2 }),
  );
  pole.position.y = 0.675;
  pole.castShadow = true;
  g.add(pole);

  const pennantShape = new THREE.Shape();
  pennantShape.moveTo(0, 0);
  pennantShape.lineTo(0.45, 0.14);
  pennantShape.lineTo(0, 0.28);
  pennantShape.closePath();
  const pennant = new THREE.Mesh(
    new THREE.ExtrudeGeometry(pennantShape, { depth: 0.015, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({
      color: 0x8a6a22,
      roughness: 0.68,
      metalness: 0.05,
    }),
  );
  pennant.position.set(0.02, 1.04, -0.0075);
  g.add(pennant);

  return g;
}

export function DribblingPitch3D({
  move,
  phase,
  phaseProgress,
  isPlaying,
  showDefender,
  showTrails,
  strikePulse,
  cameraPreset,
  onPitchStrike,
}: DribblingPitch3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store latest dynamic props in refs so the mounted WebGL scene updates without tearing down
  const stateRef = useRef({
    move,
    phase,
    phaseProgress,
    isPlaying,
    showDefender,
    showTrails,
    strikePulse,
    cameraPreset,
    onPitchStrike,
  });

  stateRef.current = {
    move,
    phase,
    phaseProgress,
    isPlaying,
    showDefender,
    showTrails,
    strikePulse,
    cameraPreset,
    onPitchStrike,
  };

  const presetChangedRef = useRef<CameraPreset | null>(null);
  const lastPresetRef = useRef<CameraPreset>(cameraPreset);
  useEffect(() => {
    if (cameraPreset !== lastPresetRef.current) {
      lastPresetRef.current = cameraPreset;
      presetChangedRef.current = cameraPreset;
    }
  }, [cameraPreset]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xd9e3dc);
    scene.fog = new THREE.Fog(0xd9e3dc, 24, 58);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    const initialPreset = CAMERA_PRESETS[stateRef.current.cameraPreset];
    camera.position.set(...initialPreset.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Studio environment reflection (works cleanly on both GPU & software WebGL)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // OrbitControls with damping (disabled on software WebGL)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 5.5;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.update();

    // Stop camera glide immediately when user interacts
    const cancelPresetGlide = () => {
      presetChangedRef.current = null;
    };
    controls.addEventListener('start', cancelPresetGlide);

    // Warm/cool 3-point stadium daylight rig
    const hemi = new THREE.HemisphereLight(0xedf4f0, 0x26422f, 0.9);
    scene.add(hemi);

    const keySun = new THREE.DirectionalLight(0xfff1d6, 2.1);
    keySun.position.set(-8, 16, 10);
    keySun.castShadow = !isSoftwareGl;
    keySun.shadow.mapSize.set(2048, 2048);
    keySun.shadow.camera.left = -14;
    keySun.shadow.camera.right = 14;
    keySun.shadow.camera.top = 10;
    keySun.shadow.camera.bottom = -10;
    keySun.shadow.camera.near = 2;
    keySun.shadow.camera.far = 42;
    keySun.shadow.bias = -0.0005;
    keySun.shadow.normalBias = 0.025;
    scene.add(keySun);

    const rimLight = new THREE.DirectionalLight(0xd4e7ff, 0.72);
    rimLight.position.set(12, 8, -10);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Extended natural meadow perimeter so pitch never floats in a void
    const apronGeo = new THREE.PlaneGeometry(110, 90);
    apronGeo.rotateX(-Math.PI / 2);
    const apronMat = new THREE.MeshStandardMaterial({
      color: 0x355c43,
      roughness: 0.96,
      metalness: 0.0,
    });
    const apron = new THREE.Mesh(apronGeo, apronMat);
    apron.position.y = -0.02;
    apron.receiveShadow = true;
    scene.add(apron);

    // Main striped training pitch surface
    const pitchTex = createPitchTexture(maxAniso);
    const pitchGeo = new THREE.PlaneGeometry(PITCH_W, PITCH_D);
    pitchGeo.rotateX(-Math.PI / 2);
    const pitchMat = new THREE.MeshStandardMaterial({
      map: pitchTex,
      roughness: 0.88,
      metalness: 0.0,
    });
    const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
    pitchMesh.receiveShadow = true;
    scene.add(pitchMesh);

    // Subtle timber pitch-side curb board framing the coaching zone
    const goal = buildGoalFrame();
    goal.position.set(PITCH_W / 2 - 0.82, 0, 0);
    scene.add(goal);

    const flagCoords: Array<[number, number]> = [
      [-PITCH_W / 2 + 0.8, -PITCH_D / 2 + 0.8],
      [PITCH_W / 2 - 0.8, -PITCH_D / 2 + 0.8],
      [-PITCH_W / 2 + 0.8, PITCH_D / 2 - 0.8],
      [PITCH_W / 2 - 0.8, PITCH_D / 2 - 0.8],
    ];
    for (const [fx, fz] of flagCoords) {
      const flag = buildCornerFlag();
      flag.position.set(fx, 0, fz);
      scene.add(flag);
    }

    // Subtle training cones positioned around the dribbling gate
    const conePositions: Array<[number, number, number]> = [
      [-2.1, 2.2, 0xc9702b],
      [-2.1, -2.2, 0xc9702b],
      [3.4, 2.5, 0x8a6a22],
      [3.4, -2.5, 0x8a6a22],
    ];
    for (const [cx, cz, col] of conePositions) {
      const cone = buildTrainingCone(col);
      cone.position.set(cx, 0, cz);
      scene.add(cone);
    }

    // Articulated anatomical player rigs with physics-driven gait
    const startPhase = stateRef.current.phase;
    const attacker = buildArticulatedPlayer(
      'attacker',
      toWorldX(startPhase.player.x),
      toWorldZ(startPhase.player.y),
    );
    const defender = buildArticulatedPlayer(
      'defender',
      toWorldX(startPhase.defender.x),
      toWorldZ(startPhase.defender.y),
    );
    scene.add(attacker.root, defender.root);

    // Lightweight turf dust / grass blade spray particle pool for hard cuts & strikes
    const PARTICLE_COUNT = 54;
    const pPositions = new Float32Array(PARTICLE_COUNT * 3);
    const pColors = new Float32Array(PARTICLE_COUNT * 3);
    const pVelX = new Float32Array(PARTICLE_COUNT);
    const pVelY = new Float32Array(PARTICLE_COUNT);
    const pVelZ = new Float32Array(PARTICLE_COUNT);
    const pLife = new Float32Array(PARTICLE_COUNT);
    const pMaxLife = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      pPositions[i * 3 + 1] = -10;
      const isBlade = i % 3 !== 0;
      pColors[i * 3] = isBlade ? 0.16 + Math.random() * 0.1 : 0.42 + Math.random() * 0.12;
      pColors[i * 3 + 1] = isBlade ? 0.38 + Math.random() * 0.16 : 0.34 + Math.random() * 0.1;
      pColors[i * 3 + 2] = isBlade ? 0.18 + Math.random() * 0.08 : 0.22 + Math.random() * 0.08;
    }
    const turfGeo = new THREE.BufferGeometry();
    turfGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    turfGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
    const turfMat = new THREE.PointsMaterial({
      size: 0.11,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const turfPoints = new THREE.Points(turfGeo, turfMat);
    turfPoints.frustumCulled = false;
    scene.add(turfPoints);

    let particleCursor = 0;
    const spawnTurfBurst = (wx: number, wz: number, count: number, power: number) => {
      for (let n = 0; n < count; n += 1) {
        const idx = particleCursor;
        particleCursor = (particleCursor + 1) % PARTICLE_COUNT;
        const angle = Math.random() * Math.PI * 2;
        const spread = (0.35 + Math.random() * 0.9) * power;
        pPositions[idx * 3] = wx + (Math.random() - 0.5) * 0.24;
        pPositions[idx * 3 + 1] = 0.04 + Math.random() * 0.05;
        pPositions[idx * 3 + 2] = wz + (Math.random() - 0.5) * 0.24;
        pVelX[idx] = Math.cos(angle) * spread;
        pVelY[idx] = (1.1 + Math.random() * 1.45) * power;
        pVelZ[idx] = Math.sin(angle) * spread;
        pMaxLife[idx] = 0.42 + Math.random() * 0.36;
        pLife[idx] = pMaxLife[idx];
      }
      turfGeo.attributes.position.needsUpdate = true;
    };

    const ballRadius = 0.24;
    const ballTex = createFootballTexture(maxAniso);
    const ballMat = new THREE.MeshStandardMaterial({
      map: ballTex,
      roughness: 0.44,
      metalness: 0.06,
    });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(ballRadius, 28, 22), ballMat);
    ball.castShadow = true;
    ball.position.y = ballRadius;
    scene.add(ball);

    // Contact shadow beneath ball for grounded weight
    const contactShadowGeo = new THREE.CircleGeometry(0.32, 24);
    contactShadowGeo.rotateX(-Math.PI / 2);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      color: 0x0b1f13,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const ballShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    ballShadow.position.y = 0.015;
    scene.add(ballShadow);

    // Dynamic strike ripple ring triggered on each ball touch
    const rippleGeo = new THREE.RingGeometry(0.26, 0.38, 36);
    rippleGeo.rotateX(-Math.PI / 2);
    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0xf6e08d,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const rippleRing = new THREE.Mesh(rippleGeo, rippleMat);
    rippleRing.position.y = 0.032;
    scene.add(rippleRing);

    // Contact target ring on the turf
    const targetRingGeo = new THREE.RingGeometry(0.34, 0.45, 32);
    targetRingGeo.rotateX(-Math.PI / 2);
    const targetRingMat = new THREE.MeshBasicMaterial({
      color: 0xf6e08d,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const targetRing = new THREE.Mesh(targetRingGeo, targetRingMat);
    targetRing.position.y = 0.022;
    scene.add(targetRing);

    // Dynamic 3D trajectory arcs group
    const trailsGroup = new THREE.Group();
    scene.add(trailsGroup);
    let currentTrailKey = '';

    const playerTrailMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.4,
      metalness: 0.1,
      transparent: true,
      opacity: 0.78,
    });
    const ballTrailMat = new THREE.MeshStandardMaterial({
      color: 0xf2c94c,
      roughness: 0.35,
      metalness: 0.15,
      emissive: 0x6b4e00,
      emissiveIntensity: 0.35,
    });
    const defenderTrailMat = new THREE.MeshStandardMaterial({
      color: 0xfca5a5,
      roughness: 0.45,
      metalness: 0.05,
      transparent: true,
      opacity: 0.65,
    });

    const rebuildTrails = (phase: DribblePhase, includeDef: boolean) => {
      while (trailsGroup.children.length > 0) {
        const child = trailsGroup.children[0] as THREE.Mesh;
        child.geometry.dispose();
        trailsGroup.remove(child);
      }

      const addTube = (pts: PitchPoint[], mat: THREE.Material, radius: number, archH: number) => {
        if (pts.length < 2) return;
        const p0 = pts[0];
        const p1 = pts[1];
        const x0 = toWorldX(p0.x);
        const z0 = toWorldZ(p0.y);
        const x1 = toWorldX(p1.x);
        const z1 = toWorldZ(p1.y);
        const dx = x1 - x0;
        const dz = z1 - z0;
        if (dx * dx + dz * dz < 0.04) return;

        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(x0, 0.07, z0),
          new THREE.Vector3((x0 + x1) * 0.5, 0.07 + archH, (z0 + z1) * 0.5),
          new THREE.Vector3(x1, 0.07, z1),
        );
        const tubeGeo = new THREE.TubeGeometry(curve, 20, radius, 8, false);
        const mesh = new THREE.Mesh(tubeGeo, mat);
        trailsGroup.add(mesh);

        // Directional arrowhead cone at end
        const dir = new THREE.Vector3(x1 - x0, 0, z1 - z0).normalize();
        const coneGeo = new THREE.ConeGeometry(radius * 2.8, radius * 6.5, 10);
        coneGeo.rotateX(Math.PI / 2);
        const arrow = new THREE.Mesh(coneGeo, mat);
        arrow.position.set(x1, 0.09, z1);
        arrow.lookAt(x1 + dir.x, 0.09, z1 + dir.z);
        trailsGroup.add(arrow);
      };

      addTube(phase.playerPath, playerTrailMat, 0.055, 0.05);
      addTube(phase.ballPath, ballTrailMat, 0.068, 0.24);
      if (includeDef) {
        addTube(phase.defenderPath, defenderTrailMat, 0.045, 0.02);
      }
    };

    // Raycaster for click-to-strike sound interaction (ignore drags)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects([pitchMesh, ball], false);
      if (hits.length > 0) {
        stateRef.current.onPitchStrike();
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Responsive ResizeObserver
    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    // Pre-compile shaders on GPU for instant first interaction
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let lastPulseSeen = stateRef.current.strikePulse;
    let rippleAge = 999;
    let ballX = toWorldX(stateRef.current.phase.ball.x);
    let ballZ = toWorldZ(stateRef.current.phase.ball.y);
    let ballY = ballRadius;
    let ballVy = 0;
    let kickAge = 999;
    let lastAttCutTime = 0;
    let lastDefCutTime = 0;
    let lastPhaseKey = `${stateRef.current.move.id}-${stateRef.current.phase.index}`;
    let prevTime = performance.now();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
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
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      const s = stateRef.current;
      const t = s.isPlaying ? s.phaseProgress : s.phaseProgress * 0.6;

      // Update trajectory arcs only when move/phase/defender visibility changes
      const key = `${s.move.id}-${s.phase.index}-${s.showDefender}-${s.showTrails}`;
      if (key !== currentTrailKey) {
        currentTrailKey = key;
        if (s.showTrails) {
          rebuildTrails(s.phase, s.showDefender);
          trailsGroup.visible = true;
        } else {
          trailsGroup.visible = false;
        }
      }

      // Smoothly compute target points from current drill phase
      const p2 = lerpPoint2D(s.phase.player, s.phase.playerPath[1] ?? s.phase.player, t);
      const b2 = lerpPoint2D(s.phase.ball, s.phase.ballPath[1] ?? s.phase.ball, t);
      const d2 = lerpPoint2D(s.phase.defender, s.phase.defenderPath[1] ?? s.phase.defender, t);

      const ax = toWorldX(p2.x);
      const az = toWorldZ(p2.y);
      const targetBx = toWorldX(b2.x);
      const targetBz = toWorldZ(b2.y);
      const dx = toWorldX(d2.x);
      const dz = toWorldZ(d2.y);

      // Subtle phase-change pop so ball feels lively when transitioning steps
      const phaseKey = `${s.move.id}-${s.phase.index}`;
      if (phaseKey !== lastPhaseKey) {
        lastPhaseKey = phaseKey;
        if (s.isPlaying) {
          ballVy = Math.max(ballVy, 1.35);
          kickAge = 0;
        }
      }

      // Trigger strike impulse, turf burst, and kicking leg whip
      if (s.strikePulse !== lastPulseSeen) {
        lastPulseSeen = s.strikePulse;
        rippleAge = 0;
        kickAge = 0;
        ballVy = Math.max(ballVy, 2.35);
        rippleRing.position.set(ballX, 0.032, ballZ);
        spawnTurfBurst(ballX, ballZ, 16, 1.35);
      }

      // Advance kick whip timer (0..1 over 0.4s)
      let kickAmount = 0;
      if (kickAge < 0.4) {
        kickAge += dt;
        kickAmount = Math.min(1, kickAge / 0.4);
      }

      // Spring-smoothed physical ball translation + real rolling quaternion + gravity bounce
      const prevBallX = ballX;
      const prevBallZ = ballZ;
      const ballLerp = 1 - Math.exp(-16 * dt);
      ballX += (targetBx - ballX) * ballLerp;
      ballZ += (targetBz - ballZ) * ballLerp;

      const dbx = ballX - prevBallX;
      const dbz = ballZ - prevBallZ;
      const moveDist = Math.hypot(dbx, dbz);
      if (moveDist > 0.0004) {
        _vecA.set(dbx, 0, dbz).normalize();
        _rollAxis.crossVectors(_upAxis, _vecA).normalize();
        _quatDelta.setFromAxisAngle(_rollAxis, moveDist / ballRadius);
        ball.quaternion.premultiply(_quatDelta);
      }

      // Gravity + damped turf bounce restitution
      ballVy -= 9.81 * dt;
      ballY += ballVy * dt;
      if (ballY < ballRadius) {
        ballY = ballRadius;
        if (Math.abs(ballVy) > 0.45) {
          ballVy = -ballVy * 0.48;
          spawnTurfBurst(ballX, ballZ, 4, 0.55);
        } else {
          ballVy = 0;
        }
      }
      ball.position.set(ballX, ballY, ballZ);
      ballShadow.position.set(ballX, 0.015, ballZ);
      const lift = Math.max(0, ballY - ballRadius);
      const shadowScale = Math.max(0.55, 1 - lift * 0.55);
      ballShadow.scale.set(shadowScale, shadowScale, 1);
      contactShadowMat.opacity = Math.max(0.14, 0.38 - lift * 0.25);

      // Update realistic articulated attacker biomechanics
      const pEnd = s.phase.playerPath[1] ?? s.phase.player;
      const endWorldX = toWorldX(pEnd.x);
      const endWorldZ = toWorldZ(pEnd.y);
      const distToEnd = Math.hypot(endWorldX - ax, endWorldZ - az);
      const faceX = distToEnd > 0.12 ? endWorldX : ballX;
      const faceZ = distToEnd > 0.12 ? endWorldZ : ballZ;
      const contactFoot: 'L' | 'R' | null =
        s.phase.footLabel === 'L' ? 'L' : s.phase.footLabel === 'R' ? 'R' : null;

      const attResult = updatePlayerBiomechanics(
        attacker,
        ax,
        az,
        faceX,
        faceZ,
        ballX,
        ballZ,
        dt,
        s.isPlaying,
        contactFoot,
        kickAmount,
      );
      if (attResult.hardCut && now - lastAttCutTime > 260) {
        lastAttCutTime = now;
        spawnTurfBurst(attacker.phys.x, attacker.phys.z, 8, 0.85);
      }

      // Update defender biomechanics (tracks attacker while keeping eyes on ball)
      defender.root.visible = s.showDefender;
      if (s.showDefender) {
        const defResult = updatePlayerBiomechanics(
          defender,
          dx,
          dz,
          attacker.phys.x,
          attacker.phys.z,
          ballX,
          ballZ,
          dt,
          s.isPlaying,
          null,
          0,
        );
        if (defResult.hardCut && now - lastDefCutTime > 280) {
          lastDefCutTime = now;
          spawnTurfBurst(defender.phys.x, defender.phys.z, 6, 0.72);
        }
      }

      // Simulate turf spray particles (gravity, air drag, ground clamp)
      let anyParticleActive = false;
      for (let i = 0; i < PARTICLE_COUNT; i += 1) {
        if (pLife[i] <= 0) continue;
        anyParticleActive = true;
        pLife[i] -= dt;
        if (pLife[i] <= 0) {
          pPositions[i * 3 + 1] = -10;
          continue;
        }
        pVelY[i] -= 9.6 * dt;
        const drag = Math.exp(-2.8 * dt);
        pVelX[i] *= drag;
        pVelZ[i] *= drag;
        pPositions[i * 3] += pVelX[i] * dt;
        pPositions[i * 3 + 1] += pVelY[i] * dt;
        pPositions[i * 3 + 2] += pVelZ[i] * dt;
        if (pPositions[i * 3 + 1] < 0.025) {
          pPositions[i * 3 + 1] = 0.025;
          pVelY[i] = -pVelY[i] * 0.22;
          pVelX[i] *= 0.55;
          pVelZ[i] *= 0.55;
        }
      }
      if (anyParticleActive) {
        turfGeo.attributes.position.needsUpdate = true;
      }

      // Contact zone marker
      targetRing.position.set(
        toWorldX(s.phase.contactMarker.x),
        0.022,
        toWorldZ(s.phase.contactMarker.y),
      );

      // Expanding strike ripple on ball contact
      if (rippleAge < 0.55) {
        rippleAge += dt;
        const u = Math.min(1, rippleAge / 0.55);
        const scale = 1 + u * 3.4;
        rippleRing.scale.set(scale, scale, 1);
        rippleMat.opacity = (1 - u) * 0.85;
      } else {
        rippleMat.opacity = 0;
      }

      // Smooth damped camera preset glide
      if (presetChangedRef.current) {
        const preset = CAMERA_PRESETS[presetChangedRef.current];
        _targetPos.set(...preset.pos);
        _targetLook.set(...preset.target);
        const k = isSoftwareGl ? 1 : 1 - Math.exp(-5.5 * dt);
        camera.position.lerp(_targetPos, k);
        controls.target.lerp(_targetLook, k);
        if (
          _vecB.copy(camera.position).distanceTo(_targetPos) < 0.05 &&
          _vecA.copy(controls.target).distanceTo(_targetLook) < 0.05
        ) {
          camera.position.copy(_targetPos);
          controls.target.copy(_targetLook);
          presetChangedRef.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', cancelPresetGlide);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
          const renderObj = obj as THREE.Mesh | THREE.Points;
          renderObj.geometry?.dispose();
          const mats = Array.isArray(renderObj.material)
            ? renderObj.material
            : [renderObj.material];
          for (const m of mats) {
            if (!m) continue;
            const stdMat = m as THREE.MeshStandardMaterial;
            if (stdMat.map && stdMat.map !== pitchTex && stdMat.map !== ballTex) {
              stdMat.map.dispose();
            }
            m.dispose();
          }
        }
      });
      pitchTex.dispose();
      ballTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-[360px] sm:h-[420px] rounded-lg overflow-hidden border border-[#1E4B31] bg-[#D9E3DC]">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#1E5637] text-[#F8F6F1] text-sm p-6 text-center">
          3D graphics context paused. Switch to the 2D diagram above or refresh to restore.
        </div>
      )}
      <div className="pointer-events-none absolute bottom-3 left-3 px-2.5 py-1 rounded bg-[#14261C]/80 text-[#F8F6F1] text-[11px] font-mono">
        Drag to orbit · Scroll to zoom · Click pitch to strike
      </div>
    </div>
  );
}

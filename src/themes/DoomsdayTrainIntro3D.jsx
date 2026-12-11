import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  createLoopScheduler,
  createRuneRingTexture,
  createSafeRenderer,
  createSoftGlowTexture,
  disposeObjectTree
} from "./webglUtils";

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _goldCol = new THREE.Color(0xf6c96e);
const _emeraldCol = new THREE.Color(0x34d399);
const _brightEmerald = new THREE.Color(0x6ee7b7);
const _amberGlow = new THREE.Color(0xf59e0b);

function buildProceduralEMUTrain() {
  const group = new THREE.Group();

  // Materials with distinct roughness/metalness contrast
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x151d1a,
    metalness: 0.88,
    roughness: 0.28
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.94,
    roughness: 0.16
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x050907,
    metalness: 0.7,
    roughness: 0.08,
    emissive: 0x0d2119,
    emissiveIntensity: 0.35
  });
  const underMat = new THREE.MeshStandardMaterial({
    color: 0x090d0b,
    metalness: 0.5,
    roughness: 0.68
  });
  const headlightMat = new THREE.MeshBasicMaterial({
    color: 0xfbe19a
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xe5be67,
    metalness: 0.85,
    roughness: 0.22,
    emissive: 0xc79645,
    emissiveIntensity: 0.6
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xf6c96e,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  // 1. Primary aerodynamic beveled fuselage (ExtrudeGeometry cross-section)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.12, 0.25);
  hullShape.lineTo(-1.26, 0.72);
  hullShape.lineTo(-1.24, 2.05);
  hullShape.quadraticCurveTo(-1.2, 2.52, -0.72, 2.62);
  hullShape.lineTo(0.72, 2.62);
  hullShape.quadraticCurveTo(1.2, 2.52, 1.24, 2.05);
  hullShape.lineTo(1.26, 0.72);
  hullShape.lineTo(1.12, 0.25);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 13.5,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.08,
    bevelSegments: 3
  });
  hullGeo.translate(0, 0, -13.5);
  const hull = new THREE.Mesh(hullGeo, bodyMat);
  group.add(hull);

  // 2. Sloped Nose Fairing
  const noseGeo = new THREE.BoxGeometry(2.26, 1.65, 1.15);
  const nose = new THREE.Mesh(noseGeo, bodyMat);
  nose.position.set(0, 1.12, 0.45);
  nose.rotation.x = 0.22;
  group.add(nose);

  // 3. Wraparound Cab Windshield
  const windshieldGeo = new THREE.BoxGeometry(2.04, 0.74, 0.24);
  const windshield = new THREE.Mesh(windshieldGeo, glassMat);
  windshield.position.set(0, 1.88, 0.88);
  windshield.rotation.x = -0.34;
  group.add(windshield);

  // 4. Brushed Titanium Brow + Destination LED Strip
  const browGeo = new THREE.BoxGeometry(1.9, 0.14, 0.18);
  const brow = new THREE.Mesh(browGeo, trimMat);
  brow.position.set(0, 2.34, 0.64);
  group.add(brow);

  const destStripGeo = new THREE.PlaneGeometry(1.15, 0.14);
  const destStrip = new THREE.Mesh(destStripGeo, stripeMat);
  destStrip.position.set(0, 2.34, 0.74);
  group.add(destStrip);

  // 5. Side Metallic Accent Trim Rails & Windows (both sides)
  const sideRailGeo = new THREE.BoxGeometry(0.06, 0.12, 13.4);
  [-1.26, 1.26].forEach(x => {
    const rail = new THREE.Mesh(sideRailGeo, stripeMat);
    rail.position.set(x, 1.18, -6.7);
    group.add(rail);

    const winStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 11.4), glassMat);
    winStrip.position.set(x, 1.72, -6.9);
    group.add(winStrip);
  });

  // 6. Roof HVAC Cowling & Pantograph Frame
  const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.24, 3.8), trimMat);
  hvac.position.set(0, 2.74, -4.4);
  group.add(hvac);

  const pantoGroup = new THREE.Group();
  const armGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.05, 8);
  const armL = new THREE.Mesh(armGeo, trimMat);
  armL.position.set(0, 3.05, -2.0);
  armL.rotation.x = 0.65;
  const armR = new THREE.Mesh(armGeo, trimMat);
  armR.position.set(0, 3.05, -1.25);
  armR.rotation.x = -0.65;
  const contactBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.1), trimMat);
  contactBar.position.set(0, 3.42, -1.62);
  pantoGroup.add(armL, armR, contactBar);
  group.add(pantoGroup);

  // 7. Front Bumper / Cowcatcher Skirt
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.32, 0.42), trimMat);
  bumper.position.set(0, 0.34, 0.94);
  group.add(bumper);

  // 8. Underframe Bogies & Wheels
  const bogieGeo = new THREE.BoxGeometry(2.1, 0.34, 2.4);
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.14, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  [-1.8, -10.5].forEach(zPos => {
    const bogie = new THREE.Mesh(bogieGeo, underMat);
    bogie.position.set(0, 0.22, zPos);
    group.add(bogie);
    [-0.96, 0.96].forEach(wx => {
      [-0.75, 0.75].forEach(wz => {
        const w = new THREE.Mesh(wheelGeo, trimMat);
        w.position.set(wx, 0.28, zPos + wz);
        group.add(w);
      });
    });
  });

  // 9. Dual Headlights + Volumetric Light Cones
  const lampGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.14, 16);
  lampGeo.rotateX(Math.PI / 2);
  const coneGeo = new THREE.ConeGeometry(1.85, 11.0, 20, 1, true);
  coneGeo.rotateX(-Math.PI / 2);

  [-0.72, 0.72].forEach(lx => {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.035, 10, 20), trimMat);
    bezel.position.set(lx, 0.86, 1.03);
    group.add(bezel);

    const lamp = new THREE.Mesh(lampGeo, headlightMat);
    lamp.position.set(lx, 0.86, 1.01);
    group.add(lamp);

    const cone = new THREE.Mesh(coneGeo, beamMat);
    cone.position.set(lx, 0.84, 6.5);
    group.add(cone);
  });

  // Center top headlight
  const topLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 14).rotateX(Math.PI / 2), headlightMat);
  topLamp.position.set(0, 2.48, 0.65);
  group.add(topLamp);

  return {
    group,
    materials: { bodyMat, trimMat, headlightMat, stripeMat, beamMat }
  };
}

export default function DoomsdayTrainIntro3D({ replayKey = 0, onActChange, onWebGLUnavailable }) {
  const mountRef = useRef(null);
  const onActChangeRef = useRef(onActChange);
  const onWebGLUnavailableRef = useRef(onWebGLUnavailable);
  const replayTriggerRef = useRef(null);

  useEffect(() => {
    onActChangeRef.current = onActChange;
  }, [onActChange]);

  useEffect(() => {
    onWebGLUnavailableRef.current = onWebGLUnavailable;
  }, [onWebGLUnavailable]);

  useEffect(() => {
    if (replayTriggerRef.current) {
      replayTriggerRef.current();
    }
  }, [replayKey]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let rendererSetup = null;
    try {
      rendererSetup = createSafeRenderer(container, {
        alpha: false,
        toneMappingExposure: 1.15
      });
    } catch {
      rendererSetup = null;
    }

    if (!rendererSetup) {
      onActChangeRef.current?.("awake");
      onWebGLUnavailableRef.current?.();
      return;
    }

    const { renderer, isSoftwareGl, canvas } = rendererSetup;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030705);
    scene.fog = new THREE.FogExp2(0x030705, 0.022);

    const camera = new THREE.PerspectiveCamera(
      56,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      180
    );
    camera.position.set(0, 2.1, 11.5);
    camera.lookAt(0, 1.4, -10);

    // Studio RoomEnvironment PBR reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    // Lighting rig: warm golden train light -> hijacked into Latverian emerald
    const hemiLight = new THREE.HemisphereLight(0x475569, 0x05140d, 0.75);
    scene.add(hemiLight);

    const trainLight = new THREE.PointLight(0xf6c96e, 28, 36, 1.5);
    trainLight.position.set(0, 1.8, -20);
    scene.add(trainLight);

    const portalLight = new THREE.PointLight(0x10b981, 0, 42, 1.3);
    portalLight.position.set(0, 2.0, -4.5);
    scene.add(portalLight);

    const rimLight = new THREE.DirectionalLight(0x6ee7b7, 1.3);
    rimLight.position.set(-4, 6, 4);
    scene.add(rimLight);

    // =========================================================================
    // ACT 1: 3D VAULTED TUNNEL, GLOWING RAILS, SLEEPERS & SPEED LINES
    // =========================================================================
    const tunnelGroup = new THREE.Group();
    scene.add(tunnelGroup);

    // Vaulted tunnel arches via InstancedMesh
    const archCount = 26;
    const archGeo = new THREE.TorusGeometry(5.6, 0.16, 10, 32, Math.PI * 1.18);
    const archMat = new THREE.MeshStandardMaterial({
      color: 0x111a16,
      metalness: 0.85,
      roughness: 0.35,
      emissive: 0x0b1f16,
      emissiveIntensity: 0.25
    });
    const archMesh = new THREE.InstancedMesh(archGeo, archMat, archCount);
    for (let i = 0; i < archCount; i++) {
      _dummy.position.set(0, 0.15, 10 - i * 3.6);
      _dummy.rotation.set(0, 0, -Math.PI * 0.09);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      archMesh.setMatrixAt(i, _dummy.matrix);
    }
    archMesh.instanceMatrix.needsUpdate = true;
    archMesh.frustumCulled = false;
    tunnelGroup.add(archMesh);

    // Ground ballast plane
    const groundGeo = new THREE.PlaneGeometry(16, 120);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x060b09,
      metalness: 0.3,
      roughness: 0.88
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.set(0, -0.02, -38);
    tunnelGroup.add(ground);

    // Glowing Twin Steel Rails
    const railGeo = new THREE.BoxGeometry(0.11, 0.12, 115);
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.95,
      roughness: 0.15,
      emissive: 0xc79645,
      emissiveIntensity: 0.65
    });
    [-0.95, 0.95].forEach(rx => {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(rx, 0.06, -38);
      tunnelGroup.add(rail);
    });

    // Rail Sleepers via InstancedMesh
    const sleeperCount = 64;
    const sleeperGeo = new THREE.BoxGeometry(2.6, 0.07, 0.26);
    const sleeperMat = new THREE.MeshStandardMaterial({
      color: 0x161f1b,
      metalness: 0.4,
      roughness: 0.82
    });
    const sleeperMesh = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
    for (let i = 0; i < sleeperCount; i++) {
      _dummy.position.set(0, 0.02, 12 - i * 1.65);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      sleeperMesh.setMatrixAt(i, _dummy.matrix);
    }
    sleeperMesh.instanceMatrix.needsUpdate = true;
    sleeperMesh.frustumCulled = false;
    tunnelGroup.add(sleeperMesh);

    // Speed-line streaks rushing past camera
    const streakCount = 44;
    const streakGeo = new THREE.BoxGeometry(0.035, 0.035, 5.2);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0xf6c96e,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const streakMesh = new THREE.InstancedMesh(streakGeo, streakMat, streakCount);
    const streakData = [];
    for (let i = 0; i < streakCount; i++) {
      const angle = (Math.random() * 0.9 + 0.05) * Math.PI;
      const radius = 3.2 + Math.random() * 2.1;
      streakData.push({
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius + 0.4,
        z: 8 - Math.random() * 75,
        speed: 48 + Math.random() * 34
      });
    }
    streakMesh.frustumCulled = false;
    tunnelGroup.add(streakMesh);

    // Procedural 3D EMU Train
    const train = buildProceduralEMUTrain();
    train.group.position.set(0, 0.08, -64);
    scene.add(train.group);

    // =========================================================================
    // ACT 2: LATVERIAN ELDRITCH PORTAL + RADIAL SHOCKWAVE + EMERALD EMBERS
    // =========================================================================
    const portalGroup = new THREE.Group();
    portalGroup.position.set(0, 1.9, -4.6);
    portalGroup.visible = false;
    scene.add(portalGroup);

    const runeTex1 = createRuneRingTexture(1);
    const runeTex2 = createRuneRingTexture(2);
    const glowTex = createSoftGlowTexture("#A7F3D0", "#10B981");

    const portalShaderMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uOpen: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpen;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          vec2 uv = (vUv - 0.5) * 2.0;
          float r = length(uv);
          float a = atan(uv.y, uv.x);

          float swirl = noise(vec2(a * 4.0 + uTime * 3.2, r * 6.0 - uTime * 4.5));
          float ringDist = abs(r - 0.72);
          float fireRing = exp(-ringDist * 13.0) * (0.7 + 0.65 * swirl);
          float innerCore = smoothstep(0.74, 0.0, r) * 0.42 * (0.55 + 0.45 * swirl);
          float outerHalo = exp(-abs(r - 0.86) * 8.0) * 0.45;

          vec3 col = mix(vec3(0.06, 0.72, 0.50), vec3(0.65, 0.98, 0.82), clamp(fireRing * 1.4, 0.0, 1.0));
          float alpha = (fireRing * 1.2 + innerCore + outerHalo) * smoothstep(1.0, 0.85, r) * uOpen;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        }
      `
    });
    const portalDisc = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), portalShaderMat);
    portalGroup.add(portalDisc);

    const portalRuneA = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 6.8),
      new THREE.MeshBasicMaterial({
        map: runeTex1,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    portalRuneA.position.z = 0.08;
    portalGroup.add(portalRuneA);

    const portalRuneB = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 5.2),
      new THREE.MeshBasicMaterial({
        map: runeTex2,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    portalRuneB.position.z = 0.16;
    portalGroup.add(portalRuneB);

    // Expanding 3D Shockwave Ring
    const shockwaveMat = new THREE.MeshBasicMaterial({
      color: 0x6ee7b7,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const shockwaveRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 48), shockwaveMat);
    shockwaveRing.position.set(0, 1.9, -3.5);
    scene.add(shockwaveRing);

    // Emerald Explosion Embers (Train Shatter Particles)
    const emberCount = 190;
    const emberPositions = new Float32Array(emberCount * 3);
    const emberVelocities = [];
    for (let i = 0; i < emberCount; i++) {
      emberPositions[i * 3] = (Math.random() - 0.5) * 3.0;
      emberPositions[i * 3 + 1] = 0.4 + Math.random() * 2.6;
      emberPositions[i * 3 + 2] = -5.5 + (Math.random() - 0.5) * 4.5;
      emberVelocities.push({
        vx: (Math.random() - 0.5) * 6.5,
        vy: 1.4 + Math.random() * 4.8,
        vz: 2.5 + Math.random() * 8.5
      });
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute("position", new THREE.BufferAttribute(emberPositions, 3));
    const emberMat = new THREE.PointsMaterial({
      size: 0.36,
      map: glowTex,
      color: 0x4ade80,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const embers = new THREE.Points(emberGeo, emberMat);
    scene.add(embers);

    // =========================================================================
    // ACT 3: BACK 3D LAYER BEHIND DR. DOOM (RUNE RINGS + OBSIDIAN SHARDS + FOG)
    // =========================================================================
    const doomBackGroup = new THREE.Group();
    doomBackGroup.position.set(0, 2.35, -3.6);
    doomBackGroup.visible = false;
    scene.add(doomBackGroup);

    const backRingOuterMat = new THREE.MeshBasicMaterial({
      map: runeTex1,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const backRingOuter = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 10.2), backRingOuterMat);
    backRingOuter.position.z = -1.6;
    doomBackGroup.add(backRingOuter);

    const backRingInnerMat = new THREE.MeshBasicMaterial({
      map: runeTex2,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const backRingInner = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), backRingInnerMat);
    backRingInner.position.z = -0.9;
    doomBackGroup.add(backRingInner);

    // Forged titanium structural ring frame
    const armorRingMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.94,
      roughness: 0.2,
      emissive: 0x064e3b,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0
    });
    const armorRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.055, 12, 64), armorRingMat);
    armorRing.position.z = -1.1;
    doomBackGroup.add(armorRing);

    // Floating faceted emerald-obsidian shards via InstancedMesh
    const shardCount = 28;
    const shardGeo = new THREE.OctahedronGeometry(0.28, 0);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0x0f1f19,
      metalness: 0.85,
      roughness: 0.22,
      emissive: 0x10b981,
      emissiveIntensity: 0.35
    });
    const shardMesh = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
    const shardSpecs = [];
    for (let i = 0; i < shardCount; i++) {
      const a = (i / shardCount) * Math.PI * 2 + Math.random() * 0.3;
      const rad = 2.6 + Math.random() * 4.4;
      const sy = (Math.random() - 0.45) * 4.8;
      const sz = -2.8 + Math.random() * 3.8;
      const scale = 0.55 + Math.random() * 1.1;
      shardSpecs.push({
        baseX: Math.cos(a) * rad,
        baseY: sy,
        baseZ: sz,
        scale,
        speed: 0.4 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.9
      });
      _color.setHSL(0.43 + (Math.random() - 0.5) * 0.04, 0.55, 0.16 + Math.random() * 0.18);
      shardMesh.setColorAt(i, _color);
    }
    if (shardMesh.instanceColor) shardMesh.instanceColor.needsUpdate = true;
    shardMesh.frustumCulled = false;
    doomBackGroup.add(shardMesh);

    // Volumetric Emerald Mist Shader behind Doom's shoulders
    const mistMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAlpha: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 3; i++) {
            v += a * noise(p);
            p = p * 2.05 + vec2(1.7, 9.2);
            a *= 0.5;
          }
          return v;
        }
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float radial = exp(-dot(p, p) * 2.2);
          float n = fbm(vUv * 3.5 + vec2(uTime * 0.08, -uTime * 0.14));
          vec3 col = mix(vec3(0.02, 0.24, 0.16), vec3(0.18, 0.84, 0.55), n);
          gl_FragColor = vec4(col, radial * n * uAlpha * 0.65);
        }
      `
    });
    const mistPlane = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), mistMat);
    mistPlane.position.z = -2.4;
    doomBackGroup.add(mistPlane);

    // Ambient floating dust embers in Act 3
    const dustCount = 110;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 14;
      dustPos[i * 3 + 1] = -2 + Math.random() * 8;
      dustPos[i * 3 + 2] = -7 + Math.random() * 14;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.18,
      map: glowTex,
      color: 0x6ee7b7,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const ambientDust = new THREE.Points(dustGeo, dustMat);
    scene.add(ambientDust);

    // Pointer parallax state
    const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    const onPointerMove = e => {
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    // Timeline state
    let elapsed = 0;
    let currentAct = "";

    function resetTimeline() {
      elapsed = 0;
      currentAct = "";
      train.group.visible = true;
      train.group.position.set(0, 0.08, -64);
      train.group.scale.set(1, 1, 1);
      train.group.rotation.set(0, 0, 0);
      train.materials.headlightMat.color.copy(_goldCol);
      train.materials.beamMat.color.copy(_goldCol);
      train.materials.beamMat.opacity = 0.24;
      train.materials.stripeMat.emissive.setHex(0xc79645);
      railMat.emissive.setHex(0xc79645);
      railMat.emissiveIntensity = 0.65;
      streakMat.color.copy(_goldCol);
      streakMat.opacity = 0.52;
      tunnelGroup.visible = true;
      portalGroup.visible = false;
      portalGroup.scale.set(0.01, 0.01, 1);
      portalShaderMat.uniforms.uOpen.value = 0;
      shockwaveRing.scale.set(0.1, 0.1, 1);
      shockwaveMat.opacity = 0;
      emberMat.opacity = 0;
      doomBackGroup.visible = false;
      backRingOuterMat.opacity = 0;
      backRingInnerMat.opacity = 0;
      armorRingMat.opacity = 0;
      mistMat.uniforms.uAlpha.value = 0;
      dustMat.opacity = 0;

      const posArr = emberGeo.attributes.position.array;
      for (let i = 0; i < emberCount; i++) {
        posArr[i * 3] = (Math.random() - 0.5) * 2.8;
        posArr[i * 3 + 1] = 0.4 + Math.random() * 2.4;
        posArr[i * 3 + 2] = -5.0 + (Math.random() - 0.5) * 4.0;
      }
      emberGeo.attributes.position.needsUpdate = true;
    }

    replayTriggerRef.current = resetTimeline;
    resetTimeline();

    function notifyAct(act) {
      if (currentAct !== act) {
        currentAct = act;
        onActChangeRef.current?.(act);
      }
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const scheduler = createLoopScheduler(renderer, isSoftwareGl, dt => {
      elapsed += dt;

      // Smooth pointer parallax
      pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 4.5);
      pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 4.5);

      // Update Act milestones
      if (elapsed < 1.6) {
        notifyAct("train");
      } else if (elapsed < 2.5) {
        notifyAct("hijack");
      } else if (elapsed < 3.25) {
        notifyAct("reveal");
      } else {
        notifyAct("awake");
      }

      // =====================================================================
      // ACT 1: 3D EMU TRAIN ARRIVAL (0.0s - 1.6s)
      // =====================================================================
      if (elapsed < 1.6) {
        const t = elapsed / 1.6;
        const ease = 1 - Math.pow(1 - t, 2.2);
        const trainZ = THREE.MathUtils.lerp(-62, -6.2, ease);
        train.group.position.set(0, 0.08 + Math.sin(elapsed * 28) * 0.02, trainZ);
        trainLight.position.set(0, 1.5, trainZ + 3.2);
        trainLight.color.copy(_goldCol);
        trainLight.intensity = 24 + t * 34;

        // Subtle accelerating camera shake as train rushes closer
        const shake = Math.pow(t, 2) * 0.12;
        camera.position.set(
          Math.sin(elapsed * 47) * shake + pointer.sx * 0.25,
          2.05 + Math.cos(elapsed * 53) * shake * 0.7 - pointer.sy * 0.15,
          11.5 - t * 1.4
        );
        camera.fov = 56 + t * 8;
        camera.updateProjectionMatrix();
        camera.lookAt(0, 1.45, -10);

        // Speed-line streaks rushing past camera
        for (let i = 0; i < streakCount; i++) {
          const s = streakData[i];
          s.z += s.speed * dt;
          if (s.z > 13) s.z = -62;
          _dummy.position.set(s.x, s.y, s.z);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(1, 1, 1 + t * 0.7);
          _dummy.updateMatrix();
          streakMesh.setMatrixAt(i, _dummy.matrix);
        }
        streakMesh.instanceMatrix.needsUpdate = true;
      }

      // =====================================================================
      // ACT 2: THE DOOMSDAY ARCANE HIJACK (1.6s - 2.5s)
      // =====================================================================
      else if (elapsed < 2.5) {
        const p = (elapsed - 1.6) / 0.9; // 0..1
        const openEase = 1 - Math.pow(1 - Math.min(1, p * 1.5), 3);

        portalGroup.visible = true;
        portalGroup.scale.setScalar(0.15 + openEase * 1.18);
        portalShaderMat.uniforms.uTime.value = elapsed;
        portalShaderMat.uniforms.uOpen.value = Math.sin(Math.min(1, p) * Math.PI * 0.85);
        portalRuneA.rotation.z = elapsed * 2.6;
        portalRuneB.rotation.z = -elapsed * 3.8;

        // Hijack color shift: warm gold -> blazing emerald
        const hijackMix = Math.min(1, p * 2.2);
        train.materials.headlightMat.color.copy(_amberGlow).lerp(_brightEmerald, hijackMix);
        train.materials.beamMat.color.copy(_goldCol).lerp(_emeraldCol, hijackMix);
        train.materials.beamMat.opacity = Math.max(0, 0.28 * (1 - p * 1.25));
        train.materials.stripeMat.emissive.copy(_goldCol).lerp(_emeraldCol, hijackMix);
        railMat.emissive.copy(_goldCol).lerp(_emeraldCol, hijackMix);
        railMat.emissiveIntensity = 0.65 + Math.sin(p * Math.PI) * 2.4;
        streakMat.color.copy(_goldCol).lerp(_brightEmerald, hijackMix);
        streakMat.opacity = Math.max(0, 0.55 * (1 - p));

        // Portal emerald flash + radial shockwave slamming camera
        portalLight.intensity = Math.sin(p * Math.PI) * 95;
        trainLight.color.copy(_goldCol).lerp(_emeraldCol, hijackMix);
        trainLight.intensity = Math.max(0, 52 * (1 - p));

        const waveScale = 0.3 + Math.pow(p, 0.65) * 18.0;
        shockwaveRing.scale.set(waveScale, waveScale, 1);
        shockwaveRing.position.z = -3.8 + p * 14.0;
        shockwaveMat.opacity = Math.max(0, Math.sin(p * Math.PI) * 0.92);

        // Shatter/dissolve train as it enters portal
        const shatter = Math.max(0, (p - 0.12) / 0.88);
        train.group.position.z = -6.2 + p * 3.6;
        train.group.scale.set(
          Math.max(0.01, 1 - shatter * 0.85),
          Math.max(0.01, 1 - shatter * 0.85),
          Math.max(0.01, 1 - shatter * 0.92)
        );
        train.group.rotation.z = shatter * 0.28;
        if (shatter > 0.9) train.group.visible = false;

        // Rising 3D emerald embers
        emberMat.opacity = Math.min(1, p * 2.8) * (1 - Math.max(0, (p - 0.72) / 0.28) * 0.4);
        const posArr = emberGeo.attributes.position.array;
        for (let i = 0; i < emberCount; i++) {
          const v = emberVelocities[i];
          posArr[i * 3] += v.vx * dt;
          posArr[i * 3 + 1] += v.vy * dt;
          posArr[i * 3 + 2] += v.vz * dt;
        }
        emberGeo.attributes.position.needsUpdate = true;

        // Impact camera recoil & shake
        const hitShake = Math.exp(-p * 3.8) * 0.42;
        camera.position.set(
          Math.sin(elapsed * 70) * hitShake + pointer.sx * 0.3,
          2.05 + Math.cos(elapsed * 64) * hitShake - pointer.sy * 0.2,
          10.1 + p * 1.4
        );
        camera.fov = THREE.MathUtils.lerp(64, 52, p);
        camera.updateProjectionMatrix();
        camera.lookAt(0, 1.85, -5);
      }

      // =====================================================================
      // ACT 3: CONTINUOUS 3D BACK LAYER BEHIND DR. DOOM (2.5s+)
      // =====================================================================
      else {
        const a3 = Math.min(1, (elapsed - 2.5) / 0.9);
        train.group.visible = false;
        portalGroup.visible = a3 < 0.85;
        if (portalGroup.visible) {
          portalShaderMat.uniforms.uTime.value = elapsed;
          portalShaderMat.uniforms.uOpen.value = Math.max(0, (1 - a3 * 1.3) * 0.5);
          portalRuneA.rotation.z = elapsed * 1.2;
        }
        tunnelGroup.visible = false;
        shockwaveMat.opacity = Math.max(0, shockwaveMat.opacity - dt * 3);
        trainLight.intensity = 0;
        portalLight.intensity = THREE.MathUtils.lerp(portalLight.intensity, 18, Math.min(1, dt * 3));

        // Fade embers gently into ambient dust
        emberMat.opacity = Math.max(0, emberMat.opacity - dt * 0.9);
        if (emberMat.opacity > 0.01) {
          const posArr = emberGeo.attributes.position.array;
          for (let i = 0; i < emberCount; i++) {
            posArr[i * 3 + 1] += dt * 1.6;
          }
          emberGeo.attributes.position.needsUpdate = true;
        }

        // Reveal Back 3D Layer (Counter-rotating rune rings + obsidian shards + mist)
        doomBackGroup.visible = true;
        backRingOuterMat.opacity = a3 * 0.42;
        backRingInnerMat.opacity = a3 * 0.34;
        armorRingMat.opacity = a3 * 0.65;
        mistMat.uniforms.uTime.value = elapsed;
        mistMat.uniforms.uAlpha.value = a3 * 0.95;
        dustMat.opacity = a3 * 0.68;

        backRingOuter.rotation.z = elapsed * 0.16;
        backRingInner.rotation.z = -elapsed * 0.24;
        armorRing.rotation.x = Math.sin(elapsed * 0.35) * 0.16 + pointer.sy * 0.12;
        armorRing.rotation.y = Math.cos(elapsed * 0.28) * 0.18 + pointer.sx * 0.14;

        // Floating obsidian shards with mouse parallax
        for (let i = 0; i < shardCount; i++) {
          const s = shardSpecs[i];
          const floatY = Math.sin(elapsed * s.speed + s.phase) * 0.38;
          _dummy.position.set(
            s.baseX + pointer.sx * 0.45,
            s.baseY + floatY - pointer.sy * 0.3,
            s.baseZ
          );
          _dummy.rotation.set(
            elapsed * s.rotSpeed + s.phase,
            elapsed * s.rotSpeed * 1.3,
            s.phase
          );
          _dummy.scale.setScalar(s.scale * a3);
          _dummy.updateMatrix();
          shardMesh.setMatrixAt(i, _dummy.matrix);
        }
        shardMesh.instanceMatrix.needsUpdate = true;

        // Ambient rising emerald dust
        const dArr = dustGeo.attributes.position.array;
        for (let i = 0; i < dustCount; i++) {
          dArr[i * 3 + 1] += dt * 0.38;
          if (dArr[i * 3 + 1] > 6.5) dArr[i * 3 + 1] = -2.2;
        }
        dustGeo.attributes.position.needsUpdate = true;

        // Smooth mouse-reactive camera framing behind Doom
        camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.sx * 0.55, 3.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, 2.2 - pointer.sy * 0.32, 3.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, 11.4, 3.0, dt);
        camera.fov = THREE.MathUtils.damp(camera.fov, 52, 3.5, dt);
        camera.updateProjectionMatrix();
        camera.lookAt(0, 2.15, -3.5);
      }

      renderer.render(scene, camera);
    });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    const onContextLost = e => {
      e.preventDefault();
      scheduler.stop();
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    return () => {
      scheduler.stop();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      disposeObjectTree(scene);
      envRT.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="doomsday-webgl-fullscreen"
      aria-hidden="true"
    />
  );
}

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

const TAB_MIST_PRESETS = {
  commute: new THREE.Color(0x10b981),
  timetable: new THREE.Color(0x14b8a6),
  calendar: new THREE.Color(0x059669),
  proffeed: new THREE.Color(0x34d399),
  idtracker: new THREE.Color(0x22c55e),
  settings: new THREE.Color(0x64748b)
};

export default function Doomsday3DScene({ activeTab = "commute" }) {
  const mountRef = useRef(null);
  const targetColorRef = useRef(TAB_MIST_PRESETS.commute.clone());

  useEffect(() => {
    const next = TAB_MIST_PRESETS[activeTab] || TAB_MIST_PRESETS.commute;
    targetColorRef.current.copy(next);
  }, [activeTab]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let rendererSetup = null;
    try {
      rendererSetup = createSafeRenderer(container, {
        alpha: false,
        toneMappingExposure: 1.05
      });
    } catch {
      rendererSetup = null;
    }
    if (!rendererSetup) return;
    const { renderer, isSoftwareGl, canvas } = rendererSetup;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030705);
    scene.fog = new THREE.FogExp2(0x030705, 0.042);

    const camera = new THREE.PerspectiveCamera(
      54,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      120
    );
    camera.position.set(0, 0, 12);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0x94a3b8, 0x052e16, 0.7);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0x34d399, 1.15);
    keyLight.position.set(4, 6, 8);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x10b981, 14, 34, 1.4);
    rimLight.position.set(-5, -3, 4);
    scene.add(rimLight);

    // 1. Atmospheric Emerald-Obsidian Volumetric Mist Plane (shifts subtly per active tab)
    const mistMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uTint: { value: targetColorRef.current.clone() }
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
        uniform vec3 uTint;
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
            p = p * 2.02 + vec2(3.1, 7.4);
            a *= 0.5;
          }
          return v;
        }
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float n1 = fbm(vUv * 2.8 + vec2(uTime * 0.04, -uTime * 0.06));
          float n2 = fbm(vUv * 4.2 + vec2(-uTime * 0.03, uTime * 0.05) + n1 * 0.5);
          float vignette = exp(-dot(p * vec2(0.75, 0.9), p * vec2(0.75, 0.9)) * 1.45);
          vec3 col = mix(vec3(0.01, 0.06, 0.04), uTint, n2 * 0.52);
          float alpha = vignette * (0.22 + 0.32 * n2);
          gl_FragColor = vec4(col, alpha);
        }
      `
    });
    const mistPlane = new THREE.Mesh(new THREE.PlaneGeometry(36, 24), mistMat);
    mistPlane.position.set(0, 0, -14);
    scene.add(mistPlane);

    // 2. Deep Z-Space Floating Geometric Latverian Armor Rings & Monolith Wireframes
    const monolithGroup = new THREE.Group();
    monolithGroup.position.set(0, 0, -6.5);
    scene.add(monolithGroup);

    const runeTex = createRuneRingTexture(3);
    const runeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 11.5),
      new THREE.MeshBasicMaterial({
        map: runeTex,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    runeMesh.position.z = -3.5;
    monolithGroup.add(runeMesh);

    const outerRingMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.92,
      roughness: 0.22,
      emissive: 0x064e3b,
      emissiveIntensity: 0.3,
      transparent: true,
      opacity: 0.45
    });
    const outerArmorRing = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.045, 10, 72), outerRingMat);
    monolithGroup.add(outerArmorRing);

    const innerArmorRing = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.03, 10, 56), outerRingMat);
    innerArmorRing.rotation.x = Math.PI * 0.28;
    monolithGroup.add(innerArmorRing);

    // Hexagonal monolith prism wireframes flanking the centered app shell on desktop
    const prismWireMat = new THREE.LineBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.2
    });
    const silverWireMat = new THREE.LineBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.16
    });

    const monoliths = [];
    const monoConfigs = [
      { x: -6.8, y: 1.8, z: -2.2, r: 0.9, h: 4.4, mat: prismWireMat },
      { x: 6.9, y: -1.6, z: -2.8, r: 1.05, h: 4.8, mat: prismWireMat },
      { x: -5.4, y: -3.2, z: -5.2, r: 0.65, h: 3.1, mat: silverWireMat },
      { x: 5.8, y: 3.1, z: -4.8, r: 0.72, h: 3.4, mat: silverWireMat }
    ];
    monoConfigs.forEach((cfg, idx) => {
      const geo = new THREE.CylinderGeometry(cfg.r, cfg.r * 0.75, cfg.h, 6, 1);
      const edges = new THREE.EdgesGeometry(geo);
      geo.dispose();
      const line = new THREE.LineSegments(edges, cfg.mat);
      line.position.set(cfg.x, cfg.y, cfg.z);
      monolithGroup.add(line);
      monoliths.push({ mesh: line, baseY: cfg.y, speed: 0.28 + idx * 0.07, phase: idx * 1.4 });
    });

    // 3. Depth-Layered Emerald & Silver Arcane Dust Particles
    const glowTex = createSoftGlowTexture("#A7F3D0", "#10B981");
    const silverTex = createSoftGlowTexture("#F8FAFC", "#94A3B8");

    function createDustField(count, colorHex, size, tex, zMin, zMax) {
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 24;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 16;
        pos[i * 3 + 2] = zMin + Math.random() * (zMax - zMin);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        size,
        map: tex,
        color: colorHex,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const pts = new THREE.Points(geo, mat);
      scene.add(pts);
      return { pts, geo, count };
    }

    const emeraldDust = createDustField(120, 0x34d399, 0.22, glowTex, -10, 6);
    const silverDust = createDustField(70, 0xcbd5e1, 0.14, silverTex, -12, 4);

    // Subtle pointer parallax
    const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    const onPointerMove = e => {
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let elapsed = 0;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const scheduler = createLoopScheduler(renderer, isSoftwareGl, dt => {
      elapsed += dt;
      pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 3.2);
      pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 3.2);

      // Smoothly interpolate volumetric mist tint toward active tab color
      mistMat.uniforms.uTime.value = elapsed;
      mistMat.uniforms.uTint.value.lerp(targetColorRef.current, Math.min(1, dt * 2.8));
      rimLight.color.lerp(targetColorRef.current, Math.min(1, dt * 2.8));

      // Rotate deep armor rings & float monoliths
      runeMesh.rotation.z = elapsed * 0.055;
      outerArmorRing.rotation.z = -elapsed * 0.09;
      outerArmorRing.rotation.x = Math.sin(elapsed * 0.22) * 0.24 + pointer.sy * 0.14;
      outerArmorRing.rotation.y = Math.cos(elapsed * 0.18) * 0.22 + pointer.sx * 0.18;

      innerArmorRing.rotation.y = elapsed * 0.14;
      innerArmorRing.rotation.z = Math.sin(elapsed * 0.2) * 0.3;

      for (let i = 0; i < monoliths.length; i++) {
        const m = monoliths[i];
        m.mesh.position.y = m.baseY + Math.sin(elapsed * m.speed + m.phase) * 0.45;
        m.mesh.rotation.y = elapsed * 0.18 * (i % 2 === 0 ? 1 : -1);
      }

      // Drift arcane dust gently upward
      const eArr = emeraldDust.geo.attributes.position.array;
      for (let i = 0; i < emeraldDust.count; i++) {
        eArr[i * 3 + 1] += dt * 0.24;
        if (eArr[i * 3 + 1] > 8.5) eArr[i * 3 + 1] = -8.5;
      }
      emeraldDust.geo.attributes.position.needsUpdate = true;

      const sArr = silverDust.geo.attributes.position.array;
      for (let i = 0; i < silverDust.count; i++) {
        sArr[i * 3 + 1] += dt * 0.14;
        if (sArr[i * 3 + 1] > 8.5) sArr[i * 3 + 1] = -8.5;
      }
      silverDust.geo.attributes.position.needsUpdate = true;

      // Subtle camera parallax
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.sx * 0.75, 3.0, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, -pointer.sy * 0.45, 3.0, dt);
      camera.lookAt(0, 0, -4);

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

  return <div ref={mountRef} className="doomsday-webgl-fullscreen" aria-hidden="true" />;
}

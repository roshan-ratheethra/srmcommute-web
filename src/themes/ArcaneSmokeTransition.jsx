import { useEffect, useRef } from "react";
import * as THREE from "three";
import { createSafeRenderer, disposeObjectTree } from "./webglUtils";
import { useTheme } from "./ThemeContext";

const SMOKE_DURATION_SEC = 0.56;

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// 3-Octave Domain-Warped FBM Volumetric Emerald Arcane Smoke Shader
const FRAGMENT_SHADER = `
  precision highp float;
  uniform float uProgress;
  uniform float uDirection;
  uniform float uSeed;
  uniform vec2 uResolution;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  // 3-octave FBM
  float fbm3(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      v += amp * noise(p);
      p = rot * p * 2.08 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 aspectUv = vUv;
    aspectUv.x *= uResolution.x / max(1.0, uResolution.y);

    float sweepCoord = uDirection > 0.0 ? vUv.x : (1.0 - vUv.x);
    float t = uProgress;

    // Domain-warped curling plumes
    vec2 q = vec2(
      fbm3(aspectUv * 2.6 + vec2(t * 2.2 * uDirection, uSeed)),
      fbm3(aspectUv * 2.6 + vec2(5.2, 1.3 - t * 1.4))
    );
    float f = fbm3(aspectUv * 3.1 + 2.4 * q + vec2(t * 1.6 * uDirection, -t * 0.9));

    // Travelling smoke front sweeping cleanly across screen in ~550ms
    float frontPos = mix(-0.35, 1.35, t);
    float band = exp(-pow((sweepCoord - frontPos) * 3.1, 2.0));
    float curl = smoothstep(0.18, 0.82, f);
    float envelope = sin(clamp(t, 0.0, 1.0) * 3.14159265);

    float density = band * (0.42 + 0.95 * curl) * envelope;

    // Color ramp: obsidian emerald -> arcane emerald -> bright plasma highlight edge
    vec3 darkSmoke = vec3(0.02, 0.24, 0.15);
    vec3 emeraldCore = vec3(0.06, 0.73, 0.51);
    vec3 brightWisp = vec3(0.45, 0.95, 0.72);

    vec3 col = mix(darkSmoke, emeraldCore, smoothstep(0.15, 0.65, f));
    col = mix(col, brightWisp, smoothstep(0.68, 0.95, f) * band);

    float alpha = clamp(density * 1.15, 0.0, 0.92);
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

export default function ArcaneSmokeTransition() {
  const { isDoomsday, registerSmokeListener } = useTheme();
  const mountRef = useRef(null);

  useEffect(() => {
    if (!isDoomsday) return;
    const container = mountRef.current;
    if (!container) return;

    let rendererSetup = null;
    try {
      rendererSetup = createSafeRenderer(container, {
        alpha: true,
        depth: false,
        toneMapping: THREE.NoToneMapping
      });
    } catch {
      rendererSetup = null;
    }
    if (!rendererSetup) return;
    const { renderer, canvas } = rendererSetup;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uProgress: { value: 0 },
      uDirection: { value: 1 },
      uSeed: { value: 1.0 },
      uResolution: {
        value: new THREE.Vector2(
          container.clientWidth || window.innerWidth,
          container.clientHeight || window.innerHeight
        )
      }
    };

    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      depthTest: false
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    scene.add(quad);

    let rafId = 0;
    let active = false;
    let startTime = 0;

    const drawFrame = now => {
      if (!active || document.hidden) {
        active = false;
        renderer.clear();
        canvas.style.opacity = "0";
        return;
      }
      const elapsedSec = (now - startTime) / 1000;
      const p = Math.min(1, elapsedSec / SMOKE_DURATION_SEC);
      uniforms.uProgress.value = p;
      renderer.render(scene, camera);

      if (p < 1) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        active = false;
        renderer.clear();
        canvas.style.opacity = "0";
      }
    };

    canvas.style.opacity = "0";

    const unsub = registerSmokeListener(direction => {
      if (document.hidden) return;
      if (rafId) cancelAnimationFrame(rafId);
      uniforms.uDirection.value = direction >= 0 ? 1 : -1;
      uniforms.uSeed.value = Math.random() * 100;
      uniforms.uProgress.value = 0;
      active = true;
      startTime = performance.now();
      canvas.style.opacity = "1";
      rafId = requestAnimationFrame(drawFrame);
    });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      uniforms.uResolution.value.set(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      unsub();
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      disposeObjectTree(scene);
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [isDoomsday, registerSmokeListener]);

  if (!isDoomsday) return null;

  return <div ref={mountRef} className="arcane-smoke-overlay" aria-hidden="true" />;
}

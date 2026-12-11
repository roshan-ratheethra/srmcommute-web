import { memo, useEffect, useRef } from "react";
import * as THREE from "three";
import {
  createLoopScheduler,
  createRuneRingTexture,
  createSoftGlowTexture,
  detectSoftwareGl,
  disposeObjectTree
} from "./webglUtils";
import { doomsdayAudio } from "./doomsdayAudio";
import { useTheme } from "./ThemeContext";

const DOOM_HERO_SRC = "/themes/doomsday/doom-hero.png";

// Plane dimensions matching doom-hero.png exact 4:5 aspect ratio (1344 x 1680)
const PLANE_W = 3.2;
const PLANE_H = 4.0;
const PLANE_SEGS = 64;

// Key anatomical UV anchors (WebGL UV: y=0 bottom, y=1 top)
const LEFT_HAND_UV = { x: 0.185, y: 0.64 };
const RIGHT_HAND_UV = { x: 0.825, y: 0.64 };
const LEFT_HAND_BASE_Z = 0.62;
const RIGHT_HAND_BASE_Z = 0.62;
const SURGE_DURATION_SEC = 0.8;
const MAX_SURGE_Z_THRUST = 0.35;

// Convert UV coordinate on the hero plane into local (x, y) mesh coordinates
function uvToLocalXY(u, v) {
  return {
    x: (u - 0.5) * PLANE_W,
    y: (v - 0.5) * PLANE_H
  };
}

// Compute exact left/right gauntlet displacement matching the GLSL vertex shader
function computeHandOffset(isLeft, time, hover, surge) {
  const h = THREE.MathUtils.clamp(Number.isFinite(hover) ? hover : 0, 0, 1);
  const s = THREE.MathUtils.clamp(Number.isFinite(surge) ? surge : 0, 0, 1);
  if (isLeft) {
    return {
      dx: Math.cos(time * 1.12) * 0.032 - s * 0.055,
      dy: Math.sin(time * 1.55) * 0.068 + h * 0.12 + s * 0.08,
      dz: Math.sin(time * 1.55 + 0.6) * 0.08 + h * 0.24 + s * MAX_SURGE_Z_THRUST
    };
  }
  return {
    dx: Math.cos(time * 1.05 + 1.9) * 0.032 + s * 0.055,
    dy: Math.sin(time * 1.48 + 2.15) * 0.068 + h * 0.12 + s * 0.08,
    dz: Math.sin(time * 1.48 + 2.75) * 0.08 + h * 0.24 + s * MAX_SURGE_Z_THRUST
  };
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uLeftHover;
  uniform float uRightHover;
  uniform float uSurge;
  uniform float uSurgeTime;

  varying vec2 vUv;
  varying vec3 vReliefNormal;
  varying vec3 vViewPos;
  varying float vLeftHandW;
  varying float vRightHandW;
  varying float vHeadW;
  varying float vDepthRelief;

  vec3 safeNormalize(vec3 v) {
    return v / max(length(v), 0.0001);
  }

  float gauss2D(vec2 p, vec2 center, vec2 radius) {
    vec2 safeR = max(radius, vec2(0.0001));
    vec2 d = (p - center) / safeR;
    return exp(-dot(d, d));
  }

  vec3 evaluateRelief(vec2 uv, out float wLeft, out float wRight, out float wHead, out float baseZ) {
    float leftHover = clamp(uLeftHover, 0.0, 1.0);
    float rightHover = clamp(uRightHover, 0.0, 1.0);
    float surge = clamp(uSurge, 0.0, 1.0);

    // 1. Sculpted 3D Relief Zones
    wLeft = gauss2D(uv, vec2(0.185, 0.64), vec2(0.145, 0.165));
    wRight = gauss2D(uv, vec2(0.825, 0.64), vec2(0.145, 0.165));

    // Smooth forearm bridges connecting torso/cloak to raised gauntlets
    float wLeftArm = gauss2D(uv, vec2(0.125, 0.45), vec2(0.12, 0.16));
    float wRightArm = gauss2D(uv, vec2(0.885, 0.45), vec2(0.12, 0.16));

    // Sculpted Iron Mask & Hood Rim pushed forward
    float wMask = gauss2D(uv, vec2(0.503, 0.785), vec2(0.112, 0.112));
    float wHood = gauss2D(uv, vec2(0.503, 0.840), vec2(0.195, 0.145));
    wHead = clamp(wMask + wHood * 0.62, 0.0, 1.0);

    // Armored chest plastron recessed behind mask and raised hands
    float wTorso = gauss2D(uv, vec2(0.50, 0.46), vec2(0.24, 0.27));

    // Base procedural 3D Z depth
    baseZ = -0.14;
    baseZ += wTorso * 0.22;
    baseZ += (wLeftArm + wRightArm) * 0.28;
    baseZ += wHood * 0.24 + wMask * 0.36;
    baseZ += wLeft * 0.62 + wRight * 0.62;

    // 2. Independently Articulated Hands (Out-of-phase levitation + hover + clamped Z-surge)
    vec3 leftOff = vec3(
      cos(uTime * 1.12) * 0.032 - surge * 0.055,
      sin(uTime * 1.55) * 0.068 + leftHover * 0.12 + surge * 0.08,
      sin(uTime * 1.55 + 0.6) * 0.08 + leftHover * 0.24 + surge * ${MAX_SURGE_Z_THRUST.toFixed(2)}
    );

    vec3 rightOff = vec3(
      cos(uTime * 1.05 + 1.9) * 0.032 + surge * 0.055,
      sin(uTime * 1.48 + 2.15) * 0.068 + rightHover * 0.12 + surge * 0.08,
      sin(uTime * 1.48 + 2.75) * 0.08 + rightHover * 0.24 + surge * ${MAX_SURGE_Z_THRUST.toFixed(2)}
    );

    // 3. Chest breathing & subtle cloak/hood sway
    float breath = sin(uTime * 1.35) * 0.036;
    float headBob = sin(uTime * 1.35 - 0.35) * 0.016;
    float cloakMask = smoothstep(0.58, 0.08, uv.y) * clamp(1.0 - (wLeft + wRight) * 1.1, 0.0, 1.0);
    float cloakWave = sin(uTime * 1.2 + uv.x * 5.2 + uSurgeTime * 0.5) * 0.045 * cloakMask;
    float hoodSway = sin(uTime * 0.95 + uv.y * 4.0) * 0.012 * wHood;

    vec3 pos = vec3(
      (uv.x - 0.5) * ${PLANE_W.toFixed(2)},
      (uv.y - 0.5) * ${PLANE_H.toFixed(2)},
      baseZ
    );

    pos += leftOff * wLeft + rightOff * wRight;
    pos.z += breath * wTorso + cloakWave + surge * 0.10 * wHead;
    pos.y += breath * 0.35 * wTorso + headBob * wHead;
    pos.x += hoodSway;

    return pos;
  }

  void main() {
    vUv = uv;

    float wL, wR, wH, baseZ;
    vec3 displaced = evaluateRelief(uv, wL, wR, wH, baseZ);

    // Finite-difference sculpted 3D surface normal for metallic rim & specular lighting
    float eps = 0.012;
    float dummy1, dummy2, dummy3, dummy4;
    vec3 px = evaluateRelief(uv + vec2(eps, 0.0), dummy1, dummy2, dummy3, dummy4);
    vec3 py = evaluateRelief(uv + vec2(0.0, eps), dummy1, dummy2, dummy3, dummy4);
    vec3 localNormal = safeNormalize(cross(px - displaced, py - displaced));

    vReliefNormal = safeNormalize(normalMatrix * localNormal);
    vLeftHandW = wL;
    vRightHandW = wR;
    vHeadW = wH;
    vDepthRelief = clamp((baseZ + 0.14) / 0.82, 0.0, 1.0);

    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vViewPos = mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uRevealAlpha;
  uniform float uEyeAwake;
  uniform float uBlink;
  uniform vec2 uEyeOffset;
  uniform vec3 uLightDir;
  uniform float uLeftHover;
  uniform float uRightHover;
  uniform float uSurge;
  uniform float uSurgeTime;

  varying vec2 vUv;
  varying vec3 vReliefNormal;
  varying vec3 vViewPos;
  varying float vLeftHandW;
  varying float vRightHandW;
  varying float vHeadW;
  varying float vDepthRelief;

  vec3 safeNormalize(vec3 v) {
    return v / max(length(v), 0.0001);
  }

  // Render precision LED ring eye (pitch-black pupil core + crisp #4ADE80 ring + halo)
  void computeLedEye(
    vec2 uv,
    vec2 socketCenter,
    vec2 lookOffset,
    float awake,
    float blink,
    float surge,
    out float ringGlow,
    out float haloGlow,
    out float pupilCore,
    out float voidProtect
  ) {
    // Aspect-corrected vector relative to socket center (4:5 image => x scaled by 0.8)
    vec2 raw = uv - socketCenter;
    vec2 slitNorm = vec2(raw.x / 0.0285, raw.y / 0.0128);
    float slitDist = length(slitNorm);

    // Solid eye-void protection mask (keeps pitch-black sockets 100% opaque)
    voidProtect = 1.0 - smoothstep(0.72, 1.08, slitDist);

    // Eyelid blink collapses vertical slit smoothly
    float blinkScale = mix(1.0, 14.5, clamp(blink, 0.0, 1.0));
    vec2 blinkSlit = vec2(raw.x / 0.0265, (raw.y * blinkScale) / 0.0112);
    float slitClip = 1.0 - smoothstep(0.76, 1.02, length(blinkSlit));

    // Shifted eye coordinate (clamped gaze tracking strictly inside mask slit)
    vec2 shifted = raw - lookOffset;
    vec2 circ = vec2(shifted.x * 0.80, shifted.y);
    float r = length(circ);

    // Crisp glowing LED ring centered at r = 0.0068 with pitch-black pupil core inside
    float ringDist = abs(r - 0.0068);
    float ringBand = 1.0 - smoothstep(0.0012, 0.0031, ringDist);
    float pupil = 1.0 - smoothstep(0.0036, 0.0052, r);
    float halo = exp(-r * 92.0) * (1.0 - pupil * 0.72);

    float intensity = clamp(awake, 0.0, 1.0) * (1.0 + surge * 1.65) * slitClip;
    ringGlow = ringBand * intensity;
    haloGlow = halo * intensity * (0.78 + surge * 0.55);
    pupilCore = pupil * slitClip;
  }

  void main() {
    float surge = clamp(uSurge, 0.0, 1.0);
    float leftHover = clamp(uLeftHover, 0.0, 1.0);
    float rightHover = clamp(uRightHover, 0.0, 1.0);
    float revealAlpha = clamp(uRevealAlpha, 0.0, 1.0);
    float eyeAwake = clamp(uEyeAwake, 0.0, 1.0);

    vec4 tex = texture2D(uMap, vUv);
    vec3 color = tex.rgb;

    // 1. Clean GLSL Luma/Chroma Alpha Key — eliminates black background box completely
    float maxC = max(color.r, max(color.g, color.b));
    float lumaAlpha = smoothstep(0.035, 0.14, maxC);

    // Soft organic outer edge fade (especially bottom waist behind login card)
    float bottomFade = smoothstep(0.02, 0.24, vUv.y);
    float sideFade = smoothstep(0.005, 0.065, vUv.x) * smoothstep(0.995, 0.935, vUv.x);
    float topFade = smoothstep(0.995, 0.955, vUv.y);
    float edgeFade = bottomFade * sideFade * topFade;

    float alpha = lumaAlpha * edgeFade;

    // 2. Eye-Void Protection + Precision Shader-Locked LED Ring Eyes
    vec2 leftEyeCenter = vec2(0.4565, 0.7955);
    vec2 rightEyeCenter = vec2(0.5510, 0.7955);

    float lRing, lHalo, lPupil, lVoid;
    float rRing, rHalo, rPupil, rVoid;

    computeLedEye(vUv, leftEyeCenter, uEyeOffset, eyeAwake, uBlink, surge, lRing, lHalo, lPupil, lVoid);
    computeLedEye(vUv, rightEyeCenter, uEyeOffset, eyeAwake, uBlink, surge, rRing, rHalo, rPupil, rVoid);

    float eyeVoidMask = clamp(lVoid + rVoid, 0.0, 1.0);

    // Subtle solidity inside the metallic mask core so deep shadow creases stay opaque
    vec2 maskD = (vUv - vec2(0.503, 0.775)) / vec2(0.072, 0.088);
    float maskCoreSolid = exp(-dot(maskD, maskD) * 2.2) * 0.92;

    // Force alpha = 1.0 inside both eye sockets so pitch-black eye voids are NEVER see-through
    alpha = clamp(max(alpha, max(eyeVoidMask, maskCoreSolid)) * revealAlpha, 0.0, 1.0);

    if (alpha < 0.006) {
      discard;
    }

    // Keep underlying painted eye pixels pitch-black while rising and inside the pupil core
    color = mix(color, color * 0.04, eyeVoidMask * 0.96);

    // 3. Dynamic 3D Sculpted Lighting & Cursor-Tracking Emerald Rim Specular (NaN-safe pow/normalize)
    vec3 N = safeNormalize(vReliefNormal);
    vec3 V = safeNormalize(-vViewPos);
    vec3 L = safeNormalize(uLightDir);
    vec3 H = safeNormalize(L + V);

    float ndotl = clamp(dot(N, L), 0.0, 1.0);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float ndoth = clamp(dot(N, H), 0.0, 1.0);

    float fresnel = pow(max(1.0 - ndotv, 0.0001), 2.35);
    float spec = pow(max(ndoth, 0.0001), 26.0);

    // Metallic titanium mask & armor highlight mask
    float metalMask = smoothstep(0.22, 0.62, maxC) * (0.45 + 0.55 * vDepthRelief);
    vec3 emeraldRim = vec3(0.290, 0.871, 0.502);  // #4ADE80
    vec3 emeraldDeep = vec3(0.063, 0.725, 0.506); // #10B981
    vec3 titaniumSpec = vec3(0.86, 0.96, 0.92);

    // Subtle directional sculpting + cursor-tracking emerald rim across mask & gauntlets
    float rimStrength = fresnel * (0.36 + 0.55 * ndotl + 0.48 * surge) * (1.0 - eyeVoidMask);
    color += emeraldRim * rimStrength * (0.42 + 0.58 * metalMask);
    color += titaniumSpec * spec * metalMask * (0.16 + 0.22 * vHeadW + 0.18 * surge) * (1.0 - eyeVoidMask);

    // 4. Interactive Gauntlet Emerald Energy Flare
    float palmPulse = 0.82 + 0.18 * sin(uTime * 3.1 + uSurgeTime * 2.0);
    float leftFlare = vLeftHandW * (0.08 * palmPulse + leftHover * 0.42 + surge * 0.65);
    float rightFlare = vRightHandW * (0.08 * palmPulse + rightHover * 0.42 + surge * 0.65);
    float greenChroma = smoothstep(0.05, 0.35, color.g - max(color.r, color.b) * 0.65);
    color += mix(emeraldDeep, emeraldRim, 0.55) * (leftFlare + rightFlare) * (0.45 + 0.85 * greenChroma);

    // 5. Composite Precision LED Ring Eyes (pitch-black pupil + crisp #4ADE80 ring + glow)
    float totalPupil = clamp(lPupil + rPupil, 0.0, 1.0);
    float totalRing = clamp(lRing + rRing, 0.0, 1.0);
    float totalHalo = clamp(lHalo + rHalo, 0.0, 1.0);

    vec3 eyeRingColor = mix(vec3(0.290, 0.871, 0.502), vec3(0.82, 1.0, 0.90), clamp(0.35 + surge * 0.65, 0.0, 1.0));
    color += vec3(0.18, 0.84, 0.48) * totalHalo * 0.95;
    color = mix(color, vec3(0.0, 0.0, 0.0), totalPupil * eyeAwake);
    color += eyeRingColor * totalRing * 1.45;

    // Gentle contrast polish without crushing shadows
    color = clamp(color, 0.0, 1.0);

    gl_FragColor = vec4(color, alpha);
  }
`;

// Reusable module-scoped helpers (zero GC inside animation loop)
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _lightDir = new THREE.Vector3();

function createPalmEmitter(glowTex, runeTex, seedOffset) {
  const group = new THREE.Group();

  // 1. Core glowing emerald palm sprite
  const coreMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: new THREE.Color("#4ADE80"),
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const coreSprite = new THREE.Sprite(coreMat);
  coreSprite.scale.set(0.74, 0.74, 1);
  coreSprite.frustumCulled = false;
  group.add(coreSprite);

  // 2. Mini spinning arcane eldritch palm rune ring
  const ringGeo = new THREE.PlaneGeometry(0.68, 0.68);
  const ringMat = new THREE.MeshBasicMaterial({
    map: runeTex,
    color: new THREE.Color("#6EE7B7"),
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.z = 0.06;
  ringMesh.frustumCulled = false;
  group.add(ringMesh);

  // 3. Swirling 3D emerald plasma wisps anchored to the palm
  const count = 26;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4); // phase, radius, speed, heightSpan
  for (let i = 0; i < count; i++) {
    seeds[i * 4 + 0] = (i / count) * Math.PI * 2 + seedOffset;
    seeds[i * 4 + 1] = 0.09 + (((i * 37) % 100) / 100) * 0.28;
    seeds[i * 4 + 2] = 0.65 + (((i * 53) % 100) / 100) * 0.85;
    seeds[i * 4 + 3] = 0.22 + (((i * 29) % 100) / 100) * 0.42;
  }

  const wispGeo = new THREE.BufferGeometry();
  wispGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const wispMat = new THREE.PointsMaterial({
    map: glowTex,
    color: new THREE.Color("#6EE7B7"),
    size: 0.14,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true
  });
  const wisps = new THREE.Points(wispGeo, wispMat);
  wisps.frustumCulled = false;
  group.add(wisps);

  // 4. 3D Arcane Surge Shockwave Ring (bursts outward on click/tap)
  const shockGeo = new THREE.RingGeometry(0.18, 0.28, 40);
  const shockMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#6EE7B7"),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const shockMesh = new THREE.Mesh(shockGeo, shockMat);
  shockMesh.position.z = 0.12;
  shockMesh.frustumCulled = false;
  group.add(shockMesh);

  return {
    group,
    coreSprite,
    coreMat,
    ringMesh,
    ringMat,
    wispGeo,
    wispMat,
    positions,
    seeds,
    count,
    shockMesh,
    shockMat
  };
}

function DoomsdayLoginHero({ introAct, focusedField, onWebGLUnavailable }) {
  const mountRef = useRef(null);
  const { triggerClickBurst } = useTheme();

  // Mutable prop & interaction refs — clicking Doom NEVER updates React state or re-mounts WebGL
  const introActRef = useRef(introAct);
  const focusedFieldRef = useRef(focusedField);
  const triggerClickBurstRef = useRef(triggerClickBurst);
  const onWebGLUnavailableRef = useRef(onWebGLUnavailable);
  const interactionRef = useRef({
    pointerGlobalNx: 0,
    pointerGlobalNy: 0,
    pointerSmoothNx: 0,
    pointerSmoothNy: 0,
    eyeSmoothX: 0,
    eyeSmoothY: 0,
    isDragging: false,
    pointerDownId: null,
    dragStartX: 0,
    dragStartY: 0,
    dragMovedDist: 0,
    dragRotY: 0,
    dragRotX: 0,
    dragVelY: 0,
    dragVelX: 0,
    leftHoverTarget: 0,
    rightHoverTarget: 0,
    leftHoverSmooth: 0,
    rightHoverSmooth: 0,
    surgeStartTime: 0,
    surgeStrength: 0,
    audioArmed: false,
    lastRaycastMs: 0
  });

  useEffect(() => {
    introActRef.current = introAct;
  }, [introAct]);

  useEffect(() => {
    focusedFieldRef.current = focusedField;
  }, [focusedField]);

  useEffect(() => {
    triggerClickBurstRef.current = triggerClickBurst;
  }, [triggerClickBurst]);

  useEffect(() => {
    onWebGLUnavailableRef.current = onWebGLUnavailable;
  }, [onWebGLUnavailable]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const state = interactionRef.current;
    const isSoftwareGl = detectSoftwareGl();
    let renderer = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        premultipliedAlpha: false,
        powerPreference: "high-performance",
        stencil: false,
        depth: true
      });
    } catch {
      onWebGLUnavailableRef.current?.();
      return undefined;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

    const initW = container.clientWidth || 360;
    const initH = container.clientHeight || 450;
    renderer.setSize(initW, initH);

    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.cursor = "grab";
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, initW / initH, 0.1, 30);
    camera.position.set(0, 0.06, 6.95);

    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    // Fallback 1x1 transparent texture until doom-hero.png loads
    const fallbackTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
    fallbackTex.needsUpdate = true;

    let heroTexture = null;
    let textureLoaded = false;

    const planeGeo = new THREE.PlaneGeometry(PLANE_W, PLANE_H, PLANE_SEGS, PLANE_SEGS);
    const shaderMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: fallbackTex },
        uTime: { value: 0 },
        uRevealAlpha: { value: 0 },
        uEyeAwake: { value: 0 },
        uBlink: { value: 0 },
        uEyeOffset: { value: new THREE.Vector2(0, 0) },
        uLightDir: { value: new THREE.Vector3(0.0, 0.35, 1.0) },
        uLeftHover: { value: 0 },
        uRightHover: { value: 0 },
        uSurge: { value: 0 },
        uSurgeTime: { value: 0 }
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: true,
      depthTest: true,
      side: THREE.DoubleSide
    });

    const doomMesh = new THREE.Mesh(planeGeo, shaderMat);
    doomMesh.renderOrder = 1;
    doomMesh.frustumCulled = false; // Prevent vertex displacement from ever getting culled
    heroGroup.add(doomMesh);

    // Invisible simplified raycast proxy plane (fast hover/click detection)
    const proxyGeo = new THREE.PlaneGeometry(PLANE_W, PLANE_H, 1, 1);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
    const proxyMesh = new THREE.Mesh(proxyGeo, proxyMat);
    proxyMesh.position.z = 0.25;
    proxyMesh.frustumCulled = false;
    heroGroup.add(proxyMesh);

    // 3D Emerald Magic Anchors attached directly to both moving gauntlets
    const glowTex = createSoftGlowTexture("#A7F3D0", "#10B981");
    const runeTex = createRuneRingTexture(2);
    const leftPalm = createPalmEmitter(glowTex, runeTex, 0.0);
    const rightPalm = createPalmEmitter(glowTex, runeTex, 3.14);
    leftPalm.group.traverse(o => {
      o.renderOrder = 2;
    });
    rightPalm.group.traverse(o => {
      o.renderOrder = 2;
    });
    heroGroup.add(leftPalm.group);
    heroGroup.add(rightPalm.group);

    // Load doom-hero.png texture
    const loader = new THREE.TextureLoader();
    let disposed = false;
    loader.load(
      DOOM_HERO_SRC,
      tex => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.NoColorSpace;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        tex.generateMipmaps = true;
        tex.needsUpdate = true;

        heroTexture = tex;
        shaderMat.uniforms.uMap.value = tex;
        textureLoaded = true;
      },
      undefined,
      () => {
        // Silent fail-safe if image unavailable
      }
    );

    let eyeAwakeSmooth = 0;
    let revealAlphaSmooth = 0;

    // Natural randomized blink state (every 3.5s - 6.0s once awake)
    let nextBlinkAt = 3.8 + Math.random() * 2.2;
    let blinkTimer = 0;
    let isBlinking = false;
    let blinkPhase = 0;
    let elapsedTime = 0;

    function triggerArcaneSurge(clientX, clientY) {
      state.surgeStartTime = performance.now();
      state.audioArmed = true;
      if (triggerClickBurstRef.current) {
        triggerClickBurstRef.current(clientX, clientY);
      }
      doomsdayAudio.playSurgeImpact();
    }

    function updateCanvasHover(clientX, clientY) {
      const now = performance.now();
      if (now - state.lastRaycastMs < 40) return;
      state.lastRaycastMs = now;

      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      _raycaster.setFromCamera(_ndc, camera);
      const hits = _raycaster.intersectObject(proxyMesh, false);

      if (hits.length > 0 && hits[0].uv) {
        const uv = hits[0].uv;
        const distLeft = Math.hypot(uv.x - LEFT_HAND_UV.x, uv.y - LEFT_HAND_UV.y);
        const distRight = Math.hypot(uv.x - RIGHT_HAND_UV.x, uv.y - RIGHT_HAND_UV.y);
        state.leftHoverTarget = distLeft < 0.22 ? 1 : 0;
        state.rightHoverTarget = distRight < 0.22 ? 1 : 0;
      } else {
        state.leftHoverTarget = 0;
        state.rightHoverTarget = 0;
      }
    }

    const onWindowPointerMove = e => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      state.pointerGlobalNx = (e.clientX / w - 0.5) * 2;
      state.pointerGlobalNy = (e.clientY / h - 0.5) * 2;

      if (state.isDragging && e.pointerId === state.pointerDownId) {
        const dx = e.clientX - state.dragStartX;
        const dy = e.clientY - state.dragStartY;
        state.dragMovedDist = Math.max(state.dragMovedDist, Math.hypot(dx, dy));
        const targetY = THREE.MathUtils.clamp(dx * 0.0046, -0.52, 0.52);
        const targetX = THREE.MathUtils.clamp(dy * 0.0036, -0.32, 0.32);
        state.dragRotY += (targetY - state.dragRotY) * 0.32;
        state.dragRotX += (targetX - state.dragRotX) * 0.32;
        state.dragVelY = 0;
        state.dragVelX = 0;
      }
    };

    const onCanvasPointerMove = e => {
      if (!state.isDragging) {
        updateCanvasHover(e.clientX, e.clientY);
      }
    };

    const onCanvasPointerLeave = () => {
      if (!state.isDragging) {
        state.leftHoverTarget = 0;
        state.rightHoverTarget = 0;
      }
    };

    const onCanvasPointerDown = e => {
      e.stopPropagation();
      if (e.button !== 0 && e.pointerType === "mouse") return;
      state.isDragging = true;
      state.pointerDownId = e.pointerId;
      state.dragStartX = e.clientX;
      state.dragStartY = e.clientY;
      state.dragMovedDist = 0;
      canvas.style.cursor = "grabbing";
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore if unsupported
      }
    };

    const finishDrag = (e, allowClickSurge) => {
      e.stopPropagation();
      if (!state.isDragging || (state.pointerDownId !== null && e.pointerId !== state.pointerDownId)) {
        return;
      }
      state.isDragging = false;
      state.pointerDownId = null;
      canvas.style.cursor = "grab";
      try {
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }

      if (allowClickSurge && state.dragMovedDist < 8) {
        triggerArcaneSurge(e.clientX, e.clientY);
      }
    };

    const onCanvasPointerUp = e => finishDrag(e, true);
    const onCanvasPointerCancel = e => finishDrag(e, false);
    const onCanvasClick = e => {
      e.stopPropagation();
    };

    window.addEventListener("pointermove", onWindowPointerMove, { passive: true });
    canvas.addEventListener("pointermove", onCanvasPointerMove, { passive: true });
    canvas.addEventListener("pointerleave", onCanvasPointerLeave);
    canvas.addEventListener("pointerdown", onCanvasPointerDown);
    canvas.addEventListener("pointerup", onCanvasPointerUp);
    canvas.addEventListener("pointercancel", onCanvasPointerCancel);
    canvas.addEventListener("click", onCanvasClick);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 450;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const leftXY = uvToLocalXY(LEFT_HAND_UV.x, LEFT_HAND_UV.y);
    const rightXY = uvToLocalXY(RIGHT_HAND_UV.x, RIGHT_HAND_UV.y);

    function updatePalmEmitter(emitter, baseXY, baseZ, offset, hover, surge, surgeProgress, time, dt, isLeft) {
      emitter.group.position.set(
        baseXY.x + offset.dx,
        baseXY.y + offset.dy,
        baseZ + offset.dz + 0.14
      );

      // Core glow & rune scale/opacity react to hover + surge
      const flare = 1.0 + hover * 0.72 + surge * 1.35;
      const pulse = 0.88 + 0.12 * Math.sin(time * 3.4 + (isLeft ? 0 : 2.1));
      emitter.coreSprite.scale.setScalar(0.72 * flare * pulse);
      emitter.coreMat.opacity = Math.min(0.95, (0.34 + hover * 0.28 + surge * 0.45) * revealAlphaSmooth);

      emitter.ringMesh.rotation.z += dt * (isLeft ? 1.15 : -1.15) * (1 + hover * 1.4 + surge * 2.8);
      emitter.ringMesh.scale.setScalar(0.88 + hover * 0.26 + surge * 0.55);
      emitter.ringMat.opacity = Math.min(0.9, (0.24 + hover * 0.34 + surge * 0.48) * revealAlphaSmooth);

      // Orbiting + rising emerald plasma wisps synced to moving palm
      const speedMul = 1.0 + hover * 0.9 + surge * 2.2;
      const spreadMul = 1.0 + hover * 0.28 + surge * 0.75;
      const posArr = emitter.positions;
      const seeds = emitter.seeds;
      for (let i = 0; i < emitter.count; i++) {
        const phase = seeds[i * 4 + 0];
        const radius = seeds[i * 4 + 1] * spreadMul;
        const speed = seeds[i * 4 + 2] * speedMul;
        const hSpan = seeds[i * 4 + 3];

        const life = (time * speed * 0.48 + phase * 0.15915) % 1.0;
        const angle = phase + time * speed * (isLeft ? 1.4 : -1.4);
        const rNow = radius * (0.45 + 0.75 * Math.sin(life * Math.PI));

        posArr[i * 3 + 0] = Math.cos(angle) * rNow;
        posArr[i * 3 + 1] = -0.06 + life * hSpan * (1.0 + hover * 0.4);
        posArr[i * 3 + 2] = Math.sin(angle) * rNow * 0.65 + surge * life * 0.35;
      }
      emitter.wispGeo.attributes.position.needsUpdate = true;
      emitter.wispMat.opacity = Math.min(0.95, (0.62 + hover * 0.22 + surge * 0.32) * revealAlphaSmooth);

      // 3D Shockwave Ring bursting from palms during Arcane Surge (NaN-safe & clamped Z)
      if (surgeProgress >= 0 && surgeProgress < 1) {
        const inv = Math.max(0, 1 - surgeProgress);
        const easeOut = 1 - inv * inv * inv;
        emitter.shockMesh.scale.setScalar(0.6 + easeOut * 4.2);
        emitter.shockMesh.position.z = 0.12 + easeOut * 0.68;
        emitter.shockMat.opacity = Math.sin(surgeProgress * Math.PI) * 0.88;
      } else {
        emitter.shockMat.opacity = 0;
      }
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const scheduler = createLoopScheduler(renderer, isSoftwareGl, (dt, nowMs) => {
      elapsedTime += dt;

      // Fade texture in smoothly once loaded
      revealAlphaSmooth = THREE.MathUtils.damp(
        revealAlphaSmooth,
        textureLoaded ? 1 : 0,
        7.5,
        dt
      );

      // Smooth pointer damping
      state.pointerSmoothNx = THREE.MathUtils.damp(state.pointerSmoothNx, state.pointerGlobalNx, 6.5, dt);
      state.pointerSmoothNy = THREE.MathUtils.damp(state.pointerSmoothNy, state.pointerGlobalNy, 6.5, dt);

      // Spring-return drag rotation when released
      if (!state.isDragging) {
        const k = 42;
        const d = 8.4;
        const accY = -k * state.dragRotY - d * state.dragVelY;
        const accX = -k * state.dragRotX - d * state.dragVelX;
        state.dragVelY += accY * dt;
        state.dragVelX += accX * dt;
        state.dragRotY += state.dragVelY * dt;
        state.dragRotX += state.dragVelX * dt;
      }

      // Login input focus awareness (leans forward + looks down toward active input)
      const focused = focusedFieldRef.current;
      const isInputFocused = Boolean(focused);
      const focusLeanZ = isInputFocused ? 0.24 : 0.0;
      const focusTiltX = focused === "password" ? 0.115 : focused === "email" ? 0.085 : 0.0;

      // Arcane Surge 0.8s envelope — strictly NaN-safe (Math.max(0, ...) before Math.pow)
      let surgeTarget = 0;
      let surgeProgress = -1;
      let surgeTimeNorm = 0;
      if (state.surgeStartTime > 0) {
        const elapsedSurge = (nowMs - state.surgeStartTime) / 1000;
        if (elapsedSurge >= 0 && elapsedSurge < SURGE_DURATION_SEC) {
          surgeProgress = THREE.MathUtils.clamp(elapsedSurge / SURGE_DURATION_SEC, 0, 1);
          surgeTimeNorm = surgeProgress;
          if (surgeProgress < 0.18) {
            surgeTarget = surgeProgress / 0.18;
          } else {
            const decayBase = Math.max(0, 1 - (surgeProgress - 0.18) / 0.82);
            surgeTarget = Math.pow(decayBase, 1.85);
          }
        } else if (elapsedSurge >= SURGE_DURATION_SEC) {
          state.surgeStartTime = 0;
        }
      }
      const nextSurge = THREE.MathUtils.damp(state.surgeStrength, surgeTarget, 18.0, dt);
      state.surgeStrength = Number.isFinite(nextSurge) ? THREE.MathUtils.clamp(nextSurge, 0, 1) : 0;

      // Smooth gauntlet hover damping
      state.leftHoverSmooth = THREE.MathUtils.damp(state.leftHoverSmooth, state.leftHoverTarget, 8.5, dt);
      state.rightHoverSmooth = THREE.MathUtils.damp(state.rightHoverSmooth, state.rightHoverTarget, 8.5, dt);

      // Eyes wake up ONLY after Doom finishes rising (introAct === "awake")
      const isAwake = introActRef.current === "awake";
      eyeAwakeSmooth = THREE.MathUtils.damp(eyeAwakeSmooth, isAwake ? 1 : 0, isAwake ? 4.8 : 12.0, dt);

      // Natural blinking every 3.5s - 6.0s once awake
      let blinkVal = 0;
      if (isAwake) {
        blinkTimer += dt;
        if (!isBlinking && blinkTimer >= nextBlinkAt) {
          isBlinking = true;
          blinkPhase = 0;
        }
        if (isBlinking) {
          blinkPhase += dt / 0.155;
          if (blinkPhase >= 1) {
            isBlinking = false;
            blinkTimer = 0;
            nextBlinkAt = 3.5 + Math.random() * 2.5;
            blinkVal = 0;
          } else {
            blinkVal = Math.sin(blinkPhase * Math.PI);
          }
        }
      } else {
        isBlinking = false;
        blinkTimer = 0;
      }

      // Clamped eye gaze target (locks onto focused login field or tracks cursor)
      let eyeTargetX = THREE.MathUtils.clamp(state.pointerSmoothNx * 0.0075, -0.0078, 0.0078);
      let eyeTargetY = THREE.MathUtils.clamp(-state.pointerSmoothNy * 0.0032, -0.0032, 0.0032);
      if (focused === "email") {
        eyeTargetX = state.pointerSmoothNx * 0.0018;
        eyeTargetY = -0.0029;
      } else if (focused === "password") {
        eyeTargetX = state.pointerSmoothNx * 0.0018;
        eyeTargetY = -0.0035;
      }
      state.eyeSmoothX = THREE.MathUtils.damp(state.eyeSmoothX, eyeTargetX, 11.0, dt);
      state.eyeSmoothY = THREE.MathUtils.damp(state.eyeSmoothY, eyeTargetY, 11.0, dt);

      // 3D Hero Group Transform: Levitation + Cursor Parallax + Drag-to-Inspect + Clamped Z-Thrust
      const floatY = Math.sin(elapsedTime * 1.18) * 0.068;
      const targetRotY = state.pointerSmoothNx * 0.22 + state.dragRotY;
      const targetRotX = state.pointerSmoothNy * 0.14 + state.dragRotX + focusTiltX;
      const targetPosX = state.pointerSmoothNx * 0.08;
      const targetPosZ = THREE.MathUtils.clamp(
        focusLeanZ + state.surgeStrength * 0.22,
        -0.2,
        MAX_SURGE_Z_THRUST
      );

      heroGroup.rotation.y = THREE.MathUtils.damp(heroGroup.rotation.y, targetRotY, 8.0, dt);
      heroGroup.rotation.x = THREE.MathUtils.damp(heroGroup.rotation.x, targetRotX, 8.0, dt);
      heroGroup.position.x = THREE.MathUtils.damp(heroGroup.position.x, targetPosX, 6.5, dt);
      heroGroup.position.y = THREE.MathUtils.damp(heroGroup.position.y, floatY, 6.5, dt);
      heroGroup.position.z = THREE.MathUtils.damp(heroGroup.position.z, targetPosZ, 6.5, dt);

      // Cursor-tracking emerald directional rim light
      _lightDir.set(state.pointerSmoothNx * 1.35, -state.pointerSmoothNy * 0.95 + 0.35, 1.15).normalize();

      // Update GLSL Uniforms
      const u = shaderMat.uniforms;
      u.uTime.value = elapsedTime;
      u.uRevealAlpha.value = revealAlphaSmooth;
      u.uEyeAwake.value = eyeAwakeSmooth;
      u.uBlink.value = blinkVal;
      u.uEyeOffset.value.set(state.eyeSmoothX, state.eyeSmoothY);
      u.uLightDir.value.copy(_lightDir);
      u.uLeftHover.value = state.leftHoverSmooth;
      u.uRightHover.value = state.rightHoverSmooth;
      u.uSurge.value = state.surgeStrength;
      u.uSurgeTime.value = surgeTimeNorm;

      // Sync 3D emerald palm magic emitters & shockwaves to exact articulated gauntlet positions
      const leftOff = computeHandOffset(true, elapsedTime, state.leftHoverSmooth, state.surgeStrength);
      const rightOff = computeHandOffset(false, elapsedTime, state.rightHoverSmooth, state.surgeStrength);
      updatePalmEmitter(
        leftPalm,
        leftXY,
        LEFT_HAND_BASE_Z,
        leftOff,
        state.leftHoverSmooth,
        state.surgeStrength,
        surgeProgress,
        elapsedTime,
        dt,
        true
      );
      updatePalmEmitter(
        rightPalm,
        rightXY,
        RIGHT_HAND_BASE_Z,
        rightOff,
        state.rightHoverSmooth,
        state.surgeStrength,
        surgeProgress,
        elapsedTime,
        dt,
        false
      );

      renderer.render(scene, camera);
    });

    return () => {
      disposed = true;
      scheduler.stop();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onWindowPointerMove);
      canvas.removeEventListener("pointermove", onCanvasPointerMove);
      canvas.removeEventListener("pointerleave", onCanvasPointerLeave);
      canvas.removeEventListener("pointerdown", onCanvasPointerDown);
      canvas.removeEventListener("pointerup", onCanvasPointerUp);
      canvas.removeEventListener("pointercancel", onCanvasPointerCancel);
      canvas.removeEventListener("click", onCanvasClick);

      if (heroTexture) heroTexture.dispose();
      fallbackTex.dispose();
      glowTex.dispose();
      runeTex.dispose();
      disposeObjectTree(scene);
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="doom-hero-3d-mount"
      role="img"
      aria-label="Interactive 3D Doctor Doom — hover hands, drag to tilt, or click for arcane surge"
      title="Drag to inspect in 3D · Hover gauntlets · Click for Arcane Surge"
      onClick={e => e.stopPropagation()}
      onPointerDown={e => e.stopPropagation()}
      onPointerUp={e => e.stopPropagation()}
    />
  );
}

export default memo(DoomsdayLoginHero);

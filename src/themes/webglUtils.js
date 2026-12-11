import * as THREE from "three";

let cachedSoftwareGl = null;
let cachedWebGLAvailable = null;

export function isWebGLAvailable() {
  if (cachedWebGLAvailable !== null) return cachedWebGLAvailable;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) {
      cachedWebGLAvailable = false;
      return false;
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    cachedWebGLAvailable = true;
    return true;
  } catch {
    cachedWebGLAvailable = false;
    return false;
  }
}

export function detectSoftwareGl() {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export function createSafeRenderer(container, options = {}) {
  if (!isWebGLAvailable()) return null;
  const isSoftwareGl = detectSoftwareGl();
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: Boolean(options.alpha),
      premultipliedAlpha: options.premultipliedAlpha !== undefined ? options.premultipliedAlpha : true,
      powerPreference: "high-performance",
      stencil: false,
      depth: options.depth !== undefined ? options.depth : true
    });
  } catch {
    cachedWebGLAvailable = false;
    return null;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = options.toneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = options.toneMappingExposure ?? 1.12;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  container.appendChild(canvas);

  return { renderer, isSoftwareGl, canvas };
}

/**
 * Software-WebGL-safe frame loop scheduler.
 * Pauses automatically when document.hidden is true.
 */
export function createLoopScheduler(renderer, isSoftwareGl, onFrame) {
  let stopped = false;
  let rafId = 0;
  let timerId = 0;
  let lastTime = performance.now();

  function cancelPending() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (timerId) {
      clearTimeout(timerId);
      timerId = 0;
    }
  }

  function afterDraw(cb) {
    if (stopped) return;
    const gl = renderer.getContext();
    if (gl && typeof gl.fenceSync === "function") {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (stopped) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 70);
        }
      };
      timerId = window.setTimeout(poll, 5);
    } else {
      timerId = window.setTimeout(cb, 70);
    }
  }

  function tick() {
    if (stopped || document.hidden) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    onFrame(dt, now);

    if (stopped || document.hidden) return;
    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      rafId = requestAnimationFrame(tick);
    }
  }

  function onVisibilityChange() {
    if (stopped) return;
    if (document.hidden) {
      cancelPending();
    } else {
      lastTime = performance.now();
      scheduleNext();
    }
  }

  function scheduleNext() {
    if (stopped || document.hidden) return;
    cancelPending();
    rafId = requestAnimationFrame(tick);
  }

  document.addEventListener("visibilitychange", onVisibilityChange);
  scheduleNext();

  return {
    stop() {
      stopped = true;
      cancelPending();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    },
    kick() {
      if (!stopped && !document.hidden) {
        lastTime = performance.now();
        scheduleNext();
      }
    }
  };
}

export function disposeObjectTree(root) {
  root.traverse(obj => {
    if (obj.geometry) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        for (const val of Object.values(m)) {
          if (val && typeof val === "object" && val.isTexture) {
            val.dispose();
          }
        }
        m.dispose();
      }
    }
  });
}

export function createRuneRingTexture(seed = 1) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Outer concentric precision circles
  ctx.strokeStyle = "#4ADE80";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(203, 213, 225, 0.72)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 216, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#10B981";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 174, 0, Math.PI * 2);
  ctx.stroke();

  // Inscribed Latverian geometric polygon (hexagram / octagram)
  const sides = seed % 2 === 0 ? 6 : 8;
  for (let pass = 0; pass < 2; pass++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((pass * Math.PI) / sides);
    ctx.strokeStyle = pass === 0 ? "rgba(52, 211, 153, 0.85)" : "rgba(203, 213, 225, 0.45)";
    ctx.lineWidth = pass === 0 ? 2 : 1.4;
    ctx.beginPath();
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const r = 172;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Geometric arcane glyphs along the outer track
  const glyphCount = 24;
  for (let i = 0; i < glyphCount; i++) {
    const a = (i / glyphCount) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 195, cy + Math.sin(a) * 195);
    ctx.rotate(a + Math.PI / 2);
    ctx.strokeStyle = i % 3 === 0 ? "#A7F3D0" : "#34D399";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const pattern = (i + seed) % 4;
    if (pattern === 0) {
      ctx.moveTo(-7, -10);
      ctx.lineTo(0, 10);
      ctx.lineTo(7, -10);
      ctx.moveTo(-5, 0);
      ctx.lineTo(5, 0);
    } else if (pattern === 1) {
      ctx.moveTo(0, -11);
      ctx.lineTo(0, 11);
      ctx.moveTo(-6, -5);
      ctx.lineTo(6, 5);
      ctx.moveTo(6, -5);
      ctx.lineTo(-6, 5);
    } else if (pattern === 2) {
      ctx.moveTo(-6, -10);
      ctx.lineTo(6, -10);
      ctx.lineTo(-6, 10);
      ctx.lineTo(6, 10);
    } else {
      ctx.moveTo(0, -10);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-8, 0);
      ctx.closePath();
    }
    ctx.stroke();
    ctx.restore();
  }

  // Fine radial tick marks
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const inner = i % 6 === 0 ? 218 : 224;
    ctx.strokeStyle = i % 6 === 0 ? "#6EE7B7" : "rgba(52, 211, 153, 0.5)";
    ctx.lineWidth = i % 6 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * 231, cy + Math.sin(a) * 231);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSoftGlowTexture(innerColor = "#6EE7B7", midColor = "#10B981") {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.22, innerColor);
  g.addColorStop(0.55, midColor);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

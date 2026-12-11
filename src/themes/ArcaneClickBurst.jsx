import { useEffect, useRef } from "react";
import { useTheme } from "./ThemeContext";

const INTERACTIVE_SELECTOR =
  "button, a.wood-btn-gold, a.wood-btn-outline, a.lock-cta-pill, .wood-switch, [role='tab']";

export default function ArcaneClickBurst() {
  const { isDoomsday, registerBurstListener } = useTheme();
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!isDoomsday) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const rings = [];
    const sparks = [];
    let rafId = 0;
    let lastTime = 0;

    const spawnBurst = (x, y) => {
      if (document.hidden) return;
      const cx = typeof x === "number" && Number.isFinite(x) ? x : width * 0.5;
      const cy = typeof y === "number" && Number.isFinite(y) ? y : height * 0.5;

      // Primary expanding emerald plasma shockwave ring
      rings.push({
        x: cx,
        y: cy,
        radius: 6,
        maxRadius: 64,
        life: 0,
        duration: 0.42
      });
      // Secondary crisp silver-emerald echo ring
      rings.push({
        x: cx,
        y: cy,
        radius: 3,
        maxRadius: 42,
        life: -0.05,
        duration: 0.34,
        secondary: true
      });

      // 10 glowing 3D-projected sparks radiating from tap/click coordinates
      const count = 10;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.42;
        const speed = 115 + Math.random() * 145;
        const zVel = (Math.random() - 0.25) * 2.2;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 22,
          z: 0,
          vz: zVel,
          life: 0,
          duration: 0.38 + Math.random() * 0.24,
          size: 1.8 + Math.random() * 2.1,
          bright: i % 3 === 0
        });
      }

      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const tick = now => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";

      // Update & draw expanding shockwave rings
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.life += dt;
        if (r.life < 0) continue;
        const t = r.life / r.duration;
        if (t >= 1) {
          rings.splice(i, 1);
          continue;
        }
        const ease = 1 - Math.pow(1 - t, 3);
        const rad = r.radius + (r.maxRadius - r.radius) * ease;
        const alpha = (1 - t) * (r.secondary ? 0.55 : 0.85);

        ctx.beginPath();
        ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
        ctx.strokeStyle = r.secondary
          ? `rgba(226, 236, 231, ${alpha.toFixed(3)})`
          : `rgba(52, 211, 153, ${alpha.toFixed(3)})`;
        ctx.lineWidth = (1 - t) * (r.secondary ? 1.5 : 2.6);
        ctx.shadowBlur = r.secondary ? 6 : 14;
        ctx.shadowColor = "#10B981";
        ctx.stroke();
      }

      // Update & draw 3D-projected sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        const t = s.life / s.duration;
        if (t >= 1) {
          sparks.splice(i, 1);
          continue;
        }
        const drag = Math.exp(-3.4 * dt);
        s.vx *= drag;
        s.vy = s.vy * drag + 140 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;

        // Subtle perspective projection scaling from Z velocity
        const persp = Math.max(0.45, Math.min(1.7, 1 + s.z * 0.45));
        const alpha = Math.pow(1 - t, 1.5);
        const radius = s.size * persp * (1 - t * 0.4);

        // Spark motion trail
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.028, s.y - s.vy * 0.028);
        ctx.strokeStyle = s.bright
          ? `rgba(248, 250, 252, ${(alpha * 0.9).toFixed(3)})`
          : `rgba(74, 222, 128, ${(alpha * 0.85).toFixed(3)})`;
        ctx.lineWidth = Math.max(1, radius * 0.85);
        ctx.lineCap = "round";
        ctx.shadowBlur = 10;
        ctx.shadowColor = "#34D399";
        ctx.stroke();

        // Spark core
        ctx.beginPath();
        ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = s.bright
          ? `rgba(255, 255, 255, ${alpha.toFixed(3)})`
          : `rgba(110, 231, 183, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      ctx.shadowBlur = 0;
      ctx.globalCompositeOperation = "source-over";

      if (rings.length > 0 || sparks.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const unsub = registerBurstListener((x, y) => spawnBurst(x, y));

    const onPointerDown = e => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const btn = target.closest(INTERACTIVE_SELECTOR);
      if (!btn || btn.hasAttribute("disabled")) return;
      spawnBurst(e.clientX, e.clientY);
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("resize", resize);

    return () => {
      unsub();
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", resize);
    };
  }, [isDoomsday, registerBurstListener]);

  if (!isDoomsday) return null;

  return <canvas ref={canvasRef} className="arcane-click-burst-canvas" aria-hidden="true" />;
}

import { useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { LATEST_APK_URL } from "../config";
import { useTheme } from "../themes/ThemeContext";
import { Icons } from "./Icons";

export function WoodBackground() {
  const { isDoomsday } = useTheme();
  if (isDoomsday) return null;

  return (
    <div className="wood-bg-layer" aria-hidden="true">
      <div className="wood-bg-grain" />
      <div className="steam-plume s1" />
      <div className="steam-plume s2" />
      <div className="steam-plume s3" />
      {/* Vintage Steam Locomotive Line-Art at Bottom */}
      <svg className="locomotive-art" viewBox="0 0 420 120" fill="none" stroke="currentColor" strokeWidth="1.6">
        {/* Track sleepers & rail */}
        <line x1="8" y1="108" x2="412" y2="108" strokeWidth="2" />
        <line x1="8" y1="114" x2="412" y2="114" strokeWidth="1.2" opacity="0.6" />
        {[20, 48, 76, 104, 132, 160, 188, 216, 244, 272, 300, 328, 356, 384].map(x => (
          <line key={x} x1={x} y1="108" x2={x - 6} y2="115" strokeWidth="1.5" opacity="0.55" />
        ))}
        {/* Tender / Coal Car */}
        <rect x="44" y="64" width="66" height="30" rx="3" />
        <path d="M48 64 L56 54 L98 54 L106 64" />
        <circle cx="62" cy="99" r="8" />
        <circle cx="92" cy="99" r="8" />
        {/* Cab */}
        <rect x="118" y="42" width="54" height="52" rx="3" />
        <path d="M112 42 Q145 30 178 42" strokeWidth="2" />
        <rect x="130" y="50" width="16" height="16" rx="2" />
        <rect x="150" y="50" width="14" height="16" rx="2" />
        {/* Boiler */}
        <rect x="172" y="52" width="128" height="40" rx="4" />
        <line x1="205" y1="52" x2="205" y2="92" opacity="0.65" />
        <line x1="238" y1="52" x2="238" y2="92" opacity="0.65" />
        <line x1="270" y1="52" x2="270" y2="92" opacity="0.65" />
        {/* Steam Dome & Smokestack */}
        <path d="M214 52 C214 38, 232 38, 232 52" />
        <path d="M268 52 L264 24 L288 24 L282 52" />
        <line x1="261" y1="24" x2="291" y2="24" strokeWidth="2" />
        {/* Smokebox Nose & Headlamp */}
        <path d="M300 54 C312 54, 314 90, 300 92" />
        <rect x="304" y="46" width="10" height="10" rx="2" />
        {/* Cowcatcher */}
        <path d="M302 92 L334 106 L300 106 Z" />
        {/* Driving Wheels & Connecting Rod */}
        <circle cx="144" cy="94" r="13" />
        <circle cx="144" cy="94" r="4" />
        <circle cx="198" cy="92" r="15" />
        <circle cx="198" cy="92" r="4" />
        <circle cx="238" cy="92" r="15" />
        <circle cx="238" cy="92" r="4" />
        <circle cx="282" cy="99" r="8" />
        <circle cx="302" cy="99" r="8" />
        <line x1="144" y1="94" x2="238" y2="92" strokeWidth="2.2" />
        {/* Subtle curling steam line from stack */}
        <path d="M276 22 C272 10, 294 8, 286 2" opacity="0.7" />
        <path d="M282 18 C294 12, 306 14, 316 6" opacity="0.5" />
      </svg>
    </div>
  );
}

export function CarvedWoodCard({ children, className = "", style = {}, disableTilt = false }) {
  const { isDoomsday } = useTheme();
  const cardRef = useRef(null);
  const rafRef = useRef(0);

  const handlePointerMove = useCallback(
    e => {
      if (!isDoomsday || disableTilt || e.pointerType !== "mouse") return;
      const el = cardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotY = (px - 0.5) * 7.5;
      const rotX = -(py - 0.5) * 6.5;

      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
        el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
        el.style.setProperty("--sheen-opacity", "1");
        el.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateZ(3px)`;
      });
    },
    [isDoomsday, disableTilt]
  );

  const handlePointerLeave = useCallback(() => {
    if (!isDoomsday || disableTilt) return;
    const el = cardRef.current;
    if (!el) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    el.style.setProperty("--sheen-opacity", "0");
    el.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0px)";
  }, [isDoomsday, disableTilt]);

  const handlePointerDown = useCallback(
    e => {
      if (!isDoomsday || disableTilt || e.pointerType === "mouse") return;
      const el = cardRef.current;
      if (!el) return;
      el.style.transform = "perspective(1000px) scale(0.985) translateZ(-4px)";
    },
    [isDoomsday, disableTilt]
  );

  const handlePointerUp = useCallback(
    e => {
      if (!isDoomsday || disableTilt || e.pointerType === "mouse") return;
      const el = cardRef.current;
      if (!el) return;
      el.style.transform = "perspective(1000px) scale(1) translateZ(0px)";
    },
    [isDoomsday, disableTilt]
  );

  if (!isDoomsday) {
    return (
      <div className={`carved-card ${className}`} style={style}>
        <span className="wood-rivet tl" aria-hidden="true" />
        <span className="wood-rivet tr" aria-hidden="true" />
        <span className="wood-rivet bl" aria-hidden="true" />
        <span className="wood-rivet br" aria-hidden="true" />
        <div style={{ position: "relative", zIndex: 1 }}>{children}</div>
      </div>
    );
  }

  return (
    <div
      ref={cardRef}
      className={`carved-card doom-forged-card ${disableTilt ? "no-tilt" : ""} ${className}`}
      style={disableTilt ? { ...style, transform: "none" } : style}
      onPointerMove={disableTilt ? undefined : handlePointerMove}
      onPointerLeave={disableTilt ? undefined : handlePointerLeave}
      onPointerDown={disableTilt ? undefined : handlePointerDown}
      onPointerUp={disableTilt ? undefined : handlePointerUp}
      onPointerCancel={disableTilt ? undefined : handlePointerUp}
    >
      {/* Top 1px Silver-Emerald Bevel Highlight */}
      <span className="doom-top-bevel" aria-hidden="true" />
      {/* Cursor-Tracking Metallic Specular Light Sheen */}
      {!disableTilt && <span className="doom-specular-sheen" aria-hidden="true" />}
      {/* Etched Geometric Arcane Corner Brackets */}
      <span className="doom-bracket tl" aria-hidden="true" />
      <span className="doom-bracket tr" aria-hidden="true" />
      <span className="doom-bracket bl" aria-hidden="true" />
      <span className="doom-bracket br" aria-hidden="true" />
      <div style={{ position: "relative", zIndex: 2 }}>{children}</div>
    </div>
  );
}

export function EtchedGoldText({ children, size = 16, serif = true, className = "", style = {} }) {
  return (
    <span
      className={`${serif ? "etched-gold" : "etched-gold-sans"} ${className}`}
      style={{ fontSize: size, fontWeight: 700, ...style }}
    >
      {children}
    </span>
  );
}

export function WoodBrandHeader({
  title = "SRM COMMUTE",
  showBackButton = false,
  onBackClick,
  onRefreshClick,
  onInfoClick,
  onSettingsClick,
  isLoading = false,
  settingsActive = false
}) {
  return (
    <header className="wood-header">
      {showBackButton ? (
        <div className="wood-header-left">
          <button type="button" className="header-sq-btn" onClick={onBackClick} title="Back" aria-label="Back">
            {Icons.back}
          </button>
          <EtchedGoldText size={18}>{title.toUpperCase()}</EtchedGoldText>
        </div>
      ) : (
        <>
          <div className="wood-header-left">
            <span className="brand-subway-icon" style={{ width: 24, height: 24, color: "var(--gold-highlight)", display: "inline-flex" }}>
              {Icons.subway}
            </span>
            <EtchedGoldText size={18}>SRM COMMUTE</EtchedGoldText>
            <span className="ktr-badge">KTR</span>
          </div>

          <div className="wood-header-actions">
            <button
              type="button"
              className="header-sq-btn"
              onClick={onRefreshClick}
              title="Refresh SRM Academia & Schedule"
              aria-label="Refresh"
            >
              <span className={isLoading ? "spin" : ""} style={{ display: "inline-flex", width: 19, height: 19 }}>
                {Icons.refresh}
              </span>
            </button>

            <button
              type="button"
              className="header-sq-btn"
              onClick={onInfoClick}
              title="Help & Info"
              aria-label="Help & Info"
            >
              {Icons.info}
            </button>

            <button
              type="button"
              className={`header-sq-btn ${settingsActive ? "active" : ""}`}
              onClick={onSettingsClick}
              title="Settings"
              aria-label="Settings"
            >
              {Icons.settings}
            </button>
          </div>
        </>
      )}
    </header>
  );
}

export function AnalogClockFace({ hour = 8, minute = 43, size = 60 }) {
  const { isDoomsday } = useTheme();
  const hourAngleDeg = ((hour % 12) + minute / 60) * 30 - 90;
  const minAngleDeg = minute * 6 - 90;
  const cx = 50;
  const cy = 50;
  const r = 42;
  const hourRad = (hourAngleDeg * Math.PI) / 180;
  const minRad = (minAngleDeg * Math.PI) / 180;

  if (isDoomsday) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ flexShrink: 0 }}>
        <defs>
          <linearGradient id="titaniumBezel" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="48%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>
          <radialGradient id="obsidianDial" cx="50%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#14231C" />
            <stop offset="100%" stopColor="#050A08" />
          </radialGradient>
        </defs>
        <circle cx={cx} cy={cy} r="48" fill="url(#titaniumBezel)" />
        <circle cx={cx} cy={cy} r={r} fill="url(#obsidianDial)" stroke="#34D399" strokeOpacity="0.4" strokeWidth="1.2" />
        {Array.from({ length: 12 }).map((_, i) => {
          const a = ((i * 30 - 90) * Math.PI) / 180;
          const major = i % 3 === 0;
          return (
            <line
              key={i}
              x1={cx + r * (major ? 0.68 : 0.74) * Math.cos(a)}
              y1={cy + r * (major ? 0.68 : 0.74) * Math.sin(a)}
              x2={cx + r * 0.88 * Math.cos(a)}
              y2={cy + r * 0.88 * Math.sin(a)}
              stroke={major ? "#E2ECE7" : "#64748B"}
              strokeWidth={major ? "3" : "2"}
              strokeLinecap="round"
            />
          );
        })}
        <line
          x1={cx}
          y1={cy}
          x2={cx + r * 0.5 * Math.cos(hourRad)}
          y2={cy + r * 0.5 * Math.sin(hourRad)}
          stroke="#FFFFFF"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
        <line
          x1={cx}
          y1={cy}
          x2={cx + r * 0.73 * Math.cos(minRad)}
          y2={cy + r * 0.73 * Math.sin(minRad)}
          stroke="#CBD5E1"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="4.5" fill="#10B981" stroke="#F8FAFC" strokeWidth="1.5" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ flexShrink: 0 }}>
      <defs>
        <radialGradient id="brassBezel" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#E8C476" />
          <stop offset="60%" stopColor="#C79645" />
          <stop offset="100%" stopColor="#8A6021" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r="48" fill="url(#brassBezel)" />
      <circle cx={cx} cy={cy} r={r} fill="#1A0C06" />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = ((i * 30 - 90) * Math.PI) / 180;
        return (
          <line
            key={i}
            x1={cx + r * 0.7 * Math.cos(a)}
            y1={cy + r * 0.7 * Math.sin(a)}
            x2={cx + r * 0.86 * Math.cos(a)}
            y2={cy + r * 0.86 * Math.sin(a)}
            stroke="#C79645"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        );
      })}
      <line
        x1={cx}
        y1={cy}
        x2={cx + r * 0.5 * Math.cos(hourRad)}
        y2={cy + r * 0.5 * Math.sin(hourRad)}
        stroke="#E8C476"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      <line
        x1={cx}
        y1={cy}
        x2={cx + r * 0.72 * Math.cos(minRad)}
        y2={cy + r * 0.72 * Math.sin(minRad)}
        stroke="#E8C476"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r="4.2" fill="#E8C476" />
    </svg>
  );
}

export function AppOnlyLockOverlay({
  title,
  badge,
  description,
  buttonText = "Download Android APK",
  apkUrl = LATEST_APK_URL,
  variant = "page",
  children
}) {
  const isCard = variant === "card";
  const resolvedBadge = badge || (isCard ? "App Only" : "Only available in the Android App");

  return (
    <div className="lock-wrapper">
      <div className="lock-underlay" aria-hidden="true">
        {children}
      </div>

      <div className={`lock-scrim ${isCard ? "variant-card" : "variant-page"}`}>
        <div className={`lock-card ${isCard ? "variant-card" : "variant-page"}`}>
          {isCard ? (
            <>
              <div className="lock-card-header">
                <div className="lock-card-title-group">
                  <div className="lock-icon-circle compact">
                    <span style={{ width: 14, height: 14, display: "inline-flex" }}>{Icons.lock}</span>
                  </div>
                  <div className="lock-title">{title}</div>
                </div>
                <span className="lock-badge">{resolvedBadge}</span>
              </div>

              <p className="lock-desc">{description}</p>

              <a
                href={apkUrl}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="lock-cta-pill"
              >
                <span style={{ width: 13, height: 13, display: "inline-flex" }}>{Icons.download}</span>
                <span>{buttonText}</span>
              </a>
            </>
          ) : (
            <>
              <div className="lock-icon-circle">
                <span style={{ width: 20, height: 20, display: "inline-flex" }}>{Icons.lock}</span>
              </div>

              <span className="lock-badge">{resolvedBadge}</span>

              <div className="lock-title">{title}</div>

              <p className="lock-desc">{description}</p>

              <a
                href={apkUrl}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="wood-btn-gold"
                style={{ marginTop: 4 }}
              >
                <span style={{ width: 15, height: 15, display: "inline-flex" }}>{Icons.download}</span>
                <span>{buttonText}</span>
              </a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function FloatingPillNav({ activeTab, onTabChange, profFeedUrgency = "NONE" }) {
  const { isDoomsday } = useTheme();
  const tabs = [
    { id: "commute", label: "Commute", icon: Icons.subway },
    { id: "timetable", label: "Timetable", icon: Icons.timetable },
    { id: "calendar", label: "Calendar", icon: Icons.calendar },
    { id: "proffeed", label: "Prof Feed", icon: Icons.forum },
    { id: "idtracker", label: "ID Tracker", icon: Icons.badge, locked: true }
  ];

  return (
    <div className="floating-nav-wrap">
      <nav className={`floating-pill-nav ${isDoomsday ? "doom-nav-dock" : ""}`} aria-label="Main navigation">
        {tabs.map(t => {
          const isActive = activeTab === t.id;
          const showDot = t.id === "proffeed" && profFeedUrgency !== "NONE";
          return (
            <button
              key={t.id}
              type="button"
              className={`nav-pill-btn ${isActive ? "active" : ""}`}
              onClick={() => onTabChange(t.id)}
            >
              {isDoomsday && isActive && (
                <motion.span
                  layoutId="doomsday-nav-capsule"
                  className="doom-nav-energy-capsule"
                  transition={{ type: "spring", stiffness: 420, damping: 30 }}
                />
              )}
              <span className="nav-icon-wrap" style={{ position: "relative", zIndex: 2 }}>
                <span className="nav-main-icon" style={{ width: 19, height: 19, display: "inline-flex" }}>
                  {t.icon}
                </span>
                {t.locked && (
                  <span className="nav-lock-badge" title="Android APK feature">
                    <svg viewBox="0 0 24 24" width="7" height="7" fill="none" stroke="currentColor" strokeWidth="3">
                      <rect x="4" y="11" width="16" height="10" rx="2" />
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </svg>
                  </span>
                )}
                {showDot && <span className="nav-urgency-dot" />}
              </span>
              <span className="nav-pill-label" style={{ position: "relative", zIndex: 2 }}>
                {t.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export function FaqHelpModal({ onClose }) {
  const faqs = [
    {
      q: "How does Train to Potheri (POTI) choose my train?",
      a: "It checks your first in-person class on the target day (skipping Online classes), subtracts your Walk + Buffer time, and selects the safer second-closest suburban train along with the Backup (Closest to Class) option."
    },
    {
      q: "Why are Wake-Up Alarm, RailOne, and ID Tracker locked on web?",
      a: "Those features require native Android background GPS geofencing, system Clock app integration, and notification listeners that browsers cannot run. Download the Android APK to unlock them."
    },
    {
      q: "How do Day Orders stay updated?",
      a: "Your SRM Academia calendar syncs Day Orders (D1–D5) and Holidays directly. Tap the Refresh (↻) button in the top bar anytime to resync."
    },
    {
      q: "Do my tasks and settings sync between Web and Android?",
      a: "Yes! Your boarding station, buffer preferences, and Calendar/Prof Feed items sync with your SRM email across web and the Android app."
    }
  ];

  return (
    <div className="wood-modal-backdrop" onClick={onClose}>
      <div className="wood-modal-dialog" onClick={e => e.stopPropagation()}>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <EtchedGoldText size={18}>Help &amp; Quick Guide</EtchedGoldText>
          <button type="button" className="header-sq-btn" style={{ width: 32, height: 32 }} onClick={onClose} aria-label="Close">
            {Icons.close}
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {faqs.map((f, idx) => (
            <div key={idx} className="faq-item-box">
              <div className="faq-item-q">{f.q}</div>
              <div className="faq-item-a">{f.a}</div>
            </div>
          ))}

          <a
            href={LATEST_APK_URL}
            target="_blank"
            rel="noopener noreferrer"
            download
            className="wood-btn-gold"
            style={{ marginTop: 4 }}
          >
            <span style={{ width: 15, height: 15, display: "inline-flex" }}>{Icons.download}</span>
            <span>Download Android APK</span>
          </a>
        </div>
      </div>
    </div>
  );
}

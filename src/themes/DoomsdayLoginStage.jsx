import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { LATEST_APK_URL, PRIVACY_POLICY_URL } from "../config";
import { ApkDownloadLink, InstagramBrowserBanner } from "../components/ApkDownloadLink";
import { Icons } from "../components/Icons";
import { CarvedWoodCard, EtchedGoldText } from "../components/WoodTheme";
import DoomsdayTrainIntro3D from "./DoomsdayTrainIntro3D";
import DoomsdayLoginHero from "./DoomsdayLoginHero";
import WebGLErrorBoundary from "./WebGLErrorBoundary";
import { isWebGLAvailable } from "./webglUtils";
import { doomsdayAudio } from "./doomsdayAudio";
import { useTheme } from "./ThemeContext";

const DOOM_HERO_SRC = "/themes/doomsday/doom-hero.png";

// Foreground emerald sparks drifting across the front edge of the login card
const FOREGROUND_SPARKS = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  left: `${6 + ((i * 7.1) % 88)}%`,
  delay: `${(i * 0.42) % 4.2}s`,
  duration: `${4.6 + (i % 4) * 1.15}s`,
  size: i % 3 === 0 ? 4 : 2.5
}));

function stopInputPropagation(e) {
  e.stopPropagation();
}

export default function DoomsdayLoginStage({
  loginInput,
  setLoginInput,
  password,
  setPassword,
  error,
  loading,
  onLogin
}) {
  const { triggerClickBurst } = useTheme();
  const [webglAvailable, setWebglAvailable] = useState(() => isWebGLAvailable());
  const [replayKey, setReplayKey] = useState(0);
  const [introAct, setIntroAct] = useState(() => (isWebGLAvailable() ? "train" : "awake")); // "train" | "hijack" | "reveal" | "awake"
  const [cardSettled, setCardSettled] = useState(() => !isWebGLAvailable());
  const [focusedField, setFocusedField] = useState(null); // "email" | "password" | null
  const [audioState, setAudioState] = useState(() => doomsdayAudio.getState());

  const hijackSoundPlayedRef = useRef(false);

  const handleWebGLUnavailable = useCallback(() => {
    setWebglAvailable(false);
    setIntroAct("awake");
    setCardSettled(true);
  }, []);

  // Subscribe to audio engine and start ambient theme on Login mount
  useEffect(() => {
    const unsub = doomsdayAudio.subscribe(setAudioState);
    doomsdayAudio.startTheme();
    return () => {
      unsub();
      doomsdayAudio.fadeOutTheme(650);
    };
  }, []);

  // Trigger hijack sound stinger when Act 2 begins
  useEffect(() => {
    if (introAct === "hijack" && !hijackSoundPlayedRef.current) {
      hijackSoundPlayedRef.current = true;
      doomsdayAudio.playHijackStinger();
    }
  }, [introAct]);

  const handleReplay = useCallback(
    e => {
      triggerClickBurst(e.clientX, e.clientY);
      if (!webglAvailable) return;
      hijackSoundPlayedRef.current = false;
      setCardSettled(false);
      setIntroAct("train");
      setReplayKey(k => k + 1);
      doomsdayAudio.startTheme();
    },
    [triggerClickBurst, webglAvailable]
  );

  const handleToggleSound = useCallback(
    e => {
      triggerClickBurst(e.clientX, e.clientY);
      doomsdayAudio.toggleMute();
    },
    [triggerClickBurst]
  );

  const isReveal = !webglAvailable || introAct === "reveal" || introAct === "awake";

  return (
    <div className="doomsday-login-viewport" data-theme="doomsday">
      {/* Full-Viewport 3-Act Three.js Stage + Back 3D Rune Rings & Shards (WebGL Crash-Protected) */}
      {webglAvailable ? (
        <WebGLErrorBoundary
          onError={handleWebGLUnavailable}
          fallback={<div className="doomsday-webgl-fallback-bg" aria-hidden="true" />}
        >
          <DoomsdayTrainIntro3D
            replayKey={replayKey}
            onActChange={setIntroAct}
            onWebGLUnavailable={handleWebGLUnavailable}
          />
        </WebGLErrorBoundary>
      ) : (
        <div className="doomsday-webgl-fallback-bg" aria-hidden="true" />
      )}

      {/* Emerald Hijack Plasma Screen Flash */}
      <div
        className={`doomsday-hijack-flash ${webglAvailable && introAct === "hijack" ? "active" : ""}`}
        aria-hidden="true"
      />

      {/* Top HUD Bar: Instagram Warning Banner + Replay Intro (Top-Left) + Metallic Sound Toggle (Top-Right) */}
      <div className="doomsday-login-topbar">
        <InstagramBrowserBanner />
        <div className="doomsday-login-topbar-row">
          {webglAvailable ? (
            <button
              type="button"
              className="doom-hud-pill"
              onClick={handleReplay}
              title="Replay 3D Train Hijack Intro"
            >
              <span style={{ width: 13, height: 13, display: "inline-flex" }}>{Icons.refresh}</span>
              <span>Replay Intro</span>
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            className={`doom-sound-btn ${audioState.muted ? "muted" : "active"}`}
            onClick={handleToggleSound}
            aria-label={audioState.muted ? "Unmute Doomsday audio" : "Mute Doomsday audio"}
            title={
              audioState.autoplayBlocked
                ? "Click to unlock Doomsday audio"
                : audioState.muted
                  ? "Unmute Audio"
                  : "Mute Audio"
            }
          >
            {audioState.muted ? (
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            )}
            <span className="doom-sound-label">
              {audioState.muted ? "Muted" : audioState.autoplayBlocked ? "Tap Audio" : "Audio"}
            </span>
          </button>
        </div>
      </div>

      {/* Centered 460px Stage Container */}
      <main className="doomsday-login-stage">
        {/* Act 1 / Act 2 Cinematic Caption */}
        {!isReveal && (
          <motion.div
            key={introAct}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 0.9, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="doomsday-act-caption"
          >
            {introAct === "train" ? "EMU SUBURBAN EXPRESS · APPROACHING POTHERI" : "LATVERIAN ARCANE BREACH"}
          </motion.div>
        )}

        {/* MID LAYER (z-index: 10): Interactive Three.js 3D Relief Dr. Doom Hero or Static CSS Fallback */}
        <motion.div
          className={`doom-hero-backdrop-anchor ${isReveal && webglAvailable ? "interactive" : ""}`}
          initial={webglAvailable ? { y: 155, opacity: 0, scale: 0.9 } : false}
          animate={
            isReveal
              ? { y: 0, opacity: 1, scale: 1 }
              : { y: 155, opacity: 0, scale: 0.9 }
          }
          transition={{
            type: "spring",
            stiffness: 85,
            damping: 16,
            mass: 1.05
          }}
        >
          {webglAvailable ? (
            <WebGLErrorBoundary
              onError={handleWebGLUnavailable}
              fallback={
                <div className="doom-hero-static-fallback" aria-hidden="true">
                  <img src={DOOM_HERO_SRC} alt="" className="doom-hero-static-img" />
                </div>
              }
            >
              <DoomsdayLoginHero
                introAct={introAct}
                focusedField={focusedField}
                onWebGLUnavailable={handleWebGLUnavailable}
              />
            </WebGLErrorBoundary>
          ) : (
            <div className="doom-hero-static-fallback" aria-hidden="true">
              <img src={DOOM_HERO_SRC} alt="" className="doom-hero-static-img" />
            </div>
          )}
        </motion.div>

        {/* TOP INTERACTIVE FORM LAYER (z-index: 30): Static Forged-Titanium Login Card (zero tilt after reveal) */}
        <motion.div
          className={`doom-login-card-wrap ${cardSettled ? "settled" : ""}`}
          initial={webglAvailable ? { opacity: 0, y: 54, rotateX: 18, scale: 0.94 } : false}
          animate={
            isReveal
              ? { opacity: 1, y: 0, rotateX: 0, scale: 1 }
              : { opacity: 0, y: 54, rotateX: 18, scale: 0.94 }
          }
          transition={{
            type: "spring",
            stiffness: 115,
            damping: 18,
            delay: isReveal && webglAvailable ? 0.08 : 0
          }}
          onAnimationComplete={() => {
            if (isReveal) setCardSettled(true);
          }}
          style={cardSettled ? { transform: "none" } : undefined}
        >
          <div className="doom-login-header-brand">
            <EtchedGoldText size={26}>SRM COMMUTE</EtchedGoldText>
            <div className="doom-login-subtitle">
              SRM IST KTR · Suburban Rail &amp; Academia Command
            </div>
          </div>

          <CarvedWoodCard disableTilt className="doom-login-card-inner">
            <form
              onSubmit={onLogin}
              onPointerDown={stopInputPropagation}
              onMouseDown={stopInputPropagation}
              onTouchStart={stopInputPropagation}
              onClick={stopInputPropagation}
              style={{ display: "flex", flexDirection: "column", gap: 11 }}
            >
              <input
                className="wood-input"
                type="text"
                autoComplete="username"
                placeholder="NetID or SRM Email (e.g. ab1234@srmist.edu.in)"
                value={loginInput}
                onChange={e => setLoginInput(e.target.value)}
                onPointerDown={stopInputPropagation}
                onMouseDown={stopInputPropagation}
                onTouchStart={stopInputPropagation}
                onFocus={() => setFocusedField("email")}
                onBlur={() => setFocusedField(prev => (prev === "email" ? null : prev))}
                required
              />
              <input
                className="wood-input"
                type="password"
                autoComplete="current-password"
                placeholder="Academia Password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                onPointerDown={stopInputPropagation}
                onMouseDown={stopInputPropagation}
                onTouchStart={stopInputPropagation}
                onFocus={() => setFocusedField("password")}
                onBlur={() => setFocusedField(prev => (prev === "password" ? null : prev))}
                required
              />
              {error && <div className="error-text">{error}</div>}
              <button
                type="submit"
                className="wood-btn-gold"
                disabled={loading}
                style={{ height: 46, fontSize: 14.5 }}
              >
                {loading ? "Authenticating with SRM Academia..." : "Sign In"}
              </button>
            </form>

            <div className="doom-login-apk-divider">
              <div className="muted-text" style={{ marginBottom: 8 }}>
                Want Wake-Up Alarms, RailOne Alerts &amp; ID Card Exit Guard?
              </div>
              <ApkDownloadLink href={LATEST_APK_URL} className="wood-btn-outline">
                <span style={{ width: 15, height: 15, display: "inline-flex" }}>{Icons.download}</span>
                <span>Download Android APK</span>
              </ApkDownloadLink>
            </div>
          </CarvedWoodCard>

          <div className="doom-login-footer">
            <div>
              SRMCommute is an independent student-built companion for SRM IST KTR and is not affiliated with SRMIST.
            </div>
            <a
              href={PRIVACY_POLICY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="doom-privacy-link"
            >
              Privacy Policy
            </a>
          </div>
        </motion.div>
      </main>

      {/* FRONT 3D LAYER: Faint Emerald Plasma Sparks & Arcane Wisps Over Card Edges (pointer-events: none) */}
      {isReveal && (
        <div className="doom-front-sparks-layer" aria-hidden="true">
          {FOREGROUND_SPARKS.map(sp => (
            <span
              key={sp.id}
              className="doom-front-spark"
              style={{
                left: sp.left,
                width: sp.size,
                height: sp.size,
                animationDelay: sp.delay,
                animationDuration: sp.duration
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

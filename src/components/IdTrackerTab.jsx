import { LATEST_APK_URL } from "../config";
import { useTheme } from "../themes/ThemeContext";
import { AppOnlyLockOverlay, CarvedWoodCard, EtchedGoldText } from "./WoodTheme";
import { Icons } from "./Icons";

function ChennaiNeighborhoodMap({ isDoomsday }) {
  if (isDoomsday) {
    return (
      <div className="doom-radar-map-box">
        <svg viewBox="0 0 400 260" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="radarCoreGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(52, 211, 153, 0.34)" />
              <stop offset="65%" stopColor="rgba(16, 185, 129, 0.08)" />
              <stop offset="100%" stopColor="rgba(3, 7, 5, 0)" />
            </radialGradient>
            <linearGradient id="radarSweepGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(74, 222, 128, 0)" />
              <stop offset="100%" stopColor="rgba(74, 222, 128, 0.45)" />
            </linearGradient>
          </defs>

          {/* Dark tactical obsidian base */}
          <rect width="400" height="260" fill="#060e0a" />

          {/* Tactical grid lines */}
          <g stroke="rgba(52, 211, 153, 0.09)" strokeWidth="0.7">
            {[40, 80, 120, 160, 200, 240, 280, 320, 360].map(x => (
              <line key={`vx-${x}`} x1={x} y1="0" x2={x} y2="260" />
            ))}
            {[35, 70, 105, 140, 175, 210, 245].map(y => (
              <line key={`hy-${y}`} x1="0" y1={y} x2="400" y2={y} />
            ))}
          </g>

          {/* Tactical city blocks */}
          <g fill="#0c1913" stroke="rgba(148, 163, 184, 0.16)" strokeWidth="0.8">
            <rect x="135" y="34" width="34" height="22" rx="2" />
            <rect x="176" y="32" width="28" height="24" rx="2" />
            <rect x="218" y="38" width="42" height="20" rx="2" />
            <rect x="34" y="102" width="38" height="26" rx="2" />
            <rect x="82" y="104" width="26" height="22" rx="2" />
            <rect x="140" y="96" width="30" height="24" rx="2" />
            <rect x="224" y="96" width="34" height="26" rx="2" />
            <rect x="284" y="98" width="44" height="24" rx="2" />
            <rect x="336" y="100" width="36" height="28" rx="2" />
            <rect x="44" y="164" width="42" height="26" rx="2" />
            <rect x="148" y="176" width="36" height="26" rx="2" />
            <rect x="216" y="174" width="38" height="24" rx="2" />
          </g>

          {/* Arterial roads */}
          <g stroke="rgba(203, 213, 225, 0.22)" strokeWidth="4.5" fill="none">
            <path d="M-10,126 Q140,122 200,128 T410,122" />
            <path d="M196,-10 L192,270" />
          </g>
          <path d="M358,-10 L352,270" stroke="rgba(52, 211, 153, 0.45)" strokeWidth="2.2" strokeDasharray="6 4" fill="none" />

          {/* Concentric Tactical Range Rings */}
          <circle cx="195" cy="128" r="108" fill="url(#radarCoreGlow)" stroke="rgba(52, 211, 153, 0.22)" strokeWidth="1" strokeDasharray="4 4" />
          <circle cx="195" cy="128" r="76" fill="none" stroke="rgba(52, 211, 153, 0.34)" strokeWidth="1.2" />
          <circle cx="195" cy="128" r="46" fill="rgba(16, 185, 129, 0.16)" stroke="#34D399" strokeWidth="2" />

          {/* Animated Tactical Emerald Radar Sweep Wedge */}
          <g className="doom-radar-sweep-arm">
            <path
              d="M195,128 L195,20 A108,108 0 0,1 288,74 Z"
              fill="url(#radarSweepGrad)"
            />
            <line x1="195" y1="128" x2="195" y2="20" stroke="#6EE7B7" strokeWidth="1.8" />
          </g>

          {/* Center Pin */}
          <circle cx="195" cy="128" r="7" fill="#10B981" stroke="#F8FAFC" strokeWidth="2.2" />
        </svg>

        {/* Holographic 3D-Tilting Shield Badge */}
        <div className="doom-holo-shield-badge" aria-hidden="true">
          <svg viewBox="0 0 40 44" width="32" height="36" fill="none">
            <path
              d="M20 2L36 8.5V21C36 31.2 29.1 38.6 20 42C10.9 38.6 4 31.2 4 21V8.5L20 2Z"
              fill="rgba(11, 19, 15, 0.88)"
              stroke="#6EE7B7"
              strokeWidth="2"
            />
            <path
              d="M14 22L18.2 26.2L26.8 17.2"
              stroke="#F8FAFC"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="doom-radar-coord-tag tabular-data">
          SECTOR KTR · 27m PERIMETER
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: 250,
        borderRadius: 16,
        overflow: "hidden",
        background: "#e9e5d8",
        border: "1px solid rgba(199, 150, 69, 0.4)"
      }}
    >
      {/* Realistic OSM-style Chennai neighborhood map SVG (Kodambakkam / Mambalam) */}
      <svg viewBox="0 0 400 260" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <rect width="400" height="260" fill="#ebe7dc" />
        <polygon points="18,22 105,18 112,72 22,78" fill="#cde4b8" />
        <polygon points="278,168 380,160 385,235 282,240" fill="#cde4b8" />
        <rect x="295" y="24" width="76" height="48" rx="6" fill="#d5e9c2" />

        <g fill="#dcd6c7" stroke="#cbc3b1" strokeWidth="0.8">
          <rect x="135" y="34" width="34" height="22" rx="2" />
          <rect x="176" y="32" width="28" height="24" rx="2" />
          <rect x="218" y="38" width="42" height="20" rx="2" />
          <rect x="34" y="102" width="38" height="26" rx="2" />
          <rect x="82" y="104" width="26" height="22" rx="2" />
          <rect x="140" y="96" width="30" height="24" rx="2" />
          <rect x="224" y="96" width="34" height="26" rx="2" />
          <rect x="284" y="98" width="44" height="24" rx="2" />
          <rect x="336" y="100" width="36" height="28" rx="2" />
          <rect x="44" y="164" width="42" height="26" rx="2" />
          <rect x="98" y="170" width="32" height="24" rx="2" />
          <rect x="148" y="176" width="36" height="26" rx="2" />
          <rect x="216" y="174" width="38" height="24" rx="2" />
          <rect x="52" y="210" width="46" height="24" rx="2" />
          <rect x="128" y="212" width="44" height="26" rx="2" />
          <rect x="196" y="210" width="48" height="26" rx="2" />
        </g>

        <g stroke="#ffffff" strokeWidth="6" strokeLinecap="round" fill="none">
          <path d="M0,86 L400,82" />
          <path d="M0,152 L400,148" />
          <path d="M0,202 L400,198" />
          <path d="M122,0 L118,260" />
          <path d="M268,0 L264,260" />
          <path d="M332,0 L328,260" />
        </g>

        <path d="M-10,126 Q140,122 200,128 T410,122" stroke="#d9c69e" strokeWidth="12" fill="none" />
        <path d="M-10,126 Q140,122 200,128 T410,122" stroke="#fce29c" strokeWidth="8.5" fill="none" />

        <path d="M196,-10 L192,270" stroke="#d9c69e" strokeWidth="11" fill="none" />
        <path d="M196,-10 L192,270" stroke="#fce29c" strokeWidth="7.5" fill="none" />

        <path d="M358,-10 L352,270" stroke="#9b9588" strokeWidth="3" strokeDasharray="6 4" fill="none" />

        <text x="26" y="120" fill="#6b6254" fontSize="8.5" fontWeight="600" fontFamily="sans-serif">
          Station View Rd
        </text>
        <text x="234" y="119" fill="#6b6254" fontSize="8.5" fontWeight="600" fontFamily="sans-serif">
          Kodambakkam High Rd
        </text>
        <text x="202" y="56" fill="#6b6254" fontSize="8" fontWeight="600" fontFamily="sans-serif" transform="rotate(90 202 56)">
          2nd Main Rd
        </text>
        <text x="36" y="52" fill="#4f6d3d" fontSize="8" fontWeight="600" fontFamily="sans-serif">
          Park
        </text>

        <circle
          cx="195"
          cy="128"
          r="46"
          fill="rgba(33, 150, 243, 0.26)"
          stroke="#2196F3"
          strokeWidth="2.5"
        />

        <circle cx="195" cy="128" r="9" fill="#2196F3" stroke="#ffffff" strokeWidth="3" />
      </svg>

      <div
        style={{
          position: "absolute",
          bottom: 5,
          right: 7,
          fontSize: 9,
          color: "#3f3a32",
          background: "rgba(255, 255, 255, 0.72)",
          padding: "1px 5px",
          borderRadius: 4
        }}
      >
        Chennai • 27m radius
      </div>
    </div>
  );
}

export default function IdTrackerTab() {
  const { isDoomsday } = useTheme();
  const sliderPercent = ((27 - 15) / (200 - 15)) * 100;

  return (
    <div className="page-stack">
      <AppOnlyLockOverlay
        variant="page"
        title="ID Card Exit Guard"
        badge="Only available in the Android App"
        description="Pin your home once and get an instant alert the moment you step outside—so you never leave your SRM ID card behind. Requires Android background GPS."
        buttonText="Download APK to Unlock"
        apkUrl={LATEST_APK_URL}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* A. Home Exit Mini-Map Card */}
          <CarvedWoodCard disableTilt>
            <div className="row-between" style={{ marginBottom: 10 }}>
              <div className="row-start">
                <span style={{ width: 20, height: 20, color: "var(--gold-highlight)", display: "inline-flex" }}>
                  {Icons.badge}
                </span>
                <EtchedGoldText size={16}>Home Exit Mini-Map</EtchedGoldText>
              </div>
              <span className="id-range-tag">300m View</span>
            </div>

            <ChennaiNeighborhoodMap isDoomsday={isDoomsday} />

            <div className="id-pinned-coord tabular-data">
              Home pinned: Home (13.0531, 80.2281)
            </div>
          </CarvedWoodCard>

          {/* B. Alert Exit Radius Card */}
          <CarvedWoodCard disableTilt>
            <div className="row-between" style={{ marginBottom: 10 }}>
              <EtchedGoldText size={16}>Alert Exit Radius</EtchedGoldText>
              <span className="id-radius-val tabular-data">27 m</span>
            </div>

            {/* Static Slider Bar */}
            <div style={{ position: "relative", height: 22, display: "flex", alignItems: "center" }}>
              <div className="id-slider-track">
                <div className="id-slider-fill" style={{ width: `${sliderPercent}%` }} />
              </div>
              <div
                className="id-slider-thumb"
                style={{ left: `calc(${sliderPercent}% - 9px)` }}
              />
            </div>

            <div className="row-between" style={{ marginTop: 4 }}>
              <span className="muted-text" style={{ fontSize: 11 }}>
                15m (Terrace / Gate)
              </span>
              <span className="muted-text" style={{ fontSize: 11 }}>
                200m (Neighborhood)
              </span>
            </div>
          </CarvedWoodCard>

          {/* C. Set Current Location as Home Card */}
          <CarvedWoodCard disableTilt>
            <div className="wood-btn-gold" style={{ fontSize: 14 }}>
              <span style={{ width: 17, height: 17, display: "inline-flex" }}>{Icons.gps}</span>
              <span>Set Current Location as Home</span>
            </div>
          </CarvedWoodCard>

          {/* D. ID Card Exit Alert Toggle Card */}
          <CarvedWoodCard disableTilt>
            <div className="row-between">
              <div style={{ flex: 1, paddingRight: 10 }}>
                <EtchedGoldText size={14}>ID Card Exit Alert</EtchedGoldText>
                <div className="muted-text" style={{ marginTop: 3, lineHeight: 1.4 }}>
                  Reminds to check SRM ID Card when exiting home radius during active Day Order window.
                </div>
              </div>
              <div className="wood-switch on">
                <div className="wood-switch-thumb" />
              </div>
            </div>
          </CarvedWoodCard>
        </div>
      </AppOnlyLockOverlay>
    </div>
  );
}

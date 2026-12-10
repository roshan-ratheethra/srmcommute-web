import { LATEST_APK_URL } from "../config";
import { AppOnlyLockOverlay, CarvedWoodCard, EtchedGoldText } from "./WoodTheme";
import { Icons } from "./Icons";

function ChennaiNeighborhoodMap() {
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
        {/* Base urban land */}
        <rect width="400" height="260" fill="#ebe7dc" />

        {/* Green parks / campus plots */}
        <polygon points="18,22 105,18 112,72 22,78" fill="#cde4b8" />
        <polygon points="278,168 380,160 385,235 282,240" fill="#cde4b8" />
        <rect x="295" y="24" width="76" height="48" rx="6" fill="#d5e9c2" />

        {/* Building footprints */}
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

        {/* Secondary streets */}
        <g stroke="#ffffff" strokeWidth="6" strokeLinecap="round" fill="none">
          <path d="M0,86 L400,82" />
          <path d="M0,152 L400,148" />
          <path d="M0,202 L400,198" />
          <path d="M122,0 L118,260" />
          <path d="M268,0 L264,260" />
          <path d="M332,0 L328,260" />
        </g>

        {/* Main arterial roads (Arcot Rd / Station Rd style) */}
        <path d="M-10,126 Q140,122 200,128 T410,122" stroke="#d9c69e" strokeWidth="12" fill="none" />
        <path d="M-10,126 Q140,122 200,128 T410,122" stroke="#fce29c" strokeWidth="8.5" fill="none" />

        <path d="M196,-10 L192,270" stroke="#d9c69e" strokeWidth="11" fill="none" />
        <path d="M196,-10 L192,270" stroke="#fce29c" strokeWidth="7.5" fill="none" />

        {/* Railway track subtle line */}
        <path d="M358,-10 L352,270" stroke="#9b9588" strokeWidth="3" strokeDasharray="6 4" fill="none" />

        {/* Street labels */}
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

        {/* 27m Geofence Circle */}
        <circle
          cx="195"
          cy="128"
          r="46"
          fill="rgba(33, 150, 243, 0.26)"
          stroke="#2196F3"
          strokeWidth="2.5"
        />

        {/* Blue GPS Home Pin with White Ring */}
        <circle cx="195" cy="128" r="9" fill="#2196F3" stroke="#ffffff" strokeWidth="3" />
      </svg>

      {/* OSM Attribution */}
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
          <CarvedWoodCard>
            <div className="row-between" style={{ marginBottom: 10 }}>
              <div className="row-start">
                <span style={{ width: 20, height: 20, color: "var(--gold-highlight)", display: "inline-flex" }}>
                  {Icons.badge}
                </span>
                <EtchedGoldText size={16}>Home Exit Mini-Map</EtchedGoldText>
              </div>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: "var(--gold-highlight)",
                  background: "rgba(199, 150, 69, 0.2)",
                  border: "1px solid var(--gold-primary)",
                  borderRadius: 4,
                  padding: "2px 6px"
                }}
              >
                300m View
              </span>
            </div>

            <ChennaiNeighborhoodMap />

            <div
              style={{
                marginTop: 9,
                fontSize: 12,
                fontWeight: 600,
                color: "var(--gold-highlight)"
              }}
            >
              📍 Home pinned: Home (13.0531, 80.2281)
            </div>
          </CarvedWoodCard>

          {/* B. Alert Exit Radius Card */}
          <CarvedWoodCard>
            <div className="row-between" style={{ marginBottom: 10 }}>
              <EtchedGoldText size={16}>Alert Exit Radius</EtchedGoldText>
              <span style={{ fontSize: 18, fontWeight: 700, color: "var(--gold-highlight)" }}>
                27 m
              </span>
            </div>

            {/* Static Slider Bar */}
            <div style={{ position: "relative", height: 22, display: "flex", alignItems: "center" }}>
              <div
                style={{
                  width: "100%",
                  height: 5,
                  borderRadius: 999,
                  background: "rgba(199, 150, 69, 0.28)"
                }}
              >
                <div
                  style={{
                    width: `${sliderPercent}%`,
                    height: "100%",
                    borderRadius: 999,
                    background: "var(--gold-primary)"
                  }}
                />
              </div>
              <div
                style={{
                  position: "absolute",
                  left: `calc(${sliderPercent}% - 9px)`,
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  background: "var(--gold-highlight)",
                  border: "2px solid #1a0c06"
                }}
              />
            </div>

            <div className="row-between" style={{ marginTop: 4 }}>
              <span style={{ fontSize: 11, color: "rgba(245, 239, 230, 0.7)" }}>
                15m (Terrace / Gate)
              </span>
              <span style={{ fontSize: 11, color: "rgba(245, 239, 230, 0.7)" }}>
                200m (Neighborhood)
              </span>
            </div>
          </CarvedWoodCard>

          {/* C. Set Current Location as Home Card */}
          <CarvedWoodCard>
            <div className="wood-btn-gold" style={{ fontSize: 14 }}>
              <span style={{ width: 17, height: 17, display: "inline-flex" }}>{Icons.gps}</span>
              <span>Set Current Location as Home</span>
            </div>
          </CarvedWoodCard>

          {/* D. ID Card Exit Alert Toggle Card */}
          <CarvedWoodCard>
            <div className="row-between">
              <div style={{ flex: 1, paddingRight: 10 }}>
                <EtchedGoldText size={14}>ID Card Exit Alert</EtchedGoldText>
                <div style={{ fontSize: 11.5, color: "rgba(245, 239, 230, 0.72)", marginTop: 3, lineHeight: 1.4 }}>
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

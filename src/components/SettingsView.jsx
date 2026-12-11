import { useState } from "react";
import { LATEST_APK_URL, PRIVACY_POLICY_URL, isAdminUser } from "../config";
import { STATIONS } from "../data/trains";
import { CarvedWoodCard, EtchedGoldText } from "./WoodTheme";
import { Icons } from "./Icons";

export default function SettingsView({
  email,
  themeId = "doomsday",
  onSelectTheme,
  studentName,
  settings,
  onSaveSettings,
  onLogout,
  anchor,
  adminKey,
  setAdminKey,
  stats,
  statsErr,
  onFetchStats,
  onSetAnchor
}) {
  const isAdmin = isAdminUser(email);
  const [stationCode, setStationCode] = useState(settings.boardingStation || "MKK");
  const [walkBuffer, setWalkBuffer] = useState(String(settings.walkBufferMins ?? 20));
  const [morningPrep, setMorningPrep] = useState(String(settings.morningPrepMins ?? 45));
  const [savedMsg, setSavedMsg] = useState("");
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [anchorDate, setAnchorDate] = useState(anchor?.anchorDate || "");
  const [anchorDO, setAnchorDO] = useState(anchor?.anchorDayOrder ? String(anchor.anchorDayOrder) : "1");
  const [anchorMsg, setAnchorMsg] = useState("");

  function handleSaveCommute(e) {
    e.preventDefault();
    const wb = Math.max(0, parseInt(walkBuffer, 10) || 20);
    const mp = Math.max(0, parseInt(morningPrep, 10) || 45);
    onSaveSettings({
      ...settings,
      boardingStation: stationCode,
      walkBufferMins: wb,
      morningPrepMins: mp
    });
    setSavedMsg("Commute settings saved!");
    setTimeout(() => setSavedMsg(""), 2500);
  }

  async function handleAdminAnchor(reset = false) {
    setAnchorMsg("");
    try {
      await onSetAnchor(reset ? null : anchorDate, reset ? -1 : Number(anchorDO));
      setAnchorMsg(reset ? "Anchor reset to Auto Calendar." : "Global Day Order anchor updated.");
    } catch (err) {
      setAnchorMsg(err.message || "Failed to update anchor.");
    }
  }

  return (
    <div className="page-stack">
      {/* A. Account Card */}
      <CarvedWoodCard>
        <div className="row-between">
          <div style={{ minWidth: 0 }}>
            <EtchedGoldText size={16}>{studentName || "Student Account"}</EtchedGoldText>
            <div
              className="muted-text"
              style={{
                marginTop: 2,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis"
              }}
            >
              {email}
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            style={{
              background: "#5c1d1d",
              border: "1px solid var(--gold-primary)",
              color: "var(--gold-highlight)",
              borderRadius: 10,
              padding: "8px 14px",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              flexShrink: 0
            }}
          >
            Log Out
          </button>
        </div>
      </CarvedWoodCard>

      {/* B. Commute Settings */}
      <CarvedWoodCard>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div>
            <div style={{ fontFamily: "Cinzel, serif", fontSize: 15, fontWeight: 800, color: "var(--gold-highlight)", letterSpacing: "0.04em" }}>
              DOOMSDAY THEME
            </div>
            <div style={{ fontSize: 12, color: "var(--muted-cream)", marginTop: 4 }}>
              {themeId === "doomsday" ? "Emerald arcane mode enabled" : "Using Classic Wood & Gold"}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectTheme && onSelectTheme(themeId === "doomsday" ? "classic" : "doomsday")}
            style={{
              padding: "8px 14px",
              borderRadius: 10,
              border: "1px solid var(--gold-primary)",
              background: themeId === "doomsday" ? "var(--gold-primary)" : "transparent",
              color: themeId === "doomsday" ? "var(--btn-dark-text)" : "var(--gold-highlight)",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer"
            }}
          >
            {themeId === "doomsday" ? "Disable" : "Enable"}
          </button>
        </div>
      </CarvedWoodCard>

      <CarvedWoodCard>
        <div className="row-start" style={{ marginBottom: 12 }}>
          <span style={{ width: 20, height: 20, color: "var(--gold-highlight)", display: "inline-flex" }}>
            {Icons.subway}
          </span>
          <EtchedGoldText size={16}>Commute Settings</EtchedGoldText>
        </div>

        <form onSubmit={handleSaveCommute} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div>
            <label className="muted-text" style={{ display: "block", marginBottom: 5 }}>
              Boarding Station
            </label>
            <select
              className="wood-select"
              value={stationCode}
              onChange={e => setStationCode(e.target.value)}
            >
              {STATIONS.map(s => (
                <option key={s.code} value={s.code} style={{ background: "#1e1109", color: "#f5efe6" }}>
                  {s.name} ({s.code}) — {s.minutesToPoti}m to POTI
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <div>
              <label className="muted-text" style={{ display: "block", marginBottom: 5 }}>
                Walk + Buffer (m)
              </label>
              <input
                className="wood-input"
                type="number"
                min="0"
                max="180"
                value={walkBuffer}
                onChange={e => setWalkBuffer(e.target.value)}
              />
            </div>

            <div>
              <label className="muted-text" style={{ display: "block", marginBottom: 5 }}>
                Morning Prep (m)
              </label>
              <input
                className="wood-input"
                type="number"
                min="0"
                max="240"
                value={morningPrep}
                onChange={e => setMorningPrep(e.target.value)}
              />
            </div>
          </div>

          {savedMsg && (
            <div style={{ fontSize: 12, color: "#4ade80", fontWeight: 600 }}>{savedMsg}</div>
          )}

          <button type="submit" className="wood-btn-gold">
            Save Commute Settings
          </button>
        </form>
      </CarvedWoodCard>

      {/* C. Get the Android App */}
      <CarvedWoodCard>
        <div className="row-start" style={{ marginBottom: 8 }}>
          <span style={{ width: 18, height: 18, color: "var(--gold-highlight)", display: "inline-flex" }}>
            {Icons.download}
          </span>
          <EtchedGoldText size={16}>Get the Android App</EtchedGoldText>
        </div>
        <div className="muted-text" style={{ lineHeight: 1.45, marginBottom: 12 }}>
          Unlock Morning Wake-Up Alarms, RailOne Station Boundary Alerts, WhatsApp Prof Feed capture, and ID Card Exit Guard.
        </div>
        <a
          href={LATEST_APK_URL}
          target="_blank"
          rel="noopener noreferrer"
          download
          className="wood-btn-gold"
        >
          <span style={{ width: 15, height: 15, display: "inline-flex" }}>{Icons.download}</span>
          <span>Download Android APK</span>
        </a>
      </CarvedWoodCard>

      {/* D. Admin Controls (Hidden for everyone except rr1953@srmist.edu.in) */}
      {isAdmin && (
        <CarvedWoodCard>
          <div className="row-between" style={{ marginBottom: 10 }}>
            <EtchedGoldText size={16}>Admin Controls</EtchedGoldText>
            <span className="ktr-badge">ADMIN</span>
          </div>

          <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
            <input
              className="wood-input"
              type="password"
              placeholder="Enter ADMIN_SECRET"
              value={adminKey}
              onChange={e => setAdminKey(e.target.value)}
            />
            <button
              type="button"
              className="wood-btn-gold wood-btn-sm"
              style={{ flexShrink: 0 }}
              onClick={onFetchStats}
            >
              Load Stats
            </button>
          </div>

          {statsErr && <div className="error-text" style={{ marginBottom: 8 }}>{statsErr}</div>}

          {stats && (
            <div style={{ marginBottom: 14 }}>
              <div className="stats-strip">
                <div>
                  <EtchedGoldText size={16}>{stats.totalUsers ?? "—"}</EtchedGoldText>
                  <div style={{ fontSize: 11, color: "#9e8b76", marginTop: 2 }}>Installs</div>
                </div>
                <div>
                  <span style={{ fontSize: 16, fontWeight: 700, color: "#4ade80" }}>
                    {stats.dailyActive ?? "—"}
                  </span>
                  <div style={{ fontSize: 11, color: "#9e8b76", marginTop: 2 }}>24h Active</div>
                </div>
                <div>
                  <EtchedGoldText size={16}>{stats.weeklyActive ?? "—"}</EtchedGoldText>
                  <div style={{ fontSize: 11, color: "#9e8b76", marginTop: 2 }}>7d Active</div>
                </div>
              </div>
              <div className="muted-text" style={{ textAlign: "center", marginTop: 6 }}>
                Web: {stats.webUsers ?? 0} • Android APK: {stats.apkUsers ?? 0}
              </div>
            </div>
          )}

          <div style={{ borderTop: "1px solid rgba(199, 150, 69, 0.22)", paddingTop: 12 }}>
            <EtchedGoldText size={14}>Global Day Order Anchor</EtchedGoldText>
            <div className="muted-text" style={{ marginTop: 3, marginBottom: 8 }}>
              {anchor?.anchorDate && anchor?.anchorDayOrder
                ? `Anchored: ${anchor.anchorDate} as Day Order ${anchor.anchorDayOrder}`
                : "Auto Calendar (No anchor active)"}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 8 }}>
              <input
                type="date"
                className="wood-input"
                value={anchorDate}
                onChange={e => setAnchorDate(e.target.value)}
              />
              <select
                className="wood-select"
                value={anchorDO}
                onChange={e => setAnchorDO(e.target.value)}
              >
                {[1, 2, 3, 4, 5].map(d => (
                  <option key={d} value={d} style={{ background: "#1e1109" }}>
                    Day Order {d}
                  </option>
                ))}
                <option value="0" style={{ background: "#1e1109" }}>
                  Holiday (0)
                </option>
              </select>
            </div>
            {anchorMsg && <div style={{ fontSize: 12, color: "var(--gold-highlight)", marginBottom: 8 }}>{anchorMsg}</div>}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <button type="button" className="wood-btn-gold wood-btn-sm" onClick={() => handleAdminAnchor(false)}>
                Set Anchor
              </button>
              <button type="button" className="wood-btn-outline wood-btn-sm" onClick={() => handleAdminAnchor(true)}>
                Auto
              </button>
            </div>
          </div>
        </CarvedWoodCard>
      )}

      {/* E. Footer / About & Privacy Policy */}
      <CarvedWoodCard>
        <div className="row-between" style={{ marginBottom: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: "rgba(245, 239, 230, 0.8)" }}>
            SRMCommute Web (KTR)
          </span>
          <a
            href={PRIVACY_POLICY_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: "var(--gold-highlight)",
              textDecoration: "none"
            }}
          >
            Privacy Policy
          </a>
        </div>

        <button
          type="button"
          onClick={() => setShowDisclaimer(v => !v)}
          style={{
            width: "100%",
            background: "transparent",
            border: "none",
            padding: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            color: "rgba(232, 196, 118, 0.72)",
            fontSize: 11.5,
            cursor: "pointer"
          }}
        >
          <span>Disclaimer &amp; Legal Notice</span>
          <span style={{ width: 14, height: 14, display: "inline-flex" }}>
            {showDisclaimer ? Icons.chevronUp : Icons.chevronDown}
          </span>
        </button>

        {showDisclaimer && (
          <div style={{ marginTop: 6, fontSize: 11, lineHeight: 1.45, color: "rgba(245, 239, 230, 0.75)" }}>
            SRMCommute is an independent, student-built companion app for SRM IST KTR commuters. Not officially affiliated with SRM IST, Southern Railway, CRIS, or RailOne.
          </div>
        )}
      </CarvedWoodCard>
    </div>
  );
}

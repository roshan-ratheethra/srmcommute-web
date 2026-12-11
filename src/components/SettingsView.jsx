import { useState } from "react";
import { LATEST_APK_URL, PRIVACY_POLICY_URL, isAdminUser } from "../config";
import { STATIONS } from "../data/trains";
import { useTheme } from "../themes/ThemeContext";
import { CarvedWoodCard, EtchedGoldText } from "./WoodTheme";
import { Icons } from "./Icons";

export default function SettingsView({
  email,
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
  const { isDoomsday, setThemeId } = useTheme();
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
            className="settings-logout-btn"
          >
            Log Out
          </button>
        </div>
      </CarvedWoodCard>

      {/* B. Theme Switcher (Doomsday 3D vs Classic Wood — stored in localStorage "srm_theme") */}
      <CarvedWoodCard>
        <div className="row-between" style={{ gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <EtchedGoldText size={16}>Doomsday Theme</EtchedGoldText>
            <div className="muted-text" style={{ marginTop: 3, lineHeight: 1.4 }}>
              {isDoomsday
                ? "Forged Titanium & Arcane Emerald 3D WebGL experience active."
                : "Classic Mahogany Wood & Brass theme active."}
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isDoomsday}
            aria-label="Toggle Doomsday Theme"
            className={`wood-switch theme-toggle-switch ${isDoomsday ? "on" : ""}`}
            onClick={() => setThemeId(isDoomsday ? "classic" : "doomsday")}
          >
            <span className="wood-switch-thumb" />
          </button>
        </div>

        <div className="theme-mode-pills">
          <button
            type="button"
            className={`theme-choice-btn ${isDoomsday ? "active" : ""}`}
            onClick={() => setThemeId("doomsday")}
          >
            Doomsday 3D
          </button>
          <button
            type="button"
            className={`theme-choice-btn ${!isDoomsday ? "active" : ""}`}
            onClick={() => setThemeId("classic")}
          >
            Classic Wood
          </button>
        </div>
      </CarvedWoodCard>

      {/* C. Commute Settings */}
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
                <option key={s.code} value={s.code}>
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
                className="wood-input tabular-data"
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
                className="wood-input tabular-data"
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

      {/* D. Get the Android App */}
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

      {/* E. Admin Controls (Hidden for everyone except rr1953@srmist.edu.in) */}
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
                  <EtchedGoldText size={16} className="tabular-data">
                    {stats.totalUsers ?? "—"}
                  </EtchedGoldText>
                  <div className="stats-strip-label">Installs</div>
                </div>
                <div>
                  <span className="tabular-data" style={{ fontSize: 16, fontWeight: 700, color: "#4ade80" }}>
                    {stats.dailyActive ?? "—"}
                  </span>
                  <div className="stats-strip-label">24h Active</div>
                </div>
                <div>
                  <EtchedGoldText size={16} className="tabular-data">
                    {stats.weeklyActive ?? "—"}
                  </EtchedGoldText>
                  <div className="stats-strip-label">7d Active</div>
                </div>
              </div>
              <div className="muted-text tabular-data" style={{ textAlign: "center", marginTop: 6 }}>
                Web: {stats.webUsers ?? 0} • Android APK: {stats.apkUsers ?? 0}
              </div>
            </div>
          )}

          <div className="settings-admin-divider">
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
                  <option key={d} value={d}>
                    Day Order {d}
                  </option>
                ))}
                <option value="0">Holiday (0)</option>
              </select>
            </div>
            {anchorMsg && <div className="settings-anchor-msg">{anchorMsg}</div>}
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

      {/* F. Footer / About & Privacy Policy */}
      <CarvedWoodCard>
        <div className="row-between" style={{ marginBottom: 8 }}>
          <span className="settings-footer-title">SRMCommute Web (KTR)</span>
          <a
            href={PRIVACY_POLICY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="settings-privacy-link"
          >
            Privacy Policy
          </a>
        </div>

        <button
          type="button"
          className="settings-disclaimer-btn"
          onClick={() => setShowDisclaimer(v => !v)}
        >
          <span>Disclaimer &amp; Legal Notice</span>
          <span style={{ width: 14, height: 14, display: "inline-flex" }}>
            {showDisclaimer ? Icons.chevronUp : Icons.chevronDown}
          </span>
        </button>

        {showDisclaimer && (
          <div className="settings-disclaimer-body">
            SRMCommute is an independent, student-built companion app for SRM IST KTR commuters. Not officially affiliated with SRM IST, Southern Railway, CRIS, or RailOne.
          </div>
        )}
      </CarvedWoodCard>
    </div>
  );
}

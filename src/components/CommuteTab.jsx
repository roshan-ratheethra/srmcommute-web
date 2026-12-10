import { useState } from "react";
import { api } from "../api";
import { LATEST_APK_URL } from "../config";
import {
  buildRouteTimings,
  findStation,
  findTrainSpec,
  formatHHMM,
  formatTime12Lower,
  getCommutePlan
} from "../data/trains";
import {
  AnalogClockFace,
  AppOnlyLockOverlay,
  CarvedWoodCard,
  EtchedGoldText
} from "./WoodTheme";
import { Icons } from "./Icons";

const CLASS_TIME_OPTIONS = [
  { label: "08:00 Class", mins: 480 },
  { label: "08:50 Class", mins: 530 },
  { label: "09:45 Class", mins: 585 },
  { label: "10:40 Class", mins: 640 },
  { label: "12:30 Class", mins: 750 },
  { label: "13:25 Class", mins: 805 },
  { label: "14:20 Class", mins: 860 }
];

export default function CommuteTab({
  studentName,
  settings,
  firstClassMin,
  hasResolvedClass,
  isTargetHoliday,
  holidayReason,
  targetDayOrder
}) {
  const [manualClassMin, setManualClassMin] = useState(480);
  const [timelineExpanded, setTimelineExpanded] = useState(false);
  const [liveMap, setLiveMap] = useState({});
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const activeClassMin = hasResolvedClass ? firstClassMin : manualClassMin;
  const station = findStation(settings.boardingStation);
  const plan = getCommutePlan(
    station.code,
    activeClassMin,
    Number(settings.walkBufferMins) || 20,
    Number(settings.morningPrepMins) || 45,
    Number(settings.timingOffsetMins) || 0
  );

  const target = plan.targetTrain;
  const backup = plan.backupTrain;
  const targetSpec = target ? findTrainSpec(target.trainNumber) : null;
  const liveInfo = target ? liveMap[target.trainNumber] : null;

  const delay = liveInfo?.delayMinutes ?? 0;
  const platform = liveInfo?.platform || "3";
  const currentStation = liveInfo?.currentStationCode || "";
  const updatedAgoText = liveInfo?.updatedAt
    ? (() => {
        const mins = Math.max(0, Math.floor((nowMs - liveInfo.updatedAt) / 60000));
        return mins === 0 ? "Updated just now" : `Updated ${mins}m ago`;
      })()
    : "Updated just now";

  const wakeHour = plan.wakeUpMin != null ? Math.floor(plan.wakeUpMin / 60) : 8;
  const wakeMin = plan.wakeUpMin != null ? plan.wakeUpMin % 60 : 43;
  const wakeStr = plan.wakeUpMin != null ? formatTime12Lower(plan.wakeUpMin) : "08:43 am";

  async function handleCheckLiveDelay() {
    if (!target || liveLoading) return;
    setLiveLoading(true);
    setLiveError("");
    try {
      const res = await api.getLiveTrainDelay(target.trainNumber, station.code);
      if (res?.success) {
        const ts = Date.now();
        setNowMs(ts);
        setLiveMap(prev => ({
          ...prev,
          [target.trainNumber]: {
            delayMinutes: Math.max(0, Number(res.delayMinutes || 0)),
            currentStatus: res.currentStatus || "",
            currentStationCode: res.currentStationCode || "",
            platform: res.platform || "3",
            updatedAt: ts
          }
        }));
      } else {
        setLiveError("Live tracking unavailable — showing scheduled EMU");
      }
    } catch {
      setLiveError("Live tracking unavailable — showing scheduled EMU");
    } finally {
      setLiveLoading(false);
    }
  }

  function handleOpenWhereIsMyTrain() {
    window.open(
      "https://play.google.com/store/apps/details?id=com.whereismytrain.android",
      "_blank",
      "noopener,noreferrer"
    );
  }

  const routeTimings = targetSpec
    ? buildRouteTimings(targetSpec, Number(settings.timingOffsetMins) || 0, delay)
    : [];

  return (
    <div className="page-stack">
      {/* Welcome Greeting */}
      <div style={{ paddingTop: 2 }}>
        <EtchedGoldText size={19}>Welcome, {studentName}</EtchedGoldText>
      </div>

      {/* 1. RailOne & Season Pass Card (LOCKED) */}
      <AppOnlyLockOverlay
        variant="card"
        title="RailOne & Season Pass"
        badge="App Only"
        description="Book tickets before the station lock zone, open RailOne in 1 tap, and scan passes to track days left."
        buttonText="Download APK"
        apkUrl={LATEST_APK_URL}
      >
        <CarvedWoodCard>
          <div className="row-between" style={{ marginBottom: 12 }}>
            <div className="row-start" style={{ minWidth: 0 }}>
              <span style={{ width: 20, height: 20, color: "var(--gold-highlight)", display: "inline-flex", flexShrink: 0 }}>
                {Icons.ticket}
              </span>
              <div>
                <EtchedGoldText size={16}>RailOne &amp; Season Pass</EtchedGoldText>
                <div className="muted-text" style={{ marginTop: 1 }}>Monthly • 16d left</div>
              </div>
            </div>
            <div className="row-start" style={{ gap: 6 }}>
              <div className="wood-switch on">
                <div className="wood-switch-thumb" />
              </div>
              <span style={{ width: 20, height: 20, color: "var(--gold-highlight)", display: "inline-flex" }}>
                {Icons.chevronDown}
              </span>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <div className="wood-btn-gold" style={{ padding: "9px 8px", fontSize: 12 }}>
              <span>Open RailOne</span>
              <span style={{ width: 13, height: 13, display: "inline-flex" }}>{Icons.openInNew}</span>
            </div>
            <div className="wood-btn-outline" style={{ padding: "9px 8px", fontSize: 12 }}>
              <span style={{ width: 13, height: 13, display: "inline-flex" }}>{Icons.scan}</span>
              <span>Scan Pass</span>
            </div>
          </div>
        </CarvedWoodCard>
      </AppOnlyLockOverlay>

      {/* 2. Morning Wake-Up Alarm Card (LOCKED) */}
      <AppOnlyLockOverlay
        variant="card"
        title="Auto Morning Wake-Up Alarm"
        badge="App Only"
        description="Calculates wake-up time from your first in-person class and syncs it to your phone's Clock app nightly."
        buttonText="Download APK"
        apkUrl={LATEST_APK_URL}
      >
        <CarvedWoodCard>
          <div className="row-start" style={{ marginBottom: 12 }}>
            <span style={{ width: 20, height: 20, color: "var(--gold-highlight)", display: "inline-flex" }}>
              {Icons.alarm}
            </span>
            <EtchedGoldText size={18}>Morning Wake-Up Alarm</EtchedGoldText>
          </div>

          <div className="row-start" style={{ gap: 16, marginBottom: 16 }}>
            <AnalogClockFace hour={wakeHour} minute={wakeMin} size={60} />
            <div>
              <EtchedGoldText size={22}>{target ? wakeStr : "08:43 am"}</EtchedGoldText>
              <div
                style={{
                  fontSize: 13,
                  fontFamily: "Georgia, serif",
                  color: "rgba(245, 239, 230, 0.85)",
                  marginTop: 2
                }}
              >
                {target
                  ? `For ${formatHHMM(activeClassMin)} class • Train ${target.trainNumber} (${formatHHMM(target.depMin)})`
                  : "For 12:30 class • Train 40525 (09:48)"}
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <div className="wood-btn-gold" style={{ fontSize: 12.5 }}>Sync Clock App</div>
            <div className="wood-btn-outline" style={{ fontSize: 12.5 }}>Run Planner Now</div>
          </div>
        </CarvedWoodCard>
      </AppOnlyLockOverlay>

      {/* 3. Train to Potheri (POTI) Card (FULLY WORKING) */}
      <CarvedWoodCard>
        <div className="row-between" style={{ marginBottom: 10 }}>
          <div className="row-start">
            <span style={{ width: 20, height: 20, color: "var(--gold-highlight)", display: "inline-flex" }}>
              {Icons.subway}
            </span>
            <EtchedGoldText size={18}>Train to Potheri (POTI)</EtchedGoldText>
          </div>

          {!hasResolvedClass ? (
            <select
              aria-label="Class start time"
              value={manualClassMin}
              onChange={e => setManualClassMin(Number(e.target.value))}
              style={{
                background: "rgba(199, 150, 69, 0.2)",
                border: "1px solid var(--gold-primary)",
                color: "var(--gold-highlight)",
                borderRadius: 8,
                padding: "4px 8px",
                fontSize: 11,
                fontWeight: 700,
                outline: "none"
              }}
            >
              {CLASS_TIME_OPTIONS.map(opt => (
                <option key={opt.mins} value={opt.mins} style={{ background: "#1e1109", color: "#f5efe6" }}>
                  {opt.label}
                </option>
              ))}
            </select>
          ) : (
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                color: "var(--gold-highlight)",
                background: "rgba(199, 150, 69, 0.16)",
                border: "1px solid rgba(199, 150, 69, 0.45)",
                borderRadius: 8,
                padding: "3px 8px",
                whiteSpace: "nowrap"
              }}
            >
              {targetDayOrder ? `Day ${targetDayOrder} • ` : ""}{formatHHMM(activeClassMin)} Class
            </span>
          )}
        </div>

        {isTargetHoliday && !hasResolvedClass && (
          <div
            style={{
              fontSize: 11.5,
              color: "#e8c476",
              background: "rgba(199, 150, 69, 0.12)",
              border: "1px solid rgba(199, 150, 69, 0.3)",
              borderRadius: 8,
              padding: "6px 10px",
              marginBottom: 10
            }}
          >
            {holidayReason || "Holiday"} — previewing schedule for {formatHHMM(activeClassMin)} class
          </div>
        )}

        {target ? (
          <>
            <EtchedGoldText size={15}>
              Target Train: {target.trainNumber} - {target.trainName}
            </EtchedGoldText>

            <div
              style={{
                marginTop: 6,
                fontSize: 21,
                fontWeight: 800,
                lineHeight: 1.28,
                color: "var(--gold-highlight)",
                letterSpacing: "-0.2px"
              }}
            >
              {delay > 0
                ? `Dep ${station.code}: ${formatHHMM(target.depMin + delay)} (Sch ${formatHHMM(target.depMin)}) • Arr POTI: ${formatHHMM(target.arrMin + delay)}`
                : `Dep ${station.code}: ${formatHHMM(target.depMin)} • Arr POTI: ${formatHHMM(target.arrMin)}`}
            </div>

            <div className="row-start" style={{ marginTop: 10, gap: 10 }}>
              <span className={`status-badge ${delay > 0 ? "status-late" : "status-ontime"}`}>
                {delay > 0 ? `+${delay}m Late` : liveInfo?.currentStatus || "On Time"}
              </span>
              <span style={{ fontSize: 13, fontWeight: 500, color: "rgba(245, 239, 230, 0.85)" }}>
                Platform: {platform}
              </span>
            </div>

            <div style={{ marginTop: 5, fontSize: 12, color: "rgba(245, 239, 230, 0.56)" }}>
              {currentStation ? `Live: ${currentStation} • ${updatedAgoText}` : updatedAgoText}
            </div>

            {liveError && (
              <div style={{ marginTop: 4, fontSize: 11.5, color: "#fca5a5" }}>
                {liveError}
              </div>
            )}

            {backup && (
              <div
                style={{
                  marginTop: 10,
                  fontSize: 14.5,
                  fontWeight: 700,
                  color: "rgba(245, 239, 230, 0.92)",
                  lineHeight: 1.38
                }}
              >
                Backup (Closest to Class): {backup.trainNumber} • Dep {station.code}:{" "}
                {formatHHMM(backup.depMin)} • Arr POTI: {formatHHMM(backup.arrMin)}
              </div>
            )}

            {/* Expandable MSB -> POTI Station Timings */}
            {targetSpec && (
              <div style={{ marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setTimelineExpanded(v => !v)}
                  style={{
                    width: "100%",
                    background: "transparent",
                    border: "none",
                    padding: "6px 0",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    color: "var(--gold-highlight)",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer"
                  }}
                >
                  <span>View All Station Timings (MSB → POTI)</span>
                  <span style={{ width: 18, height: 18, display: "inline-flex" }}>
                    {timelineExpanded ? Icons.chevronUp : Icons.chevronDown}
                  </span>
                </button>

                {timelineExpanded && (
                  <div
                    style={{
                      marginTop: 6,
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                      maxHeight: 290,
                      overflowY: "auto",
                      paddingRight: 2
                    }}
                  >
                    {routeTimings.map(rt => {
                      const isBoarding = rt.stationCode === station.code;
                      const isPoti = rt.stationCode === "POTI";
                      const isHighlighted = isBoarding || isPoti;
                      const timeDisplay =
                        delay > 0
                          ? `${formatHHMM(rt.adjustedMin)} (Sched ${formatHHMM(rt.scheduledMin)})`
                          : formatHHMM(rt.scheduledMin);

                      return (
                        <div
                          key={rt.stationCode}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "5px 9px",
                            borderRadius: 8,
                            background: isHighlighted ? "rgba(199, 150, 69, 0.24)" : "rgba(0, 0, 0, 0.22)",
                            border: isHighlighted
                              ? "1px solid var(--gold-primary)"
                              : "1px solid rgba(255, 255, 255, 0.05)",
                            fontSize: 12
                          }}
                        >
                          <span
                            style={{
                              fontWeight: isHighlighted ? 700 : 400,
                              color: isHighlighted ? "var(--gold-highlight)" : "var(--steam-smoke)"
                            }}
                          >
                            {rt.stationName} ({rt.stationCode})
                          </span>
                          <span
                            style={{
                              fontWeight: isHighlighted ? 700 : 500,
                              color: isHighlighted ? "var(--gold-highlight)" : "rgba(245, 239, 230, 0.65)"
                            }}
                          >
                            {timeDisplay}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 14 }}>
              <button
                type="button"
                className="wood-btn-outline"
                onClick={handleCheckLiveDelay}
                disabled={liveLoading}
                style={{ fontSize: 12.5 }}
              >
                {liveLoading ? "Checking..." : "Check Live Delay"}
              </button>

              <button
                type="button"
                className="wood-btn-gold"
                onClick={handleOpenWhereIsMyTrain}
                style={{ fontSize: 12 }}
              >
                <span>Where Is My Train</span>
                <span style={{ width: 13, height: 13, display: "inline-flex" }}>{Icons.openInNew}</span>
              </button>
            </div>
          </>
        ) : (
          <div style={{ fontSize: 13.5, color: "rgba(245, 239, 230, 0.8)" }}>
            {plan.noTrainReason || "No EMU service matches this arrival window."}
          </div>
        )}
      </CarvedWoodCard>
    </div>
  );
}

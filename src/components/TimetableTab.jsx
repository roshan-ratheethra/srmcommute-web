import { useState } from "react";
import { isAdminUser } from "../config";
import { formatHHMM } from "../data/trains";
import { useTheme } from "../themes/ThemeContext";
import { CarvedWoodCard, EtchedGoldText } from "./WoodTheme";
import { Icons } from "./Icons";

const DEV_DATE_PRESETS = [
  { label: "Nov 9 (Deepavali)", iso: "2026-11-09" },
  { label: "Dec 3 (DO 1)", iso: "2026-12-03" },
  { label: "Dec 7 (Last Working Day)", iso: "2026-12-07" },
  { label: "Dec 11 (Post-LWD Holiday)", iso: "2026-12-11" },
  { label: "Jan 7, 2027 (EVEN DO 1)", iso: "2027-01-07" }
];

function parseTimeRangeMins(timeStr) {
  if (!timeStr) return { startMin: null, endMin: null };
  const parts = String(timeStr).split("-");
  const parsePart = p => {
    const [h, m] = String(p || "").trim().split(":").map(Number);
    return Number.isNaN(h) || Number.isNaN(m) ? null : h * 60 + m;
  };
  const startMin = parsePart(parts[0]);
  const endMin = parts[1] ? parsePart(parts[1]) : startMin != null ? startMin + 50 : null;
  return { startMin, endMin };
}

function cleanText(str) {
  return String(str || "").replace(/\\-/g, "-").trim();
}

export default function TimetableTab({
  email,
  timetable,
  selectedDay,
  activeDayOrder,
  isTargetTomorrow,
  onSelectDay,
  devOverrideDate,
  onSetDevOverrideDate,
  onResetDevOverrideDate
}) {
  const { isDoomsday } = useTheme();
  const isAdmin = isAdminUser(email);
  const [showDevModal, setShowDevModal] = useState(false);
  const [nowMin] = useState(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  const dayClasses = timetable
    .filter(item => String(item.dayOrder || "").toLowerCase() === `day ${selectedDay}`)
    .map(item => {
      const { startMin, endMin } = parseTimeRangeMins(item.time);
      const roomNo = cleanText(item.course?.roomNo || "");
      const title = cleanText(item.course?.courseTitle || item.course?.courseCode || "");
      const code = cleanText(item.course?.courseCode || "");
      const faculty = cleanText(item.course?.facultyName || "").replace(/\s*\(\d+\)/g, "").trim();
      const slot = cleanText(item.slot || "");
      return {
        raw: item,
        startMin: startMin ?? 480,
        endMin: endMin ?? 530,
        roomNo,
        title,
        code,
        faculty,
        slot
      };
    })
    .sort((a, b) => a.startMin - b.startMin);

  const firstSlot = dayClasses[0] || null;
  const lastSlot = dayClasses[dayClasses.length - 1] || null;
  const startsStr = firstSlot ? formatHHMM(firstSlot.startMin) : "--:--";
  const finishesStr = lastSlot ? formatHHMM(lastSlot.endMin) : "--:--";

  const effectiveActiveDO = activeDayOrder >= 1 && activeDayOrder <= 5 ? activeDayOrder : 1;
  const nextDayOrder = (effectiveActiveDO % 5) + 1;

  const nextUpcomingIdx =
    selectedDay === effectiveActiveDO
      ? dayClasses.findIndex(c => c.endMin > nowMin)
      : -1;

  const formattedDevDate = devOverrideDate
    ? new Date(`${devOverrideDate}T12:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
      })
    : "Real Today";

  return (
    <div className="page-stack">
      {/* Admin-Only Dev Date Switcher Bar */}
      {isAdmin && (
        <div className="dev-date-bar">
          <div className="row-start" style={{ gap: 7, minWidth: 0 }}>
            <span style={{ width: 16, height: 16, color: "var(--gold-highlight)", display: "inline-flex" }}>
              {Icons.clock}
            </span>
            <span className="dev-date-label">Dev Date:</span>
            <span className="dev-date-val">{formattedDevDate}</span>
          </div>

          <div className="row-start" style={{ gap: 6 }}>
            {devOverrideDate && (
              <button
                type="button"
                onClick={onResetDevOverrideDate}
                className="dev-reset-btn"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowDevModal(true)}
              className="dev-switch-btn"
            >
              Switch
            </button>
          </div>
        </div>
      )}

      {/* 1. Day X Schedule Summary Card (Forged Titanium Crest with Diagonal Sheen in Doomsday) */}
      <CarvedWoodCard className={isDoomsday ? "doom-day-crest-card" : ""}>
        {isDoomsday && <span className="doom-crest-sheen" aria-hidden="true" />}
        <div className="row-between" style={{ marginBottom: 14 }}>
          <div className="row-start" style={{ gap: 10 }}>
            <div className="tt-crest-icon">
              <span style={{ width: 20, height: 20, display: "inline-flex" }}>{Icons.calendar}</span>
            </div>
            <div>
              <EtchedGoldText size={17}>Day {selectedDay} Schedule</EtchedGoldText>
              <div className="tt-crest-sub">
                {selectedDay === effectiveActiveDO ? "Your active campus day" : `Previewing Day Order ${selectedDay}`}
              </div>
            </div>
          </div>

          <span className="tt-target-tag">
            {isTargetTomorrow ? "TOMORROW" : "TODAY"}
          </span>
        </div>

        {/* 3-Column Recessed Stats Strip */}
        <div className="stats-strip" style={{ marginBottom: 14 }}>
          <div>
            <EtchedGoldText size={16} className="tabular-data">{dayClasses.length}</EtchedGoldText>
            <div className="stats-strip-label">Classes</div>
          </div>
          <div>
            <EtchedGoldText size={16} className="tabular-data">{startsStr}</EtchedGoldText>
            <div className="stats-strip-label">Starts</div>
          </div>
          <div>
            <EtchedGoldText size={16} className="tabular-data">{finishesStr}</EtchedGoldText>
            <div className="stats-strip-label">Finishes</div>
          </div>
        </div>

        {/* Day 1-5 Selector Pills */}
        <div className="day-order-row">
          {[1, 2, 3, 4, 5].map(d => {
            const isSelected = d === selectedDay;
            const isNextDay = d === nextDayOrder;
            return (
              <button
                key={d}
                type="button"
                className={`day-order-pill ${isSelected ? "active" : ""}`}
                onClick={() => onSelectDay(d)}
              >
                {isNextDay ? `${d} ★` : `${d}`}
              </button>
            );
          })}
        </div>
      </CarvedWoodCard>

      {/* 2. Section Header Row */}
      <div className="row-between" style={{ padding: "2px 4px" }}>
        <div className="row-start" style={{ gap: 6 }}>
          <span style={{ width: 17, height: 17, color: "var(--gold-highlight)", display: "inline-flex" }}>
            {Icons.clock}
          </span>
          <EtchedGoldText size={16}>Class timeline</EtchedGoldText>
        </div>
        <span className="tt-section-meta tabular-data">
          DAY {selectedDay} • {dayClasses.length} CLASSES
        </span>
      </div>

      {/* 3. Class Timeline Cards */}
      {dayClasses.length === 0 ? (
        <CarvedWoodCard>
          <div className="muted-text" style={{ fontSize: 13.5 }}>
            No classes scheduled for Day Order {selectedDay}.
          </div>
        </CarvedWoodCard>
      ) : (
        dayClasses.map((slot, idx) => {
          const isNext = idx === nextUpcomingIdx;
          const isActiveNow =
            isNext && !isTargetTomorrow && nowMin >= slot.startMin && nowMin <= slot.endMin;
          const isOnline =
            slot.roomNo.toLowerCase().includes("online") ||
            slot.title.toLowerCase().includes("online");
          const isLab =
            slot.slot.toUpperCase().includes("P") ||
            slot.title.toLowerCase().includes("lab");
          const typeLabel = isOnline ? "Online" : isLab ? "Practical" : "Theory";

          return (
            <CarvedWoodCard
              key={`${slot.startMin}-${slot.code}-${idx}`}
              className={isDoomsday && isNext ? "doom-active-class-card" : ""}
            >
              {isDoomsday && isNext && <span className="doom-plasma-edge-bar" aria-hidden="true" />}

              <div style={{ display: "flex", alignItems: "flex-start" }}>
                {/* Left Time Column */}
                <div style={{ width: 62, flexShrink: 0 }}>
                  <EtchedGoldText size={15} className="tabular-data">
                    {formatHHMM(slot.startMin)}
                  </EtchedGoldText>
                  <div className="tt-end-time tabular-data">
                    to {formatHHMM(slot.endMin)}
                  </div>
                </div>

                {/* Vertical Timeline Rail */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    padding: "4px 10px 0",
                    flexShrink: 0
                  }}
                >
                  <span className={`tt-rail-node ${isNext ? "active" : ""}`} />
                  <span className={`tt-rail-line ${isNext ? "active" : ""}`} />
                </div>

                {/* Right Content Column */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="row-between" style={{ alignItems: "flex-start" }}>
                    <div className="tt-course-title">{slot.title}</div>
                    {isNext && (
                      <span className={`tt-next-beacon ${isActiveNow ? "live" : ""}`}>
                        {isActiveNow ? "ACTIVE" : "NEXT"}
                      </span>
                    )}
                  </div>

                  <div className="tt-course-meta">
                    {slot.code}{slot.faculty ? ` • ${slot.faculty}` : ""}
                  </div>

                  <div className="row-start" style={{ marginTop: 8, flexWrap: "wrap", gap: 6 }}>
                    <span className="tt-type-chip">
                      <span style={{ width: 12, height: 12, display: "inline-flex" }}>
                        {isOnline ? Icons.computer : Icons.book}
                      </span>
                      <span>{typeLabel}</span>
                    </span>

                    {slot.roomNo && (
                      <span className="tt-room-chip">
                        <span style={{ width: 12, height: 12, display: "inline-flex" }}>{Icons.pin}</span>
                        <span>{slot.roomNo}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </CarvedWoodCard>
          );
        })
      )}

      {/* Admin Dev Date Switcher Modal */}
      {isAdmin && showDevModal && (
        <div className="wood-modal-backdrop" onClick={() => setShowDevModal(false)}>
          <div className="wood-modal-dialog" onClick={e => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 10 }}>
              <EtchedGoldText size={17}>Time-Travel Date Switcher (Dev)</EtchedGoldText>
              <button
                type="button"
                className="header-sq-btn"
                style={{ width: 32, height: 32 }}
                onClick={() => setShowDevModal(false)}
              >
                {Icons.close}
              </button>
            </div>

            <div className="dev-modal-status">
              Active Simulated Date: {devOverrideDate || "Real System Today"}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 12 }}>
              {DEV_DATE_PRESETS.map(p => (
                <button
                  key={p.iso}
                  type="button"
                  className="wood-btn-outline"
                  onClick={() => {
                    onSetDevOverrideDate(p.iso);
                    setShowDevModal(false);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <label className="muted-text" style={{ display: "block", marginBottom: 6 }}>
              Pick Custom Date
            </label>
            <input
              type="date"
              className="wood-input"
              value={devOverrideDate || ""}
              onChange={e => {
                if (e.target.value) {
                  onSetDevOverrideDate(e.target.value);
                  setShowDevModal(false);
                }
              }}
            />

            <button
              type="button"
              className="wood-btn-outline"
              style={{ marginTop: 10, borderColor: "#ef4444", color: "#fca5a5" }}
              onClick={() => {
                onResetDevOverrideDate();
                setShowDevModal(false);
              }}
            >
              Reset to Real Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

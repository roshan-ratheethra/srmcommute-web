import { useState } from "react";
import { isAdminUser } from "../config";
import { formatHHMM } from "../data/trains";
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
        <div
          style={{
            borderRadius: 14,
            background: "rgba(26, 13, 7, 0.88)",
            border: "1px solid rgba(199, 150, 69, 0.55)",
            padding: "10px 14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8
          }}
        >
          <div className="row-start" style={{ gap: 7, minWidth: 0 }}>
            <span style={{ width: 16, height: 16, color: "var(--gold-highlight)", display: "inline-flex" }}>
              {Icons.clock}
            </span>
            <span style={{ fontSize: 12, color: "var(--muted-gold)" }}>Dev Date:</span>
            <span
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: "var(--gold-highlight)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis"
              }}
            >
              {formattedDevDate}
            </span>
          </div>

          <div className="row-start" style={{ gap: 6 }}>
            {devOverrideDate && (
              <button
                type="button"
                onClick={onResetDevOverrideDate}
                style={{
                  background: "rgba(255, 255, 255, 0.1)",
                  border: "1px solid rgba(255, 255, 255, 0.2)",
                  color: "var(--steam-smoke)",
                  borderRadius: 8,
                  padding: "4px 8px",
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer"
                }}
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowDevModal(true)}
              style={{
                background: "var(--gold-primary)",
                border: "none",
                color: "#062117",
                borderRadius: 9,
                padding: "5px 11px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer"
              }}
            >
              Switch
            </button>
          </div>
        </div>
      )}

      {/* 1. Day X Schedule Summary Card */}
      <CarvedWoodCard>
        <div className="row-between" style={{ marginBottom: 14 }}>
          <div className="row-start" style={{ gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "var(--gold-primary)",
                color: "#062117",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0
              }}
            >
              <span style={{ width: 20, height: 20, display: "inline-flex" }}>{Icons.calendar}</span>
            </div>
            <div>
              <EtchedGoldText size={17}>Day {selectedDay} Schedule</EtchedGoldText>
              <div style={{ fontSize: 12, color: "rgba(245, 239, 230, 0.72)", marginTop: 1 }}>
                {selectedDay === effectiveActiveDO ? "Your active campus day" : `Previewing Day Order ${selectedDay}`}
              </div>
            </div>
          </div>

          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "var(--gold-highlight)",
              background: "rgba(199, 150, 69, 0.2)",
              border: "1px solid var(--gold-primary)",
              borderRadius: 10,
              padding: "5px 9px",
              whiteSpace: "nowrap"
            }}
          >
            {isTargetTomorrow ? "TOMORROW" : "TODAY"}
          </span>
        </div>

        {/* 3-Column Recessed Stats Strip */}
        <div className="stats-strip" style={{ marginBottom: 14 }}>
          <div>
            <EtchedGoldText size={16}>{dayClasses.length}</EtchedGoldText>
            <div style={{ fontSize: 11, color: "#9e8b76", marginTop: 2 }}>Classes</div>
          </div>
          <div>
            <EtchedGoldText size={16}>{startsStr}</EtchedGoldText>
            <div style={{ fontSize: 11, color: "#9e8b76", marginTop: 2 }}>Starts</div>
          </div>
          <div>
            <EtchedGoldText size={16}>{finishesStr}</EtchedGoldText>
            <div style={{ fontSize: 11, color: "#9e8b76", marginTop: 2 }}>Finishes</div>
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
        <span style={{ fontSize: 11, fontWeight: 700, color: "rgba(245, 239, 230, 0.58)" }}>
          DAY {selectedDay} • {dayClasses.length} CLASSES
        </span>
      </div>

      {/* 3. Class Timeline Cards */}
      {dayClasses.length === 0 ? (
        <CarvedWoodCard>
          <div style={{ fontSize: 13.5, color: "rgba(245, 239, 230, 0.65)" }}>
            No classes scheduled for Day Order {selectedDay}.
          </div>
        </CarvedWoodCard>
      ) : (
        dayClasses.map((slot, idx) => {
          const isNext = idx === nextUpcomingIdx;
          const isOnline =
            slot.roomNo.toLowerCase().includes("online") ||
            slot.title.toLowerCase().includes("online");
          const isLab =
            slot.slot.toUpperCase().includes("P") ||
            slot.title.toLowerCase().includes("lab");
          const typeLabel = isOnline ? "Online" : isLab ? "Practical" : "Theory";

          return (
            <CarvedWoodCard key={`${slot.startMin}-${slot.code}-${idx}`}>
              <div style={{ display: "flex", alignItems: "flex-start" }}>
                {/* Left Time Column */}
                <div style={{ width: 60, flexShrink: 0 }}>
                  <EtchedGoldText size={15}>{formatHHMM(slot.startMin)}</EtchedGoldText>
                  <div style={{ fontSize: 12, color: "rgba(245, 239, 230, 0.68)", marginTop: 2 }}>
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
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: "50%",
                      background: isNext ? "var(--gold-highlight)" : "rgba(255, 255, 255, 0.5)"
                    }}
                  />
                  <span
                    style={{
                      width: 1.5,
                      height: 48,
                      background: "rgba(255, 255, 255, 0.2)",
                      marginTop: 2
                    }}
                  />
                </div>

                {/* Right Content Column */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="row-between" style={{ alignItems: "flex-start" }}>
                    <div style={{ fontSize: 15.5, fontWeight: 700, color: "#ffffff", lineHeight: 1.28 }}>
                      {slot.title}
                    </div>
                    {isNext && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          background: "var(--gold-primary)",
                          color: "#062117",
                          borderRadius: 6,
                          padding: "2px 6px",
                          marginLeft: 6,
                          flexShrink: 0
                        }}
                      >
                        NEXT
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: 12, color: "rgba(245, 239, 230, 0.72)", marginTop: 3 }}>
                    {slot.code}{slot.faculty ? ` • ${slot.faculty}` : ""}
                  </div>

                  <div className="row-start" style={{ marginTop: 8, flexWrap: "wrap", gap: 6 }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        fontSize: 11,
                        fontWeight: 600,
                        color: "var(--gold-highlight)",
                        background: "rgba(199, 150, 69, 0.2)",
                        border: "1px solid rgba(199, 150, 69, 0.6)",
                        borderRadius: 8,
                        padding: "3px 8px"
                      }}
                    >
                      <span style={{ width: 12, height: 12, display: "inline-flex" }}>
                        {isOnline ? Icons.computer : Icons.book}
                      </span>
                      <span>{typeLabel}</span>
                    </span>

                    {slot.roomNo && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          fontSize: 11,
                          fontWeight: 500,
                          color: "rgba(245, 239, 230, 0.9)",
                          background: "rgba(255, 255, 255, 0.11)",
                          border: "1px solid rgba(255, 255, 255, 0.15)",
                          borderRadius: 8,
                          padding: "3px 8px"
                        }}
                      >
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

            <div style={{ fontSize: 12, color: "var(--gold-highlight)", marginBottom: 10 }}>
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

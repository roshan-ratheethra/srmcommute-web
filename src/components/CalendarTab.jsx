import { useState } from "react";
import { CarvedWoodCard, EtchedGoldText } from "./WoodTheme";
import { Icons } from "./Icons";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];
const DOW_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

function toIsoDate(y, mZero, d) {
  return `${y}-${String(mZero + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export default function CalendarTab({
  todayIso,
  calMonth,
  setCalMonth,
  selectedIso,
  setSelectedIso,
  getDayInfo,
  scheduledByDate,
  uniqueCourses,
  resolveExamSlot,
  onSelectDayOrder,
  onCreateScheduledItem,
  onToggleComplete,
  onDeleteScheduleItem
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState({
    title: "",
    type: "ASSIGNMENT",
    subjectCode: "",
    notes: ""
  });

  // Build 6x7 (42-cell) calendar grid matching Android CalendarScreen
  const firstDayOfMonth = new Date(calMonth.year, calMonth.month, 1);
  const startDow = firstDayOfMonth.getDay();
  const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
  const prevMonthDays = new Date(calMonth.year, calMonth.month, 0).getDate();

  const cells = [];
  for (let idx = 0; idx < 42; idx++) {
    const dayOffset = idx - startDow + 1;
    let cellDate;
    let isCurrentMonth = true;
    if (dayOffset < 1) {
      const prevM = calMonth.month === 0 ? 11 : calMonth.month - 1;
      const prevY = calMonth.month === 0 ? calMonth.year - 1 : calMonth.year;
      cellDate = new Date(prevY, prevM, prevMonthDays + dayOffset);
      isCurrentMonth = false;
    } else if (dayOffset > daysInMonth) {
      const nextM = calMonth.month === 11 ? 0 : calMonth.month + 1;
      const nextY = calMonth.month === 11 ? calMonth.year + 1 : calMonth.year;
      cellDate = new Date(nextY, nextM, dayOffset - daysInMonth);
      isCurrentMonth = false;
    } else {
      cellDate = new Date(calMonth.year, calMonth.month, dayOffset);
    }
    const iso = toIsoDate(cellDate.getFullYear(), cellDate.getMonth(), cellDate.getDate());
    cells.push({ iso, dayNum: cellDate.getDate(), isCurrentMonth });
  }

  const plannerBadge = calMonth.month + 1 >= 7 ? "2026-27 ODD" : "2026-27 EVEN";
  const selectedInfo = getDayInfo(selectedIso);
  const selectedTasks = scheduledByDate[selectedIso] || [];

  const selectedDateObj = new Date(`${selectedIso}T12:00:00`);
  const selectedHeaderTitle = Number.isNaN(selectedDateObj.getTime())
    ? selectedIso
    : selectedDateObj.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });

  const previewExamSlot =
    newItem.type === "EXAM"
      ? resolveExamSlot(newItem.subjectCode || uniqueCourses[0]?.[0], selectedIso)
      : null;

  function handleSave(e) {
    e.preventDefault();
    if (!newItem.title.trim()) return;
    onCreateScheduledItem({ ...newItem, dueDate: selectedIso });
    setNewItem({ title: "", type: "ASSIGNMENT", subjectCode: "", notes: "" });
    setShowAddForm(false);
  }

  function handleTodayClick() {
    const dt = new Date(`${todayIso}T12:00:00`);
    setCalMonth({ year: dt.getFullYear(), month: dt.getMonth() });
    setSelectedIso(todayIso);
  }

  return (
    <div className="page-stack">
      {/* 1. Month Grid CarvedWoodCard */}
      <CarvedWoodCard>
        {/* Row 1: Chevrons + Month Year */}
        <div className="row-between" style={{ marginBottom: 10 }}>
          <button
            type="button"
            onClick={() =>
              setCalMonth(c =>
                c.month === 0 ? { year: c.year - 1, month: 11 } : { ...c, month: c.month - 1 }
              )
            }
            style={{
              background: "rgba(199, 150, 69, 0.2)",
              border: "1px solid var(--gold-primary)",
              borderRadius: 8,
              color: "var(--gold-highlight)",
              padding: 5,
              display: "inline-flex",
              cursor: "pointer"
            }}
            aria-label="Previous Month"
          >
            <span style={{ width: 18, height: 18, display: "inline-flex" }}>{Icons.chevronLeft}</span>
          </button>

          <EtchedGoldText size={17}>
            {MONTHS[calMonth.month]} {calMonth.year}
          </EtchedGoldText>

          <button
            type="button"
            onClick={() =>
              setCalMonth(c =>
                c.month === 11 ? { year: c.year + 1, month: 0 } : { ...c, month: c.month + 1 }
              )
            }
            style={{
              background: "rgba(199, 150, 69, 0.2)",
              border: "1px solid var(--gold-primary)",
              borderRadius: 8,
              color: "var(--gold-highlight)",
              padding: 5,
              display: "inline-flex",
              cursor: "pointer"
            }}
            aria-label="Next Month"
          >
            <span style={{ width: 18, height: 18, display: "inline-flex" }}>{Icons.chevronRight}</span>
          </button>
        </div>

        {/* Row 2: 2026-27 ODD Badge & Today Button */}
        <div className="row-between" style={{ marginBottom: 14 }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "rgba(245, 239, 230, 0.85)",
              background: "rgba(255, 255, 255, 0.12)",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              borderRadius: 10,
              padding: "4px 9px"
            }}
          >
            {plannerBadge}
          </span>

          <button
            type="button"
            onClick={handleTodayClick}
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "var(--gold-highlight)",
              background: "rgba(199, 150, 69, 0.2)",
              border: "1px solid var(--gold-primary)",
              borderRadius: 10,
              padding: "4px 10px",
              cursor: "pointer"
            }}
          >
            Today
          </button>
        </div>

        {/* Weekday Header */}
        <div className="cal-dow-row">
          {DOW_LETTERS.map((d, i) => (
            <div key={i} className="cal-dow-cell">{d}</div>
          ))}
        </div>

        {/* 6x7 Grid */}
        <div className="cal-grid">
          {cells.map(({ iso, dayNum, isCurrentMonth }) => {
            const info = getDayInfo(iso);
            const isToday = iso === todayIso;
            const isSelected = iso === selectedIso;
            const isHoliday = info.dayOrder === 0 || info.isHoliday;
            const tasks = scheduledByDate[iso] || [];
            const hasExam = tasks.some(t => t.item.type === "EXAM");
            const hasAssign = tasks.some(t => t.item.type === "ASSIGNMENT");
            const hasGeneral = tasks.some(t => t.item.type === "GENERAL");
            const hasEvent = Boolean(
              info.event && info.event !== "Saturday" && info.event !== "Sunday" && info.event !== "Holiday"
            );

            let tagText = "—";
            let tagClass = "none";
            if (info.dayOrder >= 1 && info.dayOrder <= 5) {
              tagText = `D${info.dayOrder}`;
              tagClass = "do";
            } else if (isHoliday) {
              tagText = "H";
              tagClass = "hol";
            }

            return (
              <button
                key={iso}
                type="button"
                className={`cal-cell-btn ${!isCurrentMonth ? "outside" : ""} ${isToday ? "today" : ""} ${isSelected ? "selected" : ""}`}
                onClick={() => {
                  setSelectedIso(iso);
                  if (!isCurrentMonth) {
                    const dt = new Date(`${iso}T12:00:00`);
                    setCalMonth({ year: dt.getFullYear(), month: dt.getMonth() });
                  }
                  if (info.dayOrder >= 1 && info.dayOrder <= 5) {
                    onSelectDayOrder(info.dayOrder);
                  }
                }}
              >
                <span style={{ fontSize: 13.5, fontWeight: isSelected || isToday ? 700 : 500 }}>
                  {dayNum}
                </span>

                <span className={`cal-tag ${tagClass}`}>{tagText}</span>

                <div className="cal-dots-row">
                  {hasExam && <span className="cal-dot" style={{ background: "#ef4444" }} />}
                  {hasAssign && <span className="cal-dot" style={{ background: "#f59e0b" }} />}
                  {hasGeneral && <span className="cal-dot" style={{ background: "#4ade80" }} />}
                  {hasEvent && <span className="cal-dot" style={{ background: "#f5efe6" }} />}
                </div>
              </button>
            );
          })}
        </div>
      </CarvedWoodCard>

      {/* 2. Selected Day Details Card */}
      <CarvedWoodCard>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <div>
            <EtchedGoldText size={17}>{selectedHeaderTitle}</EtchedGoldText>
            <div style={{ fontSize: 12, color: "rgba(232, 196, 118, 0.85)", marginTop: 2 }}>
              {selectedInfo.dayOrder >= 1 && selectedInfo.dayOrder <= 5
                ? `Day Order ${selectedInfo.dayOrder}`
                : selectedInfo.event || (selectedInfo.dayOrder === 0 ? "Holiday" : "No Day Order")}
            </div>
          </div>

          <button
            type="button"
            className="wood-btn-gold wood-btn-sm"
            onClick={() => setShowAddForm(v => !v)}
          >
            {showAddForm ? "Close" : "+ Add"}
          </button>
        </div>

        {selectedInfo.event && (
          <div
            style={{
              padding: "10px 12px",
              borderRadius: 12,
              background: "rgba(0, 0, 0, 0.36)",
              border:
                selectedInfo.dayOrder === 0
                  ? "1px solid rgba(217, 119, 87, 0.45)"
                  : "1px solid rgba(199, 150, 69, 0.4)",
              marginBottom: 12,
              fontSize: 13,
              fontWeight: 500,
              color: selectedInfo.dayOrder === 0 ? "#f2a488" : "var(--steam-smoke)"
            }}
          >
            {selectedInfo.event}
          </div>
        )}

        {showAddForm && (
          <form
            onSubmit={handleSave}
            style={{
              marginBottom: 14,
              paddingBottom: 12,
              borderBottom: "1px solid rgba(199, 150, 69, 0.25)",
              display: "flex",
              flexDirection: "column",
              gap: 8
            }}
          >
            <input
              className="wood-input"
              placeholder="Title (e.g. DSA Assignment / OS CT-1)"
              value={newItem.title}
              onChange={e => setNewItem(n => ({ ...n, title: e.target.value }))}
              required
            />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <select
                className="wood-select"
                value={newItem.type}
                onChange={e => setNewItem(n => ({ ...n, type: e.target.value }))}
              >
                <option value="ASSIGNMENT">Assignment</option>
                <option value="EXAM">Exam / CT</option>
                <option value="GENERAL">General</option>
              </select>

              <select
                className="wood-select"
                value={newItem.subjectCode}
                onChange={e => setNewItem(n => ({ ...n, subjectCode: e.target.value }))}
              >
                <option value="">Select Subject</option>
                {uniqueCourses.map(([code, title]) => (
                  <option key={code} value={code}>
                    {code} — {title}
                  </option>
                ))}
              </select>
            </div>

            {newItem.type === "EXAM" && (
              <div
                style={{
                  fontSize: 12,
                  color: "var(--gold-highlight)",
                  background: "rgba(199, 150, 69, 0.14)",
                  border: "1px solid rgba(199, 150, 69, 0.35)",
                  borderRadius: 10,
                  padding: "8px 10px"
                }}
              >
                {previewExamSlot
                  ? `Exam time auto-set to subject slot: ${previewExamSlot.time}${previewExamSlot.roomNo ? ` (${previewExamSlot.roomNo})` : ""}`
                  : "Subject not found on this Day Order — defaults to 9:00 AM"}
              </div>
            )}

            <textarea
              className="wood-textarea"
              rows={2}
              placeholder="Notes (optional)"
              value={newItem.notes}
              onChange={e => setNewItem(n => ({ ...n, notes: e.target.value }))}
            />

            <button type="submit" className="wood-btn-gold">
              Save to {selectedIso}
            </button>
          </form>
        )}

        {selectedTasks.length === 0 ? (
          <div style={{ fontSize: 13, color: "#9e8b76", padding: "6px 0" }}>
            No CTs or assignments scheduled for this date.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {selectedTasks.map(({ item, idx }) => {
              const isExam = item.type === "EXAM";
              const isGeneral = item.type === "GENERAL";
              const accent = isExam ? "#ef4444" : isGeneral ? "#4ade80" : "#f59e0b";
              const dueTime = item.dueTimestampMillis
                ? new Date(Number(item.dueTimestampMillis)).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit"
                  })
                : null;

              return (
                <div
                  key={item.externalId || idx}
                  style={{
                    borderRadius: 12,
                    background: "rgba(0, 0, 0, 0.34)",
                    border: "1px solid rgba(255, 255, 255, 0.1)",
                    padding: 12,
                    opacity: item.isCompleted ? 0.6 : 1
                  }}
                >
                  <div className="row-between" style={{ marginBottom: 8 }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        color: accent,
                        background: `${accent}33`,
                        borderRadius: 6,
                        padding: "2px 7px"
                      }}
                    >
                      {isExam ? "EXAM / CT" : isGeneral ? "GENERAL" : "ASSIGNMENT"}
                    </span>
                    {dueTime && (
                      <span style={{ fontSize: 12, fontWeight: 700, color: "var(--gold-highlight)" }}>
                        {dueTime}
                      </span>
                    )}
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span
                      style={{
                        width: 4,
                        height: 36,
                        borderRadius: 4,
                        background: accent,
                        flexShrink: 0
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 14.5,
                          fontWeight: 700,
                          color: "var(--gold-highlight)",
                          textDecoration: item.isCompleted ? "line-through" : "none"
                        }}
                      >
                        {item.title}
                      </div>
                      <div style={{ fontSize: 12, color: "rgba(245, 239, 230, 0.78)", marginTop: 2 }}>
                        {item.subjectCode}{item.notes ? ` • ${item.notes}` : ""}
                      </div>
                    </div>

                    <input
                      type="checkbox"
                      checked={Boolean(item.isCompleted)}
                      onChange={() => onToggleComplete(idx)}
                      aria-label="Mark completed"
                      style={{ width: 17, height: 17, accentColor: "#c79645", cursor: "pointer" }}
                    />
                    <button
                      type="button"
                      onClick={() => onDeleteScheduleItem(idx)}
                      aria-label="Delete task"
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#ef4444",
                        width: 22,
                        height: 22,
                        display: "inline-flex",
                        cursor: "pointer"
                      }}
                    >
                      {Icons.trash}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CarvedWoodCard>
    </div>
  );
}

import { useState } from "react";
import { LATEST_APK_URL } from "../config";
import { CarvedWoodCard } from "./WoodTheme";
import { Icons } from "./Icons";

function formatDueBadge(item, todayIso) {
  if (item.isCompleted) return { text: "Submitted ✓", kind: "gold" };
  if (!item.dueTimestampMillis) return { text: "Needs Date", kind: "red" };
  const due = new Date(Number(item.dueTimestampMillis));
  if (Number.isNaN(due.getTime())) return { text: "Needs Date", kind: "red" };
  const dueIso = `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, "0")}-${String(due.getDate()).padStart(2, "0")}`;
  const todayMid = new Date(`${todayIso}T00:00:00`).getTime();
  const dueMid = new Date(`${dueIso}T00:00:00`).getTime();
  const diffDays = Math.round((dueMid - todayMid) / 86400000);
  const timeStr = due.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  if (diffDays < 0) return { text: item.type === "EXAM" ? "Completed" : "OVERDUE", kind: "red" };
  if (diffDays === 0) return { text: `Due Today • ${timeStr}`, kind: "gold" };
  if (diffDays === 1) return { text: `Due Tomorrow • ${timeStr}`, kind: "gold" };
  return { text: `In ${diffDays} days • ${timeStr}`, kind: "gold" };
}

export default function ProfFeedTab({
  todayIso,
  scheduledItems,
  courseNameMap,
  onToggleComplete,
  onDeleteScheduleItem
}) {
  const [segment, setSegment] = useState("EXAM");

  const exams = scheduledItems
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => item.type === "EXAM")
    .sort((a, b) => Number(a.item.isCompleted) - Number(b.item.isCompleted));

  const assignments = scheduledItems
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => item.type === "ASSIGNMENT")
    .sort((a, b) => Number(a.item.isCompleted) - Number(b.item.isCompleted));

  const generals = scheduledItems
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => item.type === "GENERAL")
    .sort((a, b) => Number(a.item.isCompleted) - Number(b.item.isCompleted));

  const activeList = segment === "EXAM" ? exams : segment === "ASSIGNMENT" ? assignments : generals;
  const emptyMessage =
    segment === "EXAM"
      ? "No exams or CTs scheduled"
      : segment === "ASSIGNMENT"
        ? "No assignments captured"
        : "No general announcements";

  const tabs = [
    { key: "EXAM", label: "Exams", count: exams.length },
    { key: "ASSIGNMENT", label: "Assignments", count: assignments.length },
    { key: "GENERAL", label: "General", count: generals.length }
  ];

  return (
    <div className="page-stack">
      {/* Segmented Exams / Assignments / General Pill Bar */}
      <div className="segmented-bar" role="tablist" aria-label="Prof Feed Categories">
        {tabs.map(t => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={segment === t.key}
            className={`segment-btn ${segment === t.key ? "active" : ""}`}
            onClick={() => setSegment(t.key)}
          >
            <span>{t.label}</span>
            <span className="segment-count">{t.count}</span>
          </button>
        ))}
      </div>

      {/* Subtle WhatsApp Android-only Banner */}
      <div
        style={{
          borderRadius: 14,
          background: "rgba(36, 22, 12, 0.85)",
          border: "1px solid rgba(199, 150, 69, 0.4)",
          padding: "10px 12px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10
        }}
      >
        <div style={{ fontSize: 12, lineHeight: 1.4, color: "rgba(245, 239, 230, 0.82)" }}>
          Automatic WhatsApp professor alerts require the Android APK. Items added on Android or Calendar sync here.
        </div>
        <a
          href={LATEST_APK_URL}
          target="_blank"
          rel="noopener noreferrer"
          download
          className="wood-btn-gold wood-btn-sm"
          style={{ flexShrink: 0, whiteSpace: "nowrap" }}
        >
          Download APK
        </a>
      </div>

      {/* Feed List or Empty State */}
      {activeList.length === 0 ? (
        <CarvedWoodCard>
          <div style={{ textAlign: "center", padding: "24px 8px" }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: "rgba(245, 239, 230, 0.78)" }}>
              {emptyMessage}
            </div>
            <div style={{ fontSize: 12, color: "rgba(245, 239, 230, 0.56)", marginTop: 6 }}>
              Get the Android app to capture professor WhatsApp announcements automatically, or add items from the Calendar tab.
            </div>
          </div>
        </CarvedWoodCard>
      ) : (
        activeList.map(({ item, idx }) => {
          const subjectName = courseNameMap[String(item.subjectCode || "").toUpperCase()];
          const heading = subjectName || item.title;
          const body = item.notes ? item.notes : item.title;
          const badge = formatDueBadge(item, todayIso);

          return (
            <CarvedWoodCard
              key={item.externalId || idx}
              style={{ opacity: item.isCompleted ? 0.72 : 1 }}
            >
              <div style={{ fontSize: 16, fontWeight: 700, color: "var(--gold-highlight)", marginBottom: 6 }}>
                {heading}
              </div>

              <div style={{ fontSize: 13.5, lineHeight: 1.45, color: "#ffffff", marginBottom: 12 }}>
                {body}
              </div>

              <div className="row-between">
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: "4px 9px",
                    borderRadius: 8,
                    color: badge.kind === "red" ? "#fca5a5" : "var(--gold-highlight)",
                    background:
                      badge.kind === "red" ? "rgba(239, 68, 68, 0.2)" : "rgba(199, 150, 69, 0.2)",
                    border:
                      badge.kind === "red"
                        ? "1px solid rgba(239, 68, 68, 0.5)"
                        : "1px solid var(--gold-primary)"
                  }}
                >
                  {badge.text}
                </span>

                <div className="row-start" style={{ gap: 10 }}>
                  {item.type !== "EXAM" && (
                    <input
                      type="checkbox"
                      checked={Boolean(item.isCompleted)}
                      onChange={() => onToggleComplete(idx)}
                      aria-label="Mark submitted"
                      style={{ width: 17, height: 17, accentColor: "#c79645", cursor: "pointer" }}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteScheduleItem(idx)}
                    aria-label="Delete item"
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
            </CarvedWoodCard>
          );
        })
      )}
    </div>
  );
}

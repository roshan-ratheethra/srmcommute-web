import { useState } from "react";
import { motion } from "framer-motion";
import { LATEST_APK_URL } from "../config";
import { useTheme } from "../themes/ThemeContext";
import { ApkDownloadLink } from "./ApkDownloadLink";
import { CarvedWoodCard, EtchedGoldText } from "./WoodTheme";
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
  const { isDoomsday } = useTheme();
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
      {isDoomsday && (
        <div className="row-between" style={{ padding: "2px 4px" }}>
          <EtchedGoldText size={16}>Latverian Intel Feed</EtchedGoldText>
          <span className="tt-section-meta tabular-data">
            {scheduledItems.length} RECORDS
          </span>
        </div>
      )}

      {/* Segmented Exams / Assignments / General Pill Bar with Sliding Active Indicator in Doomsday */}
      <div className="segmented-bar" role="tablist" aria-label="Prof Feed Categories">
        {tabs.map(t => {
          const isActive = segment === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`segment-btn ${isActive ? "active" : ""}`}
              onClick={() => setSegment(t.key)}
            >
              {isDoomsday && isActive && (
                <motion.span
                  layoutId="doomsday-feed-segment"
                  className="doom-segment-slider"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
              <span style={{ position: "relative", zIndex: 2 }}>{t.label}</span>
              <span className="segment-count tabular-data" style={{ position: "relative", zIndex: 2 }}>
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Subtle WhatsApp Android-only Banner */}
      <div className="proffeed-apk-banner">
        <div className="proffeed-apk-text">
          Automatic WhatsApp professor alerts require the Android APK. Items added on Android or Calendar sync here.
        </div>
        <ApkDownloadLink
          href={LATEST_APK_URL}
          className="wood-btn-gold wood-btn-sm"
          style={{ flexShrink: 0, whiteSpace: "nowrap" }}
          showIcon={false}
        >
          Download APK
        </ApkDownloadLink>
      </div>

      {/* Feed List or Empty State */}
      {activeList.length === 0 ? (
        <CarvedWoodCard>
          <div style={{ textAlign: "center", padding: "24px 8px" }}>
            <div className="proffeed-empty-title">{emptyMessage}</div>
            <div className="muted-text" style={{ marginTop: 6 }}>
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
          const stripKind =
            badge.kind === "red"
              ? "red"
              : item.type === "EXAM"
                ? "amber"
                : "emerald";

          return (
            <CarvedWoodCard
              key={item.externalId || idx}
              className={isDoomsday ? "doom-intel-card" : ""}
              style={{ opacity: item.isCompleted ? 0.72 : 1 }}
            >
              {isDoomsday && (
                <span className={`doom-intel-energy-strip ${stripKind}`} aria-hidden="true" />
              )}

              <div className="proffeed-card-heading">{heading}</div>

              <div className="proffeed-card-body">{body}</div>

              <div className="row-between">
                <span className={`proffeed-due-badge ${badge.kind === "red" ? "red" : "normal"} tabular-data`}>
                  {badge.text}
                </span>

                <div className="row-start" style={{ gap: 10 }}>
                  {item.type !== "EXAM" && (
                    <input
                      type="checkbox"
                      checked={Boolean(item.isCompleted)}
                      onChange={() => onToggleComplete(idx)}
                      aria-label="Mark submitted"
                      style={{
                        width: 17,
                        height: 17,
                        accentColor: isDoomsday ? "#10B981" : "#c79645",
                        cursor: "pointer"
                      }}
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

import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { STATIONS, findStation, formatMins, getCommutePlan } from "./data/trains";

const APK_URL = "https://github.com/roshan-ratheethra/srm-commute-privacy/releases/download/v1.0-beta/SRMCommute-Beta.apk";
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

function extractToken(res) {
  return res?.token || res?.data?.token || res?.accessToken || res?.cookies || "";
}

function extractList(data) {
  if (Array.isArray(data)) return data;
  for (const k of ["data", "timetable", "schedule", "calendar", "months", "days"]) {
    if (Array.isArray(data?.[k])) return data[k];
  }
  return [];
}

function parseStartMin(timeStr) {
  if (!timeStr) return null;
  const [start] = String(timeStr).split("-");
  const [h, m] = start.trim().split(":").map(Number);
  return isNaN(h) || isNaN(m) ? null : h * 60 + m;
}

function cleanTitle(str) {
  return String(str || "").replace(/\\-/g, "-");
}

function toIsoDate(y, mZero, d) {
  return `${y}-${String(mZero + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function formatReadableDate(iso) {
  const dt = new Date(`${iso}T12:00:00`);
  if (isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

function parseDayOrderNum(val) {
  if (val == null) return null;
  const s = String(val).trim();
  if (!s || s === "-" || /holiday|no\s*day/i.test(s)) return 0;
  const match = s.match(/[1-5]/);
  return match ? Number(match[0]) : null;
}

function parseMonthHeader(header) {
  const clean = String(header || "").trim();
  const mIdx = MONTHS.findIndex(m => clean.toLowerCase().includes(m.slice(0, 3).toLowerCase()));
  if (mIdx < 0) return null;
  const yrMatch = clean.match(/20\d{2}/);
  const year = yrMatch ? Number(yrMatch[0]) : new Date().getFullYear();
  return { year, monthZero: mIdx };
}

function buildCalendarMap(raw) {
  const map = {};
  if (!raw || typeof raw !== "object") return map;
  const dataObj = raw.data && typeof raw.data === "object" && !Array.isArray(raw.data) ? raw.data : raw;

  const registerDay = (iso, rawDayOrder, eventName, isHolidayFlag) => {
    if (!iso) return;
    const rawStr = rawDayOrder == null ? "" : String(rawDayOrder).trim();
    const event = String(eventName || "").trim();
    let dayOrder = parseDayOrderNum(rawStr);
    let isHoliday = Boolean(isHolidayFlag);

    if (/holiday|no\s*day\s*order/i.test(rawStr) || rawStr === "-" || /holiday/i.test(event)) {
      isHoliday = true;
      dayOrder = 0;
    }

    const dt = new Date(`${iso}T12:00:00`);
    if (!isNaN(dt.getTime()) && (dt.getDay() === 0 || dt.getDay() === 6) && (!dayOrder || dayOrder < 1)) {
      isHoliday = true;
      dayOrder = 0;
    }

    if (isHoliday || !dayOrder) dayOrder = 0;
    map[iso] = { dayOrder, event, isHoliday };
  };

  if (dataObj.events && typeof dataObj.events === "object" && !Array.isArray(dataObj.events)) {
    for (const [monthHeader, days] of Object.entries(dataObj.events)) {
      const parsed = parseMonthHeader(monthHeader);
      if (!parsed || !Array.isArray(days)) continue;
      for (const obj of days) {
        if (!obj || typeof obj !== "object") continue;
        const dateNum = Number(obj.date ?? obj.dayDate);
        if (!dateNum || dateNum <= 0) continue;
        const iso = toIsoDate(parsed.year, parsed.monthZero, dateNum);
        registerDay(
          iso,
          obj.dayOrder ?? obj.day_order ?? obj.order ?? obj.day,
          obj.event ?? obj.eventName ?? obj.eventTitle ?? obj.holidayReason ?? obj.holidayName ?? obj.occasion ?? obj.description ?? obj.details ?? obj.title ?? obj.remarks,
          obj.isHoliday ?? obj.holiday
        );
      }
    }
    if (Object.keys(map).length > 0) return map;
  }

  const list = extractList(dataObj);
  for (const obj of list) {
    if (!obj || typeof obj !== "object") continue;
    const rawDate = obj.dateIso || obj.date || obj.dayDate;
    if (!rawDate) continue;
    const dt = new Date(String(rawDate));
    if (isNaN(dt.getTime())) continue;
    registerDay(
      toIsoDate(dt.getFullYear(), dt.getMonth(), dt.getDate()),
      obj.dayOrder ?? obj.day_order ?? obj.order ?? obj.day,
      obj.event ?? obj.eventName ?? obj.eventTitle ?? obj.holidayReason ?? obj.holidayName ?? obj.occasion ?? obj.description ?? obj.details ?? obj.title ?? obj.remarks,
      obj.isHoliday ?? obj.holiday
    );
  }
  return map;
}

function estimateDayOrderFromAnchor(iso, anchor) {
  const dt = new Date(`${iso}T12:00:00`);
  const dow = dt.getDay();
  if (dow === 0 || dow === 6) return 0;
  if (!anchor?.anchorDate || !anchor?.anchorDayOrder) return null;
  const aDt = new Date(`${anchor.anchorDate}T12:00:00`);
  if (isNaN(aDt.getTime())) return null;
  let weekdays = 0;
  const step = dt >= aDt ? 1 : -1;
  const cur = new Date(aDt);
  while (toIsoDate(cur.getFullYear(), cur.getMonth(), cur.getDate()) !== iso) {
    cur.setDate(cur.getDate() + step);
    const wd = cur.getDay();
    if (wd !== 0 && wd !== 6) weekdays += step;
  }
  return ((((Number(anchor.anchorDayOrder) - 1) + weekdays) % 5) + 5) % 5 + 1;
}

function BackgroundLayer() {
  return (
    <>
      <video className="bg-video" autoPlay loop muted playsInline>
        <source src="/bg_train_loop.mp4" type="video/mp4" />
      </video>
      <div className="bg-overlay" />
    </>
  );
}

const Icons = {
  train: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="4" y="3" width="16" height="14" rx="3" />
      <path d="M4 11h16M8 17l-2 4M16 17l2 4M8.5 14h.01M15.5 14h.01" />
    </svg>
  ),
  timetable: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 10h18M9 4v16" />
    </svg>
  ),
  calendar: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01" />
    </svg>
  ),
  schedule: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  ),
  download: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z" />
    </svg>
  )
};

export default function App() {
  const today = new Date();
  const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());

  const [email, setEmail] = useState(() => localStorage.getItem("srm_email") || "");
  const [token, setToken] = useState(() => localStorage.getItem("srm_token") || "");
  const [password, setPassword] = useState("");
  const [tab, setTab] = useState("commute");
  const [showSettings, setShowSettings] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [settings, setSettings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("srm_settings")) || {
        boardingStation: "MKK", walkBufferMins: 20, morningPrepMins: 45, timingOffsetMins: 0
      };
    } catch {
      return { boardingStation: "MKK", walkBufferMins: 20, morningPrepMins: 45, timingOffsetMins: 0 };
    }
  });
  const [professorRules, setProfessorRules] = useState([]);
  const [scheduledItems, setScheduledItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem("srm_schedule")) || []; } catch { return []; }
  });

  const [selectedDay, setSelectedDay] = useState(1);
  const [firstClassMin, setFirstClassMin] = useState(480);
  const [anchor, setAnchor] = useState(null);
  const [timetable, setTimetable] = useState(() => { try { return JSON.parse(localStorage.getItem("srm_timetable")) || []; } catch { return []; } });
  const [calendarMap, setCalendarMap] = useState(() => { try { return JSON.parse(localStorage.getItem("srm_calendar")) || {}; } catch { return {}; } });

  const [calMonth, setCalMonth] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [selectedIso, setSelectedIso] = useState(todayIso);
  const [showCalAddForm, setShowCalAddForm] = useState(false);

  const [schedFilter, setSchedFilter] = useState("ALL");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState({ title: "", subjectCode: "", type: "ASSIGNMENT", dueDate: todayIso, notes: "" });

  const [adminKey, setAdminKey] = useState(() => localStorage.getItem("srm_admin_key") || "");
  const [stats, setStats] = useState(null);
  const [statsErr, setStatsErr] = useState("");

  async function loadDashboard(userEmail, userToken) {
    api.ping(userEmail).catch(() => {});
    api.getAnchor().then(a => {
      setAnchor(a);
      const todayDo = estimateDayOrderFromAnchor(todayIso, a);
      if (todayDo && todayDo >= 1 && todayDo <= 5) setSelectedDay(todayDo);
      else if (a?.anchorDayOrder) setSelectedDay(Number(a.anchorDayOrder));
    }).catch(() => {});

    api.getUserData(userEmail).then(d => {
      if (d?.commuteSettings) {
        setSettings(d.commuteSettings);
        localStorage.setItem("srm_settings", JSON.stringify(d.commuteSettings));
      }
      if (Array.isArray(d?.professorRules)) setProfessorRules(d.professorRules);
      if (Array.isArray(d?.scheduledItems)) {
        setScheduledItems(d.scheduledItems);
        localStorage.setItem("srm_schedule", JSON.stringify(d.scheduledItems));
      }
    }).catch(() => {});

    if (!userToken) return;
    const onAuthErr = (err) => {
      if (err?.status === 401 || err?.status === 403) {
        localStorage.removeItem("srm_token");
        setToken("");
        setError("SRM Academia session expired. Please sign in again.");
      }
    };
    api.getTimetable(userToken).then(d => {
      const list = extractList(d);
      if (list.length) { setTimetable(list); localStorage.setItem("srm_timetable", JSON.stringify(list)); }
    }).catch(onAuthErr);
    api.getCalendar(userToken).then(d => {
      const map = buildCalendarMap(d);
      if (Object.keys(map).length) {
        setCalendarMap(map);
        localStorage.setItem("srm_calendar", JSON.stringify(map));
        if (map[todayIso]?.dayOrder >= 1 && map[todayIso]?.dayOrder <= 5) setSelectedDay(map[todayIso].dayOrder);
      }
    }).catch(onAuthErr);
  }

  useEffect(() => {
    if (email && token) loadDashboard(email, token);
  }, []);

  function syncUserData(nextSettings, nextItems) {
    if (!email) return;
    api.saveUserData(email, {
      commuteSettings: nextSettings,
      professorRules,
      scheduledItems: nextItems
    }).catch(() => {});
  }

  function getDayInfo(iso) {
    const dt = new Date(`${iso}T12:00:00`);
    const dow = dt.getDay();
    const weekendName = dow === 0 ? "Sunday" : dow === 6 ? "Saturday" : "";
    const entry = calendarMap[iso];
    if (entry) {
      const reason = entry.event || (entry.dayOrder === 0 ? (weekendName || "Holiday") : "");
      return { ...entry, event: reason };
    }
    const est = estimateDayOrderFromAnchor(iso, anchor);
    return { dayOrder: est, event: est === 0 ? (weekendName || "Holiday") : "", isHoliday: est === 0 };
  }

  function resolveExamSlot(subjectCode, dateIso) {
    if (!subjectCode || !dateIso) return null;
    const info = getDayInfo(dateIso);
    if (!info?.dayOrder || info.dayOrder < 1 || info.dayOrder > 5) return null;
    const normCode = String(subjectCode).replace(/\s+/g, "").toUpperCase();
    const matches = timetable
      .filter(s =>
        String(s.dayOrder || "").toLowerCase() === `day ${info.dayOrder}` &&
        String(s.course?.courseCode || "").replace(/\s+/g, "").toUpperCase() === normCode
      )
      .sort((a, b) => (parseStartMin(a.time) ?? 9999) - (parseStartMin(b.time) ?? 9999));
    if (!matches.length) return null;
    const first = matches[0];
    return { time: first.time, startMin: parseStartMin(first.time), roomNo: first.course?.roomNo || "" };
  }

  const uniqueCourses = useMemo(() => {
    const seen = new Map();
    for (const item of timetable) {
      const code = item.course?.courseCode;
      if (code && !seen.has(code)) seen.set(code, cleanTitle(item.course?.courseTitle || code));
    }
    return Array.from(seen.entries());
  }, [timetable]);

  const dayClasses = useMemo(() => {
    const label = `Day ${selectedDay}`;
    return timetable
      .filter(item => String(item.dayOrder || "").toLowerCase() === label.toLowerCase())
      .sort((a, b) => (parseStartMin(a.time) ?? 9999) - (parseStartMin(b.time) ?? 9999));
  }, [timetable, selectedDay]);

  useEffect(() => {
    if (!dayClasses.length) return;
    const campusClass = dayClasses.find(c => String(c.course?.roomNo || "").toLowerCase() !== "online") || dayClasses[0];
    const startMin = parseStartMin(campusClass.time);
    if (startMin) setFirstClassMin(startMin);
  }, [dayClasses]);

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const res = await api.login(cleanEmail, password);
      const tok = extractToken(res);
      if (!tok) throw new Error("Login succeeded but no session token was returned.");
      localStorage.setItem("srm_email", cleanEmail);
      localStorage.setItem("srm_token", tok);
      setEmail(cleanEmail);
      setToken(tok);
      setPassword("");
      await loadDashboard(cleanEmail, tok);
    } catch (err) {
      setError(err.message || "Login failed. Check your SRM Academia credentials.");
    } finally {
      setLoading(false);
    }
  }

  function saveSettings(next) {
    setSettings(next);
    localStorage.setItem("srm_settings", JSON.stringify(next));
    syncUserData(next, scheduledItems);
  }

  function createScheduledItem(formValues) {
    const dueDate = formValues.dueDate || selectedIso || todayIso;
    const subjectCode = formValues.subjectCode || (uniqueCourses[0]?.[0] || "GENERAL");
    let dueTimestampMillis = null;

    if (dueDate) {
      if (formValues.type === "EXAM") {
        const slot = resolveExamSlot(subjectCode, dueDate);
        const startMin = slot?.startMin != null ? slot.startMin : 540; // 09:00 AM fallback
        const hh = String(Math.floor(startMin / 60)).padStart(2, "0");
        const mm = String(startMin % 60).padStart(2, "0");
        dueTimestampMillis = new Date(`${dueDate}T${hh}:${mm}:00`).getTime();
      } else {
        dueTimestampMillis = new Date(`${dueDate}T23:59:00`).getTime();
      }
    }

    const item = {
      externalId: "web-" + Date.now(),
      title: formValues.title.trim(),
      subjectCode,
      type: formValues.type,
      dueTimestampMillis,
      source: "MANUAL",
      notes: formValues.notes.trim() || null,
      isCompleted: false
    };
    const next = [item, ...scheduledItems];
    setScheduledItems(next);
    localStorage.setItem("srm_schedule", JSON.stringify(next));
    syncUserData(settings, next);
  }

  function handleAddSchedule(e, forcedDate) {
    e.preventDefault();
    if (!newItem.title.trim()) return;
    createScheduledItem({ ...newItem, dueDate: forcedDate || newItem.dueDate });
    setNewItem({ title: "", subjectCode: "", type: "ASSIGNMENT", dueDate: forcedDate || selectedIso || todayIso, notes: "" });
    setShowAddForm(false);
    setShowCalAddForm(false);
  }

  function toggleComplete(idx) {
    const next = scheduledItems.map((it, i) => i === idx ? { ...it, isCompleted: !it.isCompleted } : it);
    setScheduledItems(next);
    localStorage.setItem("srm_schedule", JSON.stringify(next));
    syncUserData(settings, next);
  }

  function deleteScheduleItem(idx) {
    const next = scheduledItems.filter((_, i) => i !== idx);
    setScheduledItems(next);
    localStorage.setItem("srm_schedule", JSON.stringify(next));
    syncUserData(settings, next);
  }

  function formatExamTimeLabel(item) {
    if (item.type !== "EXAM" || !item.dueTimestampMillis) return null;
    const dt = new Date(Number(item.dueTimestampMillis));
    if (isNaN(dt.getTime())) return null;
    const iso = toIsoDate(dt.getFullYear(), dt.getMonth(), dt.getDate());
    const slot = resolveExamSlot(item.subjectCode, iso);
    if (slot) return `${slot.time}${slot.roomNo ? ` • ${slot.roomNo}` : ""}`;
    return dt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  async function fetchStats() {
    const cleanKey = adminKey.trim().replace(/^["']|["']$/g, "");
    if (!cleanKey) return;
    setStatsErr("");
    localStorage.setItem("srm_admin_key", cleanKey);
    try {
      const data = await api.getStats(cleanKey);
      setStats(data);
    } catch (err) {
      setStatsErr(err.message === "Failed to fetch"
        ? "Blocked by CORS on Render. Add x-admin-key to allowedHeaders in server.js and push."
        : err.message);
    }
  }

  function logout() {
    localStorage.removeItem("srm_token");
    setToken("");
    setShowSettings(false);
    setTimetable([]);
  }

  if (!token) {
    return (
      <>
        <BackgroundLayer />
        <div className="app-shell" style={{ display: "flex", alignItems: "center" }}>
          <div className="card" style={{ width: "100%" }}>
            <div style={{ textAlign: "center", marginBottom: 18 }}>
              <img src="/logo.png" alt="SRMCommute" className="logo-lg" onError={e => { e.currentTarget.style.display = "none"; }} />
              <span className="pill">SRM KTR • WEB APP</span>
              <div className="brand" style={{ fontSize: 28, marginTop: 8 }}>SRMCommute</div>
              <p className="muted" style={{ marginTop: 6 }}>
                Academia timetable, Day Order calendar & Potheri suburban trains — right in your browser.
              </p>
            </div>
            <form onSubmit={handleLogin}>
              <input className="input" type="email" placeholder="SRM Email (e.g. ab1234@srmist.edu.in)" value={email} onChange={e => setEmail(e.target.value)} required />
              <input className="input" type="password" placeholder="Academia Password" value={password} onChange={e => setPassword(e.target.value)} required />
              {error && <div className="error">{error}</div>}
              <button className="btn" disabled={loading}>
                {loading ? "Signing in to SRM Academia..." : "Sign In"}
              </button>
            </form>
            <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid rgba(212, 165, 74, 0.2)", textAlign: "center" }}>
              <p className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
                Want automatic wake-up alarms on Android?
              </p>
              <a className="btn btn-secondary" href={APK_URL} download style={{ display: "block", textDecoration: "none" }}>
                Download Android App (APK)
              </a>
            </div>
          </div>
        </div>
      </>
    );
  }

  const station = findStation(settings.boardingStation);
  const plan = getCommutePlan(settings.boardingStation, firstClassMin, settings.walkBufferMins, settings.morningPrepMins, settings.timingOffsetMins);

  const firstWeekday = new Date(calMonth.year, calMonth.month, 1).getDay();
  const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
  const calCells = [];
  for (let i = 0; i < firstWeekday; i++) calCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calCells.push(toIsoDate(calMonth.year, calMonth.month, d));

  const scheduledByDate = {};
  scheduledItems.forEach((item, idx) => {
    if (!item.dueTimestampMillis) return;
    const dt = new Date(Number(item.dueTimestampMillis));
    if (isNaN(dt.getTime())) return;
    const iso = toIsoDate(dt.getFullYear(), dt.getMonth(), dt.getDate());
    if (!scheduledByDate[iso]) scheduledByDate[iso] = [];
    scheduledByDate[iso].push({ item, idx });
  });

  const selectedCalInfo = getDayInfo(selectedIso);
  const selectedCalItems = scheduledByDate[selectedIso] || [];

  const filteredSchedule = scheduledItems
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => schedFilter === "ALL" || item.type === schedFilter);

  const activeExamDate = showCalAddForm ? selectedIso : newItem.dueDate;
  const previewExamSlot = newItem.type === "EXAM"
    ? resolveExamSlot(newItem.subjectCode || uniqueCourses[0]?.[0], activeExamDate)
    : null;

  return (
    <>
      <BackgroundLayer />
      <div className="app-shell">
        <div className="header">
          <div className="brand-wrap">
            <img src="/logo.png" alt="SRMCommute" className="logo-sm" onError={e => { e.currentTarget.style.display = "none"; }} />
            <div className="brand">SRMCommute</div>
          </div>
          <div className="header-right">
            <span className="pill">Day {selectedDay} • {station.code}</span>
            <a className="icon-btn" href={APK_URL} download title="Download Android App (APK)">
              {Icons.download}
            </a>
            <button
              className={`icon-btn ${showSettings ? "active" : ""}`}
              title="Settings"
              onClick={() => setShowSettings(s => !s)}
            >
              {Icons.settings}
            </button>
          </div>
        </div>

        {showSettings ? (
          <>
            <div className="row" style={{ marginBottom: 12 }}>
              <div style={{ fontWeight: 800, color: "#f7d37e", fontSize: 16 }}>Settings</div>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowSettings(false)}>Done</button>
            </div>

            <div className="card">
              <h2>Commute Preferences</h2>
              <label className="muted">Boarding Station</label>
              <select value={settings.boardingStation} onChange={e => saveSettings({ ...settings, boardingStation: e.target.value })}>
                {STATIONS.map(s => (
                  <option key={s.code} value={s.code}>{s.name} ({s.code}) — {s.minutesToPoti} min</option>
                ))}
              </select>
              <label className="muted">Walk Buffer at Potheri (mins)</label>
              <input className="input" type="number" value={settings.walkBufferMins} onChange={e => saveSettings({ ...settings, walkBufferMins: Number(e.target.value) })} />
              <label className="muted">Morning Prep Time (mins)</label>
              <input className="input" type="number" value={settings.morningPrepMins} onChange={e => saveSettings({ ...settings, morningPrepMins: Number(e.target.value) })} />
            </div>

            <div className="card">
              <h2>Get the Android App</h2>
              <p className="muted" style={{ marginBottom: 12 }}>
                Install the Android beta for automatic wake-up alarms and offline access. Your timetable and schedule stay synced.
              </p>
              <a className="btn" href={APK_URL} download style={{ display: "block", textAlign: "center", textDecoration: "none" }}>
                Download Android App (APK)
              </a>
            </div>

            <div className="card">
              <h2>Admin: Live Unique Users</h2>
              <div className="row" style={{ marginBottom: 10 }}>
                <input className="input" style={{ margin: 0 }} type="password" placeholder="Enter ADMIN_SECRET" value={adminKey} onChange={e => setAdminKey(e.target.value)} />
                <button className="btn btn-sm" style={{ padding: "11px 16px" }} onClick={fetchStats}>Load</button>
              </div>
              {statsErr && <div className="error">{statsErr}</div>}
              {stats && (
                <>
                  <div className="grid-3">
                    <div className="stat-box"><div className="stat-val">{stats.totalUsers}</div><div className="stat-lbl">Unique People</div></div>
                    <div className="stat-box"><div className="stat-val">{stats.dailyActive}</div><div className="stat-lbl">Active 24h</div></div>
                    <div className="stat-box"><div className="stat-val">{stats.weeklyActive}</div><div className="stat-lbl">Active 7d</div></div>
                  </div>
                  <p className="muted" style={{ marginTop: 8, fontSize: 12, textAlign: "center" }}>
                    Web: {stats.webUsers ?? 0} • Android APK: {stats.apkUsers ?? 0}
                  </p>
                </>
              )}
            </div>

            <div className="card">
              <p className="muted" style={{ marginBottom: 10 }}>Signed in as <strong>{email}</strong></p>
              <button className="btn btn-secondary" onClick={logout}>Sign Out</button>
            </div>
          </>
        ) : (
          <>
            {tab === "commute" && (
              <>
                <div className="day-tabs">
                  {[1, 2, 3, 4, 5].map(d => (
                    <button key={d} className={`day-tab ${selectedDay === d ? "active" : ""}`} onClick={() => setSelectedDay(d)}>
                      Day {d}
                    </button>
                  ))}
                </div>

                <div className="card">
                  <div className="row" style={{ marginBottom: 10 }}>
                    <h2 style={{ margin: 0 }}>Commute to Potheri</h2>
                    <select style={{ width: "auto", margin: 0, padding: "6px 10px" }} value={firstClassMin} onChange={e => setFirstClassMin(Number(e.target.value))}>
                      <option value={480}>Class @ 8:00 AM</option>
                      <option value={530}>Class @ 8:50 AM</option>
                      <option value={585}>Class @ 9:45 AM</option>
                      <option value={640}>Class @ 10:40 AM</option>
                      <option value={750}>Class @ 12:30 PM</option>
                      <option value={805}>Class @ 1:25 PM</option>
                      <option value={860}>Class @ 2:20 PM</option>
                    </select>
                  </div>
                  <div className="grid-3">
                    <div className="stat-box">
                      <div className="stat-val" style={{ fontSize: 16 }}>{plan.targetTrain ? formatMins(plan.targetTrain.depMin) : "--"}</div>
                      <div className="stat-lbl">Best Train ({station.code})</div>
                    </div>
                    <div className="stat-box">
                      <div className="stat-val" style={{ fontSize: 16 }}>{plan.backupTrain ? formatMins(plan.backupTrain.depMin) : "--"}</div>
                      <div className="stat-lbl">Backup Train</div>
                    </div>
                    <div className="stat-box">
                      <div className="stat-val" style={{ fontSize: 16 }}>{plan.wakeUpMin ? formatMins(plan.wakeUpMin) : "--"}</div>
                      <div className="stat-lbl">Wake Up</div>
                    </div>
                  </div>
                  <p className="muted" style={{ marginTop: 10, fontSize: 12 }}>
                    From <strong>{station.name}</strong> ({station.minutesToPoti} min to Potheri) • Reach by {formatMins(plan.maxArr)}
                  </p>
                </div>

                <div className="card">
                  <h2>All Suburban Trains ({station.code} → POTI)</h2>
                  {plan.trains.map(t => {
                    const isTarget = plan.targetTrain?.trainNumber === t.trainNumber;
                    return (
                      <div key={t.trainNumber} className={`train-item ${isTarget ? "highlight" : ""}`}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 15 }}>{formatMins(t.depMin)} → {formatMins(t.arrMin)}</div>
                          <div className="muted" style={{ fontSize: 12 }}>#{t.trainNumber} • {t.trainName}</div>
                        </div>
                        {isTarget && <span className="pill">BEST</span>}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {tab === "timetable" && (
              <>
                <div className="day-tabs">
                  {[1, 2, 3, 4, 5].map(d => (
                    <button key={d} className={`day-tab ${selectedDay === d ? "active" : ""}`} onClick={() => setSelectedDay(d)}>
                      Day {d}
                    </button>
                  ))}
                </div>
                <div className="card">
                  <h2>Day {selectedDay} Schedule ({dayClasses.length} classes)</h2>
                  {dayClasses.length === 0 ? (
                    <p className="muted">No classes scheduled for Day {selectedDay}.</p>
                  ) : (
                    dayClasses.map((item, idx) => (
                      <div key={`${item.time}-${idx}`} className="class-item">
                        <div className="row" style={{ width: "100%" }}>
                          <span style={{ fontWeight: 800, color: "#f7d37e", fontSize: 13 }}>{item.time}</span>
                          <div style={{ display: "flex", gap: 6 }}>
                            {item.course?.roomNo && <span className="room-tag">{item.course.roomNo}</span>}
                            <span className="slot-badge">{item.slot}</span>
                          </div>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: 15, marginTop: 2 }}>
                          {cleanTitle(item.course?.courseTitle || item.course?.courseCode)}
                        </div>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {item.course?.courseCode} • {item.course?.facultyName}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}

            {tab === "calendar" && (
              <>
                <div className="card">
                  <div className="row" style={{ marginBottom: 12 }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setCalMonth(c => c.month === 0 ? { year: c.year - 1, month: 11 } : { ...c, month: c.month - 1 })}
                    >
                      ‹
                    </button>
                    <h2 style={{ margin: 0 }}>{MONTHS[calMonth.month]} {calMonth.year}</h2>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setCalMonth(c => c.month === 11 ? { year: c.year + 1, month: 0 } : { ...c, month: c.month + 1 })}
                    >
                      ›
                    </button>
                  </div>
                  <div className="cal-grid">
                    {DOW.map(d => <div key={d} className="cal-dow">{d}</div>)}
                    {calCells.map((iso, i) => {
                      if (!iso) return <div key={`e-${i}`} className="cal-cell empty" />;
                      const info = getDayInfo(iso);
                      const isOff = info.dayOrder === 0;
                      const dayNum = Number(iso.split("-")[2]);
                      const dayTasks = scheduledByDate[iso] || [];
                      const hasAssign = dayTasks.some(t => t.item.type === "ASSIGNMENT");
                      const hasExam = dayTasks.some(t => t.item.type === "EXAM");
                      const hasGeneral = dayTasks.some(t => t.item.type === "GENERAL");
                      const hasNamedEvent = Boolean(info.event && info.event !== "Saturday" && info.event !== "Sunday" && info.event !== "Holiday");
                      return (
                        <button
                          key={iso}
                          className={`cal-cell ${iso === todayIso ? "today" : ""} ${iso === selectedIso ? "selected" : ""} ${isOff ? "holiday" : ""}`}
                          onClick={() => {
                            setSelectedIso(iso);
                            setNewItem(n => ({ ...n, dueDate: iso }));
                            if (info.dayOrder >= 1 && info.dayOrder <= 5) setSelectedDay(info.dayOrder);
                          }}
                        >
                          <span className="cal-num">{dayNum}</span>
                          <div className="cal-dots">
                            {hasAssign && <span className="cal-dot dot-assignment" title="Assignment" />}
                            {hasExam && <span className="cal-dot dot-exam" title="Exam / CT" />}
                            {hasGeneral && <span className="cal-dot dot-general" title="General" />}
                            {hasNamedEvent && <span className="cal-dot dot-event" title={info.event} />}
                          </div>
                          {info.dayOrder >= 1 && info.dayOrder <= 5 ? (
                            <span className="cal-do">D{info.dayOrder}</span>
                          ) : isOff ? (
                            <span className="cal-do off">OFF</span>
                          ) : (
                            <span style={{ fontSize: 9, color: "#6f5d44" }}>—</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="card">
                  <div className="row" style={{ marginBottom: 10 }}>
                    <div>
                      <h2 style={{ margin: 0 }}>{formatReadableDate(selectedIso)}</h2>
                      <span className="muted" style={{ fontSize: 12 }}>
                        {selectedCalInfo.dayOrder >= 1 && selectedCalInfo.dayOrder <= 5
                          ? `Day Order ${selectedCalInfo.dayOrder}`
                          : selectedCalInfo.dayOrder === 0 ? "Holiday / Off" : "No Day Order"}
                      </span>
                    </div>
                    <button
                      className="btn btn-sm"
                      onClick={() => {
                        setNewItem(n => ({ ...n, dueDate: selectedIso }));
                        setShowCalAddForm(v => !v);
                      }}
                    >
                      {showCalAddForm ? "Close" : "+ Add"}
                    </button>
                  </div>

                  {selectedCalInfo.event && (
                    <div className={`event-banner ${selectedCalInfo.dayOrder === 0 ? "holiday" : ""}`}>
                      {selectedCalInfo.event}
                    </div>
                  )}

                  {showCalAddForm && (
                    <form
                      onSubmit={e => handleAddSchedule(e, selectedIso)}
                      style={{ marginBottom: 14, paddingBottom: 12, borderBottom: "1px solid rgba(212, 165, 74, 0.2)" }}
                    >
                      <input
                        className="input"
                        placeholder="Title (e.g. DSA Assignment / OS CT-1)"
                        value={newItem.title}
                        onChange={e => setNewItem({ ...newItem, title: e.target.value })}
                        required
                      />
                      <div className="row">
                        <select value={newItem.type} onChange={e => setNewItem({ ...newItem, type: e.target.value })}>
                          <option value="ASSIGNMENT">Assignment</option>
                          <option value="EXAM">Exam / CT</option>
                          <option value="GENERAL">General</option>
                        </select>
                        <select value={newItem.subjectCode} onChange={e => setNewItem({ ...newItem, subjectCode: e.target.value })}>
                          <option value="">Select Subject</option>
                          {uniqueCourses.map(([code, title]) => (
                            <option key={code} value={code}>{code} — {title}</option>
                          ))}
                        </select>
                      </div>
                      {newItem.type === "EXAM" && (
                        <div className="exam-time-hint">
                          {previewExamSlot
                            ? `Exam time auto-set to subject slot: ${previewExamSlot.time}${previewExamSlot.roomNo ? ` (${previewExamSlot.roomNo})` : ""}`
                            : "Subject not found on this Day Order — defaults to 9:00 AM"}
                        </div>
                      )}
                      <textarea
                        className="input"
                        rows="2"
                        placeholder="Notes (optional)"
                        value={newItem.notes}
                        onChange={e => setNewItem({ ...newItem, notes: e.target.value })}
                      />
                      <button className="btn">Save to {selectedIso}</button>
                    </form>
                  )}

                  {selectedCalItems.length === 0 ? (
                    <p className="muted">No assignments or exams on this date. Tap <strong>+ Add</strong> to add one.</p>
                  ) : (
                    selectedCalItems.map(({ item, idx }) => {
                      const badgeClass = item.type === "EXAM" ? "type-exam" : item.type === "GENERAL" ? "type-general" : "type-assignment";
                      const examTime = formatExamTimeLabel(item);
                      return (
                        <div key={item.externalId || idx} className="class-item" style={{ opacity: item.isCompleted ? 0.55 : 1 }}>
                          <div className="row" style={{ width: "100%" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <span className={`room-tag ${badgeClass}`}>{item.type}</span>
                              <span className="muted" style={{ fontSize: 11 }}>{item.subjectCode}</span>
                            </div>
                            {examTime && <span className="slot-badge">{examTime}</span>}
                          </div>
                          <div style={{ fontWeight: 700, fontSize: 14, textDecoration: item.isCompleted ? "line-through" : "none" }}>
                            {item.title}
                          </div>
                          {item.notes && <div className="muted" style={{ fontSize: 12 }}>{item.notes}</div>}
                          <div className="row" style={{ width: "100%", marginTop: 4 }}>
                            <button className="btn btn-secondary btn-sm" onClick={() => toggleComplete(idx)}>
                              {item.isCompleted ? "Undo" : "Mark Done"}
                            </button>
                            <button className="btn btn-secondary btn-sm" onClick={() => deleteScheduleItem(idx)}>Delete</button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}

            {tab === "schedule" && (
              <>
                <div className="row" style={{ marginBottom: 12 }}>
                  <div className="chip-row" style={{ marginBottom: 0 }}>
                    {["ALL", "EXAM", "ASSIGNMENT", "GENERAL"].map(f => (
                      <button key={f} className={`chip ${schedFilter === f ? "active" : ""}`} onClick={() => setSchedFilter(f)}>
                        {f === "ALL" ? "All" : f[0] + f.slice(1).toLowerCase()}
                      </button>
                    ))}
                  </div>
                  <button className="btn btn-sm" onClick={() => setShowAddForm(v => !v)}>
                    {showAddForm ? "Close" : "+ Add"}
                  </button>
                </div>

                {showAddForm && (
                  <form className="card" onSubmit={e => handleAddSchedule(e)}>
                    <h2>Add to Schedule</h2>
                    <input className="input" placeholder="Title (e.g. OS Unit 3 CT / DSA Lab)" value={newItem.title} onChange={e => setNewItem({ ...newItem, title: e.target.value })} required />
                    <div className="row">
                      <select value={newItem.type} onChange={e => setNewItem({ ...newItem, type: e.target.value })}>
                        <option value="ASSIGNMENT">Assignment</option>
                        <option value="EXAM">Exam / CT</option>
                        <option value="GENERAL">General</option>
                      </select>
                      <input className="input" type="date" value={newItem.dueDate} onChange={e => setNewItem({ ...newItem, dueDate: e.target.value })} />
                    </div>
                    <select value={newItem.subjectCode} onChange={e => setNewItem({ ...newItem, subjectCode: e.target.value })}>
                      <option value="">Select Subject (Optional)</option>
                      {uniqueCourses.map(([code, title]) => (
                        <option key={code} value={code}>{code} — {title}</option>
                      ))}
                    </select>
                    {newItem.type === "EXAM" && (
                      <div className="exam-time-hint">
                        {previewExamSlot
                          ? `Exam time auto-set to subject slot: ${previewExamSlot.time}${previewExamSlot.roomNo ? ` (${previewExamSlot.roomNo})` : ""}`
                          : "Subject not found on this Day Order — defaults to 9:00 AM"}
                      </div>
                    )}
                    <textarea className="input" rows="2" placeholder="Notes (syllabus, room, etc.)" value={newItem.notes} onChange={e => setNewItem({ ...newItem, notes: e.target.value })} />
                    <button className="btn">Save to Cloud Schedule</button>
                  </form>
                )}

                <div className="card">
                  <h2>Schedule ({filteredSchedule.length})</h2>
                  {filteredSchedule.length === 0 ? (
                    <p className="muted">No upcoming exams or assignments yet. Tap <strong>+ Add</strong> to track deadlines—they sync with your Android app automatically.</p>
                  ) : (
                    filteredSchedule.map(({ item, idx }) => {
                      const dueStr = item.dueTimestampMillis ? new Date(item.dueTimestampMillis).toLocaleDateString() : "No due date";
                      const badgeClass = item.type === "EXAM" ? "type-exam" : item.type === "GENERAL" ? "type-general" : "type-assignment";
                      const examTime = formatExamTimeLabel(item);
                      return (
                        <div key={item.externalId || idx} className="class-item" style={{ opacity: item.isCompleted ? 0.55 : 1 }}>
                          <div className="row" style={{ width: "100%" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <span className={`room-tag ${badgeClass}`}>{item.type}</span>
                              {examTime && <span className="slot-badge">{examTime}</span>}
                            </div>
                            <span className="muted" style={{ fontSize: 12 }}>{dueStr}</span>
                          </div>
                          <div style={{ fontWeight: 700, fontSize: 15, textDecoration: item.isCompleted ? "line-through" : "none" }}>
                            {item.title}
                          </div>
                          <div className="muted" style={{ fontSize: 12 }}>
                            {item.subjectCode}{item.notes ? ` • ${item.notes}` : ""}
                          </div>
                          <div className="row" style={{ width: "100%", marginTop: 4 }}>
                            <button className="btn btn-secondary btn-sm" onClick={() => toggleComplete(idx)}>
                              {item.isCompleted ? "Undo" : "Mark Done"}
                            </button>
                            <button className="btn btn-secondary btn-sm" onClick={() => deleteScheduleItem(idx)}>Delete</button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </>
        )}

        <nav className="nav">
          <button className={!showSettings && tab === "commute" ? "active" : ""} onClick={() => { setShowSettings(false); setTab("commute"); }}>
            {Icons.train}<span>Trains</span>
          </button>
          <button className={!showSettings && tab === "timetable" ? "active" : ""} onClick={() => { setShowSettings(false); setTab("timetable"); }}>
            {Icons.timetable}<span>Timetable</span>
          </button>
          <button className={!showSettings && tab === "calendar" ? "active" : ""} onClick={() => { setShowSettings(false); setTab("calendar"); }}>
            {Icons.calendar}<span>Calendar</span>
          </button>
          <button className={!showSettings && tab === "schedule" ? "active" : ""} onClick={() => { setShowSettings(false); setTab("schedule"); }}>
            {Icons.schedule}<span>Schedule</span>
          </button>
        </nav>
      </div>
    </>
  );
}

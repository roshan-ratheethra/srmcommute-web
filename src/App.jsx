import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { api } from "./api";
import CalendarTab from "./components/CalendarTab";
import CommuteTab from "./components/CommuteTab";
import IdTrackerTab from "./components/IdTrackerTab";
import ProfFeedTab from "./components/ProfFeedTab";
import SettingsView from "./components/SettingsView";
import TimetableTab from "./components/TimetableTab";
import { ApkDownloadLink, InstagramBrowserBanner } from "./components/ApkDownloadLink";
import { Icons } from "./components/Icons";
import {
  CarvedWoodCard,
  EtchedGoldText,
  FaqHelpModal,
  FloatingPillNav,
  WoodBackground,
  WoodBrandHeader
} from "./components/WoodTheme";
import { LATEST_APK_URL, PRIVACY_POLICY_URL, isAdminUser } from "./config";
import { useTheme } from "./themes/ThemeContext";
import DoomsdayLoginStage from "./themes/DoomsdayLoginStage";
import Doomsday3DScene from "./themes/Doomsday3DScene";
import ArcaneSmokeTransition from "./themes/ArcaneSmokeTransition";
import ArcaneClickBurst from "./themes/ArcaneClickBurst";
import WebGLErrorBoundary from "./themes/WebGLErrorBoundary";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const TAB_ORDER = ["commute", "timetable", "calendar", "proffeed", "idtracker"];

function extractToken(res) {
  return res?.token || res?.data?.token || res?.accessToken || res?.sessionCookies || res?.cookies || "";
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
  return Number.isNaN(h) || Number.isNaN(m) ? null : h * 60 + m;
}

function parseEndMin(timeStr) {
  if (!timeStr) return null;
  const parts = String(timeStr).split("-");
  if (parts.length < 2) {
    const s = parseStartMin(timeStr);
    return s != null ? s + 50 : null;
  }
  const [h, m] = parts[1].trim().split(":").map(Number);
  return Number.isNaN(h) || Number.isNaN(m) ? null : h * 60 + m;
}

function toIsoDate(y, mZero, d) {
  return `${y}-${String(mZero + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function addDaysIso(iso, days) {
  const dt = new Date(`${iso}T12:00:00`);
  dt.setDate(dt.getDate() + days);
  return toIsoDate(dt.getFullYear(), dt.getMonth(), dt.getDate());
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
    if (!Number.isNaN(dt.getTime()) && (dt.getDay() === 0 || dt.getDay() === 6) && (!dayOrder || dayOrder < 1)) {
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
    if (Number.isNaN(dt.getTime())) continue;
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
  if (Number.isNaN(aDt.getTime())) return null;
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

function deriveFallbackName(emailStr) {
  const clean = String(emailStr || "").trim().toLowerCase();
  if (clean === "rr1953@srmist.edu.in" || clean.startsWith("rr1953@")) {
    return "Roshan R Ratheethra";
  }
  if (clean.includes("@")) return clean.split("@")[0].toUpperCase();
  return clean || "Student";
}

function cleanTitle(str) {
  return String(str || "").replace(/\\-/g, "-").trim();
}

export default function App() {
  const { themeId, isDoomsday, triggerSmokeWipe } = useTheme();

  const [initialNow] = useState(() => new Date());
  const realTodayIso = toIsoDate(
    initialNow.getFullYear(),
    initialNow.getMonth(),
    initialNow.getDate()
  );
  const initialNowMin = initialNow.getHours() * 60 + initialNow.getMinutes();

  const [email, setEmail] = useState(() => localStorage.getItem("srm_email") || "");
  const [token, setToken] = useState(() => localStorage.getItem("srm_token") || "");
  const [studentName, setStudentName] = useState(() => localStorage.getItem("srm_student_name") || "");
  const [password, setPassword] = useState("");
  const [loginInput, setLoginInput] = useState(() => localStorage.getItem("srm_email") || "");

  const [tab, setTab] = useState("commute");
  const [showSettings, setShowSettings] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const prevTabRef = useRef("commute");

  const [settings, setSettings] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem("srm_settings")) || {
          boardingStation: "MKK",
          walkBufferMins: 20,
          morningPrepMins: 45,
          timingOffsetMins: 0
        }
      );
    } catch {
      return { boardingStation: "MKK", walkBufferMins: 20, morningPrepMins: 45, timingOffsetMins: 0 };
    }
  });

  const [professorRules, setProfessorRules] = useState([]);
  const [scheduledItems, setScheduledItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("srm_schedule")) || [];
    } catch {
      return [];
    }
  });

  const [anchor, setAnchor] = useState(null);
  const [timetable, setTimetable] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("srm_timetable")) || [];
    } catch {
      return [];
    }
  });
  const [calendarMap, setCalendarMap] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("srm_calendar")) || {};
    } catch {
      return {};
    }
  });

  const [devOverrideDate, setDevOverrideDate] = useState(() => {
    const savedEmail = localStorage.getItem("srm_email") || "";
    if (!isAdminUser(savedEmail)) return "";
    return localStorage.getItem("srm_dev_date") || "";
  });

  const effectiveTodayIso = isAdminUser(email) && devOverrideDate ? devOverrideDate : realTodayIso;

  const [selectedDayOverride, setSelectedDayOverride] = useState(null);
  const [calMonth, setCalMonth] = useState(() => ({
    year: initialNow.getFullYear(),
    month: initialNow.getMonth()
  }));
  const [selectedIso, setSelectedIso] = useState(realTodayIso);

  const [adminKey, setAdminKey] = useState(() => {
    const savedEmail = localStorage.getItem("srm_email") || "";
    return isAdminUser(savedEmail) ? localStorage.getItem("srm_admin_key") || "" : "";
  });
  const [stats, setStats] = useState(null);
  const [statsErr, setStatsErr] = useState("");

  const getDayInfo = useCallback(
    iso => {
      const dt = new Date(`${iso}T12:00:00`);
      const dow = dt.getDay();
      const weekendName = dow === 0 ? "Sunday" : dow === 6 ? "Saturday" : "";
      const entry = calendarMap[iso];
      if (entry) {
        const reason = entry.event || (entry.dayOrder === 0 ? weekendName || "Holiday" : "");
        return { ...entry, event: reason };
      }
      const est = estimateDayOrderFromAnchor(iso, anchor);
      return {
        dayOrder: est,
        event: est === 0 ? weekendName || "Holiday" : "",
        isHoliday: est === 0
      };
    },
    [calendarMap, anchor]
  );

  // Resolve target date (today if classes remain, else tomorrow) matching Android MainViewModel.determineTargetDate
  const resolvedCommuteTarget = useMemo(() => {
    const todayInfo = getDayInfo(effectiveTodayIso);
    const todayDO = todayInfo.dayOrder;
    const todaySlots =
      todayDO >= 1 && todayDO <= 5
        ? timetable
            .filter(s => String(s.dayOrder || "").toLowerCase() === `day ${todayDO}`)
            .sort((a, b) => (parseStartMin(a.time) ?? 9999) - (parseStartMin(b.time) ?? 9999))
        : [];

    let useTomorrow = false;
    if (todayInfo.isHoliday || !todayDO || todaySlots.length === 0) {
      useTomorrow = true;
    } else if (!(isAdminUser(email) && devOverrideDate)) {
      const maxEnd = Math.max(...todaySlots.map(s => parseEndMin(s.time) ?? 960));
      if (initialNowMin > maxEnd) useTomorrow = true;
    }

    const targetIso = useTomorrow ? addDaysIso(effectiveTodayIso, 1) : effectiveTodayIso;
    const targetInfo = getDayInfo(targetIso);
    const targetDO = targetInfo.dayOrder;
    const targetSlots =
      targetDO >= 1 && targetDO <= 5
        ? timetable
            .filter(s => String(s.dayOrder || "").toLowerCase() === `day ${targetDO}`)
            .sort((a, b) => (parseStartMin(a.time) ?? 9999) - (parseStartMin(b.time) ?? 9999))
        : [];

    const firstInPerson = targetSlots.find(s => {
      const r = String(s.course?.roomNo || "").toLowerCase();
      const t = String(s.course?.courseTitle || "").toLowerCase();
      return !r.includes("online") && !t.includes("online");
    });

    const firstClassMin = firstInPerson ? parseStartMin(firstInPerson.time) : null;

    return {
      targetIso,
      isTargetTomorrow: useTomorrow,
      targetDayOrder: targetDO,
      isTargetHoliday: Boolean(targetInfo.isHoliday || !targetDO || (targetSlots.length > 0 && !firstInPerson)),
      holidayReason:
        targetInfo.event ||
        (targetSlots.length > 0 && !firstInPerson ? "Online classes only — no commute needed" : ""),
      firstClassMin
    };
  }, [effectiveTodayIso, getDayInfo, timetable, email, devOverrideDate, initialNowMin]);

  const selectedDay =
    selectedDayOverride ??
    (resolvedCommuteTarget.targetDayOrder >= 1 && resolvedCommuteTarget.targetDayOrder <= 5
      ? resolvedCommuteTarget.targetDayOrder
      : 1);

  async function loadDashboard(userEmail, userToken) {
    setLoading(true);
    setError("");
    api.ping(userEmail).catch(() => {});

    api
      .getAnchor()
      .then(a => {
        setAnchor(a);
      })
      .catch(() => {});

    api
      .getUserData(userEmail)
      .then(d => {
        if (d?.commuteSettings) {
          setSettings(d.commuteSettings);
          localStorage.setItem("srm_settings", JSON.stringify(d.commuteSettings));
        }
        if (Array.isArray(d?.professorRules)) setProfessorRules(d.professorRules);
        if (Array.isArray(d?.scheduledItems)) {
          setScheduledItems(d.scheduledItems);
          localStorage.setItem("srm_schedule", JSON.stringify(d.scheduledItems));
        }
      })
      .catch(() => {});

    if (!userToken) {
      setLoading(false);
      return;
    }

    const onAuthErr = err => {
      if (err?.status === 401 || err?.status === 403) {
        localStorage.removeItem("srm_token");
        setToken("");
        setError("SRM Academia session expired. Please sign in again.");
      }
    };

    try {
      const [userRes, ttRes, calRes] = await Promise.allSettled([
        api.getUserDetails(userToken),
        api.getTimetable(userToken),
        api.getCalendar(userToken)
      ]);

      if (userRes.status === "fulfilled") {
        const fetchedName =
          userRes.value?.studentDetails?.Name ||
          userRes.value?.studentDetails?.["Student Name"] ||
          userRes.value?.student?.name;
        if (fetchedName && String(fetchedName).trim()) {
          const clean = String(fetchedName).trim();
          setStudentName(clean);
          localStorage.setItem("srm_student_name", clean);
        }
      } else if (userRes.reason) {
        onAuthErr(userRes.reason);
      }

      if (ttRes.status === "fulfilled") {
        const list = extractList(ttRes.value);
        if (list.length) {
          setTimetable(list);
          localStorage.setItem("srm_timetable", JSON.stringify(list));
        }
        const ttName = ttRes.value?.studentDetails?.Name || ttRes.value?.student?.name;
        if (ttName && !localStorage.getItem("srm_student_name")) {
          setStudentName(String(ttName).trim());
          localStorage.setItem("srm_student_name", String(ttName).trim());
        }
      } else if (ttRes.reason) {
        onAuthErr(ttRes.reason);
      }

      if (calRes.status === "fulfilled") {
        const map = buildCalendarMap(calRes.value);
        if (Object.keys(map).length) {
          setCalendarMap(map);
          localStorage.setItem("srm_calendar", JSON.stringify(map));
        }
      } else if (calRes.reason) {
        onAuthErr(calRes.reason);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (email && token) {
      loadDashboard(email, token);
    }
    // Initial dashboard hydration on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function syncUserData(nextSettings, nextItems) {
    if (!email) return;
    api
      .saveUserData(email, {
        commuteSettings: nextSettings,
        professorRules,
        scheduledItems: nextItems
      })
      .catch(() => {});
  }

  function resolveExamSlot(subjectCode, dateIso) {
    if (!subjectCode || !dateIso) return null;
    const info = getDayInfo(dateIso);
    if (!info?.dayOrder || info.dayOrder < 1 || info.dayOrder > 5) return null;
    const normCode = String(subjectCode).replace(/\s+/g, "").toUpperCase();
    const matches = timetable
      .filter(
        s =>
          String(s.dayOrder || "").toLowerCase() === `day ${info.dayOrder}` &&
          String(s.course?.courseCode || "").replace(/\s+/g, "").toUpperCase() === normCode
      )
      .sort((a, b) => (parseStartMin(a.time) ?? 9999) - (parseStartMin(b.time) ?? 9999));
    if (!matches.length) return null;
    const first = matches[0];
    return { time: first.time, startMin: parseStartMin(first.time), roomNo: first.course?.roomNo || "" };
  }

  const { uniqueCourses, courseNameMap } = useMemo(() => {
    const seen = new Map();
    const map = {};
    for (const item of timetable) {
      const code = item.course?.courseCode;
      if (code) {
        const title = cleanTitle(item.course?.courseTitle || code);
        if (!seen.has(code)) seen.set(code, title);
        map[String(code).trim().toUpperCase()] = title;
      }
    }
    return { uniqueCourses: Array.from(seen.entries()), courseNameMap: map };
  }, [timetable]);

  const scheduledByDate = useMemo(() => {
    const grouped = {};
    scheduledItems.forEach((item, idx) => {
      if (!item.dueTimestampMillis) return;
      const dt = new Date(Number(item.dueTimestampMillis));
      if (Number.isNaN(dt.getTime())) return;
      const iso = toIsoDate(dt.getFullYear(), dt.getMonth(), dt.getDate());
      if (!grouped[iso]) grouped[iso] = [];
      grouped[iso].push({ item, idx });
    });
    return grouped;
  }, [scheduledItems]);

  const profFeedUrgency = useMemo(() => {
    const todayMid = new Date(`${effectiveTodayIso}T00:00:00`).getTime();
    const valid = scheduledItems.filter(it => !it.isCompleted && it.dueTimestampMillis);
    const hasOverdue = valid.some(
      it => it.type === "ASSIGNMENT" && Number(it.dueTimestampMillis) < todayMid
    );
    if (hasOverdue) return "OVERDUE";
    const tomorrowIso = addDaysIso(effectiveTodayIso, 1);
    const hasDueSoon = valid.some(it => {
      const dt = new Date(Number(it.dueTimestampMillis));
      const iso = toIsoDate(dt.getFullYear(), dt.getMonth(), dt.getDate());
      return iso === effectiveTodayIso || iso === tomorrowIso;
    });
    return hasDueSoon ? "DUE_SOON" : "NONE";
  }, [scheduledItems, effectiveTodayIso]);

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    const trimmed = loginInput.trim().toLowerCase();
    if (!trimmed || !password) return;
    const cleanEmail = trimmed.includes("@") ? trimmed : `${trimmed}@srmist.edu.in`;
    setLoading(true);
    try {
      const res = await api.login(cleanEmail, password);
      const tok = extractToken(res);
      if (!tok) throw new Error("Login succeeded but no session token was returned.");
      localStorage.setItem("srm_email", cleanEmail);
      localStorage.setItem("srm_token", tok);
      if (!isAdminUser(cleanEmail)) {
        localStorage.removeItem("srm_dev_date");
        localStorage.removeItem("srm_admin_key");
        setDevOverrideDate("");
        setAdminKey("");
      }
      setEmail(cleanEmail);
      setToken(tok);
      setPassword("");
      if (isDoomsday) triggerSmokeWipe(1);
      await loadDashboard(cleanEmail, tok);
    } catch (err) {
      setError(err.message || "Login failed. Check your SRM Academia credentials.");
      setLoading(false);
    }
  }

  function saveSettings(next) {
    setSettings(next);
    localStorage.setItem("srm_settings", JSON.stringify(next));
    syncUserData(next, scheduledItems);
  }

  function createScheduledItem(formValues) {
    const dueDate = formValues.dueDate || selectedIso || effectiveTodayIso;
    const subjectCode = formValues.subjectCode || uniqueCourses[0]?.[0] || "GENERAL";
    let dueTimestampMillis = null;

    if (dueDate) {
      if (formValues.type === "EXAM") {
        const slot = resolveExamSlot(subjectCode, dueDate);
        const startMin = slot?.startMin != null ? slot.startMin : 540;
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

  function toggleComplete(idx) {
    const next = scheduledItems.map((it, i) => (i === idx ? { ...it, isCompleted: !it.isCompleted } : it));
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

  async function fetchStats() {
    if (!isAdminUser(email)) return;
    const cleanKey = adminKey.trim().replace(/^["']|["']$/g, "");
    if (!cleanKey) return;
    setStatsErr("");
    localStorage.setItem("srm_admin_key", cleanKey);
    try {
      const data = await api.getStats(cleanKey);
      setStats(data);
    } catch (err) {
      setStatsErr(err.message || "Failed to fetch live stats.");
    }
  }

  async function handleSetAnchor(anchorDateIso, dayOrder) {
    if (!isAdminUser(email)) throw new Error("Unauthorized");
    const cleanKey = adminKey.trim().replace(/^["']|["']$/g, "");
    if (!cleanKey) throw new Error("Enter ADMIN_SECRET first.");
    const res = await api.setAnchor(cleanKey, anchorDateIso, dayOrder);
    setAnchor({
      anchorDate: res.anchorDate ?? null,
      anchorDayOrder: res.anchorDayOrder ?? null
    });
  }

  function handleSetDevOverrideDate(iso) {
    if (!isAdminUser(email)) return;
    setDevOverrideDate(iso);
    localStorage.setItem("srm_dev_date", iso);
    setSelectedIso(iso);
    const dt = new Date(`${iso}T12:00:00`);
    if (!Number.isNaN(dt.getTime())) {
      setCalMonth({ year: dt.getFullYear(), month: dt.getMonth() });
    }
  }

  function handleResetDevOverrideDate() {
    setDevOverrideDate("");
    localStorage.removeItem("srm_dev_date");
    setSelectedIso(realTodayIso);
  }

  function logout() {
    localStorage.removeItem("srm_token");
    localStorage.removeItem("srm_student_name");
    localStorage.removeItem("srm_dev_date");
    setToken("");
    setStudentName("");
    setDevOverrideDate("");
    setShowSettings(false);
    setTimetable([]);
    if (isDoomsday) triggerSmokeWipe(-1);
  }

  function handleSwitchTab(nextTab) {
    if (nextTab === tab && !showSettings) return;
    const prevIdx = TAB_ORDER.indexOf(prevTabRef.current);
    const nextIdx = TAB_ORDER.indexOf(nextTab);
    const dir = nextIdx >= prevIdx ? 1 : -1;
    prevTabRef.current = nextTab;
    setShowSettings(false);
    setTab(nextTab);
    if (isDoomsday) triggerSmokeWipe(dir);
  }

  function handleToggleSettings(nextValue) {
    const resolved = typeof nextValue === "boolean" ? nextValue : !showSettings;
    if (resolved !== showSettings && isDoomsday) {
      triggerSmokeWipe(resolved ? 1 : -1);
    }
    setShowSettings(resolved);
  }

  const displayName = studentName || deriveFallbackName(email);

  // =========================================================================
  // LOGIN SCREEN
  // =========================================================================
  if (!token) {
    if (isDoomsday) {
      return (
        <>
          <DoomsdayLoginStage
            loginInput={loginInput}
            setLoginInput={setLoginInput}
            password={password}
            setPassword={setPassword}
            error={error}
            loading={loading}
            onLogin={handleLogin}
          />
          <WebGLErrorBoundary>
            <ArcaneSmokeTransition />
          </WebGLErrorBoundary>
          <ArcaneClickBurst />
        </>
      );
    }

    // Classic Wood Login Screen (Preserved 100%)
    return (
      <div className="app-viewport" data-theme="classic">
        <WoodBackground />
        <main
          className="app-shell"
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "24px 20px"
          }}
        >
          <div style={{ marginBottom: 14 }}>
            <InstagramBrowserBanner />
          </div>
          <div style={{ textAlign: "center", marginBottom: 22 }}>
            <img
              src="/logo.png"
              alt="SRMCommute"
              style={{
                width: 68,
                height: 68,
                borderRadius: 18,
                border: "1.5px solid var(--gold-bright)",
                boxShadow: "0 10px 26px rgba(0, 0, 0, 0.6)",
                marginBottom: 12
              }}
              onError={e => {
                e.currentTarget.style.display = "none";
              }}
            />
            <div>
              <EtchedGoldText size={28}>SRM COMMUTE</EtchedGoldText>
            </div>
            <div style={{ marginTop: 4, fontSize: 13, fontFamily: "Georgia, serif", color: "rgba(245, 239, 230, 0.8)" }}>
              enter SRM user ID and Password
            </div>
          </div>

          <CarvedWoodCard>
            <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <input
                className="wood-input"
                type="text"
                placeholder="NetID or SRM Email (e.g. ab1234@srmist.edu.in)"
                value={loginInput}
                onChange={e => setLoginInput(e.target.value)}
                required
              />
              <input
                className="wood-input"
                type="password"
                placeholder="Academia Password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
              {error && <div className="error-text">{error}</div>}
              <button className="wood-btn-gold" disabled={loading} style={{ height: 46, fontSize: 15 }}>
                {loading ? "Signing in to SRM Academia..." : "Sign In"}
              </button>
            </form>

            <div
              style={{
                marginTop: 12,
                paddingTop: 14,
                borderTop: "1px solid rgba(199, 150, 69, 0.24)",
                textAlign: "center"
              }}
            >
              <div className="muted-text" style={{ marginBottom: 8 }}>
                Want Wake-Up Alarms, RailOne Alerts &amp; ID Card Exit Guard?
              </div>
              <ApkDownloadLink href={LATEST_APK_URL} className="wood-btn-outline">
                <span style={{ width: 15, height: 15, display: "inline-flex" }}>{Icons.download}</span>
                <span>Download Android APK</span>
              </ApkDownloadLink>
            </div>
          </CarvedWoodCard>

          <div style={{ textAlign: "center", marginTop: 18 }}>
            <div style={{ fontSize: 11, fontFamily: "Georgia, serif", color: "rgba(245, 239, 230, 0.55)" }}>
              SRMCommute is an independent student-built companion for SRM IST KTR and is not affiliated with SRMIST.
            </div>
            <div style={{ marginTop: 8 }}>
              <a
                href={PRIVACY_POLICY_URL}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: 11.5, fontWeight: 700, color: "var(--gold-highlight)", textDecoration: "none" }}
              >
                Privacy Policy
              </a>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // =========================================================================
  // POST-LOGIN SHELL
  // =========================================================================
  const viewKey = showSettings ? "settings" : tab;

  const renderedView = showSettings ? (
    <SettingsView
      email={email}
      studentName={displayName}
      settings={settings}
      onSaveSettings={saveSettings}
      onLogout={logout}
      anchor={anchor}
      adminKey={adminKey}
      setAdminKey={setAdminKey}
      stats={stats}
      statsErr={statsErr}
      onFetchStats={fetchStats}
      onSetAnchor={handleSetAnchor}
    />
  ) : (
    <>
      {tab === "commute" && (
        <CommuteTab
          studentName={displayName}
          settings={settings}
          firstClassMin={resolvedCommuteTarget.firstClassMin ?? 480}
          hasResolvedClass={resolvedCommuteTarget.firstClassMin != null}
          isTargetHoliday={resolvedCommuteTarget.isTargetHoliday}
          holidayReason={resolvedCommuteTarget.holidayReason}
          targetDayOrder={resolvedCommuteTarget.targetDayOrder}
        />
      )}

      {tab === "timetable" && (
        <TimetableTab
          email={email}
          timetable={timetable}
          selectedDay={selectedDay}
          activeDayOrder={resolvedCommuteTarget.targetDayOrder}
          isTargetTomorrow={resolvedCommuteTarget.isTargetTomorrow}
          onSelectDay={setSelectedDayOverride}
          devOverrideDate={devOverrideDate}
          onSetDevOverrideDate={handleSetDevOverrideDate}
          onResetDevOverrideDate={handleResetDevOverrideDate}
        />
      )}

      {tab === "calendar" && (
        <CalendarTab
          todayIso={effectiveTodayIso}
          calMonth={calMonth}
          setCalMonth={setCalMonth}
          selectedIso={selectedIso}
          setSelectedIso={setSelectedIso}
          getDayInfo={getDayInfo}
          scheduledByDate={scheduledByDate}
          uniqueCourses={uniqueCourses}
          resolveExamSlot={resolveExamSlot}
          onSelectDayOrder={setSelectedDayOverride}
          onCreateScheduledItem={createScheduledItem}
          onToggleComplete={toggleComplete}
          onDeleteScheduleItem={deleteScheduleItem}
        />
      )}

      {tab === "proffeed" && (
        <ProfFeedTab
          todayIso={effectiveTodayIso}
          scheduledItems={scheduledItems}
          courseNameMap={courseNameMap}
          onToggleComplete={toggleComplete}
          onDeleteScheduleItem={deleteScheduleItem}
        />
      )}

      {tab === "idtracker" && <IdTrackerTab />}
    </>
  );

  return (
    <div className="app-viewport" data-theme={themeId}>
      {isDoomsday ? (
        <WebGLErrorBoundary fallback={<div className="doomsday-webgl-fallback-bg" aria-hidden="true" />}>
          <Doomsday3DScene activeTab={showSettings ? "settings" : tab} />
        </WebGLErrorBoundary>
      ) : (
        <WoodBackground />
      )}

      <main className="app-shell">
        <InstagramBrowserBanner />
        <WoodBrandHeader
          title={showSettings ? "SETTINGS" : "SRM COMMUTE"}
          showBackButton={showSettings}
          onBackClick={() => handleToggleSettings(false)}
          onRefreshClick={() => loadDashboard(email, token)}
          onInfoClick={() => setShowHelpModal(true)}
          onSettingsClick={() => handleToggleSettings()}
          isLoading={loading}
          settingsActive={showSettings}
        />

        {error && (
          <div style={{ padding: "0 16px 8px" }}>
            <div className="app-error-banner">{error}</div>
          </div>
        )}

        {isDoomsday ? (
          <div className="doomsday-z-stage">
            <AnimatePresence mode="wait">
              <motion.div
                key={viewKey}
                initial={{ opacity: 0, scale: 0.94, y: 16, rotateX: -5 }}
                animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: -10, rotateX: 6 }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 26,
                  mass: 0.85
                }}
                style={{ transformOrigin: "50% 18%" }}
              >
                {renderedView}
              </motion.div>
            </AnimatePresence>
          </div>
        ) : (
          renderedView
        )}
      </main>

      {!showSettings && (
        <FloatingPillNav
          activeTab={tab}
          onTabChange={handleSwitchTab}
          profFeedUrgency={profFeedUrgency}
        />
      )}

      {showHelpModal && <FaqHelpModal onClose={() => setShowHelpModal(false)} />}

      {isDoomsday && (
        <WebGLErrorBoundary>
          <ArcaneSmokeTransition />
        </WebGLErrorBoundary>
      )}
      {isDoomsday && <ArcaneClickBurst />}
    </div>
  );
}

const BASE = "https://srm-scraper-prod.onrender.com";

export function getDeviceId() {
  let id = localStorage.getItem("srm_web_device_id");
  if (!id) {
    id = "web-" + (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2));
    localStorage.setItem("srm_web_device_id", id);
  }
  return id;
}

async function req(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    const e = new Error(data.error || data.message || `HTTP ${res.status}`);
    e.status = res.status;
    throw e;
  }
  return data;
}

export const api = {
  login: (email, password) =>
    req("/api/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  ping: (email) =>
    req("/api/config/ping", {
      method: "POST",
      body: JSON.stringify({ deviceId: getDeviceId(), email, versionCode: 1, channel: "web_pwa" })
    }),
  getAnchor: () => req("/api/config/anchor"),
  setAnchor: (adminKey, anchorDate, anchorDayOrder) =>
    req("/api/config/anchor", {
      method: "POST",
      headers: { "x-admin-key": adminKey },
      body: JSON.stringify({
        anchorDate: anchorDate || null,
        anchorDayOrder: anchorDayOrder === -1 ? null : anchorDayOrder
      })
    }),
  getUserDetails: (token) => req("/api/user", { headers: { token } }),
  getTimetable: (token) => req("/api/timetable", { headers: { token } }),
  getAttendance: (token) => req("/api/attendance", { headers: { token } }),
  getMarks: (token) => req("/api/marks", { headers: { token } }),
  getCalendar: (token) => req("/api/calendar", { headers: { token } }),
  getUserData: (email) => req("/api/user-data", { headers: { "user-email": email } }),
  saveUserData: (email, payload) =>
    req("/api/user-data", { method: "PUT", headers: { "user-email": email }, body: JSON.stringify(payload) }),
  getStats: (adminKey) => req("/api/config/stats", { headers: { "x-admin-key": adminKey } }),
  getLiveTrainDelay: (trainNo, stationCode) =>
    req(`/api/train/live/${encodeURIComponent(trainNo)}?station=${encodeURIComponent(stationCode)}`)
};

export const LATEST_APK_URL =
  "https://github.com/roshan-ratheethra/srm-commute-privacy/releases/latest/download/SRMCommute-Beta.apk";

export const CHROME_APK_INTENT_URL =
  "intent://github.com/roshan-ratheethra/srm-commute-privacy/releases/latest/download/SRMCommute-Beta.apk#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fgithub.com%2Froshan-ratheethra%2Fsrm-commute-privacy%2Freleases%2Flatest%2Fdownload%2FSRMCommute-Beta.apk;end";

export const PRIVACY_POLICY_URL =
  "https://roshan-ratheethra.github.io/srm-commute-privacy/";

export const ADMIN_EMAIL = "rr1953@srmist.edu.in";

export function isAdminUser(email) {
  return typeof email === "string" && email.trim().toLowerCase() === ADMIN_EMAIL;
}

export function isInAppBrowser() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /Instagram|FBAN|FBAV/i.test(ua);
}

export function isAndroidDevice() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /Android/i.test(ua);
}

export function getChromeIntentUrl(url = LATEST_APK_URL) {
  const target = url || LATEST_APK_URL;
  if (target === LATEST_APK_URL) return CHROME_APK_INTENT_URL;
  const stripped = target.replace(/^https?:\/\//i, "");
  return `intent://${stripped}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(target)};end`;
}

export function resolveApkNavigationUrl(url = LATEST_APK_URL) {
  const fallbackUrl = url || LATEST_APK_URL;
  if (isInAppBrowser() && isAndroidDevice()) {
    return {
      href: getChromeIntentUrl(fallbackUrl),
      forceChromeIntent: true
    };
  }
  return {
    href: fallbackUrl,
    forceChromeIntent: false
  };
}

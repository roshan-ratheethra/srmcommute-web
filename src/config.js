export const LATEST_APK_URL =
  "https://github.com/roshan-ratheethra/srm-commute-privacy/releases/latest/download/SRMCommute-Beta.apk";

export const PRIVACY_POLICY_URL =
  "https://roshan-ratheethra.github.io/srm-commute-privacy/";

export const ADMIN_EMAIL = "rr1953@srmist.edu.in";

export function isAdminUser(email) {
  return typeof email === "string" && email.trim().toLowerCase() === ADMIN_EMAIL;
}

import { useEffect, useRef, useState } from "react";
import { LATEST_APK_URL, isInAppBrowser, resolveApkNavigationUrl } from "../config";
import { Icons } from "./Icons";

export function ApkDownloadLink({
  href = LATEST_APK_URL,
  className = "",
  style,
  showIcon = true,
  children
}) {
  const [starting, setStarting] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const { href: resolvedHref, forceChromeIntent } = resolveApkNavigationUrl(href);

  function handleClick(e) {
    e.stopPropagation();
    setStarting(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setStarting(false);
    }, 3000);

    if (forceChromeIntent) {
      e.preventDefault();
      window.location.href = resolvedHref;
    }
  }

  return (
    <a
      href={resolvedHref}
      target={forceChromeIntent ? undefined : "_blank"}
      rel={forceChromeIntent ? undefined : "noopener noreferrer"}
      download={forceChromeIntent ? undefined : true}
      className={`relative z-30 pointer-events-auto ${className}`.trim()}
      style={style}
      onClick={handleClick}
    >
      {starting ? (
        <>
          {showIcon && (
            <span style={{ width: 14, height: 14, display: "inline-flex" }}>{Icons.download}</span>
          )}
          <span>Starting download...</span>
        </>
      ) : (
        children
      )}
    </a>
  );
}

export function InstagramBrowserBanner() {
  if (!isInAppBrowser()) return null;

  return (
    <div className="ig-browser-banner relative z-30 pointer-events-auto" role="region" aria-label="External browser download notice">
      <div className="ig-banner-text">
        Instagram blocks APK downloads. Tap Download to open in Chrome (or tap &#8942; &#8594; Open in external browser).
      </div>
      <ApkDownloadLink className="ig-banner-btn" showIcon={false}>
        <span>Download</span>
      </ApkDownloadLink>
    </div>
  );
}

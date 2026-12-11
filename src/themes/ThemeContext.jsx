import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

const THEME_STORAGE_KEY = "srm_theme";

function readInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "classic" || saved === "doomsday") return saved;
  } catch {
    // ignore storage errors
  }
  return "doomsday";
}

const ThemeContext = createContext({
  themeId: "doomsday",
  isDoomsday: true,
  setThemeId: () => {},
  triggerClickBurst: () => {},
  registerBurstListener: () => () => {},
  triggerSmokeWipe: () => {},
  registerSmokeListener: () => () => {}
});

export function ThemeProvider({ children }) {
  const [themeId, setThemeIdState] = useState(readInitialTheme);
  const burstListenersRef = useRef(new Set());
  const smokeListenersRef = useRef(new Set());

  const setThemeId = useCallback(next => {
    const normalized = next === "classic" ? "classic" : "doomsday";
    setThemeIdState(normalized);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, normalized);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", themeId);
    document.body.setAttribute("data-theme", themeId);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", themeId === "doomsday" ? "#030705" : "#120a05");
    }
  }, [themeId]);

  const registerBurstListener = useCallback(fn => {
    burstListenersRef.current.add(fn);
    return () => {
      burstListenersRef.current.delete(fn);
    };
  }, []);

  const triggerClickBurst = useCallback(
    (x, y, options = {}) => {
      if (themeId !== "doomsday") return;
      burstListenersRef.current.forEach(fn => {
        try {
          fn(x, y, options);
        } catch {
          // ignore listener errors
        }
      });
    },
    [themeId]
  );

  const registerSmokeListener = useCallback(fn => {
    smokeListenersRef.current.add(fn);
    return () => {
      smokeListenersRef.current.delete(fn);
    };
  }, []);

  const triggerSmokeWipe = useCallback(
    (direction = 1) => {
      if (themeId !== "doomsday") return;
      smokeListenersRef.current.forEach(fn => {
        try {
          fn(direction);
        } catch {
          // ignore listener errors
        }
      });
    },
    [themeId]
  );

  const value = useMemo(
    () => ({
      themeId,
      isDoomsday: themeId === "doomsday",
      setThemeId,
      triggerClickBurst,
      registerBurstListener,
      triggerSmokeWipe,
      registerSmokeListener
    }),
    [themeId, setThemeId, triggerClickBurst, registerBurstListener, triggerSmokeWipe, registerSmokeListener]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

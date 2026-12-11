export const DEFAULT_THEME_ID = "doomsday";
export const THEME_STORAGE_KEY = "srm_theme";

export const THEMES = {
  doomsday: {
    id: "doomsday",
    name: "Doomsday",
    tagline: "Forged iron & emerald arcane energy",
  },
  classic: {
    id: "classic",
    name: "Classic Wood",
    tagline: "Original dark wood & etched gold",
  },
};

export function getSavedThemeId() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved && THEMES[saved]) return saved;
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_THEME_ID;
}

export function saveThemeId(themeId) {
  const valid = THEMES[themeId] ? themeId : DEFAULT_THEME_ID;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, valid);
  } catch {
    // Ignore storage access errors
  }
  document.documentElement.dataset.theme = valid;
  return valid;
}

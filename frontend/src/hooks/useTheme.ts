import { useCallback, useEffect, useState } from "react";
import { NATIVE_APP } from "../native";

type Theme = "light" | "dark";
const STORAGE_KEY = "hyaides:theme";
const SYSTEM_DARK = "(prefers-color-scheme: dark)";

/** The theme the user picked with the switch, if they ever did. */
function readStored(): Theme | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === "dark" || stored === "light" ? stored : null;
  } catch {
    return null;
  }
}

function systemTheme(): Theme {
  return typeof window !== "undefined" && window.matchMedia?.(SYSTEM_DARK).matches ? "dark" : "light";
}

/** The user's own choice wins. Without one, the mobile app follows the
 * phone's light/dark setting; the website stays light, as it always was. */
export function resolveTheme(): Theme {
  return readStored() ?? (NATIVE_APP ? systemTheme() : "light");
}

// In the app, apply the theme as soon as this module loads rather than
// after the first render: no flash of the light theme on a dark phone.
if (NATIVE_APP && typeof document !== "undefined") {
  document.documentElement.classList.toggle("dark", resolveTheme() === "dark");
}

/** Light/dark theme, persisted in localStorage and applied as the "dark"
 * class on <html> (Tailwind darkMode: "class"). */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(resolveTheme);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  // The phone switches theme (sunset, settings) while the app is open.
  useEffect(() => {
    if (!NATIVE_APP || !window.matchMedia) return;
    const media = window.matchMedia(SYSTEM_DARK);
    const follow = () => setThemeState(resolveTheme());
    media.addEventListener("change", follow);
    return () => media.removeEventListener("change", follow);
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    try {
      // In the app, switching back to the phone's own theme is not a
      // choice to remember: the app follows the phone again.
      if (NATIVE_APP && next === systemTheme()) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  return { theme, setTheme, toggleTheme };
}

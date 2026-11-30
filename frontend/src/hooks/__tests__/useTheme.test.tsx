import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

/** Fake `prefers-color-scheme`, switchable while the hook is mounted. */
function stubSystemTheme(dark: boolean) {
  const listeners = new Set<() => void>();
  const media = {
    matches: dark,
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  };
  vi.stubGlobal("matchMedia", () => media);
  return (next: boolean) => {
    media.matches = next;
    listeners.forEach((fn) => fn());
  };
}

/** useTheme reads its build-time flag when it is first imported. */
async function loadUseTheme(native: boolean) {
  vi.resetModules();
  if (native) vi.stubEnv("VITE_NATIVE_APP", "1");
  return (await import("../useTheme")).useTheme;
}

afterEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove("dark");
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("useTheme on the website", () => {
  it("stays light on a dark system until the user switches", async () => {
    stubSystemTheme(true);
    const useTheme = await loadUseTheme(false);
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("light");

    act(() => result.current.toggleTheme());
    expect(result.current.theme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("hyaides:theme")).toBe("dark");
  });
});

describe("useTheme in the mobile app", () => {
  it("starts with the phone's theme, before the first render", async () => {
    stubSystemTheme(true);
    const useTheme = await loadUseTheme(true);
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("dark");
    expect(localStorage.getItem("hyaides:theme")).toBeNull();
  });

  it("follows the phone when it changes theme while the app is open", async () => {
    const setSystemDark = stubSystemTheme(false);
    const useTheme = await loadUseTheme(true);
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("light");

    act(() => setSystemDark(true));
    expect(result.current.theme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("follows the phone again once the user switches back to its theme", async () => {
    const setSystemDark = stubSystemTheme(true);
    const useTheme = await loadUseTheme(true);
    const { result } = renderHook(() => useTheme());

    act(() => result.current.toggleTheme());
    expect(localStorage.getItem("hyaides:theme")).toBe("light");
    act(() => result.current.toggleTheme());
    expect(localStorage.getItem("hyaides:theme")).toBeNull();

    act(() => setSystemDark(false));
    expect(result.current.theme).toBe("light");
  });

  it("keeps the user's own choice over the phone's theme", async () => {
    const setSystemDark = stubSystemTheme(true);
    localStorage.setItem("hyaides:theme", "light");
    const useTheme = await loadUseTheme(true);
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("light");

    act(() => setSystemDark(false));
    act(() => setSystemDark(true));
    expect(result.current.theme).toBe("light");
  });
});

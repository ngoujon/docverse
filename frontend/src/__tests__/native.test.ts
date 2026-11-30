import { afterEach, describe, expect, it, vi } from "vitest";

/** native.ts reads its build-time variables when it is first imported. */
async function loadNative(env: Record<string, string>) {
  vi.resetModules();
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return import("../native");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("web build", () => {
  it("keeps the same-origin API and the page's own origin", async () => {
    const native = await loadNative({ VITE_BRAND_DOMAIN: "docverse.fr" });
    expect(native.NATIVE_APP).toBe(false);
    expect(native.API_BASE).toBe("/api");
    expect(native.publicOrigin()).toBe(window.location.origin);
    expect(native.apiUrl("/api/documents/1/file?token=t")).toBe(
      `${window.location.origin}/api/documents/1/file?token=t`,
    );
  });

  it("keeps audience measurement available", async () => {
    await loadNative({});
    const { analyticsEnabled } = await import("../utils/analytics");
    expect(analyticsEnabled).toBe(true);
  });
});

describe("mobile app build", () => {
  const env = { VITE_NATIVE_APP: "1", VITE_BRAND_DOMAIN: "docverse.fr" };

  it("talks to the public site's API", async () => {
    const native = await loadNative(env);
    expect(native.NATIVE_APP).toBe(true);
    expect(native.API_BASE).toBe("https://docverse.fr/api");
    expect(native.apiUrl("/api/documents/1/file?token=t")).toBe("https://docverse.fr/api/documents/1/file?token=t");
  });

  it("builds share links on the public site, not on the app's local origin", async () => {
    const native = await loadNative(env);
    expect(native.publicOrigin()).toBe("https://docverse.fr");
  });

  it("lets VITE_API_BASE point the app at another backend", async () => {
    const native = await loadNative({ ...env, VITE_API_BASE: "http://localhost:8000/api/" });
    expect(native.API_BASE).toBe("http://localhost:8000/api");
    expect(native.apiUrl("/api/documents/1/file")).toBe("http://localhost:8000/api/documents/1/file");
  });

  it("sends every API call to the absolute base", async () => {
    await loadNative(env);
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { api } = await import("../api/client");
    await api.oauthProviders();
    expect(fetchMock.mock.calls[0][0]).toBe("https://docverse.fr/api/auth/oauth/providers");
  });

  it("disables audience measurement", async () => {
    await loadNative(env);
    const { analyticsEnabled } = await import("../utils/analytics");
    expect(analyticsEnabled).toBe(false);
  });

  it("opens on the dashboard, and on the asked route after a reload", async () => {
    const { nativeEntryTarget } = await loadNative(env);
    expect(nativeEntryTarget({ pathname: "/", search: "", hash: "" })).toBe("/dashboard");
    expect(nativeEntryTarget({ pathname: "/index.html", search: "", hash: "" })).toBe("/dashboard");
    expect(nativeEntryTarget({ pathname: "/app/42/", search: "?c=7", hash: "#top" })).toBe("/app/42/?c=7#top");
    expect(nativeEntryTarget({ pathname: "/login", search: "", hash: "" })).toBe("/login");
  });
});

describe("safeFilename", () => {
  it("removes what a file name can't contain", async () => {
    const { safeFilename } = await import("../nativeFiles");
    expect(safeFilename("Rapport 2026.pdf")).toBe("Rapport 2026.pdf");
    expect(safeFilename("../../etc/passwd")).toBe("_.._etc_passwd");
    expect(safeFilename('a:b*c?"d".docx')).toBe("a_b_c__d_.docx");
    expect(safeFilename("...")).toBe("document");
  });
});

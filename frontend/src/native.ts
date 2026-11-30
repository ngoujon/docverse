/**
 * What changes when the same front is packaged as the Android / iOS app
 * (see mobile/): there the pages are files bundled in the app and loaded
 * from a local origin (capacitor://localhost, https://localhost), so the
 * API and the public site are no longer "this origin".
 *
 * The web build sets none of these variables and behaves exactly as before.
 */

import { BRAND } from "./brand";

/** True only in the bundle built for the mobile app (`npm run build` in mobile/). */
export const NATIVE_APP = process.env.VITE_NATIVE_APP === "1";

/** Origin of the public website, e.g. "https://docverse.fr". */
const SITE_ORIGIN = `https://${BRAND.domain}`;

/** Where the REST API lives: same origin on the web, the public site from
 * the app. VITE_API_BASE overrides it (testing the app against another
 * backend). */
export const API_BASE = (process.env.VITE_API_BASE || (NATIVE_APP ? `${SITE_ORIGIN}/api` : "/api")).replace(/\/$/, "");

/** Origin to build links meant to be opened outside the app (share links). */
export function publicOrigin(): string {
  return NATIVE_APP ? SITE_ORIGIN : window.location.origin;
}

/** Absolute URL of a path returned by the API ("/api/documents/..."). */
export function apiUrl(path: string): string {
  return new URL(path, NATIVE_APP ? new URL(API_BASE).origin : window.location.origin).href;
}

/** First page of the app for the URL it was (re)loaded at. The app's local
 * server answers every route with the home page's HTML, so the home page
 * forwards to the route actually asked for - and to the dashboard at
 * launch, the marketing landing page having no place in the app. */
export function nativeEntryTarget(location: Pick<Location, "pathname" | "search" | "hash">): string {
  const path = location.pathname.replace(/\/index\.html$/, "/");
  return path === "/" ? "/dashboard" : `${path}${location.search}${location.hash}`;
}

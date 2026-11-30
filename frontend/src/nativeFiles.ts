/**
 * Files and external pages in the mobile app, where the web ways don't
 * work: a WebView ignores `<a download>` and has no tabs. The Capacitor
 * plugins are loaded on demand, so the web bundle never downloads them.
 */

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",", 2)[1] ?? "");
    reader.onerror = () => reject(reader.error ?? new Error("Lecture du fichier impossible"));
    reader.readAsDataURL(blob);
  });
}

/** A file name safe to write in the app's cache folder. */
export function safeFilename(name: string): string {
  const cleaned = name.replace(/[/\\:*?"<>|\u0000-\u001f]/g, "_").replace(/^\.+/, "").trim();
  return cleaned || "document";
}

/** Hands `blob` to the system share sheet (save to Files, open in another
 * app, send...). */
export async function shareBlob(blob: Blob, filename: string): Promise<void> {
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import("@capacitor/filesystem"),
    import("@capacitor/share"),
  ]);
  const { uri } = await Filesystem.writeFile({
    path: safeFilename(filename),
    data: await toBase64(blob),
    directory: Directory.Cache,
  });
  try {
    await Share.share({ title: filename, files: [uri] });
  } catch (err) {
    // Closing the share sheet without choosing anything is not a failure.
    if (!/cancel/i.test(err instanceof Error ? err.message : String(err))) throw err;
  }
}

/** Opens a web page or a document in the in-app browser. */
export async function openExternal(url: string): Promise<void> {
  const { Browser } = await import("@capacitor/browser");
  await Browser.open({ url });
}

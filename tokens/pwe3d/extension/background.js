// PWE3D extension: right-click a picture or video, and it opens in the
// PWE3D 3D Studio (web/index.html, hosted wherever you put it).
const MENU_ID = "pwe3d-open";
const MAX_BYTES = 40 * 1024 * 1024; // bigger files: save them and drop them in

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "Open in PWE3D (glasses-free 3D)",
    contexts: ["image", "video"],
  });
  if (reason === "install" && !(await getStudioUrl()))
    chrome.runtime.openOptionsPage();
});

async function getStudioUrl() {
  const { studioUrl } = await chrome.storage.sync.get("studioUrl");
  return studioUrl || "";
}

chrome.action.onClicked.addListener(async () => {
  const url = await getStudioUrl();
  if (url) chrome.tabs.create({ url });
  else chrome.runtime.openOptionsPage();
});

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === MENU_ID && info.srcUrl) openInStudio(info.srcUrl);
});

function nameFrom(url, type) {
  try {
    const last = new URL(url).pathname.split("/").filter(Boolean).pop();
    if (last && /\.[a-z0-9]{2,5}$/i.test(last)) return decodeURIComponent(last);
  } catch (e) {}
  const ext = (type.split("/")[1] || "bin")
    .replace("jpeg", "jpg")
    .split(";")[0];
  return `web-${type.startsWith("video/") ? "video" : "image"}.${ext}`;
}

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Fetch the media (the extension may read any site), then hand it to the studio tab. */
async function openInStudio(srcUrl) {
  const studioUrl = await getStudioUrl();
  if (!studioUrl) return chrome.runtime.openOptionsPage();
  let payload = null;
  let problem = "";
  try {
    if (srcUrl.startsWith("blob:"))
      throw new Error(
        "This video streams in pieces, so it can't be fetched. Save or download it, then drop the file into the studio.",
      );
    const res = await fetch(srcUrl, { credentials: "include" });
    if (!res.ok) throw new Error(`The site answered ${res.status}.`);
    const blob = await res.blob();
    if (blob.size > MAX_BYTES)
      throw new Error(
        "That file is over 40 MB. Save it, then drop it into the studio.",
      );
    const type =
      blob.type ||
      (srcUrl.startsWith("data:")
        ? srcUrl.slice(5, srcUrl.indexOf(";"))
        : "image/jpeg");
    payload = {
      b64: toBase64(await blob.arrayBuffer()),
      type,
      name: nameFrom(srcUrl, type),
    };
  } catch (e) {
    problem = e && e.message ? e.message : String(e);
  }
  const tab = await chrome.tabs.create({ url: studioUrl });
  await waitForLoad(tab.id);
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: deliver,
    args: [payload, problem],
  });
}

function waitForLoad(tabId) {
  return new Promise((resolve) => {
    const done = (id, change) => {
      if (id === tabId && change.status === "complete") {
        chrome.tabs.onUpdated.removeListener(done);
        resolve();
      }
    };
    chrome.tabs.onUpdated.addListener(done);
  });
}

// Runs inside the studio page (isolated world). Waits for the studio to be
// ready, then posts the file the same way a drop would deliver it.
async function deliver(payload, problem) {
  const banner = (msg) => {
    const d = document.createElement("div");
    d.textContent = "PWE3D: " + msg;
    d.style.cssText =
      "position:fixed;left:12px;right:12px;top:12px;z-index:99999;padding:12px 14px;border-radius:10px;background:#3a1220;color:#fff;font:14px system-ui";
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 9000);
  };
  for (
    let i = 0;
    i < 150 && document.documentElement.dataset.pwe3dReady !== "1";
    i++
  )
    await new Promise((r) => setTimeout(r, 100));
  if (document.documentElement.dataset.pwe3dReady !== "1")
    return banner(
      "this page isn't the PWE3D studio. Check the studio address in the extension's options.",
    );
  if (!payload)
    return banner(problem || "couldn't fetch that picture or video.");
  const bin = atob(payload.b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const file = new File([bytes], payload.name, { type: payload.type });
  window.postMessage(
    { type: "pwe3d:file", blob: file, name: payload.name },
    location.origin,
  );
}

// Exposed for automated tests (service worker scope).
self.pwe3dOpenInStudio = openInStudio;

const input = document.getElementById("url");
const status = document.getElementById("status");
chrome.storage.sync.get("studioUrl").then(({ studioUrl }) => {
  input.value = studioUrl || "";
});
document.getElementById("save").addEventListener("click", async () => {
  let url;
  try {
    url = new URL(input.value.trim());
  } catch (e) {
    status.textContent =
      "That isn't a full web address (it should start with https://).";
    return;
  }
  if (!/^https?:$/.test(url.protocol)) {
    status.textContent = "Use an http or https address.";
    return;
  }
  await chrome.storage.sync.set({ studioUrl: url.href });
  status.textContent = "Saved.";
});

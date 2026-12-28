// The all-in-one app page (app.html): save, share and copy buttons.
// Nothing is sent from here; sharing opens the device's own share sheet.
const $ = (id) => document.getElementById(id);
const LINK = "https://quantumnurobot.github.io/rea/app.html";
const TEXT =
  "PWE App: practice memecoin trading. Four questions to sign up, starts with practice money. Not proven to make money.";

const say = (text) => ($("said").textContent = text);

if (navigator.share) $("share-link").hidden = false;
$("share-link").addEventListener("click", async () => {
  try {
    await navigator.share({ title: "PWE App", text: TEXT, url: LINK });
  } catch (e) {
    if (e.name !== "AbortError") say("Sharing didn't open. Copy the link.");
  }
});
$("copy-link").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(LINK);
    say("Link copied.");
  } catch {
    say(`Could not copy. The link is ${LINK}`);
  }
});

function saved() {
  $("install").hidden = true;
  $("install-help").hidden = true;
  $("installed").hidden = false;
}
if (matchMedia("(display-mode: standalone)").matches || navigator.standalone)
  saved();

// Chrome and Edge offer a real install button; others get the written steps.
let offer = null;
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  offer = e;
  $("install").hidden = false;
  $("install-help").hidden = true;
});
$("install").addEventListener("click", async () => {
  if (!offer) return;
  const asked = offer;
  offer = null; // the browser lets each offer be used once
  $("install").hidden = true;
  await asked.prompt();
  const { outcome } = await asked.userChoice;
  if (outcome !== "accepted") $("install-help").hidden = false;
});
addEventListener("appinstalled", saved);

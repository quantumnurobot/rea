// 🎬 PakWonE 3D Studio inside the terminal (Eugenius, 2027-01-02: "add my app
// PWE 3D Studio to the terminal as a separate tab"). The button opens the
// studio (vendor/pwe3d) in a page over the terminal, which keeps running
// underneath; ✕ goes back. The studio loads the first time it is opened.

const $ = (id) => document.getElementById(id);
function show(on) {
  const box = $("studio3d");
  if (on && !$("studio3d-frame").src) $("studio3d-frame").src = "vendor/pwe3d/index.html";
  box.hidden = !on;
  $("studio3d-btn").setAttribute("aria-pressed", String(on));
}
$("studio3d-btn").addEventListener("click", () => show($("studio3d").hidden));
$("studio3d-close").addEventListener("click", () => show(false));
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("studio3d").hidden) show(false);
});
if (/[?&#]studio3d\b/.test(location.search + location.hash)) show(true);

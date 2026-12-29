// The share page (invite.html): print and copy buttons.
const $ = (id) => document.getElementById(id);
const LINK = "https://quantumnurobot.github.io/rea/start.html";

async function copy(button, text) {
  const was = button.textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "Copied";
  } catch {
    button.textContent = "Could not copy. Select the text instead";
  }
  setTimeout(() => (button.textContent = was), 2500);
}
$("print").addEventListener("click", () => print());
$("copy-link").addEventListener("click", (e) => copy(e.target, LINK));
$("copy-reply").addEventListener("click", (e) =>
  copy(e.target, $("reply").value),
);

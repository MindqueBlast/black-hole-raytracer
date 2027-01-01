import "./platform.js";

document.getElementById('retry-render').href = location.href;
const request = new URLSearchParams(location.search);
const inclination = Math.round((Number(request.get("tilt")) * 180) / Math.PI);
const plate = [12, 22, 48, 72].includes(inclination)
  ? "/views/" + inclination + ".webp"
  : "/research/F1-render.png";
if (request.has("scene"))
  document.querySelector(".sky-loading").style.backgroundImage =
    'url("' + plate + '")';
import("./main.js").catch((error) => {
  console.error(error);
  document.querySelector(".sky-loading")?.remove();
  document.getElementById("viewport-error").hidden = false;
  document
    .querySelectorAll(
      ".observe-tools button, .viewport-panel button, .viewport-panel select, #instrument-controls input",
    )
    .forEach((control) => {
      control.disabled = true;
    });
});
const files = document.querySelector(".files");
if (files) {
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".files summary")) files.open = false;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && files.open) {
      files.open = false;
      files.querySelector("summary").focus();
    }
  });
}
let hideControls;
function revealControls() {
  document.body.classList.remove("idle");
  clearTimeout(hideControls);
  if (document.body.classList.contains("focus-view")) {
    hideControls = setTimeout(() => {
      if (
        !document.querySelector("dialog[open],#trace-pixel[aria-pressed=true]")
      )
        document.body.classList.add("idle");
    }, 2400);
  }
}
for (const event of ["pointermove", "pointerdown", "keydown", "click"])
  document.addEventListener(event, revealControls, { passive: true });

import { initTheme } from "./ui/theme.js";
import { initMotion } from "./ui/motion.js";

initTheme();
initMotion();

const page =
  (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "") ||
  "index";
document.body.dataset.page = page === "index" ? "home" : page;

const dialog = document.getElementById("figure-dialog");
if (dialog && typeof dialog.showModal === "function") {
  const figures = [...document.querySelectorAll(".figure-open")];
  const frame = dialog.querySelector(".figure-window");
  const image = frame.querySelector("img");
  const zoom = dialog.querySelector("#figure-zoom");
  let current = 0;

  function setZoom(active, x = 0.5, y = 0.5) {
    frame.classList.toggle("zoomed", active);
    zoom.textContent = active ? "Fit figure" : "Zoom 2×";
    frame.scrollLeft = frame.scrollWidth * x - frame.clientWidth / 2;
    frame.scrollTop = frame.scrollHeight * y - frame.clientHeight / 2;
  }

  function showFigure(index) {
    current = (index + figures.length) % figures.length;
    const link = figures[current];
    dialog.querySelector("h2").textContent = link.dataset.title;
    dialog.querySelector("p").textContent = link.dataset.caption;
    image.src = link.href;
    document.getElementById("save-figure").href = link.href;
    image.alt = link.querySelector("img").alt;
    setZoom(false);
  }

  figures.forEach((link, index) =>
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      event.preventDefault();
      showFigure(index);
      dialog.showModal();
    }),
  );
  dialog.querySelectorAll("[data-step]").forEach((button) => {
    button.onclick = () => showFigure(current + Number(button.dataset.step));
  });
  zoom.onclick = () => setZoom(!frame.classList.contains("zoomed"));
  image.onclick = (event) => {
    const rect = image.getBoundingClientRect();
    setZoom(
      !frame.classList.contains("zoomed"),
      (event.clientX - rect.left) / rect.width,
      (event.clientY - rect.top) / rect.height,
    );
  };
  dialog.addEventListener("keydown", (event) => {
    if (frame.classList.contains("zoomed")) return;
    if (event.key === "ArrowRight") showFigure(current + 1);
    if (event.key === "ArrowLeft") showFigure(current - 1);
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}
const nav = document.querySelector(".site-nav");
const menu = document.querySelector(".menu-toggle");
menu.onclick = () =>
  menu.setAttribute("aria-expanded", String(nav.classList.toggle("open")));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    menu.click();
    menu.focus();
  }
});
document.addEventListener("click", (event) => {
  if (nav.classList.contains("open") && !event.target.closest(".site-header"))
    menu.click();
});
import { initEntrances } from "./ui/entrances.js";
initEntrances();

const commands = document.querySelector('[data-page="reproducibility"] pre');
if (commands && navigator.clipboard?.writeText) {
  const block = document.createElement("div");
  block.className = "command-block";
  const bar = document.createElement("div");
  bar.className = "command-bar";
  bar.textContent = "Terminal";
  const copy = document.createElement("button");
  copy.type = "button";
  copy.textContent = "Copy commands";
  copy.setAttribute("aria-live", "polite");
  let reset;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(commands.textContent);
      copy.textContent = "Copied";
    } catch {
      window.getSelection().selectAllChildren(commands);
      copy.textContent = "Text selected";
    }
    clearTimeout(reset);
    reset = setTimeout(() => (copy.textContent = "Copy commands"), 1600);
  };
  commands.before(block);
  bar.append(copy);
  block.append(bar, commands);
}

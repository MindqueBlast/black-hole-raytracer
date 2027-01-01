import { encodeConfiguration, readSnapshot } from "../physics/configuration.js";

const cover = document.querySelector(".home-hero");
const image = cover.querySelector(".hero-render img");
const lens = cover.querySelector(".lens");
const inspect = cover.querySelector(".inspect");
const copy = cover.querySelector(".hero-copy");
const open = cover.querySelector(".scene-link");
const buttons = [...cover.querySelectorAll("[data-degrees]")];
let selected = buttons.find(
  (button) => button.getAttribute("aria-pressed") === "true",
);
let settings, sky;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
if (!reduced.matches) {
  try {
    if (
      !document.referrer.startsWith(location.origin) &&
      !sessionStorage.getItem("bho-arrived")
    ) {
      cover.classList.add("first-light");
      sessionStorage.setItem("bho-arrived", "1");
    }
  } catch {}
}
// Carry the disk phase into the live renderer. Inspection always opens the
// exact stored capture instead, so it remains reproducible.
copy.querySelector('a').addEventListener('click',()=>{
  if(!settings)return;
  const params=new URLSearchParams(new URL(open.href).search);
  params.set('time',String(sky?.currentTime() ?? settings.time));
  if(!reduced.matches && document.querySelector('#sky-pause').getAttribute('aria-pressed')!=='true')params.set('play','1');
  copy.querySelector('a').href='/observe.html?'+params;
});
function syncScene() {
  const tilt = (Number(selected.dataset.degrees) * Math.PI) / 180;
  if (!settings) return;
  const query = encodeConfiguration({ ...settings, tilt, scale: 0.8 });
  open.href = "/observe.html?" + query;
  copy.querySelector("a").href = open.href + "&play=1";
}
fetch("/research/F1-render.json")
  .then((res) => res.json())
  .then((data) => {
    settings = readSnapshot(data);
    syncScene();
    if (!reduced.matches && !navigator.connection?.saveData) {
      const start = () =>
        import("./sky.js")
          .then(({ makeSky }) => {
            sky = makeSky(cover, data, Number(selected.dataset.degrees));
          })
          .catch(() => {}); // still captures remain interactive without WebGL
      if (window.requestIdleCallback)
        requestIdleCallback(start, { timeout: 1800 });
      else setTimeout(start, 500);
    }
  })
  .catch(() => {}); // Keep the standard Observe link if the capture metadata is unavailable.

function choose(button) {
  lens.hidden = true;
  if (button === selected) return;
  selected = button;
  for (const item of buttons)
    item.setAttribute("aria-pressed", String(item === button));
  const degrees = button.dataset.degrees;
  cover.querySelector(".view-data strong").textContent =
    degrees + "° inclination";
  sky?.turn(Number(degrees));
  image.src = button.querySelector("img").src;
  image.alt = "Ray-traced black hole at " + degrees + " degrees above the disk";
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    image.getAnimations().forEach((a) => a.cancel());
    image.animate([{ opacity: 0.78 }, { opacity: 1 }], { duration: 170 });
  }
  syncScene();
}
buttons.forEach((button, index) => {
  button.onclick = () => choose(button);
  button.onkeydown = (event) => {
    const delta = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!delta) return;
    event.preventDefault();
    const next = buttons[(index + delta + buttons.length) % buttons.length];
    next.focus();
    choose(next);
  };
});
function toggle() {
  const active = cover.classList.toggle("inspecting");
  inspect.setAttribute("aria-pressed", String(active));
  inspect.querySelector("span").textContent = active
    ? "Show title"
    : "Inspect image";
  copy.inert = active;
  sky?.refresh();
  lens.hidden = true;
}
inspect.onclick = toggle;
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && copy.inert) {
    toggle();
    inspect.focus({ preventScroll: true });
  }
});

// Match the exact object-fit:cover crop, including the wider mobile image.
function magnify(event) {
  if (
    !copy.inert ||
    event.target.closest("a,button,.view-strip") ||
    !image.naturalWidth
  ) {
    lens.hidden = true;
    return;
  }
  const box = image.getBoundingClientRect();
  const area = cover.getBoundingClientRect();
  const scale = Math.max(
    box.width / image.naturalWidth,
    box.height / image.naturalHeight,
  );
  const w = image.naturalWidth * scale,
    h = image.naturalHeight * scale;
  const x = event.clientX - area.left,
    y = event.clientY - area.top;
  const u = event.clientX - box.left + (w - box.width) / 2,
    v = event.clientY - box.top + (h - box.height) / 2;
  lens.hidden = false;
  lens.style.transform =
    "translate(" + x + "px," + y + "px) translate(-50%,-50%)";
  lens.style.backgroundImage = 'url("' + image.src + '")';
  lens.style.backgroundSize = w * 2 + "px " + h * 2 + "px";
  lens.style.backgroundPosition =
    "calc(50% + " + (w - u * 2) + "px) calc(50% + " + (h - v * 2) + "px)";
}
cover.addEventListener("pointermove", magnify);
cover.addEventListener("pointerdown", magnify);
for (const name of ["pointerleave", "pointercancel", "pointerup"])
  cover.addEventListener(name, () => (lens.hidden = true));

// Horizontal gestures browse the plates. Keep vertical scrolling and pinch zoom native.
let swipe;
cover.addEventListener("pointerdown", (event) => {
  if (
    !event.isPrimary ||
    event.pointerType !== "touch" ||
    copy.inert ||
    event.target.closest("a,button")
  ) {
    swipe = null;
    return;
  }
  swipe = [event.clientX, event.clientY];
});
cover.addEventListener("pointercancel", () => {
  swipe = null;
});
cover.addEventListener("pointerup", (event) => {
  if (!swipe) return;
  const dx = event.clientX - swipe[0],
    dy = event.clientY - swipe[1];
  swipe = null;
  if (Math.abs(dx) < 45 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
  const next = Math.min(
    buttons.length - 1,
    Math.max(0, buttons.indexOf(selected) - Math.sign(dx)),
  );
  choose(buttons[next]);
});

import { tracePixel } from "../physics/pixel.js";
import { downloadBlob } from "./download.js";

export function initPhoton(canvas, uniforms) {
  const panel = canvas.closest(".viewport-panel");
  const trigger = document.getElementById("trace-pixel");
  const dialog = document.createElement("dialog");
  dialog.id = "photon";
  dialog.setAttribute("aria-labelledby", "photon-result");
  dialog.innerHTML = `<form method="dialog"><button class="action compact">Close</button></form>
 <h2 id="photon-result"></h2><div class="ray-chart"></div>
 <label for="ray-step">Integration step</label><output for="ray-step"></output>
 <input type="range" min="0" step="1" id="ray-step">
 <p class="crossings"></p><p class="method">The CPU follows the selected camera ray in its orbital plane, beyond any disk emission. Near the capture threshold, GPU rounding can change its outcome.</p>
 <div class="button-row"><button class="action primary" id="pick-again">Trace another</button><button class="action" id="save-ray">Download SVG</button><a class="action" href="/guide.html">How it works ↗</a></div>`;
  panel.append(dialog);
  const cursor = document.createElement("span");
  cursor.className = "ray-cursor";
  cursor.hidden = true;
  canvas.after(cursor);
  const hint = document.getElementById("canvas-instructions");
  const original = hint.textContent;
  let active = false,
    x = 0.5,
    y = 0.5;
  function point(a, b) {
    x = Math.max(0, Math.min(1, a));
    y = Math.max(0, Math.min(1, b));
    cursor.style.left = x * 100 + "%";
    cursor.style.top = y * 100 + "%";
  }
  function arm(on) {
    if (on && document.querySelector("#compare[aria-pressed=true]"))
      document.getElementById("compare").click();
    active = on;
    cursor.hidden = !on;
    trigger.setAttribute("aria-pressed", String(on));
    trigger.textContent = on ? "Cancel trace" : "Trace a photon";
    hint.textContent = on
      ? "Choose a pixel, or use arrows and Enter."
      : original;
    canvas.classList.toggle("targeting", on);
    if (on) {
      point(x, y);
      canvas.focus({ preventScroll: true });
    }
  }
  trigger.onclick = () => arm(!active);
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && active) {
        arm(false);
        event.stopPropagation();
      }
    },
    true,
  );
  document
    .getElementById("compare")
    .addEventListener("click", () => arm(false));
  function run() {
    arm(false);
    const val = (k) => uniforms[k].value;
    const horizonEnabled = val("uHorizonEnabled");
    const diagnostic = val("uDiagnostic");
    const ray = tracePixel({
      x,
      y,
      width: canvas.width,
      height: canvas.height,
      mass: val("uMass"),
      tilt: val("uCameraTilt"),
      orbit: val("uCameraOrbit"),
      distance: val("uCameraDist"),
      escapeRadius: val("uEscapeRadius"),
      horizonEnabled,
      inner: val("uDiskInner"),
      outer: val("uDiskOuter"),
      diagnostic,
    });
    const { points, crossings, outcome, steps } = ray;
    const title =
      {
        captured: horizonEnabled
          ? "Captured at the horizon"
          : "Reached the central cutoff",
        escaped: "Escaped the scene",
        exhausted: "Step limit reached",
        invalid: "Numerical limit reached",
      }[outcome] || outcome;
    dialog.querySelector("h2").textContent = title;
    const xs = points.map((p) => p.x),
      ys = points.map((p) => p.y);
    const left = Math.min(-2, ...xs),
      right = Math.max(2, ...xs),
      top = Math.min(-2, ...ys),
      bottom = Math.max(2, ...ys);
    const s = Math.min(430 / (right - left), 210 / (bottom - top));
    const cx = 240 - ((left + right) * s) / 2,
      cy = 142 - ((top + bottom) * s) / 2;
    const pos = (p) => [cx + p.x * s, cy + p.y * s].map((k) => k.toFixed(3));
    const dot = (p, r, color) =>
      `<circle cx="${pos(p)[0]}" cy="${pos(p)[1]}" r="${r}" fill="${color}"/>`;
    const chart = dialog.querySelector(".ray-chart");
    chart.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ray path from camera to termination" viewBox="0 0 480 292" width="960" height="584">
   <rect width="480" height="292" rx="6" fill="#0c0b10"/>
   <g font-family="sans-serif" font-size="12" fill="#efe3d6"><text x="14" y="19">${title} · pixel ${ray.px}, ${ray.py} / ${ray.width} × ${ray.height}</text>
   <text x="14" y="278">Camera (white) · Photon sphere (dashed) · Radius in rₛ</text></g>
   <circle cx="${cx}" cy="${cy}" r="${s * 1.5}" fill="none" stroke="#af9b8b" stroke-dasharray="3 3"/>
   ${horizonEnabled ? `<circle cx="${cx}" cy="${cy}" r="${s}" fill="black" stroke="#866549"/>` : ""}
   <path d="M${points.map(pos).join("L")}" stroke="#ffbd87" stroke-width="1.6" fill="none"/>
   ${dot(points[0], 4, "white")}${crossings.map((p) => dot(p, 3, "#7ce1ff")).join("")}
   <circle class="probe" r="4" fill="#ffb37b" stroke="#fff"/></svg>`;
    const scrub = dialog.querySelector("input");
    scrub.max = points.length - 1;
    scrub.value = scrub.max;
    scrub.oninput = () => {
      const p = points[scrub.value];
      const probe = chart.querySelector(".probe");
      probe.setAttribute("cx", pos(p)[0]);
      probe.setAttribute("cy", pos(p)[1]);
      dialog.querySelector("output").textContent =
        scrub.value + " / " + steps + " · " + p.r.toFixed(3) + " rₛ";
    };
    scrub.oninput();
    const min = Math.min(...points.map((p) => p.r));
    dialog.querySelector(".crossings").textContent =
      "Minimum sampled radius " +
      min.toFixed(3) +
      " rₛ. " +
      (diagnostic
        ? "Disk disabled in diagnostic mode."
        : crossings.length
          ? "Disk crossings (blue) at " +
            crossings.map((p) => p.r.toFixed(3) + " rₛ").join(", ") +
            "."
          : "No disk crossings.");
    dialog.querySelector("#save-ray").onclick = () =>
      downloadBlob(
        "photon-" + ray.px + "-" + ray.py + ".svg",
        new Blob([chart.innerHTML], { type: "image/svg+xml" }),
      );
    dialog.showModal();
  }
  dialog.querySelector("#pick-again").onclick = () => {
    dialog.close();
    arm(true);
  };
  canvas.addEventListener(
    "keydown",
    (e) => {
      if (!active) return;
      const d = e.shiftKey ? 1 : 10;
      if (e.key === "Enter" || e.key === " ") run();
      else if (e.key === "Escape") arm(false);
      else if (e.key.startsWith("Arrow"))
        point(
          x + ({ ArrowRight: d, ArrowLeft: -d }[e.key] || 0) / canvas.width,
          y + ({ ArrowDown: d, ArrowUp: -d }[e.key] || 0) / canvas.height,
        );
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
  function aim(e) {
    const b = canvas.getBoundingClientRect();
    point((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
  }
  // A tap traces a pixel. A drag remains exclusively a camera gesture.
  let press;
  canvas.addEventListener("pointermove", (e) => {
    if (active) aim(e);
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 5)
      press = null;
  });
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      press = null;
      if (
        !e.isPrimary ||
        e.button !== 0 ||
        document.querySelector("#compare[aria-pressed=true]")
      )
        return;
      press = { x: e.clientX, y: e.clientY, id: e.pointerId };
      if (active) {
        e.stopImmediatePropagation();
        aim(e);
      }
    },
    true,
  );
  canvas.addEventListener("pointercancel", () => {
    press = null;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (press?.id !== e.pointerId) return;
    const tap = Math.hypot(e.clientX - press.x, e.clientY - press.y) <= 5;
    press = null;
    if (tap) {
      aim(e);
      run();
    }
  });
}

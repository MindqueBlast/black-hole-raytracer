import * as THREE from "three";
import { vertexShader, fragmentShader } from "../shader.js";

// One shallow scene using the same solver as Observe. Preserve the published
// still underneath it for reduced motion, close inspection and slow devices.
export function makeSky(cover, data, angle) {
  const canvas = document.createElement("canvas");
  canvas.className = "moving-sky";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    alpha: false,
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return;
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl });
  const p = data.physical;
  const width = Math.min(
    1600,
    Math.max(960, Math.round(innerWidth * devicePixelRatio)),
  );
  const height = Math.round((width * 799) / 1381);
  renderer.setSize(width, height, false);
  const values = {
    uResolution: new THREE.Vector2(width, height),
    uTime: data.presentation.time,
    uMass: p.mass,
    uDiskInner: p.diskInner,
    uDiskOuter: p.diskOuter,
    uCameraDist: p.cameraDistance,
    uEscapeRadius: p.escapeRadius,
    uCameraOrbit: p.cameraOrbitRad,
    uCameraTilt: (angle * Math.PI) / 180,
    uDopplerEnabled: p.dopplerEnabled,
    uHorizonEnabled: p.horizonEnabled,
    uDiagnostic: 0,
    uProbePosition: new THREE.Vector3(),
    uProbeVelocity: new THREE.Vector3(),
  };
  const uniforms = Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, { value }]),
  );
  const scene = new THREE.Scene(),
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    }),
  );
  scene.add(mesh);
  cover.querySelector(".hero-render").append(canvas);
  const pause = document.getElementById("sky-pause");
  let paused = false;
  pause.onclick = () => {
    paused = !paused;
    pause.textContent = paused ? "Resume motion" : "Pause motion";
    pause.setAttribute("aria-pressed", String(paused));
    refresh();
  };
  const reduce = matchMedia("(prefers-reduced-motion:reduce)");
  let visible = false,
    frame = 0,
    last = 0,
    slow = 0,
    failed = false;
  let start = angle,
    target = angle,
    changed = 0;
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const elapsed = now - last;
    if (elapsed < 1000 / (changed ? 30 : 16)) return;
    if (last && elapsed > 135) slow++;
    else slow = Math.max(0, slow - 1);
    if (slow >= 3) {
      failed = true;
      refresh();
      return;
    }
    if (changed) {
      const t = Math.min(1, (now - changed) / 490);
      uniforms.uCameraTilt.value =
        ((start + (target - start) * t * t * (3 - 2 * t)) * Math.PI) / 180;
      if (t >= 1) changed = 0;
    }
    if (last) uniforms.uTime.value += Math.min(elapsed, 90) * 0.0007;
    renderer.render(scene, camera);
    last = now;
    if (!failed) canvas.classList.add("ready");
  }
  function refresh() {
    cancelAnimationFrame(frame);
    last = 0;
    pause.hidden =
      failed || reduce.matches || cover.classList.contains("inspecting");
    if (
      paused ||
      failed ||
      reduce.matches ||
      !visible ||
      document.hidden ||
      cover.classList.contains("inspecting")
    ) {
      canvas.classList.remove("ready");
      return;
    }
    frame = requestAnimationFrame(tick);
  }
  renderer.debug.onShaderError = () => {
    failed = true;
    refresh();
  };
  canvas.addEventListener("webglcontextlost", () => {
    failed = true;
    refresh();
  });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  });
  observer.observe(cover);
  reduce.addEventListener("change", refresh);
  document.addEventListener("visibilitychange", refresh);
  return {
    refresh,
    currentTime() {
      return canvas.classList.contains("ready") ? uniforms.uTime.value : data.presentation.time;
    },
    turn(degrees) {
      start = (uniforms.uCameraTilt.value * 180) / Math.PI;
      target = degrees;
      changed = performance.now();
    },
  };
}

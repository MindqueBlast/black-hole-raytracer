import { initPhoton } from './ui/photon.js';
import * as THREE from 'three';
import { vertexShader, fragmentShader } from './shader.js';
import { clampScene } from './physics/disk.js';
import {
  MODEL_ID,
  DEFAULT_MAX_STEPS,
  MASS_SLIDER_MAX,
  MASS_SLIDER_MIN,
  VALIDATED_CAM_OVER_M,
} from './physics/model.js';
import { buildExportMetadata } from './physics/exportSchema.js';
import { initObservation } from './ui/observation.js';
import { downloadBlob } from './ui/download.js';
import { criticalImpactParameter } from './physics/geodesic.js';
import { initTour } from './ui/tour.js';
import { initWorkbench } from './ui/workbench.js';
import { showToast } from './ui/toast.js';
import { initCompare } from './ui/compare.js';

const canvas = document.getElementById('raytracer-canvas');
const container = document.getElementById('canvas-container');
const fpsCounter = document.getElementById('fps-counter');
const rsDisplay = document.getElementById('rs-display');
const rpDisplay = document.getElementById('rp-display');
const pauseBadge = document.getElementById('pause-badge');

const sliderMass = document.getElementById('slider-mass');
const sliderDiskInner = document.getElementById('slider-disk-inner');
const sliderDiskOuter = document.getElementById('slider-disk-outer');
const sliderTilt = document.getElementById('slider-tilt');

const inputMass = document.getElementById('input-mass');
const inputDiskInner = document.getElementById('input-disk-inner');
const inputDiskOuter = document.getElementById('input-disk-outer');
const inputTilt = document.getElementById('input-tilt');

const valMass = document.getElementById('val-mass');
const valDiskRange = document.getElementById('val-disk-range');
const valTilt = document.getElementById('val-tilt');

const toggleDoppler = document.getElementById('toggle-doppler');
const toggleHorizonOff = document.getElementById('toggle-horizon-off');
const btnPlayPause = document.getElementById('btn-play-pause');
const btnReset = document.getElementById('btn-reset');
const btnExport = document.getElementById('btn-export');
const btnHelp = document.getElementById('btn-help');
const playIcon = document.getElementById('play-icon');
const pauseIcon = document.getElementById('pause-icon');
const playPauseLabel = document.getElementById('play-pause-label');

const presetReference = document.getElementById('preset-reference');
const presetInclined = document.getElementById('preset-inclined');
const presetHorizonOff = document.getElementById('preset-horizon-off');
const resButtons = document.querySelectorAll('.res-btn');

const infoCamDist = document.getElementById('info-cam-dist');
const infoCamOrbit = document.getElementById('info-cam-orbit');
const infoDisk = document.getElementById('info-disk');
const infoDoppler = document.getElementById('info-doppler');
const infoHorizon = document.getElementById('info-horizon');
const infoRs = document.getElementById('info-rs');
const infoRph = document.getElementById('info-rph');
const infoRisco = document.getElementById('info-risco');
const infoBc = document.getElementById('info-bc');
const infoEscape = document.getElementById('info-escape');
const infoResolution = document.getElementById('info-resolution');
const infoScale = document.getElementById('info-scale');
const infoMaxSteps = document.getElementById('info-max-steps');
const infoModelId = document.getElementById('info-model-id');
const scienceWarnings = document.getElementById('science-warnings');

let isPaused = false;
let needsRender = true;
const clock = new THREE.Clock();
let accumulatedTime = 0;
let frameCount = 0;
let lastFpsUpdate = 0;
let renderScale = 0.8;

let camOrbit = 0.0;
let camTilt = THREE.MathUtils.degToRad(8);
const minTilt = -1.48;
const maxTilt = 1.48;

let drag = null;

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  alpha: false,
  preserveDrawingBuffer: true,
});

const initialScene = clampScene({
  mass: parseFloat(sliderMass.value),
  diskInner: parseFloat(sliderDiskInner.value) * 2 * parseFloat(sliderMass.value),
  diskOuter: parseFloat(sliderDiskOuter.value) * 2 * parseFloat(sliderMass.value),
  cameraDist: 16 * parseFloat(sliderMass.value),
  minCameraFloor: 16 * parseFloat(sliderMass.value),
  minEscapeFloor: 30 * parseFloat(sliderMass.value),
});

const uniforms = {
  uDiagnostic: { value: 0 },
  uProbePosition: { value: new THREE.Vector3() },
  uProbeVelocity: { value: new THREE.Vector3() },
  uResolution: { value: new THREE.Vector2() },
  uTime: { value: 0.0 },
  uMass: { value: initialScene.mass },
  uDiskInner: { value: initialScene.diskInner },
  uDiskOuter: { value: initialScene.diskOuter },
  uCameraTilt: { value: camTilt },
  uCameraOrbit: { value: camOrbit },
  uCameraDist: { value: initialScene.cameraDist },
  uEscapeRadius: { value: initialScene.escapeRadius },
  uDopplerEnabled: { value: toggleDoppler.checked },
  uHorizonEnabled: { value: !toggleHorizonOff.checked },
};

const geometry = new THREE.PlaneGeometry(2, 2);
const material = new THREE.ShaderMaterial({
  vertexShader,
  fragmentShader,
  uniforms,
  depthWrite: false,
  depthTest: false,
});
scene.add(new THREE.Mesh(geometry, material));

function markDirty() {
  needsRender = true;
}

function resizeCanvas() {
  const width = container.clientWidth;
  const height = container.clientHeight;
  const scaledWidth = Math.max(1, Math.floor(width * renderScale));
  const scaledHeight = Math.max(1, Math.floor(height * renderScale));
  renderer.setSize(scaledWidth, scaledHeight, false);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  uniforms.uResolution.value.set(scaledWidth, scaledHeight);
  if (infoResolution) {
    infoResolution.textContent = `${scaledWidth} x ${scaledHeight}`;
  }
  if (infoScale) infoScale.textContent = String(renderScale);
  markDirty();
}

function syncControlsFromScene(sceneState) {
  sliderMass.value = String(sceneState.mass);
  sliderDiskInner.value = String(sceneState.diskInner / (2 * sceneState.mass));
  sliderDiskOuter.value = String(sceneState.diskOuter / (2 * sceneState.mass));
  if (inputMass) inputMass.value = sceneState.mass.toFixed(2);
  if (inputDiskInner) inputDiskInner.value = (sceneState.diskInner / (2 * sceneState.mass)).toFixed(1);
  if (inputDiskOuter) inputDiskOuter.value = (sceneState.diskOuter / (2 * sceneState.mass)).toFixed(1);
}

// Oblique projection of the camera direction. Only update when the view changes.
let framePlaceholder = document.querySelector('.sky-loading');
const cameraPosition = document.getElementById('camera-position');
const cameraBearing = document.getElementById('camera-bearing');
const hudAngle = document.getElementById('hud-angle');
function drawDirection() {
  hudAngle.textContent = THREE.MathUtils.radToDeg(camTilt).toFixed(1) + '°';
  const horizontal = Math.cos(camTilt);
  const x = 45 * horizontal * Math.cos(camOrbit);
  const y = 12 * horizontal * Math.sin(camOrbit) - 21 * Math.sin(camTilt);
  cameraPosition.setAttribute('cx', x);
  cameraPosition.setAttribute('cy', y);
  cameraBearing.setAttribute('d', 'M0 0L' + x + ' ' + y);
}

function updateHudValues() {
  const mass = parseFloat(sliderMass.value);
  let inner = parseFloat(sliderDiskInner.value);
  let outer = parseFloat(sliderDiskOuter.value);
  const tilt = parseInt(sliderTilt.value, 10);

  const sceneState = clampScene({
    mass,
    diskInner: inner * 2 * mass,
    diskOuter: outer * 2 * mass,
    cameraDist: 16 * mass,
    minCameraFloor: 16 * mass,
    minGap: 0.2 * mass,
    minEscapeFloor: 30 * mass,
  });

  if (
    Math.abs(sceneState.diskInner / (2 * mass) - inner) > 1e-6 ||
    Math.abs(sceneState.diskOuter / (2 * mass) - outer) > 1e-6 ||
    Math.abs(sceneState.mass - mass) > 1e-6
  ) {
    syncControlsFromScene(sceneState);
  }

  const tiltLabel = `${tilt}°`;
  const diskLabel = `${(sceneState.diskInner / (2 * sceneState.mass)).toFixed(1)} - ${(sceneState.diskOuter / (2 * sceneState.mass)).toFixed(1)}`;
  const rs = 2.0 * sceneState.mass;
  const rph = 3.0 * sceneState.mass;
  const risco = 6.0 * sceneState.mass;

  if (valMass) valMass.textContent = sceneState.mass.toFixed(2);
  if (valDiskRange) valDiskRange.textContent = diskLabel;
  if (valTilt) valTilt.textContent = tiltLabel;
  if (inputTilt) inputTilt.value = String(tilt);

  rsDisplay.textContent = (1).toFixed(2);
  rpDisplay.textContent = (rph / rs).toFixed(2);

  if (infoDisk) {
    infoDisk.textContent = `${(sceneState.diskInner / (2 * sceneState.mass)).toFixed(1)} / ${(sceneState.diskOuter / (2 * sceneState.mass)).toFixed(1)}`;
  }
  if (infoRs) infoRs.textContent = (1).toFixed(2);
  if (infoRph) infoRph.textContent = (rph / rs).toFixed(2);
  if (infoRisco) infoRisco.textContent = (risco / rs).toFixed(2);
  if (infoBc) {
    infoBc.textContent = (criticalImpactParameter(sceneState.mass) / rs).toFixed(3);
  }
  if (infoEscape) infoEscape.textContent = (sceneState.escapeRadius / rs).toFixed(1);
  if (infoCamDist) infoCamDist.textContent = (sceneState.cameraDist / rs).toFixed(1);
  if (infoCamOrbit) infoCamOrbit.textContent = `${camOrbit.toFixed(2)} rad`;
  if (infoDoppler) infoDoppler.textContent = toggleDoppler.checked ? 'on' : 'off';
  if (infoHorizon) infoHorizon.textContent = toggleHorizonOff.checked ? 'off' : 'on';

  updateScienceWarnings(sceneState);

  uniforms.uMass.value = sceneState.mass;
  uniforms.uDiskInner.value = sceneState.diskInner;
  uniforms.uDiskOuter.value = sceneState.diskOuter;
  uniforms.uCameraDist.value = sceneState.cameraDist;
  uniforms.uEscapeRadius.value = sceneState.escapeRadius;

  camTilt = THREE.MathUtils.degToRad(tilt);
  uniforms.uCameraTilt.value = camTilt;
  drawDirection();
  markDirty();
}

function bindSliderNumber(slider, input, { parse = parseFloat, format } = {}) {
  if (!slider || !input) return;
  slider.addEventListener('input', () => {
    const v = parse(slider.value);
    input.value = format ? format(v) : String(v);
  });
  input.addEventListener('change', () => {
    let v = parse(input.value);
    if (!Number.isFinite(v)) {
      v = parse(slider.value);
    }
    const min = parseFloat(slider.min);
    const max = parseFloat(slider.max);
    v = Math.min(max, Math.max(min, v));
    slider.value = String(v);
    input.value = format ? format(v) : String(v);
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

bindSliderNumber(sliderMass, inputMass, {
  format: (v) => v.toFixed(2),
});
bindSliderNumber(sliderTilt, inputTilt, {
  parse: (x) => parseInt(x, 10),
  format: (v) => String(v),
});
bindSliderNumber(sliderDiskInner, inputDiskInner, {
  format: (v) => v.toFixed(1),
});
bindSliderNumber(sliderDiskOuter, inputDiskOuter, {
  format: (v) => v.toFixed(1),
});

sliderMass.addEventListener('input', updateHudValues);
sliderTilt.addEventListener('input', updateHudValues);

sliderDiskInner.addEventListener('input', () => {
  let inner = parseFloat(sliderDiskInner.value);
  let outer = parseFloat(sliderDiskOuter.value);
  if (inner >= outer - 0.2) {
    outer = inner + 0.2;
    sliderDiskOuter.value = String(outer);
    if (inputDiskOuter) inputDiskOuter.value = outer.toFixed(1);
  }
  if (inputDiskInner) inputDiskInner.value = inner.toFixed(1);
  updateHudValues();
});

sliderDiskOuter.addEventListener('input', () => {
  let outer = parseFloat(sliderDiskOuter.value);
  let inner = parseFloat(sliderDiskInner.value);
  if (outer <= inner + 0.2) {
    inner = outer - 0.2;
    sliderDiskInner.value = String(inner);
    if (inputDiskInner) inputDiskInner.value = inner.toFixed(1);
  }
  if (inputDiskOuter) inputDiskOuter.value = outer.toFixed(1);
  updateHudValues();
});

toggleDoppler.addEventListener('change', (e) => {
  uniforms.uDopplerEnabled.value = e.target.checked;
  if (infoDoppler) infoDoppler.textContent = e.target.checked ? 'on' : 'off';
  markDirty();
});

toggleHorizonOff.addEventListener('change', (e) => {
  uniforms.uHorizonEnabled.value = !e.target.checked;
  if (infoHorizon) infoHorizon.textContent = e.target.checked ? 'off' : 'on';
  markDirty();
});

function syncTiltReadout() {
  drawDirection();
  const tiltDeg = Math.round(THREE.MathUtils.radToDeg(camTilt));
  sliderTilt.value = String(tiltDeg);
  if (inputTilt) inputTilt.value = String(tiltDeg);
  if (valTilt) valTilt.textContent = `${tiltDeg}°`;
  if (infoCamOrbit) infoCamOrbit.textContent = `${camOrbit.toFixed(2)} rad`;
}

canvas.addEventListener('keydown', event => {
  const change = { ArrowLeft: [-.06, 0], ArrowRight: [.06, 0], ArrowUp: [0, .035], ArrowDown: [0, -.035] }[event.key];
  if (!change) return;
  event.preventDefault();
  camOrbit += change[0];
  camTilt = THREE.MathUtils.clamp(camTilt + change[1], minTilt, maxTilt);
  uniforms.uCameraOrbit.value = camOrbit;
  uniforms.uCameraTilt.value = camTilt;
  syncTiltReadout();
  markDirty();
});

canvas.addEventListener('pointerdown', event => {
  if (drag || !event.isPrimary || event.button !== 0) return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx,dy)<=5) return;
  drag.moved = true;
  drag.x = event.clientX;
  drag.y = event.clientY;
  const directTouch = event.pointerType === 'touch';
  camOrbit += dx * (directTouch ? 0.008 : 0.005);
  if (!directTouch) camTilt = THREE.MathUtils.clamp(camTilt - dy * 0.005, minTilt, maxTilt);
  uniforms.uCameraOrbit.value = camOrbit;
  uniforms.uCameraTilt.value = camTilt;
  syncTiltReadout();
  markDirty();
});

for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  canvas.addEventListener(name, event => {
    if (drag?.id === event.pointerId) drag = null;
  });
}

resButtons.forEach((btn) => {
  btn.addEventListener('click', (e) => {
    resButtons.forEach((b) => b.classList.remove('active'));
    e.currentTarget.classList.add('active');
    renderScale = parseFloat(e.currentTarget.dataset.scale);
    resizeCanvas();
  });
});

function setActivePresetButton(name) {
  [presetReference, presetInclined, presetHorizonOff].forEach((b) =>
    b.classList.remove('active')
  );
  if (name === 'reference') presetReference.classList.add('active');
  if (name === 'inclined') presetInclined.classList.add('active');
  if (name === 'horizon-off') presetHorizonOff.classList.add('active');
}

function applyPreset(name) {
  setActivePresetButton(name);

  if (name === 'reference') {
    sliderMass.value = '1.0';
    sliderDiskInner.value = '3.0';
    sliderDiskOuter.value = '7.5';
    sliderTilt.value = '8';
    toggleDoppler.checked = true;
    toggleHorizonOff.checked = false;
  } else if (name === 'inclined') {
    sliderMass.value = '1.0';
    sliderDiskInner.value = '3.0';
    sliderDiskOuter.value = '7.5';
    sliderTilt.value = '32';
    toggleDoppler.checked = true;
    toggleHorizonOff.checked = false;
  } else if (name === 'horizon-off') {
    sliderMass.value = '1.0';
    sliderDiskInner.value = '3.0';
    sliderDiskOuter.value = '7.5';
    sliderTilt.value = '12';
    toggleDoppler.checked = true;
    toggleHorizonOff.checked = true;
  }

  if (inputMass) inputMass.value = parseFloat(sliderMass.value).toFixed(2);
  if (inputDiskInner) inputDiskInner.value = parseFloat(sliderDiskInner.value).toFixed(1);
  if (inputDiskOuter) inputDiskOuter.value = parseFloat(sliderDiskOuter.value).toFixed(1);
  if (inputTilt) inputTilt.value = sliderTilt.value;

  uniforms.uDopplerEnabled.value = toggleDoppler.checked;
  uniforms.uHorizonEnabled.value = !toggleHorizonOff.checked;
  camOrbit = 0.0;
  uniforms.uCameraOrbit.value = camOrbit;
  updateHudValues();
}

presetReference.addEventListener('click', () => applyPreset('reference'));
presetInclined.addEventListener('click', () => applyPreset('inclined'));
presetHorizonOff.addEventListener('click', () => applyPreset('horizon-off'));

function setPaused(next) {
  isPaused = next;
  if (isPaused) {
    playIcon.classList.remove('hidden');
    pauseIcon.classList.add('hidden');
    btnPlayPause.title = 'Play simulation';
    if (playPauseLabel) playPauseLabel.textContent = 'Play';
    if (pauseBadge) pauseBadge.hidden = false;
    fpsCounter.textContent = '-';
  } else {
    playIcon.classList.add('hidden');
    pauseIcon.classList.remove('hidden');
    btnPlayPause.title = 'Pause simulation';
    if (playPauseLabel) playPauseLabel.textContent = 'Pause';
    if (pauseBadge) pauseBadge.hidden = true;
    markDirty();
  }
}

btnPlayPause.addEventListener('click', () => setPaused(!isPaused));

btnReset.addEventListener('click', () => {
  let activePreset = 'reference';
  if (presetInclined.classList.contains('active')) activePreset = 'inclined';
  if (presetHorizonOff.classList.contains('active')) activePreset = 'horizon-off';
  applyPreset(activePreset);
});

function updateScienceWarnings(sceneState) {
  if (!scienceWarnings) return;
  const warnings = [];
  if (toggleHorizonOff.checked) {
    warnings.push(
      'The horizon cutoff is off. Rays are still stopped at the small-radius cutoff (0.1).'
    );
  }
  if (sceneState.cameraDist < VALIDATED_CAM_OVER_M * sceneState.mass) {
    warnings.push(
      `Camera is closer than ${VALIDATED_CAM_OVER_M}M - Euclidean sky directions have larger O(M/r_cam) error.`
    );
  }
  if (
    sceneState.mass <= MASS_SLIDER_MIN + 1e-9 ||
    sceneState.mass >= MASS_SLIDER_MAX - 1e-9
  ) {
    warnings.push('Mass is at the edge of the available range. Interpret the render with care.');
  }

  if (warnings.length === 0) {
    scienceWarnings.hidden = true;
    scienceWarnings.textContent = '';
    return;
  }
  scienceWarnings.hidden = false;
  scienceWarnings.innerHTML = warnings
    .map((w) => `<p class="science-warning">${w}</p>`)
    .join('');
}

function currentExportMetadata() {
  return buildExportMetadata({
    mass: uniforms.uMass.value,
    diskInner: uniforms.uDiskInner.value,
    diskOuter: uniforms.uDiskOuter.value,
    dopplerEnabled: uniforms.uDopplerEnabled.value,
    horizonEnabled: uniforms.uHorizonEnabled.value,
    cameraDistance: uniforms.uCameraDist.value,
    cameraTiltRad: uniforms.uCameraTilt.value,
    cameraOrbitRad: uniforms.uCameraOrbit.value,
    escapeRadius: uniforms.uEscapeRadius.value,
    diagnosticMode: uniforms.uDiagnostic.value,
    time: uniforms.uTime.value,
    renderScale,
    resolution: {
      width: uniforms.uResolution.value.x,
      height: uniforms.uResolution.value.y,
    },
  });
}

let lastSnapshot = null;
function exportImage(large = false) {
  const width = uniforms.uResolution.value.x;
  const height = uniforms.uResolution.value.y;
  const factor = large ? 2400 / Math.max(width, height) : 1;
  try {
    if (large) {
      renderer.setSize(Math.round(width * factor), Math.round(height * factor), false);
      uniforms.uResolution.value.set(canvas.width, canvas.height);
    }
    renderer.render(scene, camera);
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const base = 'schwarzschild-raytrace-' + timestamp;
    lastSnapshot = { base, meta: { ...currentExportMetadata(), exportPixelScale: factor } };
    canvas.toBlob(blob => {
      if (!blob) { showToast('PNG encode failed.', { tone: 'danger' }); return; }
      downloadBlob(base + '.png', blob);
      showToast('Image download started. Snapshot JSON saves the matching settings.', { tone: 'success' });
    }, 'image/png');
  } catch (err) {
    console.error(err);
    showToast('Snapshot failed.', { tone: 'danger' });
  } finally {
    if (large) {
      renderer.setSize(width, height, false);
      uniforms.uResolution.value.set(width, height);
      markDirty();
    }
  }
}
btnExport.addEventListener('click', () => exportImage());
document.getElementById('btn-export-print').addEventListener('click', () => exportImage(true));
document.getElementById('btn-export-metadata').addEventListener('click', () => {
  if (!lastSnapshot) { showToast('Take a PNG snapshot first.', {tone:'danger'}); return; }
  downloadBlob(lastSnapshot.base + '.json', new Blob([JSON.stringify(lastSnapshot.meta,null,2)], {type:'application/json'}));
  showToast('Settings download started.', {tone:'success'});
});

if (infoModelId) infoModelId.textContent = MODEL_ID;
if (infoMaxSteps) infoMaxSteps.textContent = String(DEFAULT_MAX_STEPS);

const diagnosticMode = document.getElementById('diagnostic-mode');
diagnosticMode.addEventListener('change', () => {
  uniforms.uDiagnostic.value = Number(diagnosticMode.value);
  document.getElementById('drift-legend').hidden = uniforms.uDiagnostic.value === 0;
  markDirty();
});
initWorkbench();
initTour({ helpButton: btnHelp });

resizeCanvas();
window.addEventListener('resize', resizeCanvas);
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resizeCanvas).observe(container);
applyPreset('reference');

function applyConfiguration(config) {
  setActivePresetButton(null);
  sliderMass.value = config.mass;
  sliderDiskInner.value = config.inner.toFixed(1);
  sliderDiskOuter.value = config.outer.toFixed(1);
  sliderTilt.value = THREE.MathUtils.radToDeg(config.tilt);
  toggleDoppler.checked = config.doppler;
  toggleHorizonOff.checked = !config.horizon;
  camOrbit = config.orbit;
  uniforms.uCameraOrbit.value = camOrbit;
  updateHudValues();
  inputMass.value = sliderMass.value;
  inputDiskInner.value = sliderDiskInner.value;
  inputDiskOuter.value = sliderDiskOuter.value;
  camTilt = config.tilt;
  uniforms.uCameraTilt.value = camTilt;
  syncTiltReadout();
  toggleDoppler.dispatchEvent(new Event('change'));
  toggleHorizonOff.dispatchEvent(new Event('change'));
  diagnosticMode.value = config.mode;
  diagnosticMode.dispatchEvent(new Event('change'));
  renderScale = config.scale;
  resButtons.forEach(button => button.classList.toggle('active', Number(button.dataset.scale) === renderScale));
  accumulatedTime = config.time;
  uniforms.uTime.value = config.time;
  setPaused(true);
  resizeCanvas();
}

drawDirection();
initObservation({ currentExportMetadata, applyConfiguration });
if (new URLSearchParams(location.search).get('play') === '1' &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(false);
initCompare(canvas, () => renderer.render(scene, camera));
initPhoton(canvas, uniforms);
canvas.addEventListener('webglcontextlost', () => {
  setPaused(true);
  document.getElementById('viewport-error').hidden = false;
});

function animate() {
  requestAnimationFrame(animate);

  if (!isPaused) {
    accumulatedTime += clock.getDelta();
    uniforms.uTime.value = accumulatedTime;
    needsRender = true;
  } else {
    clock.getDelta();
  }

  if (needsRender) {
    renderer.render(scene, camera);
    if (framePlaceholder) {
      framePlaceholder.remove();
      framePlaceholder = null;
    }
    needsRender = false;
    frameCount++;
  }
  const time = performance.now();
  if (time >= lastFpsUpdate + 1000) {
    const fps = Math.round((frameCount * 1000) / (time - lastFpsUpdate));
    fpsCounter.textContent = isPaused ? '-' : String(fps);
    frameCount = 0;
    lastFpsUpdate = time;
  }
}

clock.start();
animate();

import './platform.js';
import { BOUNDS, CRITICAL_B, potential } from './physics/trajectory.js';
import { pathPlot, potentialPlot } from './ui/trajectory-plots.js';
import { downloadBlob } from './ui/download.js';
import { motion } from './ui/motion.js';

const el = id => document.getElementById(id);
const impact = el('impact-number');
const impactSlider = el('impact-slider');
const budget = el('trajectory-budget');
const pathRoot = el('path-plot');
const potentialRoot = el('potential-plot');
const status = el('trajectory-status');
const measurements = el('trajectory-results');
const position = el('path-position');
const exports = [el('export-path'), el('export-potential')];
let extent = 8;
let result;
let path;
let diagram;
let selectedImpact = CRITICAL_B + 0.05;
let request = 0;
let worker;
let debounce;

function trace(b) {
  clearTimeout(debounce);
  const id = ++request;
  result = undefined;
  position.disabled = true;
  exports.forEach(button => { button.disabled = true; });
  measurements.replaceChildren();
  if (!Number.isFinite(b) || b < BOUNDS.min || b > BOUNDS.max) {
    status.textContent = 'Enter an impact parameter between 0.5 and 12.';
    return;
  }
  impactSlider.value = b;
  selectedImpact = b;
  status.textContent = 'Integrating ray…';
  debounce = setTimeout(() => {
    try {
      if (!worker) {
        worker = new Worker(new URL('./trajectory-worker.js', import.meta.url), {type: 'module'});
        worker.onmessage = ({data}) => {
          if (data.id !== request) return;
          if (data.error) { status.textContent = data.error; return; }
          result = data.result;
          render();
        };
        worker.onerror = () => {
          status.textContent = 'The integration worker stopped. Change the impact parameter to retry.';
          worker.terminate();
          worker = undefined;
        };
      }
      worker.postMessage({id, b, budget: Number(budget.value)});
    } catch {
      status.textContent = 'The browser could not start the integration worker.';
    }
  }, 65);
}

function placeMarker(marker, x, y, show) {
  marker.setAttribute('cx', x);
  marker.setAttribute('cy', y);
  marker.setAttribute('visibility', show ? 'visible' : 'hidden');
}

function updateSample() {
  const [x, y] = result.points[Number(position.value)];
  const r = Math.hypot(x, y);
  placeMarker(pathRoot.querySelector('[data-path-marker]'), path.x(x), path.y(y), true);
  placeMarker(potentialRoot.querySelector('[data-potential-marker]'), diagram.x(r), diagram.y(potential(r, selectedImpact)), r >= 1 && r <= diagram.xmax);
  position.setAttribute('aria-valuetext', 'Radius ' + r.toFixed(3) + ' Schwarzschild radii');
}

function drawPlots() {
  path = pathPlot(result, extent);
  diagram = potentialPlot(selectedImpact);
  pathRoot.innerHTML = path.svg;
  potentialRoot.innerHTML = diagram.svg;
  updateSample();
}

function render() {
  const { measurement: m, closest, theory, outcome, points } = result;
  const display = [
    ['Theoretical outcome', theory],
    ['Numerical outcome', outcome],
    ['Angular deflection, α', m.alpha === null ? 'Available for scattered rays' : m.alpha.toFixed(6) + ' rad'],
    ['Closest sampled radius', closest.toFixed(5) + ' rₛ'],
    ['Orbital sweep inside launch boundary', (Math.abs(m.sweep) / (2 * Math.PI)).toFixed(3) + ' turns'],
    ['RK4 steps', m.steps.toLocaleString()],
    ['Max. absolute drift in C', m.cDrift.toExponential(3)],
    ['Max. relative drift in h', m.hDrift.toExponential(3)],
  ];
  for (const [key, value] of display) {
    const term = document.createElement('dt');
    const definition = document.createElement('dd');
    term.textContent = key;
    definition.textContent = value;
    measurements.append(term, definition);
  }
  const near = points.findIndex(([x,y]) => Math.hypot(x,y) <= Math.max(5, extent - 1));
  position.max = points.length - 1;
  position.value = Math.max(0, near);
  position.disabled = false;
  exports.forEach(button => { button.disabled = false; });
  status.textContent = 'Trace complete · ' + outcome;
  drawPlots();
  motion(pathRoot, [{opacity: 0.55}, {opacity: 1}], {duration: 240});
}

impact.addEventListener('input', () => trace(impact.valueAsNumber));
impactSlider.addEventListener('input', () => {
  impact.value = impactSlider.value;
  trace(impact.valueAsNumber);
});
budget.addEventListener('change', () => trace(selectedImpact));
position.addEventListener('input', updateSample);
document.querySelectorAll('[data-offset]').forEach(button => button.addEventListener('click', () => {
  impact.value = CRITICAL_B + Number(button.dataset.offset);
  trace(impact.valueAsNumber);
}));
el('trajectory-scale').addEventListener('change', event => {
  extent = Number(event.target.value);
  if (result) drawPlots();
});
exports[0].onclick = () => downloadBlob('schwarzschild-photon-path.svg', new Blob([pathPlot(result, extent, true).svg], {type: 'image/svg+xml'}));
exports[1].onclick = () => downloadBlob('schwarzschild-effective-potential.svg', new Blob([potentialPlot(selectedImpact, true).svg], {type: 'image/svg+xml'}));
impact.value = selectedImpact;
trace(selectedImpact);

import { asymptoticRay, integrate } from '../physics/geodesic.js';

// Project the equatorial x-z plane into an SVG. One drawing unit is M.
function trace(b) {
  const ray = integrate({ ...asymptoticRay(1, b), trackDiagnostics: true, maxSteps: 2400 });
  const points = (ray.path || []).filter((p) => Math.hypot(p.x, p.z) < 35);
  return {
    d: points.map((p, i) => (i ? 'L' : 'M') + (-p.x).toFixed(3) + ' ' + (-p.z).toFixed(3)).join(' '),
    outcome: ray.outcome,
  };
}

export function initRayFigure() {
  const guide = document.querySelector('.guide-hero');
  const lab = document.querySelector('.lab-heading');
  if (!guide && !lab) return;
  const lines = Array.from(
    { length: 25 },
    (_, i) => '<path pathLength="1" d="' + trace((i - 12) * 0.85).d + '"/>',
  ).join('');
  const figure =
    '<svg viewBox="-24 -11 48 22" aria-hidden="true"><g class="bundle">' +
    lines +
    '</g><circle r="3" stroke-dasharray=".3 .4"/><circle r="2" fill="black"/><path class="beam" pathLength="1"/></svg>';
  if (lab) lab.insertAdjacentHTML('beforeend', '<div class="lab-art">' + figure + '</div>');
  if (!guide) return;
  guide.insertAdjacentHTML(
    'afterend',
    `<figure class="ray-figure">
    <div class="ray-plot">${figure}</div>
    <figcaption>
    <h2>Will the ray escape?</h2>
    <p>Slide the incoming ray toward the center. Near the critical impact parameter of 5.196 M, a tiny shift can change its fate.</p>
    <label for="impact">Impact parameter <output id="impact-readout" for="impact"></output></label>
    <input type="range" id="impact" min="0" max="10" step=".01" value="6.4">
    <div class="ray-key"><span id="outcome" role="status"></span> · The dashed ring marks the photon sphere.</div>
    </figcaption></figure>`,
  );
  const slider = document.getElementById('impact');
  function refresh() {
    const b = slider.valueAsNumber;
    const { d, outcome } = trace(b);
    document.querySelector('.ray-figure .beam').setAttribute('d', d);
    slider.style.setProperty('--fill', b * 10 + '%');
    document.getElementById('impact-readout').textContent = b.toFixed(2) + ' M';
    document.getElementById('outcome').textContent = outcome;
  }
  slider.addEventListener('input', refresh);
  refresh();
}

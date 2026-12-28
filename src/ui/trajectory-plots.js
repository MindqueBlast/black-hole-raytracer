import { potential, RADII } from '../physics/trajectory.js';

const palette = {
  paper: '#141517', ink: '#f0eae0', quiet: '#b9b1a7', grid: '#343438',
  ray: '#f1b675', photon: '#daa970', isco: '#90a5b7', horizon: '#bd7869',
};
const lightPalette = {
  paper: '#fffdfa', ink: '#201d19', quiet: '#514d47', grid: '#e4dfd7',
  ray: '#955017', photon: '#895c23', isco: '#446480', horizon: '#9d4c3d',
};

function graphic({ width, height, title, description, content, colors }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${title}" font-family="Arial, sans-serif" font-size="12" fill="${colors.ink}">
  <title>${title}</title><desc>${description}</desc><rect width="${width}" height="${height}" fill="${colors.paper}"/>${content}</svg>`;
}

export function pathPlot({ points, outcome }, extent = 8, print = false) {
  const colors = print ? lightPalette : palette;
  const width = 592, height = 468, centerX = 296, centerY = 228;
  const scale = 200 / extent;
  const x = v => centerX + v * scale;
  const y = v => centerY - v * scale;
  const path = points.map(([px, py], i) => (i ? 'L' : 'M') + x(px).toFixed(2) + ' ' + y(py).toFixed(2)).join(' ');
  const grid = [-extent, -extent / 2, 0, extent / 2, extent].map(tick => {
    const px = x(tick), py = y(tick);
    return `<path d="M${px} 28V428 M96 ${py}H496" stroke="${colors.grid}"/>
    <text x="${px}" y="447" text-anchor="middle" fill="${colors.quiet}">${Number(tick.toFixed(1))}</text>
    <text x="85" y="${py + 4}" text-anchor="end" fill="${colors.quiet}">${Number(tick.toFixed(1))}</text>`;
  }).join('');
  const marker = `<circle data-path-marker cx="0" cy="0" r="5.5" fill="${colors.ink}" stroke="${colors.paper}" stroke-width="2" visibility="hidden"/>`;
  const content = `<defs><clipPath id="orbit-window"><rect x="96" y="28" width="400" height="400"/></clipPath></defs>${grid}
  <g clip-path="url(#orbit-window)">
    <circle cx="${centerX}" cy="${centerY}" r="${scale * RADII.isco}" fill="none" stroke="${colors.isco}" stroke-dasharray="7 5"/>
    <circle cx="${centerX}" cy="${centerY}" r="${scale * RADII.photon}" fill="none" stroke="${colors.photon}" stroke-dasharray="2 4"/>
    <circle cx="${centerX}" cy="${centerY}" r="${scale * RADII.horizon}" fill="${print ? '#ded9d0' : '#080809'}" stroke="${colors.horizon}"/>
    <path d="${path}" fill="none" stroke="${colors.ray}" stroke-width="2" stroke-linejoin="round"/>
    ${marker}
  </g>
  <text x="296" y="464" text-anchor="middle">x / rₛ</text><text transform="translate(58 228) rotate(-90)" text-anchor="middle">y / rₛ</text>
  <text x="505" y="43" fill="${colors.quiet}">${outcome}</text>`;
  return {svg: graphic({ width, height, title: 'Integrated photon trajectory', description: 'Numerical x and y coordinates. A solid circle marks the horizon, a dotted circle the photon sphere, and a dashed circle the ISCO.', content, colors }), x, y};
}

export function potentialPlot(b, print = false) {
  const colors = print ? lightPalette : palette;
  const width = 592, height = 253, xmax = 12;
  const ymax = Math.max(1.2, potential(RADII.photon, b) * 1.15);
  const x = r => 61 + (r - 1) / (xmax - 1) * 502;
  const y = v => 192 - v / ymax * 159;
  const ticks = [1, 3, 6, 9, 12].map(r => `<text x="${x(r)}" y="213" text-anchor="middle" fill="${colors.quiet}">${r}</text>`).join('');
  const samples = [...Array.from({length: 241}, (_, i) => 1 + (xmax - 1) * i / 240), RADII.photon].sort((a,b) => a-b);
  const path = samples.map((r, i) => (i ? 'L' : 'M') + x(r).toFixed(2) + ' ' + y(potential(r, b)).toFixed(2)).join(' ');
  const content = `<path d="M61 33V192H563" fill="none" stroke="${colors.grid}"/>
    <path d="M61 ${y(1)}H563" stroke="${colors.isco}" stroke-dasharray="6 4"/>
    <text x="559" y="${y(1) - 7}" text-anchor="end" fill="${colors.isco}">Photon energy = 1</text>
    <text x="52" y="${y(1) + 4}" text-anchor="end" fill="${colors.quiet}">1</text>
    <text x="52" y="196" text-anchor="end" fill="${colors.quiet}">0</text>
    <path d="${path}" fill="none" stroke="${colors.ray}" stroke-width="2"/>
    <circle cx="${x(RADII.photon)}" cy="${y(potential(RADII.photon,b))}" r="4" fill="${colors.ray}"/>
    <circle data-potential-marker cx="0" cy="0" r="5" fill="${colors.ink}" stroke="${colors.paper}" stroke-width="2" visibility="hidden"/>
    ${ticks}<text x="312" y="239" text-anchor="middle">Radius r / rₛ</text>
    <text transform="translate(19 113) rotate(-90)" text-anchor="middle">Veff / E²</text>`;
  return {svg: graphic({width, height, title: 'Normalized radial effective potential', description: 'The effective potential peaks at the photon sphere. The dashed line marks normalized photon energy.', content, colors}), x, y, xmax};
}

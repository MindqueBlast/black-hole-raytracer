import { asymptoticRay, integrate } from "../src/physics/geodesic.js";
import { writeFileSync } from "node:fs";

// Draw an equatorial projection, one SVG unit per M. The bundle is
// decorative; the measurements and plotted axes live in the explorer.
const ray = (b) => {
  const { path } = integrate({
    ...asymptoticRay(1, b),
    trackDiagnostics: true,
    maxSteps: 2400,
  });
  const points = path.filter((p) => Math.hypot(p.x, p.z) < 30);
  return (
    "M" +
    points
      .filter((p, i) => i % 3 === 0 || i === points.length - 1)
      .map((p) => [-p.x, -p.z].map((x) => Number(x.toFixed(3))).join(" "))
      .join("L")
  );
};
const series = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const plates = {
  research: [series(43, (i) => (i - 21) * 0.54), 5.26, -14],
  trajectories: [
    series(34, (i) => 5.19616 + Math.pow(10, -4.4 + i * 0.16)),
    5.35,
    15,
  ],
  lab: [series(41, (i) => 4 + i * 0.17), 5.19621, -23],
  reproducibility: [series(32, (i) => -9 + i * 0.58), -5.62, 25],
  guide: [
    series(30, (i) => -5.19616 - Math.pow(10, -3.2 + i * 0.15)),
    -5.6,
    -14,
  ],
};
for (const [name, [bundle, b, angle]] of Object.entries(plates)) {
  const paths = bundle.map((v) => '<path d="' + ray(v) + '"/>').join("\n");
  writeFileSync(
    "public/views/" + name + ".svg",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -12 48 24">
 <defs><radialGradient id="light"><stop stop-color="#ffb078" stop-opacity=".35"/><stop offset=".42" stop-color="#ff8c46" stop-opacity=".1"/><stop offset="1" stop-color="#ff8c46" stop-opacity="0"/></radialGradient></defs>
 <circle r="12" fill="url(#light)"/>
 <g fill="none" stroke="#fbb589" stroke-width=".05">
 <g opacity=".35" stroke-dasharray=".15 .3"><circle r="6"/><circle r="9"/></g>
 <g transform="rotate(${angle})">
 <g opacity=".47">${paths}</g>
 <path stroke="#ffe5c4" stroke-width=".115" d="${ray(b)}"/>
 </g>
 <circle r="3" stroke-dasharray=".18 .18"/><circle r="2" stroke="#ffe1bc" fill="#07060a"/>
 </g></svg>`,
  );
}

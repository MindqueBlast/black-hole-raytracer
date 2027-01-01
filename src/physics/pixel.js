import {
  add,
  cross,
  dot,
  integrate,
  length,
  normalize,
  scale,
  sub,
  vec3,
} from "./geodesic.js";

// Mirror shader.js at the center of the chosen framebuffer pixel. CSS coordinates
// start at the top left; gl_FragCoord starts at the bottom left.
export function tracePixel({
  x,
  y,
  width,
  height,
  mass,
  tilt,
  orbit,
  distance,
  escapeRadius,
  horizonEnabled,
  inner,
  outer,
  diagnostic,
}) {
  const position = scale(
    vec3(
      Math.cos(tilt) * Math.cos(orbit),
      Math.sin(tilt),
      Math.cos(tilt) * Math.sin(orbit),
    ),
    distance,
  );
  const w = normalize(scale(position, -1)),
    u = normalize(cross(w, vec3(0, 1, 0))),
    v = cross(u, w);
  const px = Math.min(width - 1, Math.max(0, Math.floor(x * width)));
  const py = Math.min(height - 1, Math.max(0, Math.floor(y * height)));
  const offset = add(
    scale(u, (2 * px + 1 - width) / height),
    scale(v, (height - 2 * py - 1) / height),
  );
  const velocity = normalize(add(offset, scale(w, 2.5)));
  const ray = integrate({
    position,
    velocity,
    mass,
    escapeRadius,
    horizonEnabled,
    maxSteps: 400,
    trackDiagnostics: true,
  });
  const path = ray.path;
  path[path.length - 1] = ray.position;
  const transverse = length(offset) > 0 ? normalize(offset) : u;
  const rs = 2 * mass;
  const project = (p) => ({
    x: dot(p, w) / rs,
    y: -dot(p, transverse) / rs,
    r: length(p) / rs,
  });
  const crossings = [];
  for (let i = 1; !diagnostic && i < path.length; i++) {
    const a = path[i - 1],
      b = path[i];
    if (a.y * b.y >= 0 || Math.abs(b.y - a.y) <= 1e-12) continue;
    const hit = add(a, scale(sub(b, a), -a.y / (b.y - a.y)));
    if (length(hit) >= inner && length(hit) <= outer)
      crossings.push(project(hit));
  }
  return {
    points: path.map(project),
    crossings,
    outcome: ray.outcome,
    steps: ray.steps,
    px,
    py,
    width,
    height,
  };
}

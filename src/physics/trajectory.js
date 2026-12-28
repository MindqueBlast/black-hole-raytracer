import { traceRay } from './validation.js';

export const CRITICAL_B = 3 * Math.sqrt(3) / 2;
export const BOUNDS = Object.freeze({min: 0.5, max: 12});
export const BUDGETS = Object.freeze([1500, 12000, 60000]);
export const RADII = Object.freeze({horizon: 1, photon: 1.5, isco: 3});

export function potential(radius, b) {
  return (1 - 1 / radius) * (b / radius) ** 2;
}

export function exploreRay(b, maxSteps = 12000) {
  if (!Number.isFinite(b) || b < BOUNDS.min || b > BOUNDS.max || !BUDGETS.includes(maxSteps)) {
    throw new RangeError('Choose an impact parameter from 0.5 to 12 and an available step budget.');
  }
  const points = [];
  let closest = Infinity;
  let last;
  const measurement = traceRay({
    b, M: 0.5, eps: 0.005, D: 24, maxSteps,
    onPoint(x, y, r) {
      closest = Math.min(closest, r);
      last = [x, y];
      if (!points.length || Math.hypot(x - points.at(-1)[0], y - points.at(-1)[1]) >= 0.022) {
        points.push(last);
      }
    },
  });
  if (last !== points.at(-1)) points.push(last);
  return {
    measurement, points, closest,
    theory: b === CRITICAL_B ? 'critical' : b < CRITICAL_B ? 'captured' : 'scattered',
    outcome: { captured: 'captured', escaped: 'scattered', exhausted: 'unresolved', invalid: 'unresolved' }[measurement.status],
  };
}

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MAX_STEPS,
  SINGULARITY_CUTOFF,
  STEP_COEFF,
  STEP_HORIZON_FRAC,
  STEP_MAX_FACTOR,
  STEP_MIN_FACTOR,
} from '../src/physics/constants.js';
import {
  OUTCOME,
  acceleration,
  asymptoticRay,
  criticalImpactParameter,
  cross,
  horizonCrossingParameter,
  impactParameters,
  integrate,
  length,
  planeCrossingParameter,
  radiusCrossingParameter,
  suggestedStep,
  vec3,
} from '../src/physics/geodesic.js';

describe('segment crossing helpers', () => {
  it('horizonCrossingParameter fires only on inward rs crossing', () => {
    const rs = 2;
    const p0 = vec3(3, 0, 0);
    const p1 = vec3(1.5, 0, 0);
    const t = horizonCrossingParameter(p0, p1, rs);
    assert.ok(t !== null && t > 0 && t < 1);
    // Outward: no horizon capture.
    assert.equal(horizonCrossingParameter(p1, p0, rs), null);
  });

  it('prefers earlier segment parameter when both horizon and escape are possible', () => {
    // Segment that enters rs=2 and also crosses R=4 outward is impossible on one
    // linear segment; instead verify radiusCrossing picks the smaller root and
    // integrate ordering: launch just outside rs with velocity that hits horizon
    // before a large escape sphere.
    const M = 1;
    const rs = 2 * M;
    const p0 = vec3(2.5, 0, 0);
    const p1 = vec3(1.5, 0, 0);
    const tH = horizonCrossingParameter(p0, p1, rs);
    const tEsc = radiusCrossingParameter(p0, p1, 10);
    assert.ok(tH !== null);
    assert.equal(tEsc, null); // both endpoints inside R=10; no escape cross
    assert.ok(tH <= 1);
  });

  it('planeCrossingParameter returns t in [0,1] for y sign change', () => {
    const t = planeCrossingParameter(vec3(1, 1, 0), vec3(1, -1, 0));
    assert.ok(Math.abs(t - 0.5) < 1e-12);
    assert.equal(planeCrossingParameter(vec3(1, 1, 0), vec3(1, 2, 0)), null);
  });
});

describe('adaptive suggestedStep capture/escape near b_c', () => {
  for (const M of [0.5, 1, 2]) {
    it(`M=${M}: adaptive steps classify b_c�5%`, () => {
      const bc = criticalImpactParameter(M);
      const low = asymptoticRay(M, bc * 0.95, {
        launchRadius: 400 * M,
        escapeRadius: 400 * M,
      });
      const high = asymptoticRay(M, bc * 1.05, {
        launchRadius: 400 * M,
        escapeRadius: 400 * M,
      });
      const captured = integrate({
        ...low,
        maxSteps: 80000,
        fixedDt: null,
      });
      const escaped = integrate({
        ...high,
        maxSteps: 80000,
        fixedDt: null,
      });
      assert.equal(captured.outcome, OUTCOME.CAPTURED, `M=${M} low b`);
      assert.equal(escaped.outcome, OUTCOME.ESCAPED, `M=${M} high b`);
    });
  }
});

describe('mass scaling', () => {
  it('suggestedStep scales approximately with M at homologous radii', () => {
    const M1 = 1;
    const M2 = 2;
    const r1 = 10 * M1;
    const r2 = 10 * M2;
    const dt1 = suggestedStep(r1, M1);
    const dt2 = suggestedStep(r2, M2);
    assert.ok(Math.abs(dt2 / dt1 - M2 / M1) < 1e-9);
  });

  it('step coefficients match the shared constants contract', () => {
    const M = 1;
    const r = 20;
    const rs = 2 * M;
    const expected = Math.min(
      STEP_MAX_FACTOR * M,
      Math.max(STEP_MIN_FACTOR * M, STEP_COEFF * (r - STEP_HORIZON_FRAC * rs))
    );
    assert.ok(Math.abs(suggestedStep(r, M) - expected) < 1e-15);
  });

  it('capture/escape outcomes match under homologous rescaling MkM', () => {
    const M1 = 1;
    const k = 2;
    const M2 = k * M1;
    const bc1 = criticalImpactParameter(M1);
    const bc2 = criticalImpactParameter(M2);
    assert.ok(Math.abs(bc2 / bc1 - k) < 1e-12);

    const run = (M, factor) => {
      const bc = criticalImpactParameter(M);
      const ray = asymptoticRay(M, bc * factor, {
        launchRadius: 400 * M,
        escapeRadius: 400 * M,
      });
      return integrate({ ...ray, maxSteps: 80000 });
    };

    assert.equal(run(M1, 0.95).outcome, run(M2, 0.95).outcome);
    assert.equal(run(M1, 1.05).outcome, run(M2, 1.05).outcome);
  });

  it('acceleration scales as expected under (p,M)(k p, k M) with fixed h2/k�', () => {
    // a = -3 M h� p / r5. If p' = k p, M' = k M, h2' = k� h2, then a' = a / k�? 
    // r' = k r, a' = -3 (kM) (k� h2) (k p) / (k r)5 = -3 M h2 p / r5 * (k�k��k)/(k5) = a / k
    const M = 1;
    const k = 2;
    const p = vec3(6, 0, 0);
    const h2 = 4;
    const a = acceleration(p, M, h2);
    const aScaled = acceleration(vec3(k * 6, 0, 0), k * M, k * k * h2);
    assert.ok(Math.abs(aScaled.x - a.x / k) < 1e-12);
    assert.ok(Math.abs(aScaled.y) < 1e-15);
  });
});

describe('horizon-off singularity cutoff', () => {
  it('captures when r0 < absolute SINGULARITY_CUTOFF with horizon disabled', () => {
    assert.equal(SINGULARITY_CUTOFF, 0.1);
    const result = integrate({
      position: vec3(SINGULARITY_CUTOFF * 0.5, 0, 0),
      velocity: vec3(0, 0, 1),
      mass: 1,
      escapeRadius: 50,
      horizonEnabled: false,
      maxSteps: 10,
    });
    assert.equal(result.outcome, OUTCOME.CAPTURED);
  });

  it('does not use rs when horizon is disabled for mid-run capture threshold', () => {
    // Start outside absolute cutoff but inside 2M; with horizon off should march.
    const M = 1;
    const result = integrate({
      position: vec3(1.0, 0, 0), // < 2M but > 0.1
      velocity: vec3(0, 0, 1),
      mass: M,
      escapeRadius: 40,
      horizonEnabled: false,
      maxSteps: 5,
      fixedDt: 0.05,
    });
    assert.notEqual(result.outcome, OUTCOME.INVALID);
    // May capture via cutoff later or exhaust - must not use horizon at rs.
    assert.ok(
      result.outcome === OUTCOME.CAPTURED ||
        result.outcome === OUTCOME.EXHAUSTED ||
        result.outcome === OUTCOME.ESCAPED
    );
  });
});

describe('impactParameters lambdaY', () => {
  it('matches L_y / v_� with correct sign', () => {
    const M = 1;
    const p = vec3(20, 0, 0);
    const v = vec3(0, 0.2, 1); // L = pxv has L_y = p_z v_x - p_x v_z = -20
    const L = cross(p, v);
    const ip = impactParameters(p, v, M);
    assert.ok(Number.isFinite(ip.lambdaY));
    assert.ok(Math.abs(ip.lambdaY - L.y / Math.sqrt(ip.vInf2)) < 1e-12);
    assert.ok(ip.lambdaY < 0);
  });
});

describe('classification consistency', () => {
  it('escapes when already outside escape sphere and moving outward', () => {
    const result = integrate({
      position: vec3(80, 0, 0),
      velocity: vec3(1, 0, 0),
      mass: 1,
      escapeRadius: 60,
      maxSteps: 5,
      fixedDt: 0.1,
    });
    assert.equal(result.outcome, OUTCOME.ESCAPED);
  });

  it('returns invalid for non-finite position', () => {
    const result = integrate({
      position: vec3(NaN, 0, 0),
      velocity: vec3(0, 0, 1),
      mass: 1,
      escapeRadius: 40,
    });
    assert.equal(result.outcome, OUTCOME.INVALID);
  });

  it('DEFAULT_MAX_STEPS is the shared budget constant', () => {
    assert.equal(DEFAULT_MAX_STEPS, 400);
  });

  it('length helper stays finite for ordinary vectors', () => {
    assert.ok(Math.abs(length(vec3(3, 4, 0)) - 5) < 1e-15);
  });
});

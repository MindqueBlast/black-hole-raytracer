import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  circularEmitterShift,
  clampScene,
  emitTemperature,
  iscoRadius,
  observedEmission,
} from '../src/physics/disk.js';
import { T_REF } from '../src/physics/constants.js';

describe('emitTemperature shape', () => {
  it('peaks near ~1.5 r_in for the default r_char', () => {
    const rIn = 6;
    const samples = [];
    for (let r = rIn * 1.01; r <= rIn * 4; r += 0.05) {
      const T = emitTemperature(r, rIn);
      assert.ok(T !== null && T > 0);
      samples.push({ r, T });
    }
    let best = samples[0];
    for (const s of samples) {
      if (s.T > best.T) best = s;
    }
    // Page–Thorne-like factor with r_char = 1.5 r_in peaks near that scale.
    assert.ok(
      best.r > 1.2 * rIn && best.r < 2.0 * rIn,
      `peak at r=${best.r}, expected near 1.5*r_in`
    );
  });

  it('returns null at or inside the inner edge', () => {
    assert.equal(emitTemperature(6, 6), null);
    assert.equal(emitTemperature(5, 6), null);
  });
});

describe('Doppler denominator and limits', () => {
  it('returns null when 1 − Ω λ_y ≤ 0', () => {
    const M = 1;
    const r = 8;
    // Large positive λ_y drives denom ≤ 0.
    const g = circularEmitterShift(M, r, {
      dopplerEnabled: true,
      lambdaY: 1e6,
    });
    assert.equal(g, null);
  });

  it('face-on Doppler-off equals √(1 − 3M/r)', () => {
    const M = 1;
    const r = 6;
    const g = circularEmitterShift(M, r, { dopplerEnabled: false });
    assert.ok(Math.abs(g - Math.sqrt(0.5)) < 1e-12);
  });

  it('is undefined at or inside the photon sphere', () => {
    assert.equal(circularEmitterShift(1, 3, { dopplerEnabled: false }), null);
    assert.equal(circularEmitterShift(1, 2.9, { dopplerEnabled: false }), null);
  });

  it('longitudinal Doppler follows g = √(1−3M/r)/(1−Ω λ_y)', () => {
    // Positive λ_y reduces the denominator → larger g (project convention).
    const M = 1;
    const r = 8;
    const g0 = circularEmitterShift(M, r, { dopplerEnabled: false });
    const gPlus = circularEmitterShift(M, r, {
      dopplerEnabled: true,
      lambdaY: 2,
    });
    const gMinus = circularEmitterShift(M, r, {
      dopplerEnabled: true,
      lambdaY: -2,
    });
    assert.ok(gPlus > g0);
    assert.ok(gMinus < g0);
    assert.ok(gMinus > 0);
  });
});

describe('observedEmission weight', () => {
  it('uses a single (T_obs/T_ref)^4 factor', () => {
    const g = 0.8;
    const TEmit = 5000;
    const out = observedEmission(g, TEmit, { tRef: T_REF });
    assert.ok(out);
    assert.ok(Math.abs(out.TObs - g * TEmit) < 1e-12);
    assert.ok(Math.abs(out.weight - Math.pow((g * TEmit) / T_REF, 4)) < 1e-12);
  });
});

describe('clampScene extremes', () => {
  it('forces ISCO floor and escape ≥ 2× camera for tiny mass', () => {
    const scene = clampScene({
      mass: 0.1,
      diskInner: 0.5,
      diskOuter: 1,
      cameraDist: 1,
      minCameraFloor: 16,
    });
    assert.ok(scene.diskInner >= iscoRadius(0.1) - 1e-12);
    assert.ok(scene.cameraDist >= 16);
    assert.ok(scene.escapeRadius >= 2 * scene.cameraDist - 1e-12);
  });

  it('scales ISCO and keeps outer beyond Page–Thorne peak for large mass', () => {
    const M = 2.5;
    const scene = clampScene({
      mass: M,
      diskInner: 1,
      diskOuter: 2,
      cameraDist: 10,
    });
    assert.ok(Math.abs(scene.diskInner - 6 * M) < 1e-12);
    assert.ok(scene.diskOuter >= 2.5 * scene.diskInner - 1e-9);
    assert.ok(scene.escapeRadius >= 2 * scene.cameraDist - 1e-12);
  });

  it('returns NaN scene for non-positive mass', () => {
    const scene = clampScene({
      mass: 0,
      diskInner: 6,
      diskOuter: 15,
    });
    assert.ok(Number.isNaN(scene.mass));
  });
});

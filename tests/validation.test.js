import test from 'node:test';
import assert from 'node:assert/strict';
import {straightness,deflection,captureThreshold,convergence,traceRay} from '../src/physics/validation.js';
test('T1 zero force gives exact transverse straightness',()=>assert.equal(straightness().summary.maxDeviation,0));
test('T2 weak-field residual approaches inverse square and correct coefficient',()=>{
  const r=deflection();
  assert.ok(Math.abs(r.summary.lastPairExponent-2)<.02);
  assert.ok(Math.abs(r.summary.extrapolatedCoefficient-15*Math.PI/4)<.01);
  assert.ok(r.strongRows[0].alpha>r.strongRows.at(-1).alpha);
});
test('T3 capture bracket resolves exact asymptotic threshold',()=>{
  const r=captureThreshold();
  assert.ok(r.summary.relativeError<1e-10);
  assert.ok(r.summary.completed<=60);
  assert.ok(r.rows.every(r=>['escaped','captured'].includes(r.status)));
});
test('T5 RK4 order near four with corrected finite-radius tails',()=>{
  assert.ok(Math.abs(convergence().summary.order-4)<.1);
});
test('near-critical ray may exhaust, never silently classified',()=>{
  assert.equal(traceRay({b:2.598076211,maxSteps:1}).status,'exhausted');
});
test('reference reports actual terminal radius and conservation drift',()=>{
  const r=traceRay({b:40});
  assert.ok(Math.abs(r.alpha-.051928463)<1e-7);
  assert.ok(r.cDrift<1e-9);
  assert.ok(r.finalRadius>=Math.hypot(10000,40));
});

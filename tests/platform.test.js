import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { decodeConfiguration, encodeConfiguration, readSnapshot } from '../src/physics/configuration.js';
import { buildExportMetadata } from '../src/physics/exportSchema.js';
import { CRITICAL_B, exploreRay, potential } from '../src/physics/trajectory.js';
import { traceRay } from '../src/physics/validation.js';
import { pathPlot, potentialPlot } from '../src/ui/trajectory-plots.js';

const savedFixture = JSON.parse(readFileSync(new URL('../docs/research-results/F1-render.json', import.meta.url)));
const scene = { mass: 1.2, inner: 3.5, outer: 9, tilt: 0.45, orbit: -1.56, time: 21.8, scale: 0.8, mode: 2, doppler: false, horizon: true };

test('scene links round-trip every user-controlled setting', () => {
  assert.deepEqual(decodeConfiguration(new URLSearchParams(encodeConfiguration(scene))), scene);
  assert.equal(decodeConfiguration(new URLSearchParams('ref=demo')), null);
  assert.throws(() => decodeConfiguration(new URLSearchParams('scene=2')), /version/);
  const invalid = new URLSearchParams(encodeConfiguration(scene));
  invalid.set('mode', '3');
  assert.throws(() => decodeConfiguration(invalid), /rendering settings/);
  invalid.set('mode', '');
  assert.throws(() => decodeConfiguration(invalid), /Missing setting/);
});

test('saved imagery sidecars support old geometric fields and current snapshots', () => {
  const old = structuredClone(savedFixture);
  delete old.physical.diskInnerRs;
  delete old.physical.diskOuterRs;
  assert.deepEqual(readSnapshot(old), readSnapshot(savedFixture));
  const metadata = buildExportMetadata({
    mass: scene.mass, diskInner: 2 * scene.mass * scene.inner, diskOuter: 2 * scene.mass * scene.outer,
    dopplerEnabled: scene.doppler, horizonEnabled: scene.horizon, escapeRadius: 43.2,
    cameraDistance: 21.6, cameraTiltRad: scene.tilt, cameraOrbitRad: scene.orbit,
    diagnosticMode: scene.mode, time: scene.time, renderScale: scene.scale, resolution: {width: 900, height: 600},
  });
  const imported = readSnapshot(metadata);
  assert.ok(Math.abs(imported.inner - scene.inner) < 1e-12);
  assert.deepEqual({...imported, inner: scene.inner}, scene);
  assert.throws(() => readSnapshot({...metadata, modelId: 'unknown'}), /Cartesian v1/);
  assert.throws(() => readSnapshot({...metadata, physical: {...metadata.physical, mass: '1'}}), /mass/);
  assert.throws(() => encodeConfiguration({...scene, inner: 11, outer: 9}), /overlap/);
});

test('path collection preserves the reference outputs and actual endpoints', () => {
  const options = { b: 4, D: 24 };
  const endpoints = [];
  const observed = traceRay({...options, onPoint: (x,y,r) => endpoints.push([x,y,r])});
  assert.deepEqual(observed, traceRay(options));
  assert.deepEqual(endpoints[0], [-24, 4, Math.hypot(24,4)]);
  assert.equal(endpoints.at(-1)[2], observed.finalRadius);
  const explored = exploreRay(4);
  assert.deepEqual(explored.points.at(-1), endpoints.at(-1).slice(0,2));
  assert.ok(explored.measurement.alpha > 0);
  assert.ok(explored.measurement.cDrift >= 0);
});

test('capture, scattering, critical theory and numerical exhaustion stay distinct', () => {
  assert.equal(exploreRay(CRITICAL_B - .0001).outcome, 'captured');
  assert.equal(exploreRay(CRITICAL_B + .0001).outcome, 'scattered');
  const critical = exploreRay(CRITICAL_B, 1500);
  assert.equal(critical.theory, 'critical');
  assert.equal(critical.outcome, 'unresolved');
  assert.equal(critical.measurement.alpha, null);
  assert.equal(critical.measurement.steps, 1500);
  assert.throws(() => exploreRay(0), RangeError);
});

test('effective potential has its critical maximum at the photon sphere', () => {
  assert.equal(potential(1, CRITICAL_B), 0);
  assert.ok(Math.abs(potential(1.5, CRITICAL_B) - 1) < 1e-14);
  assert.ok(potential(1.45, CRITICAL_B) < potential(1.5, CRITICAL_B));
  assert.ok(potential(1.55, CRITICAL_B) < potential(1.5, CRITICAL_B));
  assert.doesNotMatch(pathPlot(exploreRay(CRITICAL_B + .0001), 8, true).svg, /NaN|Infinity/);
  assert.doesNotMatch(potentialPlot(CRITICAL_B, true).svg, /NaN|Infinity/);
});

test('website downloads reproduce the recorded figure and dataset bytes', () => {
  for (const name of ['F1-render.png', 'F3-deflection.svg', 'F4-conservation.png', 'numeric-validation.json', 'refinement-checks.json', 'browser-validation.json']) {
    const source = new URL('../docs/research-results/' + name, import.meta.url);
    const download = new URL('../public/research/' + name, import.meta.url);
    assert.deepEqual(readFileSync(download), readFileSync(source), name);
  }
});

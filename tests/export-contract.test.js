import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ACCELERATION_LABEL,
  DEFAULT_MAX_STEPS,
  T_REF,
} from '../src/physics/constants.js';
import {
  APP_VERSION,
  MODEL_ID,
} from '../src/physics/model.js';
import {
  buildExportMetadata,
  missingExportKeys,
  PHYSICAL_KEYS,
  PRESENTATION_KEYS,
} from '../src/physics/exportSchema.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

describe('export metadata contract', () => {
  const meta = buildExportMetadata({
    mass: 1,
    diskInner: 6,
    diskOuter: 15,
    dopplerEnabled: true,
    horizonEnabled: true,
    cameraDistance: 18,
    cameraTiltRad: 0.1,
    cameraOrbitRad: 0.2,
    escapeRadius: 36,
    time: 0,
    renderScale: 0.8,
    resolution: { width: 800, height: 600 },
  });

  it('includes modelId and appVersion synced to package.json / model.js', () => {
    assert.equal(meta.modelId, MODEL_ID);
    assert.equal(meta.appVersion, APP_VERSION);
    assert.equal(APP_VERSION, pkg.version);
  });

  it('separates physical and presentation fields', () => {
    assert.deepEqual(Object.keys(meta.physical).sort(), [...PHYSICAL_KEYS].sort());
    assert.deepEqual(
      Object.keys(meta.presentation).sort(),
      [...PRESENTATION_KEYS].sort()
    );
  });

  it('records DEFAULT_MAX_STEPS and the Cartesian ODE label', () => {
    assert.equal(meta.physical.maxSteps, DEFAULT_MAX_STEPS);
    assert.equal(meta.physical.integrator, 'RK4');
    assert.equal(meta.physical.acceleration, ACCELERATION_LABEL);
    assert.match(meta.physical.acceleration, /r\^5/);
  });

  it('notes that disk hits are GPU-only', () => {
    assert.ok(
      meta.notes.some((n) => /GPU-only/i.test(n) || /disk hits/i.test(n))
    );
  });

  it('bolometric weight documents T_REF', () => {
    assert.match(meta.presentation.bolometricWeight, new RegExp(String(T_REF)));
  });

  it('missingExportKeys is empty for a valid sidecar', () => {
    assert.deepEqual(missingExportKeys(meta), []);
  });

  it('missingExportKeys reports absent physical keys', () => {
    const bad = structuredClone(meta);
    delete bad.physical.maxSteps;
    assert.ok(missingExportKeys(bad).includes('physical.maxSteps'));
  });
});

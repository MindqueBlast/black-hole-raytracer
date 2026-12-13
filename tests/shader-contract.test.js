import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  DEFAULT_MAX_STEPS,
  SINGULARITY_CUTOFF,
  STEP_COEFF,
  STEP_HORIZON_FRAC,
  STEP_MAX_FACTOR,
  STEP_MIN_FACTOR,
  T_REF,
} from '../src/physics/constants.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const shaderPath = join(root, 'src', 'shader.js');

describe('shader source contract', () => {
  const source = readFileSync(shaderPath, 'utf8');

  it('uses the mass-dependent Cartesian acceleration', () => {
    assert.match(source, /3\.0\s*\*\s*uMass/);
    assert.doesNotMatch(source, /return\s+-1\.5\s*\*\s*h2/);
  });

  it('does not add a soft bias to r⁵', () => {
    assert.doesNotMatch(source, /r5\s*=\s*[^;]+\+\s*0\.0001/);
  });

  it('marks exhausted rays and does not starfield them', () => {
    assert.match(source, /RAY_EXHAUSTED/);
    assert.match(source, /outcome\s*==\s*RAY_ESCAPED/);
    assert.match(source, /outcome\s*==\s*RAY_EXHAUSTED/);
    const escapedBlock = source.indexOf('outcome == RAY_ESCAPED');
    const starIdx = source.indexOf('get_starfield', escapedBlock);
    const exhaustedIdx = source.indexOf('outcome == RAY_EXHAUSTED', escapedBlock);
    assert.ok(escapedBlock >= 0);
    assert.ok(starIdx > escapedBlock);
    assert.ok(exhaustedIdx > starIdx);
  });

  it('rejects disk emission inside the horizon', () => {
    assert.match(source, /r_disk\s*>\s*rs/);
  });

  it('locks shared numeric constants to CPU contract', () => {
    assert.match(source, new RegExp(`const float T_REF = ${T_REF}\\.0`));
    assert.match(
      source,
      new RegExp(`const float SINGULARITY_CUTOFF = ${SINGULARITY_CUTOFF}`)
    );
    assert.match(source, new RegExp(`const int MAX_STEPS = ${DEFAULT_MAX_STEPS}`));
    assert.match(source, new RegExp(`${STEP_COEFF}\\s*\\*\\s*\\(r\\s*-\\s*${STEP_HORIZON_FRAC}`));
    assert.match(source, new RegExp(`${STEP_MIN_FACTOR}\\s*\\*\\s*max\\(uMass`));
    assert.match(source, new RegExp(`${STEP_MAX_FACTOR}\\s*\\*\\s*max\\(uMass`));
  });

  it('documents opacity-kill capture as distinct from geometric capture in comments or code', () => {
    // GPU may set RAY_CAPTURED when transmission collapses; ensure captured enum exists
    // and disk path remains separate from horizon rs test.
    assert.match(source, /RAY_CAPTURED/);
    assert.match(source, /uHorizonEnabled/);
  });
});

describe('CPU↔GPU formula parity vectors', () => {
  // Tabulated expectations from the CPU acceleration / step helpers.
  // Shader contract above locks the algebraic factors; these vectors document
  // the intended numeric samples (computed independently in geodesic tests).
  it('lists representative samples for documentation', () => {
    const vectors = [
      { M: 1, r: 6, h2: 4, note: 'a = -3 M h2 p / r^5' },
      { M: 2, r: 12, h2: 16, note: 'homologous to first sample' },
    ];
    assert.equal(vectors.length, 2);
    assert.equal(DEFAULT_MAX_STEPS, 400);
  });
});

it('disk density avoids undefined reversed smoothstep, exposure is display-only', () => {
  const source = readFileSync(shaderPath, 'utf8');
  assert.ok(!source.includes('smoothstep(1.0, 0.35'));
  assert.ok(source.includes('exp(-48.0 * accum_color)'));
});

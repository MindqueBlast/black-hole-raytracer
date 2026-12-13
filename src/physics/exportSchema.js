/**
 * Pure PNG sidecar metadata builder — no DOM or WebGL dependencies.
 */

import {
  ACCELERATION_LABEL,
  DEFAULT_MAX_STEPS,
  T_REF,
} from './constants.js';
import { APP_VERSION, MODEL_ID } from './model.js';

export const PHYSICAL_KEYS = Object.freeze([
  'mass',
  'lengthUnits',
  'diskInnerRs',
  'diskOuterRs',
  'cameraDistanceRs',
  'escapeRadiusRs',
  'diskInner',
  'diskOuter',
  'dopplerEnabled',
  'horizonEnabled',
  'cameraDistance',
  'cameraTiltRad',
  'cameraOrbitRad',
  'escapeRadius',
  'maxSteps',
  'integrator',
  'acceleration',
]);

export const PRESENTATION_KEYS = Object.freeze([
  'time',
  'diagnosticMode',
  'driftRangeLog10',
  'diagnosticExcludesDisk',
  'renderScale',
  'resolution',
  'artisticEmissivityNoise',
  'blackbodyChromaticity',
  'bolometricWeight',
  'diskDisplayExposure',
]);

/**
 * @param {object} state
 * @param {number} state.mass
 * @param {number} state.diskInner
 * @param {number} state.diskOuter
 * @param {boolean} state.dopplerEnabled
 * @param {boolean} state.horizonEnabled
 * @param {number} state.cameraDistance
 * @param {number} state.cameraTiltRad
 * @param {number} state.cameraOrbitRad
 * @param {number} state.escapeRadius
 * @param {number} state.time
 * @param {number} state.renderScale
 * @param {{width:number,height:number}} state.resolution
 */
export function buildExportMetadata(state) {
  return {
    modelId: MODEL_ID,
    appVersion: APP_VERSION,
    physical: {
      mass: state.mass,
      lengthUnits: 'internal geometric units; UI lengths divided by 2M',
      diskInnerRs: state.diskInner / (2 * state.mass),
      diskOuterRs: state.diskOuter / (2 * state.mass),
      cameraDistanceRs: state.cameraDistance / (2 * state.mass),
      escapeRadiusRs: state.escapeRadius / (2 * state.mass),
      diskInner: state.diskInner,
      diskOuter: state.diskOuter,
      dopplerEnabled: state.dopplerEnabled,
      horizonEnabled: state.horizonEnabled,
      cameraDistance: state.cameraDistance,
      cameraTiltRad: state.cameraTiltRad,
      cameraOrbitRad: state.cameraOrbitRad,
      escapeRadius: state.escapeRadius,
      maxSteps: DEFAULT_MAX_STEPS,
      integrator: 'RK4',
      acceleration: ACCELERATION_LABEL,
    },
    presentation: {
      time: state.time,
      diagnosticMode: state.diagnosticMode ?? 0,
      driftRangeLog10: state.diagnosticMode ? [-12,0] : null,
      diagnosticExcludesDisk: Boolean(state.diagnosticMode),
      renderScale: state.renderScale,
      resolution: {
        width: state.resolution.width,
        height: state.resolution.height,
      },
      artisticEmissivityNoise: true,
      blackbodyChromaticity: 'Tanner Helland 1000K-40000K',
      diskDisplayExposure: '1 - exp(-48 * accumulated disk RGB); visualization only',
      bolometricWeight: `(T_obs / T_ref)^4 with T_ref = ${T_REF} K`,
    },
    notes: [
      'Spatial Cartesian ODE; not a photon four-momentum integrator.',
      'Disk g-factor uses circular Schwarzschild orbits; not full radiative transfer.',
      'Camera rays use Euclidean unit directions at finite r_cam (O(M/r_cam) sky error).',
      'CPU integrate() classifies capture/escape/exhausted only; disk hits are GPU-only.',
    ],
  };
}

/** Returns a list of missing required top-level / nested keys, or []. */
export function missingExportKeys(meta) {
  const missing = [];
  if (!meta || typeof meta !== 'object') return ['<root>'];
  if (meta.modelId !== MODEL_ID) missing.push('modelId');
  if (meta.appVersion !== APP_VERSION) missing.push('appVersion');
  if (!meta.physical || typeof meta.physical !== 'object') {
    missing.push('physical');
  } else {
    for (const k of PHYSICAL_KEYS) {
      if (!(k in meta.physical)) missing.push(`physical.${k}`);
    }
  }
  if (!meta.presentation || typeof meta.presentation !== 'object') {
    missing.push('presentation');
  } else {
    for (const k of PRESENTATION_KEYS) {
      if (!(k in meta.presentation)) missing.push(`presentation.${k}`);
    }
  }
  if (!Array.isArray(meta.notes)) missing.push('notes');
  return missing;
}

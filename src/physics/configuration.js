import { MODEL_ID } from './model.js';

const numberRanges = {
  mass: [0.1, 2.5], inner: [3, 12], outer: [7.5, 50],
  tilt: [-85 * Math.PI / 180, 85 * Math.PI / 180], orbit: [-1e9, 1e9], time: [0, 1e9],
};
const keys = ['mass', 'inner', 'outer', 'tilt', 'orbit', 'time', 'scale', 'mode', 'doppler', 'horizon'];
export const CONFIG_SCALES = Object.freeze([0.5, 0.8, 1, 1.5]);

function check(config) {
  for (const [key, [min, max]] of Object.entries(numberRanges)) {
    const value = config[key];
    if (!Number.isFinite(value) || value < min || value > max) throw new RangeError('Invalid setting: ' + key);
  }
  if (config.outer < config.inner + 0.1 - 1e-8) throw new RangeError('The disk radii overlap.');
  if (![0, 1, 2].includes(config.mode) || !CONFIG_SCALES.includes(config.scale) ||
      typeof config.doppler !== 'boolean' || typeof config.horizon !== 'boolean') {
    throw new RangeError('Unsupported rendering settings.');
  }
  return config;
}

export function readSnapshot(snapshot) {
  if (snapshot?.modelId !== MODEL_ID || !snapshot.physical || !snapshot.presentation) {
    throw new TypeError('Select a Schwarzschild Cartesian v1 snapshot JSON.');
  }
  const p = snapshot.physical;
  const v = snapshot.presentation;
  return check({
    mass: p.mass, inner: p.diskInnerRs ?? p.diskInner / (2 * p.mass), outer: p.diskOuterRs ?? p.diskOuter / (2 * p.mass),
    tilt: p.cameraTiltRad, orbit: p.cameraOrbitRad, time: v.time ?? 0, scale: v.renderScale ?? 0.8,
    mode: v.diagnosticMode ?? 0, doppler: p.dopplerEnabled, horizon: p.horizonEnabled,
  });
}

export function encodeConfiguration(config) {
  check(config);
  return new URLSearchParams({scene: '1', ...Object.fromEntries(keys.map(key => [
    key, typeof config[key] === 'boolean' ? Number(config[key]) : config[key],
  ]))}).toString();
}

export function decodeConfiguration(params) {
  if (!params.has('scene')) return null;
  if (params.get('scene') !== '1') throw new TypeError('Unsupported scene link version.');
  const config = Object.fromEntries(keys.map(key => {
    const input = params.get(key);
    if (input === null || input.trim() === '') throw new TypeError('Missing setting: ' + key);
    if (key === 'doppler' || key === 'horizon') {
      if (input !== '0' && input !== '1') throw new TypeError('Invalid setting: ' + key);
      return [key, input === '1'];
    }
    return [key, Number(input)];
  }));
  return check(config);
}

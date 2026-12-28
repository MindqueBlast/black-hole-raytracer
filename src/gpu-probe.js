import * as THREE from 'three';
import { vertexShader, fragmentShader } from './shader.js';

export function createProbe() {
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: false, alpha: false });
  renderer.setSize(1, 1, false);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    uDiagnostic: { value: 3 },
    uProbePosition: { value: new THREE.Vector3() },
    uProbeVelocity: { value: new THREE.Vector3() },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uMass: { value: 0.5 },
    uEscapeRadius: { value: 16 },
    uHorizonEnabled: { value: true },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, uniforms, depthWrite: false, depthTest: false,
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  return { renderer, scene, camera, uniforms, markDirty() {} };
}

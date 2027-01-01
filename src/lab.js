import './platform.js';
import { initValidation } from './ui/validation.js';
import { downloadBlob } from './ui/download.js';
import { initRayFigure } from './ui/rayFigure.js';

initRayFigure();

let probe;
initValidation({
  downloadBlob,
  async createProbe() {
    if (!probe) {
      const { createProbe } = await import('./gpu-probe.js');
      probe ??= createProbe();
    }
    return probe;
  },
});

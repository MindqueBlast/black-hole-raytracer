import { showToast } from './toast.js';
import { motion } from './motion.js';

export function initCompare(canvas, render) {
  const button = document.getElementById('compare');
  if (!button || !canvas) return;
  const parent = canvas.parentElement;
  const overlay = document.createElement('div');
  overlay.className = 'comparison';
  overlay.hidden = true;
  overlay.innerHTML =
    '<canvas aria-hidden="true"></canvas><span>Frozen</span><span>Current</span><div class="split"><button type="button" role="slider" aria-label="Comparison divider" aria-valuemin="0" aria-valuemax="100">↔</button></div>';
  parent.append(overlay);
  const frozen = overlay.querySelector('canvas');
  const divider = overlay.querySelector('button');
  let percent, ratio;
  function position(value) {
    percent = Math.max(0, Math.min(100, Math.round(value)));
    overlay.style.setProperty('--split', percent + '%');
    divider.setAttribute('aria-valuenow', percent);
  }
  function stop() {
    overlay.hidden = true;
    button.setAttribute('aria-pressed', 'false');
    button.title = 'Compare with a frozen frame';
    frozen.width = frozen.height = 1;
  }
  button.onclick = () => {
    if (!overlay.hidden) return stop();
    render();
    frozen.width = canvas.width;
    frozen.height = canvas.height;
    frozen.getContext('2d').drawImage(canvas, 0, 0);
    ratio = parent.clientWidth / parent.clientHeight;
    position(50);
    overlay.hidden = false;
    button.setAttribute('aria-pressed', 'true');
    button.title = 'End comparison';
    motion(overlay, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    divider.title = 'Drag or use the arrow keys to compare frames';
  };
  divider.onpointerdown = (e) => divider.setPointerCapture(e.pointerId);
  divider.onpointermove = (e) => {
    if (!divider.hasPointerCapture(e.pointerId)) return;
    const box = parent.getBoundingClientRect();
    position(((e.clientX - box.left) * 100) / box.width);
  };
  divider.onkeydown = (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    position(
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? 100
          : percent + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 10 : 1),
    );
  };
  new ResizeObserver(() => {
    if (
      !overlay.hidden &&
      parent.clientHeight &&
      Math.abs(parent.clientWidth / parent.clientHeight - ratio) > 0.005
    ) {
      stop();
      showToast('Comparison ended because the frame changed size.');
    }
  }).observe(parent);
}

/** Small, cancellable UI animations. No changes to ray state or exported pixels. */
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const running = new WeakMap();
export function motion(element, frames, options = {}) {
  if (!element || reduced() || typeof element.animate !== 'function') return;
  running.get(element)?.cancel();
  const animation = element.animate(frames, {
    duration: 300, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'none', ...options,
  });
  running.set(element, animation);
  animation.finished.catch(() => {}).finally(() => {
    if (running.get(element) === animation) running.delete(element);
  });
}
export function initMotion() {
  const viewport = document.querySelector('#canvas-container');
  const canvas = document.querySelector('#raytracer-canvas');
  const mode = document.querySelector('#diagnostic-mode');
  const refreshView = () => motion(viewport, [
    {opacity: .84, transform:'scale(.995)'},
    {opacity:1, transform:'scale(1)'}
  ], {duration:380});
  document.querySelectorAll('.preset-btn,#btn-reset,.res-btn').forEach(el=>el.addEventListener('click', refreshView));
  mode?.addEventListener('change', refreshView);
  canvas?.addEventListener('pointerdown',()=>viewport?.classList.add('is-grabbing'));
  ['pointerup','pointercancel','blur'].forEach(name=>window.addEventListener(name,()=>viewport?.classList.remove('is-grabbing')));
  document.querySelectorAll('details.control-group, details.science-details').forEach(detail=>{
    detail.addEventListener('toggle',()=>{
      if(detail.open) motion(detail.querySelector('.control-body') ?? detail.querySelector('p'),[
        {opacity:.25,transform:'translateY(-5px)'},{opacity:1,transform:'translateY(0)'}
      ],{duration:260});
    });
  });
}

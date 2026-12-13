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
  // Same-origin page links receive an exit transition; hashes retain native scrolling.
  // Respect new-tab modifiers, downloads, and users who prefer reduced motion.
  let navigating=false;
  document.addEventListener('click',event=>{
    const link=event.target.closest?.('a[href]');
    if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.download||link.target&&link.target!=='_self'||reduced())return;
    const url=new URL(link.href,location.href);
    if(url.origin!==location.origin||url.pathname===location.pathname||!['/','/guide.html'].includes(url.pathname))return;
    event.preventDefault();
    if(navigating)return;
    navigating=true;
    document.documentElement.classList.add('page-leaving');
    setTimeout(()=>location.assign(url.href),180);
  });
  window.addEventListener('pageshow',()=>{navigating=false;document.documentElement.classList.remove('page-leaving')});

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
  const nav = [...document.querySelectorAll('.workspace-link')];
  const setCurrent = id => nav.forEach(link => {
    const active = link.hash === '#'+id;
    if(active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
  const lab=document.querySelector('#research-lab');
  if(lab){
    const updateNav=()=>setCurrent(lab.getBoundingClientRect().top<innerHeight*.45?'research-lab':'observe');
    let queued=false;
    window.addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;updateNav()})}},{passive:true});
    window.addEventListener('resize',updateNav); updateNav();
    if('IntersectionObserver' in window){
      const observer=new IntersectionObserver(entries=>{
        for(const e of entries) if(e.isIntersecting){
          motion(e.target,[{opacity:.45,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{duration:480});
          observer.unobserve(e.target);
        }
      },{threshold:.12});
      observer.observe(lab);
    }
  }
}

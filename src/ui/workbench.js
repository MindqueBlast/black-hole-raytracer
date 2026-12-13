import { motion } from './motion.js';
/** Accessible instrument tabs; independent of renderer and validation state. */
export function initWorkbench() {
  const tabs = Array.from(document.querySelectorAll('.inspector-tabs [role="tab"]'));
  if (!tabs.length) return;
  function select(tab, focus = false) {
    const previous=tabs.find(t=>t.getAttribute('aria-selected')==='true');
    for (const button of tabs) {
      const active = button === tab;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
    }
    const index=tabs.indexOf(tab);
    tab.parentElement.style.setProperty('--tab-index', String(index));
    if(previous!==tab) motion(document.getElementById(tab.getAttribute('aria-controls')), [{opacity:.2,transform:'translateX('+ (index>tabs.indexOf(previous)?8:-8)+'px)'},{opacity:1,transform:'translateX(0)'}],{duration:300});
    if (focus) tab.focus({preventScroll:true});
  }
  tabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>select(tab));
    tab.addEventListener('keydown',e=>{
      let n;
      if(e.key==='ArrowLeft')n=(index+tabs.length-1)%tabs.length;
      if(e.key==='ArrowRight')n=(index+1)%tabs.length;
      if(e.key==='Home')n=0;
      if(e.key==='End')n=tabs.length-1;
      if(n===undefined)return;
      e.preventDefault();select(tabs[n],true);
    });
  });
  select(tabs.find(t=>t.getAttribute('aria-selected')==='true')??tabs[0]);
}

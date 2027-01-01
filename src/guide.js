import './platform.js';
import { motion } from './ui/motion.js';
import { initRayFigure } from './ui/rayFigure.js';

initRayFigure();

const accordion = document.getElementById('guide-accordion');
function updateItem(item, open){
  item.classList.toggle('active',open);
  item.querySelector('.accordion-header')?.setAttribute('aria-expanded',String(open));
  const content=item.querySelector('.accordion-content');
  if(content){ content.inert=!open; content.setAttribute('aria-hidden',String(!open)); }
}
if (accordion) {
  accordion.querySelectorAll('.accordion-item').forEach(item=>updateItem(item,true));
  accordion.querySelectorAll('.accordion-header').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.accordion-item');
      if (!item) return;
      const open = !item.classList.contains('active');
      updateItem(item, open);
      if (open) {
        motion(item.querySelector('.accordion-content'),[{opacity:.25,transform:'translateY(-6px)'},{opacity:1,transform:'translateY(0)'}],{duration:350});
      }
    });
  });
}

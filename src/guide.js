import './style.css';
import { initTheme } from './ui/theme.js';
import { motion, initMotion } from './ui/motion.js';

initTheme();
initMotion();

const accordion = document.getElementById('guide-accordion');
function updateItem(item, open){
  item.classList.toggle('active',open);
  item.querySelector('.accordion-header')?.setAttribute('aria-expanded',String(open));
  const content=item.querySelector('.accordion-content');
  if(content){ content.inert=!open; content.setAttribute('aria-hidden',String(!open)); }
}
if (accordion) {
  accordion.querySelectorAll('.accordion-item').forEach(item=>updateItem(item,item.classList.contains('active')));
  accordion.querySelectorAll('.accordion-header').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.accordion-item');
      if (!item) return;
      const wasOpen = item.classList.contains('active');
      accordion.querySelectorAll('.accordion-item').forEach((el) => {
        updateItem(el,false);
      });
      if (!wasOpen) {
        updateItem(item,true);
        motion(item.querySelector('.accordion-content'),[{opacity:.25,transform:'translateY(-6px)'},{opacity:1,transform:'translateY(0)'}],{duration:350});
      }
    });
  });
}

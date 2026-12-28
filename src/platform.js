import './style.css';
import './platform.css';
import { initTheme } from './ui/theme.js';
import { initMotion } from './ui/motion.js';

initTheme();
initMotion();

const dialog = document.getElementById('figure-dialog');
if (dialog && typeof dialog.showModal === 'function') {
  document.querySelectorAll('.figure-open').forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.querySelector('h2').textContent = link.dataset.title;
    dialog.querySelector('p').textContent = link.dataset.caption;
    const image = dialog.querySelector('img');
    image.src = link.href;
    image.alt = link.querySelector('img').alt;
    dialog.showModal();
  }));
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
}

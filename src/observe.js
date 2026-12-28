import './platform.js';

import('./main.js').catch(error => {
  console.error(error);
  document.getElementById('viewport-error').hidden = false;
  document.querySelectorAll('.observe-tools button, .viewport-panel button, .viewport-panel select, #instrument-controls input').forEach(control => { control.disabled = true; });
});

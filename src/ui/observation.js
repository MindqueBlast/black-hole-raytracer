import { readSnapshot, encodeConfiguration, decodeConfiguration } from '../physics/configuration.js';
import { showToast } from './toast.js';

const el = id => document.getElementById(id);

export function initObservation({ currentExportMetadata, applyConfiguration }) {
  try {
    const config = decodeConfiguration(new URLSearchParams(location.search));
    if (config) applyConfiguration(config);
  } catch (error) {
    showToast(error.message, { tone: 'danger' });
  }

  const fileInput = el('scene-file');
  el('import-scene').onclick = () => fileInput.click();
  fileInput.onchange = async () => {
    const file = fileInput.files[0];
    if (!file) return;
    try {
      if (file.size > 100_000) throw new Error('Choose a snapshot JSON under 100 kB.');
      applyConfiguration(readSnapshot(JSON.parse(await file.text())));
      history.replaceState(history.state, '', '/observe.html');
      showToast('Scene loaded and paused at the saved time.', { tone: 'success' });
    } catch (error) {
      showToast(error.message, { tone: 'danger' });
    } finally {
      fileInput.value = '';
    }
  };

  const shareDialog = el('share-dialog');
  const shareField = el('scene-link');
  const shareFeedback = el('share-feedback');
  el('share-scene').onclick = () => {
    try {
      const url = new URL('/observe.html', location.origin);
      url.search = encodeConfiguration(readSnapshot(currentExportMetadata()));
      shareField.value = url.href;
      shareFeedback.textContent = '';
      shareDialog.showModal();
      shareField.select();
    } catch (error) {
      showToast(error.message, { tone: 'danger' });
    }
  };
  el('copy-scene').onclick = async () => {
    try {
      await navigator.clipboard.writeText(shareField.value);
      shareFeedback.textContent = 'Scene link copied.';
    } catch {
      shareField.select();
      shareFeedback.textContent = 'Select and copy the link above.';
    }
  };

  const controls = el('instrument-controls');
  const controlsToggle = el('toggle-controls');
  controlsToggle.onclick = () => {
    controls.hidden = !controls.hidden;
    controlsToggle.setAttribute('aria-expanded', String(!controls.hidden));
    controlsToggle.textContent = controls.hidden ? 'Show controls' : 'Hide controls';
    controls.parentElement.classList.toggle('controls-hidden', controls.hidden);
  };

  const view = document.querySelector('.viewport-panel');
  const fullscreen = el('fullscreen-view');
  function updateFullscreen() {
    const active = document.fullscreenElement === view || view.classList.contains('immersive');
    fullscreen.textContent = active ? 'Exit fullscreen' : 'Fullscreen';
    fullscreen.setAttribute('aria-pressed', String(active));
  }
  function setImmersive(active) {
    view.classList.toggle('immersive', active);
    document.body.classList.toggle('immersive-active', active);
    updateFullscreen();
  }
  fullscreen.onclick = async () => {
    if (document.fullscreenElement === view) {
      await document.exitFullscreen();
    } else if (view.classList.contains('immersive')) {
      setImmersive(false);
    } else {
      try {
        if (!view.requestFullscreen) throw new Error('Fullscreen unavailable');
        await view.requestFullscreen();
      } catch {
        setImmersive(true);
      }
    }
  };
  document.addEventListener('fullscreenchange', updateFullscreen);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && view.classList.contains('immersive')) setImmersive(false);
  });

  const focusBtn = el('focus-view');
  function setFocus(active) {
    document.body.classList.toggle('focus-view', active);
    if (focusBtn) {
      focusBtn.setAttribute('aria-pressed', String(active));
      focusBtn.textContent = active ? 'Exit focus' : 'Focus';
    }
    window.dispatchEvent(new Event('resize'));
  }
  if (focusBtn) focusBtn.onclick = () => setFocus(!document.body.classList.contains('focus-view'));
  document.addEventListener('keydown', event => {
    if (document.querySelector('dialog[open],.tour-welcome:not([hidden]),.tour-card:not([hidden])') || event.defaultPrevented) return;
    if (!event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey &&
        !event.target.closest('button,a,input,textarea,select,[contenteditable]')) {
      if (event.key.toLowerCase() === 't') el('trace-pixel').click();
      if (event.code === 'Space') {
        event.preventDefault();
        el('btn-play-pause').click();
      }
    }
    if (event.key === 'Escape' && document.body.classList.contains('focus-view')) setFocus(false);
    if ((event.key === 'f' || event.key === 'F') && !event.metaKey && !event.ctrlKey && !event.altKey) {
      if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
      event.preventDefault();
      setFocus(!document.body.classList.contains('focus-view'));
    }
  });
}

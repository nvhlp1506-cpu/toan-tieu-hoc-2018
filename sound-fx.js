/* Âm thanh phản hồi tổng hợp bằng Web Audio API (không cần file âm thanh rời). */
(function () {
  let ctx = null;

  function isEnabled() {
    try {
      const saved = JSON.parse(localStorage.getItem('vqt-game') || '{}');
      return saved.sound !== false;
    } catch {
      return true;
    }
  }

  function setEnabled(next) {
    try {
      const saved = JSON.parse(localStorage.getItem('vqt-game') || '{}');
      saved.sound = !!next;
      localStorage.setItem('vqt-game', JSON.stringify(saved));
    } catch {}
    syncButton();
  }

  function audioContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(ac, freq, startOffset, duration, type = 'sine', gainVal = 0.08) {
    const t = ac.currentTime + startOffset;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(gainVal, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  function play(kind) {
    if (!isEnabled()) return;
    const ac = audioContext();
    if (!ac) return;
    if (kind === 'click') {
      tone(ac, 540, 0, 0.06, 'triangle', 0.05);
    } else if (kind === 'correct') {
      tone(ac, 523.25, 0, 0.11, 'triangle', 0.08);
      tone(ac, 659.25, 0.08, 0.14, 'triangle', 0.09);
      tone(ac, 783.99, 0.16, 0.2, 'sine', 0.09);
    } else if (kind === 'wrong') {
      tone(ac, 260, 0, 0.14, 'sawtooth', 0.05);
      tone(ac, 196, 0.12, 0.22, 'sawtooth', 0.05);
    } else if (kind === 'cast') {
      tone(ac, 440, 0, 0.09, 'sine', 0.06);
      tone(ac, 880, 0.06, 0.14, 'triangle', 0.06);
    } else if (kind === 'victory') {
      tone(ac, 523.25, 0, 0.12, 'triangle', 0.08);
      tone(ac, 659.25, 0.1, 0.12, 'triangle', 0.08);
      tone(ac, 783.99, 0.2, 0.14, 'triangle', 0.09);
      tone(ac, 1046.5, 0.32, 0.34, 'sine', 0.1);
    }
  }

  function syncButton() {
    if (typeof document === 'undefined') return;
    const actions = document.querySelector('.top-actions');
    if (!actions) return;
    let btn = document.getElementById('soundToggleBtn');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'soundToggleBtn';
      btn.type = 'button';
      btn.className = 'auth-lock-btn';
      btn.addEventListener('click', () => {
        const next = !isEnabled();
        setEnabled(next);
        if (next) play('click');
      });
      actions.prepend(btn);
    }
    const on = isEnabled();
    btn.textContent = on ? '🔊 Âm' : '🔇 Tắt';
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? 'Tắt âm thanh hiệu ứng' : 'Bật âm thanh hiệu ứng');
  }

  window.SoundFX = Object.freeze({ play, isEnabled, setEnabled, syncButton });

  if (typeof document === 'undefined') return;
  if (typeof render === 'function') {
    const renderBeforeSound = render;
    render = function () {
      renderBeforeSound();
      syncButton();
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncButton);
  else syncButton();
})();

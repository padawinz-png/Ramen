// Tiny synthesized sound effects, so the game needs no audio files.
(function () {
  let ctx = null;
  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, when) {
    if (!Config.get('sound')) return;
    const a = ac(); if (!a) return;
    const t = a.currentTime + (when || 0);
    const o = a.createOscillator(); const g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  window.SFX = {
    tap() { tone(520, 0.06, 'triangle', 0.08); },
    pour() { tone(180, 0.25, 'sine', 0.12); tone(140, 0.3, 'sine', 0.08, 0.05); },
    splash() { tone(300, 0.15, 'sawtooth', 0.04); },
    bell() { tone(1320, 0.5, 'sine', 0.12); tone(1980, 0.4, 'sine', 0.06, 0.02); },
    good() { tone(660, 0.12, 'triangle'); tone(880, 0.12, 'triangle', 0.15, 0.1); tone(1320, 0.2, 'triangle', 0.15, 0.2); },
    meh() { tone(440, 0.15, 'triangle'); tone(415, 0.2, 'triangle', 0.12, 0.12); },
    bad() { tone(200, 0.25, 'square', 0.08); tone(150, 0.35, 'square', 0.08, 0.15); },
    door() { tone(880, 0.1, 'sine', 0.08); tone(660, 0.15, 'sine', 0.08, 0.1); },
    unlock() { ac(); },
  };
  window.addEventListener('pointerdown', () => SFX.unlock(), { once: true });
})();

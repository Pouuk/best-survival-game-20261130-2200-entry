// Synthesized sound only: wind, fire crackle, pickup chimes and wolf
// growls, all made with WebAudio oscillators and noise — no audio files.
// Everything is quiet until the first click or keypress, and the game
// plays fine muted (N toggles sound).
export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    muted: false,
    windGain: null,
    fireGain: null,
    started: false,
  };

  function ensure() {
    if (audio.ctx) return true;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      audio.ctx = new Ctx();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.5;
      audio.master.connect(audio.ctx.destination);
      startWind(audio);
      return true;
    } catch {
      return false;
    }
  }

  function startWind(a) {
    const len = a.ctx.sampleRate * 2;
    const buffer = a.ctx.createBuffer(1, len, a.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.98 + white * 0.02;
      data[i] = last * 3;
    }
    const source = a.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = a.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    a.windGain = a.ctx.createGain();
    a.windGain.gain.value = 0.05;
    source.connect(filter);
    filter.connect(a.windGain);
    a.windGain.connect(a.master);
    source.start();
  }

  function blip(freq, dur, type, vol, slideTo) {
    if (!audio.ctx || audio.muted) return;
    const now = audio.ctx.currentTime;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    unlock() {
      if (ensure() && audio.ctx.state === 'suspended') audio.ctx.resume();
      audio.started = true;
    },
    toggleMute() {
      audio.muted = !audio.muted;
      if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
      return audio.muted;
    },
    setNight(isNight) {
      if (audio.windGain) audio.windGain.gain.value = isNight ? 0.09 : 0.05;
    },
    setFire(nearFire) {
      if (!audio.ctx) return;
      if (!audio.fireGain) {
        const len = audio.ctx.sampleRate;
        const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
        const source = audio.ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const filter = audio.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 900;
        filter.Q.value = 0.6;
        audio.fireGain = audio.ctx.createGain();
        audio.fireGain.gain.value = 0;
        source.connect(filter);
        filter.connect(audio.fireGain);
        audio.fireGain.connect(audio.master);
        source.start();
      }
      audio.fireGain.gain.value = nearFire ? 0.06 : 0;
    },
    pickup() {
      blip(660, 0.12, 'sine', 0.16, 990);
    },
    chop() {
      blip(180, 0.08, 'triangle', 0.2, 90);
    },
    build() {
      blip(220, 0.16, 'triangle', 0.18, 330);
      blip(440, 0.2, 'sine', 0.1, 660);
    },
    hurt() {
      blip(160, 0.25, 'sawtooth', 0.2, 70);
    },
    wolf() {
      blip(90, 0.6, 'sawtooth', 0.14, 55);
    },
    // The nightfall howl: a low call that slides down twice, the pack
    // announcing itself as the dark closes in.
    howl() {
      blip(220, 0.9, 'sawtooth', 0.1, 90);
      setTimeout(() => blip(180, 0.9, 'sawtooth', 0.08, 70), 320);
    },
    // A trap snapping shut under a wolf's paw.
    trapSnap() {
      blip(320, 0.07, 'square', 0.18, 120);
    },
    // A fish breaking the pond's surface: a quick bright plip.
    splash() {
      blip(500, 0.1, 'sine', 0.16, 900);
      setTimeout(() => blip(700, 0.08, 'sine', 0.1, 1100), 70);
    },
    // A soft rising chime for a wound closing.
    heal() {
      blip(520, 0.18, 'sine', 0.14, 780);
    },
    win() {
      blip(523, 0.3, 'sine', 0.16);
      setTimeout(() => blip(659, 0.3, 'sine', 0.16), 180);
      setTimeout(() => blip(784, 0.5, 'sine', 0.18), 360);
    },
    get muted() {
      return audio.muted;
    },
  };
}

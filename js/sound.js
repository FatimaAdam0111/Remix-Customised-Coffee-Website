// Soft café sounds, made in the browser with the Web Audio API, so there are
// no audio files to download. Everything is quiet on purpose.
//   sound.pour()  : liquid running into a cup (filtered noise + a few bubbles)
//   sound.plop()  : a topping landing
//   sound.clink() : ice
//   sound.whirr() : the blender
//   sound.tap()   : a small UI click
const MASTER = 0.22;

const sound = (() => {
  let on = localStorage.getItem('remix.sound') !== 'false';
  const ctxRef = { current: null };

  // Browsers only allow audio after a click, so the context is made lazily.
  const ctx = () => {
    if (!on) return null;
    if (!ctxRef.current) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      const c = new AC();
      const master = c.createGain();
      master.gain.value = MASTER;
      master.connect(c.destination);
      ctxRef.current = { c, master };
    }
    if (ctxRef.current.c.state === 'suspended') ctxRef.current.c.resume();
    return ctxRef.current;
  };

  const noise = (c, seconds) => {
    const buffer = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buffer;
    return src;
  };

  const blip = (a, at, from, to, length, volume) => {
    const { c, master } = a;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(volume, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(g).connect(master);
    osc.start(at);
    osc.stop(at + length + 0.02);
  };

  const pour = (seconds = 0.9, thick = false) => {
    const a = ctx();
    if (!a) return;
    const { c, master } = a;
    const t = c.currentTime;
    const src = noise(c, seconds + 0.3);
    const band = c.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 0.9;
    band.frequency.setValueAtTime(thick ? 500 : 1100, t);
    band.frequency.linearRampToValueAtTime(thick ? 320 : 650, t + seconds); // the note drops as the cup fills
    const low = c.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 2400;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.55, t + 0.08);
    g.gain.setValueAtTime(0.5, t + seconds - 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds + 0.25);
    src.connect(band).connect(low).connect(g).connect(master);
    src.start(t);
    src.stop(t + seconds + 0.3);
    // a few gentle bubbles
    for (let i = 0; i < 4; i++) {
      const at = t + 0.15 + Math.random() * seconds * 0.8;
      blip(a, at, 380 + Math.random() * 260, 700 + Math.random() * 300, 0.06, 0.05);
    }
  };

  const plop = () => {
    const a = ctx();
    if (!a) return;
    blip(a, a.c.currentTime, 520, 170, 0.14, 0.22);
  };

  const clink = () => {
    const a = ctx();
    if (!a) return;
    const t = a.c.currentTime;
    [0, 0.09, 0.16].forEach((d, i) => blip(a, t + d, 2200 - i * 300, 2000 - i * 300, 0.12, 0.08));
  };

  const whirr = () => {
    const a = ctx();
    if (!a) return;
    const { c, master } = a;
    const t = c.currentTime;
    const src = noise(c, 1.3);
    const low = c.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.setValueAtTime(300, t);
    low.frequency.linearRampToValueAtTime(900, t + 0.5);
    low.frequency.linearRampToValueAtTime(400, t + 1.2);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.6, t + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);
    src.connect(low).connect(g).connect(master);
    src.start(t);
    src.stop(t + 1.3);
  };

  const tap = () => {
    const a = ctx();
    if (!a) return;
    blip(a, a.c.currentTime, 900, 600, 0.04, 0.06);
  };

  return {
    get on() { return on; },
    toggle() { on = !on; localStorage.setItem('remix.sound', String(on)); },
    pour, plop, clink, whirr, tap,
  };
})();

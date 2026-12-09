// Café sounds, made live in the browser with the Web Audio API, so there are
// no audio files to download. Each sound is built from layers, the way the
// real thing is made of several noises at once, and timed to its animation in
// js/machine.js (a jug tilts in before it pours, ice lands one cube at a time).
//
//   sound.espresso(s) : pump hum, then twin streams into the cup, then drips
//   sound.pour(opts)  : milk, cold foam or matcha from a jug; the note rises as
//                       the cup fills, like real liquid in a glass
//   sound.syrup()     : two pumps of a syrup bottle, then a thick pour
//   sound.squeeze()   : a sauce bottle squeezed into a drizzle
//   sound.whip()      : the whipped-cream nozzle hiss
//   sound.ice()       : the scoop, then cubes clinking into the glass
//   sound.sprinkle(k) : toppings or sugar landing (crunchy or soft by kind)
//   sound.shaker()    : cocoa or cinnamon shaken over the top
//   sound.blend()     : the blender motor spinning up and down
//   sound.lid()       : the lid snapping on
//   sound.cart()      : a whoosh and the till bell
//   sound.saved()     : a soft two-note chime
//   sound.soft()      : something taken out (a quiet swish)
//   sound.tap()       : a small wooden click for buttons
// Everything stays quiet and is limited so sounds never clip.
const MASTER = 0.5;

const sound = (() => {
  let on = localStorage.getItem('remix.sound') !== 'false';
  let A = null; // { c, bus, verb, noise }

  // Browsers only allow audio after a click, so everything is made lazily.
  function audio() {
    if (!on) return null;
    if (!A) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      const c = new AC();
      // bus -> gentle EQ -> compressor -> master volume -> speakers
      const bus = c.createGain();
      const warm = c.createBiquadFilter();
      warm.type = 'lowpass';
      warm.frequency.value = 9000;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.2;
      const master = c.createGain();
      master.gain.value = MASTER;
      bus.connect(warm).connect(comp).connect(master).connect(c.destination);

      // a small café room: a short, soft reverb shared by every sound
      const verb = c.createConvolver();
      verb.buffer = roomImpulse(c, 1.1);
      const verbOut = c.createGain();
      verbOut.gain.value = 0.22;
      verb.connect(verbOut).connect(comp);
      bus.connect(verb);

      // one long noise buffer, reused from a random point by every sound
      const noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      A = { c, bus, noise };
    }
    if (A.c.state === 'suspended') A.c.resume();
    return A;
  }

  function roomImpulse(c, seconds) {
    const len = Math.floor(c.sampleRate * seconds);
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        // early reflections then a smooth tail
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2) * (i < c.sampleRate * 0.012 ? 0.3 : 1);
      }
    }
    return buf;
  }

  /* ---------- building blocks ---------- */
  const rand = (a, b) => a + Math.random() * (b - a);

  // A noise source that starts at a random point of the shared buffer.
  function noiseAt(a, t, dur) {
    const src = a.c.createBufferSource();
    src.buffer = a.noise;
    src.loop = true;
    src.start(t, rand(0, 2.5));
    src.stop(t + dur + 0.05);
    return src;
  }
  function filter(a, type, freq, q = 0.7) {
    const f = a.c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }
  function gainNode(a, v = 0) {
    const g = a.c.createGain();
    g.gain.value = v;
    return g;
  }
  // attack, hold, release envelope on a gain node
  function shape(g, t, { attack = 0.01, peak = 1, hold = 0, release = 0.1 }) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    if (hold) g.gain.setValueAtTime(peak, t + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
  }
  // A short burst of filtered noise: clicks, ticks, grains.
  function burst(a, t, { freq = 3000, q = 1, type = 'bandpass', len = 0.01, level = 0.3, out = a.bus }) {
    const src = noiseAt(a, t, len + 0.02);
    const g = gainNode(a);
    src.connect(filter(a, type, freq, q)).connect(g).connect(out);
    shape(g, t, { attack: 0.001, peak: level, release: len });
  }
  // A single pitched tone with a decay (bell partials, glass, bubbles).
  function tone(a, t, { freq, to, type = 'sine', attack = 0.003, len = 0.2, level = 0.1, out = a.bus }) {
    const o = a.c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    const g = gainNode(a);
    o.connect(g).connect(out);
    shape(g, t, { attack, peak: level, release: len });
    o.start(t);
    o.stop(t + attack + len + 0.05);
  }
  // A bubble popping in liquid: a quick upward chirp (how real bubbles sound).
  function bubble(a, t, freq, level = 0.06) {
    tone(a, t, { freq, to: freq * rand(1.4, 1.9), len: rand(0.03, 0.07), level });
  }
  // A drop hitting the surface: a tiny click and a bubble.
  function drip(a, t, level = 0.08) {
    burst(a, t, { freq: 2500, q: 2, len: 0.006, level: level * 0.6 });
    bubble(a, t + 0.004, rand(900, 1400), level);
  }

  // Liquid running into a cup. Noise shaped by a moving band (the note rises
  // as the cup fills), a body layer for weight, random turbulence, bubbles.
  function stream(a, t, dur, { from = 700, to = 1300, level = 0.4, body = 0.2, gurgle = 0.35, bubbles = 6, thick = false } = {}) {
    const src = noiseAt(a, t, dur + 0.4);
    const band = filter(a, 'bandpass', from, thick ? 1.6 : 1.1);
    band.frequency.setValueAtTime(from, t);
    band.frequency.exponentialRampToValueAtTime(to, t + dur);
    const air = filter(a, 'highshelf', 3000);
    air.gain.value = thick ? -12 : -4;
    const g = gainNode(a);
    const turb = gainNode(a, 1);
    src.connect(band).connect(air).connect(turb).connect(g).connect(a.bus);
    shape(g, t, { attack: 0.06, peak: level, hold: Math.max(0, dur - 0.06), release: 0.22 });
    // turbulence: the level wobbles at random, like a real stream
    for (let x = t; x < t + dur; x += rand(0.025, 0.06)) {
      turb.gain.setTargetAtTime(1 - gurgle + Math.random() * gurgle * 2, x, 0.015);
    }
    // weight: low rumble of the liquid hitting liquid
    const low = noiseAt(a, t, dur + 0.4);
    const lg = gainNode(a);
    low.connect(filter(a, 'lowpass', thick ? 260 : 380, 0.9)).connect(lg).connect(a.bus);
    shape(lg, t, { attack: 0.08, peak: body, hold: Math.max(0, dur - 0.08), release: 0.25 });
    // bubbles, pitched with the rising note
    for (let i = 0; i < bubbles; i++) {
      const at = t + 0.05 + Math.random() * dur * 0.9;
      const p = (at - t) / dur;
      bubble(a, at, (thick ? 350 : 600) + p * (thick ? 250 : 700) + rand(-80, 120), thick ? 0.05 : 0.04);
    }
  }

  // A gulp of something thick (syrup glugs, sauce squelches).
  function glug(a, t, freq, level = 0.12) {
    const src = noiseAt(a, t, 0.12);
    const bp = filter(a, 'bandpass', freq, 6);
    bp.frequency.setValueAtTime(freq * 0.7, t);
    bp.frequency.exponentialRampToValueAtTime(freq * 1.4, t + 0.08);
    const g = gainNode(a);
    src.connect(bp).connect(g).connect(a.bus);
    shape(g, t, { attack: 0.01, peak: level, release: 0.09 });
    bubble(a, t + 0.03, freq * 1.2, level * 0.4);
  }

  // A glass ring: inharmonic partials, the way real glass rings.
  function glass(a, t, base, level = 0.07) {
    [[1, 1, 0.22], [2.32, 0.55, 0.14], [4.25, 0.32, 0.08], [6.8, 0.18, 0.05]].forEach(([m, v, len]) =>
      tone(a, t, { freq: base * m * rand(0.995, 1.005), len, level: level * v }));
  }

  /* ---------- the sounds ---------- */

  // Espresso from the machine. Matches the stream in js/machine.js: it runs
  // from 0 to about 1.3 s, and three drips land after it.
  function espresso(seconds = 1.1) {
    const a = audio();
    if (!a) return;
    const t = a.c.currentTime;
    const run = Math.max(0.6, seconds);
    // pump: a low buzzing hum with a slow wobble
    const hum = a.c.createOscillator();
    hum.type = 'sawtooth';
    hum.frequency.value = 50;
    const wob = a.c.createOscillator();
    wob.frequency.value = 7;
    const wobAmt = gainNode(a, 1.5);
    wob.connect(wobAmt).connect(hum.frequency);
    const hg = gainNode(a);
    hum.connect(filter(a, 'lowpass', 260, 2)).connect(hg).connect(a.bus);
    shape(hg, t, { attack: 0.08, peak: 0.16, hold: run + 0.05, release: 0.18 });
    hum.start(t); wob.start(t);
    hum.stop(t + run + 0.4); wob.stop(t + run + 0.4);
    // pump rattle on top of the hum
    const rattle = noiseAt(a, t, run + 0.3);
    const rg = gainNode(a);
    rattle.connect(filter(a, 'bandpass', 420, 5)).connect(rg).connect(a.bus);
    shape(rg, t, { attack: 0.05, peak: 0.05, hold: run, release: 0.15 });
    // twin streams of coffee, thin and trickly
    stream(a, t + 0.12, run - 0.1, { from: 900, to: 1700, level: 0.3, body: 0.12, gurgle: 0.5, bubbles: 9 });
    // the last drips from the spouts
    [1.65, 1.77, 1.89].forEach((d) => drip(a, t + d * (run / 1.1), 0.07));
  }

  // Milk, cold foam or whisked matcha from a jug. The jug tilts in first, so
  // the pour starts about half a second after the click (see m-vstream).
  function pour({ kind = 'milk', hot = false, seconds = 0.8 } = {}) {
    const a = audio();
    if (!a) return;
    const t = a.c.currentTime;
    // the steel jug set down beside the cup
    burst(a, t + 0.26, { freq: 1800, q: 3, len: 0.03, level: 0.06 });
    tone(a, t + 0.26, { freq: 2900, len: 0.18, level: 0.012 });
    // hot milk: a puff of steam from the wand just before it pours
    if (hot && kind === 'milk') {
      const s = noiseAt(a, t, 0.5);
      const sg = gainNode(a);
      s.connect(filter(a, 'highpass', 4200, 0.7)).connect(sg).connect(a.bus);
      shape(sg, t + 0.02, { attack: 0.05, peak: 0.08, hold: 0.12, release: 0.22 });
    }
    const start = t + 0.52;
    if (kind === 'foam') stream(a, start, seconds, { from: 420, to: 700, level: 0.26, body: 0.22, gurgle: 0.2, bubbles: 10, thick: true });
    else stream(a, start, seconds, { from: 620, to: 1250, level: 0.36, body: 0.2, gurgle: 0.28, bubbles: kind === 'matcha' ? 4 : 6 });
  }

  // A syrup bottle: two pump strokes (chk-chk), then a thick, glugging pour.
  function syrup() {
    const a = audio();
    if (!a) return;
    const t = a.c.currentTime;
    [0.3, 0.46].forEach((d) => {
      burst(a, t + d, { freq: 1400, q: 4, len: 0.018, level: 0.14 });
      burst(a, t + d + 0.05, { freq: 900, q: 3, len: 0.03, level: 0.07 });
    });
    stream(a, t + 0.56, 0.7, { from: 360, to: 620, level: 0.22, body: 0.24, gurgle: 0.5, bubbles: 2, thick: true });
    [0.66, 0.84, 1.02, 1.18].forEach((d, i) => glug(a, t + d + rand(-0.02, 0.02), 320 + i * 40, 0.1));
  }

  // A sauce bottle squeezed (caramel or chocolate drizzle).
  function squeeze() {
    const a = audio();
    if (!a) return;
    const t = a.c.currentTime + 0.3;
    // the squelch: air and sauce pushed through the nozzle
    const src = noiseAt(a, t, 1.1);
    const bp = filter(a, 'bandpass', 700, 4);
    for (let x = 0; x < 1; x += 0.07) bp.frequency.setValueAtTime(rand(450, 1100), t + x);
    const g = gainNode(a);
    src.connect(bp).connect(g).connect(a.bus);
    shape(g, t, { attack: 0.04, peak: 0.22, hold: 0.85, release: 0.15 });
    [0.1, 0.34, 0.6, 0.86].forEach((d) => glug(a, t + d, rand(380, 520), 0.16));
  }

  // The whipped-cream nozzle: a pressurised hiss with little sputters.
  function whip() {
    const a = audio();
    if (!a) return;
    const t = a.c.currentTime + 0.3;
    const dur = 1.1;
    const src = noiseAt(a, t, dur + 0.3);
    const hp = filter(a, 'highpass', 2200, 0.7);
    const pk = filter(a, 'peaking', 6500, 1.2);
    pk.gain.value = 6;
    const sput = gainNode(a, 1);
    const g = gainNode(a);
    src.connect(hp).connect(pk).connect(sput).connect(g).connect(a.bus);
    shape(g, t, { attack: 0.03, peak: 0.11, hold: dur - 0.1, release: 0.18 });
    for (let x = 0.1; x < dur; x += rand(0.08, 0.16)) {
      sput.gain.setValueAtTime(rand(0.35, 0.6), t + x);
      sput.gain.setTargetAtTime(1, t + x + 0.02, 0.03);
    }
    // the soft body of the cream landing
    const low = noiseAt(a, t, dur + 0.3);
    const lg = gainNode(a);
    low.connect(filter(a, 'lowpass', 500)).connect(lg).connect(a.bus);
    shape(lg, t + 0.1, { attack: 0.1, peak: 0.08, hold: dur - 0.3, release: 0.2 });
  }

  // Ice: the scoop scrapes, then each cube lands with a glassy clink and a
  // little splash (cubes land at 1.03 s + 0.12 s each in js/machine.js).
  function ice() {
    const a = audio();
    if (!a) return;
    const t = a.c.currentTime;
    // scoop dug into the ice
    const scr = noiseAt(a, t + 0.1, 0.3);
    const sbp = filter(a, 'bandpass', 2200, 2);
    sbp.frequency.setValueAtTime(1600, t + 0.1);
    sbp.frequency.linearRampToValueAtTime(3200, t + 0.35);
    const sg = gainNode(a);
    scr.connect(sbp).connect(sg).connect(a.bus);
    shape(sg, t + 0.1, { attack: 0.02, peak: 0.06, hold: 0.15, release: 0.1 });
    // cubes clinking in the scoop as it tips
    [0.42, 0.5, 0.57].forEach((d) => glass(a, t + d, rand(2600, 3400), 0.025));
    // cubes landing in the cup
    [1.03, 1.15, 1.27, 1.39].forEach((d, i) => {
      const at = t + d + rand(-0.015, 0.015);
      burst(a, at, { freq: 4000, q: 1, len: 0.01, level: 0.3 });
      glass(a, at, rand(1900, 2700) - i * 60, 0.09);
      bubble(a, at + 0.02, rand(320, 520), 0.07);
    });
  }

  // Toppings landing. Crunchy bits tick, soft ones thud, sugar hisses.
  function sprinkle(kind = 'sprinkles') {
    const a = audio();
    if (!a) return;
    const t = a.c.currentTime;
    // the metal scoop tipping
    burst(a, t + 0.42, { freq: 2600, q: 3, len: 0.025, level: 0.18 });
    const soft = kind === 'mallows';
    const fine = kind === 'dust' || kind === 'sugar';
    const count = fine ? 46 : soft ? 7 : 22;
    const first = t + (fine ? 0.95 : 1.05);
    const spread = fine ? 0.6 : soft ? 0.4 : 0.5;
    for (let i = 0; i < count; i++) {
      const at = first + (i / count) * spread + rand(-0.02, 0.02);
      if (soft) {
        burst(a, at, { type: 'lowpass', freq: 520, len: 0.06, level: 0.5 });
        bubble(a, at + 0.01, rand(260, 380), 0.05);
      } else if (fine) {
        burst(a, at, { type: 'highpass', freq: 5000, len: 0.005, level: rand(0.06, 0.13) });
      } else {
        const crunchy = kind === 'chips' || kind === 'crumble' || kind === 'pistachio';
        burst(a, at, { freq: crunchy ? rand(1800, 3200) : rand(4000, 7000), q: 1.4, len: crunchy ? 0.014 : 0.008, level: rand(0.16, 0.32) });
      }
    }
  }

  // A shaker of cocoa or cinnamon: rhythmic shakes (they match m-shaker,
  // about every 0.11 s), a rattle of powder, and a fine dusting.
  function shaker() {
    const a = audio();
    if (!a) return;
    const t = a.c.currentTime;
    [0.5, 0.61, 0.72, 0.83, 0.94, 1.04].forEach((d, i) => {
      const at = t + d;
      const src = noiseAt(a, at, 0.1);
      const g = gainNode(a);
      src.connect(filter(a, 'bandpass', i % 2 ? 5200 : 4300, 0.9)).connect(g).connect(a.bus);
      shape(g, at, { attack: 0.006, peak: 0.12, release: 0.07 });
    });
    const dust = noiseAt(a, t + 0.6, 1);
    const dg = gainNode(a);
    dust.connect(filter(a, 'highpass', 7000)).connect(dg).connect(a.bus);
    shape(dg, t + 0.6, { attack: 0.1, peak: 0.03, hold: 0.5, release: 0.3 });
  }

  // The blender: a motor that spins up, roars with ice crunching, and winds down.
  function blend() {
    const a = audio();
    if (!a) return;
    const t = a.c.currentTime;
    const dur = 1.25;
    const out = gainNode(a);
    const tone1 = filter(a, 'lowpass', 1800, 1.2);
    tone1.frequency.setValueAtTime(500, t);
    tone1.frequency.exponentialRampToValueAtTime(2200, t + 0.35);
    tone1.frequency.setValueAtTime(2200, t + dur - 0.3);
    tone1.frequency.exponentialRampToValueAtTime(400, t + dur);
    tone1.connect(out).connect(a.bus);
    shape(out, t, { attack: 0.12, peak: 0.22, hold: dur - 0.35, release: 0.3 });
    [[1, 'sawtooth', 0.55], [1.012, 'sawtooth', 0.45], [2.02, 'square', 0.12]].forEach(([m, type, v]) => {
      const o = a.c.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(45 * m, t);
      o.frequency.exponentialRampToValueAtTime(190 * m, t + 0.35);
      o.frequency.setValueAtTime(190 * m, t + dur - 0.3);
      o.frequency.exponentialRampToValueAtTime(50 * m, t + dur);
      const g = gainNode(a, v);
      o.connect(g).connect(tone1);
      o.start(t);
      o.stop(t + dur + 0.1);
    });
    // swirling liquid and air
    const wash = noiseAt(a, t, dur);
    const wg = gainNode(a);
    const wbp = filter(a, 'bandpass', 900, 0.6);
    const lfo = a.c.createOscillator();
    lfo.frequency.value = 9;
    const lfoAmt = gainNode(a, 350);
    lfo.connect(lfoAmt).connect(wbp.frequency);
    wash.connect(wbp).connect(wg).connect(a.bus);
    shape(wg, t + 0.1, { attack: 0.15, peak: 0.12, hold: dur - 0.5, release: 0.25 });
    lfo.start(t);
    lfo.stop(t + dur + 0.1);
    // ice being crushed in the first half
    for (let i = 0; i < 18; i++) {
      burst(a, t + 0.15 + rand(0, 0.55), { freq: rand(1500, 4000), q: 2, len: 0.015, level: rand(0.04, 0.1) });
    }
  }

  // The lid pressed onto the cup: a plastic snap in two clicks.
  function lid() {
    const a = audio();
    if (!a) return;
    const t = a.c.currentTime + 0.05;
    burst(a, t, { freq: 2600, q: 0.9, len: 0.016, level: 0.6 });
    tone(a, t, { freq: 820, to: 700, len: 0.08, level: 0.12, type: 'triangle' });
    burst(a, t + 0.07, { freq: 3400, q: 1, len: 0.012, level: 0.4 });
  }

  // Added to cart: a whoosh as the cup flies to the cart, then the till bell.
  function cart() {
    const a = audio();
    if (!a) return;
    const t = a.c.currentTime;
    const w = noiseAt(a, t + 0.6, 0.5);
    const bp = filter(a, 'bandpass', 500, 1.4);
    bp.frequency.setValueAtTime(400, t + 0.6);
    bp.frequency.exponentialRampToValueAtTime(2800, t + 1.05);
    const wg = gainNode(a);
    w.connect(bp).connect(wg).connect(a.bus);
    shape(wg, t + 0.6, { attack: 0.25, peak: 0.12, release: 0.2 });
    bell(a, t + 1.1, 1318.5, 0.09); // E6
    bell(a, t + 1.22, 1760, 0.08); // A6
  }
  function bell(a, t, f, level) {
    [[1, 1, 0.9], [2.0, 0.45, 0.6], [3.01, 0.25, 0.4], [4.16, 0.14, 0.3], [5.43, 0.08, 0.2]].forEach(([m, v, len]) =>
      tone(a, t, { freq: f * m, len, level: level * v, attack: 0.002 }));
  }

  // Saved to My creations: a soft, warm two-note chime.
  function saved() {
    const a = audio();
    if (!a) return;
    const t = a.c.currentTime;
    bell(a, t, 784, 0.06); // G5
    bell(a, t + 0.13, 1174.7, 0.06); // D6
  }

  // Something taken out (undo, smaller size, a topping removed): a quiet swish.
  function soft() {
    const a = audio();
    if (!a) return;
    const t = a.c.currentTime;
    const src = noiseAt(a, t, 0.25);
    const bp = filter(a, 'bandpass', 1800, 1.2);
    bp.frequency.setValueAtTime(2200, t);
    bp.frequency.exponentialRampToValueAtTime(700, t + 0.2);
    const g = gainNode(a);
    src.connect(bp).connect(g).connect(a.bus);
    shape(g, t, { attack: 0.04, peak: 0.3, release: 0.2 });
  }

  // A small wooden click for buttons, slightly different each time.
  function tap() {
    const a = audio();
    if (!a) return;
    const t = a.c.currentTime;
    const f = rand(540, 620);
    tone(a, t, { freq: f, to: f * 0.62, len: 0.05, level: 0.22, type: 'triangle' });
    burst(a, t, { freq: rand(2600, 3200), q: 1.2, len: 0.008, level: 0.3 });
  }

  return {
    get on() { return on; },
    toggle() {
      on = !on;
      localStorage.setItem('remix.sound', String(on));
      if (on) tap();
    },
    espresso, pour, syrup, squeeze, whip, ice, sprinkle, shaker, blend, lid, cart, saved, soft, tap,
  };
})();

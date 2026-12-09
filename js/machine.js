// The espresso machine and the cup, drawn in code.
// machine.show(recipe) draws the drink. Whenever the recipe changes it works
// out WHAT changed and plays the matching animation and sound:
//   - espresso, cold brew and water run from the machine's twin spouts
//   - milk, foam and matcha are poured in from a steel jug
//   - syrup is poured from its bottle, drizzles from a squeeze bottle
//   - powders are shaken in, toppings and ice are tipped in from a scoop
//   - blended drinks shake and swirl
// Everything always falls DOWN into the cup and lands with a ripple.

// Brand colours.
const LINE = '#39261D';
const GRAPE = '#4B2C20';
const CREAM = '#F4E7D2';
const LIME = '#B5C29F';
const PINK = '#FFE0C5';

// Layout of the 600 x 600 stage. The cup stands on the drip tray, under the spouts.
// One fixed scale for every cup: the size only changes when you pick a
// different cup, never when you add a topping.
const W = 600;
const TRAY_Y = 528; // top of the drip tray, where the cup stands
const SCALE = 1.42;
const SPOUT = { x: W / 2, y: 156 };
const CUP_W = 200 * SCALE;
const CUP_X = W / 2 - CX * SCALE;
const CUP_Y = TRAY_Y - BOTTOM * SCALE;

// How long each kind of animation runs (ms).
const MACHINE_MS = 1500;
const VESSEL_MS = 1800;

/* ---------------- The machine body (drawn once) ---------------- */
function gauge(cx, cy, r, label) {
  const ticks = Array.from({ length: 11 }, (_, i) => {
    const a = (-225 + i * 27) * (Math.PI / 180);
    const r1 = r - 5, r2 = r - (i % 5 === 0 ? 11 : 8);
    return `<line x1="${cx + Math.cos(a) * r1}" y1="${cy + Math.sin(a) * r1}" x2="${cx + Math.cos(a) * r2}" y2="${cy + Math.sin(a) * r2}" stroke="${LINE}" stroke-width="${i % 5 === 0 ? 2 : 1.2}" stroke-linecap="round"/>`;
  }).join('');
  // the red zone at the top end of the dial
  const a1 = (-225 + 8 * 27) * (Math.PI / 180), a2 = (-225 + 10 * 27) * (Math.PI / 180), rz = r - 6;
  return `
    <circle cx="${cx}" cy="${cy + 2}" r="${r + 5}" fill="#000" opacity=".18"/>
    <circle cx="${cx}" cy="${cy}" r="${r + 4}" fill="url(#m-chrome-ring)"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#m-dial)" stroke="#9C8D7C" stroke-width="1"/>
    <path d="M${cx + Math.cos(a1) * rz},${cy + Math.sin(a1) * rz} A${rz},${rz} 0 0 1 ${cx + Math.cos(a2) * rz},${cy + Math.sin(a2) * rz}" fill="none" stroke="#C96A4D" stroke-width="3"/>
    ${ticks}
    <text x="${cx}" y="${cy + r * 0.5}" text-anchor="middle" class="m-gauge-label">${label}</text>`;
}

function machineBody() {
  // fine vertical lines of brushed steel on the back wall
  const brushed = Array.from({ length: 40 }, (_, i) => `<line x1="${50 + i * 12.6}" y1="118" x2="${50 + i * 12.6}" y2="524" stroke="#fff" stroke-opacity="${i % 3 ? 0.025 : 0.05}" stroke-width="1"/>`).join('');
  // slots in the drip tray grille
  const slots = Array.from({ length: 22 }, (_, i) => `<rect x="${66 + i * 21.4}" y="${TRAY_Y + 2}" width="11" height="10" rx="3" fill="#2A1B14" opacity=".55"/>`).join('');
  return `
    <defs>
      <clipPath id="m-body"><rect x="4" y="4" width="592" height="592" rx="30"/></clipPath>
      <linearGradient id="m-enamel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#F7EEDF"/><stop offset=".55" stop-color="#EEDFC6"/><stop offset="1" stop-color="#DCC7A6"/>
      </linearGradient>
      <linearGradient id="m-side" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#2E1C14"/><stop offset=".35" stop-color="#5A3828"/><stop offset=".6" stop-color="#4B2C20"/><stop offset="1" stop-color="#2E1C14"/>
      </linearGradient>
      <linearGradient id="m-wall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#3A2519"/><stop offset=".5" stop-color="#5B3D2C"/><stop offset="1" stop-color="#6B4A36"/>
      </linearGradient>
      <radialGradient id="m-spot" cx="50%" cy="62%" r="48%">
        <stop offset="0" stop-color="#E0BC92" stop-opacity=".42"/><stop offset=".55" stop-color="#B98A60" stop-opacity=".16"/><stop offset="1" stop-color="#C9A27A" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="m-chrome" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#8F8479"/><stop offset=".18" stop-color="#F6F1EA"/><stop offset=".42" stop-color="#B9AEA2"/>
        <stop offset=".62" stop-color="#FFFFFF"/><stop offset=".85" stop-color="#9D9186"/><stop offset="1" stop-color="#6F655C"/>
      </linearGradient>
      <linearGradient id="m-chrome-v" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#C8BEB3"/><stop offset=".55" stop-color="#A3978B"/><stop offset="1" stop-color="#E9E3DB"/>
      </linearGradient>
      <linearGradient id="m-chrome-ring" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#A89C90"/><stop offset="1" stop-color="#F2ECE4"/>
      </linearGradient>
      <radialGradient id="m-dial" cx=".4" cy=".35" r=".8">
        <stop offset="0" stop-color="#FFFDF8"/><stop offset="1" stop-color="#EADFCD"/>
      </radialGradient>
      <linearGradient id="m-bakelite" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#6A4432"/><stop offset=".35" stop-color="#3A2218"/><stop offset="1" stop-color="#1E120C"/>
      </linearGradient>
      <linearGradient id="m-screen" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1F1410"/><stop offset="1" stop-color="#33231B"/>
      </linearGradient>
      <linearGradient id="m-tray" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#F3EEE7"/><stop offset=".25" stop-color="#C7BCB0"/><stop offset=".7" stop-color="#9D9185"/><stop offset="1" stop-color="#776B60"/>
      </linearGradient>
      <radialGradient id="m-led" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#EAFFD0"/><stop offset=".5" stop-color="#B5C29F"/><stop offset="1" stop-color="#B5C29F" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="v-steel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#9D9186"/><stop offset=".22" stop-color="#FBF8F3"/><stop offset=".5" stop-color="#C9BFB4"/>
        <stop offset=".75" stop-color="#EFEAE3"/><stop offset="1" stop-color="#857A70"/>
      </linearGradient>
      <linearGradient id="v-ice" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#FFFFFF" stop-opacity=".95"/><stop offset=".6" stop-color="#E6F3F7" stop-opacity=".6"/><stop offset="1" stop-color="#CFE6EE" stop-opacity=".75"/>
      </linearGradient>
      <filter id="m-soft"x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
      <filter id="m-blur2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2"/></filter>
    </defs>

    <g clip-path="url(#m-body)">
      <!-- back wall of the alcove, lit from the front -->
      <rect x="0" y="0" width="600" height="600" fill="url(#m-wall)"/>
      ${brushed}
      <rect x="0" y="0" width="600" height="600" fill="url(#m-spot)"/>
      <!-- soft shadow the top panel casts onto the wall -->
      <rect x="40" y="112" width="520" height="40" fill="#1A0F0A" opacity=".35" filter="url(#m-soft)"/>

      <!-- side columns -->
      <rect x="0" y="100" width="48" height="480" fill="url(#m-side)"/>
      <rect x="552" y="100" width="48" height="480" fill="url(#m-side)"/>
      <rect x="44" y="112" width="6" height="462" fill="#1A0F0A" opacity=".35"/>
      <rect x="550" y="112" width="6" height="462" fill="#1A0F0A" opacity=".35"/>

      <!-- cream enamel top panel with a chrome trim strip -->
      <rect x="0" y="0" width="600" height="112" fill="url(#m-enamel)"/>
      <rect x="0" y="0" width="600" height="3" fill="#fff" opacity=".8"/>
      <rect x="0" y="104" width="600" height="12" fill="url(#m-chrome-v)"/>
      <rect x="0" y="115" width="600" height="2" fill="#000" opacity=".25"/>

      <!-- plinth -->
      <rect x="0" y="572" width="600" height="30" fill="#24160F"/>
    </g>
    <rect x="4" y="4" width="592" height="592" rx="30" fill="none" stroke="${LINE}" stroke-width="3"/>

    <!-- brand plate -->
    <rect x="52" y="30" width="134" height="52" rx="12" fill="${GRAPE}"/>
    <rect x="52" y="30" width="134" height="26" rx="12" fill="#fff" opacity=".06"/>
    <rect x="58" y="36" width="122" height="40" rx="8" fill="none" stroke="${CREAM}" stroke-opacity=".35" stroke-width="1.2"/>
    <text x="112" y="66" text-anchor="middle" class="machine-logo" style="fill: ${CREAM}; font-size: 30px" transform="translate(${66 * 0.2126} 0) skewX(-12)">REMIX</text>

    <!-- two pressure gauges -->
    ${gauge(258, 56, 32, 'BAR')}
    ${gauge(342, 56, 32, 'STEAM')}

    <!-- right: screen and buttons -->
    <rect x="410" y="30" width="134" height="34" rx="9" fill="url(#m-screen)" stroke="${LINE}" stroke-width="1.5"/>
    <rect x="414" y="33" width="126" height="10" rx="5" fill="#fff" opacity=".06"/>
    ${[432, 466, 500].map((x, i) => `
      <circle cx="${x}" cy="88" r="11" fill="#000" opacity=".15" transform="translate(0 1.5)"/>
      <circle cx="${x}" cy="88" r="11" fill="url(#m-chrome-ring)"/>
      <circle cx="${x}" cy="88" r="7.5" fill="${['#EADFCD', '#EADFCD', PINK][i]}" stroke="#9C8D7C" stroke-width=".8"/>`).join('')}

    <!-- steam wand on the left -->
    <circle cx="96" cy="124" r="10" fill="url(#m-chrome-ring)"/>
    <path d="M96,128 V292 q0,16 14,22" fill="none" stroke="#6F655C" stroke-width="9" stroke-linecap="round"/>
    <path d="M96,128 V292 q0,16 14,22" fill="none" stroke="url(#m-chrome)" stroke-width="7" stroke-linecap="round"/>
    <path d="M94,134 V288" stroke="#fff" stroke-opacity=".75" stroke-width="1.6" stroke-linecap="round"/>

    <!-- hot water tap on the right -->
    <rect x="522" y="117" width="16" height="12" rx="2" fill="url(#m-chrome)"/>
    <path d="M530,129 v30 q0,8 -6,10" fill="none" stroke="url(#m-chrome)" stroke-width="6" stroke-linecap="round"/>

    <!-- group head, portafilter and twin spouts -->
    <path d="M236,116 H364 L352,136 H248 Z" fill="url(#m-chrome)" stroke="#6F655C" stroke-width="1"/>
    <rect x="252" y="134" width="96" height="8" fill="#2A1B14"/>
    <path d="M256,141 H344 Q344,154 330,154 H270 Q256,154 256,141 Z" fill="url(#m-chrome)" stroke="#6F655C" stroke-width="1"/>
    <path d="M342,141 L494,128 Q508,127 508,139 Q508,151 494,151 L342,152 Z" fill="url(#m-bakelite)"/>
    <path d="M350,144 L492,133" stroke="#fff" stroke-opacity=".25" stroke-width="2" stroke-linecap="round"/>
    <rect x="336" y="139" width="14" height="15" rx="2" fill="url(#m-chrome-v)"/>
    <path d="M288,153 H312 L308,158 H292 Z" fill="url(#m-chrome)"/>
    <path d="M291,157 L289,163 H296 L297,157 Z M303,157 L304,163 H311 L309,157 Z" fill="url(#m-chrome)" stroke="#6F655C" stroke-width=".6"/>

    <!-- drip tray with a grille -->
    <ellipse cx="300" cy="${TRAY_Y + 46}" rx="270" ry="8" fill="#000" opacity=".3" filter="url(#m-blur2)"/>
    <rect x="44" y="${TRAY_Y - 4}" width="512" height="48" rx="10" fill="url(#m-tray)"/>
    <rect x="44" y="${TRAY_Y - 4}" width="512" height="20" rx="8" fill="#DCD3C9"/>
    ${slots}
    <rect x="44" y="${TRAY_Y - 4}" width="512" height="2.5" rx="1" fill="#fff"/>
    <rect x="44" y="${TRAY_Y + 18}" width="512" height="1.5" fill="#fff" opacity=".55"/>`;
}

/* ---------------- Things that pour into the cup ---------------- */
// Each is drawn with its pouring lip (or nozzle) at 0,0, so it can be
// placed right above the cup and tilted around that point.
function pitcherSVG(liquid) {
  return `
    <path d="M58,8 C84,6 88,44 62,50" fill="none" stroke="#7E7369" stroke-width="7" stroke-linecap="round"/>
    <path d="M58,8 C84,6 88,44 62,50" fill="none" stroke="url(#v-steel)" stroke-width="5" stroke-linecap="round"/>
    <path d="M-2,-2 Q10,-3 14,0 L54,-2 Q58,-2 58,2 L64,66 Q64,74 56,74 H12 Q4,74 4,66 L8,10 Q4,6 -2,-2 Z" fill="url(#v-steel)" stroke="#6F655C" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M2,0 Q12,-1 16,2 L52,0" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M18,10 L15,64" stroke="#fff" stroke-opacity=".8" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M46,10 L50,64" stroke="#000" stroke-opacity=".12" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="2" cy="0" rx="4" ry="2" fill="${liquid}"/>`;
}

function syrupBottleSVG(colour) {
  return `
    <rect x="-5" y="-4" width="10" height="7" rx="1.5" fill="#2A1B14"/>
    <path d="M-5,3 H5 L6,22 Q20,28 20,44 V112 Q20,120 12,120 H-12 Q-20,120 -20,112 V44 Q-20,28 -6,22 Z" fill="#fff" fill-opacity=".45" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M-17,58 H17 V112 Q17,117 12,117 H-12 Q-17,117 -17,112 Z" fill="${colour}"/>
    <rect x="-17" y="66" width="34" height="30" rx="3" fill="${CREAM}" stroke="${LINE}" stroke-width="1"/>
    <text x="0" y="85" text-anchor="middle" class="v-label">REMIX</text>
    <path d="M-13,36 V108" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>`;
}

function squeezeSVG(colour) {
  return `
    <path d="M-2,0 L-4,-16 H4 L2,0 Z" fill="${colour}" stroke="${LINE}" stroke-width="1"/>
    <rect x="-10" y="-26" width="20" height="11" rx="3" fill="#F4EEE6" stroke="${LINE}" stroke-width="1.2"/>
    <path d="M-17,-26 Q-19,-30 -19,-36 V-96 Q-19,-104 -11,-104 H11 Q19,-104 19,-96 V-36 Q19,-30 17,-26 Z" fill="#fff" fill-opacity=".55" stroke="${LINE}" stroke-width="1.5"/>
    <path d="M-16,-28 V-70 H16 V-28 Z" fill="${colour}" opacity=".95"/>
    <path d="M-12,-40 V-96" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>`;
}

function shakerSVG(colour) {
  // an upside-down shaker: holes at the bottom (0,0), body above
  const holes = [-8, -3, 2, 7].map((x) => `<circle cx="${x}" cy="-3" r="1.2" fill="${LINE}"/>`).join('');
  return `<g transform="scale(1.3)">
    <path d="M-14,-6 Q-14,0 -8,0 H8 Q14,0 14,-6 V-12 H-14 Z" fill="url(#v-steel)" stroke="#6F655C" stroke-width="1"/>
    ${holes}
    <rect x="-15" y="-64" width="30" height="53" rx="6" fill="#fff" fill-opacity=".5" stroke="${LINE}" stroke-width="1.4"/>
    <rect x="-12" y="-40" width="24" height="27" rx="3" fill="${colour}"/>
    <path d="M-10,-58 V-18" stroke="#fff" stroke-opacity=".75" stroke-width="2.6" stroke-linecap="round"/></g>`;
}

function scoopSVG(fill) {
  // a steel scoop: bowl at 0,0, handle going up to the right
  return `<g transform="scale(1.45)">
    <path d="M28,-4 L84,-14" stroke="#6F655C" stroke-width="8" stroke-linecap="round"/>
    <path d="M28,-4 L84,-14" stroke="url(#v-steel)" stroke-width="6" stroke-linecap="round"/>
    <path d="M70,-12 L84,-14" stroke="${GRAPE}" stroke-width="7" stroke-linecap="round"/>
    <path d="M-4,-4 Q-6,18 14,18 Q34,18 30,-6 Z" fill="url(#v-steel)" stroke="#6F655C" stroke-width="1.2"/>
    ${fill}
    <path d="M-4,-4 Q14,-8 30,-6" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/></g>`;
}

function whipperSVG() {
  return `
    <path d="M-3,0 L-5,-14 H5 L3,0 Z" fill="url(#v-steel)" stroke="#6F655C" stroke-width=".8"/>
    <path d="M-5,-10 L-6,-14 M5,-10 L6,-14" stroke="#6F655C" stroke-width="1"/>
    <rect x="-12" y="-24" width="24" height="11" rx="3" fill="#3A2218"/>
    <rect x="-17" y="-104" width="34" height="82" rx="10" fill="url(#v-steel)" stroke="#6F655C" stroke-width="1.2"/>
    <rect x="-17" y="-80" width="34" height="20" fill="${GRAPE}"/>
    <path d="M-11,-98 V-30" stroke="#fff" stroke-opacity=".85" stroke-width="3" stroke-linecap="round"/>`;
}

// little pieces that fall from a scoop or shaker, drawn at 0,0
function bitSVG(kind, colour, i) {
  if (kind === 'sprinkles') return `<rect x="-4" y="-1.4" width="8" height="2.8" rx="1.4" fill="${SPRINKLE_COLOURS[i % SPRINKLE_COLOURS.length]}" transform="rotate(${(i * 53) % 180})"/>`;
  if (kind === 'dust') return `<circle r="${1.2 + (i % 3) * 0.45}" fill="${colour}"/>`;
  if (kind === 'mallows') return `<rect x="-5.5" y="-4.5" width="11" height="9" rx="3.5" fill="#fff" stroke="#E2D4C1" stroke-width="1" transform="rotate(${i * 23})"/>`;
  if (kind === 'ice') return `<g transform="rotate(${[-12, 18, -6, 10][i % 4]})"><rect x="-11" y="-10" width="22" height="20" rx="5" fill="url(#v-ice)" stroke="#fff" stroke-opacity=".9" stroke-width="1.2"/><path d="M-6,-5 q5,-2 10,0" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/></g>`;
  if (kind === 'pistachio') return `<ellipse rx="3.8" ry="2.2" fill="${colour}" stroke="#5E7F34" stroke-width=".8" transform="rotate(${(i * 57) % 180})"/>`;
  if (kind === 'crumble') return `<path d="M-4,-2.5 L1,-4 L5,-1 L3,3.5 L-2.5,4 L-5,1 Z" fill="#C08A4E" stroke="#8A5A2B" stroke-width=".7" transform="rotate(${i * 41})"/>`;
  if (kind === 'chips') return `<path d="M0,-4.5 C1.5,-1.5 4,1 3.5,2.5 C3,4 -3,4 -3.5,2.5 C-4,1 -1.5,-1.5 0,-4.5 Z" fill="${colour}"/>`;
  return `<rect x="-3" y="-3" width="6" height="6" rx="1.6" fill="${colour}"/>`;
}

function createMachine(holder) {
  let prev = null; // the recipe drawn last time
  let pour = null; // { source, colour, key, ... } what is running into the cup right now
  let shake = 0;
  let last = { recipe: null, lid: false, empty: false, view: 'side' };
  let shownView = 'side';
  const body = machineBody();

  function draw() {
    const { recipe, lid, empty, view } = last;
    // Latte art step: look straight down at the coffee instead of at the machine.
    if (view !== shownView) { holder.innerHTML = ''; shownView = view; }
    holder.dataset.view = view === 'top' && !empty ? 'top' : 'side'; // phones zoom in on the cup in the side view
    if (view === 'top' && !empty) { morph(holder, cupTopSVG(recipe)); return; }

    const geo = cupGeometry(recipe);
    const surfaceY = CUP_Y + geo.surface * SCALE;
    const rimY = CUP_Y + geo.v.top * SCALE;
    const rimHalf = geo.v.topHalf * SCALE;
    const surfHalf = halfWidthAt(geo.v, geo.surface) * SCALE;
    const machinePour = pour && !empty && pour.source === 'machine';
    const active = pour && !empty;

    /* ---- what sits BEHIND the glass: streams and falling pieces ---- */
    let behind = '';
    let front = '';
    let ripple = '';

    if (active) {
      const k = pour.key;
      const landX = W / 2;
      const ripples = (delay) => `<g class="m-ripples" data-key="rip-${k}" aria-hidden="true">
          ${[0, 1, 2].map((i) => `<ellipse class="m-ripple" cx="${landX}" cy="${surfaceY + 1}" rx="${Math.max(10, surfHalf * 0.78)}" ry="${Math.max(2.5, surfHalf * 0.09)}"
            fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.4" style="animation-delay: ${(delay + i * 0.26).toFixed(2)}s"/>`).join('')}
        </g>`;
      // drops that fall straight down from a point and vanish into the drink
      const fallers = (x0, y0, count, draw1, { spread = 16, start = 0.4, gap = 0.06, dur = 0.55, cls = 'm-fall' } = {}) =>
        Array.from({ length: count }, (_, i) => {
          const dx = ((i * 37) % (spread * 2 + 1)) - spread;
          const ox = ((i * 13) % 9) - 4;
          const fall = Math.max(12, surfaceY - y0 - 2);
          return `<g class="${cls}" style="--dx: ${dx}px; --fall: ${fall}px; animation-delay: ${(start + i * gap).toFixed(2)}s; animation-duration: ${dur}s">
            <g transform="translate(${x0 + ox} ${y0})">${draw1(i)}</g></g>`;
        }).join('');

      if (pour.source === 'machine') {
        // two streams from the twin spouts, meeting as they fall
        const len = Math.max(10, surfaceY - 163);
        const stream = (x, toX) => `
          <path d="M${x},163 C${x},${163 + len * 0.35} ${toX},${163 + len * 0.6} ${toX},${surfaceY + 2}" fill="none" stroke="${pour.colour}" stroke-width="${pour.thin ? 2.4 : 4.2}" stroke-linecap="round"/>
          <path d="M${x},163 C${x},${163 + len * 0.35} ${toX},${163 + len * 0.6} ${toX},${surfaceY + 2}" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="1.1" stroke-dasharray="5 9" class="m-flow"/>`;
        behind = `<g data-key="pour-${k}" aria-hidden="true">
          <g class="m-stream" style="animation-duration: ${MACHINE_MS}ms">
            ${stream(292.5, 298.5)}${stream(307.5, 301.5)}
          </g>
          ${fallers(300, 164, 3, () => `<ellipse rx="2" ry="3" fill="${pour.colour}"/>`, { spread: 2, start: 1.25, gap: 0.12, dur: 0.4 })}
        </g>`;
        ripple = ripples(0.25);
      } else if (['pitcher', 'bottle'].includes(pour.source)) {
        // tilted in from the right; the liquid arcs from the lip into the cup
        const lipX = W / 2 + 26;
        const lipY = rimY - 16;
        const toX = W / 2 + 4;
        const art = pour.source === 'pitcher' ? pitcherSVG(pour.colour) : syrupBottleSVG(pour.colour);
        const tilt = pour.source === 'pitcher' ? -42 : -112;
        const rest = pour.source === 'pitcher' ? 0 : -55;
        behind = `<g data-key="pour-${k}" aria-hidden="true">
          <g class="m-vstream" style="animation-duration: ${VESSEL_MS}ms">
            <path d="M${lipX - 2},${lipY + 1} C${lipX - 8},${lipY + 10} ${toX},${(lipY + surfaceY) / 2} ${toX},${surfaceY + 2}" fill="none" stroke="${pour.colour}" stroke-width="${pour.thick ? 8 : pour.thin ? 3 : 5.5}" stroke-linecap="round"/>
            <path d="M${lipX - 2},${lipY + 1} C${lipX - 8},${lipY + 10} ${toX},${(lipY + surfaceY) / 2} ${toX},${surfaceY + 2}" fill="none" stroke="${LINE}" stroke-opacity=".18" stroke-width="${pour.thick ? 9.5 : pour.thin ? 4 : 7}" stroke-linecap="round" style="mix-blend-mode: multiply"/>
            <path d="M${lipX - 3},${lipY + 2} C${lipX - 9},${lipY + 10} ${toX - 1},${(lipY + surfaceY) / 2} ${toX - 1},${surfaceY}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" stroke-dasharray="5 9" class="m-flow"/>
          </g>
        </g>`;
        front = `<g data-key="vessel-${k}" transform="translate(${lipX} ${lipY})" aria-hidden="true">
          <g class="m-vessel" style="--rest: ${rest}deg; --tilt: ${tilt}deg; animation-duration: ${VESSEL_MS}ms">${art}</g>
        </g>`;
        ripple = ripples(0.6);
      } else if (pour.source === 'squeeze') {
        // drizzle: an upside-down squeeze bottle sweeps over the top
        const nozY = rimY - 34;
        behind = '';
        front = `<g data-key="vessel-${k}" transform="translate(${W / 2} ${nozY})" aria-hidden="true">
          <g class="m-sweep" style="--sweep: ${Math.max(14, rimHalf * 0.5)}px; animation-duration: ${VESSEL_MS}ms">
            <line class="m-drizzle-line" x1="0" y1="0" x2="0" y2="${surfaceY - nozY}" stroke="${pour.colour}" stroke-width="3" stroke-linecap="round"/>
            ${squeezeSVG(pour.colour)}
          </g>
        </g>`;
        ripple = '';
      } else if (pour.source === 'shaker' || pour.source === 'scoop' || pour.source === 'whipper') {
        const srcX = W / 2 + (pour.source === 'scoop' ? 6 : 0);
        const srcY = rimY - (pour.source === 'scoop' ? 30 : 40);
        const kind = pour.kind;
        const count = { dust: 26, sprinkles: 18, mallows: 7, ice: 4, chips: 12, crumble: 11, pistachio: 11 }[kind] || 10;
        const opts = kind === 'dust' ? { spread: 18, start: 0.45, gap: 0.035, dur: 0.7, cls: 'm-fall m-fall-dust' }
          : kind === 'ice' ? { spread: 22, start: 0.55, gap: 0.12, dur: 0.48, cls: 'm-fall m-fall-ice' }
          : { spread: 20, start: 0.55, gap: 0.045, dur: 0.5 };
        let art;
        if (pour.source === 'shaker') art = `<g class="m-shaker" style="animation-duration: ${VESSEL_MS}ms">${shakerSVG(pour.colour)}</g>`;
        else if (pour.source === 'whipper') art = `<g class="m-swirl" style="animation-duration: ${VESSEL_MS}ms">${whipperSVG()}</g>`;
        else {
          const heap = kind === 'ice'
            ? `<g class="m-heap">${[[4, -6], [18, -8], [11, -15]].map(([x, y], i) => `<g transform="translate(${x} ${y})">${bitSVG('ice', '#fff', i)}</g>`).join('')}</g>`
            : `<g class="m-heap">${Array.from({ length: 9 }, (_, i) => `<g transform="translate(${2 + (i * 7) % 26} ${-3 - (i % 3) * 3})">${bitSVG(kind, pour.colour, i)}</g>`).join('')}</g>`;
          art = `<g class="m-scoop" style="animation-duration: ${VESSEL_MS}ms">${scoopSVG(heap)}</g>`;
        }
        behind = pour.source === 'whipper' ? `<g data-key="pour-${k}" aria-hidden="true">
            <g class="m-vstream" style="animation-duration: ${VESSEL_MS}ms">
              <path d="M${srcX},${srcY} V${surfaceY - 4}" stroke="${CREAM}" stroke-width="9" stroke-linecap="round"/>
              <path d="M${srcX},${srcY} V${surfaceY - 4}" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
            </g></g>`
          : `<g data-key="pour-${k}" aria-hidden="true">${fallers(srcX, srcY, count, (i) => bitSVG(kind, pour.colour, i), opts)}</g>`;
        front = `<g data-key="vessel-${k}" transform="translate(${srcX} ${srcY})" aria-hidden="true">
          <g class="m-enter" style="animation-duration: ${VESSEL_MS}ms">${art}</g>
        </g>`;
        ripple = kind === 'ice' || kind === 'mallows' ? ripples(0.75) : '';
      }
    }

    const animStyle = `<style>
      .m-gauge-label { font: 700 7px/1 sans-serif; letter-spacing: .12em; fill: #8A7A6A; }
      .m-screen-text { font: 700 13px/1 ui-monospace, monospace; letter-spacing: .16em; }
      .v-label { font: 800 8px/1 sans-serif; fill: ${GRAPE}; letter-spacing: .04em; }
      .m-needle { transition: transform 700ms cubic-bezier(.3,1.4,.5,1); transform-box: view-box; }
      .m-stream { animation-name: m-stream; animation-timing-function: linear; animation-fill-mode: both; }
      @keyframes m-stream {
        0% { clip-path: inset(0 0 100% 0); }
        16% { clip-path: inset(0 0 0 0); }
        72% { clip-path: inset(0 0 0 0); }
        86% { clip-path: inset(100% 0 0 0); }
        100% { clip-path: inset(100% 0 0 0); }
      }
      .m-vstream { animation-name: m-vstream; animation-timing-function: linear; animation-fill-mode: both; }
      @keyframes m-vstream {
        0%, 28% { clip-path: inset(0 0 100% 0); }
        38% { clip-path: inset(0 0 0 0); }
        70% { clip-path: inset(0 0 0 0); }
        80%, 100% { clip-path: inset(100% 0 0 0); }
      }
      .m-flow { animation: m-flow 400ms linear infinite; }
      @keyframes m-flow { to { stroke-dashoffset: -28; } }
      .m-fall { opacity: 0; animation-name: m-fall; animation-timing-function: cubic-bezier(.55, 0, 1, .7); animation-fill-mode: both; }
      @keyframes m-fall {
        0% { opacity: 1; transform: translate(0, 0); }
        88% { opacity: 1; }
        100% { opacity: 0; transform: translate(var(--dx), var(--fall)); }
      }
      .m-fall-dust { animation-timing-function: cubic-bezier(.3, 0, .8, .6); }
      .m-ripple { opacity: 0; transform-box: fill-box; transform-origin: center; animation: m-ripple 900ms ease-out both; }
      @keyframes m-ripple { 0% { opacity: .9; transform: scale(.15); } 100% { opacity: 0; transform: scale(1); } }
      .m-vessel { transform-origin: 0 0; animation-name: m-vessel; animation-timing-function: cubic-bezier(.4, 0, .2, 1); animation-fill-mode: both; }
      @keyframes m-vessel {
        0% { opacity: 0; transform: translate(140px, -40px) rotate(var(--rest)); }
        16% { opacity: 1; transform: translate(0, 0) rotate(var(--rest)); }
        30%, 72% { transform: translate(0, 0) rotate(var(--tilt)); }
        84% { opacity: 1; transform: translate(0, 0) rotate(var(--rest)); }
        100% { opacity: 0; transform: translate(140px, -40px) rotate(var(--rest)); }
      }
      .m-enter { animation-name: m-enter; animation-timing-function: cubic-bezier(.4, 0, .2, 1); animation-fill-mode: both; }
      @keyframes m-enter {
        0% { opacity: 0; transform: translate(120px, -50px); }
        18%, 80% { opacity: 1; transform: translate(0, 0); }
        100% { opacity: 0; transform: translate(120px, -50px); }
      }
      .m-scoop { transform-origin: 0 0; animation-name: m-scoop; animation-fill-mode: both; animation-timing-function: ease-in-out; }
      @keyframes m-scoop { 0%, 22% { transform: rotate(0); } 34%, 66% { transform: rotate(-58deg); } 78%, 100% { transform: rotate(0); } }
      .m-heap { animation: m-heap ${VESSEL_MS}ms linear both; }
      @keyframes m-heap { 0%, 30% { opacity: 1; } 36%, 100% { opacity: 0; } }
      .m-shaker { transform-origin: 0 -30px; animation-name: m-shaker; animation-fill-mode: both; }
      @keyframes m-shaker {
        0%, 22% { transform: rotate(0); }
        28% { transform: rotate(-12deg) translateY(-4px); } 34% { transform: rotate(8deg) translateY(2px); }
        40% { transform: rotate(-12deg) translateY(-4px); } 46% { transform: rotate(8deg) translateY(2px); }
        52% { transform: rotate(-12deg) translateY(-4px); } 58% { transform: rotate(8deg) translateY(2px); }
        64%, 100% { transform: rotate(0); }
      }
      .m-swirl { animation-name: m-swirl; animation-fill-mode: both; animation-timing-function: linear; }
      @keyframes m-swirl {
        0%, 30% { transform: translate(0, 0); } 40% { transform: translate(-12px, 2px); } 50% { transform: translate(0, 4px); }
        60% { transform: translate(12px, 2px); } 70%, 100% { transform: translate(0, 0); }
      }
      .m-sweep { animation-name: m-sweep; animation-fill-mode: both; animation-timing-function: ease-in-out; }
      @keyframes m-sweep {
        0% { opacity: 0; transform: translate(120px, -40px); }
        16% { opacity: 1; transform: translate(calc(var(--sweep) * -1), 0); }
        34% { transform: translate(var(--sweep), 0); }
        52% { transform: translate(calc(var(--sweep) * -1), 0); }
        70% { transform: translate(var(--sweep), 0); }
        84% { opacity: 1; transform: translate(0, 0); }
        100% { opacity: 0; transform: translate(120px, -40px); }
      }
      .m-drizzle-line { animation: m-drizzle-line ${VESSEL_MS}ms linear both; }
      @keyframes m-drizzle-line { 0%, 16% { opacity: 0; } 20%, 72% { opacity: 1; } 78%, 100% { opacity: 0; } }
      .m-led { transition: opacity 300ms; }
      .m-portafilter { transform-box: view-box; }
      .is-pouring .m-portafilter { animation: m-buzz 90ms linear infinite; }
      @keyframes m-buzz { 50% { transform: translate(.6px, .3px); } }
      .m-blend { transform-box: fill-box; transform-origin: center; animation: m-blend 900ms linear both; }
      @keyframes m-blend { from { transform: rotate(0); opacity: .9; } to { transform: rotate(720deg); opacity: 0; } }
      @media (prefers-reduced-motion: reduce) {
        .m-stream, .m-vstream, .m-fall, .m-ripple, .m-vessel, .m-enter, .m-scoop, .m-shaker, .m-swirl, .m-sweep, .m-flow, .m-blend, .is-pouring .m-portafilter { animation: none; }
        .m-pour-fx { display: none; }
      }
    </style>`;

    const needle = (cx, cy, on, id) => `<g class="m-needle" style="transform-origin: ${cx}px ${cy}px; transform: rotate(${on ? 150 : 25}deg)" data-key="needle-${id}">
        <line x1="${cx}" y1="${cy}" x2="${cx - 20}" y2="${cy + 14}" stroke="#C96A4D" stroke-width="2.6" stroke-linecap="round" transform="rotate(-40 ${cx} ${cy})"/>
      </g>
      <circle cx="${cx}" cy="${cy}" r="4" fill="${LINE}"/>`;

    const blendFx = shake ? `<g data-key="blend-${shake}" aria-hidden="true" class="m-pour-fx">
        <ellipse class="m-blend" cx="${W / 2}" cy="${(rimY + TRAY_Y) / 2}" rx="${surfHalf * 0.6}" ry="${surfHalf * 0.6}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="18 14"/>
      </g>` : '';

    morph(holder, `
    <svg class="stage-svg" viewBox="0 0 ${W} 600" role="img" aria-label="Espresso machine pouring into your cup">
      ${animStyle}
      <g class="machine ${machinePour ? 'is-pouring' : ''}">
        ${body}
        ${needle(258, 56, machinePour, 'a')}
        ${needle(342, 56, Boolean(active), 'b')}
        <text x="477" y="52" text-anchor="middle" class="m-screen-text" fill="${active ? LIME : '#D9C9AE'}">${active ? 'POURING' : empty ? 'HELLO' : 'READY'}</text>
        <circle cx="530" cy="88" r="10" fill="url(#m-led)" class="m-led" opacity="${active ? 1 : 0}"/>
        <circle cx="530" cy="88" r="3.5" fill="${active ? '#EAFFD0' : '#8F8479'}"/>
      </g>

      <g class="m-pour-fx">${behind}</g>

      <!-- the cup on the drip tray -->
      <g class="${shake ? 'cup-shake' : ''}" data-key="shake-${shake}">
        ${cupSVG(recipe, { nested: { x: CUP_X, y: CUP_Y, width: CUP_W }, lid, id: 'stage' })}
      </g>

      <g class="m-pour-fx">${ripple}${blendFx}${front}</g>
      ${empty ? '' : artInsetSVG(recipe, 92, 450, 40)}
    </svg>`);
  }

  // Compare with the last drink and pick ONE animation and sound to play.
  function react(recipe, empty) {
    const before = prev;
    prev = recipe;
    if (!before || empty) return;
    const now = cupGeometry(recipe).stacked;
    const was = Object.fromEntries(cupGeometry(before).stacked.map((l) => [l.id, l.ml]));
    const grown = now.find((l) => l.ml > (was[l.id] || 0));
    const newTopping = recipe.toppings.find((t) => !before.toppings.includes(t));
    const milkUp = (recipe.milk && recipe.milk !== before.milk) || recipe.milkMl > before.milkMl;
    const foamUp = recipe.foamMl > before.foamMl;
    const machineUp = recipe.shots > before.shots || recipe.waterMl > before.waterMl || recipe.coldBrewMl > before.coldBrewMl;
    const key = Date.now();
    let ms = VESSEL_MS;

    if (recipe.serve === 'blended' && before.serve !== 'blended') {
      shake = key;
      sound.blend();
      setTimeout(() => { if (shake === key) { shake = 0; draw(); } }, 1000);
      return;
    } else if (recipe.serve === 'iced' && before.serve !== 'iced') {
      pour = { source: 'scoop', kind: 'ice', colour: '#fff', key };
      sound.ice();
    } else if (newTopping) {
      const t = TOPPINGS[newTopping];
      if (t.kind === 'drizzle') {
        pour = { source: 'squeeze', colour: t.colour, key };
        sound.squeeze();
      } else if (newTopping === 'whipped') {
        pour = { source: 'whipper', colour: t.colour, key };
        sound.whip();
      } else if (newTopping === 'coldfoam') {
        pour = { source: 'pitcher', colour: t.colour, key, thick: true };
        sound.pour({ kind: 'foam', seconds: 0.7 });
      } else if (t.kind === 'dust') {
        pour = { source: 'shaker', kind: 'dust', colour: t.colour, key };
        sound.shaker();
      } else {
        const kind = ['crumble', 'chips', 'pistachio'].includes(newTopping) ? newTopping : t.kind;
        pour = { source: 'scoop', kind, colour: t.colour, key };
        sound.sprinkle(kind);
      }
    } else if (recipe.syrup && (recipe.syrup !== before.syrup || recipe.pumps > before.pumps)) {
      pour = { source: 'bottle', colour: SYRUPS[recipe.syrup].colour, key, thin: true };
      sound.syrup();
    } else if (recipe.sugarTsp > before.sugarTsp) {
      pour = { source: 'scoop', kind: 'dust', colour: '#FFFDF8', key };
      sound.sprinkle('sugar');
    } else if (recipe.base === before.base && recipe.base === 'matcha' && recipe.matchaG > before.matchaG) {
      // More matcha only changes the colour, so pour whisked matcha in from a jug.
      pour = { source: 'pitcher', colour: BASES.matcha.colour, key, thin: true };
      sound.pour({ kind: 'matcha', seconds: 0.7 });
    } else if (recipe.base === before.base && recipe.cocoaG > before.cocoaG) {
      pour = { source: 'shaker', kind: 'dust', colour: '#6B3A26', key };
      sound.shaker();
    } else if (machineUp && grown) {
      pour = { source: 'machine', colour: grown.colour, key };
      ms = MACHINE_MS;
      sound.espresso(1.1);
    } else if ((milkUp || foamUp) && grown) {
      pour = { source: 'pitcher', colour: foamUp && !milkUp ? '#FFF8EC' : (recipe.milk ? MILKS[recipe.milk].colour : grown.colour), key, thick: foamUp && !milkUp };
      sound.pour({ kind: foamUp && !milkUp ? 'foam' : 'milk', hot: recipe.serve === 'hot', seconds: 0.8 });
    } else if (grown) {
      pour = { source: 'machine', colour: grown.colour, key };
      ms = MACHINE_MS;
      sound.espresso(1.1);
    } else {
      // Something was taken out or changed without filling the cup.
      if (recipe.art !== before.art && recipe.art && recipe.art !== 'none') sound.pour({ kind: 'milk', seconds: 0.6 });
      else if (JSON.stringify(recipe) !== JSON.stringify(before)) sound.soft();
      return;
    }
    // Clear the pour once its animation has finished.
    setTimeout(() => { if (pour && pour.key === key) { pour = null; draw(); } }, ms + 120);
  }

  return {
    show(recipe, { lid = false, empty = false, view = 'side' } = {}) {
      if (recipe !== last.recipe) react(recipe, empty);
      if (lid && !last.lid && !empty && view === 'side') sound.lid();
      last = { recipe, lid, empty, view };
      draw();
    },
  };
}

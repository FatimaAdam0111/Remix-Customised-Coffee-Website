// The coffee machine and the cup, drawn by hand in code.
// machine.show(recipe) draws the drink. Whenever the recipe changes it works
// out WHAT changed and plays the matching animation and sound: a pour from
// the spout, a topping dropping in, ice clinking or the blender whirring.

// Brand colours. Lines are deep grape, never black.
const LINE = '#39261D';
const GRAPE = '#4B2C20';
const CREAM = '#F4E7D2';
const LIME = '#B5C29F';
const PINK = '#FFE0C5';

// Layout of the 600 x 600 stage. The machine fills the whole square and the
// cup stands big in its alcove, on the drip tray, under the spout.
// One fixed scale for every cup: the size only changes when you pick a
// different cup, never when you add a topping.
const W = 600;
const TRAY_Y = 528; // top of the drip tray, where the cup stands
const SCALE = 1.42;
const SPOUT = { x: W / 2, y: 156 };
const CUP_W = 200 * SCALE;
const CUP_X = W / 2 - CX * SCALE;
const CUP_Y = TRAY_Y - BOTTOM * SCALE;

function createMachine(holder) {
  let prev = null; // the recipe drawn last time
  let pour = null; // { colour, key, thin }
  let drops = null; // { colour, key, kind, ice }
  let shake = 0;
  let last = { recipe: null, lid: false, empty: false, view: 'side' };
  let shownView = 'side';

  function draw() {
    const { recipe, lid, empty, view } = last;
    // Latte art step: look straight down at the coffee instead of at the machine.
    if (view !== shownView) { holder.innerHTML = ''; shownView = view; }
    if (view === 'top' && !empty) { morph(holder, cupTopSVG(recipe)); return; }
    const surfaceY = CUP_Y + cupGeometry(recipe).surface * SCALE;
    const pouring = Boolean(pour);
    const dots = Array.from({ length: 8 }, (_, i) => {
      const ang = (i / 8) * Math.PI * 2;
      return `<circle cx="${300 + Math.cos(ang) * 32}" cy="${56 + Math.sin(ang) * 32}" r="4" fill="${LINE}"/>`;
    }).join('');

    const pourSVG = pour && !empty ? `
      <g class="pour" data-key="pour-${pour.key}" aria-hidden="true">
        <rect class="pour-stream" x="${SPOUT.x - (pour.thin ? 2.5 : 4.5)}" y="${SPOUT.y}" width="${pour.thin ? 5 : 9}"
          height="${Math.max(10, surfaceY - SPOUT.y)}" rx="4" fill="${pour.colour}"/>
        <rect class="pour-stream" x="${SPOUT.x - 1}" y="${SPOUT.y}" width="2" height="${Math.max(10, surfaceY - SPOUT.y)}" rx="1" fill="#fff" fill-opacity=".4"/>
        <style>
          .ripple { transform-box: fill-box; transform-origin: center; opacity: 0; animation: ripple 900ms ease-out both; }
          @keyframes ripple { 0% { opacity: .85; transform: scale(.3); } 100% { opacity: 0; transform: scale(4.2); } }
        </style>
        ${[0, 1, 2].map((i) => `<ellipse class="ripple" cx="${SPOUT.x}" cy="${surfaceY}" rx="8" ry="2" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.6" style="animation-delay: ${0.28 + i * 0.22}s"/>`).join('')}
        ${[[-24, -14], [-12, -24], [12, -22], [26, -12], [0, -28]].map(([dx, dy], i) => `
          <circle class="splash" cx="${SPOUT.x}" cy="${surfaceY}" r="${3 + (i % 2)}" fill="${pour.colour}"
            style="--dx: ${dx}px; --dy: ${dy}px; animation-delay: ${0.25 + i * 0.05}s"/>`).join('')}
      </g>` : '';

    // Toppings leave the spout as the real thing (sprinkles, chips, dust, cream,
    // marshmallows), spread out as they fall and land inside the cup.
    const sprinkleColours = typeof SPRINKLE_COLOURS !== 'undefined' ? SPRINKLE_COLOURS : ['#FFE0C5', '#B5C29F', '#C96A4D', '#4B2C20'];
    const particle = (kind, colour, i, x, y) => {
      const rot = (i * 67) % 360;
      if (kind === 'sprinkles') return `<rect x="${x - 4}" y="${y - 1.5}" width="8" height="3" rx="1.5" fill="${sprinkleColours[i % sprinkleColours.length]}"/>`;
      if (kind === 'dust') return `<circle cx="${x}" cy="${y}" r="${1.4 + (i % 3) * 0.5}" fill="${colour}"/>`;
      if (kind === 'mallows') return `<rect x="${x - 5}" y="${y - 4}" width="10" height="8" rx="3" fill="#fff" stroke="${LINE}" stroke-opacity=".55" stroke-width="1.2"/>`;
      if (kind === 'cap') return `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="5" fill="${colour}" stroke="${LINE}" stroke-opacity=".5" stroke-width="1.2"/>`;
      return `<rect x="${x - 3}" y="${y - 3}" width="${5 + (i % 3)}" height="${5 + ((i + 1) % 3)}" rx="1.6" fill="${colour}" stroke="${LINE}" stroke-opacity=".45" stroke-width=".8" transform="rotate(${rot} ${x} ${y})"/>`;
    };
    const COUNTS = { sprinkles: 16, dust: 18, mallows: 6, cap: 5, bits: 11 };
    const dropsSVG = drops && !empty ? `
      <g data-key="drops-${drops.key}" aria-hidden="true">
        <style>
          @keyframes topfall {
            0% { opacity: 0; transform: translate(0, 0) rotate(0deg); }
            10% { opacity: 1; }
            80% { opacity: 1; }
            100% { opacity: 0; transform: translate(var(--dx), var(--fall)) rotate(var(--rot)); }
          }
          .topfall { transform-box: fill-box; transform-origin: center; animation: topfall 720ms cubic-bezier(.45, 0, .85, .55) both; }
          .icefall { transform-box: fill-box; transform-origin: center; animation: topfall 760ms cubic-bezier(.45, 0, .85, .55) both; }
          @media (prefers-reduced-motion: reduce) { .icefall { animation: none; display: none; } }
        </style>
        ${Array.from({ length: drops.ice ? 4 : (COUNTS[drops.kind] || 10) }, (_, i) => {
          const x = SPOUT.x - 50 + ((i * 37) % 100);
          const y0 = SPOUT.y - 6;
          if (drops.ice) {
            // Ice leaves the nozzle like the toppings do: each cube tumbles around
            // its own centre and drops into the cup instead of swinging sideways.
            const ix = SPOUT.x + [-8, 6, -3, 9][i % 4];     // leaves the nozzle
            const idx = [-34, -12, 14, 36][i % 4];           // spreads across the cup
            const irot = [-50, 65, -80, 45][i % 4];          // gentle tumble
            const ifall = Math.max(40, surfaceY - y0 - 10);
            return `<g class="icefall" style="--dx: ${idx}px; --fall: ${ifall}px; --rot: ${irot}deg; animation-delay: ${(i * 0.08).toFixed(2)}s">
              <rect x="${ix - 10}" y="${y0}" width="20" height="18" rx="4" fill="#fff" fill-opacity=".7"
                stroke="${LINE}" stroke-opacity=".4" stroke-width="1.2"/>
            </g>`;
          }
          const sx = SPOUT.x + ((i * 13) % 20) - 10;       // leaves the nozzle
          const dx = ((i * 37) % 80) - 40;                  // spreads across the cup
          const fall = Math.max(40, surfaceY - y0 - 6);
          return `<g class="topfall" style="--dx: ${dx}px; --fall: ${fall}px; --rot: ${(i * 67) % 360}deg; animation-delay: ${(i * 0.045).toFixed(2)}s">${particle(drops.kind, drops.colour, i, sx, y0)}</g>`;
        }).join('')}
      </g>` : '';

    morph(holder, `
    <svg class="stage-svg" viewBox="0 0 ${W} 600" role="img" aria-label="Coffee machine pouring into your cup">
      <defs>
        <!-- hand-drawn wobble on every line: still, no grain -->
        <filter id="hand" x="-2%" y="-2%" width="104%" height="104%">
          <feTurbulence type="turbulence" baseFrequency="0.03" numOctaves="2" seed="4" result="n"/>
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
        <clipPath id="mbody"><rect x="4" y="4" width="592" height="592" rx="30"/></clipPath>
        <radialGradient id="mglow" cx="50%" cy="62%" r="50%">
          <stop offset="0" stop-color="#F4E7D2"/>
          <stop offset="1" stop-color="#D7B68E" stop-opacity="0"/>
        </radialGradient>
      </defs>

      <!-- machine: fills the whole square -->
      <g class="machine ${pouring ? 'is-pouring' : ''}">
        <g filter="url(#hand)">
          <g clip-path="url(#mbody)">
            <rect x="0" y="0" width="600" height="600" fill="#D7B68E"/>
            <rect x="0" y="0" width="600" height="600" fill="url(#mglow)"/>
            <rect x="0" y="104" width="46" height="446" fill="${GRAPE}" stroke="${LINE}" stroke-width="3"/>
            <rect x="554" y="104" width="46" height="446" fill="${GRAPE}" stroke="${LINE}" stroke-width="3"/>
            <rect x="0" y="0" width="600" height="112" fill="${CREAM}"/>
            <rect x="214" y="0" width="172" height="112" fill="#8A674C" stroke="${LINE}" stroke-width="3"/>
            <path d="M0,112 H600" stroke="${LINE}" stroke-width="3"/>
            <path d="M0,120 H600" stroke="${LINE}" stroke-opacity=".15" stroke-width="10"/>
            <rect x="0" y="574" width="600" height="30" fill="${LINE}"/>
          </g>
          <rect x="4" y="4" width="592" height="592" rx="30" fill="none" stroke="${LINE}" stroke-width="3"/>

          <!-- dial with dotted hours, like an old café clock -->
          <circle cx="300" cy="56" r="44" fill="${CREAM}" stroke="${LINE}" stroke-width="2.6"/>
          ${dots}
          <line class="gauge-needle" x1="300" y1="56" x2="300" y2="30" stroke="#C96A4D" stroke-width="5" stroke-linecap="round"/>
          <circle cx="300" cy="56" r="5" fill="${LINE}"/>

          <!-- left: little screen and button -->
          <rect x="56" y="64" width="84" height="32" rx="8" fill="${GRAPE}"/>
          <text x="98" y="85" text-anchor="middle" class="machine-display">${pouring ? 'POUR' : 'READY'}</text>
          <circle cx="172" cy="80" r="13" fill="${PINK}" stroke="${LINE}" stroke-width="2.2"/>
          <circle cx="172" cy="80" r="5" fill="${CREAM}"/>

          <!-- right: knob and switch -->
          <circle cx="470" cy="44" r="26" fill="${PINK}" stroke="${LINE}" stroke-width="2.4"/>
          <circle cx="470" cy="44" r="14" fill="${CREAM}" stroke="${LINE}" stroke-width="1.8"/>
          <line x1="470" y1="44" x2="478" y2="34" stroke="${LINE}" stroke-width="2.6" stroke-linecap="round"/>
          <rect x="438" y="80" width="64" height="22" rx="7" fill="${LINE}"/>
          <rect x="${pouring ? 473 : 441}" y="83" width="26" height="16" rx="5" fill="${pouring ? LIME : CREAM}" class="machine-switch"/>
          <circle cx="530" cy="91" r="7" fill="${pouring ? LIME : '#CBD5B8'}" stroke="${LINE}" stroke-width="1.8" class="machine-lamp"/>

          <!-- group head, portafilter with its handle, and the spout -->
          <rect x="246" y="112" width="108" height="18" rx="4" fill="#E9DCC4" stroke="${LINE}" stroke-width="2.2"/>
          <path d="M254,130 H346 Q346,150 320,150 H280 Q254,150 254,130 Z" fill="${CREAM}" stroke="${LINE}" stroke-width="2.2"/>
          <path d="M340,133 L500,126 Q512,126 512,136 Q512,146 500,146 L340,145 Z" fill="${CREAM}" stroke="${LINE}" stroke-width="2.2"/>
          <rect x="288" y="148" width="24" height="8" rx="2" fill="#E9DCC4" stroke="${LINE}" stroke-width="1.8"/>
        </g>
        <!-- wordmark kept crisp and at its true proportions -->
        <text x="112" y="50" text-anchor="middle" class="machine-logo" transform="translate(${50 * 0.2126} 0) skewX(-12)">REMIX</text>
      </g>

      <!-- drip tray -->
      <g filter="url(#hand)">
        <rect x="40" y="${TRAY_Y - 4}" width="520" height="48" rx="14" fill="${CREAM}" stroke="${LINE}" stroke-width="2.6"/>
        <path d="M64,${TRAY_Y + 8} H536" stroke="${LINE}" stroke-opacity=".22" stroke-width="3.4" stroke-dasharray="12 8" stroke-linecap="round"/>
      </g>

      ${pourSVG}

      <!-- the cup on the drip tray -->
      <g class="${shake ? 'cup-shake' : ''}" data-key="shake-${shake}">
        ${cupSVG(recipe, { nested: { x: CUP_X, y: CUP_Y, width: CUP_W }, lid, id: 'stage' })}
      </g>

      ${dropsSVG}
      ${empty ? '' : artInsetSVG(recipe, 92, 450, 40)}
    </svg>`);
  }

  // Compare with the last drink and pick ONE animation and sound to play.
    // Compare with the last drink and pick ONE animation and sound to play.
  function react(recipe, empty) {
    const before = prev;
    prev = recipe;
    if (!before || empty) return;
    const now = cupGeometry(recipe).stacked;
    const was = Object.fromEntries(cupGeometry(before).stacked.map((l) => [l.id, l.ml]));
    const grown = now.find((l) => l.ml > (was[l.id] || 0));
    const newTopping = recipe.toppings.find((t) => !before.toppings.includes(t));
    const key = Date.now();

    if (recipe.serve === 'blended' && before.serve !== 'blended') {
      shake = key;
      sound.whirr();
    } else if (recipe.serve === 'iced' && before.serve !== 'iced') {
      drops = { colour: '#ffffff', key, ice: true };
      sound.clink();
    } else if (newTopping) {
      const kind = TOPPINGS[newTopping].kind;
      if (kind === 'drizzle') {
        pour = { colour: TOPPINGS[newTopping].colour, key, thin: true };
        sound.pour(0.5, true);
      } else {
        drops = { colour: TOPPINGS[newTopping].colour, key, kind };
        sound.plop();
      }
    } else if (recipe.syrup && (recipe.syrup !== before.syrup || recipe.pumps > before.pumps)) {
      pour = { colour: SYRUPS[recipe.syrup].colour, key, thin: true };
      sound.pour(0.5, true);
    } else if (recipe.base === before.base && recipe.base === 'matcha' && recipe.matchaG > before.matchaG) {
      // More matcha powder only changes the colour (its volume is fixed), so
      // pour a green stream in to show it going in.
      pour = { colour: BASES.matcha.colour, key, thin: true };
      sound.pour(0.5, true);
    } else if (recipe.base === before.base && recipe.cocoaG > before.cocoaG) {
      // Cocoa mixes into the milk without adding volume, so pour it in too.
      pour = { colour: '#6B3A26', key, thin: true };
      sound.pour(0.5, true);
    } else if (grown) {
      pour = { colour: grown.colour, key };
      sound.pour(0.9);
    } else {
      return;
    }
    // Clear the pour and the drops once their animation has finished.
    setTimeout(() => { if (pour && pour.key === key) { pour = null; draw(); } }, 1100);
    setTimeout(() => { if (drops && drops.key === key) { drops = null; draw(); } }, 1500);
  }

  return {
    show(recipe, { lid = false, empty = false, view = 'side' } = {}) {
      if (recipe !== last.recipe) react(recipe, empty);
      last = { recipe, lid, empty, view };
      draw();
    },
  };
}
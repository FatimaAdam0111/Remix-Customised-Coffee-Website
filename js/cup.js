// The cup is drawn entirely in code from the recipe, so every combination
// has a picture: no photo is needed for "large iced matcha with caramel
// drizzle and sprinkles". cupSVG(recipe) returns the SVG as a string of
// HTML; change the recipe, draw it again and the layers slide to match.
//
// Hand-drawn style: a still, wobbly grape ink line (no grain, no movement)
// and soft painted layers that blend where they meet.

const BOTTOM = 252;
const CX = 100;
const INK = '#39261D'; // deep grape lines, never black
let cupCount = 0; // gives each cup its own ids for clip paths and filters

// Size and shape of the vessel for each way of serving.
// Each size is taller AND wider than the one below, so S, M and L read
// as clearly different cups at a glance.
function vesselFor(recipe) {
  if (recipe.serve === 'hot') {
    const [top, topHalf, bottomHalf] = { small: [140, 46, 40], medium: [112, 54, 47], large: [84, 62, 54] }[recipe.size];
    return { kind: 'mug', top, topHalf, bottomHalf };
  }
  const [top, topHalf, bottomHalf] = { small: [120, 50, 36], medium: [84, 58, 41], large: [44, 66, 46] }[recipe.size];
  return { kind: 'cold', top, topHalf, bottomHalf };
}

// Half the cup's width at height y (the cup is tapered).
function halfWidthAt(v, y) {
  const t = (BOTTOM - y) / (BOTTOM - v.top);
  return v.bottomHalf + (v.topHalf - v.bottomHalf) * t;
}

function interiorPath(v, inset = 3) {
  const tl = CX - v.topHalf + inset;
  const tr = CX + v.topHalf - inset;
  const bl = CX - v.bottomHalf + inset;
  const br = CX + v.bottomHalf - inset;
  const b = BOTTOM - inset;
  const r = v.kind === 'mug' ? 16 : 6;
  return `M${tl},${v.top} L${tr},${v.top} L${br},${b - r} Q${br},${b} ${br - r},${b} L${bl + r},${b} Q${bl},${b} ${bl},${b - r} Z`;
}

// Where everything sits. The mixing stage uses it to aim the pour.
function cupGeometry(recipe) {
  const v = vesselFor(recipe);
  const { total, capacity } = volumes(recipe);
  const layers = cupLayers(recipe);
  const cold = recipe.serve !== 'hot';
  const innerH = BOTTOM - v.top - 6;
  const pxPerMl = innerH / capacity;
  // Ice sits inside the liquid and pushes the level up, so each layer is
  // stretched a little to make room for it.
  const liquidMl = layers.reduce((a, l) => a + l.ml, 0);
  const iceStretch = cold && liquidMl ? (liquidMl + 60) / liquidMl : 1;
  let filled = 0;
  const stacked = layers.map((l) => {
    filled += l.ml * iceStretch;
    return { ...l, y: BOTTOM - Math.min(filled, capacity * 1.06) * pxPerMl };
  });
  const liquidTop = stacked.length ? stacked[stacked.length - 1].y : BOTTOM;
  const surface = Math.max(liquidTop, v.top - 6);
  return { v, total, capacity, stacked, surface, innerH, cold, overflow: total > capacity };
}

// The open top of the glass: no line across it, so what is inside shows.
function wallPath(v) {
  const tl = CX - v.topHalf, tr = CX + v.topHalf;
  const bl = CX - v.bottomHalf, br = CX + v.bottomHalf;
  const r = v.kind === 'mug' ? 16 : 6;
  return `M${tl},${v.top} L${bl},${BOTTOM - r} Q${bl},${BOTTOM} ${bl + r},${BOTTOM} L${br - r},${BOTTOM} Q${br},${BOTTOM} ${br},${BOTTOM - r} L${tr},${v.top}`;
}

// The rim seen slightly from above: back half (behind the cream) or front half.
function rimArc(v, back) {
  return `M${CX - v.topHalf},${v.top} A${v.topHalf},6 0 0 ${back ? 1 : 0} ${CX + v.topHalf},${v.top}`;
}

// Whipped cream mound, sunk into the drink so only its top rises above.
const DOME = 'M-60,12 C-62,-2 -50,-10 -40,-8 C-38,-20 -18,-26 -10,-18 C-6,-30 20,-30 22,-18 C32,-24 50,-16 44,-6 C56,-4 62,6 60,12 Z';

// Fixed spots across the surface, spread evenly. Each topping takes every
// n-th spot (n = how many toppings there are), so two or three toppings sit
// side by side instead of piling onto the same places.
const SPOTS = [
  [-40, -4], [-24, -12], [-8, -20], [8, -14], [24, -8], [40, -2],
  [-32, 2], [-16, -2], [0, -8], [16, 0], [32, -14], [-44, 6],
  [-28, -18], [-12, 4], [4, -24], [20, -20], [36, 4], [-4, 2],
  [12, 6], [28, 2], [-20, -24], [44, -8], [-36, -10], [0, -16],
];
const SPRINKLE_COLOURS = ['#FFE0C5', '#B5C29F', '#C96A4D', '#4B2C20', '#F4E7D2'];

// A glossy sauce ribbon: smooth loose loops laid over the top, a lighter
// shine along it and a couple of soft drops where it pooled.
const DRIZZLE_LOOPS = 'M-44,-2 C-40,-16 -30,-16 -28,-6 C-26,4 -14,4 -12,-8 C-10,-20 4,-20 4,-8 C4,4 18,4 20,-6 C22,-16 34,-16 36,-6 C37,0 42,2 46,-2';
function drizzleSVG(colour, onCap, row) {
  const y = onCap ? -8 + row * 7 : -1 + row * 3;
  const sy = onCap ? 0.8 : 0.45; // flatter when it lies on the drink itself
  const drops = onCap ? [[-28, -6], [20, -6]].map(([x, yy]) => `<ellipse cx="${x}" cy="${yy + 8}" rx="3" ry="4" fill="${colour}"/>`).join('') : '';
  return `<g transform="translate(0 ${y}) scale(1 ${sy})">
    <path d="${DRIZZLE_LOOPS}" fill="none" stroke="${colour}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    <path d="${DRIZZLE_LOOPS}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="10 14" vector-effect="non-scaling-stroke" transform="translate(-0.8 -1.6)"/>
    ${drops}</g>`;
}

// Each topping has its own shape and colour so every one reads on the cup.
function toppingSVG(id, onCap, slot, count) {
  const t = TOPPINGS[id];
  // On a cream dome the bits spread over the mound. Without one they lie
  // flat on the liquid, in a thin band right at the surface.
  const flat = (y) => (onCap ? 2 + y * 0.72 : 1 + y * 0.12);
  const spots = SPOTS.filter((_, j) => j % count === slot).slice(0, 9).map(([x, y]) => [x, flat(y)]);
  if (id === 'crumble') {
    // golden cookie chunks with a few dark chocolate flecks
    return spots.map(([x, y], i) => `<g transform="translate(${x} ${y}) rotate(${i * 41}) scale(.8)">
      <path d="M-5,-3 L1,-5 L6,-1 L4,4 L-3,5 L-6,1 Z" fill="#C08A4E" stroke="#8A5A2B" stroke-width=".8" stroke-linejoin="round"/>
      <circle cx="-1" cy="0" r="1.2" fill="#3A1D12"/><circle cx="2.5" cy="2" r=".9" fill="#3A1D12"/></g>`).join('');
  }
  if (id === 'chips') {
    // little chocolate drops
    return spots.map(([x, y]) => `<path d="M${x},${y - 4.5} C${x + 1.5},${y - 1.5} ${x + 4},${y + 1} ${x + 3.5},${y + 2.5} C${x + 3},${y + 4} ${x - 3},${y + 4} ${x - 3.5},${y + 2.5} C${x - 4},${y + 1} ${x - 1.5},${y - 1.5} ${x},${y - 4.5} Z" fill="${t.colour}"/>`).join('');
  }
  if (id === 'pistachio') {
    // small green slivers
    return spots.map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="3.8" ry="2.2" fill="${t.colour}" stroke="#5E7F34" stroke-width=".8" transform="rotate(${(i * 57) % 180} ${x} ${y})"/>`).join('');
  }
  if (t.kind === 'sprinkles') {
    return spots.concat(spots.map(([x, y]) => [x + 5, y + 3])).map(([x, y], i) =>
      `<rect x="${x - 3}" y="${y - 1.2}" width="6" height="2.4" rx="1.2" fill="${SPRINKLE_COLOURS[i % SPRINKLE_COLOURS.length]}" transform="rotate(${(i * 53) % 180} ${x} ${y})"/>`).join('');
  }
  if (t.kind === 'mallows') {
    return spots.slice(0, 7).map(([x, y], i) =>
      `<rect x="${x - 5.5}" y="${y - 4.5}" width="11" height="9" rx="3.5" fill="#fff" stroke="#E2D4C1" stroke-width="1" transform="rotate(${i * 23} ${x} ${y})"/>`).join('');
  }
  if (t.kind === 'dust') {
    // a fine dusting over the whole top, light enough not to hide the rest
    return SPOTS.concat(SPOTS.map(([x, y]) => [x + 5, y + 3])).map(([x, y]) =>
      `<circle cx="${x}" cy="${flat(y)}" r="1.1" fill="${t.colour}" opacity=".75"/>`).join('');
  }
  return '';
}

// Liquid layer top edge: a gentle hand-drawn wave rather than a ruler line.
const WAVE = 'M-10,0 q15,-3.5 30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 V330 H-10 Z';

// options: { width, lid, nested: { x, y, width } when drawn inside the machine, id }
function cupSVG(recipe, options = {}) {
  const { width = 220, lid = false, nested } = options;
  const uid = options.id || `c${++cupCount}`;
  const { v, stacked: layers, surface, cold, overflow } = cupGeometry(recipe);
  const cap = recipe.toppings.find((t) => TOPPINGS[t].kind === 'cap');
  const drizzles = recipe.toppings.filter((t) => TOPPINGS[t].kind === 'drizzle');
  const others = recipe.toppings.filter((t) => !['cap', 'drizzle'].includes(TOPPINGS[t].kind));
  // dusts cover everything lightly; the solid toppings share the spots
  const bitsIds = others.filter((t) => TOPPINGS[t].kind !== 'dust');
  const capColour = cap ? TOPPINGS[cap].colour : null;

  const description = `${drinkName(recipe)}: ${layers.map((l) => `${l.label.toLowerCase()} ${l.ml} ml`).join(', ')}${
    recipe.toppings.length ? `, topped with ${recipe.toppings.map((t) => TOPPINGS[t].label.toLowerCase()).join(', ')}` : ''
  }.`;

  const half = halfWidthAt(v, surface);
  const s = half / 60; // one even scale for everything on the surface
  const logoY = v.top + (BOTTOM - v.top) * (v.kind === 'mug' ? 0.8 : 0.76);
  const logoSize = Math.min(19, halfWidthAt(v, logoY) * 0.44);
  const outline = interiorPath(v, 0);

  const size = nested
    ? `x="${nested.x}" y="${nested.y}" width="${nested.width}" height="${(nested.width / 200) * 280}"`
    : `width="${width}" role="img" aria-label="${esc(description)}"`;

  const handle = `M${CX + v.topHalf - 4},${v.top + 26} c34,-4 40,46 4,${Math.max(60, (BOTTOM - v.top) * 0.55)}`;

  const sideArt = recipe.art && artPossible(recipe) ? recipe.art : 'none';
  // Toppings on the surface, keyed so a new one drops in with an animation.
  const surfaceTop = !cold && !cap && layers.length > 0
    ? `<ellipse cx="0" cy="1" rx="58" ry="6.5" fill="${recipe.milkMl > 0 ? '#D2A274' : '#9A6035'}"/>
       ${sideArt !== 'none'
         ? `<g class="cup-art" transform="scale(1.16 .13)">${latteArtSVG(sideArt, '#D2A274')}</g>`
         : recipe.milkMl > 0 ? '<path d="M0,5 C-14,0 -16,-4.5 -8,-5.5 C-4,-6 -1,-4.5 0,-3 C1,-4.5 4,-6 8,-5.5 C16,-4.5 14,0 0,5 Z" fill="#FFF8EC"/>' : ''}`
    : '';
  const cream = cap === 'whipped'
    ? `<path d="${DOME}" fill="${capColour}" stroke="${INK}" stroke-opacity=".28" stroke-width="1.6" stroke-linejoin="round"/>
       <path d="${DOME}" fill="${INK}" opacity=".07" clip-path="url(#domelow-${uid})"/>
       <path d="M-36,-4 c8,-7 17,-5 21,0 M-2,-16 c8,-7 15,-4 17,2 M22,-4 c6,-4 13,-2 15,4" fill="none" stroke="${INK}" stroke-opacity=".12" stroke-width="2" stroke-linecap="round"/>`
    : cap === 'coldfoam' ? `<rect x="-62" y="-3" width="124" height="17" rx="6" fill="${capColour}"/>` : '';

  const ice = recipe.serve === 'iced' && layers.length > 0
    ? `<g class="cup-layer" data-key="ice" style="transform: translateY(${surface}px)" aria-hidden="true">
        ${[[-28, 12, 14], [4, 6, -8], [26, 20, 18], [-12, 40, -16], [18, 52, 6]].map(([x, y, rot]) => `
          <g class="cup-ice-bob" style="animation-delay: ${(x + 40) * -0.04}s"><g transform="rotate(${rot} ${CX + x} ${y + 8})">
            <rect x="${CX + x - 13}" y="${y - 4}" width="26" height="24" rx="8" fill="#fff" fill-opacity=".32" stroke="#fff" stroke-opacity=".75" stroke-width="1.5"/>
            <path d="M${CX + x - 7},${y + 1} q4,-2 9,0" stroke="#fff" stroke-opacity=".9" stroke-width="2.2" stroke-linecap="round" fill="none"/>
          </g></g>`).join('')}
      </g>`
    : '';

  // Straw: slants from the bottom of the glass up through the lid's sip hole.
  const sx1 = CX + 6, sy1 = BOTTOM - 16, sx2 = CX + 24, sy2 = v.top - 38;
  const holeT = ((v.top - 24) - sy1) / (sy2 - sy1);
  const holeX = sx1 + (sx2 - sx1) * holeT;
  const strawSVG = `<g aria-hidden="true">
        <line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
        <line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="#C96A4D" stroke-width="4.6" stroke-linecap="round" stroke-dasharray="9 7"/>
        <line x1="${sx1 - 1.6}" y1="${sy1 - 4}" x2="${sx2 - 1.6}" y2="${sy2 + 2}" stroke="#fff" stroke-opacity=".45" stroke-width="1.4" stroke-linecap="round"/>
      </g>`;
  const lidSVG = !lid ? '' : cold
    ? `<g class="cup-lid" aria-hidden="true">
        ${strawSVG}
        <path d="M${CX - v.topHalf - 4},${v.top} C${CX - v.topHalf + 4},${v.top - 36} ${CX + v.topHalf - 4},${v.top - 36} ${CX + v.topHalf + 4},${v.top} Z" fill="#fff" fill-opacity=".42" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M${CX - v.topHalf + 8},${v.top - 8} C${CX - v.topHalf + 14},${v.top - 22} ${CX - 8},${v.top - 27} ${CX + 4},${v.top - 27}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.6" stroke-linecap="round"/>
        <rect x="${CX - v.topHalf - 8}" y="${v.top - 5}" width="${v.topHalf * 2 + 16}" height="11" rx="5.5" fill="#fff" fill-opacity=".9" stroke="${INK}" stroke-width="1.8"/>
        <path d="M${CX - v.topHalf - 3},${v.top + 1} H${CX + v.topHalf + 3}" stroke="${INK}" stroke-opacity=".18" stroke-width="2"/>
        <ellipse cx="${holeX}" cy="${v.top - 24}" rx="8" ry="3" fill="${INK}" fill-opacity=".55"/>
        <line x1="${holeX - 2}" y1="${v.top - 25}" x2="${holeX + 4}" y2="${v.top - 33}" stroke="#C96A4D" stroke-width="4.6" stroke-linecap="round"/>
      </g>`
    : `<g class="cup-lid" aria-hidden="true">
        <path d="M${CX - v.topHalf - 6},${v.top + 2} L${CX - v.topHalf + 6},${v.top - 18} L${CX + v.topHalf - 6},${v.top - 18} L${CX + v.topHalf + 6},${v.top + 2} Z" fill="#4B2C20" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M${CX - v.topHalf + 4},${v.top - 2} L${CX - v.topHalf + 11},${v.top - 14}" stroke="#fff" stroke-opacity=".3" stroke-width="2.4" stroke-linecap="round"/>
        <rect x="${CX - 14}" y="${v.top - 16}" width="28" height="5" rx="2.5" fill="#39261D"/>
        <rect x="${CX - v.topHalf - 8}" y="${v.top - 3}" width="${v.topHalf * 2 + 16}" height="8" rx="4" fill="#39261D"/>
      </g>`;

  // The glass itself: a thick base, a bright rim, reflections and, when cold,
  // beads of condensation running down the outside.
  const droplets = cold && layers.length > 0
    ? [[0.18, -1, 0.1, 1.9], [0.27, 1, 0.5, 1.5], [0.41, -1, 0.7, 1.7], [0.52, 1, 0.15, 2.1], [0.63, -1, 0.3, 1.6], [0.72, 1, 0.65, 1.8], [0.83, -1, 0.2, 1.5], [0.35, 1, 0.9, 1.3]]
      .map(([f, side, inward, r]) => {
        const y = v.top + (BOTTOM - v.top) * f;
        const x = CX + side * (halfWidthAt(v, y) - 4 - inward * 5);
        return `<g class="cup-bead"><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.5}" fill="#fff" fill-opacity=".5"/><circle cx="${x - 0.5}" cy="${y - r * 0.5}" r="${r * 0.35}" fill="#fff"/></g>`;
      }).join('') +
      [[0.3, -1], [0.58, 1]].map(([f, side]) => {
        const y = v.top + (BOTTOM - v.top) * f;
        const x = CX + side * (halfWidthAt(v, y) - 6);
        return `<path d="M${x},${y} v${14 + f * 10}" stroke="#fff" stroke-opacity=".4" stroke-width="1.4" stroke-linecap="round"/>`;
      }).join('')
    : '';
  const wallR = (f) => { const y = v.top + (BOTTOM - v.top) * f; return [CX + halfWidthAt(v, y) - 9, y]; };
  const [rx1, ry1] = wallR(0.18), [rx2, ry2] = wallR(0.78);
  const glassExtras = `
      <g aria-hidden="true">
        <g clip-path="url(#in-${uid})">
          <rect x="0" y="${BOTTOM - 11}" width="200" height="11" fill="#fff" fill-opacity=".3"/>
          <path d="M${CX - v.bottomHalf},${BOTTOM - 11} H${CX + v.bottomHalf}" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/>
          <ellipse cx="${CX - v.bottomHalf * 0.35}" cy="${BOTTOM - 5}" rx="${v.bottomHalf * 0.3}" ry="2" fill="#fff" fill-opacity=".45"/>
        </g>
        <path d="M${rx1},${ry1} L${rx2},${ry2}" stroke="#fff" stroke-opacity=".28" stroke-width="3.4" stroke-linecap="round"/>
        <ellipse cx="${CX}" cy="${v.top}" rx="${v.topHalf - 3}" ry="4.6" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.3"/>

        ${droplets}
      </g>`;

  return `<svg class="cup" viewBox="0 0 200 280" ${size} overflow="visible">
    <style>
      .cup-ice-bob { transform-box: fill-box; transform-origin: center; animation: ice-bob 3.4s ease-in-out infinite alternate; }
      @keyframes ice-bob { from { transform: translateY(-1.6px) rotate(-2deg); } to { transform: translateY(1.6px) rotate(2deg); } }
      .cup-art { animation: art-fade 700ms ease-out both; }
      @keyframes art-fade { from { opacity: 0; } }
      .cup-bead { animation: bead-glint 4s ease-in-out infinite alternate; }
      @keyframes bead-glint { from { opacity: .6; } to { opacity: 1; } }
    </style>
    <defs>
      <clipPath id="in-${uid}"><path d="${interiorPath(v)}"/></clipPath>
      <clipPath id="top-${uid}"><path d="${interiorPath(v)}"/><rect x="${CX - v.topHalf + 2}" y="${v.top - 34}" width="${v.topHalf * 2 - 4}" height="36"/></clipPath>
      <clipPath id="dome-${uid}"><path d="${DOME}"/></clipPath>
      <clipPath id="domelow-${uid}"><rect x="-70" y="0" width="140" height="20"/></clipPath>
      <linearGradient id="fade-${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".07" stop-color="#fff" stop-opacity="1"/>
      </linearGradient>
      <mask id="soft-${uid}" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#fade-${uid})"/></mask>
      <filter id="ink-${uid}" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="turbulence" baseFrequency="0.03" numOctaves="2" seed="4" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <linearGradient id="sheen-${uid}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/>
        <stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".1"/>
      </linearGradient>
    </defs>
    <g>
      <ellipse cx="${CX}" cy="${BOTTOM + 8}" rx="${v.bottomHalf + 22}" ry="7" fill="${INK}" opacity=".14"/>
      ${v.kind === 'mug' ? `
        <ellipse cx="${CX}" cy="${BOTTOM + 4}" rx="${v.bottomHalf + 26}" ry="9" fill="#4B2C20"/>
        <path d="${handle}" fill="none" stroke="#39261D" stroke-width="14" stroke-linecap="round"/>
        <path d="${handle}" fill="none" stroke="#4B2C20" stroke-width="10" stroke-linecap="round"/>` : ''}

      <path d="${outline}" fill="#fff" opacity=".5"/>

      <g clip-path="url(#in-${uid})">
        ${[...layers].reverse().map((l, i) => `
          <g class="cup-layer" data-key="layer-${l.id}" style="transform: translateY(${l.y}px)">
            <path d="${WAVE}" fill="${l.colour}" ${i === 0 ? '' : `mask="url(#soft-${uid})"`}/>
          </g>`).join('')}
        ${ice}
        <rect x="0" y="0" width="200" height="280" fill="url(#sheen-${uid})"/>
      </g>

      <path d="${rimArc(v, true)}" fill="none" stroke="${INK}" stroke-width="2.2" filter="url(#ink-${uid})"/>

      <g clip-path="url(#top-${uid})">
        <g class="cup-layer" style="transform: translate(${CX}px, ${surface}px) scale(${s})" filter="url(#ink-${uid})">
          ${surfaceTop}
          ${cream}
          <g ${cap === 'whipped' ? `clip-path="url(#dome-${uid})"` : ''}>
            ${drizzles.map((id, i) => `<g class="cup-topping" data-key="top-${id}">${drizzleSVG(TOPPINGS[id].colour, cap === 'whipped', i)}</g>`).join('')}
            ${others.map((id) => `<g class="cup-topping" data-key="top-${id}">${toppingSVG(id, cap === 'whipped', bitsIds.indexOf(id), Math.max(1, bitsIds.length))}</g>`).join('')}
          </g>
        </g>
      </g>

      <g clip-path="url(#in-${uid})">
        <rect x="0" y="${v.top}" width="200" height="${Math.max(0, surface - v.top + 12)}" fill="url(#sheen-${uid})"/>
      </g>
      <path d="M${CX - v.topHalf + 13},${v.top + 18} L${CX - v.topHalf + 10 + (v.topHalf - v.bottomHalf) * 0.5},${(v.top + BOTTOM) / 2}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/>
      <g filter="url(#ink-${uid})">
        <path d="${wallPath(v)}" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>
        <path d="${wallPath(v)}" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width="1.2" stroke-linejoin="round" transform="translate(1.6 -1.2)"/>
        <path d="${rimArc(v, false)}" fill="none" stroke="${INK}" stroke-width="2.2"/>
      </g>

      <text x="${CX}" y="${logoY}" text-anchor="middle" class="cup-logo" font-size="${logoSize}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" paint-order="stroke" transform="translate(${logoY * 0.2126} 0) skewX(-12)">REMIX</text>

      ${glassExtras}

      ${lidSVG}

      ${!cold && layers.length > 0 && !lid ? `
        <g class="cup-steam" aria-hidden="true" stroke="${INK}" stroke-opacity=".35" stroke-width="2.4" fill="none" stroke-linecap="round">
          <path d="M${CX - 16},${v.top - 14} c-8,-10 8,-16 0,-28"/>
          <path d="M${CX + 2},${v.top - 10} c-8,-12 8,-18 0,-32"/>
          <path d="M${CX + 20},${v.top - 14} c-8,-10 8,-16 0,-28"/>
          <path d="M${CX - 30},${v.top - 8} c-6,-8 6,-12 0,-22" stroke-opacity=".6"/>
          <path d="M${CX + 36},${v.top - 8} c-6,-8 6,-12 0,-22" stroke-opacity=".6"/>
        </g>` : ''}

      ${overflow ? `
        <g class="cup-spill" fill="${layers.length ? layers[layers.length - 1].colour : '#ccc'}" aria-hidden="true">
          <path d="M${CX - v.topHalf - 2},${v.top - 2} q-3,16 2,24 q4,-6 2,-24 Z"/>
          <path d="M${CX + v.topHalf - 2},${v.top - 2} q-2,26 3,32 q5,-8 1,-32 Z"/>
        </g>` : ''}
    </g>
  </svg>`;
}


/* ---------------- Latte art ---------------- */
// Latte art needs steamed milk, so only hot drinks with milk can have it.
function artPossible(r) { return r.serve === 'hot' && Boolean(r.milk) && r.milkMl > 0; }
const ART_LABELS = { none: 'None', heart: 'Heart', tulip: 'Tulip', rosetta: 'Rosetta' };

// Each pattern is drawn inside a circle of radius 50. The same drawing is used
// from above (big) and from the side (squashed flat onto the surface).
function latteArtSVG(kind, bg = '#D2A274') {
  const W = '#FFF8EC';
  if (kind === 'heart') {
    const heart = (k, fill) => `<path d="M0,36 C-34,14 -34,-18 -15,-18 C-6,-18 0,-11 0,-4 C0,-11 6,-18 15,-18 C34,-18 34,14 0,36 Z" transform="translate(0 9) scale(${k}) translate(0 -9)" fill="${fill}"/>`;
    return heart(1, W) + heart(0.74, bg) + heart(0.52, W) + heart(0.3, bg) + `<path d="M0,-10 L0,44" stroke="${bg}" stroke-width="1.8" stroke-linecap="round"/>`;
  }
  if (kind === 'tulip') {
    const petal = (cy, rx, ry) => `<ellipse cx="0" cy="${cy}" rx="${rx}" ry="${ry}" fill="${W}" stroke="${bg}" stroke-width="2.2"/>`;
    return petal(24, 28, 11) + petal(10, 24, 10) + petal(-4, 19, 9) + petal(-17, 13, 8) + petal(-28, 7, 6) +
      `<path d="M0,-34 L0,44" stroke="${bg}" stroke-width="1.8" stroke-linecap="round"/>`;
  }
  if (kind === 'rosetta') {
    const leaves = Array.from({ length: 8 }, (_, i) => {
      const y = 30 - i * 8, w = 30 - i * 2.6;
      return `<path d="M${-w},${y - 9} Q0,${y + 9} ${w},${y - 9}" fill="none" stroke="${W}" stroke-width="5.2" stroke-linecap="round"/>`;
    }).join('');
    return leaves + `<path d="M0,-34 L0,42" stroke="${bg}" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="0" cy="-36" rx="7" ry="6" fill="${W}"/>`;
  }
  return '';
}

// The coffee seen from straight above, on its saucer, for the latte art step.
function cupTopSVG(recipe) {
  const layers = cupLayers(recipe);
  const kind = recipe.art && artPossible(recipe) ? recipe.art : 'none';
  const crema = mixColours([{ colour: layers[0] ? layers[0].colour : '#4A2A1C', ml: 1 }, { colour: '#E3B98C', ml: 1.7 }]);
  const edge = mixColours([{ colour: crema, ml: 1 }, { colour: '#4A2A1C', ml: 0.5 }]);
  return `<svg class="stage-svg cup-top" viewBox="0 0 600 600" role="img" aria-label="Your coffee from above${kind !== 'none' ? `, with a ${kind} in the foam` : ''}">
    <style>
      .art-in { transform-box: fill-box; transform-origin: center; animation: art-in 800ms cubic-bezier(.22, 1.2, .36, 1) both; }
      @keyframes art-in { from { opacity: 0; transform: scale(.45) rotate(-8deg); } }
      .top-steam path { animation: steam 2.6s ease-in-out infinite; }
    </style>
    <defs>
      <radialGradient id="crema-top" cx=".42" cy=".38" r=".75">
        <stop offset="0" stop-color="${crema}"/><stop offset=".7" stop-color="${crema}"/><stop offset="1" stop-color="${edge}"/>
      </radialGradient>
      <radialGradient id="saucer-top" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#FFFCF6"/><stop offset="1" stop-color="#E2D4C1"/></radialGradient>
    </defs>
    <ellipse cx="300" cy="318" rx="262" ry="258" fill="${INK}" opacity=".14"/>
    <circle cx="300" cy="300" r="256" fill="url(#saucer-top)" stroke="${INK}" stroke-width="3.5"/>
    <circle cx="300" cy="300" r="222" fill="none" stroke="${INK}" stroke-opacity=".14" stroke-width="2"/>
    <path d="M470,262 c64,-12 82,52 8,76 l-12,-30 c28,-8 24,-26 6,-22 Z" fill="#fff" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="300" cy="300" r="196" fill="#fff" stroke="${INK}" stroke-width="4"/>
    <circle cx="300" cy="300" r="178" fill="#EFE0C9" stroke="${INK}" stroke-opacity=".3" stroke-width="2"/>
    <circle cx="300" cy="300" r="166" fill="url(#crema-top)" stroke="${INK}" stroke-opacity=".35" stroke-width="2"/>
    <g transform="translate(300 300) scale(3.1)">
      <g class="art-in" data-key="art-${kind}">${latteArtSVG(kind, crema)}</g>
    </g>
    <path d="M168,250 A150,150 0 0 1 300,150" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="9" stroke-linecap="round"/>
    <path d="M118,300 A182,182 0 0 1 190,150" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="5" stroke-linecap="round"/>
    <g class="top-steam" aria-hidden="true" fill="none" stroke="${INK}" stroke-opacity=".22" stroke-width="5" stroke-linecap="round">
      <path d="M250,110 c-14,-18 14,-30 0,-56"/><path d="M300,100 c-14,-20 14,-32 0,-62"/><path d="M350,110 c-14,-18 14,-30 0,-56"/>
    </g>
  </svg>`;
}


// A small top-down badge of the latte art, shown beside the cup in the normal view.
function artInsetSVG(recipe, cx, cy, r) {
  if (!(recipe.art && recipe.art !== 'none' && artPossible(recipe))) return '';
  const layers = cupLayers(recipe);
  const crema = mixColours([{ colour: layers[0] ? layers[0].colour : '#4A2A1C', ml: 1 }, { colour: '#E3B98C', ml: 1.7 }]);
  const k = r / 56;
  return `<g aria-hidden="true" transform="translate(${cx} ${cy})">
    <circle r="${r + 7}" fill="#FFFCF6" stroke="${INK}" stroke-width="2.4"/>
    <circle r="${r}" fill="${crema}" stroke="${INK}" stroke-opacity=".4" stroke-width="1.4"/>
    <g transform="scale(${k})"><g data-key="inset-${recipe.art}">${latteArtSVG(recipe.art, crema)}</g></g>
  </g>`;
}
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
  const inner = interiorPath(v);
  const topLayer = layers.length ? layers[layers.length - 1] : null;

  const size = nested
    ? `x="${nested.x}" y="${nested.y}" width="${nested.width}" height="${(nested.width / 200) * 280}"`
    : `width="${width}" role="img" aria-label="${esc(description)}"`;

  // where a layer sits: from its top (y) down to the top of the layer below
  const band = (id) => {
    const i = layers.findIndex((l) => l.id === id);
    if (i < 0) return null;
    return { top: layers[i].y, bottom: i > 0 ? layers[i - 1].y : BOTTOM - 4 };
  };
  // a tiny repeatable "random" so the same drink always looks the same
  const rnd = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

  // Milk foam: fine bubbles through the foam layer.
  const foamBand = band('foam');
  const bubbles = foamBand && foamBand.bottom - foamBand.top > 3
    ? Array.from({ length: 34 }, (_, i) => {
        const y = foamBand.top + 3 + rnd(i + 1) * (foamBand.bottom - foamBand.top - 4);
        const hw = halfWidthAt(v, y) - 6;
        const x = CX - hw + rnd(i + 50) * hw * 2;
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.7 + rnd(i + 99) * 1.3).toFixed(2)}" fill="#fff" fill-opacity="${(0.45 + rnd(i + 7) * 0.4).toFixed(2)}"/>`;
      }).join('')
    : '';

  // Blended drinks: tiny ice crystals all through the drink.
  const frostLayer = layers.find((l) => l.texture === 'frost');
  const frost = frostLayer
    ? Array.from({ length: 60 }, (_, i) => {
        const y = frostLayer.y + 4 + rnd(i + 300) * (BOTTOM - frostLayer.y - 10);
        const hw = halfWidthAt(v, y) - 5;
        const x = CX - hw + rnd(i + 400) * hw * 2;
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.6 + rnd(i + 500) * 1.1).toFixed(2)}" fill="${i % 4 ? '#fff' : INK}" fill-opacity="${i % 4 ? 0.55 : 0.12}"/>`;
      }).join('')
    : '';

  // Iced drinks: coffee marbling down into the milk, like a fresh iced latte.
  const swirlBand = band('swirl');
  const coffee = layers.find((l) => ['espresso', 'coldbrew', 'matcha'].includes(l.id));
  const marbling = swirlBand && coffee
    ? [[-30, 0.1, 6], [-6, 0.2, 9], [20, 0.05, 7], [36, 0.3, 5], [-40, 0.45, 4]].map(([x, f, w], i) => {
        const y0 = swirlBand.top - 4;
        const h = (swirlBand.bottom - swirlBand.top) * (0.6 + f);
        return `<path d="M${CX + x},${y0} c${8 - i * 3},${h * 0.3} ${-10 + i * 4},${h * 0.55} ${-2 + i},${h}" fill="none" stroke="${coffee.colour}" stroke-opacity="${0.22 + (i % 2) * 0.1}" stroke-width="${w}" stroke-linecap="round" filter="url(#blur-${uid})"/>`;
      }).join('')
    : '';

  const sideArt = recipe.art && artPossible(recipe) ? recipe.art : 'none';
  // The top of the drink, seen a little from above: crema or microfoam when
  // hot, a flat glossy disc when cold. Toppings sit on it.
  const topColour = topLayer ? topLayer.colour : '#ccc';
  const surfaceTop = layers.length > 0 && !cap
    ? !cold
      ? `<ellipse cx="0" cy="1" rx="58" ry="6.5" fill="url(#crema-${uid})"/>
         ${sideArt !== 'none'
           ? `<g class="cup-art" transform="scale(1.16 .13)">${latteArtSVG(sideArt, '#C99566')}</g>`
           : recipe.milkMl > 0 ? '<path d="M0,5 C-14,0 -16,-4.5 -8,-5.5 C-4,-6 -1,-4.5 0,-3 C1,-4.5 4,-6 8,-5.5 C16,-4.5 14,0 0,5 Z" fill="#FFF8EC" opacity=".92"/>' : ''}
         <ellipse cx="-18" cy="-1.5" rx="16" ry="1.6" fill="#fff" opacity=".35"/>`
      : `<ellipse cx="0" cy="1" rx="58" ry="6" fill="${topColour}"/>
         <ellipse cx="0" cy="1" rx="58" ry="6" fill="url(#disc-${uid})"/>`
    : '';
  const cream = cap === 'whipped'
    ? `<path d="${DOME}" fill="url(#cream-${uid})"/>
       <path d="M-40,-8 c8,-8 18,-6 22,0 M-10,-18 c8,-9 17,-6 20,1 M22,-6 c6,-5 14,-3 16,4 M-52,4 c6,-5 14,-4 16,1" fill="none" stroke="#C9B79E" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>
       <path d="M-30,-12 c6,-5 12,-4 15,0 M0,-22 c4,-3 9,-2 11,1" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`
    : cap === 'coldfoam'
      ? `<rect x="-62" y="-3" width="124" height="17" rx="6" fill="${capColour}"/>
         <rect x="-62" y="-3" width="124" height="6" rx="3" fill="#fff" opacity=".7"/>
         ${Array.from({ length: 16 }, (_, i) => `<circle cx="${-56 + rnd(i + 3) * 112}" cy="${2 + rnd(i + 40) * 9}" r="${0.8 + rnd(i) * 1.2}" fill="#E8D9C2"/>`).join('')}`
      : '';

  const ice = recipe.serve === 'iced' && layers.length > 0
    ? `<g class="cup-layer" data-key="ice" style="transform: translateY(${surface}px)" aria-hidden="true">
        ${[[-28, 10, 14], [4, 4, -8], [26, 18, 18], [-12, 38, -16], [18, 50, 6]].map(([x, y, rot]) => `
          <g class="cup-ice-bob" style="animation-delay: ${(x + 40) * -0.04}s"><g transform="rotate(${rot} ${CX + x} ${y + 8})">
            <rect x="${CX + x - 13}" y="${y - 4}" width="26" height="24" rx="6" fill="url(#ice-${uid})" stroke="#fff" stroke-opacity=".85" stroke-width="1.2"/>
            <path d="M${CX + x - 13},${y + 4} L${CX + x - 5},${y + 1} L${CX + x + 6},${y + 2} L${CX + x + 13},${y - 2}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"/>
            <path d="M${CX + x - 8},${y} q5,-2.5 11,0" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none"/>
            <rect x="${CX + x + 6}" y="${y + 6}" width="5" height="11" rx="2.5" fill="#fff" fill-opacity=".35"/>
          </g></g>`).join('')}
      </g>`
    : '';

  // Straw: slants from the bottom of the glass up through the lid's sip hole.
  const sx1 = CX + 6, sy1 = BOTTOM - 16, sx2 = CX + 24, sy2 = v.top - 38;
  const holeT = ((v.top - 24) - sy1) / (sy2 - sy1);
  const holeX = sx1 + (sx2 - sx1) * holeT;
  const strawSVG = `<g aria-hidden="true">
        <line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="${INK}" stroke-opacity=".5" stroke-width="7.4" stroke-linecap="round"/>
        <line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="#C96A4D" stroke-width="6" stroke-linecap="round"/>
        <line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="#FFF8EC" stroke-width="6" stroke-linecap="butt" stroke-dasharray="6 10"/>
        <line x1="${sx1 - 1.8}" y1="${sy1 - 4}" x2="${sx2 - 1.8}" y2="${sy2 + 2}" stroke="#fff" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/>
      </g>`;
  const lidSVG = !lid ? '' : cold
    ? `<g class="cup-lid" aria-hidden="true">
        ${strawSVG}
        <path d="M${CX - v.topHalf - 4},${v.top} C${CX - v.topHalf + 4},${v.top - 36} ${CX + v.topHalf - 4},${v.top - 36} ${CX + v.topHalf + 4},${v.top} Z" fill="url(#lidglass-${uid})" stroke="${INK}" stroke-opacity=".55" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M${CX - v.topHalf + 8},${v.top - 8} C${CX - v.topHalf + 14},${v.top - 22} ${CX - 8},${v.top - 27} ${CX + 4},${v.top - 27}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2.6" stroke-linecap="round"/>
        <rect x="${CX - v.topHalf - 8}" y="${v.top - 5}" width="${v.topHalf * 2 + 16}" height="11" rx="5.5" fill="url(#lidrim-${uid})" stroke="${INK}" stroke-opacity=".5" stroke-width="1.2"/>
        <ellipse cx="${holeX}" cy="${v.top - 24}" rx="8" ry="3" fill="${INK}" fill-opacity=".45"/>
        <line x1="${holeX - 2}" y1="${v.top - 25}" x2="${holeX + 4}" y2="${v.top - 33}" stroke="#C96A4D" stroke-width="5.6" stroke-linecap="round"/>
      </g>`
    : `<g class="cup-lid" aria-hidden="true">
        <path d="M${CX - v.topHalf - 6},${v.top + 2} L${CX - v.topHalf + 6},${v.top - 18} L${CX + v.topHalf - 6},${v.top - 18} L${CX + v.topHalf + 6},${v.top + 2} Z" fill="url(#hotlid-${uid})" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M${CX - v.topHalf + 4},${v.top - 2} L${CX - v.topHalf + 11},${v.top - 14}" stroke="#fff" stroke-opacity=".35" stroke-width="2.4" stroke-linecap="round"/>
        <rect x="${CX - 14}" y="${v.top - 16}" width="28" height="5" rx="2.5" fill="#24160F"/>
        <rect x="${CX - v.topHalf - 8}" y="${v.top - 3}" width="${v.topHalf * 2 + 16}" height="8" rx="4" fill="#2E1C14"/>
        <rect x="${CX - v.topHalf - 6}" y="${v.top - 2.5}" width="${v.topHalf * 2 + 12}" height="2" rx="1" fill="#fff" opacity=".2"/>
      </g>`;

  // Beads of condensation on a cold glass.
  const droplets = cold && layers.length > 0
    ? [[0.18, -1, 0.1, 1.9], [0.27, 1, 0.5, 1.5], [0.41, -1, 0.7, 1.7], [0.52, 1, 0.15, 2.1], [0.63, -1, 0.3, 1.6], [0.72, 1, 0.65, 1.8], [0.83, -1, 0.2, 1.5], [0.35, 1, 0.9, 1.3], [0.47, -1, 1.6, 1.2], [0.58, 1, 1.4, 1.4]]
      .map(([f, side, inward, r]) => {
        const y = v.top + (BOTTOM - v.top) * f;
        const x = CX + side * (halfWidthAt(v, y) - 4 - inward * 5);
        return `<g class="cup-bead"><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.45}" fill="#fff" fill-opacity=".38" stroke="#fff" stroke-opacity=".6" stroke-width=".5"/><circle cx="${x - 0.5}" cy="${y - r * 0.5}" r="${r * 0.35}" fill="#fff"/></g>`;
      }).join('') +
      [[0.3, -1], [0.58, 1]].map(([f, side]) => {
        const y = v.top + (BOTTOM - v.top) * f;
        const x = CX + side * (halfWidthAt(v, y) - 6);
        return `<path d="M${x},${y} v${14 + f * 10}" stroke="#fff" stroke-opacity=".45" stroke-width="1.4" stroke-linecap="round"/>`;
      }).join('')
    : '';

  // Thick glass: the band between the outside and the inside of the wall.
  const glassWall = `${outline} ${inner}`;
  const handle = `M${CX + v.topHalf - 4},${v.top + 26} c36,-6 44,48 4,${Math.max(60, (BOTTOM - v.top) * 0.55)}`;
  const leftHi = `M${CX - v.topHalf + 9},${v.top + 14} L${CX - v.bottomHalf + 9},${BOTTOM - 16}`;
  const rightHi = `M${CX + v.topHalf - 11},${v.top + 20} L${CX + v.bottomHalf - 10},${BOTTOM - 30}`;

  return `<svg class="cup" viewBox="0 0 200 280" ${size} overflow="visible">
    <style>
      .cup-ice-bob { transform-box: fill-box; transform-origin: center; animation: ice-bob 3.4s ease-in-out infinite alternate; }
      @keyframes ice-bob { from { transform: translateY(-1.6px) rotate(-2deg); } to { transform: translateY(1.6px) rotate(2deg); } }
      .cup-art { animation: art-fade 700ms ease-out both; }
      @keyframes art-fade { from { opacity: 0; } }
      .cup-bead { animation: bead-glint 4s ease-in-out infinite alternate; }
      @keyframes bead-glint { from { opacity: .6; } to { opacity: 1; } }
      .cup-wisp { animation: cup-wisp 3.2s ease-in-out infinite; transform-box: fill-box; transform-origin: bottom center; }
      @keyframes cup-wisp {
        0% { opacity: 0; transform: translateY(8px) scaleX(.9); }
        35% { opacity: .9; }
        100% { opacity: 0; transform: translateY(-16px) scaleX(1.25); }
      }
      @media (prefers-reduced-motion: reduce) { .cup-ice-bob, .cup-bead, .cup-wisp { animation: none; } }
    </style>
    <defs>
      <clipPath id="in-${uid}"><path d="${inner}"/></clipPath>
      <clipPath id="top-${uid}"><path d="${inner}"/><rect x="${CX - v.topHalf + 2}" y="${v.top - 34}" width="${v.topHalf * 2 - 4}" height="36"/></clipPath>
      <clipPath id="dome-${uid}"><path d="${DOME}"/></clipPath>
      <clipPath id="liq-${uid}"><rect x="0" y="${surface}" width="200" height="${Math.max(0, BOTTOM - surface)}"/></clipPath>
      <linearGradient id="fade-${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".07" stop-color="#fff" stop-opacity="1"/>
      </linearGradient>
      <mask id="soft-${uid}" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#fade-${uid})"/></mask>
      <filter id="blur-${uid}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter>
      <filter id="shadow-${uid}" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="5"/></filter>
      <!-- round glass: light on the left, shade on the right -->
      <linearGradient id="shade-${uid}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".12" stop-color="#fff" stop-opacity=".22"/>
        <stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".72" stop-color="#000" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity=".28"/>
      </linearGradient>
      <linearGradient id="deep-${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/>
      </linearGradient>
      <linearGradient id="glass-${uid}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".2" stop-color="#fff" stop-opacity=".22"/>
        <stop offset=".8" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#fff" stop-opacity=".45"/>
      </linearGradient>
      <linearGradient id="back-${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity=".3"/>
      </linearGradient>
      <radialGradient id="crema-${uid}" cx=".45" cy=".4" r=".7">
        <stop offset="0" stop-color="${recipe.milkMl > 0 ? '#E2BC92' : '#C98E57'}"/>
        <stop offset=".7" stop-color="${recipe.milkMl > 0 ? '#C99566' : '#9A6035'}"/>
        <stop offset="1" stop-color="${recipe.milkMl > 0 ? '#9F6C45' : '#6E4022'}"/>
      </radialGradient>
      <linearGradient id="disc-${uid}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".15"/>
      </linearGradient>
      <radialGradient id="cream-${uid}" cx=".4" cy=".3" r=".8">
        <stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="${capColour || '#FFFBF3'}"/><stop offset="1" stop-color="#E9DCC8"/>
      </radialGradient>
      <linearGradient id="ice-${uid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".55" stop-color="#EAF5F8" stop-opacity=".28"/><stop offset="1" stop-color="#CFE6EE" stop-opacity=".5"/>
      </linearGradient>
      <linearGradient id="lidglass-${uid}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".5" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity=".55"/>
      </linearGradient>
      <linearGradient id="lidrim-${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#E4DCD2"/>
      </linearGradient>
      <linearGradient id="hotlid-${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#5A3828"/><stop offset="1" stop-color="#3A2218"/>
      </linearGradient>
      <radialGradient id="saucer-${uid}" cx=".45" cy=".35" r=".7">
        <stop offset="0" stop-color="#FFFDF8"/><stop offset=".8" stop-color="#EFE4D3"/><stop offset="1" stop-color="#D8C8B0"/>
      </radialGradient>
    </defs>
    <g>
      <!-- soft shadow on the counter -->
      <ellipse cx="${CX}" cy="${BOTTOM + 6}" rx="${v.bottomHalf + (v.kind === 'mug' ? 36 : 18)}" ry="7" fill="#1A0F0A" opacity=".35" filter="url(#shadow-${uid})"/>
      ${v.kind === 'mug' ? `
        <!-- saucer -->
        <ellipse cx="${CX}" cy="${BOTTOM + 3}" rx="${v.bottomHalf + 30}" ry="9" fill="url(#saucer-${uid})" stroke="${INK}" stroke-opacity=".25" stroke-width="1"/>
        <ellipse cx="${CX}" cy="${BOTTOM + 1}" rx="${v.bottomHalf + 12}" ry="4.5" fill="#000" opacity=".08"/>` : ''}

      <!-- back of the glass -->
      <path d="${outline}" fill="url(#back-${uid})"/>
      <path d="${rimArc(v, true)}" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width="1.2"/>
      <path d="${rimArc(v, true)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1" transform="translate(0 1.4)"/>

      <!-- the drink -->
      <g clip-path="url(#in-${uid})">
        ${[...layers].reverse().map((l, i) => `
          <g class="cup-layer" data-key="layer-${l.id}" style="transform: translateY(${l.y}px)">
            <path d="${WAVE}" fill="${l.colour}" ${i === 0 ? '' : `mask="url(#soft-${uid})"`}/>
          </g>`).join('')}
        <g aria-hidden="true">${marbling}${bubbles}${frost}</g>
        ${layers.length ? `<rect x="0" y="0" width="200" height="280" fill="url(#deep-${uid})" class="cup-layer" style="transform: translateY(${surface}px)"/>` : ''}
        ${ice}
        <rect x="0" y="0" width="200" height="280" fill="url(#shade-${uid})"/>
        ${layers.length ? `<g clip-path="url(#liq-${uid})" aria-hidden="true">
          <path d="${inner}" fill="none" stroke="#3A2218" stroke-opacity=".32" stroke-width="7"/>
          <path d="M0,${surface + 1} H200" stroke="#3A2218" stroke-opacity=".28" stroke-width="2.4"/>
          <path d="M0,${surface + 3} H200" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/>
        </g>` : ''}
      </g>

      <!-- the top of the drink and its toppings -->
      <g clip-path="url(#top-${uid})">
        <g class="cup-layer" style="transform: translate(${CX}px, ${surface}px) scale(${s})">
          ${surfaceTop}
          ${cream}
          <g ${cap === 'whipped' ? `clip-path="url(#dome-${uid})"` : ''}>
            ${drizzles.map((id, i) => `<g class="cup-topping" data-key="top-${id}">${drizzleSVG(TOPPINGS[id].colour, cap === 'whipped', i)}</g>`).join('')}
            ${others.map((id) => `<g class="cup-topping" data-key="top-${id}">${toppingSVG(id, cap === 'whipped', bitsIds.indexOf(id), Math.max(1, bitsIds.length))}</g>`).join('')}
          </g>
        </g>
      </g>

      ${v.kind === 'mug' ? `
        <!-- glass handle -->
        <path d="${handle}" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width="13" stroke-linecap="round"/>
        <path d="${handle}" fill="none" stroke="#FBF6EE" stroke-opacity=".75" stroke-width="10.5" stroke-linecap="round"/>
        <path d="${handle}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" transform="translate(-1.5 -1)"/>` : ''}

      <!-- the glass wall, its thick base and reflections -->
      <path d="${glassWall}" fill="url(#glass-${uid})" fill-rule="evenodd"/>
      <g clip-path="url(#in-${uid})">
        <rect x="0" y="${BOTTOM - 13}" width="200" height="13" fill="#fff" fill-opacity=".38"/>
        <path d="M${CX - v.bottomHalf},${BOTTOM - 13} H${CX + v.bottomHalf}" stroke="#fff" stroke-opacity=".8" stroke-width="1.2"/>
        <ellipse cx="${CX - v.bottomHalf * 0.3}" cy="${BOTTOM - 6}" rx="${v.bottomHalf * 0.35}" ry="2.2" fill="#fff" fill-opacity=".55"/>
      </g>
      <path d="${leftHi}" stroke="#fff" stroke-opacity=".75" stroke-width="5" stroke-linecap="round" filter="url(#blur-${uid})"/>
      <path d="${leftHi}" stroke="#fff" stroke-opacity=".9" stroke-width="1.6" stroke-linecap="round"/>
      <path d="${rightHi}" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>
      <path d="${wallPath(v)}" fill="none" stroke="${INK}" stroke-opacity=".55" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="${rimArc(v, false)}" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width="1.4"/>
      <path d="${rimArc(v, false)}" fill="none" stroke="#fff" stroke-width="1.6" transform="translate(0 -1.2)"/>

      <text x="${CX}" y="${logoY}" text-anchor="middle" class="cup-logo" font-size="${logoSize}" stroke="${INK}" stroke-opacity=".45" stroke-width="2" stroke-linejoin="round" paint-order="stroke" transform="translate(${logoY * 0.2126} 0) skewX(-12)">REMIX</text>

      ${droplets}

      ${lidSVG}

      ${!cold && layers.length > 0 && !lid ? `
        <g class="cup-vapour" aria-hidden="true" fill="none" stroke-linecap="round" filter="url(#blur-${uid})">
          ${[[-18, 0, 30], [2, 0.9, 36], [20, 1.7, 28]].map(([x, d, h]) => `
            <path class="cup-wisp" style="animation-delay: ${d}s" d="M${CX + x},${v.top - 8} c-9,-${h * 0.3} 9,-${h * 0.55} 0,-${h}" stroke="#fff" stroke-opacity=".8" stroke-width="5"/>`).join('')}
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
// Milk foam is never razor sharp, so every pattern gets soft edges and a
// faint tan ring where the foam meets the crema.
function latteArtSVG(kind, bg = '#D2A274') {
  const W = '#FFF7EA';
  const ring = mixColours([{ colour: bg, ml: 1 }, { colour: W, ml: 1.4 }]);
  const soft = (inner) => `<g filter="url(#latte-soft)">${inner}</g>`;
  const defs = '<defs><filter id="latte-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".6"/></filter></defs>';
  if (kind === 'heart') {
    const heart = (k, fill) => `<path d="M0,36 C-36,12 -36,-20 -15,-20 C-6,-20 0,-12 0,-5 C0,-12 6,-20 15,-20 C36,-20 36,12 0,36 Z" transform="translate(0 8) scale(${k}) translate(0 -8)" fill="${fill}"/>`;
    return defs + soft(heart(1.04, ring) + heart(1, W) + heart(0.78, ring) + heart(0.72, W) + heart(0.5, ring) + heart(0.44, W)
      + `<path d="M0,-14 C-1,4 1,22 0,44" fill="none" stroke="${bg}" stroke-width="1.6" stroke-linecap="round"/>`);
  }
  if (kind === 'tulip') {
    // stacked pushes, each one a crescent that wraps the one above
    const push = (cy, rx, ry) => `<ellipse cx="0" cy="${cy}" rx="${rx + 1.5}" ry="${ry + 1.5}" fill="${ring}"/><ellipse cx="0" cy="${cy}" rx="${rx}" ry="${ry}" fill="${W}"/>`;
    return defs + soft(push(24, 29, 13) + push(9, 25, 11) + push(-5, 20, 10) + push(-18, 15, 8) + push(-29, 9, 6)
      + `<path d="M0,-36 C-1,-6 1,20 0,44" fill="none" stroke="${bg}" stroke-width="1.6" stroke-linecap="round"/>`);
  }
  if (kind === 'rosetta') {
    // a fern: leaves get smaller towards the top, then a little heart caps it
    const leaves = Array.from({ length: 9 }, (_, i) => {
      const y = 32 - i * 7.6, w = 31 - i * 2.6;
      return `<path d="M${-w},${y - 8} Q0,${y + 9} ${w},${y - 8}" fill="none" stroke="${ring}" stroke-width="7" stroke-linecap="round"/>
        <path d="M${-w},${y - 8} Q0,${y + 9} ${w},${y - 8}" fill="none" stroke="${W}" stroke-width="5" stroke-linecap="round"/>`;
    }).join('');
    return defs + soft(leaves + `<path d="M0,-46 C-7,-46 -9,-40 -5,-37 L0,-33 L5,-37 C9,-40 7,-46 0,-46 Z" fill="${W}"/>`
      + `<path d="M0,-38 C-1,-8 1,18 0,44" fill="none" stroke="${bg}" stroke-width="1.5" stroke-linecap="round"/>`);
  }
  return '';
}

// The coffee seen from straight above, on its saucer, for the latte art step.
function cupTopSVG(recipe) {
  const layers = cupLayers(recipe);
  const kind = recipe.art && artPossible(recipe) ? recipe.art : 'none';
  const crema = mixColours([{ colour: layers[0] ? layers[0].colour : '#4A2A1C', ml: 1 }, { colour: '#E3B98C', ml: 1.7 }]);
  const edge = mixColours([{ colour: crema, ml: 1 }, { colour: '#4A2A1C', ml: 0.7 }]);
  const light = mixColours([{ colour: crema, ml: 1 }, { colour: '#FFF1DC', ml: 0.5 }]);
  // tiny bubbles and speckles in the crema
  const rnd = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
  const speckles = Array.from({ length: 70 }, (_, i) => {
    const a = rnd(i) * Math.PI * 2, d = 40 + rnd(i + 70) * 118;
    return `<circle cx="${(300 + Math.cos(a) * d).toFixed(1)}" cy="${(300 + Math.sin(a) * d).toFixed(1)}" r="${(0.6 + rnd(i + 140) * 1.4).toFixed(2)}" fill="${i % 3 ? edge : '#fff'}" opacity="${i % 3 ? 0.35 : 0.5}"/>`;
  }).join('');
  return `<svg class="stage-svg cup-top" viewBox="0 0 600 600" role="img" aria-label="Your coffee from above${kind !== 'none' ? `, with a ${kind} in the foam` : ''}">
    <style>
      .art-in { transform-box: fill-box; transform-origin: 50% 85%; animation: art-in 1100ms cubic-bezier(.22, 1, .36, 1) both; }
      @keyframes art-in { 0% { opacity: 0; transform: scale(.15) translateY(30px); } 35% { opacity: 1; } 100% { opacity: 1; transform: none; } }
      .art-ripple { transform-box: fill-box; transform-origin: center; animation: art-ripple 1200ms ease-out both; }
      @keyframes art-ripple { 0% { opacity: .7; transform: scale(.2); } 100% { opacity: 0; transform: scale(1); } }
      @media (prefers-reduced-motion: reduce) { .art-in, .art-ripple { animation: none; } }
    </style>
    <defs>
      <radialGradient id="crema-top" cx=".42" cy=".38" r=".72">
        <stop offset="0" stop-color="${light}"/><stop offset=".55" stop-color="${crema}"/><stop offset=".9" stop-color="${edge}"/><stop offset="1" stop-color="${edge}"/>
      </radialGradient>
      <radialGradient id="saucer-top" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#FFFEFB"/><stop offset=".75" stop-color="#F3EADD"/><stop offset="1" stop-color="#D9C9B2"/></radialGradient>
      <radialGradient id="well-top" cx=".5" cy=".5" r=".5"><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></radialGradient>
      <radialGradient id="rim-top" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".85" stop-color="#F4EEE5"/><stop offset="1" stop-color="#D8CBB8"/></radialGradient>
      <radialGradient id="wall-top" cx=".5" cy=".5" r=".5"><stop offset=".86" stop-color="#E9DCC8"/><stop offset="1" stop-color="#FFFFFF"/></radialGradient>
      <filter id="top-shadow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10"/></filter>
      <filter id="top-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
    </defs>
    <!-- saucer -->
    <ellipse cx="306" cy="316" rx="258" ry="254" fill="#3A2218" opacity=".28" filter="url(#top-shadow)"/>
    <circle cx="300" cy="300" r="256" fill="url(#saucer-top)" stroke="#CDBBA2" stroke-width="2"/>
    <circle cx="300" cy="300" r="214" fill="url(#well-top)"/>
    <circle cx="300" cy="300" r="214" fill="none" stroke="#fff" stroke-width="3" opacity=".9"/>
    <!-- handle -->
    <path d="M478,270 C540,262 548,338 478,332" fill="none" stroke="#D8CBB8" stroke-width="26" stroke-linecap="round"/>
    <path d="M478,270 C540,262 548,338 478,332" fill="none" stroke="#FFFDF8" stroke-width="20" stroke-linecap="round"/>
    <path d="M486,274 C528,272 534,300 528,306" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    <!-- cup: rim, inner wall, then the coffee -->
    <circle cx="306" cy="310" r="196" fill="#3A2218" opacity=".25" filter="url(#top-shadow)"/>
    <circle cx="300" cy="300" r="196" fill="url(#rim-top)" stroke="#CDBBA2" stroke-width="1.5"/>
    <circle cx="300" cy="300" r="180" fill="url(#wall-top)"/>
    <circle cx="300" cy="300" r="166" fill="url(#crema-top)"/>
    ${speckles}
    <circle cx="300" cy="300" r="166" fill="none" stroke="${edge}" stroke-width="5" opacity=".55" filter="url(#top-blur)"/>
    ${kind !== 'none' ? `<circle class="art-ripple" data-key="ripple-${kind}" cx="300" cy="300" r="150" fill="none" stroke="#FFF7EA" stroke-width="3"/>` : ''}
    <g transform="translate(300 304) scale(3)">
      <g class="art-in" data-key="art-${kind}">${latteArtSVG(kind, crema)}</g>
    </g>
    <!-- reflections on the coffee and the rim -->
    <path d="M178,236 A140,140 0 0 1 300,160" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="10" stroke-linecap="round" filter="url(#top-blur)"/>
    <path d="M120,290 A182,182 0 0 1 206,142" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
  </svg>`;
}

// A small top-down badge of the latte art, shown beside the cup in the normal view.
function artInsetSVG(recipe, cx, cy, r) {
  if (!(recipe.art && recipe.art !== 'none' && artPossible(recipe))) return '';
  const layers = cupLayers(recipe);
  const crema = mixColours([{ colour: layers[0] ? layers[0].colour : '#4A2A1C', ml: 1 }, { colour: '#E3B98C', ml: 1.7 }]);
  const k = r / 56;
  return `<g aria-hidden="true" transform="translate(${cx} ${cy})">
    <circle r="${r + 8}" fill="#1A0F0A" opacity=".3" transform="translate(2 4)"/>
    <circle r="${r + 8}" fill="#FFFCF6" stroke="#CDBBA2" stroke-width="1.5"/>
    <circle r="${r + 2}" fill="#EFE4D3"/>
    <circle r="${r}" fill="${crema}"/>
    <circle r="${r}" fill="none" stroke="#4A2A1C" stroke-opacity=".35" stroke-width="3"/>
    <g transform="scale(${k})"><g data-key="inset-${recipe.art}">${latteArtSVG(recipe.art, crema)}</g></g>
  </g>`;
}
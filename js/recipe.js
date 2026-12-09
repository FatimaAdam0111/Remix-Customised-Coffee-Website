// Pure functions that read a recipe and work things out about it.
// "Pure" means: same recipe in, same answer out, nothing else changed.
// That makes them easy to test and easy to reuse on the Express server
// (the guide asks for limits to be checked again on the server).


const isCold = (r) => r.serve !== 'hot';
const has = (r, id) => r.toppings.includes(id);
const capTopping = (r) => r.toppings.find((t) => TOPPINGS[t].kind === 'cap') || null;

/* ---------------- Naming (guide page 11) ---------------- */

function drinkName(r) {
  const ice = (name) => (r.serve === 'iced' ? `Iced ${name.toLowerCase()}` : name);
  const blended = r.serve === 'blended';
  const choc = r.syrup === 'chocolate';

  if (r.base === 'matcha') {
    if (r.shots > 0) return 'Dirty matcha';
    if (blended) return 'Matcha frappé';
    if (r.syrup === 'strawberry') return 'Strawberry matcha';
    if (r.milkMl === 0) return 'Matcha shot';
    return r.serve === 'iced' ? 'Iced matcha' : 'Matcha latte';
  }

  if (r.base === 'coldbrew') {
    if (blended) return 'Cold brew frappé';
    if (r.syrup === 'vanilla' && has(r, 'coldfoam')) return 'Vanilla cloud';
    if (r.milkMl > 0) return 'Cold brew with milk';
    return 'Cold brew';
  }

  if (r.base === 'milk') {
    if (blended) {
      if (r.cocoaG > 0 && r.syrup === 'strawberry') return 'Berry cocoa shake';
      if (r.cocoaG > 0) return 'Cocoa shake';
      return r.syrup ? `${SYRUPS[r.syrup].label} shake` : 'Milkshake';
    }
    if (r.cocoaG > 0 || choc) return r.serve === 'iced' ? 'Iced chocolate' : 'Hot chocolate';
    return r.serve === 'hot' ? 'Steamed milk' : 'Iced milk';
  }

  // Espresso family
  if (blended) {
    if (r.syrup === 'caramel') return 'Caramel frappé';
    if (choc) return 'Mocha frappé';
    return 'Coffee frappé';
  }
  const perShot = r.shots ? r.milkMl / r.shots : 0;
  if (r.milkMl === 0 && r.foamMl === 0) {
    if (r.waterMl > 0) return ice('Americano');
    if (r.shots === 1) return 'Espresso';
    if (r.shots === 2) return 'Doppio';
    return 'Triple shot';
  }
  if (r.waterMl > 0) return 'Custom espresso & milk';
  if (choc) return ice('Mocha');
  if (r.foamMl > 0 && Math.abs(r.foamMl - r.milkMl) <= 10 && Math.abs(r.milkMl - r.shots * 30) <= 10) {
    return ice('Cappuccino');
  }
  if (perShot <= 15) return ice('Macchiato');
  if (perShot <= 30) return ice('Cortado');
  if (perShot <= 60) return ice('Flat white');
  if (perShot <= 200) return ice('Latte');
  return 'Custom espresso & milk';
}

/* ---------------- Volume and cup fit (guide page 23) ---------------- */

function volumes(r) {
  const parts = {
    espresso: r.shots * LIMITS.shotMl,
    matcha: r.base === 'matcha' ? LIMITS.matchaWaterMl : 0,
    coldbrew: r.coldBrewMl,
    water: r.waterMl,
    milk: r.milkMl,
    foam: r.foamMl,
    syrup: r.pumps * LIMITS.pumpMl,
    ice: isCold(r) ? LIMITS.iceMl : 0,
    cap: capTopping(r) ? LIMITS.capMl : 0,
  };
  const total = Object.values(parts).reduce((a, b) => a + b, 0);
  return { parts, total, capacity: SIZES[r.size].ml };
}

/* ---------------- Sweetness points (guide page 22) ---------------- */

function sweetness(r) {
  const sweetToppings = r.toppings.filter((t) => TOPPINGS[t].sweet).length;
  let used = r.sugarTsp * 2 + r.pumps + sweetToppings;
  let allowance = SIZES[r.size].points;
  // Short-shot override: a single unblended espresso, no water, ≤15 ml milk.
  const shortShot =
    r.base === 'espresso' && r.shots === 1 && r.serve !== 'blended' && r.waterMl === 0 && r.milkMl <= 15;
  if (shortShot) allowance = 1;
  return { used, allowance, shortShot };
}

/* ---------------- Validation: nudge, warn or stop (guide page 21) ---------------- */
// Returns a list of messages. level is 'tip' | 'warn' | 'stop'.
// Any 'stop' message disables Save. Nothing is ever removed silently.

function checkRecipe(r) {
  const out = [];
  const { total, capacity } = volumes(r);
  const sweet = sweetness(r);
  const size = SIZES[r.size];

  if (total > capacity) {
    out.push({
      level: 'stop',
      id: 'overflow',
      text: `Too full by ${total - capacity} ml. Choose a larger cup or use less milk.`,
    });
  }

  if (sweet.used > sweet.allowance) {
    out.push({
      level: 'stop',
      id: 'sweet-limit',
      text: sweet.shortShot
        ? 'A short espresso takes one sweet thing. Remove a pump, a topping or some sugar.'
        : `This is ${sweet.used} sweet points in a ${size.label.toLowerCase()} cup (limit ${sweet.allowance}). Remove one pump or skip a drizzle.`,
    });
  } else if (sweet.used === sweet.allowance && sweet.used > 0) {
    out.push({ level: 'warn', id: 'sweet-full', text: 'Already on the sweet side. Try half a teaspoon less.' });
  } else if (r.sugarTsp >= 1) {
    out.push({ level: 'warn', id: 'sugar', text: 'Already on the sweet side. Try half a teaspoon less.' });
  }

  if (r.pumps > size.maxPumps) {
    out.push({ level: 'stop', id: 'pumps', text: `A ${size.label.toLowerCase()} cup takes up to ${size.maxPumps} pumps.` });
  }
  if (r.sugarTsp > size.maxSugarTsp) {
    out.push({ level: 'stop', id: 'sugar-max', text: `A ${size.label.toLowerCase()} cup takes up to ${size.maxSugarTsp} tsp sugar.` });
  }

  if (has(r, 'whipped') && has(r, 'coldfoam')) {
    out.push({ level: 'stop', id: 'two-caps', text: 'Choose whipped cream or cold foam, not both.' });
  }
  if (has(r, 'coldfoam') && r.serve === 'hot') {
    out.push({ level: 'stop', id: 'hot-foam', text: 'Cold foam needs an iced or blended drink. Switch to iced, or remove the foam.' });
  }
  if (r.base === 'coldbrew' && r.serve === 'hot') {
    out.push({ level: 'stop', id: 'hot-coldbrew', text: 'Keep cold brew cold. Switch to iced or blended.' });
  }
  if (r.toppings.length > LIMITS.maxToppings) {
    out.push({ level: 'stop', id: 'toppings', text: `Up to ${LIMITS.maxToppings} toppings. Remove one to save.` });
  }

  if (r.shots === 3) {
    out.push({ level: 'tip', id: 'third-shot', text: 'A third shot makes this very strong. Caffeine varies by preparation.' });
  }
  if (r.base === 'matcha' && r.shots > 0) {
    out.push({ level: 'tip', id: 'dirty', text: 'Espresso and matcha together. Another shot may hide the tea.' });
  }
  if (r.base === 'matcha' && (r.syrup === 'chocolate' || has(r, 'chocDrizzle'))) {
    out.push({ level: 'tip', id: 'matcha-choc', text: 'Chocolate can cover the matcha. Try one pump first.' });
  }
  if (r.syrup === 'caramel' && has(r, 'caramelDrizzle') && r.pumps > 1) {
    out.push({ level: 'tip', id: 'double-caramel', text: 'Caramel is already in the cup and on top. Skip extra sugar first.' });
  }
  return out;
}

const canSave = (r) => !checkRecipe(r).some((m) => m.level === 'stop');

/* ---------------- Allergens (shown near ingredients and at review) ---------------- */

function allergens(r) {
  const set = new Set();
  if (r.milk) {
    (MILKS[r.milk].allergens || ['milk']).forEach((a) => set.add(a));
  }
  if (r.syrup) (SYRUPS[r.syrup].allergens || []).forEach((a) => set.add(a));
  r.toppings.forEach((t) => (TOPPINGS[t].allergens || []).forEach((a) => set.add(a)));
  return [...set];
}

/* ---------------- Colour mixing for the cup ---------------- */

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex([r, g, b]) {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
}

// Weighted average of colours, weighted by ml. Used for blended drinks,
// where everything ends up as one colour.
function mixColours(entries) {
  const total = entries.reduce((a, e) => a + e.ml, 0);
  if (!total) return '#F6EBDD';
  const sum = [0, 0, 0];
  entries.forEach(({ colour, ml }) => {
    hexToRgb(colour).forEach((v, i) => (sum[i] += v * ml));
  });
  return rgbToHex(sum.map((v) => v / total));
}

// Turns a recipe into the stacked layers the Cup draws, bottom first.
// Each layer: { id, label, ml, colour }.
function cupLayers(r) {
  const { parts } = volumes(r);
  const milkColour = r.milk ? MILKS[r.milk].colour : '#FBF4E8';
  const syrupColour = r.syrup ? SYRUPS[r.syrup].colour : null;
  // How far the syrup colours the drink: one pump is a hint, three is clear.
  const syrupShare = syrupColour ? Math.min(0.5, 0.16 + 0.12 * (Math.max(1, r.pumps) - 1)) : 0;
  const withSyrup = (colour) =>
    syrupColour ? mixColours([{ colour, ml: 1 - syrupShare }, { colour: syrupColour, ml: syrupShare }]) : colour;
  const milk = {
    ml: parts.milk,
    colour: r.cocoaG ? mixColours([{ colour: milkColour, ml: 3 }, { colour: '#6B3A26', ml: 1 }]) : milkColour,
  };
  // "Shots" are the strong-tasting parts. weight = how strongly each one tints
  // the milk (matcha powder is very pigmented, and more grams = greener).
  const shots = [
    { id: 'matcha', label: 'Matcha', ml: parts.matcha, colour: BASES.matcha.colour, tint: '#8FBC3C', weight: 4 * (r.matchaG / 2) },
    { id: 'coldbrew', label: 'Cold brew', ml: parts.coldbrew, colour: BASES.coldbrew.colour, tint: '#8A5230', weight: 1.6 },
    { id: 'espresso', label: 'Espresso', ml: parts.espresso, colour: BASES.espresso.colour, tint: '#94572C', weight: 2.2 },
  ].filter((s) => s.ml > 0);
  const tint = (base, amount) =>
    mixColours([base, ...shots.map((s) => ({ colour: s.tint, ml: s.ml * s.weight * amount }))]);

  if (r.serve === 'blended') {
    const colour = tint(
      { ml: milk.ml + parts.water + parts.syrup, colour: syrupColour ? mixColours([milk, { ml: parts.syrup * 3, colour: syrupColour }]) : milk.colour },
      1,
    );
    const ml = shots.reduce((a, s) => a + s.ml, 0) + milk.ml + parts.water + parts.syrup + parts.foam;
    return [{ id: 'blend', label: 'Blended', ml, colour: withSyrup(colour), texture: 'frost' }];
  }

  const layers = [];
  const push = (id, label, ml, colour) => ml > 0 && layers.push({ id, label, ml: Math.round(ml), colour });

  if (isCold(r)) {
    // Iced: syrup sinks to the bottom, milk sits in the middle, and the
    // coffee or tea floats on top and swirls down into the milk.
    push('syrup', 'Syrup', parts.syrup, syrupColour);
    push('water', 'Water', parts.water, '#D9E8EC');
    if (milk.ml > 0 && shots.length) {
      push('milk', 'Milk', milk.ml * 0.55, withSyrup(milk.colour));
      push('swirl', 'Swirl', milk.ml * 0.45 + shots.reduce((a, s) => a + s.ml / 2, 0), withSyrup(tint({ ml: milk.ml * 0.45, colour: milk.colour }, 0.5)));
      shots.forEach((s) => push(s.id, s.label, s.ml / 2, withSyrup(s.colour)));
    } else {
      push('milk', 'Milk', milk.ml, withSyrup(milk.colour));
      shots.forEach((s) => push(s.id, s.label, s.ml, withSyrup(s.colour)));
    }
  } else {
    // Hot: the shot goes in first (with the syrup stirred in), then the
    // milk is poured over and picks up some of its colour.
    shots.forEach((s) =>
      push(s.id, s.label, s.ml + (parts.syrup / shots.length), withSyrup(s.colour)),
    );
    if (!shots.length) push('syrup', 'Syrup', parts.syrup, syrupColour);
    push('water', 'Water', parts.water, '#5E3A28');
    push('milk', 'Milk', milk.ml, withSyrup(tint(milk, 0.35)));
  }
  push('foam', 'Foam', parts.foam, '#FFF8EC');
  return layers;
}

/* ---------------- One-line summary, in the guide's menu format ---------------- */

function summarise(r) {
  const bits = [SIZES[r.size].label, r.serve[0].toUpperCase() + r.serve.slice(1)];
  const liquids = [];
  if (r.shots) liquids.push(`${r.shots * 30} ml espresso`);
  if (r.base === 'matcha') liquids.push(`${r.matchaG} g matcha`);
  if (r.coldBrewMl) liquids.push(`${r.coldBrewMl} ml cold brew`);
  if (r.cocoaG) liquids.push(`${r.cocoaG} g cocoa`);
  if (r.waterMl) liquids.push(`${r.waterMl} ml water`);
  if (r.milkMl) liquids.push(`${r.milkMl} ml milk`);
  if (r.foamMl) liquids.push(`${r.foamMl} ml foam`);
  if (liquids.length) bits.push(liquids.join(' + '));
  if (r.milk && r.milkMl) bits.push(`${MILKS[r.milk].label} milk`);
  if (r.syrup && r.pumps) bits.push(`${r.pumps} pump${r.pumps > 1 ? 's' : ''} ${SYRUPS[r.syrup].label.toLowerCase()}`);
  if (r.sugarTsp) bits.push(`${r.sugarTsp} tsp sugar`);
  r.toppings.forEach((t) => bits.push(TOPPINGS[t].label));
  return bits.join(' · ');
}

/* ---------------- Price of a custom drink ---------------- */


function priceOf(r) {
  let total = BASE_PRICE[r.base] + SIZE_PRICE[r.size];
  const freeShots = r.base === 'espresso' ? 1 : 0;
  total += Math.max(0, r.shots - freeShots) * EXTRA_PRICE.shot;
  if (r.milk && r.milk !== 'whole' && r.milkMl > 0) total += EXTRA_PRICE.altMilk;
  if (r.syrup) total += EXTRA_PRICE.syrup + Math.max(0, r.pumps - 2) * EXTRA_PRICE.extraPump;
  r.toppings.forEach((t) => (total += EXTRA_PRICE[t] || 0));
  return total;
}
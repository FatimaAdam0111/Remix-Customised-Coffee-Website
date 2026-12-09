// The Customise page (mix.html): the machine and your cup on the left, the
// five steps on the right. All the page's state lives in the object `state`.
// After every change we call render(), which redraws the parts that changed.

const STEPS = [
  { id: 'size', label: 'Size' },
  { id: 'base', label: 'Base' },
  { id: 'shots', label: 'Shots' },
  { id: 'milk', label: 'Milk' },
  { id: 'syrup', label: 'Syrups' },
  { id: 'toppings', label: 'Toppings' },
  { id: 'art', label: 'Latte art' },
  { id: 'summary', label: 'Summary' },
];
const EMPTY_CUP = { ...emptyRecipe('milk'), milk: null, milkMl: 0, serve: 'iced' };
const FOAM = [
  { ml: 0, label: 'None' },
  { ml: 5, label: 'Light' },
  { ml: 30, label: 'Medium' },
  { ml: 60, label: 'Airy' },
];
const MAX_HISTORY = 50;
const TOO_FULL = 'No room left in this cup. Choose a larger size first.';
const TOO_SWEET = 'That passes the sweetness limit. Remove a pump or a sweet topping first.';
const TITLE = { tip: 'Pro tip', warn: 'Heads up', stop: 'Hold up' };

/* ---------------- State ---------------- */
// A draft survives switching pages, so nothing is lost on the way to log in.
// a drink from a shared link, or one sent from the menu or the library
const handoff = takeSharedDrink() || takeHandoff();
// Opening Customise from the menu starts fresh at step 1. The draft is only
// kept for the trip to the log-in page and back.
const keepDraft = sessionStorage.getItem('remix.keep-draft') === '1';
sessionStorage.removeItem('remix.keep-draft');
const draft = keepDraft ? read('remix.draft', null) : null;
const startRecipe = handoff?.recipe || draft?.recipe || null;

const state = {
  // The drink plus an undo history. The history is a STACK (last in,
  // first out): every change pushes the previous recipe on top, and Undo
  // pops the most recent one off. Rewind goes back to where you started.
  origin: startRecipe || emptyRecipe(),
  recipe: startRecipe || emptyRecipe(),
  past: [],
  started: true,
  presetName: handoff?.presetName ?? draft?.presetName ?? null,
  step: handoff?.recipe ? 'size' : STEPS.some((x) => x.id === draft?.step) ? draft.step : 'size',
  mixName: handoff?.mixName || '',
  saving: false,
  saved: null,
  lid: false,
  added: false,
  notice: '',
};

// Change one or more fields of the drink, e.g. update({ shots: 2 }).
function update(patch) {
  if (typeof patch === 'function') patch = patch(state.recipe);
  state.past = [...state.past.slice(-MAX_HISTORY + 1), state.recipe]; // push
  state.recipe = { ...state.recipe, ...patch };
  // latte art only works on a hot drink with milk
  if (state.recipe.art && state.recipe.art !== 'none' && !artPossible(state.recipe)) state.recipe.art = 'none';
  state.saved = null; // any change means the saved copy is out of date
  render();
}
function undo() {
  if (!state.past.length) return;
  state.recipe = state.past[state.past.length - 1]; // the top of the stack...
  state.past = state.past.slice(0, -1); // ...is popped off
  state.saved = null;
  render();
}
function rewind() {
  state.past = [...state.past, state.recipe];
  state.recipe = state.origin;
  state.saved = null;
  render();
}
// Start again from a new base or house recipe (clears the history).
function begin(recipe, label) {
  sound.tap();
  state.origin = recipe;
  state.recipe = recipe;
  state.past = [];
  state.started = true;
  state.presetName = label;
  state.saved = null;
  state.step = 'style';
  render();
}

// Choosing a base keeps your size and hot/iced choice, and starts the rest fresh.
function setBase(id) {
  if (state.recipe.base === id) return;
  sound.tap();
  const old = state.recipe;
  update({ ...emptyRecipe(id), size: old.size, serve: id === 'coldbrew' ? 'iced' : old.serve });
}
function restart() {
  state.origin = emptyRecipe();
  state.recipe = emptyRecipe();
  state.past = [];
  state.presetName = null;
  state.mixName = '';
  state.saved = null;
  state.added = false;
  state.step = 'size';
  render();
  window.scrollTo({ top: 0 });
}

/* ---------------- Checks ---------------- */
const capacityNow = () => volumes(state.recipe).capacity;
const fits = (patch) => volumes({ ...state.recipe, ...patch }).total <= capacityNow();
const sweetFits = (patch) => {
  const s = sweetness({ ...state.recipe, ...patch });
  return s.used <= s.allowance;
};

function toppingBlocked(id) {
  const r = state.recipe;
  const t = TOPPINGS[id];
  if (r.toppings.length >= LIMITS.maxToppings) return 'Up to three. Remove one first.';
  if (id === 'coldfoam' && r.serve === 'hot') return 'Needs an iced or blended drink.';
  if (id === 'whipped' && r.toppings.includes('coldfoam')) return 'Pick cream or cold foam.';
  if (id === 'coldfoam' && r.toppings.includes('whipped')) return 'Pick cream or cold foam.';
  if (t.kind === 'cap' && !fits({ toppings: [...r.toppings, id] })) return 'No room. Size up first.';
  if (t.sweet && !sweetFits({ toppings: [...r.toppings, id] })) return 'Too sweet. Remove a pump first.';
  return '';
}

// Sweetness in plain words for the review list. The points stay behind the scenes.
function sweetWords({ used, allowance }) {
  if (used === 0) return 'Not sweetened';
  if (used > allowance) return 'Too sweet for this size';
  if (used === allowance) return 'Sweet';
  return 'Lightly sweet';
}

/* ---------------- Small pieces of HTML ---------------- */
// A − value + control. Buttons, not a drag slider, so it works without swiping.
// `field` names what it changes; the click handler reads data-field and data-value.
function stepper({ label, value, unit = '', step = 1, min = 0, max = Infinity, field, blockedReason = '', hint = '' }) {
  const atMax = value + step > max;
  return `<div class="stepper">
    <div class="stepper-text">
      <span class="stepper-label">${label}</span>
      ${hint ? `<span class="stepper-hint">${hint}</span>` : ''}
    </div>
    <div class="stepper-controls" role="group" aria-label="${label}">
      <button type="button" class="stepper-btn" data-field="${field}" data-value="${value - step}" ${value - step < min ? 'disabled' : ''} aria-label="Less ${label.toLowerCase()}">−</button>
      <output class="stepper-value" aria-live="polite">${value}${unit ? `<small> ${unit}</small>` : ''}</output>
      <button type="button" class="stepper-btn" data-field="${field}" data-value="${value + step}" ${atMax ? 'disabled' : ''} aria-label="More ${label.toLowerCase()}">+</button>
    </div>
    ${atMax && blockedReason ? `<span class="stepper-blocked">${blockedReason}</span>` : ''}
  </div>`;
}

const chip = (label, pressed, attrs = '') => `<button type="button" class="chip" aria-pressed="${pressed}" ${attrs}>${label}</button>`;

// Syrups as a shelf of glass pump bottles.
function bottle(colour, label, tilt) {
  const short = label.replace(' choc.', '').replace('.', '');
  const fit = short.length > 6 ? 'textLength="36" lengthAdjust="spacingAndGlyphs"' : '';
  const id = `b${short.replace(/\W/g, '')}`;
  const deep = mixColours([{ colour, ml: 1 }, { colour: '#2A1209', ml: 0.35 }]);
  return `<svg viewBox="0 0 80 150" class="bottle-svg" aria-hidden="true" style="transform: rotate(${tilt}deg)">
    <defs>
      <linearGradient id="${id}-glass" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".2" stop-color="#fff" stop-opacity=".1"/>
        <stop offset=".85" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".4"/>
      </linearGradient>
      <linearGradient id="${id}-syrup" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${deep}"/><stop offset=".3" stop-color="${colour}"/><stop offset=".7" stop-color="${colour}"/><stop offset="1" stop-color="${deep}"/>
      </linearGradient>
      <linearGradient id="${id}-steel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#8F8479"/><stop offset=".35" stop-color="#FBF8F3"/><stop offset=".7" stop-color="#C9BFB4"/><stop offset="1" stop-color="#857A70"/>
      </linearGradient>
    </defs>
    <ellipse cx="40" cy="145" rx="24" ry="3.5" fill="#39261D" opacity=".18"/>
    <g class="pump">
      <path d="M38,7 H63 Q67,7 67,11 V15 H38 Z" fill="#2A1B14"/>
      <rect x="32" y="12" width="16" height="13" rx="3.5" fill="#2A1B14"/>
      <rect x="34" y="13" width="4" height="10" rx="2" fill="#fff" opacity=".18"/>
      <rect x="37" y="25" width="6" height="15" fill="url(#${id}-steel)"/>
    </g>
    <rect x="28" y="37" width="24" height="11" rx="3" fill="#2A1B14"/>
    <path d="M30,48 Q30,56 20,62 Q14,66 14,76 V136 Q14,144 22,144 H58 Q66,144 66,136 V76 Q66,66 60,62 Q50,56 50,48 Z" fill="#FFFDF8" fill-opacity=".4" stroke="#39261D" stroke-opacity=".55" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M17,70 Q40,67 63,70 V136 Q63,141 58,141 H22 Q17,141 17,136 Z" fill="url(#${id}-syrup)"/>
    <ellipse cx="40" cy="70" rx="23" ry="2.6" fill="#fff" opacity=".35"/>
    <rect x="20" y="98" width="40" height="24" rx="3" fill="#FBF5EA"/>
    <rect x="20" y="98" width="40" height="6" rx="2" fill="#4B2C20"/>
    <text x="40" y="103" text-anchor="middle" class="bottle-brand">REMIX</text>
    <text x="40" y="116" text-anchor="middle" class="bottle-label" ${fit}>${short}</text>
    <path d="M30,48 Q30,56 20,62 Q14,66 14,76 V136 Q14,144 22,144 H58 Q66,144 66,136 V76 Q66,66 60,62 Q50,56 50,48 Z" fill="url(#${id}-glass)"/>
    <path d="M21,72 Q19,100 21,134" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".85"/>
    <path d="M60,76 V132" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".5"/>
  </svg>`;
}

// A small glass of coffee for each cup size: the bigger the size, the taller and wider the glass.
function sizeCupSVG(id) {
  const k = { small: 0.74, medium: 0.87, large: 1 }[id] || 1;
  const top = 80 - 74 * k, hwTop = 26 * k + 4, hwBot = 18 * k + 3;
  const path = `M${30 - hwTop},${top} L${30 - hwBot},74 Q${30 - hwBot},78 ${30 - hwBot + 4},78 H${30 + hwBot - 4} Q${30 + hwBot},78 ${30 + hwBot},74 L${30 + hwTop},${top} Z`;
  const fill = top + (78 - top) * 0.22;
  const mid = top + (78 - top) * 0.55;
  return `<svg viewBox="0 0 60 84" aria-hidden="true">
    <defs>
      <clipPath id="sz-${id}"><path d="${path}"/></clipPath>
      <linearGradient id="sz-shade-${id}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/>
      </linearGradient>
    </defs>
    <ellipse cx="30" cy="80" rx="${hwBot + 6}" ry="2.6" fill="#39261D" opacity=".18"/>
    <path d="${path}" fill="#fff" fill-opacity=".55"/>
    <g clip-path="url(#sz-${id})">
      <rect x="0" y="${fill}" width="60" height="84" fill="#D9B48A"/>
      <rect x="0" y="${mid}" width="60" height="84" fill="#A86E43"/>
      <rect x="0" y="${78 - (78 - top) * 0.18}" width="60" height="84" fill="#5A3422"/>
      <rect x="0" y="${fill}" width="60" height="4" fill="#F7EBDA"/>
      <rect x="0" y="0" width="60" height="84" fill="url(#sz-shade-${id})"/>
    </g>
    <path d="${path}" fill="none" stroke="#4B2C20" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M${30 - hwTop + 4},${top + 5} L${30 - hwBot + 4},70" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/>
    <ellipse cx="30" cy="${top}" rx="${hwTop}" ry="2" fill="none" stroke="#4B2C20" stroke-width="1.2"/>
  </svg>`;
}

// A latte-art choice: the cup seen from above with the pattern in the foam.
function artTileSVG(id) {
  return `<svg viewBox="-60 -60 120 120" width="64" height="64" aria-hidden="true">
    <circle r="57" fill="#FFFDF8" stroke="#CDBBA2" stroke-width="1.5"/>
    <circle r="50" fill="#EFE4D3"/>
    <circle r="46" fill="#B98559"/>
    <circle r="46" fill="none" stroke="#5A3422" stroke-opacity=".45" stroke-width="3"/>
    <g transform="scale(.86)">${latteArtSVG(id, '#B98559')}</g>
    <path d="M-40,-14 A42,42 0 0 1 -14,-40" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

/* ---------------- The seven step panels ---------------- */
function sizePanel() {
  const r = state.recipe;
  return `<h2>Choose your size.</h2>
    <p class="lede">Pick the cup first. Everything else has to fit inside it.</p>
    <div class="size-grid">
      ${Object.entries(SIZES).map(([id, sz]) => `
        <button type="button" class="size-card ${r.size === id ? 'is-on' : ''}" aria-pressed="${r.size === id}" data-set="size" data-to="${id}">
          <span class="size-cup size-${id} has-art" aria-hidden="true">${sizeCupSVG(id)}</span>
          <span class="size-name">${sz.label}</span>
          <span class="size-ml">${sz.ml} ml</span>
        </button>`).join('')}
    </div>`;
}

function basePanel() {
  const r = state.recipe;
  return `<h2>Pick a base.</h2>
    <p class="lede">What is your drink built on?</p>
    <div class="base-grid">
      ${Object.entries(BASES).map(([id, b]) => `
        <button type="button" class="base-card ${r.base === id ? 'is-on' : ''}" aria-pressed="${r.base === id}" data-base="${id}">
          <img src="images/bases/${id}.jpg" alt="">
          <span class="base-card-name">${b.label}</span>
          <span class="base-card-note">${b.note}</span>
        </button>`).join('')}
    </div>
    <fieldset class="field"><legend>Hot, iced or blended</legend><div class="segmented">
      ${Object.entries(SERVES).map(([id, sv]) => {
        const blocked = id === 'hot' && r.base === 'coldbrew';
        return chip(sv.label, r.serve === id, `data-set="serve" data-to="${id}" ${blocked ? 'disabled' : ''}`);
      }).join('')}
    </div></fieldset>`;
}

function shotsPanel() {
  const r = state.recipe;
  let html = '';
  if (r.base === 'espresso') {
    html = `<h2>How many shots?</h2><p class="lede">Each shot is 30 ml of espresso.</p>`;
    html += stepper({
      label: 'Espresso shots', hint: '30 ml each', field: 'shots',
      value: r.shots, min: 1, max: fits({ shots: r.shots + 1 }) ? LIMITS.maxShots : r.shots,
      blockedReason: !fits({ shots: r.shots + 1 }) ? TOO_FULL : r.shots >= 3 ? 'Three shots is the limit.' : '',
    });
    if (r.serve !== 'blended') {
      html += stepper({ label: 'Water', unit: 'ml', hint: 'Makes an Americano', field: 'waterMl', value: r.waterMl, step: 30, min: 0, max: fits({ waterMl: r.waterMl + 30 }) ? 300 : r.waterMl, blockedReason: TOO_FULL });
    }
  } else if (r.base === 'matcha') {
    html = `<h2>How strong?</h2><p class="lede">Set the matcha, and add espresso shots if you like.</p>`;
    html += stepper({ label: 'Matcha', unit: 'g', hint: 'Whisked with 30 ml water', field: 'matchaG', value: r.matchaG, step: 0.5, min: LIMITS.matchaMin, max: LIMITS.matchaMax });
    html += stepper({
      label: 'Extra espresso shots', hint: '30 ml each', field: 'shots',
      value: r.shots, min: 0, max: fits({ shots: r.shots + 1 }) ? LIMITS.maxShots : r.shots,
      blockedReason: !fits({ shots: r.shots + 1 }) ? TOO_FULL : r.shots >= 3 ? 'Three shots is the limit.' : '',
    });
  } else if (r.base === 'coldbrew') {
    html = `<h2>How much cold brew?</h2><p class="lede">Steeped slowly, poured over ice.</p>`;
    html += stepper({ label: 'Cold brew', unit: 'ml', field: 'coldBrewMl', value: r.coldBrewMl, step: 30, min: 90, max: fits({ coldBrewMl: r.coldBrewMl + 30 }) ? 300 : r.coldBrewMl, blockedReason: TOO_FULL });
  } else {
    html = `<h2>Add cocoa?</h2><p class="lede">A milk base has no shots. Add cocoa if you want it chocolatey.</p>
      <fieldset class="field"><legend>Cocoa</legend><div class="segmented">
        ${chip('None', !r.cocoaG, 'data-set="cocoaG" data-to="0"')}${chip('8 g cocoa', r.cocoaG > 0, 'data-set="cocoaG" data-to="8"')}
      </div></fieldset>`;
  }
  return html;
}

function milkPanel() {
  const r = state.recipe;
  let html = `<h2>Choose your milk.</h2>
    <p class="lede">Pick a type, then how much. The drink’s name changes as you pour.</p>
    <fieldset class="field"><legend>Milk type</legend><div class="segmented">
      ${r.base !== 'milk' ? chip('None', !r.milk, 'data-milk=""') : ''}
      ${Object.entries(MILKS).map(([id, m]) => chip(`${m.label}${id !== 'whole' ? '<small> +Rs 100</small>' : ''}`, r.milk === id, `data-milk="${id}"`)).join('')}
    </div></fieldset>`;
  if (r.milk) {
    html += stepper({ label: 'Milk', unit: 'ml', field: 'milkMl', value: r.milkMl, step: 15, min: r.base === 'milk' ? 60 : 15, max: fits({ milkMl: r.milkMl + 15 }) ? 400 : r.milkMl, blockedReason: TOO_FULL });
  }
  if (r.base === 'espresso' && r.serve !== 'blended') {
    html += `<fieldset class="field"><legend>Foam</legend><div class="segmented">
      ${FOAM.map((f) => chip(f.label, r.foamMl === f.ml, `data-set="foamMl" data-to="${f.ml}" ${f.ml > r.foamMl && !fits({ foamMl: f.ml }) ? 'disabled' : ''}`)).join('')}
    </div></fieldset>`;
  }
  return html;
}

function syrupPanel() {
  const r = state.recipe;
  const size = SIZES[r.size];
  return `<h2>Pick a syrup.</h2>
    <p class="lede">One flavour per drink.</p>
    <ul class="syrup-shelf">
      ${Object.entries(SYRUPS).map(([id, s], i) => `
        <li><button type="button" class="bottle ${r.syrup === id ? 'is-on' : ''}" aria-pressed="${r.syrup === id}" data-syrup="${id}" title="${s.note}">
          ${bottle(s.colour, s.label, (i % 2 ? 1 : -1) * 1.5)}
          <span class="bottle-name">${s.label}</span>
          <span class="bottle-price">+${formatPrice(EXTRA_PRICE.syrup)}</span>
        </button></li>`).join('')}
    </ul>
    ${r.syrup ? stepper({
      label: `${SYRUPS[r.syrup].label} pumps`, hint: '10 ml each · 2 included, then +Rs 40', field: 'pumps', value: r.pumps, min: 1,
      max: !fits({ pumps: r.pumps + 1 }) || !sweetFits({ pumps: r.pumps + 1 }) ? r.pumps : size.maxPumps,
      blockedReason: r.pumps >= size.maxPumps ? `A ${size.label.toLowerCase()} cup takes up to ${size.maxPumps} pumps.` : !fits({ pumps: r.pumps + 1 }) ? TOO_FULL : TOO_SWEET,
    }) : ''}
    ${stepper({
      label: 'Sugar', unit: 'tsp', field: 'sugarTsp', value: r.sugarTsp, step: 0.5, min: 0,
      max: sweetFits({ sugarTsp: r.sugarTsp + 0.5 }) ? size.maxSugarTsp : r.sugarTsp,
      blockedReason: r.sugarTsp >= size.maxSugarTsp ? `A ${size.label.toLowerCase()} cup takes up to ${size.maxSugarTsp} tsp.` : TOO_SWEET,
    })}`;
}

function toppingsPanel() {
  const r = state.recipe;
  return `<div class="panel-head">
      <h2>Add toppings.</h2>
      <span class="count-pill">${r.toppings.length} of ${LIMITS.maxToppings}</span>
    </div>
    ${r.toppings.length >= LIMITS.maxToppings ? '<p class="topping-limit">That’s three. Take one off to add another.</p>' : ''}
    <ul class="topping-tray">
      ${Object.entries(TOPPINGS).map(([id, t]) => {
        const on = r.toppings.includes(id);
        const reason = on ? '' : toppingBlocked(id);
        return `<li><button type="button" class="topping ${on ? 'is-on' : ''}" aria-pressed="${on}" aria-disabled="${Boolean(reason)}" data-topping="${id}">
          <span class="topping-bowl"><img src="images/ingredients/${id}.jpg" alt="" loading="lazy"></span>
          <span class="topping-name">${t.label}</span>
          <span class="topping-price">+${formatPrice(EXTRA_PRICE[id] || 0)}</span>
          ${reason && !reason.startsWith('Up to') ? `<span class="topping-why">${reason}</span>` : ''}
        </button></li>`;
      }).join('')}
    </ul>`;
}

function artPanel() {
  const r = state.recipe;
  const ok = artPossible(r);
  const cur = r.art || 'none';
  const tile = (id) => `<button type="button" class="size-card ${cur === id ? 'is-on' : ''}" aria-pressed="${cur === id}" data-set="art" data-to="${id}" ${ok ? '' : 'disabled style="opacity:.45;cursor:not-allowed"'}>
      ${artTileSVG(id)}
      <span class="size-name">${ART_LABELS[id]}</span>
    </button>`;
  return `<h2>Choose your latte art.</h2>
    <p class="lede">A top-down look at your coffee. Pick a pattern and watch it pour in.</p>
    <div class="size-grid" style="grid-template-columns: repeat(2, 1fr)">${['none', 'heart', 'tulip', 'rosetta'].map(tile).join('')}</div>
    ${ok ? '<p class="hint">You will see it on the cup on the next step.</p>' : `<p class="hint">Latte art needs a hot drink with milk.</p>
      <div class="review-actions"><button type="button" class="btn btn-ghost btn-small" data-step="base">Choose Hot</button><button type="button" class="btn btn-ghost btn-small" data-step="milk">Add milk</button></div>`}`;
}

function summaryPanel(messages) {
  const r = state.recipe;
  const size = SIZES[r.size];
  const name = drinkName(r);
  const price = priceOf(r);
  const flags = allergens(r);
  const user = session.user;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const quantity = r.base === 'espresso' ? `${plural(r.shots, 'shot')}${r.waterMl ? `, ${r.waterMl} ml water` : ''}`
    : r.base === 'matcha' ? `${r.matchaG} g matcha${r.shots ? `, ${plural(r.shots, 'shot')}` : ''}`
    : r.base === 'coldbrew' ? `${r.coldBrewMl} ml cold brew`
    : r.cocoaG ? `${r.cocoaG} g cocoa` : 'No cocoa';
  const foam = FOAM.find((f) => f.ml === r.foamMl);
  const rows = [
    ['Drink', name],
    ['Size', `${size.label}, ${size.ml} ml`],
    ['Base', `${BASES[r.base].label}, ${SERVES[r.serve].label.toLowerCase()}`],
    ['Shots & quantity', quantity],
    ['Milk', r.milk ? `${MILKS[r.milk].label}, ${r.milkMl} ml` : 'None'],
    ...(r.base === 'espresso' && r.serve !== 'blended' ? [['Foam', foam ? foam.label : `${r.foamMl} ml`]] : []),
    ['Syrup', r.syrup ? `${SYRUPS[r.syrup].label}, ${plural(r.pumps, 'pump')}` : 'None'],
    ...(r.sugarTsp ? [['Sugar', `${r.sugarTsp} tsp`]] : []),
    ['Toppings', r.toppings.length ? r.toppings.map((t) => TOPPINGS[t].label).join(', ') : 'None'],
    ...(artPossible(r) ? [['Latte art', ART_LABELS[r.art || 'none']]] : []),
  ];
  return `<h2>Your coffee is ready.</h2>
    <p class="lede">Check the cup, then save it or add it to your cart.</p>
    <ul class="sum">
      ${rows.map(([k, v]) => `<li><span>${k}</span><span>${v}</span></li>`).join('')}
      <li class="tot"><span>Total</span><span>${formatPrice(price)}</span></li>
    </ul>
    <p class="sum-allergens"><strong>Allergens:</strong> ${flags.length ? `${flags.join(', ')}. Check labels and shared equipment.` : 'none flagged. Check labels and shared equipment.'}</p>
    ${messages.length === 0 ? '' : '<p class="sum-fix">Fix the notes above before you order.</p>'}
    <form class="save-form">
      ${state.saved
        ? `<p class="saved-title">Saved! “${esc(state.saved.name)}” is in <a href="saved.html">My creations</a>.</p>`
        : `<label class="sum-label" for="mix-name">Name your creation</label>
          <div class="save-row">
            <label class="text-field"><span class="sr-only">Name your creation</span>
              <input id="mix-name" name="mixName" value="${esc(state.mixName)}" placeholder="e.g. ${name}" maxlength="40">
            </label>
            <button class="btn btn-ghost" ${!canSave(r) || state.saving ? 'disabled' : ''}>${state.saving ? 'Saving…' : user ? 'Save' : 'Log in to save'}</button>
          </div>`}
    </form>
    <div class="review-actions">
      <button type="button" class="btn btn-lime" data-action="add" ${!canSave(r) || state.lid ? 'disabled' : ''}>Add to cart · ${formatPrice(price)}</button>
      <button type="button" class="btn btn-ghost" data-action="restart">Start over</button>
    </div>
    ${state.added ? '<p class="added-note">In your cart. <a href="checkout.html">Check out</a> or keep remixing.</p>' : ''}`;
}

/* ---------------- Drawing the page ---------------- */
const machine = createMachine(document.querySelector('.stage-art'));

function render() {
  const r = state.recipe;
  const { started, step } = state;
  const name = drinkName(r);
  const { total, capacity } = volumes(r);
  const messages = started ? checkRecipe(r) : [];

  if (started) write('remix.draft', { recipe: r, presetName: state.presetName, step });

  // left: name, price, machine, cup meter and tools
  morph(document.getElementById('stage-head'), `<div>
      <p class="eyebrow">${state.presetName ? `Remix of ${esc(state.presetName)}` : started ? 'Your own mix' : 'Mix studio'}</p>
      <h1 class="stage-name" aria-live="polite">${started ? name : 'Remix your ritual.'}</h1>
    </div>
    ${started ? `<p class="stage-price" aria-live="polite">${formatPrice(priceOf(r))}</p>` : ''}`);

  // the lid (and straw) close the cup on the last step, like at a café counter
  machine.show(started ? r : EMPTY_CUP, { lid: state.lid || step === 'summary', empty: !started, view: step === 'art' ? 'top' : 'side' });

  const over = total > capacity;
  morph(document.getElementById('stage-foot'), `
    ${started ? `<div class="meters"><div class="meter ${over ? 'meter-over' : ''}">
      <div class="meter-top"><span>Cup</span><span>${total} / ${capacity} ml</span></div>
      <div class="meter-track" role="meter" aria-label="Cup" aria-valuemin="0" aria-valuemax="${capacity}" aria-valuenow="${total}">
        <div class="meter-fill" style="width: ${Math.min(100, (total / capacity) * 100)}%"></div>
      </div>
      <span class="meter-text">${over ? `${total - capacity} ml too full` : `${capacity - total} ml of room`}</span>
    </div></div>` : ''}
    <div class="stage-tools">
      <button type="button" class="tool-btn" data-action="sound" aria-pressed="${sound.on}">${sound.on ? 'Sound on' : 'Sound off'}</button>
      ${started ? `
        <button type="button" class="tool-btn" data-action="undo" ${state.past.length ? '' : 'disabled'}>Undo</button>
        <button type="button" class="tool-btn" data-action="rewind" title="${state.presetName ? `Back to ${esc(state.presetName)}` : 'Back to the start'}">Rewind</button>` : ''}
    </div>`);
  document.getElementById('notice').textContent = state.notice;

  // right: progress, messages, the current step, Back and Next
  const index = STEPS.findIndex((x) => x.id === step);
  const prev = STEPS[index - 1];
  const next = STEPS[index + 1];
  const panel = { size: sizePanel, base: basePanel, shots: shotsPanel, milk: milkPanel, syrup: syrupPanel, toppings: toppingsPanel, art: artPanel, summary: () => summaryPanel(messages) }[step]();
  morph(document.getElementById('steps'), `
    <div class="flow-progress">
      <div class="flow-top"><span class="flow-count">Step ${index + 1} of ${STEPS.length}</span><span class="flow-label">${STEPS[index].label}</span></div>
      <div class="flow-bar" role="progressbar" aria-valuemin="1" aria-valuemax="${STEPS.length}" aria-valuenow="${index + 1}"><span style="width: ${((index + 1) / STEPS.length) * 100}%"></span></div>
      <ol class="stepper-nav flow-jump" aria-label="Jump to a step">
        ${STEPS.map((x, n) => `<li><button type="button" class="step-tab ${n <= index ? 'is-done' : ''}" data-step="${x.id}" ${n === index ? 'aria-current="step"' : ''}><span class="step-num">${n + 1}</span><span class="step-label">${x.label}</span></button></li>`).join('')}
      </ol>
    </div>
    ${started && messages.length ? `<div class="step-messages"><ul class="messages" aria-live="polite">
      ${messages.map((m) => `<li class="message message-${m.level}"><span class="message-tag">${TITLE[m.level]}</span><span class="message-text">${m.text}</span></li>`).join('')}
    </ul></div>` : ''}
    <div class="step-panel" data-key="${step}">${panel}</div>
    <div class="step-footer flow-nav">
      <button type="button" class="btn btn-ghost" ${prev ? `data-step="${prev.id}"` : 'disabled'}>Back</button>
      <p class="flow-subtotal" aria-live="polite"><span>Subtotal</span><strong>${formatPrice(priceOf(r))}</strong></p>
      ${next ? `<button type="button" class="btn" data-step="${next.id}">Next: ${next.label}</button>` : ''}
    </div>`);
}

/* ---------------- Clicks and typing ---------------- */
document.querySelector('.studio').addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const r = state.recipe;
  const d = b.dataset;

  if (d.step) { state.step = d.step; render(); window.scrollTo({ top: 0 }); return; }
  if (d.base) return setBase(d.base);
  if (d.set) return update({ [d.set]: isNaN(Number(d.to)) ? d.to : Number(d.to) });
  if (d.field) return update({ [d.field]: Number(d.value) });
  if (d.milk !== undefined) {
    return update(d.milk ? { milk: d.milk, milkMl: r.milkMl || 90 } : { milk: null, milkMl: 0 });
  }
  if (d.syrup) {
    return update(r.syrup === d.syrup ? { syrup: null, pumps: 0 } : { syrup: d.syrup, pumps: Math.max(1, r.pumps) });
  }
  if (d.topping) {
    const id = d.topping;
    const has = r.toppings.includes(id);
    if (!has && toppingBlocked(id)) return;
    state.notice = has ? `${TOPPINGS[id].label} removed.` : `${TOPPINGS[id].label} added.`;
    return update({ toppings: has ? r.toppings.filter((t) => t !== id) : [...r.toppings, id] });
  }
  if (d.action === 'sound') { sound.toggle(); return render(); }
  if (d.action === 'restart') return restart();
  if (d.action === 'undo') return undo();
  if (d.action === 'rewind') return rewind();
  if (d.action === 'add') {
    // Lid goes on, the cup shrinks and jumps into the cart.
    const name = drinkName(r);
    state.lid = true;
    sound.cart();
    render();
    await new Promise((ok) => setTimeout(ok, 650));
    await flyToCart(document.querySelector('.stage-art'));
    cart.add({ key: `mix-${Date.now()}`, name: state.mixName.trim() || name, detail: summarise(r), price: priceOf(r), recipe: r });
    state.added = true;
    state.notice = `${name} added to your cart.`;
    render();
    setTimeout(() => { state.lid = false; render(); }, 400);
  }
});

document.querySelector('.studio').addEventListener('input', (e) => {
  if (e.target.name === 'mixName') state.mixName = e.target.value;
});

document.querySelector('.studio').addEventListener('submit', async (e) => {
  e.preventDefault();
  const user = session.user;
  if (!user) {
    sessionStorage.setItem('remix.after-login', 'mix.html');
    sessionStorage.setItem('remix.keep-draft', '1');
    location.href = 'login.html';
    return;
  }
  state.saving = true;
  render();
  const name = drinkName(state.recipe);
  state.saved = await saveMix(user, { name: state.mixName.trim() || name, drink: name, recipe: state.recipe, startedFrom: state.presetName });
  state.saving = false;
  if (state.saved) sound.saved();
  render();
});

document.addEventListener('sessionchange', render);
render();
// Keep --header-h equal to the real header height, so the pinned machine box
// sits just under the header (on phones the header has a second row of links).
(function trackHeaderHeight() {
  const header = document.querySelector('.header');
  if (!header) return;
  const set = () => document.documentElement.style.setProperty('--header-h', `${header.offsetHeight}px`);
  set();
  if ('ResizeObserver' in window) new ResizeObserver(set).observe(header);
  window.addEventListener('resize', set);
})();

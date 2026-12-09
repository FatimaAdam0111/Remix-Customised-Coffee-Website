// The ingredient catalogue. Every number here comes from the REMIX brand
// guide (pages 10, 18–23). Think of each object as one row in an
// "ingredients" table: when the backend is ready these could come from
// MySQL instead, and nothing else in the app has to change.

const SIZES = {
  small: { label: 'Small', ml: 240, points: 2, maxSugarTsp: 1, maxPumps: 2 },
  medium: { label: 'Medium', ml: 360, points: 4, maxSugarTsp: 1.5, maxPumps: 3 },
  large: { label: 'Large', ml: 480, points: 5, maxSugarTsp: 2, maxPumps: 3 },
};

const SERVES = {
  hot: { label: 'Hot', note: 'Served in a grape ceramic-style glass.' },
  iced: { label: 'Iced', note: '60 ml of the cup is kept for ice.' },
  blended: { label: 'Blended', note: 'Blended with ice. 60 ml kept for ice.' },
};

const BASES = {
  espresso: {
    label: 'Espresso',
    note: 'One 30 ml shot. Add 30 ml milk for a cortado or 90 ml for a latte.',
    colour: '#4A2A1C',
  },
  matcha: {
    label: 'Matcha',
    note: 'Whisk 2 g with 30 ml water. Strong sauces can hide its grassy finish.',
    colour: '#7FA83A',
  },
  coldbrew: {
    label: 'Cold brew',
    note: 'Start with 180 ml prepared cold brew. Serve iced or blended.',
    colour: '#3B2216',
  },
  milk: {
    label: 'Milk',
    note: 'Start with 180 ml milk. Add cocoa for a shake.',
    colour: '#F6EBDD',
  },
};

const MILKS = {
  whole: { label: 'Whole', colour: '#FBF4E8' },
  oat: { label: 'Oat', colour: '#F1E2C6', allergens: ['oats (check for wheat)'] },
  almond: { label: 'Almond', colour: '#F3E6D3', allergens: ['nuts'] },
  soy: { label: 'Soy', colour: '#F4EBCF', allergens: ['soy'] },
};

const SYRUPS = {
  caramel: { label: 'Caramel', colour: '#C7782C', note: 'Rich and buttery. Go easy if you already have caramel drizzle.' },
  chocolate: { label: 'Chocolate', colour: '#4B2618', note: 'Can cover matcha. Try one pump first.' },
  strawberry: { label: 'Strawberry', colour: '#D8344F', note: 'Bright and fruity. Pairs with matcha.' },
  vanilla: { label: 'Vanilla', colour: '#EFD9A0', note: 'A gentle starting point for matcha. Try one pump.' },
  hazelnut: { label: 'Hazelnut', colour: '#9A5A2A', note: 'Strong roasted flavour. Contains nuts.', allergens: ['nuts'] },
  whitechoc: { label: 'White choc.', colour: '#F2E6CF', note: 'Sweet and creamy. Skip extra sugar first.', allergens: ['milk'] },
};

// kind decides how the topping is drawn on the cup.
// sweet: counts one sweetness point (guide page 22).
const TOPPINGS = {
  whipped: { label: 'Whipped cream', kind: 'cap', colour: '#FFFBF3', sweet: false, note: 'Rich finish. Choose this or cold foam.', allergens: ['milk'] },
  coldfoam: { label: 'Cold foam', kind: 'cap', colour: '#FFF6E6', sweet: false, note: 'Best on cold drinks. Check the dairy or plant base.', allergens: ['milk'] },
  chips: { label: 'Chocolate chips', kind: 'bits', colour: '#3A1D12', sweet: true, note: 'Crunchy and sweet. Chips may sink in a thin drink.' },
  cinnamon: { label: 'Cinnamon', kind: 'dust', colour: '#A0522D', sweet: false, note: 'Start with a dusting. Too much can taste dry.' },
  crumble: { label: 'Cookie crumble', kind: 'bits', colour: '#2B1A14', sweet: true, note: 'Softens quickly. Add last.', allergens: ['wheat', 'milk'] },
  pistachio: { label: 'Pistachio', kind: 'bits', colour: '#8DB255', sweet: false, note: 'Contains pistachio. Check cross-contact.', allergens: ['nuts'] },
  sprinkles: { label: 'Rainbow sprinkles', kind: 'sprinkles', colour: '#F4ACCD', sweet: true, note: 'Best on cream. The colour can run in hot drinks.' },
  marshmallows: { label: 'Mini marshmallows', kind: 'mallows', colour: '#FFFFFF', sweet: true, note: 'Sweet even without syrup.' },
  caramelDrizzle: { label: 'Caramel drizzle', kind: 'drizzle', colour: '#C7782C', sweet: true, note: 'Counts towards sweetness even when the syrup is off.' },
  chocDrizzle: { label: 'Chocolate drizzle', kind: 'drizzle', colour: '#3A1D12', sweet: true, note: 'Can dominate delicate tea. Try a light finish.' },
  berryDrizzle: { label: 'Strawberry drizzle', kind: 'drizzle', colour: '#D8344F', sweet: true, note: 'Pairs with matcha. Reduce berry syrup if using both.' },
};

const LIMITS = {
  maxShots: 3,
  matchaMin: 0.5,
  matchaMax: 4,
  maxToppings: 3,
  shotMl: 30,
  pumpMl: 10,
  iceMl: 60,
  capMl: 30,
  matchaWaterMl: 30,
};

// A blank starting point. A "recipe" is a plain object, so it can be
// saved as JSON (localStorage today, a MySQL row tomorrow).
function emptyRecipe(base = 'espresso') {
  return {
    base,
    serve: base === 'coldbrew' ? 'iced' : 'hot',
    size: 'medium',
    shots: base === 'espresso' ? 1 : 0,
    matchaG: base === 'matcha' ? 2 : 0,
    coldBrewMl: base === 'coldbrew' ? 180 : 0,
    cocoaG: 0,
    milk: base === 'milk' || base === 'matcha' ? 'whole' : null,
    milkMl: base === 'milk' || base === 'matcha' ? 180 : 0,
    foamMl: 0,
    waterMl: 0,
    syrup: null,
    pumps: 0,
    sugarTsp: 0,
    toppings: [],
  };
}

/* ---------------- Prices (PKR) ---------------- */
// Starting price for a medium custom drink, by base. Sizes and extras
// add to it. House drinks have their own price in menu.json.
const BASE_PRICE = { espresso: 550, matcha: 700, coldbrew: 600, milk: 450 };
const SIZE_PRICE = { small: -100, medium: 0, large: 120 };
const EXTRA_PRICE = {
  shot: 120, // each espresso shot beyond the first (or any shot in matcha)
  altMilk: 100, // oat, almond or soy
  syrup: 100, // first syrup flavour, includes up to 2 pumps
  extraPump: 40,
  whipped: 120, coldfoam: 150, chips: 100, cinnamon: 50, crumble: 120, pistachio: 180,
  sprinkles: 80, marshmallows: 100, caramelDrizzle: 80, chocDrizzle: 80, berryDrizzle: 80,
};
const formatPrice = (rs) => `Rs ${Math.round(rs).toLocaleString('en-PK')}`;

// Everything the site keeps between pages and visits lives in the browser's
// localStorage: who is logged in, the cart, saved mixes and the draft drink.
//
// Every call to "the backend" goes through the functions below. Today there
// is no server, so accounts and saved mixes stay in this browser. When the
// Express + MySQL backend is ready, replace the body of each function with a
// fetch() to the matching route. The pages won't change.
//
//   signUp(), logIn()  ->  POST   /api/auth/signup, /api/auth/login
//   listMixes(user)    ->  GET    /api/mixes
//   saveMix(user, mix) ->  POST   /api/mixes
//   deleteMix(user,id) ->  DELETE /api/mixes/:id
//   placeOrder(order)  ->  POST   /api/orders

const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms)); // feels like a network call

function read(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved !== null ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/* ---------------- Who is logged in ---------------- */
const session = {
  get user() { return read('remix.session', null); },
  set(user) { write('remix.session', user); },
  logOut() { localStorage.removeItem('remix.session'); },
};

// Passwords are never stored as typed. This is a stand-in for bcrypt on the server.
// (crypto.subtle needs a secure page; opened from disk it may be missing, so
// there is a simple fallback for the prototype.)
async function hash(text) {
  if (window.crypto && crypto.subtle) {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return 'x' + (h >>> 0).toString(16);
}

function newId() {
  return window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

async function signUp({ name, email, password }) {
  await wait();
  const users = read('remix.users', {});
  const key = email.trim().toLowerCase();
  if (users[key]) throw new Error('That email already has an account. Log in instead.');
  users[key] = { name: name.trim(), email: key, password: await hash(password) };
  write('remix.users', users);
  return { name: users[key].name, email: key };
}

async function logIn({ email, password }) {
  await wait();
  const users = read('remix.users', {});
  const user = users[email.trim().toLowerCase()];
  if (!user || user.password !== (await hash(password))) {
    throw new Error('That email and password don’t match. Check them and try again.');
  }
  return { name: user.name, email: user.email };
}

/* ---------------- Saved mixes ---------------- */
async function listMixes(user) {
  await wait(120);
  return read(`remix.mixes.${user.email}`, []);
}

async function saveMix(user, mix) {
  await wait();
  const mixes = read(`remix.mixes.${user.email}`, []);
  const saved = { ...mix, id: mix.id || newId(), savedAt: new Date().toISOString() };
  const rest = mixes.filter((m) => m.id !== saved.id);
  write(`remix.mixes.${user.email}`, [saved, ...rest]);
  return saved;
}

async function deleteMix(user, id) {
  await wait(120);
  const mixes = read(`remix.mixes.${user.email}`, []);
  write(`remix.mixes.${user.email}`, mixes.filter((m) => m.id !== id));
}

// Checkout. Today it just pretends to send the order and returns an order
// number. The backend should save it and take payment here.
async function placeOrder(order) {
  await wait(900);
  const number = 'RX-' + Math.floor(1000 + Math.random() * 9000);
  const orders = read('remix.orders', []);
  write('remix.orders', [{ ...order, number, placedAt: new Date().toISOString() }, ...orders]);
  return { number, readyInMinutes: 10 };
}

/* ---------------- The cart ---------------- */
// An array of line items: { key, name, detail, price, qty, image?, recipe? }
// "key" decides when two adds are the same item (then qty goes up).
// Every change tells the page (the "cartchange" event) so the badge and the
// drawer can redraw.
const cart = {
  get items() { return read('remix.cart', []); },
  save(items) {
    write('remix.cart', items);
    document.dispatchEvent(new Event('cartchange'));
  },
  add(item) {
    const list = cart.items;
    const found = list.find((i) => i.key === item.key);
    if (found) found.qty += item.qty || 1;
    else list.push({ ...item, qty: item.qty || 1 });
    cart.save(list);
  },
  setQty(key, qty) {
    const list = cart.items;
    cart.save(qty <= 0 ? list.filter((i) => i.key !== key) : list.map((i) => (i.key === key ? { ...i, qty } : i)));
  },
  clear() { cart.save([]); },
  get count() { return cart.items.reduce((a, i) => a + i.qty, 0); },
  get subtotal() { return cart.items.reduce((a, i) => a + i.qty * i.price, 0); },
};

/* ---------------- Handing a drink to the Customise page ---------------- */
// "Remix it" on the menu opens mix.html with that drink. The drink travels
// in sessionStorage (React used router state for this).
function openInStudio(state) {
  sessionStorage.setItem('remix.handoff', JSON.stringify(state));
  location.href = 'mix.html';
}
function takeHandoff() {
  const s = sessionStorage.getItem('remix.handoff');
  sessionStorage.removeItem('remix.handoff');
  return s ? JSON.parse(s) : null;
}

/* ---------------- Sharing a drink by link ----------------
   The whole recipe travels inside the link (mix.html#drink=...), so a friend
   can open it on any phone, without an account, and remix it. */
const toB64 = (text) => btoa(unescape(encodeURIComponent(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64 = (code) => decodeURIComponent(escape(atob(code.replace(/-/g, '+').replace(/_/g, '/'))));

function shareLink(recipe, name) {
  const page = new URL('mix.html', location.href);
  page.hash = `drink=${toB64(JSON.stringify({ n: name, r: recipe }))}`;
  return page.href;
}

// Read a shared drink from the address bar. Anything in a link can be edited
// by hand, so every field is checked and anything unknown is dropped.
function takeSharedDrink() {
  const m = location.hash.match(/^#drink=([\w-]+)$/);
  if (!m) return null;
  history.replaceState(null, '', location.pathname + location.search);
  try {
    const { n, r } = JSON.parse(fromB64(m[1]));
    if (!r || !BASES[r.base]) return null;
    const recipe = emptyRecipe(r.base);
    const num = (v, max) => (Number.isFinite(Number(v)) ? Math.min(max, Math.max(0, Number(v))) : 0);
    if (SIZES[r.size]) recipe.size = r.size;
    if (SERVES[r.serve]) recipe.serve = r.serve;
    recipe.milk = MILKS[r.milk] ? r.milk : null;
    recipe.syrup = SYRUPS[r.syrup] ? r.syrup : null;
    if (['none', 'heart', 'tulip', 'rosetta'].includes(r.art)) recipe.art = r.art;
    for (const [key, max] of [['shots', 3], ['matchaG', 4], ['coldBrewMl', 300], ['cocoaG', 8], ['milkMl', 400], ['foamMl', 60], ['waterMl', 300], ['pumps', 6], ['sugarTsp', 4]]) {
      if (key in recipe) recipe[key] = num(r[key], max);
    }
    recipe.toppings = Array.isArray(r.toppings) ? [...new Set(r.toppings.filter((t) => TOPPINGS[t]))].slice(0, 3) : [];
    const name = typeof n === 'string' ? n.slice(0, 40) : '';
    return { recipe, presetName: name || null, mixName: name ? `${name} (remix)` : '' };
  } catch {
    return null;
  }
}

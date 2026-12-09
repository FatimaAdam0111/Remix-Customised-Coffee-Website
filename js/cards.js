// Drink cards and deal cards, used on the Home and Menu pages.

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'hot', label: 'Hot' },
  { id: 'iced', label: 'Iced' },
  { id: 'frappes', label: 'Frappés' },
  { id: 'matcha', label: 'Matcha' },
  { id: 'classics', label: 'Classics' },
  { id: 'new', label: 'New' },
];

// One drink on the café menu. The photo sits over the top of a soft card,
// with the price at the bottom. Cards slide in from the side as you scroll;
// data-lag staggers them across a row.
function drinkCard(drink, index) {
  return `<article class="menu-card" data-scroll data-lag="${(index % 3) * -0.05}">
    <div class="menu-card-photo"><img src="${drink.image}" alt="${drink.name}" loading="lazy"></div>
    <div class="menu-card-body">
      <h3>${drink.name}</h3>
      <p class="menu-card-text">${summarise(drink.recipe)}</p>
      <div class="menu-card-foot">
        <p class="menu-card-price"><strong>${formatPrice(drink.price)}</strong></p>
        <a href="mix.html" class="menu-card-link" data-remix="${drink.id}">Remix it</a>
        <button type="button" class="menu-card-btn" data-add-drink="${drink.id}">Add to cart</button>
      </div>
    </div>
  </article>`;
}

// Work out a deal's price from the drink it uses.
function dealPrice(deal, drink) {
  const qty = deal.qty || 1;
  const was = drink.price * qty;
  let now = was;
  if (deal.discount) now = was * (1 - deal.discount);
  if (deal.off) now = was - deal.off;
  if (deal.fixed) now = deal.fixed;
  return { was, now: Math.round(now / 10) * 10, qty };
}

function dealCard(deal, drink, index) {
  const { was, now } = dealPrice(deal, drink);
  return `<article class="menu-card deal-card" data-scroll data-lag="${(index % 3) * -0.05}">
    <div class="menu-card-photo"><img src="${drink.image}" alt="${drink.name}" loading="lazy"></div>
    <div class="menu-card-body">
      <h3>${deal.title}</h3>
      <p class="menu-card-text">${deal.blurb}</p>
      <div class="menu-card-foot">
        <p class="menu-card-price"><strong>${formatPrice(now)}</strong>${was !== now ? `<s>${formatPrice(was)}</s>` : ''}</p>
        <button type="button" class="menu-card-btn" data-add-deal="${deal.id}">Add to cart</button>
      </div>
    </div>
  </article>`;
}

// The café menu: filter chips + drink cards, drawn into `holder`.
// Returns a function to call when the search text changes.
function menuSection(holder, { limit } = {}) {
  let filter = 'all';
  let query = '';
  holder.innerHTML = `
    <div class="menu-filters" role="group" aria-label="Filter drinks">
      ${FILTERS.map((f) => `<button type="button" class="chip" data-filter="${f.id}" aria-pressed="${f.id === 'all'}">${f.label}</button>`).join('')}
    </div>
    <p class="menu-count" aria-live="polite"></p>
    <div class="card-grid"></div>
    <p class="menu-empty" hidden>Nothing matches. Try another name or filter.</p>`;

  function draw() {
    const q = query.trim().toLowerCase();
    // A drink can sit under more than one filter (a matcha frappé is both).
    const shown = MENU.filter((d) => (filter === 'all' || d.tags.includes(filter)) && (!q || d.name.toLowerCase().includes(q)));
    const visible = limit ? shown.slice(0, limit) : shown;
    holder.querySelector('.menu-count').textContent =
      `${shown.length} drink${shown.length === 1 ? '' : 's'}${q ? ` matching “${query}”` : ''}`;
    holder.querySelector('.card-grid').innerHTML = visible.map(drinkCard).join('');
    holder.querySelector('.menu-empty').hidden = shown.length > 0;
    holder.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
    watchScrollProgress(holder);
  }

  holder.addEventListener('click', (e) => {
    const b = e.target.closest('[data-filter]');
    if (b) { filter = b.dataset.filter; draw(); }
  });
  draw();
  return (text) => { query = text; draw(); };
}

// "Add to cart" and "Remix it" on any card on the page.
function setupCardButtons() {
  document.addEventListener('click', (e) => {
    const remix = e.target.closest('[data-remix]');
    if (remix) {
      e.preventDefault();
      const d = MENU.find((m) => m.id === remix.dataset.remix);
      openInStudio({ recipe: d.recipe, presetName: d.name });
      return;
    }
    const btn = e.target.closest('[data-add-drink], [data-add-deal]');
    if (!btn) return;
    const img = btn.closest('.menu-card').querySelector('img');
    if (btn.dataset.addDrink) {
      const d = MENU.find((m) => m.id === btn.dataset.addDrink);
      cart.add({ key: `menu-${d.id}`, name: d.name, detail: 'Medium · house recipe', price: d.price, image: d.image, recipe: d.recipe });
    } else {
      const deal = DEALS.find((x) => x.id === btn.dataset.addDeal);
      const drink = MENU.find((m) => m.id === deal.drinkId);
      const { now, qty } = dealPrice(deal, drink);
      cart.add({ key: `deal-${deal.id}`, name: deal.title, detail: `${qty > 1 ? `${qty} × ` : ''}${drink.name}`, price: now, image: drink.image, recipe: drink.recipe });
    }
    flyToCart(img);
    btn.classList.add('is-added');
    btn.textContent = 'Added!';
    setTimeout(() => { btn.classList.remove('is-added'); btn.textContent = 'Add to cart'; }, 1400);
  });
}

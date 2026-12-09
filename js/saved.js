// Saved recipes page (saved.html): your mix library. You need to be logged in.
// No redirect: the page always shows. Logged out, it invites you to log in.

const WHEN = [
  { id: 'all', label: 'All time', days: Infinity },
  { id: 'week', label: 'This week', days: 7 },
  { id: 'month', label: 'This month', days: 31 },
];
const SORTS = {
  newest: { label: 'Newest first', fn: (a, b) => b.savedAt.localeCompare(a.savedAt) },
  oldest: { label: 'Oldest first', fn: (a, b) => a.savedAt.localeCompare(b.savedAt) },
  name: { label: 'A to Z', fn: (a, b) => a.name.localeCompare(b.name) },
};
const EMPTY = MENU.find((d) => d.id === 'iced-latte').recipe; // a drawn cup for the empty screens
const dateText = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

const lib = { mixes: null, when: 'all', sort: 'newest', openId: null, confirming: false, added: false };
const page = document.querySelector('.library');

// Filter by date, then sort: worked out from the state each time.
function shownMixes() {
  const days = WHEN.find((w) => w.id === lib.when).days;
  const cutoff = Date.now() - days * 86400000;
  return lib.mixes.filter((m) => new Date(m.savedAt).getTime() >= cutoff).sort(SORTS[lib.sort].fn);
}

function drawLibrary() {
  const filters = document.querySelector('.library-filters');
  const body = document.getElementById('library-body');
  if (!session.user) {
    filters.hidden = true;
    body.innerHTML = `<div class="library-empty">
      ${cupSVG(EMPTY, { width: 140 })}
      <h2>Log in to see your creations.</h2>
      <p>Your saved mixes live in your account. Log in and they’ll show up here.</p>
      <a href="login.html" class="btn btn-lime" id="library-login">Log in</a>
    </div>`;
    document.getElementById('library-login').addEventListener('click', () => sessionStorage.setItem('remix.after-login', 'saved.html'));
    return;
  }
  if (lib.mixes === null) { body.innerHTML = '<p>Loading your mixes…</p>'; return; }

  filters.hidden = lib.mixes.length === 0;
  filters.innerHTML = `
    <div class="segmented" role="group" aria-label="Saved when">
      ${WHEN.map((w) => `<button type="button" class="chip" data-when="${w.id}" aria-pressed="${lib.when === w.id}">${w.label}</button>`).join('')}
    </div>
    <label class="sort-select"><span class="sr-only">Sort</span>
      <select>${Object.entries(SORTS).map(([id, s]) => `<option value="${id}" ${lib.sort === id ? 'selected' : ''}>${s.label}</option>`).join('')}</select>
    </label>`;

  if (!lib.mixes.length) {
    body.innerHTML = `<div class="library-empty">
      ${cupSVG(EMPTY, { width: 140 })}
      <h2>Nothing saved yet.</h2>
      <p>Mix a drink, give it a name and press Save recipe. It’ll show up here.</p>
      <a href="mix.html" class="btn btn-lime">Remix a drink</a>
    </div>`;
    return;
  }
  const shown = shownMixes();
  body.innerHTML = `
    ${shown.length === 0 ? '<p class="library-none">No recipes saved in that time. Try “All time”.</p>' : ''}
    <ul class="library-grid">
      ${shown.map((m, i) => `<li style="animation-delay: ${i * 40}ms">
        <button type="button" class="mix-card tint-${i % 4}" data-open="${esc(m.id)}">
          <span class="mix-card-art">${cupSVG(m.recipe, { width: 120 })}</span>
          <span class="mix-card-name">${esc(m.name)}</span>
          <span class="mix-card-meta">${esc(m.drink)} · ${dateText(m.savedAt)}</span>
        </button>
      </li>`).join('')}
    </ul>`;
  drawModal();
}

// The pop-up with one mix's details.
function drawModal() {
  const holder = document.getElementById('modal');
  const mix = lib.mixes && lib.mixes.find((m) => m.id === lib.openId);
  if (!mix) { holder.innerHTML = ''; return; }
  const price = priceOf(mix.recipe);
  const flags = allergens(mix.recipe);
  holder.innerHTML = `<div class="modal-backdrop" data-close>
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="mix-title" tabindex="-1">
      <button type="button" class="modal-close" data-close aria-label="Close">×</button>
      <div class="modal-art">${cupSVG(mix.recipe, { width: 190 })}</div>
      <div class="modal-body">
        <p class="eyebrow">Saved ${dateText(mix.savedAt)}</p>
        <h2 id="mix-title">${esc(mix.name)}</h2>
        <p class="modal-drink">${esc(mix.drink)}${mix.startedFrom ? ` · remix of ${esc(mix.startedFrom)}` : ''}</p>
        <p>${summarise(mix.recipe)}</p>
        <p class="modal-allergens"><strong>Allergens:</strong> ${flags.length ? flags.join(', ') : 'none flagged'}. Check labels and shared equipment.</p>
        <p class="modal-price">${formatPrice(price)}</p>
        ${lib.confirming ? `<div class="modal-actions">
            <span class="library-confirm">Delete “${esc(mix.name)}”? This can’t be undone.</span>
            <button class="btn btn-danger btn-small" data-delete>Delete</button>
            <button class="btn btn-quiet btn-small" data-keep>Keep it</button>
          </div>` : `<div class="modal-actions">
            <button class="btn btn-lime" data-add>${lib.added ? 'Added! Add another' : 'Add to cart'}</button>
            <a href="mix.html" class="btn" data-remix-copy>Remix a copy</a>
            <button class="btn btn-quiet btn-small" data-confirm>Delete</button>
          </div>`}
      </div>
    </div>
  </div>`;
  holder.querySelector('.modal').focus();
}

function closeModal() {
  lib.openId = null;
  lib.confirming = false;
  lib.added = false;
  drawModal();
}

page.addEventListener('click', async (e) => {
  const t = e.target;
  const when = t.closest('[data-when]');
  if (when) { lib.when = when.dataset.when; return drawLibrary(); }
  const open = t.closest('[data-open]');
  if (open) { lib.openId = open.dataset.open; return drawModal(); }

  const mix = lib.mixes && lib.mixes.find((m) => m.id === lib.openId);
  if (!mix) return;
  // clicks on the dark backdrop or the × close it; clicks inside the box don't
  if (t.closest('[data-close]') && (!t.closest('.modal') || t.closest('.modal-close'))) return closeModal();
  if (t.closest('[data-confirm]')) { lib.confirming = true; return drawModal(); }
  if (t.closest('[data-keep]')) { lib.confirming = false; return drawModal(); }
  if (t.closest('[data-delete]')) {
    await deleteMix(session.user, mix.id);
    lib.mixes = lib.mixes.filter((m) => m.id !== mix.id);
    closeModal();
    return drawLibrary();
  }
  if (t.closest('[data-add]')) {
    await flyToCart(document.querySelector('.modal-art'));
    cart.add({ key: `saved-${mix.id}`, name: mix.name, detail: summarise(mix.recipe), price: priceOf(mix.recipe), recipe: mix.recipe });
    lib.added = true;
    return drawModal();
  }
  if (t.closest('[data-remix-copy]')) {
    e.preventDefault();
    openInStudio({ recipe: mix.recipe, presetName: mix.name, mixName: `${mix.name} (remix)` });
  }
});

page.addEventListener('change', (e) => {
  if (e.target.tagName === 'SELECT') { lib.sort = e.target.value; drawLibrary(); }
});
document.addEventListener('keydown', (e) => e.key === 'Escape' && lib.openId && closeModal());
document.addEventListener('sessionchange', () => location.reload());

drawLibrary();
if (session.user) listMixes(session.user).then((mixes) => { lib.mixes = mixes; drawLibrary(); });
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

const lib = { mixes: null, when: 'all', sort: 'newest', openId: null, confirming: false, added: false, sharing: false, copied: false };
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

/* ---------------- Sharing ---------------- */
const ICON_SHARE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="18" cy="5" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="18" cy="19" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.3 10.8l7.4-4.3M8.3 13.2l7.4 4.3" stroke="currentColor" stroke-width="2"/></svg>';
const ICON_TRASH = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 7h16M9.5 7V4.8c0-.4.4-.8.8-.8h3.4c.4 0 .8.4.8.8V7M6.5 7l.9 12.1c.1.9.8 1.6 1.7 1.6h5.8c.9 0 1.6-.7 1.7-1.6L17.5 7M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICONS = {
  whatsapp: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M9 8.2c.3-.5.8-.5 1-.1l.8 1.8c.1.3 0 .6-.2.8l-.5.5c.6 1.2 1.6 2.2 2.8 2.8l.5-.5c.2-.2.5-.3.8-.2l1.8.8c.4.2.4.7-.1 1-1.2 1-3.3.6-5.2-1.3S8 9.4 9 8.2z" fill="currentColor"/></svg>',
  link: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  email: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 6h16v12H4zM4 7l8 6 8-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  more: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="6" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="18" cy="12" r="1.8" fill="currentColor"/></svg>',
};
// What gets sent: a short note about the drink and a link that opens it in Customise.
function shareMessage(mix) {
  return `Try my REMIX creation "${mix.name}": ${mix.drink}.
${summarise(mix.recipe)}
Open it and make it your own:`;
}
// Copy to the clipboard; older browsers fall back to a hidden text box.
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* try the old way */ }
  const box = document.createElement('textarea');
  box.value = text;
  box.setAttribute('readonly', '');
  box.style.cssText = 'position: fixed; top: 0; opacity: 0';
  document.body.appendChild(box);
  box.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  box.remove();
  return ok;
}
function sharePanel(mix) {
  const url = shareLink(mix.recipe, mix.name);
  const text = shareMessage(mix);
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
  const email = `mailto:?subject=${encodeURIComponent(`My REMIX creation: ${mix.name}`)}&body=${encodeURIComponent(`${text}
${url}`)}`;
  return `<div class="share-panel" role="group" aria-label="Share ${esc(mix.name)}">
    <p class="share-title">Send it to a friend. The link opens this drink in Customise.</p>
    <div class="share-options">
      <a class="share-opt share-whatsapp" href="${esc(whatsapp)}" target="_blank" rel="noopener">${ICONS.whatsapp}<span>WhatsApp</span></a>
      <button type="button" class="share-opt" data-copy>${ICONS.link}<span>${lib.copied === true ? 'Copied!' : 'Copy link'}</span></button>
      <a class="share-opt" href="${esc(email)}">${ICONS.email}<span>Email</span></a>
      ${navigator.share ? `<button type="button" class="share-opt" data-native-share>${ICONS.more}<span>More apps</span></button>` : ''}
    </div>
    ${lib.copied === 'failed' ? `<label class="share-manual"><span>Copy this link:</span><input readonly value="${esc(url)}"></label>` : ''}
    <p class="sr-only" aria-live="polite">${lib.copied === true ? 'Link copied' : ''}</p>
  </div>`;
}

// The pop-up with one mix's details.
function drawModal() {
  const holder = document.getElementById('modal');
  const mix = lib.mixes && lib.mixes.find((m) => m.id === lib.openId);
  if (!mix) { holder.innerHTML = ''; return; }
  const price = priceOf(mix.recipe);
  const flags = allergens(mix.recipe);
  const wasOpen = Boolean(holder.querySelector('.modal'));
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
            <button class="btn btn-danger btn-small" data-delete>${ICON_TRASH} Delete</button>
            <button class="btn btn-quiet btn-small" data-keep>Keep it</button>
          </div>` : `<div class="modal-actions">
            <button class="btn btn-lime" data-add>${lib.added ? 'Added! Add another' : 'Add to cart'}</button>
            <a href="mix.html" class="btn" data-remix-copy>Remix a copy</a>
            <button class="btn btn-ghost" data-share aria-expanded="${lib.sharing}">${ICON_SHARE} Share</button>
            <button type="button" class="trash-btn" data-confirm aria-label="Delete ${esc(mix.name)}" title="Delete">${ICON_TRASH}</button>
          </div>
          ${lib.sharing ? sharePanel(mix) : ''}`}
      </div>
    </div>
  </div>`;
  const modal = holder.querySelector('.modal');
  // only slide in the first time; redrawing after a click should not replay it
  if (wasOpen) { modal.style.animation = 'none'; holder.firstElementChild.style.animation = 'none'; }
  modal.focus({ preventScroll: true });
  const panel = holder.querySelector('.share-panel');
  if (panel) panel.scrollIntoView({ block: 'nearest' });
}

function closeModal() {
  lib.openId = null;
  lib.confirming = false;
  lib.added = false;
  lib.sharing = false;
  lib.copied = false;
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
  if (t.closest('[data-share]')) { lib.sharing = !lib.sharing; lib.copied = false; return drawModal(); }
  if (t.closest('[data-copy]')) {
    lib.copied = await copyText(shareLink(mix.recipe, mix.name)) ? true : 'failed';
    drawModal();
    const box = document.querySelector('.share-manual input');
    if (box) box.select();
    return;
  }
  if (t.closest('[data-native-share]')) {
    try { await navigator.share({ title: `My REMIX creation: ${mix.name}`, text: shareMessage(mix), url: shareLink(mix.recipe, mix.name) }); } catch { /* closed without sharing */ }
    return;
  }
  if (t.closest('[data-confirm]')) { lib.confirming = true; lib.sharing = false; return drawModal(); }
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
// Small helpers shared by every page, plus the parts of the header and the
// cart drawer that change (the cart badge, the profile menu, the cart list).

// Make text safe to put inside HTML (names people type, for example).
function esc(text) {
  return String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// Update an element so it matches new HTML, changing only what differs.
// Keeping the same elements lets CSS transitions play (the drink sliding up
// the cup, the gauge needle turning) and keeps focus in text boxes.
// Children with a data-key are only reused for the same key, so a new
// topping is a new element and plays its "drop in" animation.
function morph(el, html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  syncChildren(el, tpl.content);
}
function syncChildren(oldParent, newParent) {
  const olds = [...oldParent.childNodes];
  const news = [...newParent.childNodes];
  news.forEach((n, i) => {
    const o = olds[i];
    if (!o) oldParent.appendChild(n);
    else if (!sameKind(o, n)) oldParent.replaceChild(n, o);
    else syncNode(o, n);
  });
  for (let i = news.length; i < olds.length; i++) olds[i].remove();
}
function sameKind(o, n) {
  if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) return false;
  if (o.nodeType === 1 && o.getAttribute('data-key') !== n.getAttribute('data-key')) return false;
  return true;
}
function syncNode(o, n) {
  if (o.nodeType === 3 || o.nodeType === 8) {
    if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue;
    return;
  }
  for (const a of [...o.attributes]) if (!n.hasAttribute(a.name)) o.removeAttribute(a.name);
  for (const a of [...n.attributes]) if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value);
  syncChildren(o, n);
}

// Scroll-linked animation: writes --p on each element, going from 0 (just
// below the screen) to 1 (in place) as you scroll, so CSS can slide cards in.
// data-lag makes later cards in a row need a bit more scrolling.
function watchScrollProgress(root = document) {
  const els = [...root.querySelectorAll('[data-scroll]')];
  const update = () => {
    const vh = window.innerHeight;
    els.forEach((el) => {
      const lag = Number(el.dataset.lag || 0);
      const top = el.getBoundingClientRect().top;
      const start = vh * (1 + lag);
      const end = vh * (0.68 + lag);
      const p = Math.min(1, Math.max(0, (start - top) / (start - end)));
      el.style.setProperty('--p', p.toFixed(3));
    });
  };
  update();
  if (!watchScrollProgress.on) {
    watchScrollProgress.on = true;
    let frame = 0;
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; watchScrollProgress.run(); }); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  }
  watchScrollProgress.run = update;
}

// Adds .is-in to elements once they scroll into view (entrance animations).
function watchInView(selector, threshold = 0.25) {
  document.querySelectorAll(selector).forEach((el) => {
    if (!('IntersectionObserver' in window)) { el.classList.add('is-in'); return; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add('is-in'); io.disconnect(); }
    }, { threshold });
    io.observe(el);
  });
}

const CLOSE_X = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

// A search box with a clear button. Calls onChange(text) as you type.
function searchBar(holder, placeholder, onChange) {
  holder.innerHTML = `<label class="search">
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/>
      <path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    </svg>
    <span class="sr-only">${placeholder}</span>
    <input type="search" placeholder="${placeholder}">
    <button type="button" aria-label="Clear search" hidden>${CLOSE_X}</button>
  </label>`;
  const input = holder.querySelector('input');
  const clear = holder.querySelector('button');
  input.addEventListener('input', () => { clear.hidden = !input.value; onChange(input.value); });
  clear.addEventListener('click', () => { input.value = ''; clear.hidden = true; onChange(''); input.focus(); });
}

/* ---------------- Header: cart badge and profile menu ---------------- */
function drawHeader() {
  const count = cart.count;
  const btn = document.getElementById('cart-button');
  if (btn) {
    btn.setAttribute('aria-label', `Cart, ${count} items`);
    btn.querySelector('.icon-badge')?.remove();
    if (count > 0) btn.insertAdjacentHTML('beforeend', `<span class="icon-badge">${count}</span>`);
  }
  const profile = document.querySelector('.profile');
  if (!profile) return;
  const user = session.user;
  profile.innerHTML = user
    ? `<button type="button" class="icon-btn avatar" aria-haspopup="menu" aria-expanded="false">${esc(user.name[0].toUpperCase())}<span class="sr-only">Profile menu</span></button>
       <div class="profile-menu" role="menu" hidden>
         <p class="profile-name">${esc(user.name)}<small>${esc(user.email)}</small></p>
         <a role="menuitem" href="saved.html">My saved recipes</a>
         <a role="menuitem" href="mix.html">Customise a drink</a>
         <button role="menuitem" type="button" data-logout>Log out</button>
       </div>`
    : `<a href="login.html" class="icon-btn" aria-label="Log in or create an account">
         <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
           <circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/>
           <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
         </svg>
       </a>`;
}

function setupHeader() {
  drawHeader();
  document.addEventListener('click', (e) => {
    const profile = document.querySelector('.profile');
    const menu = profile?.querySelector('.profile-menu');
    if (!menu) return;
    const avatar = profile.querySelector('.avatar');
    if (e.target.closest('[data-logout]')) {
      session.logOut();
      drawHeader();
      document.dispatchEvent(new Event('sessionchange'));
      return;
    }
    // Clicking the avatar opens or closes the menu; clicking anywhere else closes it.
    if (e.target.closest('.avatar')) menu.hidden = !menu.hidden;
    else if (!profile.contains(e.target)) menu.hidden = true;
    avatar.setAttribute('aria-expanded', String(!menu.hidden));
  });
}

/* ---------------- Cart drawer ---------------- */
function drawCart() {
  const panel = document.querySelector('.cart');
  if (!panel) return;
  const items = cart.items;
  const head = `<header class="cart-head"><h2>Your cart</h2>
    <button type="button" class="icon-btn" data-close-cart aria-label="Close cart">${CLOSE_X}</button></header>`;
  if (!items.length) {
    panel.innerHTML = `${head}<div class="cart-empty"><p>Your cart is empty.</p><a href="menu.html" class="btn">Browse the menu</a></div>`;
    return;
  }
  panel.innerHTML = `${head}
    <ul class="cart-list">
      ${items.map((item) => `
        <li class="cart-item">
          <div class="cart-thumb">${item.image ? `<img src="${esc(item.image)}" alt="">` : cupSVG(item.recipe, { width: 56 })}</div>
          <div class="cart-info">
            <strong>${esc(item.name)}</strong>
            ${item.detail ? `<small>${esc(item.detail)}</small>` : ''}
            <span class="cart-price">${formatPrice(item.price * item.qty)}</span>
          </div>
          <div class="cart-qty" role="group" aria-label="Quantity of ${esc(item.name)}">
            <button type="button" data-qty="${esc(item.key)}" data-change="-1" aria-label="One less">−</button>
            <span>${item.qty}</span>
            <button type="button" data-qty="${esc(item.key)}" data-change="1" aria-label="One more">+</button>
          </div>
        </li>`).join('')}
    </ul>
    <footer class="cart-foot">
      <div class="cart-total"><span>Subtotal</span><strong>${formatPrice(cart.subtotal)}</strong></div>
      <a href="checkout.html" class="btn btn-lime cart-checkout">Checkout</a>
    </footer>`;
}

function setupCart() {
  const layer = document.querySelector('.cart-layer');
  if (!layer) return;
  const open = (yes) => {
    layer.classList.toggle('is-open', yes);
    layer.setAttribute('aria-hidden', String(!yes));
  };
  drawCart();
  document.getElementById('cart-button')?.addEventListener('click', () => open(true));
  layer.addEventListener('click', (e) => {
    if (e.target.closest('.cart-scrim, [data-close-cart]')) open(false);
    const qty = e.target.closest('[data-qty]');
    if (qty) {
      const item = cart.items.find((i) => i.key === qty.dataset.qty);
      if (item) cart.setQty(item.key, item.qty + Number(qty.dataset.change));
    }
  });
  document.addEventListener('keydown', (e) => e.key === 'Escape' && open(false));
  document.addEventListener('cartchange', () => { drawCart(); drawHeader(); });
  // another tab changed the cart or logged in/out
  window.addEventListener('storage', () => { drawCart(); drawHeader(); });
}

// Footer year
function setupFooter() {
  const y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();
}

document.addEventListener('DOMContentLoaded', () => {
  setupHeader();
  setupCart();
  setupFooter();
});

// Checkout page (checkout.html). UI only: nothing is charged. placeOrder()
// in store.js is where the backend saves the order and connects a payment
// provider.
const TIMES = ['As soon as possible', 'In 15 minutes', 'In 30 minutes', 'In 1 hour'];
const page = document.getElementById('checkout');

function drawCheckout() {
  const items = cart.items;
  if (!items.length) {
    page.className = 'wrap checkout-done';
    page.innerHTML = `<div class="done-card">
      <h1>Nothing to check out.</h1>
      <p class="lede">Your cart is empty.</p>
      <div class="done-actions"><a href="menu.html" class="btn">Browse the menu</a></div>
    </div>`;
    return;
  }
  const service = 50;
  const total = cart.subtotal + service;
  const user = session.user;
  page.className = 'wrap checkout';
  page.innerHTML = `
    <form class="checkout-form" novalidate>
      <p class="eyebrow">Checkout</p>
      <h1>Almost yours.</h1>

      <fieldset class="checkout-box">
        <legend>Pickup details</legend>
        <label class="text-field"><span>Name on the cup</span><input name="name" autocomplete="name" value="${esc(user?.name || '')}"><small class="field-error" hidden></small></label>
        <label class="text-field"><span>Phone</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="0300 1234567"><small class="field-error" hidden></small></label>
        <label class="text-field"><span>Pickup time</span>
          <select name="time">${TIMES.map((t) => `<option>${t}</option>`).join('')}</select>
        </label>
        <label class="text-field"><span>Note for the barista (optional)</span><textarea name="note" rows="2"></textarea></label>
      </fieldset>

      <fieldset class="checkout-box">
        <legend>Payment</legend>
        <div class="pay-options">
          <label class="pay-option is-on"><input type="radio" name="pay" value="card" checked><strong>Card</strong><small>Pay online</small></label>
          <label class="pay-option"><input type="radio" name="pay" value="counter"><strong>Pay at pickup</strong><small>Cash or card at the counter</small></label>
        </div>
        <div class="card-slot">
          <p><strong>Card payment goes here.</strong> The backend connects a payment provider (for example Stripe) in this box. This prototype doesn’t take card details or charge anything.</p>
        </div>
      </fieldset>

      <button class="btn btn-lime place-btn">Place order · ${formatPrice(total)}</button>
    </form>

    <aside class="checkout-summary">
      <h2>Your order</h2>
      <ul>
        ${items.map((i) => `<li>
          <span class="sum-thumb">${i.image ? `<img src="${esc(i.image)}" alt="">` : cupSVG(i.recipe, { width: 44 })}</span>
          <span class="sum-name">${i.qty} × ${esc(i.name)}${i.detail ? `<small>${esc(i.detail)}</small>` : ''}</span>
          <span>${formatPrice(i.price * i.qty)}</span>
        </li>`).join('')}
      </ul>
      <dl>
        <div><dt>Subtotal</dt><dd>${formatPrice(cart.subtotal)}</dd></div>
        <div><dt>Service</dt><dd>${formatPrice(service)}</dd></div>
        <div class="sum-total"><dt>Total</dt><dd>${formatPrice(total)}</dd></div>
      </dl>
    </aside>`;

  const form = page.querySelector('form');

  // Card or pay at pickup: highlight the choice, show the card box only for card.
  form.addEventListener('change', () => {
    const pay = form.elements.pay.value;
    form.querySelectorAll('.pay-option').forEach((l) => l.classList.toggle('is-on', l.querySelector('input').checked));
    form.querySelector('.card-slot').hidden = pay !== 'card';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errors = {};
    if (!form.elements.name.value.trim()) errors.name = 'Add a name for the order.';
    if (!/^[0-9+\s-]{10,}$/.test(form.elements.phone.value)) errors.phone = 'Enter a phone number like 0300 1234567.';
    ['name', 'phone'].forEach((n) => {
      const input = form.elements[n];
      const small = input.parentElement.querySelector('small');
      input.setAttribute('aria-invalid', String(Boolean(errors[n])));
      small.textContent = errors[n] || '';
      small.hidden = !errors[n];
    });
    const firstBad = ['name', 'phone'].find((n) => errors[n]);
    if (firstBad) { form.elements[firstBad].focus(); return; } // take the person to what needs fixing

    const button = form.querySelector('.place-btn');
    button.disabled = true;
    button.textContent = 'Placing order…';
    const order = {
      name: form.elements.name.value, phone: form.elements.phone.value, time: form.elements.time.value,
      pay: form.elements.pay.value, note: form.elements.note.value, items: cart.items, total,
    };
    const done = await placeOrder(order);
    cart.clear();
    page.className = 'wrap checkout-done';
    page.innerHTML = `<div class="done-card">
      <span class="done-tick" aria-hidden="true">Yay!</span>
      <h1>Order placed.</h1>
      <p class="lede">Order <strong>${done.number}</strong> will be ready in about ${done.readyInMinutes} minutes. We’ll call ${esc(order.phone)} if anything changes.</p>
      <div class="done-actions">
        <a href="mix.html" class="btn btn-lime">Remix another</a>
        <a href="index.html" class="btn btn-ghost">Back home</a>
      </div>
    </div>`;
  });
}

drawCheckout();

// Changing amounts in the cart drawer updates the order, keeping what you typed.
document.addEventListener('cartchange', () => {
  const form = page.querySelector('.checkout-form');
  if (!form || !cart.items.length) { if (form) drawCheckout(); return; }
  const kept = new FormData(form);
  drawCheckout();
  const fresh = page.querySelector('.checkout-form');
  for (const [k, v] of kept) if (fresh.elements[k] && fresh.elements[k].type !== 'radio') fresh.elements[k].value = v;
  fresh.querySelector(`input[name="pay"][value="${kept.get('pay')}"]`).checked = true;
  fresh.dispatchEvent(new Event('change'));
});

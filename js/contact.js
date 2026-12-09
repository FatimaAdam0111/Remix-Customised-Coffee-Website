// Contact page (contact.html): check the form, then show a thank-you note.
// TODO backend: POST /api/contact
const form = document.querySelector('.contact-form');
const fields = form.innerHTML; // to put the form back for "Send another"

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = form.elements.name.value;
  const email = form.elements.email.value;
  const message = form.elements.message.value;
  const error = form.querySelector('.form-error');
  const bad = {
    name: !name.trim() && 'your name',
    email: !/^\S+@\S+\.\S+$/.test(email) && 'a valid email',
    message: message.trim().length < 5 && 'a short message',
  };
  const missing = Object.keys(bad).filter((k) => bad[k]);
  Object.keys(bad).forEach((k) => form.elements[k].setAttribute('aria-invalid', String(Boolean(bad[k]))));
  if (missing.length) {
    const list = missing.map((k) => bad[k]);
    error.textContent = `Please add ${list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0]}.`;
    error.hidden = false;
    form.elements[missing[0]].focus();
    return;
  }
  form.innerHTML = `<div class="contact-sent">
    <h2>Thanks, ${esc(name.split(' ')[0])}!</h2>
    <p>We’ll reply to ${esc(email)} soon.</p>
    <button type="button" class="btn btn-ghost" data-again>Send another</button>
  </div>`;
});

form.addEventListener('click', (e) => {
  if (e.target.closest('[data-again]')) form.innerHTML = fields;
});

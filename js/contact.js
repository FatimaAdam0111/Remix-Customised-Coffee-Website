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
  if (!name.trim() || !/^\S+@\S+\.\S+$/.test(email) || message.trim().length < 5) {
    error.textContent = 'Add your name, a valid email and a short message.';
    error.hidden = false;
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

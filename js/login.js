// Log in / create account page (login.html).
// Prototype login: accounts are kept in this browser (see store.js).

// Where to go afterwards: the page that sent you here, or your saved recipes.
const goTo = sessionStorage.getItem('remix.after-login') || 'saved.html';
if (session.user) location.replace(goTo);

const PREVIEW = {
  base: 'matcha', serve: 'iced', size: 'medium', shots: 0, matchaG: 2, coldBrewMl: 0, cocoaG: 0,
  milk: 'oat', milkMl: 180, foamMl: 0, waterMl: 0, syrup: 'strawberry', pumps: 2, sugarTsp: 0, toppings: [],
};
document.getElementById('login-cup').innerHTML = cupSVG(PREVIEW, { width: 240 });

const loginForm = document.querySelector('.login-form');
let mode = 'login'; // 'login' or 'signup'

function setMode(next) {
  mode = next;
  loginForm.querySelectorAll('[role="tab"]').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.mode === mode)));
  loginForm.querySelector('h1').textContent = mode === 'login' ? 'Welcome back.' : 'Join the mix.';
  loginForm.querySelector('.field-name').hidden = mode !== 'signup';
  loginForm.elements.password.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
  loginForm.querySelector('.login-submit').textContent = mode === 'login' ? 'Log in' : 'Create account';
  showErrors({});
}

// Show or clear the message under each field.
function showErrors(errors) {
  ['name', 'email', 'password'].forEach((name) => {
    const label = loginForm.querySelector(`.field-${name}`);
    const small = label.querySelector('small');
    label.classList.toggle('has-error', Boolean(errors[name]));
    loginForm.elements[name].setAttribute('aria-invalid', String(Boolean(errors[name])));
    small.textContent = errors[name] || '';
    small.hidden = !errors[name];
  });
}

loginForm.addEventListener('click', (e) => {
  const tab = e.target.closest('[role="tab"]');
  if (tab) setMode(tab.dataset.mode);
  const show = e.target.closest('.login-show');
  if (show) {
    const input = loginForm.elements.password;
    input.type = input.type === 'password' ? 'text' : 'password';
    show.textContent = input.type === 'password' ? 'Show' : 'Hide';
  }
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = {
    name: loginForm.elements.name.value,
    email: loginForm.elements.email.value,
    password: loginForm.elements.password.value,
  };
  const serverError = loginForm.querySelector('.login-error');
  serverError.hidden = true;

  const errors = {};
  if (mode === 'signup' && !form.name.trim()) errors.name = 'Add your name.';
  if (!/^\S+@\S+\.\S+$/.test(form.email)) errors.email = 'Enter an email like name@example.com.';
  if (form.password.length < 6) errors.password = 'Use at least 6 characters.';
  showErrors(errors);
  const firstBad = ['name', 'email', 'password'].find((n) => errors[n]);
  if (firstBad) { loginForm.elements[firstBad].focus(); return; }

  const button = loginForm.querySelector('.login-submit');
  button.disabled = true;
  button.textContent = 'One moment…';
  try {
    const user = mode === 'signup' ? await signUp(form) : await logIn(form);
    session.set(user);
    sessionStorage.removeItem('remix.after-login');
    location.replace(goTo);
  } catch (err) {
    serverError.textContent = err.message;
    serverError.hidden = false;
    button.disabled = false;
    button.textContent = mode === 'login' ? 'Log in' : 'Create account';
  }
});

setMode('login');

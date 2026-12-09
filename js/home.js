// Home page (index.html). The slides and the "How it works" steps are plain
// HTML in the page; this file makes them move, and draws the deals and menu.

/* ---------- Hero slider: moves only with the arrows, dots or arrow keys ---------- */
(function heroSlider() {
  const hero = document.querySelector('.hero');
  const track = hero.querySelector('.hero-track');
  const slides = [...hero.querySelectorAll('.hero-slide')];
  const dots = [...hero.querySelectorAll('.hero-dot')];
  let index = 0;

  function go(i) {
    index = (i + slides.length) % slides.length;
    track.style.transform = `translateX(-${index * 100}%)`;
    hero.className = `hero hero-on-${slides[index].dataset.theme}`;
    slides.forEach((s, n) => {
      s.setAttribute('aria-hidden', String(n !== index));
      s.querySelectorAll('a').forEach((a) => (a.tabIndex = n === index ? 0 : -1));
    });
    dots.forEach((d, n) => {
      d.classList.toggle('is-on', n === index);
      d.setAttribute('aria-current', String(n === index));
    });
  }
  hero.querySelector('[data-prev]').addEventListener('click', () => go(index - 1));
  hero.querySelector('[data-next]').addEventListener('click', () => go(index + 1));
  dots.forEach((d, n) => d.addEventListener('click', () => go(n)));
  hero.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') go(index + 1);
    if (e.key === 'ArrowLeft') go(index - 1);
  });
  go(0);
})();

/* ---------- How it works: hovering or clicking a step shows its photo ---------- */
(function howItWorks() {
  const steps = [...document.querySelectorAll('.how-step')];
  const photos = [...document.querySelectorAll('.how-cta-photo img')];
  const sticker = document.querySelector('.how-cta-sticker');
  function pick(i) {
    steps.forEach((s, n) => {
      s.classList.toggle('is-active', n === i);
      s.querySelector('button').setAttribute('aria-pressed', String(n === i));
    });
    photos.forEach((p, n) => p.classList.toggle('is-on', n === i));
    sticker.textContent = `Step ${i + 1} of 3`;
  }
  steps.forEach((s, i) => {
    const b = s.querySelector('button');
    ['click', 'mouseenter', 'focus'].forEach((ev) => b.addEventListener(ev, () => pick(i)));
  });
  watchInView('.how-step');
  pick(0);
})();

/* ---------- Previous creations: your 4 newest saved mixes ---------- */
(async function homeCreations() {
  const holder = document.getElementById('home-creations');
  const dateText = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

  if (!session.user) {
    holder.innerHTML = `<div class="library-empty">
      <h3>Log in to see your creations.</h3>
      <p>Your saved mixes will show up here.</p>
      <a href="login.html" class="btn btn-lime">Log in</a>
    </div>`;
    return;
  }
  const mixes = (await listMixes(session.user)).sort((a, b) => b.savedAt.localeCompare(a.savedAt)).slice(0, 3);
  if (!mixes.length) {
    holder.innerHTML = `<div class="library-empty">
      <h3>Nothing saved yet.</h3>
      <p>Mix a drink, give it a name and press Save recipe. It’ll show up here.</p>
      <a href="mix.html" class="btn btn-lime">Remix a drink</a>
    </div>`;
    return;
  }
  holder.innerHTML = `<ul class="library-grid">${mixes.map((m, i) => `<li style="animation-delay: ${i * 40}ms">
    <a href="saved.html" class="mix-card tint-${i % 4}">
      <span class="mix-card-art">${cupSVG(m.recipe, { width: 120 })}</span>
      <span class="mix-card-name">${esc(m.name)}</span>
      <span class="mix-card-meta">${esc(m.drink)} · ${dateText(m.savedAt)}</span>
    </a></li>`).join('')}</ul>`;
})();

/* ---------- Café menu ---------- */
// first 3 drinks only, no filters: "Continue to the full menu" does the rest
document.getElementById('home-menu').innerHTML =
  `<div class="card-grid">${MENU.slice(0, 3).map(drinkCard).join('')}</div>`;
watchScrollProgress();
setupCardButtons();
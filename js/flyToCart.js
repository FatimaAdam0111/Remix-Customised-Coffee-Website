// The "shrink and jump into the cart" animation.
// Makes a copy of the picture you clicked, then uses the Web Animations API
// to shrink it along a little arc into the cart button in the header.
function flyToCart(sourceEl) {
  const target = document.getElementById('cart-button');
  if (!sourceEl || !target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return Promise.resolve();
  }
  const from = sourceEl.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const ghost = sourceEl.cloneNode(true);
  Object.assign(ghost.style, {
    position: 'fixed', left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`,
    margin: 0, zIndex: 1000, pointerEvents: 'none', borderRadius: '24px', overflow: 'hidden', objectFit: 'cover',
  });
  document.body.appendChild(ghost);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const anim = ghost.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1, borderRadius: '24px' },
      { transform: `translate(0, -40px) scale(.5)`, opacity: 1, offset: 0.25 },
      { transform: `translate(${dx * 0.6}px, ${dy * 0.6 - 80}px) scale(.22)`, opacity: 1, offset: 0.65, borderRadius: '50%' },
      { transform: `translate(${dx}px, ${dy}px) scale(.06)`, opacity: 0.2, borderRadius: '50%' },
    ],
    { duration: 850, easing: 'cubic-bezier(.5,0,.3,1)' },
  );
  return anim.finished.then(() => {
    ghost.remove();
    target.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.25) rotate(-8deg)' }, { transform: 'scale(1)' }],
      { duration: 380, easing: 'ease-out' },
    );
  });
}

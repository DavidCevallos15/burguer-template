/* =========================================================
   app.js — interacción de UI (menú, carrito, formulario)
   Las animaciones viven en burger-fx.js.
   ========================================================= */
document.addEventListener('DOMContentLoaded', () => {
  const root = document.querySelector('.tpl');
  const toggle = document.querySelector('[data-menu-toggle]');
  const label = document.querySelector('[data-menu-label]');
  const panel = document.querySelector('.menu-panel');

  // ---- Menú overlay (reveal circular por CSS) ----
  const setMenu = (open) => {
    if (!root) return;
    root.dataset.open = String(open);
    toggle?.setAttribute('aria-expanded', String(open));
    panel?.setAttribute('aria-hidden', String(!open));
    if (label) label.textContent = open ? 'Cerrar' : 'Menú';
  };
  toggle?.addEventListener('click', () => setMenu(root?.dataset.open !== 'true'));
  document.querySelectorAll('[data-menu-close]').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  // ---- Carrito flotante (página de menú) ----
  const cartBtn = document.querySelector('.cart');
  const cartCount = document.querySelector('[data-cart-count]');
  let cart = 0;
  document.querySelectorAll('[data-add]').forEach((btn) => btn.addEventListener('click', () => {
    cart += 1;
    if (cartCount) cartCount.textContent = String(cart);
    cartBtn?.setAttribute('aria-label', `Carrito: ${cart} productos`);
    cartBtn?.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.22) rotate(-8deg)' }, { transform: 'scale(1)' }],
      { duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)' }
    );
  }));

  // ---- Formulario de contacto (conecta aquí tu backend / servicio de forms) ----
  const form = document.querySelector('[data-form]');
  const sent = document.querySelector('[data-sent]');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    form.hidden = true;
    if (sent) sent.hidden = false;
  });

  // ---- Motor de animaciones ----
  window.BurgerFX?.mount();
});

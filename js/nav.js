/* Phone menu. Load after the nav markup. Without JS the links simply wrap. */
(function () {
  'use strict';
  var nav = document.querySelector('.nav'), links = nav && nav.querySelector('.nav-links');
  if (!links || document.getElementById('navToggle')) return;      // /about/ has its own menu
  var b = document.createElement('button');
  b.type = 'button'; b.className = 'menu-btn'; b.textContent = 'Menu'; b.setAttribute('aria-expanded', 'false');
  links.id = links.id || 'site-menu'; b.setAttribute('aria-controls', links.id);
  function set(o) { links.classList.toggle('open', o); b.textContent = o ? 'Close' : 'Menu'; b.setAttribute('aria-expanded', o ? 'true' : 'false'); }
  b.addEventListener('click', function () { set(!links.classList.contains('open')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && links.classList.contains('open')) { set(false); b.focus(); } });
  links.parentNode.insertBefore(b, links); nav.classList.add('menu-ready');
})();

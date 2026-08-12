(function () {
  if (window.enkayFooterFigmaInitialized) return;
  window.enkayFooterFigmaInitialized = true;

  document.addEventListener('click', function (event) {
    var toggle = event.target.closest('[data-footer-menu-toggle]');
    if (!toggle) return;
    var menu = toggle.closest('.footer-figma__menu');
    if (!menu) return;

    var expanded = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    menu.classList.toggle('is-open', expanded);

    var icon = toggle.querySelector('.footer-figma__menu-toggle-icon');
    if (icon) icon.textContent = expanded ? '\u2212' : '+';
  });
})();

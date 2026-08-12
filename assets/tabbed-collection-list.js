(function () {
  if (window.enkayTabbedCollectionListInitialized) return;
  window.enkayTabbedCollectionListInitialized = true;

  function getActiveRail(section) {
    var panel = section.querySelector('[data-tab-panel]:not([hidden])');
    return panel && panel.querySelector('[data-collection-rail]');
  }

  function updateArrows(section) {
    var rail = getActiveRail(section);
    var previous = section.querySelector('[data-collection-previous]');
    var next = section.querySelector('[data-collection-next]');
    if (!rail || !previous || !next) return;

    var maximum = Math.max(0, rail.scrollWidth - rail.clientWidth);
    previous.disabled = rail.scrollLeft <= 1;
    next.disabled = rail.scrollLeft >= maximum - 1;
  }

  function selectTab(section, button, moveFocus) {
    var target = button.getAttribute('data-tab-target');
    section.querySelectorAll('[data-tab-target]').forEach(function (tab) {
      var selected = tab === button;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-selected', selected ? 'true' : 'false');
      tab.setAttribute('tabindex', selected ? '0' : '-1');
    });
    section.querySelectorAll('[data-tab-panel]').forEach(function (panel) {
      panel.hidden = panel.getAttribute('data-tab-panel') !== target;
    });

    var rail = getActiveRail(section);
    if (rail) rail.scrollLeft = 0;
    if (moveFocus) button.focus();
    updateArrows(section);
  }

  function scrollRail(section, direction) {
    var rail = getActiveRail(section);
    if (!rail) return;
    var card = rail.querySelector('.tabbed-collection-list__card');
    var styles = window.getComputedStyle(rail);
    var gap = parseFloat(styles.columnGap || styles.gap) || 0;
    var distance = card ? card.getBoundingClientRect().width + gap : rail.clientWidth;
    rail.scrollBy({ left: direction * distance, behavior: 'smooth' });
  }

  function initializeSection(section) {
    if (!section || section.getAttribute('data-tabs-ready') === 'true') return;
    section.setAttribute('data-tabs-ready', 'true');

    section.querySelectorAll('[data-collection-rail]').forEach(function (rail) {
      rail.addEventListener('scroll', function () {
        window.requestAnimationFrame(function () { updateArrows(section); });
      }, { passive: true });
    });

    section.addEventListener('click', function (event) {
      var tab = event.target.closest('[data-tab-target]');
      if (tab) {
        selectTab(section, tab, false);
        return;
      }
      if (event.target.closest('[data-collection-previous]')) scrollRail(section, -1);
      if (event.target.closest('[data-collection-next]')) scrollRail(section, 1);
    });

    section.addEventListener('keydown', function (event) {
      var tab = event.target.closest('[data-tab-target]');
      if (!tab || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
      event.preventDefault();
      var tabs = Array.prototype.slice.call(section.querySelectorAll('[data-tab-target]'));
      var current = tabs.indexOf(tab);
      var direction = event.key === 'ArrowRight' ? 1 : -1;
      var next = tabs[(current + direction + tabs.length) % tabs.length];
      selectTab(section, next, true);
    });

    updateArrows(section);
  }

  function initializeAll(root) {
    var scope = root || document;
    if (scope.matches && scope.matches('[data-tabbed-collection-list]')) initializeSection(scope);
    scope.querySelectorAll('[data-tabbed-collection-list]').forEach(initializeSection);
  }

  initializeAll(document);
  window.addEventListener('resize', function () {
    document.querySelectorAll('[data-tabbed-collection-list]').forEach(updateArrows);
  });
  document.addEventListener('shopify:section:load', function (event) {
    initializeAll(event.target);
  });
})();

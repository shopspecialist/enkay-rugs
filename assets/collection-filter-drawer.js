(function () {
  function initializeDrawer(drawer) {
    if (!drawer || drawer.dataset.initialized === "true") return;
    var section = drawer.closest(".collection-grid-section");
    var trigger = section && section.querySelector("[data-collection-filter-open]");
    var panel = drawer.querySelector(".collection-filter-drawer__panel");
    var closeButtons = drawer.querySelectorAll("[data-collection-filter-close]");
    var lastFocusedElement = null;

    if (!trigger || !panel) return;
    drawer.dataset.initialized = "true";

    function openDrawer() {
      lastFocusedElement = document.activeElement;
      drawer.classList.add("is-open");
      trigger.setAttribute("aria-expanded", "true");
      document.documentElement.classList.add("collection-filter-drawer-open");
      panel.focus();
    }

    function closeDrawer() {
      drawer.classList.remove("is-open");
      trigger.setAttribute("aria-expanded", "false");
      document.documentElement.classList.remove("collection-filter-drawer-open");
      if (lastFocusedElement && typeof lastFocusedElement.focus === "function") lastFocusedElement.focus();
    }

    trigger.addEventListener("click", openDrawer);
    closeButtons.forEach(function (button) { button.addEventListener("click", closeDrawer); });
    drawer.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeDrawer();
    });
  }

  function initialize(root) {
    (root || document).querySelectorAll("[data-collection-filter-drawer]").forEach(initializeDrawer);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { initialize(document); });
  else initialize(document);
  document.addEventListener("shopify:section:load", function (event) { initialize(event.target); });
})();

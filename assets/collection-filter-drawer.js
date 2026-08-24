(function () {
  function initializeDrawer(drawer) {
    if (!drawer || drawer.dataset.initialized === "true") return;
    var section = drawer.closest(".collection-grid-section");
    var trigger = section && section.querySelector("[data-collection-filter-open]");
    var panel = drawer.querySelector(".collection-filter-drawer__panel");
    var form = drawer.querySelector(".collection-filter-drawer__form");
    var closeButtons = drawer.querySelectorAll("[data-collection-filter-close]");
    var availabilityFilters = drawer.querySelectorAll("[data-collection-availability-filter]");
    var minimumPrice = drawer.querySelector("[data-collection-price-min]");
    var maximumPrice = drawer.querySelector("[data-collection-price-max]");
    var priceError = drawer.querySelector("[data-collection-price-error]");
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

    function validatePriceRange() {
      if (!minimumPrice || !maximumPrice) return true;
      var hasMinimum = minimumPrice.value !== "";
      var hasMaximum = maximumPrice.value !== "";
      var isValid = !hasMinimum || !hasMaximum || Number(minimumPrice.value) <= Number(maximumPrice.value);

      minimumPrice.setCustomValidity(isValid ? "" : "Minimum price cannot be greater than maximum price.");
      maximumPrice.setCustomValidity(isValid ? "" : "Maximum price cannot be less than minimum price.");
      minimumPrice.setAttribute("aria-invalid", isValid ? "false" : "true");
      maximumPrice.setAttribute("aria-invalid", isValid ? "false" : "true");
      if (priceError) priceError.hidden = isValid;
      return isValid;
    }

    if (minimumPrice && maximumPrice) {
      minimumPrice.addEventListener("input", validatePriceRange);
      maximumPrice.addEventListener("input", validatePriceRange);
      validatePriceRange();
    }

    if (form) {
      form.addEventListener("submit", function (event) {
        if (!validatePriceRange()) {
          event.preventDefault();
          minimumPrice.focus();
        }
      });
    }

    availabilityFilters.forEach(function (filter) {
      filter.addEventListener("change", function () {
        if (filter.checked) {
          availabilityFilters.forEach(function (otherFilter) {
            if (otherFilter !== filter) otherFilter.checked = false;
          });
        }

        if (form) form.requestSubmit();
      });
    });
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

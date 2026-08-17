(function () {
  function initializeButton(button) {
    if (!button || button.dataset.initialized === "true") return;
    button.dataset.initialized = "true";

    button.addEventListener("click", function () {
      var nextUrl = button.dataset.nextUrl;
      var section = button.closest(".collection-grid-section");
      var grid = section && section.querySelector(".collection-grid__grid > .row");
      var wrapper = button.closest("[data-collection-show-more-wrapper]");
      if (!nextUrl || !grid || !wrapper || button.disabled) return;

      button.disabled = true;
      button.classList.add("is-loading");
      button.textContent = "Loading...";

      fetch(nextUrl, { credentials: "same-origin" })
        .then(function (response) {
          if (!response.ok) throw new Error("Unable to load more products");
          return response.text();
        })
        .then(function (html) {
          var page = new DOMParser().parseFromString(html, "text/html");
          var nextGrid = page.querySelector(".collection-grid__grid > .row");
          if (!nextGrid) throw new Error("Collection grid was not found");

          Array.prototype.forEach.call(nextGrid.children, function (item) {
            grid.appendChild(document.importNode(item, true));
          });

          var nextButton = page.querySelector("[data-collection-show-more]");
          if (nextButton && nextButton.dataset.nextUrl) {
            button.dataset.nextUrl = nextButton.dataset.nextUrl;
            button.disabled = false;
            button.classList.remove("is-loading");
            button.textContent = "Show More";
          } else {
            wrapper.remove();
          }

          document.dispatchEvent(new CustomEvent("collection:products-added", { detail: { section: section } }));
        })
        .catch(function () {
          button.disabled = false;
          button.classList.remove("is-loading");
          button.textContent = "Try Again";
        });
    });
  }

  function initialize(root) {
    (root || document).querySelectorAll("[data-collection-show-more]").forEach(initializeButton);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { initialize(document); });
  else initialize(document);
  document.addEventListener("shopify:section:load", function (event) { initialize(event.target); });
})();

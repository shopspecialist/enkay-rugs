(function () {
  function initializeSection(section) {
    if (section.dataset.threeColumnsInitialized === "true") return;
    var track = section.querySelector("[data-three-columns-track]");
    var dots = Array.prototype.slice.call(section.querySelectorAll("[data-three-columns-dot]"));
    if (!track || !dots.length) return;
    section.dataset.threeColumnsInitialized = "true";

    function setActiveDot(index) {
      dots.forEach(function (dot, dotIndex) {
        var active = dotIndex === index;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-current", active ? "true" : "false");
      });
    }

    function currentSlide() {
      if (!track.clientWidth) return 0;
      return Math.max(0, Math.min(dots.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
    }

    var scrollTimer;
    track.addEventListener("scroll", function () {
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(function () {
        setActiveDot(currentSlide());
      }, 40);
    }, { passive: true });

    dots.forEach(function (dot, index) {
      dot.addEventListener("click", function () {
        track.scrollTo({ left: track.clientWidth * index, behavior: "smooth" });
        setActiveDot(index);
      });
    });
  }

  function initialize(root) {
    var scope = root || document;
    if (scope.matches && scope.matches(".three-columns--figma")) initializeSection(scope);
    scope.querySelectorAll(".three-columns--figma").forEach(initializeSection);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { initialize(document); });
  } else {
    initialize(document);
  }
  document.addEventListener("shopify:section:load", function (event) { initialize(event.target); });
})();

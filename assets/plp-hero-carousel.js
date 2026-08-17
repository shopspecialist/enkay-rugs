(function () {
  var instances = new WeakMap();

  function createCarousel(section) {
    if (!section || instances.has(section)) return;

    var viewport = section.querySelector("[data-plp-hero-swiper]");
    var track = viewport && viewport.querySelector(".swiper-wrapper");
    var slides = track ? Array.prototype.slice.call(track.querySelectorAll("[data-plp-hero-slide]")) : [];
    var pagination = section.querySelector("[data-plp-hero-pagination]");
    if (!viewport || !track || !slides.length) return;

    var index = 0;
    var startX = 0;
    var startY = 0;
    var dragging = false;
    var moved = false;
    var timer = null;
    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var speed = reducedMotion ? 1 : Number(section.getAttribute("data-speed")) || 600;
    var shouldLoop = section.getAttribute("data-loop") === "true" && slides.length > 1;
    var shouldAutoplay = section.getAttribute("data-autoplay") === "true";
    var autoplayDelay = Number(section.getAttribute("data-autoplay-delay")) || 5000;
    var pauseOnHover = section.getAttribute("data-pause-on-hover") === "true";
    var dots = [];

    function normalize(nextIndex) {
      if (shouldLoop) return (nextIndex + slides.length) % slides.length;
      return Math.max(0, Math.min(slides.length - 1, nextIndex));
    }

    function update(nextIndex, animate) {
      index = normalize(nextIndex);
      track.style.transitionDuration = animate && !reducedMotion ? speed + "ms" : "0ms";
      track.style.transform = "translate3d(" + (-index * 100) + "%, 0, 0)";

      slides.forEach(function (slide, slideIndex) {
        var active = slideIndex === index;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", active ? "false" : "true");
      });
      section.querySelectorAll("[data-plp-hero-background]").forEach(function (background, backgroundIndex) {
        background.classList.toggle("is-active", backgroundIndex === index);
      });
      dots.forEach(function (dot, dotIndex) {
        var active = dotIndex === index;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-current", active ? "true" : "false");
      });
    }

    function stopAutoplay() {
      if (timer) window.clearInterval(timer);
      timer = null;
    }

    function startAutoplay() {
      stopAutoplay();
      if (!shouldAutoplay || slides.length < 2 || reducedMotion || document.hidden) return;
      timer = window.setInterval(function () { update(index + 1, true); }, autoplayDelay);
    }

    function restartAutoplay() {
      stopAutoplay();
      startAutoplay();
    }

    if (pagination && slides.length > 1) {
      pagination.innerHTML = "";
      slides.forEach(function (_, dotIndex) {
        var dot = document.createElement("button");
        dot.type = "button";
        dot.className = "plp-hero__pagination-dot";
        dot.setAttribute("aria-label", "Go to slide " + (dotIndex + 1));
        dot.addEventListener("click", function () {
          update(dotIndex, true);
          restartAutoplay();
        });
        pagination.appendChild(dot);
        dots.push(dot);
      });
    }

    function pointerDown(event) {
      if (slides.length < 2 || event.button > 0) return;
      dragging = true;
      moved = false;
      startX = event.clientX;
      startY = event.clientY;
      viewport.classList.add("is-dragging");
      stopAutoplay();
      if (viewport.setPointerCapture) viewport.setPointerCapture(event.pointerId);
    }

    function pointerMove(event) {
      if (!dragging) return;
      var deltaX = event.clientX - startX;
      var deltaY = event.clientY - startY;
      if (Math.abs(deltaX) <= Math.abs(deltaY)) return;
      moved = Math.abs(deltaX) > 5;
      track.style.transitionDuration = "0ms";
      track.style.transform = "translate3d(calc(" + (-index * 100) + "% + " + deltaX + "px), 0, 0)";
    }

    function pointerUp(event) {
      if (!dragging) return;
      var deltaX = event.clientX - startX;
      dragging = false;
      viewport.classList.remove("is-dragging");
      if (Math.abs(deltaX) > Math.min(80, viewport.clientWidth * 0.12)) update(index + (deltaX < 0 ? 1 : -1), true);
      else update(index, true);
      startAutoplay();
    }

    viewport.addEventListener("pointerdown", pointerDown);
    viewport.addEventListener("pointermove", pointerMove);
    viewport.addEventListener("pointerup", pointerUp);
    viewport.addEventListener("pointercancel", pointerUp);
    viewport.addEventListener("click", function (event) {
      if (moved) {
        event.preventDefault();
        event.stopPropagation();
        moved = false;
      }
    }, true);
    if (pauseOnHover) {
      viewport.addEventListener("mouseenter", stopAutoplay);
      viewport.addEventListener("mouseleave", startAutoplay);
    }
    section.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      update(index + (event.key === "ArrowRight" ? 1 : -1), true);
      restartAutoplay();
    });

    function visibilityChange() {
      if (document.hidden) stopAutoplay();
      else startAutoplay();
    }
    document.addEventListener("visibilitychange", visibilityChange);

    update(0, false);
    startAutoplay();
    section.setAttribute("data-plp-hero-initialized", "true");
    instances.set(section, {
      destroy: function () {
        stopAutoplay();
        document.removeEventListener("visibilitychange", visibilityChange);
        section.removeAttribute("data-plp-hero-initialized");
      }
    });
  }

  function initializeAll(root) {
    var scope = root || document;
    if (scope.matches && scope.matches("[data-plp-hero]")) createCarousel(scope);
    if (scope.querySelectorAll) scope.querySelectorAll("[data-plp-hero]").forEach(createCarousel);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { initializeAll(document); });
  else initializeAll(document);

  document.addEventListener("shopify:section:load", function (event) {
    initializeAll(event.target);
  });
  document.addEventListener("shopify:section:unload", function (event) {
    var sections = [];
    if (event.target.matches && event.target.matches("[data-plp-hero]")) sections.push(event.target);
    if (event.target.querySelectorAll) sections = sections.concat(Array.prototype.slice.call(event.target.querySelectorAll("[data-plp-hero]")));
    sections.forEach(function (section) {
      var instance = instances.get(section);
      if (instance) instance.destroy();
      instances.delete(section);
    });
  });
})();

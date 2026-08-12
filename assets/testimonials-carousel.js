(function () {
  function initializeTestimonials(section) {
    if (!section || section.getAttribute('data-testimonials-ready') === 'true') return;
    section.setAttribute('data-testimonials-ready', 'true');

    var slides = Array.prototype.slice.call(section.querySelectorAll('[data-testimonial-slide]'));
    var autoplaySetting = section.getAttribute('data-autoplay');
    var shouldAutoplay = autoplaySetting !== 'false' && slides.length > 1;
    var delay = Number(section.getAttribute('data-autoplay-delay')) || 5000;
    var activeIndex = 0;
    var timer = null;
    var transitionDuration = 650;

    if (!shouldAutoplay) return;

    function showSlide(index) {
      var nextIndex = (index + slides.length) % slides.length;
      var previousIndex = activeIndex;

      if (nextIndex === previousIndex) {
        slides.forEach(function (slide, slideIndex) {
          var isActive = slideIndex === nextIndex;
          slide.hidden = !isActive;
          slide.classList.toggle('is-active', isActive);
          slide.classList.remove('is-exiting');
          slide.setAttribute('aria-hidden', isActive ? 'false' : 'true');
        });
        return;
      }

      var previousSlide = slides[previousIndex];
      var nextSlide = slides[nextIndex];
      activeIndex = nextIndex;

      if (nextSlide.transitionTimer) window.clearTimeout(nextSlide.transitionTimer);
      nextSlide.hidden = false;
      nextSlide.classList.remove('is-active', 'is-exiting');
      nextSlide.setAttribute('aria-hidden', 'false');
      void nextSlide.offsetWidth;

      previousSlide.classList.remove('is-active');
      previousSlide.classList.add('is-exiting');
      previousSlide.setAttribute('aria-hidden', 'true');
      nextSlide.classList.add('is-active');

      previousSlide.transitionTimer = window.setTimeout(function () {
        previousSlide.hidden = true;
        previousSlide.classList.remove('is-exiting');
        previousSlide.transitionTimer = null;
      }, transitionDuration);

      slides.forEach(function (slide, slideIndex) {
        if (slideIndex !== previousIndex && slideIndex !== nextIndex) {
          slide.hidden = true;
          slide.classList.remove('is-active', 'is-exiting');
          slide.setAttribute('aria-hidden', 'true');
        }
      });
    }

    function stop() {
      if (timer) window.clearTimeout(timer);
      timer = null;
    }

    function start() {
      stop();
      if (document.hidden || !section.isConnected) return;
      timer = window.setTimeout(function () {
        showSlide(activeIndex + 1);
        start();
      }, delay);
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else start();
    });

    document.addEventListener('shopify:section:unload', function (event) {
      if (event.target === section || event.target.contains(section)) stop();
    });

    showSlide(0);
    start();
  }

  function initializeAll(root) {
    var scope = root || document;
    if (scope.matches && scope.matches('[data-testimonials-section]')) initializeTestimonials(scope);
    scope.querySelectorAll('[data-testimonials-section]').forEach(initializeTestimonials);
  }

  initializeAll(document);
  document.addEventListener('shopify:section:load', function (event) { initializeAll(event.target); });
})();

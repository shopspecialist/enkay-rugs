(function () {
  if (window.enkayDesignStoriesInitialized) return;
  window.enkayDesignStoriesInitialized = true;

  function initializeSection(section) {
    if (!section || section.getAttribute('data-design-stories-ready') === 'true') return;
    section.setAttribute('data-design-stories-ready', 'true');

    var slides = Array.prototype.slice.call(section.querySelectorAll('[data-story-slide]'));
    var contents = Array.prototype.slice.call(section.querySelectorAll('[data-story-content]'));
    var previous = section.querySelector('[data-story-previous]');
    var next = section.querySelector('[data-story-next]');
    var stage = section.querySelector('[data-story-stage]');
    var progress = section.querySelector('[data-story-progress]');
    var activeIndex = 0;
    var pointerStart = null;
    var suppressClick = false;
    var autoplayTimer = null;
    var autoplay = section.getAttribute('data-autoplay') === 'true';
    var autoplayDelay = Number(section.getAttribute('data-autoplay-delay')) || 4000;

    if (!slides.length) return;

    function circularPosition(index) {
      var position = index - activeIndex;
      var half = slides.length / 2;
      if (position > half) position -= slides.length;
      if (position < -half) position += slides.length;
      return position;
    }

    function render() {
      slides.forEach(function (slide, index) {
        var position = circularPosition(index);
        var distance = Math.abs(position);
        var visible = distance <= 3;
        var previousPosition = Number(slide.getAttribute('data-story-position'));
        var wrapped = slides.length > 2 && slide.hasAttribute('data-story-position') && Math.abs(previousPosition - position) >= slides.length - 1;
        slide.style.setProperty('--story-position', position);
        slide.style.setProperty('--story-distance', distance);
        slide.setAttribute('data-story-position', String(position));
        slide.setAttribute('data-story-depth', String(Math.min(distance, 3)));
        slide.style.removeProperty('z-index');
        slide.style.opacity = visible ? '1' : '0';
        slide.style.pointerEvents = visible ? 'auto' : 'none';
        slide.classList.toggle('is-active', index === activeIndex);
        slide.classList.toggle('is-wrapping', wrapped);
        slide.setAttribute('aria-current', index === activeIndex ? 'true' : 'false');
        slide.setAttribute('tabindex', index === activeIndex ? '0' : '-1');
        if (wrapped) {
          if (slide.storyWrapTimer) window.clearTimeout(slide.storyWrapTimer);
          slide.storyWrapTimer = window.setTimeout(function () {
            slide.classList.remove('is-wrapping');
            slide.storyWrapTimer = null;
          }, 1400);
        }
      });

      contents.forEach(function (content) {
        content.hidden = Number(content.getAttribute('data-story-index')) !== activeIndex;
      });

      if (progress) {
        progress.style.setProperty('--story-count', slides.length);
        progress.style.setProperty('--story-progress-index', activeIndex);
        progress.setAttribute('aria-valuemax', String(slides.length));
        progress.setAttribute('aria-valuenow', String(activeIndex + 1));
      }

      var disabled = slides.length < 2;
      if (previous) previous.disabled = disabled;
      if (next) next.disabled = disabled;
    }

    function goTo(index) {
      activeIndex = (index + slides.length) % slides.length;
      render();
    }

    function stopAutoplay() {
      if (autoplayTimer) window.clearInterval(autoplayTimer);
      autoplayTimer = null;
    }

    function startAutoplay() {
      stopAutoplay();
      if (!autoplay || slides.length < 2 || document.hidden) return;
      autoplayTimer = window.setInterval(function () {
        goTo(activeIndex + 1);
      }, autoplayDelay);
    }

    function navigateTo(index) {
      goTo(index);
      startAutoplay();
    }

    if (previous) previous.addEventListener('click', function () { navigateTo(activeIndex - 1); });
    if (next) next.addEventListener('click', function () { navigateTo(activeIndex + 1); });

    slides.forEach(function (slide, index) {
      slide.addEventListener('click', function () {
        if (!suppressClick) navigateTo(index);
      });
    });

    section.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        navigateTo(activeIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        navigateTo(activeIndex + 1);
      }
    });

    if (stage) {
      stage.addEventListener('pointerdown', function (event) {
        stopAutoplay();
        pointerStart = event.clientX;
        stage.classList.add('is-dragging');
        stage.setPointerCapture(event.pointerId);
      });

      stage.addEventListener('pointerup', function (event) {
        if (pointerStart !== null) {
          var distance = event.clientX - pointerStart;
          if (Math.abs(distance) > 35) {
            suppressClick = true;
            goTo(activeIndex + (distance < 0 ? 1 : -1));
            window.setTimeout(function () { suppressClick = false; }, 0);
          }
        }
        pointerStart = null;
        stage.classList.remove('is-dragging');
        startAutoplay();
      });

      stage.addEventListener('pointercancel', function () {
        pointerStart = null;
        stage.classList.remove('is-dragging');
        startAutoplay();
      });
    }

    render();
    startAutoplay();

    section.addEventListener('focusin', stopAutoplay);
    section.addEventListener('focusout', startAutoplay);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopAutoplay();
      else startAutoplay();
    });
  }

  function initializeAll(root) {
    var scope = root || document;
    if (scope.matches && scope.matches('[data-design-stories]')) initializeSection(scope);
    scope.querySelectorAll('[data-design-stories]').forEach(initializeSection);
  }

  initializeAll(document);
  document.addEventListener('shopify:section:load', function (event) {
    initializeAll(event.target);
  });
})();

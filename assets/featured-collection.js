(function () {
  if (window.enkayFeaturedCollectionInitialized) return;
  window.enkayFeaturedCollectionInitialized = true;

  function getSection(element) {
    return element.closest('.featured-collection[data-section-id]');
  }

  function getProductCard(element) {
    return element.closest('[data-product-card]');
  }

  function setSelectedSwatch(card, swatch) {
    if (!card || !swatch) return;

    var variantUrl = swatch.getAttribute('data-variant-url');
    if (variantUrl) {
      card.querySelectorAll('[data-product-link]').forEach(function (link) {
        link.href = variantUrl;
      });
    }

    card.querySelectorAll('.featured-product-card__swatch').forEach(function (button) {
      var isSelected = button === swatch;
      button.classList.toggle('is-selected', isSelected);
      button.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    });
  }

  function selectSwatch(swatch) {
    var card = swatch.closest('[data-product-card]');
    if (!card) return;

    var image = card.querySelector('[data-product-image]');
    var nextImageSrc = swatch.getAttribute('data-image-src');
    var nextImageId = swatch.getAttribute('data-image-id');
    var slider = card.querySelector('[data-product-image-slider]');
    var galleryImages = slider ? Array.prototype.slice.call(slider.querySelectorAll('[data-media-id]')) : [];
    var matchingImageIndex = galleryImages.findIndex(function (galleryImage) {
      return galleryImage.getAttribute('data-media-id') === nextImageId;
    });

    if (matchingImageIndex >= 0) {
      showProductImage(slider, matchingImageIndex, false);
    } else if (image && nextImageSrc) {
      var preloadedImage = new Image();

      preloadedImage.onload = function () {
        image.removeAttribute('srcset');
        image.removeAttribute('sizes');
        image.src = nextImageSrc;
        image.alt = swatch.getAttribute('data-image-alt') || image.alt;
      };
      preloadedImage.src = nextImageSrc;
      if (slider) showProductImage(slider, 0, false);
    }

    setSelectedSwatch(card, swatch);
  }

  function toggleSwatches(toggle) {
    var card = toggle.closest('[data-product-card]');
    var row = toggle.closest('[data-swatch-row]') || (card && card.querySelector('[data-swatch-row]'));
    if (!row) return;

    var expanded = toggle.getAttribute('aria-expanded') !== 'true';
    row.classList.toggle('is-expanded', expanded);
    toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    toggle.setAttribute('aria-label', expanded ? 'Hide additional colors' : 'Show all colors');

    if (card) {
      card.querySelectorAll('[data-swatch-toggle]').forEach(function (button) {
        button.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        button.setAttribute('aria-label', expanded ? 'Hide additional colors' : 'Show all colors');
        var buttonSymbol = button.querySelector('[data-toggle-symbol]');
        if (buttonSymbol) buttonSymbol.textContent = expanded ? '\u2212' : '+';
      });
    }

    if (!expanded) {
      var selectedExtra = row.querySelector('.featured-product-card__swatch.is-selected.is-extra');
      var firstSwatch = row.querySelector('.featured-product-card__swatch--initial') ||
        row.querySelector('.featured-product-card__swatch');
      if (selectedExtra && firstSwatch) selectSwatch(firstSwatch);
    }
  }

  function moveCarousel(button, direction) {
    var section = getSection(button);
    var track = section && section.querySelector('[data-featured-collection-track]');
    if (!track) return;

    var step = track.clientWidth * 0.75;
    var maximumScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    var targetScroll = track.scrollLeft + (step * direction);

    if (direction > 0 && maximumScroll - targetScroll < step) targetScroll = maximumScroll;
    if (direction < 0 && targetScroll < step) targetScroll = 0;

    track.scrollTo({
      left: Math.max(0, Math.min(maximumScroll, targetScroll)),
      behavior: 'smooth'
    });
  }

  function updateCarouselControls(section) {
    var track = section && section.querySelector('[data-featured-collection-track]');
    var previous = section && section.querySelector('[data-carousel-previous]');
    var next = section && section.querySelector('[data-carousel-next]');
    if (!previous || !next) return;

    if (!track) {
      previous.disabled = true;
      next.disabled = true;
      return;
    }

    var tolerance = 2;
    var maximumScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    previous.disabled = track.scrollLeft <= tolerance;
    next.disabled = track.scrollLeft >= maximumScroll - tolerance;
  }

  function updateAllCarouselControls(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var sections = scope.matches && scope.matches('.featured-collection[data-section-id]')
      ? [scope]
      : scope.querySelectorAll('.featured-collection[data-section-id]');

    Array.prototype.forEach.call(sections, updateCarouselControls);
  }

  function showProductImage(slider, index, syncSwatch) {
    var track = slider && slider.querySelector('[data-product-image-track]');
    var images = track ? track.querySelectorAll('.featured-product-card__image') : [];
    if (!track || !images.length) return;

    var nextIndex = (index + images.length) % images.length;
    slider.setAttribute('data-image-index', String(nextIndex));
    track.style.transform = 'translate3d(' + (-nextIndex * 100) + '%, 0, 0)';

    var scrollbar = slider.querySelector('[data-image-scrollbar]');
    if (scrollbar) {
      scrollbar.style.setProperty('--image-index', nextIndex);
      scrollbar.setAttribute('aria-valuenow', String(nextIndex + 1));
    }

    var status = slider.querySelector('[data-image-status]');
    if (status) status.textContent = 'Image ' + (nextIndex + 1) + ' of ' + images.length;

    if (syncSwatch !== false) {
      var card = getProductCard(slider);
      var mediaId = images[nextIndex].getAttribute('data-media-id');
      var matchingSwatch = card && mediaId
        ? Array.prototype.find.call(card.querySelectorAll('.featured-product-card__swatch'), function (swatch) {
            return swatch.getAttribute('data-image-id') === mediaId;
          })
        : null;
      if (matchingSwatch) setSelectedSwatch(card, matchingSwatch);
    }
  }

  function selectImageFromScrollbar(scrollbar, clientX) {
    var slider = scrollbar.closest('[data-product-image-slider]');
    var bounds = scrollbar.getBoundingClientRect();
    var count = Number(scrollbar.getAttribute('aria-valuemax')) || 1;
    if (!slider || !bounds.width) return;
    var ratio = Math.max(0, Math.min(0.9999, (clientX - bounds.left) / bounds.width));
    showProductImage(slider, Math.floor(ratio * count));
  }

  var activeSwipe = null;
  var activeScrollbar = null;
  var activeTouch = null;

  document.addEventListener('click', function (event) {
    var scrollbar = event.target.closest('[data-image-scrollbar]');
    if (scrollbar && getProductCard(scrollbar)) {
      event.preventDefault();
      event.stopPropagation();
      selectImageFromScrollbar(scrollbar, event.clientX);
      return;
    }

    var imageLink = event.target.closest('[data-product-image-slider] [data-product-link]');
    if (imageLink) {
      var imageSlider = imageLink.closest('[data-product-image-slider]');
      if (imageSlider && imageSlider.getAttribute('data-image-dragged') === 'true') {
        event.preventDefault();
        imageSlider.removeAttribute('data-image-dragged');
        return;
      }
    }

    var swatch = event.target.closest('.featured-product-card__swatch');
    if (swatch && getProductCard(swatch)) {
      event.preventDefault();
      selectSwatch(swatch);
      return;
    }

    var toggle = event.target.closest('[data-swatch-toggle]');
    if (toggle && getProductCard(toggle)) {
      event.preventDefault();
      toggleSwatches(toggle);
      return;
    }

    var previous = event.target.closest('[data-carousel-previous]');
    if (previous && getSection(previous)) {
      moveCarousel(previous, -1);
      return;
    }

    var next = event.target.closest('[data-carousel-next]');
    if (next && getSection(next)) moveCarousel(next, 1);
  });

  document.addEventListener('pointerdown', function (event) {
    var scrollbar = event.target.closest('[data-image-scrollbar]');
    if (scrollbar && getProductCard(scrollbar)) {
      event.preventDefault();
      if (scrollbar.setPointerCapture) scrollbar.setPointerCapture(event.pointerId);
      activeScrollbar = { scrollbar: scrollbar, pointerId: event.pointerId };
      selectImageFromScrollbar(scrollbar, event.clientX);
      return;
    }

    var slider = event.target.closest('[data-product-image-slider]');
    if (!slider || !getProductCard(slider)) return;
    if (event.pointerType !== 'mouse' && slider.setPointerCapture) slider.setPointerCapture(event.pointerId);
    slider.classList.add('is-dragging');
    activeSwipe = {
      slider: slider,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      currentX: event.clientX,
      currentY: event.clientY,
      horizontal: false
    };
  });

  document.addEventListener('pointermove', function (event) {
    if (activeScrollbar && activeScrollbar.pointerId === event.pointerId) {
      event.preventDefault();
      selectImageFromScrollbar(activeScrollbar.scrollbar, event.clientX);
      return;
    }

    if (!activeSwipe || activeSwipe.pointerId !== event.pointerId) return;
    activeSwipe.currentX = event.clientX;
    activeSwipe.currentY = event.clientY;
    var distanceX = activeSwipe.currentX - activeSwipe.startX;
    var distanceY = activeSwipe.currentY - activeSwipe.startY;
    if (!activeSwipe.horizontal && Math.abs(distanceX) > 8 && Math.abs(distanceX) > Math.abs(distanceY)) {
      activeSwipe.horizontal = true;
    }
    if (activeSwipe.horizontal && event.cancelable) event.preventDefault();
  });

  function finishPointerSwipe() {
    if (!activeSwipe) return;
    var distanceX = activeSwipe.currentX - activeSwipe.startX;
    var distanceY = activeSwipe.currentY - activeSwipe.startY;
    if (Math.abs(distanceX) > 35 && Math.abs(distanceX) > Math.abs(distanceY)) {
      activeSwipe.slider.setAttribute('data-image-dragged', 'true');
      var currentIndex = Number(activeSwipe.slider.getAttribute('data-image-index')) || 0;
      showProductImage(activeSwipe.slider, currentIndex + (distanceX < 0 ? 1 : -1));
    }
    activeSwipe.slider.classList.remove('is-dragging');
    activeSwipe = null;
  }

  document.addEventListener('pointerup', function (event) {
    if (activeScrollbar && activeScrollbar.pointerId === event.pointerId) {
      if (activeScrollbar.scrollbar.releasePointerCapture && activeScrollbar.scrollbar.hasPointerCapture(event.pointerId)) {
        activeScrollbar.scrollbar.releasePointerCapture(event.pointerId);
      }
      activeScrollbar = null;
      return;
    }

    if (!activeSwipe || activeSwipe.pointerId !== event.pointerId) return;
    activeSwipe.currentX = event.clientX;
    activeSwipe.currentY = event.clientY;
    if (activeSwipe.slider.releasePointerCapture && activeSwipe.slider.hasPointerCapture(event.pointerId)) {
      activeSwipe.slider.releasePointerCapture(event.pointerId);
    }
    finishPointerSwipe();
  });

  document.addEventListener('pointercancel', function () {
    finishPointerSwipe();
    activeScrollbar = null;
  });

  document.addEventListener('touchstart', function (event) {
    if (window.PointerEvent) return;
    var slider = event.target.closest('[data-product-image-slider]');
    if (!slider || !getProductCard(slider) || event.target.closest('[data-image-scrollbar]')) return;
    var touch = event.touches[0];
    if (!touch) return;
    activeTouch = {
      slider: slider,
      identifier: touch.identifier,
      startX: touch.clientX,
      startY: touch.clientY,
      currentX: touch.clientX,
      currentY: touch.clientY,
      horizontal: false
    };
  }, { passive: true });

  document.addEventListener('touchmove', function (event) {
    if (!activeTouch) return;
    var touch = Array.prototype.find.call(event.touches, function (item) {
      return item.identifier === activeTouch.identifier;
    });
    if (!touch) return;

    activeTouch.currentX = touch.clientX;
    activeTouch.currentY = touch.clientY;
    var distanceX = activeTouch.currentX - activeTouch.startX;
    var distanceY = activeTouch.currentY - activeTouch.startY;
    if (!activeTouch.horizontal && Math.abs(distanceX) > 8 && Math.abs(distanceX) > Math.abs(distanceY)) {
      activeTouch.horizontal = true;
    }
    if (activeTouch.horizontal) event.preventDefault();
  }, { passive: false });

  document.addEventListener('touchend', function (event) {
    if (!activeTouch) return;
    var endedTouch = Array.prototype.find.call(event.changedTouches, function (item) {
      return item.identifier === activeTouch.identifier;
    });
    if (endedTouch) {
      activeTouch.currentX = endedTouch.clientX;
      activeTouch.currentY = endedTouch.clientY;
    }

    var distanceX = activeTouch.currentX - activeTouch.startX;
    var distanceY = activeTouch.currentY - activeTouch.startY;
    if (Math.abs(distanceX) > 35 && Math.abs(distanceX) > Math.abs(distanceY)) {
      var currentIndex = Number(activeTouch.slider.getAttribute('data-image-index')) || 0;
      activeTouch.slider.setAttribute('data-image-dragged', 'true');
      showProductImage(activeTouch.slider, currentIndex + (distanceX < 0 ? 1 : -1));
    }
    activeTouch = null;
  }, { passive: true });

  document.addEventListener('touchcancel', function () {
    activeTouch = null;
  }, { passive: true });

  document.addEventListener('dragstart', function (event) {
    if (event.target.closest('[data-product-image-slider]')) event.preventDefault();
  });

  document.addEventListener('scroll', function (event) {
    if (!event.target.matches || !event.target.matches('[data-featured-collection-track]')) return;
    updateCarouselControls(getSection(event.target));
  }, true);

  document.addEventListener('shopify:section:load', function (event) {
    updateAllCarouselControls(event.target);
  });

  window.addEventListener('resize', function () {
    updateAllCarouselControls(document);
  });

  document.addEventListener('keydown', function (event) {
    var scrollbar = event.target.closest('[data-image-scrollbar]');
    if (!scrollbar || !getProductCard(scrollbar)) return;
    var slider = scrollbar.closest('[data-product-image-slider]');
    var index = Number(slider.getAttribute('data-image-index')) || 0;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showProductImage(slider, index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      showProductImage(slider, index + 1);
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      updateAllCarouselControls(document);
    });
  } else {
    updateAllCarouselControls(document);
  }
})();

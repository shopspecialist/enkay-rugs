(function () {
  if (window.enkayHeroFeaturedProductsInitialized) return;
  window.enkayHeroFeaturedProductsInitialized = true;

  function getHeroSection(element) {
    return element.closest('.shopify-section.hero-section') || element.closest('[id^="shopify-section-"]');
  }

  function closePanel(section) {
    var panel = section.querySelector('[data-featured-products-panel]');
    var toggle = section.querySelector('[data-featured-products-toggle]');
    if (!panel || !toggle) return;
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    var symbol = toggle.querySelector('[data-featured-products-symbol]');
    if (symbol) symbol.textContent = '+';
  }

  function syncFeaturedProducts(section) {
    var featuredProducts = section.querySelector('[data-hero-featured-products]');
    var groups = Array.prototype.slice.call(section.querySelectorAll('[data-featured-products-group]'));
    if (!featuredProducts || !groups.length) return;

    var slides = Array.prototype.slice.call(section.querySelectorAll('.hero__slide'));
    var activeIndex = slides.findIndex(function (slide) {
      return slide.classList.contains('swiper-slide-active');
    });
    if (activeIndex < 0) activeIndex = 0;

    var activeGroup = groups.find(function (group) {
      return Number(group.getAttribute('data-slide-index')) === activeIndex;
    });
    groups.forEach(function (group) {
      group.hidden = group !== activeGroup;
    });

    var hasProducts = Boolean(activeGroup && activeGroup.querySelector('[data-hero-product-card]'));
    featuredProducts.hidden = !hasProducts;
    if (!hasProducts) {
      closePanel(section);
      return;
    }

    var panel = section.querySelector('[data-featured-products-panel]');
    var toggle = section.querySelector('[data-featured-products-toggle]');
    var isMobile = window.matchMedia('(max-width: 767px)').matches;
    var wasMobile = section.getAttribute('data-hero-featured-products-mobile') === 'true';

    if (isMobile) {
      if (panel) panel.hidden = false;
      if (toggle) toggle.setAttribute('aria-expanded', 'true');
    } else if (wasMobile) {
      closePanel(section);
    }
    section.setAttribute('data-hero-featured-products-mobile', isMobile ? 'true' : 'false');
  }

  function initializeSection(section) {
    if (!section || section.getAttribute('data-hero-featured-products-ready') === 'true') return;
    if (!section.querySelector('[data-hero-featured-products]')) return;
    section.setAttribute('data-hero-featured-products-ready', 'true');

    new MutationObserver(function () {
      syncFeaturedProducts(section);
    }).observe(section, {
      attributes: true,
      attributeFilter: ['class'],
      childList: true,
      subtree: true
    });
    syncFeaturedProducts(section);
  }

  function initializeAll(root) {
    var scope = root || document;
    if (scope.matches && scope.matches('.shopify-section.hero-section')) initializeSection(scope);
    scope.querySelectorAll('.shopify-section.hero-section').forEach(initializeSection);
  }

  document.addEventListener('click', function (event) {
    var toggle = event.target.closest('[data-featured-products-toggle]');
    if (toggle) {
      event.preventDefault();
      var featuredProducts = toggle.closest('[data-hero-featured-products]');
      var section = getHeroSection(toggle);
      var panel = featuredProducts
        ? featuredProducts.querySelector('[data-featured-products-panel]')
        : section && section.querySelector('[data-featured-products-panel]');
      if (!panel) return;

      var expanded = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      panel.hidden = !expanded;
      var symbol = toggle.querySelector('[data-featured-products-symbol]');
      if (symbol) symbol.textContent = expanded ? '\u2212' : '+';
      return;
    }

    var swatchesToggle = event.target.closest('[data-hero-swatches-toggle]');
    if (swatchesToggle) {
      event.preventDefault();
      var swatches = swatchesToggle.closest('.hero-featured-product__swatches');
      if (!swatches) return;

      var swatchesExpanded = swatchesToggle.getAttribute('aria-expanded') !== 'true';
      swatchesToggle.setAttribute('aria-expanded', swatchesExpanded ? 'true' : 'false');
      swatches.classList.toggle('is-expanded', swatchesExpanded);
      swatchesToggle.textContent = swatchesExpanded
        ? 'Show less'
        : swatchesToggle.getAttribute('data-more-label');
      return;
    }

    var swatch = event.target.closest('[data-hero-swatch]');
    if (!swatch) return;
    event.preventDefault();

    var card = swatch.closest('[data-hero-product-card]');
    if (!card) return;
    var image = card.querySelector('[data-hero-product-image]');
    var imageSrc = swatch.getAttribute('data-image-src');
    if (image && imageSrc) {
      image.style.opacity = '0';
      var preload = new Image();
      preload.onload = function () {
        image.removeAttribute('srcset');
        image.removeAttribute('sizes');
        image.src = imageSrc;
        image.alt = swatch.getAttribute('data-image-alt') || image.alt;
        image.style.opacity = '1';
      };
      preload.onerror = function () {
        image.style.opacity = '1';
      };
      preload.src = imageSrc;
    }

    var variantUrl = swatch.getAttribute('data-variant-url');
    card.querySelectorAll('[data-hero-product-link]').forEach(function (link) {
      if (variantUrl) link.href = variantUrl;
    });
    var price = card.querySelector('[data-hero-product-price]');
    var variantPrice = swatch.getAttribute('data-variant-price');
    if (price && variantPrice) price.textContent = variantPrice;
    card.querySelectorAll('[data-hero-swatch]').forEach(function (button) {
      var selected = button === swatch;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
  });

  initializeAll(document);
  window.addEventListener('resize', function () {
    document.querySelectorAll('.shopify-section.hero-section').forEach(syncFeaturedProducts);
  });
  document.addEventListener('shopify:section:load', function (event) {
    initializeAll(event.target);
  });
})();

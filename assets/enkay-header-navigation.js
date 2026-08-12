(() => {
  const initializeHeader = (header) => {
  if (!header || header.dataset.headerInitialized === 'true') return;
  header.dataset.headerInitialized = 'true';

  const navs = header.querySelectorAll('[data-desktop-navigation]');

  navs.forEach((nav) => {
    const items = [...nav.querySelectorAll('.enkay-desktop-navigation__item.has-dropdown')];
    let closeTimer;

    const closeAll = (except) => items.forEach((item) => {
      if (item === except) return;
      item.classList.remove('is-open');
      item.querySelector(':scope > a')?.setAttribute('aria-expanded', 'false');
    });

    items.forEach((item) => {
      const trigger = item.querySelector(':scope > a');
      const childTriggers = [...item.querySelectorAll('[data-mega-child-trigger]')];
      const childPanels = [...item.querySelectorAll('[data-mega-child-panel]')];
      const open = () => {
        window.clearTimeout(closeTimer);
        closeAll(item);
        item.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      };
      const scheduleClose = () => {
        closeTimer = window.setTimeout(() => closeAll(), 140);
      };

      item.addEventListener('mouseenter', open);
      item.addEventListener('mouseleave', scheduleClose);
      item.addEventListener('focusin', open);
      item.addEventListener('focusout', (event) => {
        if (!item.contains(event.relatedTarget)) scheduleClose();
      });

      childTriggers.forEach((childTrigger) => {
        childTrigger.addEventListener('click', () => {
          const target = childTrigger.dataset.megaChildTrigger;
          childTriggers.forEach((button) => {
            const active = button === childTrigger;
            button.classList.toggle('is-active', active);
            button.setAttribute('aria-expanded', active ? 'true' : 'false');
          });
          childPanels.forEach((panel) => {
            panel.hidden = panel.dataset.megaChildPanel !== target;
          });
        });
      });
    });

    document.addEventListener('click', (event) => {
      if (!nav.contains(event.target)) closeAll();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeAll();
    });
  });

  header.querySelectorAll('[data-mobile-navigation]').forEach((navigation) => {
    const openButton = navigation.querySelector('[data-mobile-open]');
    const drawer = navigation.querySelector('[data-mobile-drawer]');
    const overlay = navigation.querySelector('[data-mobile-overlay]');
    const panels = [...navigation.querySelectorAll('[data-mobile-panel]')];

    const showPanel = (name, direction = 'forward') => {
      const currentPanel = panels.find((panel) => panel.classList.contains('is-active'));
      const nextPanel = panels.find((panel) => panel.dataset.mobilePanel === name);
      if (!nextPanel || nextPanel === currentPanel) return;

      const enteringClass = direction === 'back' ? 'is-entering-left' : 'is-entering-right';
      const leavingClass = direction === 'back' ? 'is-leaving-right' : 'is-leaving-left';
      nextPanel.classList.add(enteringClass);
      nextPanel.getBoundingClientRect();
      currentPanel?.classList.remove('is-active');
      currentPanel?.classList.add(leavingClass);
      nextPanel.classList.remove(enteringClass);
      nextPanel.classList.add('is-active');
      window.setTimeout(() => currentPanel?.classList.remove(leavingClass), 300);
      drawer.scrollTop = 0;
    };
    const openDrawer = () => {
      showPanel('root');
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      overlay.hidden = false;
      openButton.setAttribute('aria-expanded', 'true');
      document.documentElement.classList.add('mobile-navigation-open');
    };
    const closeDrawer = () => {
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      overlay.hidden = true;
      openButton.setAttribute('aria-expanded', 'false');
      document.documentElement.classList.remove('mobile-navigation-open');
      openButton.focus();
    };

    openButton?.addEventListener('click', openDrawer);
    overlay?.addEventListener('click', closeDrawer);
    navigation.querySelectorAll('[data-mobile-close]').forEach((button) => button.addEventListener('click', closeDrawer));
    navigation.querySelectorAll('[data-mobile-target]').forEach((button) => {
      button.addEventListener('click', () => showPanel(button.dataset.mobileTarget, button.hasAttribute('data-mobile-back') ? 'back' : 'forward'));
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && drawer.classList.contains('is-open')) closeDrawer();
    });
  });

  const search = header.querySelector('[data-header-search]');
  const searchButton = header.querySelector('[data-header-search-open]');
  const searchInput = header.querySelector('[data-header-search-input]');
  const openSearch = () => {
    search.hidden = false;
    searchButton.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('header-search-open');
    window.requestAnimationFrame(() => searchInput?.focus());
  };
  const closeSearch = () => {
    search.hidden = true;
    searchButton.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('header-search-open');
    searchButton.focus();
  };

  searchButton?.addEventListener('click', openSearch);
  search?.querySelectorAll('[data-header-search-close]').forEach((button) => button.addEventListener('click', closeSearch));

  header.querySelector('[data-header-cart-open]')?.addEventListener('click', () => {
    const store = document.querySelector('#app')?.__vue__?.$store;
    if (store) store.dispatch('cart/openSidecart');
    else window.location.assign('/cart');
  });

  const connectCartCount = () => {
    const store = document.querySelector('#app')?.__vue__?.$store;
    if (!store) return;
    const updateCartCount = () => {
      const count = store.state.cart?.item_count || 0;
      const countElement = header.querySelector('[data-header-cart-count]');
      if (!countElement) return;
      countElement.classList.toggle('cart-link__quantity--none', count < 1);
      countElement.innerHTML = count > 0 ? `<span class="cart-link__count">${count}</span>` : '';
    };
    store.subscribe(updateCartCount);
    updateCartCount();
  };
  if (document.readyState === 'complete') connectCartCount();
  else window.addEventListener('load', connectCartCount, { once: true });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && search && !search.hidden) closeSearch();
  });
  };

  document.querySelectorAll('[data-enkay-header]').forEach(initializeHeader);
  document.addEventListener('shopify:section:load', (event) => {
    const header = event.target?.matches?.('[data-enkay-header]')
      ? event.target
      : event.target?.querySelector?.('[data-enkay-header]');
    initializeHeader(header);
  });
})();

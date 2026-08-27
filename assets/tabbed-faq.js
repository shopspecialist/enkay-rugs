(function () {
class TabbedFaq extends HTMLElement {
  connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;
    this.tabs = Array.from(this.querySelectorAll('[data-faq-category]'));
    this.panels = Array.from(this.querySelectorAll('[data-faq-panel]'));

    this.tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => this.activateTab(tab));
      tab.addEventListener('keydown', (event) => {
        const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown';
        const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
        if (!forward && !backward) return;
        event.preventDefault();
        const direction = forward ? 1 : -1;
        const nextTab = this.tabs[(index + direction + this.tabs.length) % this.tabs.length];
        this.activateTab(nextTab, true);
      });
    });
  }

  activateTab(selectedTab, focusTab = false) {
    const category = selectedTab.dataset.faqCategory;
    this.tabs.forEach((tab) => {
      const active = tab === selectedTab;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    this.panels.forEach((panel) => {
      const active = panel.dataset.faqPanel === category;
      panel.hidden = !active;
      panel.classList.toggle('is-active', active);
    });
    if (focusTab) selectedTab.focus({ preventScroll: true });
    this.scrollTabIntoView(selectedTab);
  }

  scrollTabIntoView(selectedTab) {
    const tabList = selectedTab.closest('.tabbed-faq__tabs');
    if (!tabList || tabList.scrollWidth <= tabList.clientWidth) return;

    const tabListRect = tabList.getBoundingClientRect();
    const selectedTabRect = selectedTab.getBoundingClientRect();
    const tabListStyles = window.getComputedStyle(tabList);
    const visibleLeft = tabListRect.left + (parseFloat(tabListStyles.paddingLeft) || 0);
    const visibleRight = tabListRect.right - (parseFloat(tabListStyles.paddingRight) || 0);
    let scrollOffset = 0;

    if (selectedTabRect.left < visibleLeft) {
      scrollOffset = selectedTabRect.left - visibleLeft;
    } else if (selectedTabRect.right > visibleRight) {
      scrollOffset = selectedTabRect.right - visibleRight;
    }

    if (scrollOffset === 0) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    tabList.scrollTo({
      left: tabList.scrollLeft + scrollOffset,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  }
}

if (!customElements.get('tabbed-faq')) {
  customElements.define('tabbed-faq', TabbedFaq);
}
})();

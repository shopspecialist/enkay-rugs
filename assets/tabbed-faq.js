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
    if (focusTab) selectedTab.focus();
  }
}

if (!customElements.get('tabbed-faq')) {
  customElements.define('tabbed-faq', TabbedFaq);
}
})();

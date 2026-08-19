(function () {
  class ApiProductRecommendations extends HTMLElement {
    connectedCallback() {
      if (this.loaded || !this.dataset.url) return;
      this.loaded = true;
      this.loadRecommendations();
    }

    async loadRecommendations() {
      try {
        const response = await fetch(this.dataset.url, { credentials: 'same-origin' });
        if (!response.ok) throw new Error('Recommendations request failed: ' + response.status);
        const html = await response.text();
        const parsed = new DOMParser().parseFromString(html, 'text/html');
        const selector = 'api-product-recommendations[data-section-id="' + CSS.escape(this.dataset.sectionId) + '"]';
        const renderedSection = parsed.querySelector(selector);
        if (!renderedSection || !renderedSection.querySelector('.featured-product-card')) {
          this.hidden = true;
          return;
        }
        this.innerHTML = renderedSection.innerHTML;
        this.hidden = false;
        this.dispatchEvent(new CustomEvent('recommendations:loaded', { bubbles: true }));
        this.dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true }));
      } catch (error) {
        this.hidden = true;
        console.error(error);
      }
    }
  }

  if (!customElements.get('api-product-recommendations')) {
    customElements.define('api-product-recommendations', ApiProductRecommendations);
  }
})();

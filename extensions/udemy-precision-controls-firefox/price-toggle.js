// Course landing pages can render prices after navigation or a price refresh.
(() => {
  const storageKey = 'udemy-precision-hide-prices';
  const hiddenClass = 'udemy-precision-prices-hidden';
  const priceSelectors = [
    '[data-purpose="price-text"]', '[data-purpose="list-price"]',
    '[data-purpose="discount-percentage"]', '[data-purpose="price-detail"]',
    '[data-purpose="purchase-price"]', '[data-purpose="price"]'
  ].join(',');
  const currencyText = /^(?:[₹$€£¥₩]|(?:US|CA|A|NZ|R)\$|(?:Rs\.?|INR|USD|EUR|GBP)\s*)\s*[\d,.]+(?:\s*\d{2})?$/i;
  let hidden = false;
  try { hidden = sessionStorage.getItem(storageKey) === 'true'; } catch (_) {}

  const style = document.createElement('style');
  style.textContent = `
    html.${hiddenClass} :is(${priceSelectors}, [data-udemy-precision-price]) {
      visibility: hidden !important;
    }
    html.${hiddenClass} :is(
      [class*="course-landing-page-module"][class*="__sidebar"],
      [class*="course-landing-page-module"][class*="__sticky-footer"],
      [data-purpose="purchase-sidebar"], [data-purpose="purchase-panel"],
      [data-purpose="sticky-purchase-bar"]
    ) {
      display: none !important;
    }
  `;
  (document.head || document.documentElement).append(style);

  function isCoursePage() { return /^\/course\/[^/]+/.test(location.pathname); }

  function render() {
    const active = isCoursePage();
    document.documentElement.classList.toggle(hiddenClass, active && hidden);
  }

  function markPrices(root) {
    if (!root || root.nodeType !== Node.ELEMENT_NODE) return;
    const mark = (element) => {
      if (element.children.length === 0 && currencyText.test(element.textContent.trim())) {
        element.setAttribute('data-udemy-precision-price', '');
      } else {
        element.removeAttribute('data-udemy-precision-price');
      }
    };
    mark(root);
    root.querySelectorAll('span, strong, b, s, del, div, p').forEach(mark);
  }

  function toggle() {
    if (!isCoursePage()) return;
    hidden = !hidden;
    try { sessionStorage.setItem(storageKey, String(hidden)); } catch (_) {}
    render();
  }

  window.udemyPurchasePanel = {
    getState: () => ({ available: isCoursePage(), hidden }),
    toggle
  };
  render();
  if (isCoursePage()) markPrices(document.documentElement);

  document.addEventListener('keydown', (event) => {
    if (event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey &&
        event.code === 'KeyH' && isCoursePage()) {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) toggle();
    }
  }, true);

  // Watch for client-side navigation and dynamically rendered price text.
  let lastPath = location.pathname;
  new MutationObserver((records) => {
    if (location.pathname !== lastPath) {
      lastPath = location.pathname;
      render();
      if (isCoursePage()) markPrices(document.documentElement);
    }
    if (!isCoursePage()) return;
    for (const record of records) {
      if (record.type === 'characterData') markPrices(record.target.parentElement);
      else {
        if (record.target.nodeType === Node.ELEMENT_NODE && record.target.children.length === 0) {
          markPrices(record.target);
        }
        record.addedNodes.forEach(markPrices);
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
})();

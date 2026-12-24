(() => {
  'use strict';
  const root = document.getElementById('accessRoot');
  if (!root) return;
  const links = [
    ['How to use', '/guide'],
    ['Features', '/features'],
    ['Packages & price', '/pricing'],
    ['Invoice software', '/invoice-software'],
    ['How to make an invoice', '/how-to-make-an-invoice'],
    ['Inventory management', '/inventory-management-system'],
    ['Download app', '/download'],
    ['Privacy Policy', 'https://itsmesto.lk/privacy-policy'],
    ['Terms of Service', 'https://itsmesto.lk/terms-of-service'],
    ['Account deletion', 'https://itsmesto.lk/delete-account']
  ];
  const addLinks = () => {
    const card = root.querySelector('.access-card');
    if (!card || card.querySelector('.access-resources')) return;
    const nav = document.createElement('nav');
    nav.className = 'access-resources';
    nav.setAttribute('aria-label', 'Help, Android app and legal pages');
    const title = document.createElement('strong');
    title.textContent = 'Help & account information';
    nav.append(title);
    const items = document.createElement('div');
    items.className = 'access-resource-links';
    for (const [label, url] of links) {
      const link = document.createElement('a');
      link.href = url;
      link.textContent = label;
      if (url.startsWith('https://')) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      items.append(link);
    }
    nav.append(items);
    card.append(nav);
  };
  new MutationObserver(addLinks).observe(root, {childList: true});
  addLinks();
})();

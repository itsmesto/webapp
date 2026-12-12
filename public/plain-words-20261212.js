/* Plainer everyday wording for the stock screens, so anyone can follow them. Only fixed labels change; your own records never do. */
(() => {
  'use strict';
  const MAP = {
    'sku': 'Item code', 'sku or product code': 'Item code (optional)', 'reorder when at': 'Warn me when stock falls to', 'opening stock': 'Stock you have now',
    'on hand': 'In stock', 'units on hand': 'Items in stock', 'margin / unit': 'Profit per item', 'stock in / out': 'Add or remove stock',
    'purchase price / unit': 'Buying price (each)', 'selling price / unit': 'Selling price (each)', 'purchase price': 'Buying price', 'selling price': 'Selling price',
    'purchase costs use a weighted average after each recorded purchase.': 'Your buying price is averaged each time you buy more, so your profit stays correct.',
    'realized product profitability': 'Profit on each product', 'current weighted average cost': 'What your stock cost you', 'catalog items': 'Products you sell',
    'qty sold': 'Sold', 'gross profit': 'Profit', 'unit cost': 'Cost (each)', 'inventory at cost': 'Stock value (at cost)', 'all stock levels': 'All products',
    'low stock': 'Running low', 'products at or below their reorder level': 'Products that are running low', 'stock to watch': 'Running low',
    'adjust': 'Change stock', 'track available stock, product costs and selling prices.': 'See what you have in stock, what it cost and what you sell it for.',
    'set the product’s pricing and opening stock.': 'Add the name, the prices and how many you have now.',
    'receive stock': 'Add stock you bought', 'goods received': 'Stock received', 'stock received': 'Stock you received', 'weighted average cost': 'Average cost'
  };
  const SKIP = 'script,style,textarea,input,.print-document,[data-no-translate]';
  const done = new WeakMap();
  let timer = null, busy = false;
  function run() {
    timer = null; if (busy) return; busy = true;
    try {
      for (const root of [document.getElementById('pageContent'), document.getElementById('modalRoot'), document.querySelector('.sidebar,#sidebar,nav')]) {
        if (!root) continue;
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = w.nextNode())) {
          const p = n.parentElement; if (!p || p.closest(SKIP) || done.get(n) === n.nodeValue) continue;
          const key = n.nodeValue.replace(/\s+/g, ' ').trim().toLowerCase();
          if (key && Object.prototype.hasOwnProperty.call(MAP, key)) { n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), MAP[key]); done.set(n, n.nodeValue); }
        }
        root.querySelectorAll('[placeholder]').forEach(el => { const k = (el.getAttribute('placeholder') || '').trim().toLowerCase(); if (MAP[k]) el.setAttribute('placeholder', MAP[k]); });
      }
    } finally { obs.takeRecords(); busy = false; }
  }
  const obs = new MutationObserver(() => { if (!busy && !timer) timer = setTimeout(run, 100); });
  obs.observe(document.body, {childList: true, subtree: true});
  window.addEventListener('hashchange', () => { if (!timer) timer = setTimeout(run, 150); });
  run();
})();

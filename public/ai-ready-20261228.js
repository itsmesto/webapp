/* AI ready tags (2026-12-28): shows on the sign-in page which AI assistants can link to Invoicey. */
(()=>{
  const TEXT={
    en:{label:'Works with AI assistants',ready:'AI ready',soon:'Gemini · soon',note:'Link your own AI assistant and make invoices by typing or speaking.'},
    si:{label:'AI සහායකයන් සමඟ ක්‍රියා කරයි',ready:'AI සූදානම්',soon:'Gemini · ළඟදීම',note:'ඔබේම AI සහායක සම්බන්ධ කර, ටයිප් කර හෝ කතා කර ඉන්වොයිසි සාදන්න.'}
  };
  const root=document.getElementById('accessRoot');if(!root)return;
  const language=()=>document.documentElement.lang==='si'?'si':'en';
  const show=()=>{
    const brand=root.querySelector('.login-card .access-brand');if(!brand)return;
    const lang=language();let box=root.querySelector('.ai-ready');
    if(box&&box.dataset.lang===lang)return;
    const t=TEXT[lang];box?.remove();box=document.createElement('div');
    box.className='ai-ready';box.dataset.lang=lang;box.dataset.noTranslate='';box.lang=lang;
    box.innerHTML=`<ul aria-label="${t.label}"><li class="ai-ready-mark"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0l1.7 6.3L16 8l-6.3 1.7L8 16l-1.7-6.3L0 8l6.3-1.7z"/></svg>${t.ready}</li><li>Claude</li><li>ChatGPT</li><li class="ai-ready-soon">${t.soon}</li></ul><p>${t.note}</p>`;
    brand.after(box);
  };
  new MutationObserver(show).observe(root,{childList:true,subtree:true});
  new MutationObserver(show).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  show();
})();

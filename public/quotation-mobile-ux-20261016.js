/* Mobile quotation-form guidance and keyboard-safe scrolling. */
(function quotationMobileUx(){
  const modalSelector='.modal';
  let lastFocused=null;
  let keyboardTimer=0;

  function cssNumber(name){
    const value=parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
    return Number.isFinite(value)?value:0;
  }

  function keyboardLikelyOpen(){
    const viewport=window.visualViewport;
    const layoutHeight=window.innerHeight||document.documentElement.clientHeight||0;
    const visualHeight=viewport?.height||layoutHeight;
    return cssNumber('--android-keyboard-height')>60||cssNumber('--android-ime-bottom')>60||visualHeight<layoutHeight-100;
  }

  function setKeyboardState(modal,open){
    modal.classList.toggle('keyboard-open',!!open);
    modal.dataset.keyboardOpen=open?'1':'0';
  }

  function isQuoteModal(modal){
    return !!modal?.querySelector('.rich-editor, .line-items-wrap');
  }

  function setSectionTarget(button, target){
    button.addEventListener('click',()=>{
      const modal=button.closest('.quote-form-modal');
      const body=modal?.querySelector('.modal-body');
      if(!modal||!body||!target)return;
      modal.querySelectorAll('.quote-step-button').forEach(item=>item.classList.toggle('is-active',item===button));
      const bodyRect=body.getBoundingClientRect();
      const targetRect=target.getBoundingClientRect();
      body.scrollBy({top:targetRect.top-bodyRect.top-12,behavior:'smooth'});
    });
  }

  function addGuide(modal){
    if(!isQuoteModal(modal)||modal.dataset.quoteUxReady==='1')return;
    modal.dataset.quoteUxReady='1';
    modal.classList.add('quote-form-modal');
    const body=modal.querySelector('.modal-body');
    if(!body)return;

    // Keep the useful stock/conversion explanation available without allowing
    // it to consume the mobile editing viewport. The original paragraph is
    // retained as the source of truth and mirrored into an accessible details
    // control in the compact header.
    const headerCopy=modal.querySelector('.modal-head > :first-child');
    const subtitle=headerCopy?.querySelector(':scope > p');
    if(headerCopy&&subtitle&&!headerCopy.querySelector('.quote-info')){
      const info=document.createElement('details');
      info.className='quote-info';
      const summary=document.createElement('summary');
      summary.textContent='About this quotation';
      const infoText=document.createElement('p');
      infoText.textContent=subtitle.textContent.trim();
      info.append(summary,infoText);
      headerCopy.appendChild(info);
    }

    const details=modal.querySelector('#f-companyId')?.closest('.form-field')
      ||modal.querySelector('#companyPreview')
      ||body.firstElementChild;
    const description=modal.querySelector('.rich-editor');
    const items=modal.querySelector('.line-items-wrap')?.closest('.form-field');
    const terms=modal.querySelector('.terms-document')?.closest('.form-field');
    const sections=[
      ['details','1','Details',details],
      ['description','2','Description',description],
      ['items','3','Items',items],
      ['terms','4','Terms',terms]
    ].filter(([, , ,target])=>target);
    const guide=document.createElement('div');
    guide.className='quote-form-guide';
    guide.setAttribute('aria-label','Quotation steps');
    guide.innerHTML='<div class="quote-form-guide-title"><strong>Quotation steps</strong><span>Complete each section, then create the document.</span></div><div class="quote-step-list" role="tablist"></div>';
    const list=guide.querySelector('.quote-step-list');
    sections.forEach(([key,number,label,target],index)=>{
      const button=document.createElement('button');
      button.type='button';
      button.className='quote-step-button'+(index===0?' is-active':'');
      button.dataset.quoteStep=key;
      button.setAttribute('role','tab');
      button.innerHTML=`<span class="quote-step-number">${number}</span><span>${label}</span>`;
      setSectionTarget(button,target);
      list.appendChild(button);
    });
    body.prepend(guide);

    const preview=modal.querySelector('.company-autofill');
    if(preview){
      preview.classList.add('quote-sender-preview');
      if(!preview.querySelector('.quote-preview-kicker')){
        const kicker=document.createElement('span');
        kicker.className='quote-preview-kicker';
        kicker.textContent='Sender details';
        preview.prepend(kicker);
      }
    }
    modal.querySelectorAll('.rich-font-size').forEach(select=>{
      select.title='Choose text size';
      select.addEventListener('pointerdown',()=>{
        const editor=modal.querySelector('.rich-editor-surface');
        if(editor)lastFocused=editor;
      },{passive:true});
    });
  }

  function keepFocusedFieldVisible(field){
    const modal=field?.closest('.quote-form-modal');
    const body=modal?.querySelector('.modal-body');
    if(!modal||!body)return;
    setKeyboardState(modal,true);
    const bodyRect=body.getBoundingClientRect();
    const fieldRect=field.getBoundingClientRect();
    const visibleTop=bodyRect.top+12;
    const visibleBottom=Math.min(bodyRect.bottom-12,window.visualViewport?.height||window.innerHeight)-12;
    let delta=0;
    if(fieldRect.bottom>visibleBottom)delta=fieldRect.bottom-visibleBottom+28;
    else if(fieldRect.top<visibleTop)delta=fieldRect.top-visibleTop-12;
    // Keyboard focus correction must be immediate. Smooth scrolling here can
    // queue several focus/viewport corrections while Android is resizing the
    // WebView and can carry the focused field past the visible area.
    if(delta)body.scrollBy({top:delta,behavior:'auto'});
  }

  function focusField(event){
    const field=event.target?.closest?.('.quote-form-modal input,.quote-form-modal select,.quote-form-modal textarea,.quote-form-modal [contenteditable="true"]');
    if(!field)return;
    lastFocused=field;
    setKeyboardState(field.closest('.quote-form-modal'),true);
    window.clearTimeout(keyboardTimer);
    window.requestAnimationFrame(()=>keepFocusedFieldVisible(field));
    window.setTimeout(()=>keepFocusedFieldVisible(field),260);
  }

  function viewportChanged(){
    document.querySelectorAll('.quote-form-modal').forEach(modal=>{
      if(!keyboardLikelyOpen())setKeyboardState(modal,false);
      else if(modal.contains(document.activeElement))setKeyboardState(modal,true);
    });
    if(lastFocused&&document.contains(lastFocused))window.requestAnimationFrame(()=>keepFocusedFieldVisible(lastFocused));
  }

  document.addEventListener('focusin',focusField,true);
  document.addEventListener('focusout',event=>{
    const modal=event.target?.closest?.('.quote-form-modal');
    if(!modal)return;
    keyboardTimer=window.setTimeout(()=>{
      if(!keyboardLikelyOpen()||!modal.contains(document.activeElement))setKeyboardState(modal,false);
    },320);
  },true);
  document.addEventListener('click',event=>{
    const close=event.target.closest?.('[data-action="close-modal"],[data-backdrop]');
    if(close&&!event.target.closest('.modal-body'))lastFocused=null;
  },true);
  window.visualViewport?.addEventListener('resize',viewportChanged,{passive:true});
  window.visualViewport?.addEventListener('scroll',viewportChanged,{passive:true});

  function scan(root=document){
    root.querySelectorAll?.(modalSelector).forEach(modal=>{
      addGuide(modal);
      if(isQuoteModal(modal))document.body.classList.add('quote-modal-open');
    });
    if(root.matches?.(modalSelector)){addGuide(root);if(isQuoteModal(root))document.body.classList.add('quote-modal-open');}
  }
  scan();
  new MutationObserver(mutations=>mutations.forEach(mutation=>mutation.addedNodes.forEach(node=>{
    if(node.nodeType===Node.ELEMENT_NODE)scan(node);
  }))).observe(document.body,{childList:true,subtree:true});
  new MutationObserver(()=>{
    if(!document.querySelector('.quote-form-modal'))document.body.classList.remove('quote-modal-open');
  }).observe(document.body,{childList:true,subtree:true});
})();

/* Final Android/WebView focus stabilizer. The native keyboard may finish its
   resize after the first focus event, so re-check the same field at a few
   bounded points instead of relying on a device-specific keyboard height. */
(function quotationKeyboardStabilizer(){
  const selector='.quote-form-modal input,.quote-form-modal select,.quote-form-modal textarea,.quote-form-modal [contenteditable="true"]';
  const viewportBounds=()=>{
    const vv=window.visualViewport;
    const top=vv?.offsetTop||0;
    return {top,bottom:top+(vv?.height||window.innerHeight||0)};
  };
  function stabilize(field){
    if(!field?.isConnected||!field.matches(selector))return;
    const modal=field.closest('.quote-form-modal');
    const body=modal?.querySelector('.modal-body');
    if(!modal||!body)return;
    modal.classList.add('keyboard-open');
    body.style.scrollBehavior='auto';
    const br=body.getBoundingClientRect();
    const viewport=viewportBounds();
    const safeTop=Math.max(br.top+12,viewport.top+12);
    const safeBottom=Math.min(br.bottom-12,viewport.bottom-20);
    const fr=field.getBoundingClientRect();
    let delta=0;
    if(fr.bottom>safeBottom)delta=fr.bottom-safeBottom+20;
    else if(fr.top<safeTop)delta=fr.top-safeTop-12;
    if(Math.abs(delta)>1){
      const max=Math.max(0,body.scrollHeight-body.clientHeight);
      body.scrollTop=Math.max(0,Math.min(max,body.scrollTop+delta));
    }
  }
  function schedule(field){
    [60,220,500,850,1200,1600].forEach(delay=>window.setTimeout(()=>stabilize(field),delay));
  }
  document.addEventListener('focusin',event=>{
    const field=event.target?.closest?.(selector);
    if(field)schedule(field);
  },true);
  window.visualViewport?.addEventListener('resize',()=>{
    const field=document.activeElement?.closest?.(selector);
    if(field)schedule(field);
  },{passive:true});
  window.visualViewport?.addEventListener('scroll',()=>{
    const field=document.activeElement?.closest?.(selector);
    if(field)schedule(field);
  },{passive:true});
})();

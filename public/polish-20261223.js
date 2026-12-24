/* Polish 2026-12-23 (loaded last). Fixes found in the full phone and desktop check:
   1. The Help button is hidden while a form or document is open, so it no longer covers Save / Close.
   2. On phones a printed document is scaled to fit the screen instead of being cut off on the right.
   3. "To invoice" on a quotation now really starts as a final invoice. "Make proforma" still starts as a proforma.
   4. Recording a payment larger than the balance asks once before saving (it is still allowed, for advances).
   Nothing here changes saved data or how documents print. */
(function polish(){
  'use strict';
  const root=()=>document.getElementById('modalRoot');
  const money2=v=>Number(v||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});

  /* 1 + 2: react when a form or document opens or closes */
  function fitDocuments(){
    document.querySelectorAll('.print-wrap .print-document').forEach(doc=>{
      const wrap=doc.closest('.print-wrap');if(!wrap)return;
      doc.classList.remove('pl-fit');doc.style.removeProperty('--pl-fit');
      if(window.innerWidth>850)return;
      const full=doc.offsetWidth,room=wrap.clientWidth-4;
      if(full>0&&room>0&&room<full){doc.style.setProperty('--pl-fit',String(Math.max(.35,room/full)));doc.classList.add('pl-fit');}
    });
  }
  let queued=false;
  function update(){
    queued=false;
    document.body.classList.toggle('pl-modal-open',!!root()?.querySelector('.modal'));
    fitDocuments();
  }
  const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(update);}};
  function watch(){const r=root();if(!r){setTimeout(watch,300);return;}new MutationObserver(schedule).observe(r,{childList:true,subtree:true});schedule();}
  watch();
  window.addEventListener('resize',schedule);
  window.addEventListener('beforeprint',()=>document.querySelectorAll('.print-document.pl-fit').forEach(d=>d.classList.remove('pl-fit')));
  window.addEventListener('afterprint',schedule);

  /* 3: the convert dialog defaults to the choice the person pressed */
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-action="convert-quote"]');if(!button)return;
    const wantProforma=/proforma/i.test(button.textContent||'')||/proforma/i.test(button.getAttribute('title')||'');
    setTimeout(()=>{
      const select=document.getElementById('f-targetDocument');if(!select)return;
      const value=wantProforma?'proforma':'invoice';
      if(select.value!==value&&[...select.options].some(o=>o.value===value)){select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));}
    },0);
  },true);

  /* 4: payment larger than the balance */
  function balanceOf(invoiceId){
    try{
      const inv=(state.data.invoices||[]).find(i=>i.id===invoiceId);if(!inv)return null;
      const paid=(state.data.payments||[]).filter(p=>p.invoice_id===invoiceId).reduce((s,p)=>s+Number(p.amount||0),0);
      return Math.max(0,Number(inv.total||0)-paid);
    }catch{return null;}
  }
  document.addEventListener('submit',event=>{
    const form=event.target;if(!form||form.id!=='modalForm')return;
    const amount=form.querySelector('[name="amount"]'),invoice=form.querySelector('select[name="invoiceId"]');
    if(!amount||!invoice||!invoice.value)return;
    const balance=balanceOf(invoice.value),value=Number(amount.value);
    if(balance===null||!(value>balance+0.005)){form.querySelector('.pl-pay-warn')?.remove();return;}
    if(form.dataset.plOverpayOk===amount.value+'|'+invoice.value)return;
    event.preventDefault();event.stopImmediatePropagation();
    form.dataset.plOverpayOk=amount.value+'|'+invoice.value;
    let note=form.querySelector('.pl-pay-warn');
    if(!note){note=document.createElement('div');note.className='pl-pay-warn';note.setAttribute('role','alert');amount.closest('.form-field')?.append(note);}
    note.textContent='This is '+money2(value-balance)+' more than the balance still owed ('+money2(balance)+'). Press Save again to record it anyway, for example as an advance.';
  },true);

  /* 5: SEO intro sits under the sign-in card (it lives in the page HTML so search engines read it).
     Keep a reference: the sign-in screen may replace everything inside #accessRoot. */
  const seoIntro=document.getElementById('seoIntro'),accessRoot=document.getElementById('accessRoot');
  if(seoIntro&&accessRoot){
    const placeIntro=()=>{if(accessRoot.lastElementChild!==seoIntro)accessRoot.append(seoIntro);};
    new MutationObserver(placeIntro).observe(accessRoot,{childList:true});placeIntro();
  }
})();

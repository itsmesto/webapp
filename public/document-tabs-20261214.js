// Separate tabs 2026-12-14: Quotations and Proforma invoices each get their own screen.
// Invoices already have their own screen. One record, one place:
// - Quotations tab: quotations and estimates only (including ones already turned into a final invoice).
// - Proforma invoices tab: proformas only (a quotation moves here when you convert it to a proforma).
// No data changes: this only filters what each screen lists. Must load after the app and excel-import scripts.
(function(){
  if(typeof renderQuotations!=='function'||typeof invoiceyIsProforma!=='function')return;
  const base=renderQuotations;
  renderQuotations=function(){
    const proformaView=state.view==='proformas',all=state.data?.quotations||[];
    state.data.quotations=all.filter(q=>proformaView?invoiceyIsProforma(q):!invoiceyIsProforma(q));
    let html;try{html=base();}finally{state.data.quotations=all;}
    if(proformaView){
      html=html.replace(/<h1>[^<]*<\/h1><p>[^<]*<\/p>/,'<h1>Proforma invoices</h1><p>Request or record an advance before the final invoice. A proforma never reduces stock. Convert it to the final invoice when the work is done.</p>')
        .replace('<button class="button" data-action="new-quote"><span class="plus">+</span> New quotation</button>','<button class="button primary" data-action="new-proforma"><span class="plus">+</span> New proforma invoice</button>')
        .replace('No quotations, estimates or proforma invoices yet. Create one to start a connected project record.','No proforma invoices yet. Press "New proforma invoice" and pick the quotation it comes from.');
    }else{
      html=html.replace(/<h1>[^<]*<\/h1><p>[^<]*<\/p>/,'<h1>Quotations</h1><p>Prepare offers and estimates for customers. When one is accepted, convert it to a proforma invoice (to ask for an advance) or straight to a final invoice.</p>')
        .replace('<button class="button" data-action="new-quote"><span class="plus">+</span> New quotation</button>','<button class="button primary" data-action="new-quote"><span class="plus">+</span> New quotation</button>')
        .replace('No quotations, estimates or proforma invoices yet.','No quotations or estimates yet.');
    }
    return html;
  };
  function pickQuotation(){
    const open=arr('quotations').filter(q=>!invoiceyIsProforma(q)&&!q.invoice_id).sort((a,b)=>b.quote_date.localeCompare(a.quote_date));
    const rows=open.map(q=>'<tr><td class="table-primary">'+esc(q.number)+'</td><td>'+esc(customer(q.customer_id)?.name||'—')+'</td><td>'+dateFmt(q.quote_date)+'</td><td class="amount-cell">'+money(q.total)+'</td><td><button class="button small" data-action="convert-quote" data-make-proforma data-id="'+esc(q.id)+'">Make proforma</button></td></tr>');
    showContentModal('New proforma invoice','A proforma is made from a quotation, so its items, customer and project stay connected.',table(['QUOTATION','CUSTOMER','DATE','TOTAL',''],rows,'No open quotations. Create a quotation first.')+'<div class="detail-actions"><button class="button" data-action="new-quote">+ New quotation</button></div>',{wide:true});
  }
  // "Make proforma" opens the convert form with the proforma choice already made.
  document.addEventListener('click',event=>{
    if(!event.target.closest('[data-make-proforma]'))return;
    let tries=0;const timer=setInterval(()=>{
      const select=document.querySelector('#modalRoot [name="targetDocument"]');
      if(select){clearInterval(timer);if(select.value!=='proforma'&&[...select.options].some(o=>o.value==='proforma')){select.value='proforma';select.dispatchEvent(new Event('change',{bubbles:true}));}}
      else if(++tries>40)clearInterval(timer);
    },50);
  },true);
  document.addEventListener('click',event=>{if(event.target.closest('[data-action="new-proforma"]')){event.preventDefault();pickQuotation();}});
})();

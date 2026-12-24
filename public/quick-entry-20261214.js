// Quick entry 2026-12-14: one window to enter customers, quotations (projects), invoices and expenses together.
// Paste JSON written by hand or by any AI program, preview it, then save. Every record goes through the normal
// API, so the usual permissions, numbering, stock and validation rules all apply. Nothing is saved until "Save all".
(function(){
  if(typeof api!=='function'||typeof showContentModal!=='function')return;
  const example={
    customers:[{ref:'c1',name:'Example Customer',phone:'+94 77 000 0000',email:'',address:'Colombo'}],
    quotations:[{ref:'q1',customer:'c1',date:todayISO(),validUntil:'',notes:'Roof repair',companyChargePercent:20,
      items:[{title:'Labour',description:'2 workers, 3 days',quantity:1,unitPrice:30000,unitCost:18000}],
      convertToInvoice:{date:todayISO(),paidAmount:30000,paymentMethod:'Cash'}}],
    invoices:[{ref:'i1',customer:'c1',date:todayISO(),dueDate:'',paidAmount:0,paymentMethod:'Cash',notes:'',
      items:[{product:'SKU-OR-PRODUCT-NAME',quantity:2,unitPrice:2500}]}],
    expenses:[{description:'Transport to site',category:'Transport',amount:3000,date:todayISO(),paymentMethod:'Cash',invoices:['q1']}]
  };
  const aiPrompt=()=>`You enter data into the "itsme invoicey" app. Reply with ONLY one JSON object, no other text, in this shape:\n${JSON.stringify(example,null,2)}\n\nRules:\n- Every section is optional. Use "ref" to name a record and refer to it later in the same JSON.\n- "customer" is a ref from "customers" or the exact name of an existing customer. Leave it out for a walk-in sale; it then goes to "Walk-in customer".\n- An item is either a free-text line ({"title","description","quantity","unitPrice","unitCost"}) or an existing product ({"product": SKU or exact name, "quantity","unitPrice"}).\n- "companyChargePercent" (0-100) is the company's charge on that quotation's project profit.\n- "convertToInvoice" turns the quotation into an invoice. Leave it out to keep only the quotation.\n- Expense "invoices" lists refs of invoices or converted quotations. Those invoices must be fully paid.\n- Expense "category" must be one of: ${arr('expense_categories').map(row=>row.name).join(', ')||'Other'}.\n- Dates are YYYY-MM-DD. Amounts are plain numbers in ${settings().currency||'LKR'}.\n\nHere is what to enter:\n`;
  const lower=value=>String(value||'').trim().toLowerCase();
  const num=(value,label,errors,{min=0}={})=>{const n=Number(value);if(!Number.isFinite(n)||n<min){errors.push(label+' must be a number of '+min+' or more.');return 0;}return n;};
  function plan(raw){
    const errors=[],steps=[],refs=new Map(),names=new Map();let input;
    try{input=JSON.parse(String(raw||'').trim().replace(/^```(?:json)?\s*|\s*```$/g,''));}catch(error){return {errors:['This is not valid JSON: '+error.message],steps};}
    if(!input||typeof input!=='object'||Array.isArray(input))return {errors:['Paste one JSON object with customers, quotations, invoices or expenses.'],steps};
    const list=name=>Array.isArray(input[name])?input[name]:input[name]==null?[]:(errors.push('"'+name+'" must be a list.'),[]);
    const remember=(ref,kind,label)=>{if(!ref)return;const key=String(ref);if(refs.has(key))errors.push('The ref "'+key+'" is used twice.');refs.set(key,kind);};
    const WALK_IN='Walk-in customer';let walkIn=null;const walkInCustomer=()=>{if(walkIn)return walkIn;const found=arr('customers').find(row=>lower(row.name)===lower(WALK_IN));if(found)return walkIn={id:found.id,name:found.name};refs.set('__walk_in','customer');names.set('__walk_in',WALK_IN);steps.unshift({kind:'customer',ref:'__walk_in',existingId:'',body:{name:WALK_IN,phone:'',email:'',address:''},summary:'New customer '+WALK_IN+' (for sales with no customer)'});return walkIn={ref:'__walk_in',name:WALK_IN};};
    const customerOf=(value,label)=>{const key=String(value||'').trim();if(!key)return walkInCustomer();if(refs.get(key)==='customer')return {ref:key,name:names.get(key)||key};const found=arr('customers').find(row=>lower(row.name)===lower(key));if(found)return {id:found.id,name:found.name};errors.push(label+': customer "'+key+'" is not in this JSON or in your customers.');return null;};
    const itemsOf=(items,label)=>{if(!Array.isArray(items)||!items.length){errors.push(label+' needs at least one item.');return [];}return items.map((item,index)=>{const where=label+' item '+(index+1),quantity=num(item.quantity??1,where+' quantity',errors,{min:0.001}),unitPrice=num(item.unitPrice??item.price,where+' price',errors);
      if(item.product){const p=arr('products').find(row=>lower(row.sku)===lower(item.product)||lower(row.name)===lower(item.product));if(!p){errors.push(where+': product "'+item.product+'" was not found.');return null;}return {itemType:'product',productId:p.id,description:p.name,quantity,unitPrice,unitCost:Number(p.purchase_price)||0,_label:p.name};}
      const title=String(item.title||item.description||'').trim();if(!title)errors.push(where+' needs a title.');return {itemType:'service',serviceTitle:title,serviceDescription:String(item.description&&item.title?item.description:''),quantity,unitPrice,unitCost:num(item.unitCost??0,where+' cost',errors),_label:title};}).filter(Boolean);};
    const total=items=>items.reduce((sum,item)=>sum+item.quantity*item.unitPrice,0);
    list('customers').forEach((c,index)=>{const label='Customer '+(index+1);if(!String(c.name||'').trim())errors.push(label+' needs a name.');const existing=arr('customers').find(row=>lower(row.name)===lower(c.name));remember(c.ref||c.name,'customer',label);names.set(String(c.ref||c.name),String(c.name||''));steps.push({kind:'customer',ref:String(c.ref||c.name),existingId:existing?.id||'',body:{name:String(c.name||'').trim(),phone:String(c.phone||''),email:String(c.email||''),address:String(c.address||'')},summary:existing?'Use existing customer '+existing.name:'New customer '+c.name});});
    list('quotations').forEach((qt,index)=>{const label='Quotation '+(index+1),customer=customerOf(qt.customer,label),items=itemsOf(qt.items,label);remember(qt.ref,qt.convertToInvoice?'invoice':'quotation',label);const charge=qt.companyChargePercent==null||qt.companyChargePercent===''?null:num(qt.companyChargePercent,label+' company charge',errors);if(charge!=null&&charge>100)errors.push(label+' company charge cannot exceed 100%.');
      steps.push({kind:'quotation',ref:String(qt.ref||''),customer,charge,convert:qt.convertToInvoice||null,body:{documentType:'quotation',quoteDate:qt.date||todayISO(),validUntil:qt.validUntil||'',notes:String(qt.notes||''),terms:String(qt.terms||''),items},summary:'Quotation for '+(customer?.name||customer?.ref||'?')+' · '+money(total(items))+(charge!=null?' · company charge '+charge+'%':'')+(qt.convertToInvoice?' · then invoice, paid '+money(Number(qt.convertToInvoice.paidAmount)||0):'')});});
    list('invoices').forEach((inv,index)=>{const label='Invoice '+(index+1),customer=customerOf(inv.customer,label),items=itemsOf(inv.items,label);remember(inv.ref,'invoice',label);steps.push({kind:'invoice',ref:String(inv.ref||''),customer,body:{invoiceDate:inv.date||todayISO(),dueDate:inv.dueDate||'',paidAmount:Number(inv.paidAmount)||0,paymentMethod:String(inv.paymentMethod||'Cash'),notes:String(inv.notes||''),terms:String(inv.terms||''),items},summary:'Invoice for '+(customer?.name||customer?.ref||'?')+' · '+money(total(items))+' · paid '+money(Number(inv.paidAmount)||0)});});
    const categories=arr('expense_categories').map(row=>row.name);
    list('expenses').forEach((e,index)=>{const label='Expense '+(index+1),category=categories.find(name=>lower(name)===lower(e.category||'Other'));if(!category)errors.push(label+': category "'+(e.category||'Other')+'" does not exist. Use one of: '+categories.join(', '));const links=(Array.isArray(e.invoices)?e.invoices:[]).map(String);for(const link of links)if(refs.get(link)!=='invoice'&&!arr('invoices').some(row=>row.number===link))errors.push(label+': "'+link+'" is not an invoice ref or invoice number.');
      steps.push({kind:'expense',links,body:{description:String(e.description||'').trim(),category:category||'',amount:num(e.amount,label+' amount',errors,{min:0.01}),expenseDate:e.date||todayISO(),paymentMethod:String(e.paymentMethod||'Cash'),notes:String(e.notes||'')},summary:(e.description||'Expense')+' · '+money(Number(e.amount)||0)+(links.length?' · linked to '+links.join(', '):' · company overhead')});if(!String(e.description||'').trim())errors.push(label+' needs a description.');});
    if(!steps.length&&!errors.length)errors.push('Nothing to enter. Add customers, quotations, invoices or expenses.');
    return {errors,steps};
  }
  const clean=items=>items.map(({_label,...item})=>item);
  async function save(steps,log){
    const companyId=defaultCompany()?.id||'company-default',ids=new Map(),customerId=c=>c?.id||ids.get(c?.ref);
    for(const step of steps){
      if(step.kind==='customer'){if(step.existingId){ids.set(step.ref,step.existingId);log('Using existing customer '+step.body.name);continue;}const row=await api('/api/customers','POST',step.body);ids.set(step.ref,row.id);log('Customer saved: '+row.name);}
      else if(step.kind==='quotation'){const quote=await api('/api/quotations','POST',{...step.body,items:clean(step.body.items),companyId,customerId:customerId(step.customer)});log('Quotation saved: '+(quote.number||quote.id)+' · project '+(quote.project_key||''));
        if(step.charge!=null&&quote.project_key){await api('/api/projects/'+encodeURIComponent(quote.project_key)+'/company-share','PUT',{companySharePercent:step.charge});log('Company charge set to '+step.charge+'% on '+quote.project_key);}
        if(step.convert){const invoice=await api('/api/quotations/'+quote.id+'/convert','POST',{invoiceDate:step.convert.date||todayISO(),paidAmount:Number(step.convert.paidAmount)||0,paymentMethod:String(step.convert.paymentMethod||'Cash')});if(step.ref)ids.set(step.ref,invoice.id);log('Invoice created from quotation: '+(invoice.number||invoice.id));}else if(step.ref)ids.set(step.ref,quote.id);}
      else if(step.kind==='invoice'){const invoice=await api('/api/invoices','POST',{...step.body,items:clean(step.body.items),companyId,customerId:customerId(step.customer)});if(step.ref)ids.set(step.ref,invoice.id);log('Invoice saved: '+(invoice.number||invoice.id));}
      else if(step.kind==='expense'){const invoiceIds=step.links.map(link=>ids.get(link)||arr('invoices').find(row=>row.number===link)?.id).filter(Boolean);const row=await api('/api/expenses','POST',{...step.body,invoiceIds});log('Expense saved: '+row.description+' · '+money(row.amount));}
    }
  }
  function open(){
    const body=`<div class="form-grid"><div class="form-field full"><label for="quickEntryText">Paste the JSON here</label><textarea id="quickEntryText" rows="14" spellcheck="false" style="font-family:ui-monospace,monospace;font-size:12px">${esc(JSON.stringify(example,null,2))}</textarea></div><div class="form-field full"><div class="inline-note">Ask any AI to fill this in: press <strong>Copy AI instructions</strong>, paste them into the AI with your notes, then paste its answer here. Nothing is saved until you press <strong>Save all</strong>.</div></div></div><div class="detail-actions"><button type="button" class="button" data-quick-entry="copy">Copy AI instructions</button><button type="button" class="button" data-quick-entry="preview">Check</button><button type="button" class="button primary" data-quick-entry="save" disabled>Save all</button></div><div id="quickEntryResult"></div>`;
    showContentModal('Quick entry','Enter customers, quotations, invoices and expenses in one go, by hand or from an AI.',body,{wide:true});
    let current=null;const result=$('#quickEntryResult'),saveButton=document.querySelector('[data-quick-entry="save"]'),text=$('#quickEntryText');
    const show=()=>{current=plan(text.value);saveButton.disabled=Boolean(current.errors.length);result.innerHTML=(current.errors.length?'<div class="form-error">'+current.errors.map(esc).join('<br>')+'</div>':'')+table(['STEP','WHAT WILL BE SAVED'],current.steps.map((step,index)=>'<tr><td>'+(index+1)+'. '+esc(step.kind)+'</td><td>'+esc(step.summary)+'</td></tr>'),'Nothing to save.');};
    text.addEventListener('input',()=>{saveButton.disabled=true;});
    document.querySelector('[data-quick-entry="preview"]').addEventListener('click',show);
    document.querySelector('[data-quick-entry="copy"]').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(aiPrompt());toast('AI instructions copied.');}catch{text.value=aiPrompt();toast('Copy the instructions from the box.',true);}});
    saveButton.addEventListener('click',async()=>{show();if(current.errors.length)return;saveButton.disabled=true;const lines=[];const log=line=>{lines.push(line);result.innerHTML='<div class="inline-note">'+lines.map(esc).join('<br>')+'</div>';};
      try{await save(current.steps,log);log('All done.');toast('Quick entry saved.');}catch(error){log('Stopped: '+error.message+'. Records listed above were saved; nothing after this point was saved.');toast(error.message,true);}
      try{await refresh();}catch{}});
  }
  globalThis.openQuickEntry=open;
  const dashboardOriginal=renderDashboard;
  renderDashboard=function(){return dashboardOriginal().replace('<button class="button" data-action="new-quote">','<button class="button" data-action="quick-entry"><span class="plus">⚡</span> Quick entry</button><button class="button" data-action="new-quote">');};
  document.addEventListener('click',event=>{if(event.target.closest('[data-action="quick-entry"]')){event.preventDefault();open();}});
  const fromHash=()=>{if(location.hash==='#quick-entry'&&state.data){history.replaceState(null,'','#dashboard');open();}};
  window.addEventListener('hashchange',fromHash);setTimeout(fromHash,1500);
})();

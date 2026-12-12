// Warranty claims: linked to an invoiced inventory product and kept separate
// from the original invoice, payment and saleable-stock facts.
const warrantyClaimStatuses=[
  ['opened','Opened'],['under_review','Under review'],['approved','Approved'],
  ['repaired','Repaired'],['replaced','Replaced'],['refunded','Refunded'],
  ['rejected','Rejected'],['closed','Closed']
];
const warrantyStatusLabel=status=>warrantyClaimStatuses.find(([value])=>value===status)?.[1]||String(status||'Opened');
const warrantyClaims=()=>Array.isArray(state.data?.warranty_claims)?state.data.warranty_claims:[];
const warrantyClaimEvents=()=>Array.isArray(state.data?.warranty_claim_events)?state.data.warranty_claim_events:[];
const warrantyCanManage=()=>Boolean(state.access?.permissions?.warranty_claims?.create&&state.access?.user?.role==='company_admin');
const warrantyProduct=claim=>product(claim.product_id)||{name:claim.product_id||'Product',sku:''};
const warrantyInvoice=claim=>byId(arr('invoices'),claim.invoice_id);
const warrantyCustomer=claim=>customer(claim.customer_id);
const warrantyMoney=value=>money(Number(value||0));
const warrantyRequestId=()=>globalThis.crypto?.randomUUID?.()||('warranty-'+Date.now()+'-'+Math.random().toString(16).slice(2));
const warrantyWorkflowLabels={goods_received:'Goods received',repair:'Repair',inspection:'Testing / inspection'};
const warrantyWorkflowStages=value=>{let parsed=value;try{if(typeof value==='string')parsed=JSON.parse(value);}catch{parsed=String(value||'').split(',');}return (Array.isArray(parsed)?parsed:[]).filter(stage=>Object.prototype.hasOwnProperty.call(warrantyWorkflowLabels,stage));};
const warrantyLocalDateTime=()=>{const date=new Date(Date.now()-new Date().getTimezoneOffset()*60000);return date.toISOString().slice(0,16);};
function warrantySourceDocuments(){
  const finalInvoices=arr('invoices').filter(invoice=>invoiceItems(invoice.id).some(line=>line.item_type==='product'&&line.product_id)).map(invoice=>({type:'invoice',id:invoice.id,number:invoice.number,label:'Final invoice',date:invoice.invoice_date,customer_id:invoice.customer_id,total:invoice.total,invoice}));
  const quotes=arr('quotations').filter(quote=>quoteItems(quote.id).some(line=>line.item_type==='product'&&line.product_id)).map(quote=>{const proforma=typeof invoiceyIsProforma==='function'&&invoiceyIsProforma(quote);return {type:proforma?'proforma':'quotation',id:quote.id,number:quote.number,label:proforma?'Proforma invoice':'Quotation',date:quote.quote_date,customer_id:quote.customer_id,total:quote.total,quote,invoice:quote.invoice_id?byId(arr('invoices'),quote.invoice_id):null};});
  return [...finalInvoices,...quotes].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
}
function warrantySourceValue(doc){return doc?doc.type+':'+doc.id:'';}
function warrantySourceFromValue(value){const [type,...parts]=String(value||'').split(':');const id=parts.join(':');return warrantySourceDocuments().find(doc=>doc.type===type&&doc.id===id)||null;}
function warrantySourceOptions(selected=''){return warrantySourceDocuments().map(doc=>'<option value="'+esc(warrantySourceValue(doc))+'" '+(warrantySourceValue(doc)===selected?'selected':'')+'>'+esc(doc.label)+' · '+esc(doc.number)+' · '+esc(customer(doc.customer_id)?.name||'No customer')+' · '+warrantyMoney(doc.total)+'</option>').join('');}
function warrantySourceInvoice(source){return source?.type==='invoice'?source.invoice:source?.invoice||null;}

function warrantyInvoiceList(){
  return arr('invoices').filter(invoice=>invoiceItems(invoice.id).some(line=>line.item_type==='product'&&line.product_id)).sort((a,b)=>String(b.invoice_date||'').localeCompare(String(a.invoice_date||'')));
}
function warrantyInvoiceOptions(selected=''){
  return warrantyInvoiceList().map(invoice=>{
    const c=customer(invoice.customer_id);
    return '<option value="'+esc(invoice.id)+'" '+(invoice.id===selected?'selected':'')+'>'+esc(invoice.number)+' · '+esc(c?.name||'No customer')+' · '+warrantyMoney(invoice.total)+'</option>';
  }).join('');
}
function warrantyItemOptions(sourceValue,selected=''){
  const invoice=warrantySourceInvoice(warrantySourceFromValue(sourceValue));
  return invoice?invoiceItems(invoice.id).filter(line=>line.item_type==='product'&&line.product_id).map(line=>{
    const p=product(line.product_id);
    return '<option value="'+esc(line.id)+'" '+(line.id===selected?'selected':'')+'>'+esc(p?.name||line.description||'Product')+' · '+esc(p?.sku||line.item_code||'')+' · '+Number(line.quantity)+' invoiced · '+warrantyMoney(line.line_total)+'</option>';
  }).join(''):'';
}
function warrantyRefreshItemSelect(keep=''){
  const invoice=$('#warrantyInvoiceId'),items=$('#warrantyItemId');if(!invoice||!items)return;
  const selected=keep||items.value;items.innerHTML=warrantyItemOptions(invoice.value,selected);
  if(!items.value&&items.options.length)items.selectedIndex=0;
  const source=warrantySourceFromValue(invoice.value),linkedInvoice=warrantySourceInvoice(source),line=linkedInvoice&&invoiceItems(linkedInvoice.id).find(item=>item.id===items.value),qty=$('#warrantyClaimQuantity');
  if(line&&qty){qty.max=String(line.quantity);if(Number(qty.value)>Number(line.quantity))qty.value=String(line.quantity);}
  warrantyUpdateSelection();
}
function warrantyUpdateSelection(){
  const source=warrantySourceFromValue($('#warrantyInvoiceId')?.value),invoice=warrantySourceInvoice(source),line=invoice?invoiceItems(invoice.id).find(item=>item.id===$('#warrantyItemId')?.value):null,preview=$('#warrantySelectionSummary'),customerPreview=$('#warrantyCustomerPreview'),qty=$('#warrantyClaimQuantity');
  if(line&&qty){qty.max=String(line.quantity);if(Number(qty.value)>Number(line.quantity))qty.value=String(line.quantity);}
  if(preview){const p=line&&product(line.product_id),c=source&&customer(source.customer_id);preview.textContent=source&&line?(c?.name||'Customer not recorded')+' · '+source.label+' '+source.number+' · Product: '+(p?.name||line.description||'Product')+(p?.sku?' · SKU '+p.sku:'')+' · Invoiced quantity: '+Number(line.quantity):'Choose one source document and a product to see the linked details.';}
  if(customerPreview){const c=source&&customer(source.customer_id);customerPreview.textContent=source?'Customer: '+(c?.name||'Not recorded')+' · Address: '+(c?.address||'Not recorded')+' · Phone: '+(c?.phone||'Not recorded'):'Customer details will fill automatically from the selected document.';}
}
function warrantyCreateMarkup(invoiceId=''){
  const selectedInvoice=byId(arr('invoices'),invoiceId)||warrantyInvoiceList()[0],selectedSource=selectedInvoice?{type:'invoice',id:selectedInvoice.id,invoice:selectedInvoice,customer_id:selectedInvoice.customer_id,number:selectedInvoice.number,label:'Final invoice',total:selectedInvoice.total}:warrantySourceDocuments()[0],selectedValue=warrantySourceValue(selectedSource),linkedInvoice=warrantySourceInvoice(selectedSource),selectedItem=linkedInvoice?invoiceItems(linkedInvoice.id).find(line=>line.item_type==='product'&&line.product_id):null;
  return '<div class="inline-note">Choose one connected sales document. Customer name and address fill automatically. A quotation or proforma invoice must already be converted to a final invoice before stock-backed warranty processing can be saved.</div><div class="form-grid">'+
    '<div class="form-field full"><label for="warrantyInvoiceId">Source document <span class="required">*</span></label><select id="warrantyInvoiceId" name="sourceDocument" required>'+warrantySourceOptions(selectedValue)+'</select><p class="setup-help">Select one: quotation, proforma invoice or final invoice.</p></div>'+
    '<div class="form-field full"><div class="inline-note" id="warrantyCustomerPreview" aria-live="polite">Customer details will fill automatically from the selected document.</div></div>'+
    '<div class="form-field full"><label for="warrantyItemId">Product linked to the claim <span class="required">*</span></label><select id="warrantyItemId" name="invoiceItemId" required>'+warrantyItemOptions(selectedValue,selectedItem?.id||'')+'</select><p class="setup-help">Product lines come from the connected final invoice. The original document remains unchanged.</p><p class="inline-note" id="warrantySelectionSummary" aria-live="polite"></p></div>'+
    '<div class="form-field full"><fieldset class="workflow-stage-fieldset"><legend>Process stages <span class="required">*</span></legend><p class="setup-help">Goods received is selected by default. Select one, two or all three stages.</p><label><input type="checkbox" name="workflowGoodsReceived" value="goods_received" checked> Goods received</label><label><input type="checkbox" name="workflowRepair" value="repair"> Repair</label><label><input type="checkbox" name="workflowInspection" value="inspection"> Testing / inspection</label></fieldset></div>'+
    '<div class="form-field"><label for="warrantyGoodsReceivedAt">Goods received date and time</label><input id="warrantyGoodsReceivedAt" name="goodsReceivedAt" type="datetime-local" value="'+esc(warrantyLocalDateTime())+'"></div>'+ 
    '<div class="form-field"><label for="warrantyGoodsReceivedBy">Received by</label><input id="warrantyGoodsReceivedBy" name="goodsReceivedBy" maxlength="160" value="'+esc(state.access?.user?.displayName||'')+'" placeholder="Staff member who received it"></div>'+ 
    '<div class="form-field"><label for="warrantyGoodsReceivedContact">Receiver contact number</label><input id="warrantyGoodsReceivedContact" name="goodsReceivedContact" maxlength="80" autocomplete="tel" placeholder="Contact number for follow-up"></div>'+ 
    '<div class="form-field"><label for="warrantyClaimQuantity">Claim quantity <span class="required">*</span></label><input id="warrantyClaimQuantity" name="claimQuantity" type="number" min="0.001" step="0.001" value="1" required></div>'+
    '<div class="form-field"><label for="warrantyClaimDate">Claim date <span class="required">*</span></label><input id="warrantyClaimDate" name="claimDate" type="date" value="'+esc(todayISO())+'" required></div>'+
    '<div class="form-field"><label for="warrantyUntil">Warranty valid until</label><input id="warrantyUntil" name="warrantyUntil" type="date"></div>'+
    '<div class="form-field full"><label for="warrantyIssue">Problem reported <span class="required">*</span></label><textarea id="warrantyIssue" name="issue" rows="3" maxlength="2000" required placeholder="Describe the fault or warranty reason"></textarea></div>'+
    '<div class="form-field"><label for="warrantyServiceBill">Warranty service bill</label><input id="warrantyServiceBill" name="serviceBillAmount" type="number" min="0" step="0.01" value="0"></div>'+
    '<div class="form-field"><label for="warrantyServiceDate">Service bill date</label><input id="warrantyServiceDate" name="serviceBillDate" type="date"></div>'+
    '<div class="form-field full"><label for="warrantyServiceReference">Service bill reference</label><input id="warrantyServiceReference" name="serviceBillReference" maxlength="180" placeholder="Repair centre bill or job reference"></div>'+
    '<div class="form-field full"><label for="warrantyInspectionNotes">Testing / inspection notes</label><textarea id="warrantyInspectionNotes" name="inspectionNotes" rows="2" maxlength="5000" placeholder="Inspection findings, test result and condition"></textarea></div>'+ 
    '<div class="form-field full"><label for="warrantyRepairNotes">Repair notes</label><textarea id="warrantyRepairNotes" name="repairNotes" rows="2" maxlength="5000" placeholder="Repair action, parts used and technician notes"></textarea></div>'+ 
    '<div class="form-field full"><label for="warrantyNotes">Additional claim notes</label><textarea id="warrantyNotes" name="notes" rows="2" maxlength="5000" placeholder="Serial number, accessories received and customer instructions"></textarea></div>'+
    '<input type="hidden" name="requestId" value="'+esc(warrantyRequestId())+'"></div>';
}
function openWarrantyClaimForm(invoiceId=''){
  if(!warrantyCanManage()){toast('Only a company administrator can start or process warranty claims.',true);return;}
  if(!warrantyInvoiceList().length){toast('Create a final invoice with a product line before starting a warranty claim.',true);return;}
  showForm('Start warranty claim','Link an invoiced product to its warranty issue and service record.',warrantyCreateMarkup(invoiceId),async values=>{
    const source=warrantySourceFromValue(values.sourceDocument),workflowStages=[values.workflowGoodsReceived,values.workflowRepair,values.workflowInspection].filter(Boolean);await api('/api/warranty-claims','POST',{sourceDocumentType:source?.type,sourceDocumentId:source?.id,invoiceId:warrantySourceInvoice(source)?.id,invoiceItemId:values.invoiceItemId,workflowStages,goodsReceivedAt:values.goodsReceivedAt,goodsReceivedBy:values.goodsReceivedBy,goodsReceivedContact:values.goodsReceivedContact,inspectionNotes:values.inspectionNotes,repairNotes:values.repairNotes,claimQuantity:values.claimQuantity,claimDate:values.claimDate,warrantyUntil:values.warrantyUntil,issue:values.issue,serviceBillAmount:values.serviceBillAmount,serviceBillReference:values.serviceBillReference,serviceBillDate:values.serviceBillDate,notes:values.notes,requestId:values.requestId});
    await refresh();toast('Warranty claim started.');
  },{wide:true,submit:'Start claim'});
  warrantyRefreshItemSelect();
}
function warrantyProcessMarkup(claim){
  const p=warrantyProduct(claim),statuses=warrantyClaimStatuses.map(([value,label])=>'<option value="'+value+'" '+(value===claim.status?'selected':'')+'>'+label+'</option>').join('');
  return '<div class="inline-note">Process the claim here. Replacement consumes the same product from current stock once. Refunds and service bills are recorded against the claim without rewriting the original invoice.</div><div class="form-grid">'+
    '<div class="form-field"><label for="warrantyStatus">Claim status <span class="required">*</span></label><select id="warrantyStatus" name="status" required>'+statuses+'</select></div>'+
    '<div class="form-field"><label for="warrantyResolutionDate">Resolution date</label><input id="warrantyResolutionDate" name="resolutionDate" type="date" value="'+esc(claim.resolution_date||todayISO())+'"></div>'+
    '<div class="form-field"><label for="warrantyProcessBill">Warranty service bill</label><input id="warrantyProcessBill" name="serviceBillAmount" type="number" min="0" step="0.01" value="'+esc(claim.service_bill_amount||0)+'"></div>'+
    '<div class="form-field"><label for="warrantyProcessBillDate">Service bill date</label><input id="warrantyProcessBillDate" name="serviceBillDate" type="date" value="'+esc(claim.service_bill_date||'')+'"></div>'+
    '<div class="form-field full"><label for="warrantyProcessBillReference">Service bill reference</label><input id="warrantyProcessBillReference" name="serviceBillReference" maxlength="180" value="'+esc(claim.service_bill_reference||'')+'" placeholder="Repair centre bill or job reference"></div>'+
    '<div class="form-field full"><div class="panel"><div class="panel-header"><div><div class="panel-title">Same-product replacement</div><div class="panel-subtitle">'+esc(p.name)+' · '+esc(p.sku||'')+' · available '+Number(p.quantity||0)+'</div></div></div><div class="form-grid" style="padding:14px"><div class="form-field"><label for="warrantyReplacementQuantity">Replacement quantity</label><input id="warrantyReplacementQuantity" name="replacementQuantity" type="number" min="0.001" step="0.001" max="'+esc(claim.claim_quantity)+'" value="'+esc(claim.replacement_quantity||claim.claim_quantity)+'"></div><div class="form-field"><label>Product</label><input value="'+esc(p.name+' · '+(p.sku||''))+'" disabled><input type="hidden" name="replacementProductId" value="'+esc(claim.product_id)+'"></div></div></div></div>'+
    '<div class="form-field"><label for="warrantyRefundAmount">Refund amount</label><input id="warrantyRefundAmount" name="refundAmount" type="number" min="0" step="0.01" value="'+esc(claim.refund_amount||0)+'"></div>'+
    '<div class="form-field"><label for="warrantyRefundDate">Refund date</label><input id="warrantyRefundDate" name="refundDate" type="date" value="'+esc(claim.refund_date||'')+'"></div>'+
    '<div class="form-field"><label for="warrantyRefundMethod">Refund method</label><input id="warrantyRefundMethod" name="refundMethod" maxlength="80" value="'+esc(claim.refund_method||'')+'" placeholder="Bank transfer, cash, card"></div>'+
    '<div class="form-field"><label for="warrantyRefundReference">Refund reference</label><input id="warrantyRefundReference" name="refundReference" maxlength="180" value="'+esc(claim.refund_reference||'')+'"></div>'+
    '<div class="form-field full"><fieldset class="workflow-stage-fieldset"><legend>Process stages <span class="required">*</span></legend>'+Object.entries(warrantyWorkflowLabels).map(([value,label])=>'<label><input type="checkbox" name="workflow-'+value+'" value="'+value+'" '+(warrantyWorkflowStages(claim.workflow_stages).includes(value)?'checked':'')+'> '+label+'</label>').join('')+'</fieldset></div>'+ 
    '<div class="form-field"><label for="warrantyGoodsReceivedAt">Goods received date and time</label><input id="warrantyGoodsReceivedAt" name="goodsReceivedAt" type="datetime-local" value="'+esc(claim.goods_received_at||'')+'"></div><div class="form-field"><label for="warrantyGoodsReceivedBy">Received by</label><input id="warrantyGoodsReceivedBy" name="goodsReceivedBy" maxlength="160" value="'+esc(claim.goods_received_by||'')+'"></div><div class="form-field"><label for="warrantyGoodsReceivedContact">Receiver contact number</label><input id="warrantyGoodsReceivedContact" name="goodsReceivedContact" maxlength="80" value="'+esc(claim.goods_received_contact||'')+'"></div>'+ 
    '<div class="form-field full"><label for="warrantyInspectionNotes">Testing / inspection notes</label><textarea id="warrantyInspectionNotes" name="inspectionNotes" rows="2" maxlength="5000">'+esc(claim.inspection_notes||'')+'</textarea></div><div class="form-field full"><label for="warrantyRepairNotes">Repair notes</label><textarea id="warrantyRepairNotes" name="repairNotes" rows="2" maxlength="5000">'+esc(claim.repair_notes||'')+'</textarea></div>'+ 
    '<div class="form-field full"><label for="warrantyProcessNotes">Additional processing notes</label><textarea id="warrantyProcessNotes" name="notes" rows="3" maxlength="5000">'+esc(claim.notes||'')+'</textarea></div>'+ 
    '<input type="hidden" name="requestId" value="'+esc(warrantyRequestId())+'"></div>';
}
function openWarrantyProcess(id){
  const claim=warrantyClaims().find(row=>row.id===id);if(!claim){toast('Warranty claim was not found.',true);return;}
  if(!warrantyCanManage()){toast('Only a company administrator can process warranty claims.',true);return;}
  showForm('Process '+claim.claim_number,'Record inspection, repair, same-product replacement or a refund.',warrantyProcessMarkup(claim),async values=>{
    const workflowStages=Object.entries(warrantyWorkflowLabels).filter(([value])=>values['workflow-'+value]).map(([value])=>value);await api('/api/warranty-claims/'+encodeURIComponent(id),'PUT',{status:values.status,resolutionDate:values.resolutionDate,serviceBillAmount:values.serviceBillAmount,serviceBillReference:values.serviceBillReference,serviceBillDate:values.serviceBillDate,replacementProductId:values.replacementProductId,replacementQuantity:values.replacementQuantity,refundAmount:values.refundAmount,refundMethod:values.refundMethod,refundReference:values.refundReference,refundDate:values.refundDate,workflowStages,goodsReceivedAt:values.goodsReceivedAt,goodsReceivedBy:values.goodsReceivedBy,goodsReceivedContact:values.goodsReceivedContact,inspectionNotes:values.inspectionNotes,repairNotes:values.repairNotes,notes:values.notes,requestId:values.requestId,eventNotes:values.notes});
    await refresh();toast('Warranty claim updated.');
  },{wide:true,submit:'Save claim update'});
}
function openWarrantyReview(id){
  const claim=warrantyClaims().find(row=>row.id===id);if(!claim){toast('Warranty claim was not found.',true);return;}
  const invoice=warrantyInvoice(claim),c=warrantyCustomer(claim),p=warrantyProduct(claim),events=warrantyClaimEvents().filter(row=>row.claim_id===id);
  const eventMarkup=events.length?'<div class="timeline-list">'+events.map(row=>'<div class="timeline-item"><span class="timeline-dot"></span><div><strong>'+esc(row.event_type.replaceAll('_',' '))+'</strong><small>'+esc(row.from_status?row.from_status+' → ':'')+esc(row.to_status||'')+(row.amount? ' · '+warrantyMoney(row.amount):'')+' · '+esc(row.created_at||'')+'</small><small>'+esc(row.notes||'')+'</small></div></div>').join('')+'</div>':'<p class="setup-help">No claim events recorded.</p>';
  const source=warrantySourceDocuments().find(doc=>doc.type===claim.source_document_type&&doc.id===claim.source_document_id),workflow=warrantyWorkflowStages(claim.workflow_stages).map(value=>warrantyWorkflowLabels[value]).join(', ')||'Not recorded',content='<div class="detail-grid"><div class="detail-stat"><span>Source document</span><strong>'+esc(source?.label||'Final invoice')+' · '+esc(source?.number||invoice?.number||claim.invoice_id)+'</strong></div><div class="detail-stat"><span>Customer</span><strong>'+esc(c?.name||'—')+'</strong><small>'+esc(c?.address||'Address not recorded')+'</small></div><div class="detail-stat"><span>Product</span><strong>'+esc(p.name)+' · '+esc(p.sku||'')+'</strong></div><div class="detail-stat"><span>Claim quantity</span><strong>'+Number(claim.claim_quantity)+'</strong></div><div class="detail-stat"><span>Claim date</span><strong>'+esc(claim.claim_date)+'</strong></div><div class="detail-stat"><span>Status</span><strong>'+esc(warrantyStatusLabel(claim.status))+'</strong></div><div class="detail-stat"><span>Selected stages</span><strong>'+esc(workflow)+'</strong></div><div class="detail-stat"><span>Received by</span><strong>'+esc(claim.goods_received_by||'Not recorded')+'</strong><small>'+esc(claim.goods_received_at||'')+' '+esc(claim.goods_received_contact||'')+'</small></div><div class="detail-stat"><span>Service bill</span><strong>'+warrantyMoney(claim.service_bill_amount)+'</strong></div><div class="detail-stat"><span>Refund recorded</span><strong>'+warrantyMoney(claim.refund_amount)+'</strong></div></div><div class="detail-heading"><strong>Reported issue</strong></div><p>'+esc(claim.issue||'—')+'</p><div class="detail-heading"><strong>Testing / inspection notes</strong></div><p>'+esc(claim.inspection_notes||'—')+'</p><div class="detail-heading"><strong>Repair notes</strong></div><p>'+esc(claim.repair_notes||'—')+'</p><div class="detail-heading"><strong>Connected claim history</strong><span class="panel-head-meta">Original invoice preserved</span></div>'+eventMarkup+'<div class="detail-actions">'+(warrantyCanManage()&&claim.status!=='closed'?'<button class="button primary" data-action="process-warranty-claim" data-id="'+esc(id)+'">Process claim</button>':'')+'<button class="button" data-action="close-modal">Close</button></div>';
  showContentModal(claim.claim_number,p.name+' · '+warrantyStatusLabel(claim.status),content,{wide:true});
}
function warrantyReceiptMarkup(claim){
  const invoice=warrantyInvoice(claim),c=warrantyCustomer(claim),p=warrantyProduct(claim),business=(invoice&&company(invoice.company_id))||defaultCompany();
  const text=value=>esc(value||'Not recorded');
  return '<div class="print-wrap"><article class="print-document pdf-document"><div class="print-top"><div><div class="print-company">'+text(business.name)+'</div><div class="print-company-details">'+text(business.address)+'</div></div><div class="print-doc-title doc-identification"><h2>Goods received for repair</h2><strong>'+text(claim.claim_number)+'</strong><div class="print-meta">Claim / intake date: '+text(claim.claim_date)+'</div></div></div>'+
    '<div class="print-parties"><div class="print-party"><div class="print-party-label">CUSTOMER</div><strong>'+text(c?.name)+'</strong><div>'+text(c?.phone)+'<br>'+text(c?.email)+'</div></div><div class="print-party"><div class="print-party-label">ORIGINAL INVOICE</div><strong>'+text(invoice?.number)+'</strong><div>Invoice date: '+text(invoice?.invoice_date)+'</div></div></div>'+
    '<table class="data-table"><thead><tr><th>PRODUCT / SKU</th><th>QUANTITY</th></tr></thead><tbody><tr><td>'+text(p.name)+(p.sku?' · '+esc(p.sku):'')+'</td><td>'+esc(claim.claim_quantity)+'</td></tr></tbody></table><div class="detail-heading"><strong>Reported problem</strong></div><p style="white-space:pre-wrap">'+text(claim.issue)+'</p><div class="detail-heading"><strong>Intake / processing notes</strong></div><p style="white-space:pre-wrap">'+text(claim.notes)+'</p><p class="print-meta">Reference: '+text(claim.claim_number)+'. This note identifies the linked warranty claim; verify the product, serial number, condition and accessories at handover.</p><div class="print-parties" style="margin-top:55px"><div>_________________________<br>Received by / date</div><div>_________________________<br>Customer / date</div></div></article></div>';
}
function openWarrantyReceipt(id){
  const claim=warrantyClaims().find(row=>row.id===id);if(!claim){toast('Warranty claim was not found.',true);return;}
  showContentModal('Goods received note · '+claim.claim_number,'Review the intake details, then print or save as PDF.',warrantyReceiptMarkup(claim),{wide:true,print:true});
}
function warrantyAccessNotice(){
  if(warrantyCanManage())return '';
  const user=state.access?.user||{},role=String(user.role||'').replaceAll('_',' ');
  if(user.isSuper)return '<div class="inline-note"><strong>Company access required:</strong> Platform administrator access is management-only. Sign in with the company administrator account for this company to start or process warranty claims.</div>';
  if(role&&role!=='company admin')return '<div class="inline-note"><strong>View-only warranty access:</strong> This account is signed in as '+esc(role)+'. Only the company administrator can start or process a claim. Open a final invoice with a product line after signing in with that account.</div>';
  return '<div class="inline-note"><strong>Warranty claim actions are unavailable:</strong> The company administrator must enable Warranty Claims create/edit access for this account, or you must sign in with the company administrator account.</div>';
}
function renderWarrantyClaims(){
  const rows=[...warrantyClaims()].sort((a,b)=>String(b.claim_date||'').localeCompare(String(a.claim_date||''))),active=rows.filter(row=>!['closed','rejected'].includes(row.status)).length,replaced=rows.filter(row=>row.status==='replaced').length,refunded=rows.filter(row=>row.status==='refunded').reduce((sum,row)=>sum+Number(row.refund_amount||0),0),service=rows.reduce((sum,row)=>sum+Number(row.service_bill_amount||0),0);
  const actions=warrantyCanManage()?'<button class="button primary" data-action="new-repair-intake" data-type="warranty_intake"><span class="plus">+</span> Start non-stock warranty claim</button>':'';
  const body=table(['CLAIM','INVOICE / CUSTOMER','PRODUCT','CLAIM DATE','STATUS','SERVICE BILL','OUTCOME',''],rows.map(claim=>{
    const invoice=warrantyInvoice(claim),c=warrantyCustomer(claim),p=warrantyProduct(claim),outcome=claim.status==='replaced'?'Same product replaced':claim.status==='refunded'?'Refund '+warrantyMoney(claim.refund_amount):claim.status==='repaired'?'Repaired':claim.status==='rejected'?'Rejected':'In progress';
    return '<tr'+searchRow('warranty-claims',{...claim,invoice_number:invoice?.number,customer:c?.name,product:p.name,sku:p.sku})+'><td><span class="table-primary">'+esc(claim.claim_number)+'</span><span class="table-secondary">'+Number(claim.claim_quantity)+' unit'+(Number(claim.claim_quantity)===1?'':'s')+'</span></td><td><span class="table-primary">'+esc(invoice?.number||claim.invoice_id)+'</span><span class="table-secondary">'+esc(c?.name||'—')+'</span></td><td><span class="table-primary">'+esc(p.name)+'</span><span class="table-secondary">'+esc(p.sku||'')+'</span></td><td>'+esc(claim.claim_date||'—')+'</td><td>'+badge(warrantyStatusLabel(claim.status))+'</td><td class="amount-cell">'+warrantyMoney(claim.service_bill_amount)+'</td><td>'+esc(outcome)+'</td><td><button class="row-action" data-action="review-warranty-claim" data-id="'+esc(claim.id)+'" title="Review claim">◎</button> '+(warrantyCanManage()&&claim.status!=='closed'?'<button class="row-action" data-action="process-warranty-claim" data-id="'+esc(claim.id)+'" title="Process claim">↻</button>':'')+'</td></tr>';
  }),'No warranty claims have been started. Use Start non-stock warranty claim or open an invoice and use its warranty action.');
  return pageHeading('Warranty claims','Track customer warranty cases separately from inventory.',actions)+warrantyAccessNotice()+'<div class="inline-note"><strong>Non-stock workflow:</strong> Warranty intake records the item name, fault, optional serial, received details and repair or testing process without selecting an inventory product or changing stock. Link a quotation, proforma invoice or final invoice only as a customer reference.</div><div class="report-grid">'+metric('Open claims',active,'receipt','','Awaiting completion','')+metric('Replacements',replaced,'box','','Legacy stock claims only','')+metric('Service bills',warrantyMoney(service),'expense','red','Recorded warranty service cost','')+metric('Refunds',warrantyMoney(refunded),'wallet','gold','Recorded settlement amount','')+'</div><div class="toolbar">'+makeSearch('Claim number, invoice, product or customer')+'<span class="toolbar-spacer"></span><span class="panel-head-meta">'+rows.length+' legacy claims</span></div><div class="table-card" id="warrantyClaimTable">'+body+'</div><div class="table-meta"><span>New claims use the separate non-stock intake below. Existing claims remain available for history.</span><span>Original invoices and payments are never overwritten.</span></div>';
}
document.addEventListener('change',event=>{
  if(event.target.id==='warrantyInvoiceId')warrantyRefreshItemSelect();
  if(event.target.id==='warrantyItemId')warrantyUpdateSelection();
});
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-action]');if(!button)return;
  const action=button.dataset.action;
  if(action==='new-warranty-claim'){event.preventDefault();if(typeof openRepairIntakeForm==='function')openRepairIntakeForm('warranty_intake',button.dataset.invoiceId?'invoice:'+button.dataset.invoiceId:'');else openWarrantyClaimForm(button.dataset.invoiceId||'');return;}
  if(action==='review-warranty-claim'){event.preventDefault();openWarrantyReview(button.dataset.id);return;}
  if(action==='warranty-receipt'){event.preventDefault();openWarrantyReceipt(button.dataset.id);return;}
  if(action==='process-warranty-claim'){event.preventDefault();openWarrantyProcess(button.dataset.id);return;}
});


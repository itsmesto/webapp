/* Focused security/profile, settings and quotation-editor updates. */
(function invoiceyFeatureUpdates(){
  const richTags=new Set(['p','div','br','strong','b','em','i','u','ul','ol','li','span']);
  let activeRichEditor=null;

  function cleanRichMarkup(value){
    const source=document.createElement('div');source.innerHTML=String(value||'');
    const root=document.createElement('div');
    const visit=(node,parent)=>{
      if(node.nodeType===Node.TEXT_NODE){parent.appendChild(document.createTextNode(node.nodeValue||''));return;}
      if(node.nodeType!==Node.ELEMENT_NODE)return;
      let tag=String(node.tagName||'').toLowerCase();
      if(tag==='font')tag='span';
      if(!richTags.has(tag)){[...node.childNodes].forEach(child=>visit(child,parent));return;}
      const el=document.createElement(tag);
      if(tag==='span'||tag==='p'||tag==='div'){
        const font=String(node.style?.fontSize||'').toLowerCase(),align=String(node.style?.textAlign||'').toLowerCase(),weight=String(node.style?.fontWeight||'').toLowerCase(),style=String(node.style?.fontStyle||'').toLowerCase(),decoration=String(node.style?.textDecoration||'').toLowerCase(),color=String(node.style?.color||'').toLowerCase(),highlight=String(node.style?.backgroundColor||'').toLowerCase();
        if(/^(?:[1-7](?:px|pt)|small|medium|large|x-large|xx-large)$/.test(font))el.style.fontSize=font;
        if(/^(?:left|center|right|justify)$/.test(align))el.style.textAlign=align;
        if(/^(?:normal|bold|600|700)$/.test(weight))el.style.fontWeight=weight;
        if(/^(?:normal|italic)$/.test(style))el.style.fontStyle=style;
        if(/^(?:none|underline)$/.test(decoration))el.style.textDecoration=decoration;
        if(/^(?:#[0-9a-f]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|[a-z]{1,20})$/i.test(color))el.style.color=color;
        if(/^(?:#[0-9a-f]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|[a-z]{1,20})$/i.test(highlight))el.style.backgroundColor=highlight;
      }
      if(node.tagName.toLowerCase()==='font'){
        const size=String(node.getAttribute('size')||''),color=String(node.getAttribute('color')||'').toLowerCase();el.style.fontSize=({1:'12px',2:'14px',3:'16px',4:'18px',5:'22px',6:'28px',7:'36px'})[size]||'16px';if(/^(?:#[0-9a-f]{3,8}|[a-z]{1,20})$/i.test(color))el.style.color=color;
      }
      if(tag==='ol'){const type=String(node.getAttribute('type')||'1');if(/^[1AaIi]$/.test(type))el.setAttribute('type',type.toUpperCase());}
      parent.appendChild(el);[...node.childNodes].forEach(child=>visit(child,el));
    };
    [...source.childNodes].forEach(node=>visit(node,root));
    return root.innerHTML.replace(/(?:\r\n|\r|\n)/g,'<br>').trim();
  }
  function richHtml(value){
    const raw=String(value||'');
    if(!/<[a-z][^>]*>/i.test(raw))return esc(raw).replace(/\r?\n/g,'<br>');
    return cleanRichMarkup(raw);
  }
  function richEditor(label,name,value,placeholder='Write a clear description…'){
    const clean=richHtml(value)||'<p><br></p>';
    return `<div class="form-field full rich-editor" data-rich-editor="${esc(name)}"><label>${esc(label)} <span class="field-hint">Formatting is kept in the quotation and PDF</span></label><div class="rich-toolbar" role="toolbar" aria-label="${esc(label)} formatting"><span class="rich-toolbar-caption">Text style</span><button type="button" class="rich-tool" data-rich-command="bold" title="Bold"><b>B</b><span class="rich-tool-text">Bold</span></button><button type="button" class="rich-tool" data-rich-command="italic" title="Italic"><i>I</i><span class="rich-tool-text">Italic</span></button><button type="button" class="rich-tool" data-rich-command="underline" title="Underline"><u>U</u><span class="rich-tool-text">Underline</span></button><span class="rich-toolbar-divider"></span><select class="rich-font-size" aria-label="Font size"><option value="">Font size</option><option value="12px">12 px · Small</option><option value="14px">14 px</option><option value="16px">16 px · Normal</option><option value="18px">18 px</option><option value="22px">22 px · Large</option><option value="28px">28 px · Extra large</option><option value="36px">36 px · Title</option></select><button type="button" class="rich-tool" data-rich-command="insertUnorderedList" title="Bullet list">• <span class="rich-tool-text">Bullets</span></button><button type="button" class="rich-tool" data-rich-command="insertOrderedList" title="Numbered list">1. <span class="rich-tool-text">Numbers</span></button><span class="rich-toolbar-divider"></span><button type="button" class="rich-tool" data-rich-command="justifyLeft" title="Align left">L<span class="rich-tool-text">Left</span></button><button type="button" class="rich-tool" data-rich-command="justifyCenter" title="Align center">C<span class="rich-tool-text">Center</span></button><button type="button" class="rich-tool" data-rich-command="justifyRight" title="Align right">R<span class="rich-tool-text">Right</span></button><button type="button" class="rich-tool" data-rich-command="undo" title="Undo">↶<span class="rich-tool-text">Undo</span></button><button type="button" class="rich-tool" data-rich-command="redo" title="Redo">↷<span class="rich-tool-text">Redo</span></button></div><div class="rich-editor-surface" contenteditable="true" role="textbox" aria-multiline="true" data-rich-input="${esc(name)}" data-placeholder="${esc(placeholder)}">${clean}</div><input type="hidden" name="${esc(name)}" value="${esc(clean)}"><p class="setup-help rich-editor-help">Tap a style, select a font size, then type. Use Enter for a new paragraph. Changes appear in the quotation and PDF.</p></div>`;
  }
  function syncRichEditors(root=document){
    $$('.rich-editor',root).forEach(box=>{const surface=$('.rich-editor-surface',box),hidden=$('[name="'+CSS.escape(box.dataset.richEditor||'')+'"]',box);if(surface&&hidden)hidden.value=richHtml(surface.innerHTML);});
  }
  function execRich(command,value=''){
    const editor=activeRichEditor||$('.rich-editor-surface');if(!editor)return;editor.focus();try{document.execCommand('styleWithCSS',false,false);}catch{}document.execCommand(command,false,value||null);editor.dispatchEvent(new Event('input',{bubbles:true}));
  }

  function notificationAlertsEnabled(){try{return localStorage.getItem('invoicey-notification-alerts')!=='off';}catch{return true;}}
  function refreshNotificationButton(){const button=$('#notificationButton');if(!button)return;const enabled=notificationAlertsEnabled();button.setAttribute('aria-pressed',String(enabled));button.setAttribute('aria-label',enabled?'Stock alerts enabled':'Stock alerts muted');button.classList.toggle('is-muted',!enabled);}
  function toggleNotifications(){const enabled=!notificationAlertsEnabled();try{localStorage.setItem('invoicey-notification-alerts',enabled?'on':'off');}catch{}refreshNotificationButton();toast(enabled?'Stock alerts enabled.':'Stock alerts muted.');}
  refreshNotificationButton();

  // The account profile is deliberately limited to the authenticated user.
  // Company administrators continue to manage company users separately.
  const originalRenderSettings=renderSettings;
  renderSettings=function(){
    const base=originalRenderSettings();
    const user=state.access?.user||{};
    const profile=`<section class="settings-panel personal-profile-panel"><div class="settings-section-heading"><div><h2>My profile</h2><p>Update your personal account details. This profile belongs only to the signed-in user.</p></div><span class="profile-security-badge">Private account</span></div><form id="accountProfileForm" class="form-grid two-column"><label>Full name<input name="displayName" required maxlength="120" autocomplete="name" value="${esc(user.displayName||'')}"></label><label>Username<input value="${esc(user.username||'')}" readonly aria-describedby="profileUsernameHelp"><span id="profileUsernameHelp" class="field-hint">Username cannot be changed here.</span></label><label class="form-field full">Verified account email<input value="${esc(user.email||'Not verified')}" readonly><span class="field-hint">Change and verify this email in Account recovery email above.</span></label><div class="form-field full"><button class="button primary" type="submit">Save my profile</button></div></form></section>`;
    const sound=`<section class="settings-panel sound-settings-panel"><div class="settings-section-heading"><div><h2>Sound &amp; notifications</h2><p>Manage interface sounds and stock-alert notifications from Settings.</p></div></div><div class="settings-control-grid"><div><strong>Interface sounds</strong><p>Play a short sound when buttons and tabs are used.</p></div><button class="button" id="soundToggle" data-action="toggle-sounds" type="button"><span id="soundIcon" aria-hidden="true">🔊</span> Sound on/off</button><div><strong>Stock alerts</strong><p>Show low-stock alerts when you open the alert shortcut.</p></div><button class="button" id="notificationToggle" data-action="toggle-notifications" type="button">Stock alerts on/off</button></div></section>`;
    const sessions=`<section class="settings-panel session-management-panel"><div class="settings-section-heading"><div><h2>Signed-in devices</h2><p>Review where your account is signed in and sign out devices you no longer use.</p></div><span class="profile-security-badge">Account security</span></div><div id="sessionList" class="session-list"><div class="empty-row">Loading signed-in devices…</div></div><button class="button danger-action" type="button" data-action="logout-all-sessions">Log out all other devices</button></section>`;
    const deletion=`<section class="settings-panel account-deletion-panel"><div class="settings-section-heading"><div><h2>Account &amp; data deletion</h2><p>Request deletion of your itsme invoicey account and its company workspace data. We verify requests before processing.</p></div></div><a class="button danger-action" href="https://itsmesto.lk/delete-account" target="_blank" rel="noopener noreferrer">How to request account deletion</a></section>`;
    return base+profile+sound+sessions+deletion;
  };

  async function loadSessions(){
    const target=$('#sessionList');if(!target)return;
    try{const items=await api('/api/auth/sessions');target.innerHTML=items.length?items.map(session=>{const last=session.lastSeen?dateFmt(String(session.lastSeen).slice(0,10))+' '+String(session.lastSeen).slice(11,16):'Unknown time';return `<article class="session-card ${session.current?'current-session':''}"><div><strong>${session.current?'This device':'Signed-in device'}</strong><span>${esc(session.userAgent||'Unknown browser')}</span><small>${esc(session.companyName||'All companies')} · Last active ${esc(last)}</small></div><div class="session-card-actions">${session.current?'<span class="session-current-badge">Current</span>':`<button class="button small" type="button" data-action="revoke-session" data-id="${esc(session.id)}">Sign out</button>`}</div></article>`}).join(''):'<div class="empty-row">No active sessions were found.</div>';}catch(error){target.innerHTML=`<div class="empty-row">${esc(error.message)}</div>`;}
  }
  async function revokeSession(id){try{await api('/api/auth/sessions/'+encodeURIComponent(id),'DELETE',{});toast('The device was signed out.');await loadSessions();}catch(error){toast(error.message,true);}}
  async function revokeOtherSessions(){if(!confirm('Sign out every other device? This current device will stay signed in.'))return;try{await api('/api/auth/sessions/revoke-all','POST',{keepCurrent:true});toast('All other devices were signed out.');await loadSessions();}catch(error){toast(error.message,true);}}

  // Replace the plain quotation Notes input with a safe, mobile-friendly
  // description editor. The existing notes column remains backwards compatible.
  function openQuoteForm(quoteId=''){
    if(!arr('customers').length){toast('Add a customer before creating a quotation.',true);return;}
    if(!arr('companies').length){toast('Add a company profile before creating a quotation.',true);setView('settings');return;}
    const existing=quoteId?byId(arr('quotations'),quoteId):null;
    const options=[{value:'',label:'Select a customer…'},...arr('customers').map(c=>({value:c.id,label:c.name}))];
    const entity=existing?.company_id||defaultCompany().id,terms=existing?.terms??company(entity)?.terms_conditions??'',discountPercent=Number(existing?.discount_rate)||0;
    const proforma=existing?.document_kind==='proforma';
    const markup=`<div class="form-grid"><div class="form-field"><label for="f-companyId">Company / entity <span class="required">*</span></label><select id="f-companyId" name="companyId" required>${companyOptions(entity)}</select></div>${selectField('Customer','customerId',options,existing?.customer_id||'')}${selectField('Document type','documentType',proforma?[{value:'proforma',label:'Proforma invoice'}]:[{value:'quotation',label:'Quotation'},{value:'estimate',label:'Estimate'}],proforma?'proforma':existing?.document_type||'quotation')}<div class="form-field full" id="companyPreview">${companyPreviewMarkup(entity)}</div>${field('Project name','projectName','text',existing?.project_key?byId(arr('projects'),arr('projects').find(p=>p.project_key===existing.project_key)?.id)?.title||'':'',false,'full')}<div class="helper-caption form-field full">Project Key is generated when you save and remains the same when this document is converted to an invoice.</div>${field('Quote date','quoteDate','date',existing?.quote_date||todayISO(),true)}${field('Valid until','validUntil','date',existing?.valid_until||'')}${selectField('Status','status',[{value:'draft',label:'Draft'},{value:'sent',label:'Sent'}],existing?.status||'draft',false)}${richEditor('Quotation description','notes',existing?.notes||'','Describe the work, deliverables or offer…')}<div class="form-field full"><label for="f-terms">Terms &amp; conditions <span class="field-hint">Copied from the selected company · editable for this document</span></label><textarea id="f-terms" name="terms" class="terms-document">${esc(terms)}</textarea></div>${linesEditor('quotation',existing?quoteItems(existing.id):[])}</div>`;
    showForm(existing?(proforma?'Edit proforma invoice':existing.document_type==='estimate'?'Edit estimate':'Edit quotation'):'New quotation','Prepare a clear quotation or estimate. Products update stock only after conversion to an invoice; services never affect stock.',markup,async form=>api(existing?`/api/quotations/${existing.id}`:'/api/quotations',existing?'PUT':'POST',{...form,...(proforma?{documentType:existing.document_type||'quotation',documentKind:'proforma'}:{}),items:await persistServiceCatalog(readLines('quotation'))}),{wide:true,submit:existing?'Save document':'Create document'});
    $('#f-taxRate').value=String(existing?.tax_rate||0);applyDocumentDiscount(existing,discountPercent);updateLineTotals();
  }
  globalThis.openQuoteForm=openQuoteForm;

  function richDocumentSection(title,value){const html=richHtml(value);if(!html||html==='<p><br></p>')return '';return `<section class="doc-notes doc-rich-notes"><span class="doc-section-kicker">${esc(title)}</span><div class="doc-rich-content">${html}</div></section>`;}
  function quotePrintMarkup(quote){
    const c=customer(quote.customer_id),profile=company(quote.company_id),lines=quoteItems(quote.id);
    const proforma=quote.document_kind==='proforma',advance=proforma?arr('proforma_payments').filter(row=>row.quotationId===quote.id).reduce((sum,row)=>sum+Number(row.amount||0),0):0;
    const meta=`<div class="doc-reference-pair"><span>${proforma?'Proforma invoice':quote.document_type==='estimate'?'Estimate':'Quotation'} number</span><strong>${esc(quote.number)}</strong></div><div class="doc-reference-pair"><span>Project Key</span><strong>${esc(quote.project_key||'—')}</strong></div><div class="doc-reference-pair"><span>Prepared</span><strong>${dateFmt(quote.quote_date)}</strong></div><div class="doc-reference-pair"><span>Valid until</span><strong>${dateFmt(quote.valid_until)}</strong></div>${proforma&&quote.source_quotation_number&&quote.source_quotation_number!==quote.number?`<div class="doc-reference-pair"><span>From quotation</span><strong>${esc(quote.source_quotation_number)}</strong></div>`:''}${proforma?`<div class="doc-reference-pair"><span>Advance received</span><strong>${money(advance)}</strong></div><div class="doc-reference-pair"><span>Balance requested</span><strong>${money(Math.max(0,Number(quote.total)-advance))}</strong></div>`:''}`;
    const content=`${documentRecipient('PREPARED FOR',c,proforma?'PROFORMA DETAILS':quote.document_type==='estimate'?'ESTIMATE DETAILS':'QUOTATION DETAILS',meta)}${richDocumentSection('DESCRIPTION',quote.notes)}${documentItemTable(lines)}${documentTotals(quote,proforma?'Proforma total':quote.document_type==='estimate'?'Estimate total':'Quotation total')}${bankInstructions(profile,quote.number)}${documentTerms(quote.terms)}`;
    return documentShell(profile,proforma?'PROFORMA INVOICE':quote.document_type==='estimate'?'ESTIMATE':'QUOTATION',quote.number,quote.quote_date,'Valid until',quote.valid_until,content);
  }
  globalThis.quotePrintMarkup=quotePrintMarkup;

  document.addEventListener('focusin',event=>{if(event.target.matches('.rich-editor-surface'))activeRichEditor=event.target;});
  document.addEventListener('input',event=>{if(event.target.matches('.rich-editor-surface')){activeRichEditor=event.target;const box=event.target.closest('.rich-editor'),hidden=$('[name="'+CSS.escape(box?.dataset.richEditor||'')+'"]',box);if(hidden)hidden.value=richHtml(event.target.innerHTML);}});
  document.addEventListener('submit',()=>syncRichEditors(),true);
  document.addEventListener('mousedown',event=>{if(event.target.closest('.rich-tool'))event.preventDefault();});
  document.addEventListener('change',event=>{if(event.target.matches('.rich-font-size')){execRich('fontSize',event.target.value);event.target.value='';}});
  document.addEventListener('click',async event=>{
    const command=event.target.closest('[data-rich-command]');
    if(command){event.preventDefault();execRich(command.dataset.richCommand);return;}
    const notify=event.target.closest('[data-action="toggle-notifications"]');
    if(notify){event.preventDefault();toggleNotifications();return;}
  });
  document.addEventListener('click',event=>{const action=event.target.closest('[data-action]')?.dataset.action;if(action==='toggle-sounds')setTimeout(refreshSoundButton,0);if(action==='revoke-session'){event.preventDefault();void revokeSession(event.target.closest('[data-action]').dataset.id);return;}if(action==='logout-all-sessions'){event.preventDefault();void revokeOtherSessions();return;}if(action==='settings'&&state.view!=='settings')setTimeout(()=>{refreshSoundButton();refreshNotificationButton();loadSessions();},0);});
  document.addEventListener('submit',async event=>{
    if(event.target.id!=='accountProfileForm')return;
    event.preventDefault();const form=event.target,button=form.querySelector('button[type="submit"]');if(!form.reportValidity())return;const old=button.textContent;button.disabled=true;button.textContent='Saving…';
    try{const values=Object.fromEntries(new FormData(form).entries());const result=await api('/api/auth/profile','PUT',{displayName:values.displayName});if(state.access?.user)state.access.user.displayName=result.displayName;await refresh();toast('Your profile was updated.');}catch(error){toast(error.message,true);}finally{button.disabled=false;button.textContent=old;}
  });
  if(state?.data&&state.view==='settings'){renderPage();loadSessions();}
  refreshSoundButton();refreshNotificationButton();
})();

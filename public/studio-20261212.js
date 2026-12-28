/* Document studio (loaded last).
   1. Saved terms & conditions library: pick, auto-fill, save and manage terms for invoices and quotations.
   2. Document design: ready-made templates plus colour, font, logo and layout choices, applied to every printed
      invoice, quotation, proforma, purchase order and receipt.
   Nothing here changes how documents are saved; it only fills the terms box and styles the printed page. */
(function documentStudio(){
  'use strict';
  const KINDS=[['invoice','Invoices'],['quotation','Quotations'],['proforma','Proforma invoices']];
  const TEMPLATES=[
    ['classic','Classic','Clean and familiar, with a coloured line under the letterhead.'],
    ['modern','Modern','A bold coloured header band with white lettering.'],
    ['minimal','Minimal','Light and airy. No heavy colour, lots of white space.'],
    ['elegant','Elegant','Centred letterhead with fine double rules. Great for services.'],
    ['compact','Compact','Smaller type and tight rows. Fits more items on a page.'],
    ['stripe','Stripe','A side accent bar and softly tinted rows.'],
    ['bold','Bold','Big coloured title and heavy rules. Easy to spot in a pile.'],
    ['ledger','Ledger','Full grid like an accounting book. Formal and precise.']
  ];
  const FONTS=[['sans','Sans-serif (Arial)'],['serif','Serif (Georgia)'],['rounded','Friendly (Trebuchet)'],['mono','Typewriter (Consolas)']];
  const SWATCHES=['#1f5fae','#0f766e','#15803d','#b45309','#b91c1c','#7c3aed','#be185d','#334155'];
  const STARTERS=[
    {name:'Payment within 14 days',body:'1. Payment is due within 14 days of the invoice date.\n2. Please quote the invoice number with every payment.\n3. Late payments may be subject to a charge on the overdue balance.\n4. Goods remain the property of the seller until paid in full.',kinds:['invoice']},
    {name:'Quotation validity and advance',body:'1. This quotation is valid for 14 days from the date of issue.\n2. An advance payment is required to confirm the order.\n3. Prices exclude any taxes not shown on this document.\n4. Delivery or completion dates are estimates and start after the advance is received.',kinds:['quotation','proforma']},
    {name:'Warranty and returns',body:'1. Warranty applies only to the items and period shown on this document.\n2. Warranty does not cover misuse, physical damage, liquid damage or unauthorised repair.\n3. Keep this document as proof of purchase. A warranty claim needs it.\n4. Goods cannot be returned or exchanged unless faulty.'}
  ];
  const DEFAULT_DESIGN={template:'classic',accent:'',font:'sans',logoSize:'md',logoAlign:'left',tableStyle:'lines',showBank:true,showProjectKey:true,showSerials:true,paper:'a4'};

  const DEFAULT_LETTERHEAD={enabled:false,image:'',name:'',topMm:45,bottomMm:25,sideMm:15,leftMm:15,rightMm:15,hideHeader:true,hideFooter:true};
  let studio={terms:[],design:{...DEFAULT_DESIGN},letterhead:{...DEFAULT_LETTERHEAD},numbering:{},loaded:false};
  let loading=null;
  const $=(sel,root=document)=>root.querySelector(sel);
  const $$=(sel,root=document)=>[...root.querySelectorAll(sel)];
  const html=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const call=(typeof api==='function')?api:null;
  const accessible=()=>typeof state!=='undefined'&&state.data&&state.access&&!state.access.user?.isSuper;

  const fromServer=data=>({terms:data.terms||[],design:{...DEFAULT_DESIGN,...(data.design||{})},letterhead:{...DEFAULT_LETTERHEAD,...(data.letterhead||{})},numbering:data.numbering||{},loaded:true});
  function load(force=false){
    if(!accessible()||!call)return Promise.resolve(studio);
    if(studio.loaded&&!force)return Promise.resolve(studio);
    if(loading&&!force)return loading;
    loading=call('/api/doc-studio').then(data=>{studio=fromServer(data);loading=null;return studio;}).catch(()=>{loading=null;return studio;});
    return loading;
  }
  async function save(patch){
    const data=await call('/api/doc-studio','PUT',patch);
    studio=fromServer(data);
    return studio;
  }

  /* ---------- 1. Saved terms in the invoice / quotation form ---------- */
  function formKind(modal){
    const target=$('[name="targetDocument"]',modal);if(target)return target.value==='proforma'?'proforma':'invoice';
    if($('[name="invoiceDate"]',modal))return 'invoice';
    if($('[name="quoteDate"]',modal)){return /proforma/i.test($('#modalTitle',modal)?.textContent||'')||$('[name="documentType"][value="proforma"]',modal)?.checked?'proforma':'quotation';}
    return '';
  }
  const termsFor=kind=>studio.terms.filter(item=>!item.kinds?.length||item.kinds.includes(kind));

  function enhanceTermsField(modal){
    const area=$('#f-terms',modal);
    if(!area||area.dataset.studio==='1')return;
    let kind=formKind(modal);if(!kind)return;
    area.dataset.studio='1';
    const wrap=area.closest('.form-field')||area.parentElement;
    const bar=document.createElement('div');bar.className='studio-terms-bar';
    const render=()=>{
      const list=termsFor(kind);
      bar.innerHTML=`<label class="studio-terms-pick"><span>Saved terms</span><select aria-label="Saved terms">
        <option value="">${list.length?'Choose saved terms…':'No saved terms yet'}</option>${list.map(item=>`<option value="${html(item.id)}">${html(item.name)}</option>`).join('')}</select></label>
        <button type="button" class="button studio-small" data-studio="append" ${list.length?'':'disabled'}>Add below</button>
        <button type="button" class="button studio-small" data-studio="save">Save this text…</button>`;
    };
    render();
    area.before(bar);
    // Converting a quotation: the choice between proforma and final invoice decides which saved terms fit.
    $('[name="targetDocument"]',modal)?.addEventListener('change',()=>{kind=formKind(modal);render();fillDefault();});
    const apply=(mode)=>{
      const select=$('select',bar),item=studio.terms.find(x=>x.id===select.value);if(!item)return;
      const current=area.value.trim();
      area.value=mode==='append'&&current?current+'\n\n'+item.body:item.body;
      area.dataset.overridden='true';area.dispatchEvent(new Event('input',{bubbles:true}));
    };
    bar.addEventListener('change',event=>{if(event.target.matches('select'))apply('replace');});
    bar.addEventListener('click',async event=>{
      const button=event.target.closest('[data-studio]');if(!button)return;
      if(button.dataset.studio==='append'){apply('append');return;}
      if(button.dataset.studio==='save'){
        const body=area.value.trim();if(!body){toast('Write the terms first, then save them.',true);return;}
        const existing=$('.studio-save-row',bar);if(existing){existing.remove();return;}
        const row=document.createElement('div');row.className='studio-save-row';
        row.innerHTML='<input type="text" maxlength="80" placeholder="Name, e.g. Payment within 14 days" aria-label="Name for these terms"><button type="button" class="button primary studio-small" data-studio="confirm-save">Save</button>';
        bar.append(row);$('input',row).focus();return;
      }
      if(button.dataset.studio==='confirm-save'){
        const name=$('.studio-save-row input',bar).value.trim(),body=area.value.trim();
        if(!name){toast('Give these terms a name.',true);return;}
        try{
          await save({terms:[...studio.terms,{name,body,kinds:[kind],defaultFor:[]}]});
          toast('Saved. You can reuse it on any new document.');render();$('.studio-save-row',bar)?.remove();
        }catch(error){toast(error.message,true);}
      }
    });
    // A brand-new document starts with the saved default terms for its type.
    // A conversion keeps the quotation's terms, and uses the default only when the quotation has none.
    // The title may already be in Sinhala by the time this runs.
    const title=$('#modalTitle',modal)?.textContent||'',converting=!!$('[name="targetDocument"]',modal);let filled='';
    function fillDefault(){
      if(!(converting?(!area.value.trim()||area.value===filled):(/^(create|new)\b/i.test(title)||/^අලුත්|හදන්න$/.test(title.trim())&&!/edit/i.test(title))&&area.dataset.overridden!=='true'))return;
      const def=studio.terms.find(item=>item.defaultFor?.includes(kind));
      if(!def){if(converting&&filled){area.value=filled='';area.dispatchEvent(new Event('input',{bubbles:true}));}return;}
      area.value=filled=def.body;area.dataset.overridden='true';if(converting)area.dispatchEvent(new Event('input',{bubbles:true}));
    }
    fillDefault();
  }

  /* ---------- Terms manager (Company settings) ---------- */
  function termRow(item={}){
    const id=item.id||'';
    return `<div class="studio-term" data-id="${html(id)}">
      <div class="studio-term-head"><input class="studio-term-name" type="text" maxlength="80" value="${html(item.name||'')}" placeholder="Name, e.g. Payment within 14 days" aria-label="Terms name"><button class="button danger studio-small" type="button" data-studio="remove-term">Remove</button></div>
      <textarea class="studio-term-body" rows="5" maxlength="6000" placeholder="Write the terms and conditions here…" aria-label="Terms text">${html(item.body||'')}</textarea>
      <div class="studio-term-kinds"><span>Use on</span>${KINDS.map(([key,label])=>`<label><input type="checkbox" data-kind="${key}" ${!item.kinds?.length||item.kinds.includes(key)?'checked':''}> ${label}</label>`).join('')}</div>
      <div class="studio-term-kinds"><span>Fill in automatically for new</span>${KINDS.map(([key,label])=>`<label><input type="checkbox" data-default="${key}" ${item.defaultFor?.includes(key)?'checked':''}> ${label}</label>`).join('')}</div></div>`;
  }
  function collectTerms(root){
    const claimed=new Set();
    return $$('.studio-term',root).map(row=>{
      const kinds=$$('[data-kind]',row).filter(x=>x.checked).map(x=>x.dataset.kind);
      const defaultFor=$$('[data-default]',row).filter(x=>x.checked).map(x=>x.dataset.default).filter(k=>!claimed.has(k));
      defaultFor.forEach(k=>claimed.add(k));
      return {id:row.dataset.id||'',name:$('.studio-term-name',row).value.trim(),body:$('.studio-term-body',row).value.trim(),kinds:kinds.length===KINDS.length?[]:kinds,defaultFor};
    }).filter(item=>item.name||item.body);
  }
  async function openTermsManager(){
    await load(true);
    let rows=studio.terms.slice();
    if(!rows.length){
      const profile=(typeof company==='function'&&typeof defaultCompany==='function')?company(defaultCompany().id):null;
      const existing=String(profile?.terms_conditions||'').trim();
      if(existing)rows=[{name:'Standard terms',body:existing,kinds:[],defaultFor:['invoice','quotation','proforma']}];
    }
    const content=`<p class="studio-intro">Save your usual terms once, then pick them in two taps when you create an invoice or quotation. Terms marked <b>fill in automatically</b> appear by themselves on new documents.</p>
      <div id="studioTerms">${rows.map(termRow).join('')}</div>
      <div class="studio-actions"><button class="button" type="button" data-studio="add-term">+ Add terms</button><button class="button" type="button" data-studio="add-starters">Add ready-made examples</button></div>`;
    showForm('Saved terms & conditions','Written once, used on every document.',content,async()=>{
      const list=collectTerms($('#studioTerms'));
      await save({terms:list});
    },{wide:true,submit:'Save terms'});
    const root=$('#studioTerms');
    $('#modalForm').addEventListener('click',event=>{
      const button=event.target.closest('[data-studio]');if(!button)return;
      if(button.dataset.studio==='add-term'){root.insertAdjacentHTML('beforeend',termRow());$$('.studio-term-name',root).at(-1).focus();}
      if(button.dataset.studio==='add-starters'){
        const have=new Set($$('.studio-term-name',root).map(x=>x.value.trim().toLowerCase()));
        STARTERS.filter(x=>!have.has(x.name.toLowerCase())).forEach(x=>root.insertAdjacentHTML('beforeend',termRow(x)));
      }
      if(button.dataset.studio==='remove-term')button.closest('.studio-term').remove();
    });
    // Only one saved text can be the automatic choice for each document type.
    $('#modalForm').addEventListener('change',event=>{
      const box=event.target.closest('[data-default]');if(!box||!box.checked)return;
      $$('[data-default="'+box.dataset.default+'"]',root).forEach(other=>{if(other!==box)other.checked=false;});
    });
  }

  /* ---------- 2. Design: apply to printed documents ---------- */
  function applyDesign(doc,design){
    if(!doc)return;
    const d={...DEFAULT_DESIGN,...design};
    doc.className=doc.className.replace(/\bstudio-\S+/g,'').replace(/\s+/g,' ').trim();
    doc.classList.add('studio-doc','studio-tpl-'+d.template,'studio-font-'+d.font,'studio-logo-'+d.logoSize,'studio-align-'+d.logoAlign,'studio-table-'+d.tableStyle,'studio-paper-'+(PAPERS[d.paper]?d.paper:'a4'));
    if(d.accent&&/^#[0-9a-f]{6}$/i.test(d.accent))doc.style.setProperty('--document-accent',d.accent);
    const bank=$('.doc-bank-block',doc);if(bank)bank.hidden=!d.showBank;
    $$('.doc-reference-pair',doc).forEach(pair=>{if(/project key/i.test($('span',pair)?.textContent||''))pair.hidden=!d.showProjectKey;});
    $$('.doc-warranty small',doc).forEach(node=>{node.hidden=!d.showSerials;});
    applyLetterhead(doc,letterheadOverride||studio.letterhead);
    doc.dataset.studioApplied='1';
  }
  const PAPERS={a3:['A3',297,420,21],a4:['A4',210,297,15],a5:['A5',148,210,10],letter:['Letter',215.9,279.4,10]};
  const PAGE_MM={a3:[210,297],a4:[210,297],a5:[210,297],letter:[215.9,279.4]};
  let letterheadOverride=null;
  // The printed page has no margins when a letterhead is used. A header and footer spacer that repeat on every
  // printed page keep the text clear of the letterhead's printed areas.
  function unwrapFlow(doc){
    const flow=$(':scope > .studio-lh-flow',doc);if(!flow)return;
    const cell=$('.studio-lh-body',flow);doc.append(...cell.childNodes);flow.remove();
  }
  function wrapFlow(doc){
    if($(':scope > .studio-lh-flow',doc))return;
    const flow=document.createElement('table');flow.className='studio-lh-flow';
    flow.innerHTML='<thead><tr><td><div class="studio-lh-space studio-lh-space-top"></div></td></tr></thead><tfoot><tr><td><div class="studio-lh-space studio-lh-space-bottom"></div></td></tr></tfoot><tbody><tr><td class="studio-lh-body"></td></tr></tbody>';
    const cell=$('.studio-lh-body',flow);
    [...doc.childNodes].forEach(node=>{if(!(node.classList&&node.classList.contains('studio-lh-bg')))cell.append(node);});
    doc.append(flow);
  }
  function applyLetterhead(doc,lh){
    unwrapFlow(doc);
    $('.studio-lh-bg',doc)?.remove();
    doc.classList.remove('studio-lh','studio-lh-hide-brand','studio-lh-hide-footer');
    ['--lh-top','--lh-bottom','--lh-side','--lh-left','--lh-right','--lh-unit'].forEach(name=>doc.style.removeProperty(name));
    if(!lh?.enabled||!lh.image)return;
    doc.classList.add('studio-lh');
    if(lh.hideHeader)doc.classList.add('studio-lh-hide-brand');
    if(lh.hideFooter)doc.classList.add('studio-lh-hide-footer');
    const left=lh.leftMm??lh.sideMm,right=lh.rightMm??lh.sideMm;doc.style.setProperty('--lh-top',lh.topMm);doc.style.setProperty('--lh-bottom',lh.bottomMm);doc.style.setProperty('--lh-side',lh.sideMm);doc.style.setProperty('--lh-left',left);doc.style.setProperty('--lh-right',right);
    doc.style.setProperty('--lh-unit',(doc.clientWidth||735)/210+'px');
    const bg=document.createElement('div');bg.className='studio-lh-bg';bg.setAttribute('aria-hidden','true');bg.style.backgroundImage='url('+lh.image+')';
    doc.prepend(bg);
    wrapFlow(doc);
  }
  function pageRule(design,lh=studio.letterhead){
    let style=$('#studioPage');
    const info=PAPERS[design.paper]||PAPERS.a4,size=info[0];
    let css='';
    if(lh?.enabled&&lh.image)css='@page{size:'+size+';margin:0}';
    else if(design.paper&&design.paper!=='a4')css='@page{size:'+size+';margin:'+info[3]+'mm}';
    if(!css){style?.remove();return;}
    if(!style){style=document.createElement('style');style.id='studioPage';document.head.append(style);}
    style.textContent=css;
  }
  function styleDocuments(root=document){
    $$('.print-document:not([data-studio-applied])',root).forEach(doc=>applyDesign(doc,studio.design));
    pageRule(studio.design);
  }

  /* ---------- Design editor ---------- */
  function previewDocument(design){
    let markup='';
    try{
      const invoices=typeof arr==='function'?arr('invoices'):[];
      if(invoices.length&&typeof invoicePrintMarkup==='function')markup=invoicePrintMarkup(invoices[0]);
    }catch{markup='';}
    if(!markup&&typeof documentShell==='function'){
      const profile=(typeof company==='function'&&typeof defaultCompany==='function'?company(defaultCompany().id):null)||{name:'Your business',address:'Your address',contact_numbers:'Phone number',email:'you@example.com'};
      const lines=[['Sample product','2','1,500.00','3,000.00'],['Installation service','1','2,500.00','2,500.00'],['Accessories','3','400.00','1,200.00']];
      const body=`<section class="doc-recipient-row"><div class="doc-recipient"><span class="doc-section-kicker">BILL TO</span><strong>Customer name</strong><p>Customer address</p></div><div class="doc-recipient-meta"><span class="doc-section-kicker">INVOICE DETAILS</span><div class="doc-reference-pair"><span>Project Key</span><strong>SAMPLE-01</strong></div></div></section>
        <table class="doc-items-table"><thead><tr><th class="doc-number-col">#</th><th>Item / description</th><th class="doc-qty-col">Qty</th><th class="doc-price-col">Unit price</th><th class="doc-total-col">Amount</th></tr></thead><tbody>${lines.map((l,i)=>`<tr><td>${i+1}</td><td><strong>${l[0]}</strong></td><td>${l[1]}</td><td>${l[2]}</td><td>${l[3]}</td></tr>`).join('')}</tbody></table>
        <section class="doc-totals"><div class="doc-total-row"><span>Subtotal</span><strong>6,700.00</strong></div><div class="doc-total-row doc-grand-total"><span>Grand total</span><strong>6,700.00</strong></div></section>
        <section class="doc-bank-block"><div><span class="doc-section-kicker">PAYMENT INSTRUCTIONS</span><strong>Bank transfer</strong></div><div class="doc-bank-details"><div><span>Bank</span><strong>Sample Bank</strong></div></div></section>
        <section class="doc-terms"><span class="doc-section-kicker">TERMS & CONDITIONS</span><div>Payment is due within 14 days.</div></section>`;
      markup=documentShell(profile,'INVOICE','INV-0001',new Date().toISOString().slice(0,10),'Due date',new Date().toISOString().slice(0,10),body);
    }
    return markup||'<p>Create an invoice to preview your design here.</p>';
  }
  function readDesign(root){
    const val=name=>$('[name="'+name+'"]',root);
    return {template:$('[name="template"]:checked',root)?.value||'classic',accent:$('#studioAccentOn',root).checked?val('accent').value:'',font:val('font').value,logoSize:val('logoSize').value,logoAlign:val('logoAlign').value,tableStyle:val('tableStyle').value,showBank:val('showBank').checked,showProjectKey:val('showProjectKey').checked,showSerials:val('showSerials').checked,paper:val('paper').value};
  }
  async function openDesigner(){
    await load(true);
    const d=studio.design,lh={...studio.letterhead},opt=(list,current)=>list.map(([value,label])=>`<option value="${value}" ${value===current?'selected':''}>${html(label)}</option>`).join('');
    const content=`<div class="studio-design">
      <div class="studio-design-controls">
        <h3>1. Pick a template</h3>
        <div class="studio-templates">${TEMPLATES.map(([key,name,about])=>`<label class="studio-template ${key===d.template?'on':''}"><input type="radio" name="template" value="${key}" ${key===d.template?'checked':''}><span class="studio-thumb studio-thumb-${key}"><i></i><i></i><i></i></span><strong>${name}</strong><small>${html(about)}</small></label>`).join('')}</div>
        <h3>2. Make it yours</h3>
        <div class="studio-grid">
          <div class="studio-field full"><label><input type="checkbox" id="studioAccentOn" ${d.accent?'checked':''}> Use a different colour for documents</label>
            <div class="studio-colors"><input type="color" name="accent" value="${html(d.accent||'#1f5fae')}" aria-label="Document colour">${SWATCHES.map(c=>`<button type="button" class="studio-swatch" data-color="${c}" style="background:${c}" aria-label="Use colour ${c}"></button>`).join('')}</div>
            <small>Left unticked, documents use the colour from your company profile.</small></div>
          <div class="studio-field"><label>Font</label><select name="font">${opt(FONTS,d.font)}</select></div>
          <div class="studio-field"><label>Table style</label><select name="tableStyle">${opt([['lines','Light lines'],['striped','Striped rows'],['boxed','Boxed cells']],d.tableStyle)}</select></div>
          <div class="studio-field"><label>Logo size</label><select name="logoSize">${opt([['sm','Small'],['md','Medium'],['lg','Large']],d.logoSize)}</select></div>
          <div class="studio-field"><label>Letterhead position</label><select name="logoAlign">${opt([['left','Left'],['center','Centred'],['right','Right']],d.logoAlign)}</select></div>
          <div class="studio-field"><label>Paper size</label><select name="paper">${opt([['a4','A4 (210 × 297 mm)'],['a3','A3 (297 × 420 mm)'],['a5','A5 (148 × 210 mm)'],['letter','Letter (8.5 × 11 in)']],d.paper)}</select></div>
        </div>
        <h3>3. Choose what to show</h3>
        <label class="studio-check"><input type="checkbox" name="showBank" ${d.showBank?'checked':''}> Bank payment details</label>
        <label class="studio-check"><input type="checkbox" name="showProjectKey" ${d.showProjectKey?'checked':''}> Project key</label>
        <label class="studio-check"><input type="checkbox" name="showSerials" ${d.showSerials?'checked':''}> Serial numbers under warranty items</label>
        <p class="studio-hint">Letterhead text and footer wording are in <b>Company profile</b> → Edit.</p>
        <h3>4. Your own letterhead</h3>
        <div class="studio-letterhead-box">
          <p class="studio-hint">Upload your letterhead as a <b>PDF</b> or an image. Every invoice and quotation will be printed on it, so you can print on plain paper or save a ready PDF.</p>
          <div class="studio-lh-file"><input type="file" id="studioLhFile" accept="application/pdf,.pdf,image/png,image/jpeg,image/webp"><button type="button" class="button studio-small" data-studio="lh-remove" ${lh.image?'':'hidden'}>Remove letterhead</button></div>
          <div class="studio-lh-status" id="studioLhStatus" role="status">${lh.image?html(lh.name||'Letterhead saved')+' is in use.':'No letterhead uploaded.'}</div>
          <div class="studio-lh-options" ${lh.image?'':'hidden'}>
            <p class="studio-hint"><b>Mark where your document goes.</b> Drag the green box over the empty part of your letterhead. Drag its edges to make it bigger or smaller. Your quotation or invoice will only be printed inside the green box, on every page.</p>
            <div class="studio-place" id="studioPlace"><div class="studio-place-page" id="studioPlacePage"><div class="studio-place-area" id="studioPlaceArea" tabindex="0" aria-label="Printing area"><span class="studio-place-label">Your document prints here</span><i class="h-top" data-edge="top"></i><i class="h-bottom" data-edge="bottom"></i><i class="h-left" data-edge="left"></i><i class="h-right" data-edge="right"></i></div></div></div>
            <p class="studio-hint">Or type the space to leave on each side (millimetres):</p>
            <div class="studio-grid">
              <div class="studio-field"><label>Space at top</label><input type="number" name="lhTop" min="0" max="200" value="${lh.topMm}"></div>
              <div class="studio-field"><label>Space at bottom</label><input type="number" name="lhBottom" min="0" max="200" value="${lh.bottomMm}"></div>
              <div class="studio-field"><label>Space on left</label><input type="number" name="lhLeft" min="0" max="120" value="${lh.leftMm??lh.sideMm}"></div>
              <div class="studio-field"><label>Space on right</label><input type="number" name="lhRight" min="0" max="120" value="${lh.rightMm??lh.sideMm}"></div>
            </div>
            <label class="studio-check"><input type="checkbox" name="lhHideBrand" ${lh.hideHeader?'checked':''}> Hide my logo and company name (already on the letterhead)</label>
            <label class="studio-check"><input type="checkbox" name="lhHideFooter" ${lh.hideFooter?'checked':''}> Hide the footer line</label>
          </div>
        </div>
      </div>
      <div class="studio-design-preview"><span class="studio-preview-label">Live preview</span><div class="studio-preview-frame"><div class="studio-preview-scale">${previewDocument(d)}</div></div></div></div>`;
    showForm('Invoice & quotation design','Choose a template and make it your own. Changes apply to every document.',content,async()=>{
      const form=$('#modalForm'),modal=state.modal;
      await save({design:readDesign(form),letterhead:modal.readLetterhead(form)});
    },{wide:true,submit:'Save design'});
    const form=$('#modalForm'),frame=$('.studio-preview-scale',form);
    const readLetterhead=f=>({...lh,enabled:!!lh.image,topMm:Number($('[name="lhTop"]',f).value)||0,bottomMm:Number($('[name="lhBottom"]',f).value)||0,leftMm:Number($('[name="lhLeft"]',f).value)||0,rightMm:Number($('[name="lhRight"]',f).value)||0,sideMm:Number($('[name="lhLeft"]',f).value)||0,hideHeader:$('[name="lhHideBrand"]',f).checked,hideFooter:$('[name="lhHideFooter"]',f).checked});
    state.modal.readLetterhead=readLetterhead;
    const fit=()=>{const box=frame.parentElement,scale=Math.min(1,Math.max(.3,(box.clientWidth-20)/735));frame.style.transform='scale('+scale+')';box.style.height=Math.ceil(frame.scrollHeight*scale+20)+'px';};
    const refresh=()=>{
      const design=readDesign(form);
      $$('.studio-template',form).forEach(label=>label.classList.toggle('on',$('input',label).checked));
      const doc=$('.print-document',frame);if(doc){letterheadOverride=readLetterhead(form);doc.removeAttribute('data-studio-applied');applyDesign(doc,design);letterheadOverride=null;}
      $('.studio-lh-options',form).hidden=!lh.image;$('[data-studio="lh-remove"]',form).hidden=!lh.image;
      drawPlacement();
      fit();
    };
    const num=name=>Number($('[name="'+name+'"]',form).value)||0;
    function drawPlacement(){
      const page=$('#studioPlacePage',form),area=$('#studioPlaceArea',form);if(!page||!area)return;
      const [W,H]=PAGE_MM[$('[name="paper"]',form).value]||PAGE_MM.a4;
      page.style.aspectRatio=W+' / '+H;page.style.backgroundImage=lh.image?'url('+lh.image+')':'none';
      area.style.left=(num('lhLeft')/W*100)+'%';area.style.right=(num('lhRight')/W*100)+'%';area.style.top=(num('lhTop')/H*100)+'%';area.style.bottom=(num('lhBottom')/H*100)+'%';
    }
    (function placement(){
      const page=$('#studioPlacePage',form),area=$('#studioPlaceArea',form);if(!page||!area)return;
      let drag=null;
      const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
      const set=(name,v)=>{$('[name="'+name+'"]',form).value=Math.round(v);};
      area.addEventListener('pointerdown',event=>{
        const edge=event.target.dataset?.edge||'move',rect=page.getBoundingClientRect(),[W,H]=PAGE_MM[$('[name="paper"]',form).value]||PAGE_MM.a4;
        drag={edge,x:event.clientX,y:event.clientY,mmX:W/rect.width,mmY:H/rect.height,W,H,top:num('lhTop'),bottom:num('lhBottom'),left:num('lhLeft'),right:num('lhRight')};
        area.setPointerCapture(event.pointerId);event.preventDefault();
      });
      area.addEventListener('pointermove',event=>{
        if(!drag)return;const dx=(event.clientX-drag.x)*drag.mmX,dy=(event.clientY-drag.y)*drag.mmY,d=drag;
        const minGap=30;
        if(d.edge==='top')set('lhTop',clamp(d.top+dy,0,d.H-d.bottom-minGap));
        else if(d.edge==='bottom')set('lhBottom',clamp(d.bottom-dy,0,d.H-d.top-minGap));
        else if(d.edge==='left')set('lhLeft',clamp(d.left+dx,0,d.W-d.right-minGap));
        else if(d.edge==='right')set('lhRight',clamp(d.right-dx,0,d.W-d.left-minGap));
        else{const mx=clamp(dx,-d.left,d.right),my=clamp(dy,-d.top,d.bottom);set('lhLeft',d.left+mx);set('lhRight',d.right-mx);set('lhTop',d.top+my);set('lhBottom',d.bottom-my);}
        refresh();
      });
      const end=()=>{drag=null;};area.addEventListener('pointerup',end);area.addEventListener('pointercancel',end);
      area.addEventListener('keydown',event=>{const step=event.shiftKey?10:2,map={ArrowUp:['lhTop',-step],ArrowDown:['lhTop',step],ArrowLeft:['lhLeft',-step],ArrowRight:['lhLeft',step]};const m=map[event.key];if(!m)return;set(m[0],clamp(num(m[0])+m[1],0,200));event.preventDefault();refresh();});
    })();
    window.addEventListener('resize',fit);
    form.addEventListener('input',refresh);form.addEventListener('change',refresh);
    $('#studioLhFile',form).addEventListener('change',async event=>{
      const file=event.target.files[0];if(!file)return;
      const status=$('#studioLhStatus',form);status.textContent='Reading '+file.name+'…';
      try{lh.image=await letterheadImage(file);lh.name=file.name;lh.enabled=true;status.textContent=file.name+' is ready. Adjust the spaces below, then save.';refresh();}
      catch(error){status.textContent=error.message;}
      event.target.value='';
    });
    form.addEventListener('click',event=>{
      if(event.target.closest('[data-studio="lh-remove"]')){lh.image='';lh.name='';lh.enabled=false;$('#studioLhStatus',form).textContent='Letterhead removed. Save to apply.';refresh();return;}
      const swatch=event.target.closest('.studio-swatch');
      if(swatch){$('[name="accent"]',form).value=swatch.dataset.color;$('#studioAccentOn',form).checked=true;refresh();}
    });
    refresh();
  }

  /* ---------- Letterhead image (PDF or picture -> one A4-sized image) ---------- */
  const LH_WIDTH=1654; // A4 at 200 dpi
  function canvasToImage(canvas){
    for(const quality of [.9,.8,.7,.6]){const url=canvas.toDataURL('image/jpeg',quality);if(url.length<3000000)return url;}
    throw new Error('This letterhead is too detailed. Export it at a lower resolution and try again.');
  }
  async function letterheadImage(file){
    const isPdf=/pdf$/i.test(file.type)||/\.pdf$/i.test(file.name);
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    if(isPdf){
      let pdfjs;
      try{pdfjs=await import(new URL('vendor/pdfjs/pdf.min.js',document.baseURI).href);}
      catch{throw new Error('This device cannot read PDFs here. Export the first page as a PNG or JPG and upload that instead.');}
      pdfjs.GlobalWorkerOptions.workerSrc=new URL('vendor/pdfjs/pdf.worker.min.js',document.baseURI).href;
      try{
        const pdf=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
        const page=await pdf.getPage(1),base=page.getViewport({scale:1}),viewport=page.getViewport({scale:LH_WIDTH/base.width});
        canvas.width=Math.round(viewport.width);canvas.height=Math.round(viewport.height);
        ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
        await page.render({canvasContext:ctx,viewport}).promise;
        pdf.destroy?.();
      }catch(error){throw new Error(/password/i.test(error.message||'')?'This PDF is password protected. Remove the password and try again.':'Could not read this PDF. Try exporting the page as a PNG or JPG.');}
      return canvasToImage(canvas);
    }
    if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw new Error('Choose a PDF, PNG, JPG or WebP file.');
    const bitmap=await createImageBitmap(file).catch(()=>null);
    if(!bitmap)throw new Error('Could not read this image.');
    const scale=Math.min(1,LH_WIDTH/bitmap.width);canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    return canvasToImage(canvas);
  }

  /* ---------- Document number formats ---------- */
  const NUMBER_KINDS=[['invoice','Invoices'],['quotation','Quotations & proformas'],['estimate','Estimates'],['purchase','Purchase orders']];
  function renderNumber(pattern,value,date=new Date()){
    const y=String(date.getFullYear()),m=String(date.getMonth()+1).padStart(2,'0'),d=String(date.getDate()).padStart(2,'0');
    return String(pattern).replace(/\{(YYYY|YY|MM|DD|#+|0+)\}/g,(all,token)=>token==='YYYY'?y:token==='YY'?y.slice(2):token==='MM'?m:token==='DD'?d:String(value).padStart(token.length,'0'));
  }
  const NUMBER_PRESETS=[['INV-{00000}','INV-00001'],['INV-{YYYY}-{0000}','INV-2026-0001'],['{YY}{MM}-{000}','2612-001'],['INV/{YYYY}/{MM}/{000}','INV/2026/12/001']];
  async function openNumbering(){
    await load(true);
    const rows=NUMBER_KINDS.map(([kind,label])=>{
      const n=studio.numbering[kind]||{pattern:'',reset:'never',next:1};
      return `<div class="studio-number" data-kind="${kind}"><h4>${label}</h4>
        <div class="studio-grid">
          <div class="studio-field full"><label>Number format</label><input type="text" class="num-pattern" maxlength="40" value="${html(n.pattern)}" spellcheck="false">
            <div class="studio-chips">${['{YYYY}','{YY}','{MM}','{DD}','{0000}'].map(tok=>`<button type="button" class="studio-chip" data-token="${tok}">${tok}</button>`).join('')}</div></div>
          <div class="studio-field"><label>Start again</label><select class="num-reset"><option value="never" ${n.reset==='never'?'selected':''}>Never (keep counting)</option><option value="yearly" ${n.reset==='yearly'?'selected':''}>Every new year</option><option value="monthly" ${n.reset==='monthly'?'selected':''}>Every new month</option></select></div>
          <div class="studio-field"><label>Next number</label><input type="number" class="num-next" min="1" value="${n.next}"></div>
        </div>
        <div class="studio-number-preview">Next one will be <strong class="num-preview"></strong></div></div>`;
    }).join('');
    const content=`<p class="studio-intro">Choose how your document numbers look. Numbers are created automatically in order, and an existing number is never used twice. Examples: ${NUMBER_PRESETS.map(([p,e])=>'<code>'+html(p)+'</code> → '+html(e)).join(' &nbsp;·&nbsp; ')}</p>
      <p class="studio-hint"><b>{YYYY}</b> year · <b>{YY}</b> short year · <b>{MM}</b> month · <b>{DD}</b> day · <b>{0000}</b> the counter (the zeros set the digits). Use exactly one counter.</p>${rows}`;
    showForm('Document numbers','Set the format for invoices, quotations and more.',content,async()=>{
      const numbering={};
      $$('.studio-number',$('#modalForm')).forEach(row=>{numbering[row.dataset.kind]={pattern:$('.num-pattern',row).value.trim(),reset:$('.num-reset',row).value,next:Number($('.num-next',row).value)||undefined};});
      await save({numbering});
    },{wide:true,submit:'Save number formats'});
    const form=$('#modalForm');
    const update=()=>$$('.studio-number',form).forEach(row=>{
      const pattern=$('.num-pattern',row).value.trim(),counters=(pattern.match(/\{(#+|0+)\}/g)||[]).length,out=$('.num-preview',row);
      out.textContent=counters===1&&/^[A-Za-z0-9 _\/.{}#-]+$/.test(pattern)?renderNumber(pattern,Number($('.num-next',row).value)||1):'⚠ add exactly one counter such as {0000}';
    });
    form.addEventListener('input',update);form.addEventListener('change',update);
    form.addEventListener('click',event=>{
      const chip=event.target.closest('.studio-chip');if(!chip)return;
      const input=$('.num-pattern',chip.closest('.studio-number')),at=input.selectionStart??input.value.length;
      input.value=input.value.slice(0,at)+chip.dataset.token+input.value.slice(input.selectionEnd??at);input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();
    });
    update();
  }

  /* ---------- Entry points ---------- */
  function addSettingsCard(){
    const page=$('#pageContent');
    if(!page||state.view!=='settings'||$('#studioCard',page))return;
    const card=document.createElement('section');card.id='studioCard';card.className='studio-card';
    card.innerHTML=`<div><h3>Invoice design & saved terms</h3><p>Pick a template, upload your letterhead, set your number format and keep your usual terms & conditions ready for every invoice and quotation.</p></div>
      <div class="studio-card-actions"><button class="button primary" type="button" data-studio-open="design">Design & templates</button><button class="button" type="button" data-studio-open="terms">Saved terms & conditions</button><button class="button" type="button" data-studio-open="numbers">Document numbers</button></div>`;
    const heading=$('.page-heading,.page-header,h1',page);
    (heading?.parentElement===page?heading:page.firstElementChild)?.after(card);
    if(!card.isConnected)page.prepend(card);
  }
  function addPrintShortcut(){
    const modal=$('#modalRoot .modal');if(!modal||$('#modalForm',modal)||$('[data-studio-open="design"]',modal))return;
    const actions=$('.modal-actions',modal);if(!actions||!$('.print-document',modal))return;
    const doc=$('.print-document',modal);
    const pick=document.createElement('label');pick.className='studio-quick';pick.innerHTML='<span>Template</span><select aria-label="Template for this document">'+TEMPLATES.map(([key,name])=>`<option value="${key}" ${key===studio.design.template?'selected':''}>${name}</option>`).join('')+'</select>';
    pick.querySelector('select').addEventListener('change',event=>{applyDesign(doc,{...studio.design,template:event.target.value});});
    const button=document.createElement('button');button.type='button';button.className='button';button.dataset.studioOpen='design';button.textContent='Set default…';
    actions.prepend(button);actions.prepend(pick);
  }
  document.addEventListener('click',event=>{
    const open=event.target.closest('[data-studio-open]');if(!open)return;
    event.preventDefault();
    (open.dataset.studioOpen==='terms'?openTermsManager:open.dataset.studioOpen==='numbers'?openNumbering:openDesigner)().catch(error=>toast(error.message,true));
  });

  let queued=false;
  function scan(){
    try{scanNow();}catch(error){console.error('studio',error);}
  }
  function scanNow(){
    queued=false;
    if(!accessible())return;
    if(!studio.loaded){load().then(scan);return;}
    const root=$('#modalRoot');
    if(root){const modal=$('.modal',root);if(modal){enhanceTermsField(modal);styleDocuments(root);addPrintShortcut();}}
    addSettingsCard();
  }
  const schedule=()=>{if(queued)return;queued=true;setTimeout(scan,40);};
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
  window.addEventListener('hashchange',schedule);
  schedule();
})();

/* Step 3 usability layer (loaded last).
   Invoice / quotation forms follow the order of the printed document:
   details -> (quotation cover description) -> items -> totals -> payment -> notes -> terms.
   Nothing is removed or renamed in the submitted form, so saving works exactly as before. */
(function uxStep3(){
  const after=(anchor,node)=>{if(anchor&&node&&anchor!==node)anchor.after(node);return node||anchor;};
  const field=(modal,name)=>modal.querySelector('[name="'+name+'"]')?.closest('.form-field');
  const title=(text,hint)=>{const el=document.createElement('div');el.className='ux-section-title';el.innerHTML='<strong></strong><span></span>';el.firstChild.textContent=text;el.lastChild.textContent=hint||'';return el;};
  const isEmptyRich=box=>{const hidden=box.querySelector('[name="notes"]');const text=(hidden?.value||box.querySelector('.rich-editor-surface')?.textContent||'').replace(/<[^>]*>/g,'').trim();return !text;};

  function arrange(modal){
    if(modal.dataset.uxArranged==='1')return;
    const items=modal.querySelector('.line-items-wrap')?.closest('.form-field');
    const grid=items?.parentElement;
    if(!items||!grid||!grid.classList.contains('form-grid'))return;
    modal.dataset.uxArranged='1';
    const isQuote=!!modal.querySelector('[name="quoteDate"]');
    const isInvoice=!!modal.querySelector('[name="invoiceDate"]');
    const tax=grid.querySelector(':scope > .doc-tax-fields');
    const totals=grid.querySelector(':scope > .invoice-total-box');
    const notes=field(modal,'notes'),terms=field(modal,'terms');
    const paid=field(modal,'paidAmount'),method=field(modal,'paymentMethod');

    // Items block with a clear heading.
    const itemsTitle=title('Items','Products or services · each item\'s description goes directly under it');
    items.before(itemsTitle);
    let cursor=totals||tax||items;
    if(tax&&totals&&tax.compareDocumentPosition(totals)&Node.DOCUMENT_POSITION_PRECEDING)cursor=tax;

    // Payment received belongs after the total it relates to.
    if(isInvoice&&(paid||method)){cursor=after(cursor,title('Payment received now','Optional · leave 0 if the customer has not paid yet'));cursor=after(cursor,paid);cursor=after(cursor,method);}

    // Notes: invoice notes print after totals; a quotation description prints above the items.
    if(notes&&isInvoice){cursor=after(cursor,title('Notes','Optional · printed below the totals'));cursor=after(cursor,notes);}
    if(notes&&isQuote){
      itemsTitle.before(title('Cover description','Optional · printed above the item list, e.g. scope of work'));
      itemsTitle.before(notes);
      if(isEmptyRich(notes)){
        notes.classList.add('ux-collapsed');
        const toggle=document.createElement('button');toggle.type='button';toggle.className='ux-collapsible-toggle';toggle.textContent='+ Add a cover description (optional)';
        toggle.addEventListener('click',()=>{notes.classList.remove('ux-collapsed');toggle.remove();notes.querySelector('.rich-editor-surface,textarea')?.focus();});
        notes.prepend(toggle);
      }
    }
    if(terms){cursor=after(cursor,title('Terms & conditions','Copied from the company · edit for this document only'));cursor=after(cursor,terms);}

    // Clearer placeholders on item lines (existing and future rows).
    labelLines(modal);
    fixGuide(modal,isInvoice?'Invoice':isQuote?'Quotation':'Document');
  }

  function labelLines(root){
    root.querySelectorAll('.line-row .product-description').forEach(el=>{el.placeholder='Item description (printed under the product name)';});
    root.querySelectorAll('.line-row .service-detail textarea, .line-row .service-description').forEach(el=>{if(!el.classList.contains('line-serials'))el.placeholder='Work description (printed under the service title)';});
  }

  function fixGuide(modal,kind){
    const guide=modal.querySelector('.quote-form-guide');if(!guide)return;
    const head=guide.querySelector('.quote-form-guide-title strong');if(head)head.textContent=kind+' steps';
    const about=modal.querySelector('.quote-info summary');if(about)about.textContent='About this '+kind.toLowerCase();
    const body=modal.querySelector('.modal-body');
    const buttons=[...guide.querySelectorAll('.quote-step-button')];
    // Re-point the "Description" step to the moved section and renumber what is visible.
    const targets={details:modal.querySelector('[name="companyId"]')?.closest('.form-field'),description:modal.querySelector('.ux-section-title'),items:modal.querySelector('.line-items-wrap')?.closest('.form-field')?.previousElementSibling,terms:field(modal,'terms')?.previousElementSibling};
    if(kind==='Quotation'){const desc=[...modal.querySelectorAll('.ux-section-title')].find(t=>t.textContent.startsWith('Cover description'));if(desc)targets.description=desc;}
    buttons.forEach((button,index)=>{
      const number=button.querySelector('.quote-step-number');if(number)number.textContent=String(index+1);
      const key=button.dataset.quoteStep,target=targets[key];
      if(key==='terms'){const label=button.querySelector('span:last-child');if(label)label.textContent=kind==='Invoice'?'Notes & terms':'Terms';}
      if(target&&body){
        const clone=button.cloneNode(true);button.replaceWith(clone);
        clone.addEventListener('click',()=>{guide.querySelectorAll('.quote-step-button').forEach(b=>b.classList.toggle('is-active',b===clone));const offset=target.getBoundingClientRect().top-body.getBoundingClientRect().top-guide.offsetHeight-8;body.scrollBy({top:offset,behavior:'smooth'});});
      }
    });
  }

  // ---------- Administrator panel ----------
  const roleNames={company_admin:'Company admin',accountant:'Accountant',salesperson:'Salesperson',storekeeper:'Storekeeper',manager:'Manager',custom:'Custom'};
  const roleHelp={company_admin:'Full access, including users and company settings',accountant:'Invoices, payments, expenses and reports',salesperson:'Quotations, invoices and customers',storekeeper:'Stock, purchases and goods received',manager:'Day-to-day operations and reports',custom:'Only the permissions you tick below'};
  const scopeNames={dashboard:'Overview',customers:'Customers',suppliers:'Suppliers',products:'Products',company_properties:'Resources',services:'Services',inventory:'Inventory',quotations:'Quotations',estimates:'Estimates',invoices:'Invoices',purchases:'Purchases',payments:'Payments',expenses:'Expenses',profit:'Profit sharing',reports:'Reports',partners:'Partners',warranty_claims:'Warranty & repairs',companies:'Company settings',users:'Users',backup:'Backup & restore',records:'Records'};
  const actionNames={view:'View',view_own:'Own only',create:'Create',edit:'Edit',delete:'Delete',adjust:'Adjust',export:'Export',restore:'Restore',manage:'Manage'};
  const actionOrder=Object.keys(actionNames);
  const pretty=value=>String(value||'').replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());

  function tidyUserTable(){
    const table=document.querySelector('#pageContent table[aria-label="Administrator Control Panel records"]')||[...document.querySelectorAll('#pageContent table')].find(t=>/USERNAME/.test(t.querySelector('thead')?.textContent||''));
    if(!table||table.dataset.uxTidy==='1')return;table.dataset.uxTidy='1';
    const me=state?.access?.user||{};
    table.querySelectorAll('tbody tr').forEach(row=>{
      const cells=row.querySelectorAll('td');if(cells.length<6)return;
      const roleKey=Object.keys(roleNames).find(key=>key.replace(/_/g,' ')===cells[2].textContent.trim());
      if(roleKey){cells[2].textContent=roleNames[roleKey];}
      const count=(cells[4].textContent.match(/^(\d+) enabled$/)||[])[1];
      if(count!==undefined)cells[4].textContent=roleKey==='company_admin'?'Full access':Number(count)?'Limited access ('+count+' actions)':'No access';
      if(cells[1].textContent.trim()===me.username){
        cells[0].insertAdjacentHTML('beforeend',' <small class="table-secondary">(you)</small>');
        row.querySelectorAll('[data-action="toggle-user"],[data-action="remove-user"]').forEach(button=>button.remove());
      }
    });
  }

  function tidyUserForm(modal){
    const role=modal.querySelector('select[name="role"]');if(!role||modal.dataset.uxUserForm==='1')return;modal.dataset.uxUserForm='1';
    [...role.options].forEach(option=>{if(roleNames[option.value])option.textContent=roleNames[option.value]+' — '+roleHelp[option.value];});
    modal.querySelectorAll('input[type="checkbox"]').forEach(box=>box.closest('label')?.classList.add('ux-check'));
    const editingSelf=modal.querySelector('input[name="username"]')?.value===state?.access?.user?.username;
    if(editingSelf){
      // Disabled fields are not submitted, so keep the current values in hidden copies.
      const keep=(name,value)=>{const hidden=document.createElement('input');hidden.type='hidden';hidden.name=name;hidden.value=value;role.form?.appendChild(hidden);};
      const active=modal.querySelector('input[name="active"]');
      // The form reads this checkbox's ticked state directly, so keep it enabled but stop it from being unticked.
      if(active&&active.checked){active.setAttribute('aria-disabled','true');active.classList.add('ux-locked');active.addEventListener('click',event=>event.preventDefault());active.closest('label')?.insertAdjacentHTML('beforeend',' <small class="table-secondary">(your own account stays active)</small>');}
      keep('role',role.value);role.disabled=true;role.removeAttribute('name');role.insertAdjacentHTML('afterend','<p class="setup-help">You cannot change your own role. Ask another administrator.</p>');
    }
    const grid=modal.querySelector('.permission-grid');const details=grid?.closest('details');
    if(grid){
      const summary=details?.querySelector('summary');if(summary)summary.textContent='Advanced: choose exactly what this user can do';
      const scopes=[...grid.querySelectorAll('fieldset.permission-scope')];
      const table=document.createElement('table');table.className='ux-permission-table';
      table.innerHTML='<thead><tr><th>Area</th>'+actionOrder.map(a=>'<th>'+actionNames[a]+'</th>').join('')+'<th>All</th></tr></thead><tbody></tbody>';
      const body=table.querySelector('tbody');
      scopes.forEach(fieldset=>{
        const boxes=[...fieldset.querySelectorAll('input[type="checkbox"]')];if(!boxes.length)return;
        const scopeKey=(boxes[0].name.match(/^perm_(.+)_(view_own|view|create|edit|delete|adjust|export|restore|manage)$/)||[])[1]||fieldset.querySelector('legend')?.textContent.trim().replace(/\s+/g,'_');
        const tr=document.createElement('tr');tr.innerHTML='<th scope="row">'+(scopeNames[scopeKey]||pretty(scopeKey))+'</th>';
        actionOrder.forEach(action=>{const td=document.createElement('td');const box=boxes.find(b=>b.name==='perm_'+scopeKey+'_'+action);if(box){box.setAttribute('aria-label',(scopeNames[scopeKey]||pretty(scopeKey))+': '+actionNames[action]);td.appendChild(box);}tr.appendChild(td);});
        const all=document.createElement('td');const toggle=document.createElement('input');toggle.type='checkbox';toggle.setAttribute('aria-label','All permissions for '+(scopeNames[scopeKey]||pretty(scopeKey)));toggle.checked=boxes.every(b=>b.checked);
        toggle.addEventListener('change',()=>{boxes.forEach(b=>{b.checked=toggle.checked;b.dispatchEvent(new Event('change',{bubbles:true}));});});
        boxes.forEach(b=>b.addEventListener('change',()=>{toggle.checked=boxes.every(x=>x.checked);}));
        all.appendChild(toggle);tr.appendChild(all);body.appendChild(tr);
      });
      grid.hidden=true;grid.after(table);
      // Keep the original fieldsets in the form (now empty) so nothing else breaks.
      const wrap=document.createElement('div');wrap.className='ux-permission-wrap';table.before(wrap);wrap.appendChild(table);
    }
  }

  // Long text in record lists (service descriptions, notes, faults…) is shortened to a
  // few lines with a "See more" link, so long lists stay quick to scroll. Tapping the
  // text or the link shows the whole text; tapping again shortens it.
  const LONG_TEXT_COLUMN=/^(description|notes?|details|terms|address|item \/ fault|fault|remarks?)$/i;
  function clampLongText(){
    document.querySelectorAll('#pageContent table.data-table').forEach(table=>{
      if(table.closest('.print-document,.print-wrap'))return;
      const headers=[...table.querySelectorAll('thead th')].map(th=>th.textContent.trim());
      const columns=headers.map((h,i)=>LONG_TEXT_COLUMN.test(h)?i:-1).filter(i=>i>=0);
      if(!columns.length)return;
      table.querySelectorAll('tbody tr').forEach(row=>{
        columns.forEach(index=>{
          const cell=row.cells[index];
          if(!cell||cell.dataset.uxClamp||cell.colSpan>1)return;
          cell.dataset.uxClamp='checked';
          if(cell.querySelector('button,a,input,select,textarea'))return;
          if(cell.textContent.trim().length<90)return;
          const text=document.createElement('div');text.className='ux-clamp-text ux-clamped';
          while(cell.firstChild)text.appendChild(cell.firstChild);
          const more=document.createElement('button');more.type='button';more.className='ux-see-more';more.textContent='See more';more.setAttribute('aria-expanded','false');
          const toggle=event=>{event.preventDefault();event.stopPropagation();const open=text.classList.toggle('ux-clamped');more.textContent=open?'See more':'See less';more.setAttribute('aria-expanded',String(!open));};
          more.addEventListener('click',toggle);text.addEventListener('click',toggle);
          cell.append(text,more);cell.dataset.uxClamp='done';
          // Only offer "See more" when the text is really cut off at this screen width.
          requestAnimationFrame(()=>{if(text.offsetParent&&text.scrollHeight<=text.clientHeight+2)more.hidden=true;});
        });
      });
    });
  }

  const scan=()=>{document.querySelectorAll('#modalRoot .modal').forEach(modal=>{try{arrange(modal);labelLines(modal);tidyUserForm(modal);}catch(error){console.warn('Form layout helper skipped:',error);}});try{tidyUserTable();}catch(error){console.warn('User table helper skipped:',error);}try{clampLongText();}catch(error){console.warn('Long text helper skipped:',error);}};
  // Run after the other layers (quotation guide, rich editor) have finished building the screen.
  const observer=new MutationObserver(()=>requestAnimationFrame(()=>setTimeout(scan,0)));
  observer.observe(document.getElementById('modalRoot')||document.body,{childList:true,subtree:true});
  const page=document.getElementById('pageContent');if(page)observer.observe(page,{childList:true,subtree:true});
})();

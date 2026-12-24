/* Shared presentation and interaction improvements for the existing workspace. */
(() => {
  'use strict';
  const root=document.documentElement;
  root.dataset.workspaceQuality='1';
  const q=(selector,parent=document)=>parent.querySelector(selector);
  const all=(selector,parent=document)=>[...parent.querySelectorAll(selector)];
  let scheduled=false,refreshing=false,lastTrigger=null,activeModal=null,shellWasInert=false;
  const actionRules={
    'new-invoice':['invoices','create'],'new-invoice-customer':['invoices','create'],
    'new-quote':['quotations','create'],'new-quote-customer':['quotations','create'],
    'new-purchase':['purchases','create'],'new-product':['products','create'],
    'new-service':['services','create'],'new-customer':['customers','create'],
    'new-supplier':['suppliers','create'],'new-expense':['expenses','create'],
    'new-expense-project':['expenses','create'],'new-property':['company_properties','create'],
    'new-resource-usage':['company_properties','create'],'use-resource':['company_properties','create'],
    'new-partner':['partners','create'],'stock-adjust':['inventory','adjust'],
    'edit-invoice':['invoices','edit'],'edit-quote':['quotations','edit'],
    'edit-product':['products','edit'],'edit-expense':['expenses','edit'],
    'edit-property':['company_properties','edit'],'edit-resource-usage':['company_properties','edit'],
    'edit-service':['services','edit'],'edit-customer':['customers','edit'],
    'edit-supplier':['suppliers','edit'],'edit-partner':['partners','edit'],
    'delete-invoice':['invoices','delete'],'delete-quote':['quotations','delete'],
    'delete-product':['products','delete'],'delete-expense':['expenses','delete'],
    'delete-purchase':['purchases','delete'],'delete-property':['company_properties','delete'],
    'delete-resource-usage':['company_properties','delete'],'delete-service':['services','delete'],
    'delete-customer':['customers','delete'],'delete-supplier':['suppliers','delete'],
    'delete-partner':['partners','delete'],'delete-payment':['payments','delete'],
    'delete-supplier-payment':['payments','delete'],'record-payment':['payments','create']
  };
  function appState(){try{return typeof state==='undefined'?null:state;}catch{return null;}}
  function allowed(action){
    const current=appState();if(!current?.access)return false;
    if(current.access.user?.isSuper)return true;
    const rule=actionRules[action];if(!rule)return true;
    return !!current.access.permissions?.[rule[0]]?.[rule[1]]&&(!action.startsWith('delete-')||!!current.access.permissions?.records?.delete);
  }
  function decorateActions(parent){
    all('button[data-action]',parent).forEach(button=>{
      const action=button.dataset.action;
      if(actionRules[action])button.hidden=!allowed(action);
      if(!button.classList.contains('row-action'))return;
      const title=button.getAttribute('title')||button.getAttribute('aria-label')||'Open record';
      if(!button.hasAttribute('aria-label'))button.setAttribute('aria-label',title);
      if(q('.workspace-action-label',button)||button.textContent.trim().length>3)return;
      const label=document.createElement('span');label.className='workspace-action-label';
      label.textContent=action.startsWith('edit-')?'Edit':action.startsWith('delete-')?'Remove':action.startsWith('print-')?'Open':action.includes('history')?'History':action==='stock-adjust'?'Adjust':action==='record-payment'?'Payment':action==='convert-quote'?'To invoice':action==='new-repair-intake'?'Warranty':'Open';
      button.append(label);
    });
  }
  function enhanceTables(parent){
    all('.table-scroll > .data-table',parent).forEach(table=>{
      if(table.closest('.print-document,.print-wrap,.rws-inventory-scroll'))return;
      table.classList.add('workspace-data-table');table.setAttribute('role','table');
      const headers=all('thead th',table).map(cell=>cell.textContent.trim());
      if(!table.getAttribute('aria-label'))table.setAttribute('aria-label',(q('#pageBreadcrumb')?.textContent||'Business')+' records');
      all('thead,tbody',table).forEach(group=>group.setAttribute('role','rowgroup'));
      all('thead th',table).forEach(th=>{th.scope='col';th.setAttribute('role','columnheader');});
      all('tr',table).forEach(row=>row.setAttribute('role','row'));
      all('tbody tr',table).forEach(row=>{
        const cells=[...row.cells];
        if(cells.length===1&&cells[0].colSpan>1){row.classList.add('workspace-empty-record');return;}
        cells.forEach((cell,index)=>{
          cell.dataset.label=headers[index]||'Actions';cell.setAttribute('role','cell');
          if(!headers[index]||/actions?/i.test(headers[index]))cell.classList.add('workspace-record-actions');
        });
      });
      const container=table.closest('.table-scroll');
      container.classList.add('workspace-table-scroll');
      if(!container.nextElementSibling?.classList.contains('workspace-table-count')){
        const count=document.createElement('div');count.className='workspace-table-count';count.setAttribute('role','status');container.after(count);
      }
    });
    decorateActions(parent);updateCounts(parent);
  }
  function updateCounts(parent=q('#pageContent')){
    if(!parent)return;
    all('.workspace-data-table',parent).forEach(table=>{
      const rows=all('tbody tr:not(.workspace-empty-record)',table),visible=rows.filter(row=>!row.hidden&&row.style.display!=='none').length;
      const count=table.closest('.table-scroll').nextElementSibling;
      if(count?.classList.contains('workspace-table-count'))count.textContent=rows.length?`${visible} of ${rows.length} records`:'No records yet';
    });
  }
  const screenKeywords={
    dashboard:'home dashboard overview',invoices:'invoice invoices billing sales',
    quotations:'quote quotes quotation quotations estimate estimates',projects:'project projects site sites jobs',
    inventory:'inventory stock product products sku',properties:'resource resources tool tools equipment asset assets company property properties',
    services:'service services maintenance',purchases:'purchase purchases buying orders',expenses:'expense expenses cost costs labour labor',
    customers:'customer customers client clients',suppliers:'supplier suppliers vendor vendors',payments:'payment payments receipts',
    profits:'profit profits sharing partners',reports:'report reports analytics',backup:'backup backups restore recovery download',
    admin:'admin administrator control panel accounts users',settings:'settings company profile language sound notifications',about:'about software version help'
  };
  const screenSearchText=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const screenLinks=()=>all('.sidebar .primary-nav a.nav-item, .sidebar .sidebar-bottom a.nav-item[data-view]');
  const matchingScreens=()=>screenLinks().filter(link=>!link.closest('[hidden]')&&!link.classList.contains('workspace-nav-hidden'));
  function filterNavigation(){
    const nav=q('.primary-nav'),input=q('#workspaceNavSearch');if(!nav||!input)return;
    const query=screenSearchText(input.value),terms=query.split(/\s+/).filter(Boolean);let matches=0;
    screenLinks().forEach(link=>{const text=screenSearchText(link.textContent+' '+(screenKeywords[link.dataset.view]||'')+' '+(link.dataset.searchTerms||''));const match=terms.every(term=>text.includes(term));link.classList.toggle('workspace-nav-hidden',!match);if(match&&!link.closest('[hidden]'))matches++;});
    all('.nav-label',nav).forEach(label=>{let next=label.nextElementSibling,shown=false;while(next&&!next.classList.contains('nav-label')){if(next.matches('a.nav-item')&&!next.hidden&&!next.classList.contains('workspace-nav-hidden'))shown=true;next=next.nextElementSibling;}label.classList.toggle('workspace-nav-hidden',!shown);});
    const empty=q('#workspaceNavEmpty');if(empty)empty.hidden=matches>0||!query;
  }
  function clearNavigationSearch(){const input=q('#workspaceNavSearch');if(input?.value){input.value='';filterNavigation();}}
  function installNavigation(){
    const nav=q('.primary-nav');if(!nav||q('#workspaceNavSearch'))return;
    const search=document.createElement('label');search.className='workspace-nav-search';
    search.innerHTML='<span>Find a screen</span><input id="workspaceNavSearch" type="search" placeholder="Invoices, tools, expenses…" autocomplete="off" aria-label="Find a screen in the menu" aria-controls="workspaceScreenMenu" enterkeyhint="go">';
    nav.id=nav.id||'workspaceScreenMenu';search.querySelector('input').setAttribute('aria-controls',nav.id);
    nav.before(search);
    const empty=document.createElement('p');empty.id='workspaceNavEmpty';empty.className='workspace-nav-empty';empty.hidden=true;empty.setAttribute('role','status');empty.textContent='No screens match. Try another name.';nav.append(empty);
  }
  function installStatus(){
    const page=q('#pageContent');if(!page||q('#workspaceDataStatus'))return;
    const status=document.createElement('div');status.id='workspaceDataStatus';status.className='workspace-data-status';status.hidden=true;
    status.innerHTML='<span class="workspace-status-copy" role="status" aria-live="polite"><i aria-hidden="true"></i><span data-workspace-status>Opening workspace…</span></span><button type="button" class="button" data-workspace-refresh>Refresh data</button>';
    page.before(status);
  }
  function updateStatus(){
    const current=appState(),bar=q('#workspaceDataStatus');if(!bar)return;
    bar.hidden=!current?.data||document.body.classList.contains('access-locked');
    const online=navigator.onLine!==false;bar.classList.toggle('is-offline',!online);
    const label=q('[data-workspace-status]',bar),button=q('[data-workspace-refresh]',bar);
    if(label)label.textContent=refreshing?'Refreshing your account…':!online?'Offline connection · viewing loaded data':current?.resourcesUpdatedAt?'Data refreshed at '+new Date(current.resourcesUpdatedAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'Account workspace';
    if(button){button.disabled=refreshing;button.textContent=refreshing?'Refreshing…':'Refresh data';}
  }
  async function refreshData(){
    const current=appState();if(refreshing||!current?.data)return;
    if(current.modal||q('#pageContent form[data-workspace-dirty]')){if(typeof toast==='function')toast('Save or close your current form before refreshing.');return;}
    const view=current.view,companyId=current.access?.company?.id,filters=all('#pageContent .filter-select').map(select=>({id:select.id,value:select.value}));
    refreshing=true;updateStatus();
    try{
      await refresh();
      if(current.view===view&&current.access?.company?.id===companyId){for(const filter of filters){const select=document.getElementById(filter.id);if(select&&[...select.options].some(option=>option.value===filter.value))select.value=filter.value;}if(typeof applySearch==='function')applySearch(current.query||'');}
      if(typeof toast==='function')toast('Account data refreshed.');
    }catch(error){if(typeof toast==='function')toast(error.message||'Data could not be refreshed.',true);}
    finally{refreshing=false;enhancePage();}
  }
  function installQuickActions(page){
    const current=appState();if(current?.view!=='dashboard'||q('#workspaceQuickActions',page))return;
    const choices=[['new-quote','New quotation','Prepare an offer','quote'],['new-invoice','Create invoice','Record a sale','invoice'],['new-expense','Add expense','Keep costs up to date','expense'],['new-property','Add resource','Register a company tool','box']].filter(([action])=>allowed(action));
    if(!choices.length)return;
    const panel=document.createElement('section');panel.id='workspaceQuickActions';panel.className='workspace-quick-actions';panel.setAttribute('aria-label','Common business actions');
    panel.innerHTML=choices.map(([action,title,description,iconName])=>`<button type="button" data-action="${action}"><span class="workspace-quick-icon">${typeof icon==='function'?icon(iconName):'+'}</span><span><strong>${title}</strong><small>${description}</small></span><span aria-hidden="true">↗</span></button>`).join('');
    q('.page-heading',page)?.after(panel);
  }
  function enhancePage(){
    installNavigation();installStatus();updateStatus();
    const current=appState(),page=q('#pageContent');if(!page||!current?.data)return;
    page.dataset.workspaceView=current.view;
    all('.nav-item[data-view]').forEach(link=>{if(link.dataset.view===current.view)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
    installQuickActions(page);enhanceTables(page);filterNavigation();
  }
  function enhanceModal(){
    const modal=q('#modalRoot .modal'),shell=q('.app-shell');
    if(modal){
      if(!activeModal){shellWasInert=!!shell?.inert;if(shell)shell.inert=true;}
      activeModal=modal;
      const title=q('.modal-head h2',modal);if(title&&!title.id)title.id='workspaceModalTitle';if(title)modal.setAttribute('aria-labelledby',title.id);
      all('input[type="number"]',modal).forEach(input=>{input.inputMode='decimal';if(!input.hasAttribute('step'))input.step='any';});
      decorateActions(modal);
    }else if(activeModal){
      activeModal=null;if(shell)shell.inert=shellWasInert;
      if(lastTrigger?.isConnected)lastTrigger.focus({preventScroll:true});lastTrigger=null;
    }
  }
  function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;enhancePage();});}
  document.addEventListener('pointerdown',event=>{if(!q('#modalRoot .modal'))lastTrigger=event.target.closest('button,a,input')||lastTrigger;},true);
  document.addEventListener('click',event=>{if(event.target.closest('.sidebar a.nav-item[data-view]'))clearNavigationSearch();if(event.target.closest('[data-workspace-refresh]')){event.preventDefault();void refreshData();}});
  document.addEventListener('search',event=>{if(event.target.id==='workspaceNavSearch')filterNavigation();},true);
  document.addEventListener('input',event=>{
    if(event.target.id==='workspaceNavSearch')filterNavigation();
    if(event.target.matches('.table-search,#globalSearch'))schedule();
    const form=event.target.closest('#pageContent form,#modalRoot form');if(form)form.dataset.workspaceDirty='true';
  });
  document.addEventListener('change',event=>{if(event.target.matches('.filter-select'))schedule();});
  document.addEventListener('keydown',event=>{
    if(event.target.id==='workspaceNavSearch'){
      if(event.isComposing)return;
      if(event.key==='Escape'){event.preventDefault();clearNavigationSearch();return;}
      if(event.key==='Enter'||event.key==='ArrowDown'){
        event.preventDefault();const found=matchingScreens(),wanted=screenSearchText(event.target.value),label=l=>screenSearchText(l.querySelector('span:not(.nav-icon):not(.nav-count)')?.textContent||l.textContent);const link=found.find(l=>l.dataset.view===wanted||label(l)===wanted)||found.find(l=>label(l).startsWith(wanted))||found[0];if(!link)return;
        if(event.key==='ArrowDown'){link.focus();return;}
        if(!event.target.value.trim())return;
        clearNavigationSearch();event.target.blur();link.click();return;
      }
    }
    if(event.key!=='Tab'||!activeModal)return;
    const controls=all('button:not([disabled]),a[href],input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"],[contenteditable="true"]',activeModal).filter(element=>!element.closest('[hidden]')&&getComputedStyle(element).display!=='none');
    if(!controls.length)return;const first=controls[0],last=controls.at(-1),focused=document.activeElement;
    if(event.shiftKey&&(focused===first||!activeModal.contains(focused))){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&(focused===last||!activeModal.contains(focused))){event.preventDefault();first.focus();}
  },true);
  window.addEventListener('online',updateStatus);window.addEventListener('offline',updateStatus);
  const page=q('#pageContent'),modal=q('#modalRoot');
  if(page)new MutationObserver(records=>{if(records.some(record=>[...record.addedNodes].some(node=>node.nodeType===1&&(node.matches('.data-table,.table-scroll,tr')||node.querySelector('.data-table')))))schedule();}).observe(page,{childList:true,subtree:true});
  if(modal)new MutationObserver(enhanceModal).observe(modal,{childList:true});
  new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});
  window.InvoiceyWorkspaceUI=Object.freeze({enhancePage,enhanceModal,updateCounts,filterNavigation,refreshData});
  enhancePage();enhanceModal();
})();

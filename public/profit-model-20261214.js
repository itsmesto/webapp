// Profit model 2026-12-14.
// Company charges (each project's company percentage of its profit) are company income.
// Company overheads (expenses not linked to any project) are paid from company charges first.
// The investor pool is what remains after company charges and any overheads the charges could not cover.
// Investor (partner) shares are a company expense: company net profit = business profit - investor shares.
// Must load after loss-coverage.js so it replaces that file's distributionSummary.
(function(){
  if(typeof distributionSummary!=='function')return;
  const cents=value=>Math.round((Number(value)||0)*100)/100;
  // Company charge methods (same rules as the server): % of project profit, a fixed amount, or
  // % of revenue after commission (expenses whose category or description says "commission"). Capped at the positive profit.
  globalThis.invoiceyIsCommissionExpense=expense=>/commission|කොමිස්/i.test(String(expense?.category||'')+' '+String(expense?.description||''));
  globalThis.invoiceyCompanyCharge=(config,profit,revenue,commission)=>{const positive=Math.max(0,profit),value=Number(config?.value)||0;const raw=config?.mode==='fixed'?value:config?.mode==='revenue_after_commission'?Math.max(0,revenue-commission)*value/100:positive*value/100;return Math.min(positive,raw);};
  // The server sends the charge that applies to each project: its own, or the company's default from the profit rules.
  const configOf=key=>{const ledger=(typeof lcFinance==='function'&&lcFinance())||null;return ledger?.charges?.[key]||(profitRules()?ledger?.sources?.find(row=>row.kind==='project'&&row.key===key)?.config:null)||null;};
  globalThis.invoiceyChargeLabel=(key,percent)=>{const config=configOf(key);if(!config)return percent+'% company share';return config.mode==='fixed'?'Company charge '+money(Number(config.value)||0):config.mode==='revenue_after_commission'?config.value+'% of revenue after commission':config.value+'% company share';};
  const chargeModes=[{value:'percentage',label:'Percentage of project profit'},{value:'revenue_after_commission',label:'Percentage of revenue after commission'},{value:'fixed',label:'Fixed amount'}];
  if(typeof lcChargesForm==='function')lcChargesForm=function(key){const config=configOf(key)||{mode:'percentage',value:projectCompanySharePercent(key)};showForm('Company charges','Company income from this project. "Revenue after commission" takes the percentage of the project revenue less its commission expenses. The charge is never more than the project profit.',selectField('Method','mode',chargeModes,config.mode,true)+field('Percentage or amount','value','number',config.value,true),form=>lcWrite('charges','PUT',{...form,key}),{submit:'Save company charges'});};
  distributionSummary=function(start='',end=''){
    const ledger=(typeof lcFinance==='function'&&lcFinance())||null;
    const projectProfit=new Map(),projectRevenue=new Map(),projectCommission=new Map();
    for(const invoice of arr('invoices').filter(row=>inRange(row.invoice_date,start,end))){const key=invoice.project_key||'',lines=invoiceyInvoiceLineAnalytics(invoice);projectProfit.set(key,(projectProfit.get(key)||0)+lines.reduce((sum,line)=>sum+line.profit,0));projectRevenue.set(key,(projectRevenue.get(key)||0)+lines.reduce((sum,line)=>sum+line.sales,0));}
    let allocated=0;
    const partnerPaid=cents(arr('expenses').filter(row=>isPartnerPayment(row)&&inRange(row.expense_date,start,end)).reduce((sum,row)=>sum+Number(row.amount||0),0));
    for(const expense of arr('expenses').filter(row=>!isPartnerPayment(row)&&inRange(row.expense_date,start,end))){const saved=expenseAllocations(expense),keys=saved.length?saved.map(row=>row.project_key):expenseProjectReferences(expense);for(const key of keys){const value=Number(expenseProjectAllocation(expense,key)?.amount)||0;if(!value)continue;allocated+=value;projectProfit.set(key||'',(projectProfit.get(key||'')||0)-value);if(invoiceyIsCommissionExpense(expense))projectCommission.set(key||'',(projectCommission.get(key||'')||0)+value);}}
    let companyCharges=0;
    for(const [key,profit] of projectProfit){if(!key)continue;const config=configOf(key)||{mode:'percentage',value:projectCompanySharePercent(key)};companyCharges+=invoiceyCompanyCharge(config,profit,projectRevenue.get(key)||0,projectCommission.get(key)||0);}
    companyCharges=cents(companyCharges);
    const total=netProfit(start,end),overheads=Math.max(0,cents(expenseTotal(start,end)-allocated)),overheadsFromCharges=Math.min(overheads,companyCharges),overheadsFromInvestors=cents(overheads-overheadsFromCharges);
    const recovery=ledger?(ledger.recoveries||[]).filter(row=>!row.reversedAt&&row.source==='distributable'&&inRange(String(row.createdAt||'').slice(0,10),start,end)).reduce((sum,row)=>sum+row.amount/100,0):0;
    const distributable=Math.max(0,cents(total+overheadsFromCharges-companyCharges-recovery));
    const partnerPercent=Math.min(100,arr('partners').reduce((sum,p)=>sum+(Number(p.share_percent)||0),0)),investorShares=cents(distributable*partnerPercent/100);
    return {total,partnerPaid,companyRetained:companyCharges,companyCharges,overheads,overheadsFromCharges,overheadsFromInvestors,distributable,lossRecovery:recovery,investorShares,companyNetProfit:cents(total-investorShares)};
  };
  // Profit rules (2026-12-29): one switch for the whole company, on the Profit sharing screen.
  const canManage=()=>(typeof lcFinance==='function'&&lcFinance()?.canManage)===true;
  const ruleModes=[{value:'revenue_after_commission',label:'Percentage of revenue after commission'},{value:'percentage',label:'Percentage of project profit'}];
  function openProfitRules(){
    const saved=lcFinance()?.profitRules||{},on=saved.enabled===true;
    showForm('Profit rules','These rules change how profit is worked out. They never change your invoices or expenses.',
      '<div class="form-grid">'+selectField('Use these rules','enabled',[{value:'true',label:'On'},{value:'false',label:'Off'}],String(on||!saved.value),true)+field('Company share %','value','number',saved.value||'',true)+selectField('Share is taken from','mode',ruleModes,saved.mode||'revenue_after_commission',true)+'</div><ul class="helper-caption profit-rules-list"><li>The company share is used for every project that has no share of its own.</li><li>When an invoice has real expenses linked, the estimated service cost is not taken off as well.</li><li>An expense linked to more than one invoice is split by invoice value.</li><li>Expenses in the category “Partner payment” are paid out of profit. They are not a business cost.</li></ul>',
      form=>lcWrite('profit-rules','PUT',{enabled:form.enabled==='true',mode:form.mode,value:form.value}),{submit:'Save profit rules'});
  }
  document.addEventListener('click',event=>{if(!event.target.closest('[data-action="profit-rules"]'))return;event.preventDefault();event.stopImmediatePropagation();openProfitRules();},true);
  const profitsBefore=renderProfits;
  renderProfits=function(){
    let html=profitsBefore();
    if(canManage())html=html.replace('<div class="heading-actions">','<div class="heading-actions"><button class="button" data-action="profit-rules">Profit rules</button>');
    if(!profitRules())return html;
    const month=distributionSummary(monthStart(),todayISO()),left=cents(month.investorShares-month.partnerPaid);
    const cards='<div class="report-grid">'+metric('Paid to partners this month',money(month.partnerPaid),'wallet','','Expenses in the category “Partner payment”','')+metric(left<0?'Paid more than their share':'Still to pay partners',money(Math.abs(left)),'coins',left<0?'red':'gold','Partner shares less payments made','')+'</div>';
    return html.replace('<div class="panel table-panel"',cards+'<div class="panel table-panel"');
  };
})();

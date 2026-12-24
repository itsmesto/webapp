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
  globalThis.invoiceyChargeLabel=(key,percent)=>{const config=((typeof lcFinance==='function'&&lcFinance())||{}).charges?.[key];if(!config)return percent+'% company share';return config.mode==='fixed'?'Company charge '+money(Number(config.value)||0):config.mode==='revenue_after_commission'?config.value+'% of revenue after commission':config.value+'% company share';};
  const chargeModes=[{value:'percentage',label:'Percentage of project profit'},{value:'revenue_after_commission',label:'Percentage of revenue after commission'},{value:'fixed',label:'Fixed amount'}];
  if(typeof lcChargesForm==='function')lcChargesForm=function(key){const config=lcFinance().charges[key]||{mode:'percentage',value:projectCompanySharePercent(key)};showForm('Company charges','Company income from this project. "Revenue after commission" takes the percentage of the project revenue less its commission expenses. The charge is never more than the project profit.',selectField('Method','mode',chargeModes,config.mode,true)+field('Percentage or amount','value','number',config.value,true),form=>lcWrite('charges','PUT',{...form,key}),{submit:'Save company charges'});};
  distributionSummary=function(start='',end=''){
    const ledger=(typeof lcFinance==='function'&&lcFinance())||null,charges=ledger?.charges||{};
    const projectProfit=new Map(),projectRevenue=new Map(),projectCommission=new Map();
    for(const invoice of arr('invoices').filter(row=>inRange(row.invoice_date,start,end))){const key=invoice.project_key||'',lines=invoiceyInvoiceLineAnalytics(invoice);projectProfit.set(key,(projectProfit.get(key)||0)+lines.reduce((sum,line)=>sum+line.profit,0));projectRevenue.set(key,(projectRevenue.get(key)||0)+lines.reduce((sum,line)=>sum+line.sales,0));}
    let allocated=0;
    for(const expense of arr('expenses').filter(row=>inRange(row.expense_date,start,end))){const saved=expenseAllocations(expense),keys=saved.length?saved.map(row=>row.project_key):expenseProjectReferences(expense);for(const key of keys){const value=Number(expenseProjectAllocation(expense,key)?.amount)||0;if(!value)continue;allocated+=value;projectProfit.set(key||'',(projectProfit.get(key||'')||0)-value);if(invoiceyIsCommissionExpense(expense))projectCommission.set(key||'',(projectCommission.get(key||'')||0)+value);}}
    let companyCharges=0;
    for(const [key,profit] of projectProfit){if(!key)continue;const config=charges[key]||{mode:'percentage',value:projectCompanySharePercent(key)};companyCharges+=invoiceyCompanyCharge(config,profit,projectRevenue.get(key)||0,projectCommission.get(key)||0);}
    companyCharges=cents(companyCharges);
    const total=netProfit(start,end),overheads=Math.max(0,cents(expenseTotal(start,end)-allocated)),overheadsFromCharges=Math.min(overheads,companyCharges),overheadsFromInvestors=cents(overheads-overheadsFromCharges);
    const recovery=ledger?(ledger.recoveries||[]).filter(row=>!row.reversedAt&&row.source==='distributable'&&inRange(String(row.createdAt||'').slice(0,10),start,end)).reduce((sum,row)=>sum+row.amount/100,0):0;
    const distributable=Math.max(0,cents(total+overheadsFromCharges-companyCharges-recovery));
    const partnerPercent=Math.min(100,arr('partners').reduce((sum,p)=>sum+(Number(p.share_percent)||0),0)),investorShares=cents(distributable*partnerPercent/100);
    return {total,companyRetained:companyCharges,companyCharges,overheads,overheadsFromCharges,overheadsFromInvestors,distributable,lossRecovery:recovery,investorShares,companyNetProfit:cents(total-investorShares)};
  };
})();

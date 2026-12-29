// Profit analysis 2026-12-14: totals by day, month or year for sales, costs, expenses, profit, losses,
// purchases, investment (assets bought) and investor shares. Read-only: it never changes any record.
// Must load after profit-model-20261214.js so investor shares use the corrected profit model.
(function(){
  if(typeof distributionSummary!=='function'||typeof showContentModal!=='function')return;
  const view={start:'',end:'',group:'month'};
  const lastDay=key=>key.length===7?key+'-31':key.length===4?key+'-12-31':key;
  const firstDay=key=>key.length===7?key+'-01':key.length===4?key+'-01-01':key;
  const bucketOf=(date,group)=>group==='year'?String(date).slice(0,4):group==='month'?String(date).slice(0,7):String(date).slice(0,10);
  const presets=()=>{const today=todayISO(),year=today.slice(0,4),d=new Date(today+'T00:00:00Z');d.setUTCMonth(d.getUTCMonth()-11);return {today:[today,today,'day'],month:[today.slice(0,7)+'-01',today,'day'],year:[year+'-01-01',today,'month'],last12:[d.toISOString().slice(0,7)+'-01',today,'month'],all:['2000-01-01',today,'year']};};
  const daysBetween=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5)+1;
  function lineTotals(invoice){return invoiceyInvoiceLineAnalytics(invoice).reduce((sum,line)=>({sales:sum.sales+line.sales,cost:sum.cost+line.cost,missing:sum.missing+(line.missingCost?1:0)}),{sales:0,cost:0,missing:0});}
  function analyse(start,end,group){
    if(group==='day'&&daysBetween(start,end)>92)group='month';
    const rows=new Map(),row=key=>{if(!rows.has(key))rows.set(key,{period:key,sales:0,cost:0,expenses:0,purchases:0,investment:0,collected:0,invoices:0,missing:0});return rows.get(key);};
    for(const invoice of arr('invoices').filter(item=>inRange(item.invoice_date,start,end))){const t=lineTotals(invoice),r=row(bucketOf(invoice.invoice_date,group));r.sales+=t.sales;r.cost+=t.cost;r.missing+=t.missing;r.invoices++;}
    for(const expense of arr('expenses').filter(item=>!isPartnerPayment(item)&&inRange(item.expense_date,start,end)))row(bucketOf(expense.expense_date,group)).expenses+=Number(expense.amount)||0;
    for(const purchase of arr('purchases').filter(item=>inRange(item.purchase_date,start,end)))row(bucketOf(purchase.purchase_date,group)).purchases+=Number(purchase.total)||0;
    for(const asset of arr('company_properties').filter(item=>inRange(item.purchase_date,start,end)))row(bucketOf(asset.purchase_date,group)).investment+=(Number(asset.quantity)||0)*(Number(asset.purchase_cost)||0);
    for(const payment of arr('payments').filter(item=>inRange(item.payment_date||item.date,start,end)))row(bucketOf(payment.payment_date||payment.date,group)).collected+=Number(payment.amount)||0;
    const list=[...rows.values()].sort((a,b)=>b.period.localeCompare(a.period));
    for(const r of list){const from=firstDay(r.period)<start?start:firstDay(r.period),to=lastDay(r.period)>end?end:lastDay(r.period),share=distributionSummary(from,to);r.gross=r.sales-r.cost;r.profit=r.gross-r.expenses;r.companyCharges=share.companyCharges||0;r.investorShares=share.investorShares||0;r.companyNet=r.profit-r.investorShares;}
    const total=list.reduce((sum,r)=>{for(const key of ['sales','cost','gross','expenses','profit','purchases','investment','collected','invoices','missing','companyCharges','investorShares','companyNet'])sum[key]=(sum[key]||0)+(r[key]||0);return sum;},{});
    const overall=distributionSummary(start,end);total.companyCharges=overall.companyCharges||0;total.investorShares=overall.investorShares||0;total.companyNet=total.profit-total.investorShares;total.overheads=overall.overheads||0;
    const projects=arr('projects').map(p=>({key:p.project_key,title:p.title||p.project_key,summary:projectSummary(p.project_key),dates:arr('invoices').filter(i=>i.project_key===p.project_key).map(i=>i.invoice_date)})).filter(p=>p.dates.some(date=>inRange(date,start,end)));
    const losingProjects=projects.filter(p=>p.summary.profit<0).sort((a,b)=>a.summary.profit-b.summary.profit);
    const ledger=(typeof lcFinance==='function'&&lcFinance())||null,recorded=(ledger?.losses||[]).filter(loss=>inRange(String(loss.date||loss.createdAt||'').slice(0,10),start,end)).reduce((sum,loss)=>sum+(Number(loss.amount)||0)/100,0);
    total.projectLosses=losingProjects.reduce((sum,p)=>sum-p.summary.profit,0);total.recordedLosses=recorded;total.losses=total.projectLosses+recorded;
    total.receivable=arr('invoices').filter(i=>inRange(i.invoice_date,start,end)).reduce((sum,i)=>sum+invoiceBalance(i),0);
    return {group,list,total,losingProjects};
  }
  const tone=value=>value<0?'profit-negative':'profit-positive';
  const stat=(label,value,note='',cls='')=>`<div class="detail-stat"><span>${esc(label)}</span><strong class="${cls}">${money(value)}</strong>${note?`<small class="table-secondary">${esc(note)}</small>`:''}</div>`;
  function markup(result){
    const t=result.total,groupLabel={day:'Day',month:'Month',year:'Year'}[result.group];
    const cards=[stat('Sales',t.sales||0,(t.invoices||0)+' invoices'),stat('Product and service costs',t.cost||0,t.missing?t.missing+' lines have no cost yet':''),stat('Gross profit',t.gross||0,'',tone(t.gross||0)),stat('Expenses',t.expenses||0,'Overheads '+money(t.overheads||0)),stat('Business profit',t.profit||0,'Gross profit − expenses',tone(t.profit||0)),stat('Company charges (income)',t.companyCharges||0),stat('Investor shares (expense)',t.investorShares||0),stat('Company net profit',t.companyNet||0,'Business profit − investor shares',tone(t.companyNet||0)),stat('Losses',t.losses||0,'Losing projects '+money(t.projectLosses||0)+' · recorded '+money(t.recordedLosses||0),(t.losses||0)>0?'profit-negative':''),stat('Stock purchases',t.purchases||0),stat('Investment (assets bought)',t.investment||0),stat('Cash collected',t.collected||0,'Still to collect '+money(t.receivable||0))].join('');
    const rows=result.list.map(r=>`<tr><td class="table-primary">${esc(r.period)}</td><td>${money(r.sales)}</td><td>${money(r.cost)}</td><td>${money(r.expenses)}</td><td class="amount-cell ${tone(r.profit)}">${money(r.profit)}</td><td>${money(r.companyCharges)}</td><td>${money(r.investorShares)}</td><td class="amount-cell ${tone(r.companyNet)}">${money(r.companyNet)}</td><td>${money(r.purchases)}</td><td>${money(r.investment)}</td></tr>`);
    const losers=result.losingProjects.map(p=>`<tr><td class="table-primary">${esc(p.key)}</td><td>${esc(p.title)}</td><td>${money(p.summary.revenue)}</td><td>${money(p.summary.totalCost)}</td><td class="amount-cell profit-negative">${money(p.summary.profit)}</td></tr>`);
    return `<div class="detail-grid">${cards}</div><div class="detail-heading"><strong>By ${groupLabel.toLowerCase()}</strong></div>${table([groupLabel.toUpperCase(),'SALES','COSTS','EXPENSES','BUSINESS PROFIT','COMPANY CHARGES','INVESTOR SHARES','COMPANY NET','PURCHASES','INVESTMENT'],rows,'No activity in this range.')}<div class="detail-heading"><strong>Projects that lost money</strong></div>${table(['PROJECT','NAME','REVENUE','COSTS + EXPENSES','LOSS'],losers,'No losing projects in this range.')}<p class="helper-caption">Business profit = sales − product/service costs − all expenses. Company charges are company income and pay overheads first. Investor shares are a company expense. Investment is the cost of assets added under Resources. Nothing here changes your records.</p>`;
  }
  function csv(result){const head=['Period','Sales','Costs','Expenses','Business profit','Company charges','Investor shares','Company net','Purchases','Investment','Cash collected'],lines=[head,...result.list.map(r=>[r.period,r.sales,r.cost,r.expenses,r.profit,r.companyCharges,r.investorShares,r.companyNet,r.purchases,r.investment,r.collected])];return lines.map(line=>line.map(cell=>{const text=String(typeof cell==='number'?Math.round(cell*100)/100:cell);return /[",\n]/.test(text)?'"'+text.replace(/"/g,'""')+'"':text;}).join(',')).join('\n');}
  function open(){
    if(!view.start){const [s,e,g]=presets().year;Object.assign(view,{start:s,end:e,group:g});}
    const controls=`<div class="toolbar" style="flex-wrap:wrap;gap:8px"><button type="button" class="button" data-pa-preset="today">Today</button><button type="button" class="button" data-pa-preset="month">This month</button><button type="button" class="button" data-pa-preset="year">This year</button><button type="button" class="button" data-pa-preset="last12">Last 12 months</button><button type="button" class="button" data-pa-preset="all">All years</button><label>From <input type="date" id="paStart" value="${esc(view.start)}"></label><label>To <input type="date" id="paEnd" value="${esc(view.end)}"></label><select class="filter-select" id="paGroup"><option value="day">By day</option><option value="month">By month</option><option value="year">By year</option></select><button type="button" class="button" data-pa-export>Download CSV</button></div>`;
    showContentModal('Profit analysis','Totals for any day, month or year range.',controls+'<div id="paBody"></div>',{wide:true});
    const draw=()=>{const result=analyse(view.start,view.end,view.group);$('#paGroup').value=result.group;$('#paBody').innerHTML=markup(result);return result;};
    let current=draw();
    document.querySelectorAll('[data-pa-preset]').forEach(button=>button.addEventListener('click',()=>{const [s,e,g]=presets()[button.dataset.paPreset];Object.assign(view,{start:s,end:e,group:g});$('#paStart').value=s;$('#paEnd').value=e;current=draw();}));
    for(const id of ['paStart','paEnd','paGroup'])$('#'+id).addEventListener('change',()=>{view.start=$('#paStart').value||view.start;view.end=$('#paEnd').value||view.end;if(view.end<view.start)[view.start,view.end]=[view.end,view.start];view.group=$('#paGroup').value;current=draw();});
    document.querySelector('[data-pa-export]').addEventListener('click',()=>{const blob=new Blob([csv(current)],{type:'text/csv'}),link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=`profit-analysis-${view.start}-to-${view.end}.csv`;document.body.append(link);link.click();setTimeout(()=>{URL.revokeObjectURL(link.href);link.remove();},500);});
  }
  globalThis.openProfitAnalysis=open;
  const button='<button class="button" data-action="profit-analysis"><span class="plus">📊</span> Profit analysis</button>';
  const reportsOriginal=renderReports;renderReports=function(){const html=reportsOriginal();return state.access?.permissions?.profit?.view===false?html:html.replace('<div class="heading-actions">','<div class="heading-actions">'+button);};
  const profitsOriginal=renderProfits;renderProfits=function(){return profitsOriginal().replace('<div class="heading-actions">','<div class="heading-actions">'+button);};
  document.addEventListener('click',event=>{if(event.target.closest('[data-action="profit-analysis"]')){event.preventDefault();event.stopImmediatePropagation();open();}},true);
})();

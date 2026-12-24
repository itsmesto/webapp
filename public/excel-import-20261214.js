// Excel import 2026-12-14: download a template, fill it in Excel, upload it.
// Sheets: Customers, Products, Services, Quotations, Invoices. Each row is checked and shown before saving.
// Existing customers (same phone, email or name), products (same SKU or name) and services (same code or title)
// are updated, not duplicated. Old quotations/invoices keep their previous number in the notes
// ("Previous no: …"); a document already imported with that number is skipped, never changed.
// Imported quotation/invoice lines are saved as text lines, so importing history never changes stock.
// Everything goes through the normal API, so permissions and validation still apply. No new server code.
(function(){
  if(typeof api!=='function'||typeof showContentModal!=='function')return;
  const SHEETS={
    Customers:['Name*','Phone','Contact number','Email','Address'],
    Products:['SKU','Name*','Category','Unit','Quantity in stock','Reorder level','Purchase price','Selling price','Description'],
    Services:['Code','Title*','Description','Price','Cost'],
    Quotations:['Quotation no*','Date*','Customer*','Customer phone','Item*','Description','Quantity','Unit price','Unit cost','Valid until','Notes'],
    Invoices:['Invoice no*','Date*','Customer*','Customer phone','Item*','Description','Quantity','Unit price','Unit cost','Amount paid','Payment method','Due date','Notes']
  };
  const SAMPLE={
    Customers:[['Nimal Perera','0771234567','0112345678','nimal@example.com','12 Main Street, Colombo']],
    Products:[['CEM-50','Cement 50kg','Building','bag',120,20,1850,2300,'']],
    Services:[['LAB-01','Labour per day','Skilled worker, 8 hours',4500,3000]],
    Quotations:[['Q-1001','2026-11-02','Nimal Perera','0771234567','Roof repair','Replace 10 sheets',1,85000,60000,'2026-11-30','']],
    Invoices:[['INV-501','2026-11-15','Nimal Perera','0771234567','Roof repair','Replace 10 sheets',1,85000,60000,85000,'Cash','','Line 1 of invoice INV-501'],['INV-501','2026-11-15','Nimal Perera','0771234567','Transport','',1,5000,3000,'','','','Line 2 of the same invoice']]
  };
  const PREVIOUS='Previous no: ';
  // ---- tiny .xlsx writer (stored zip, inline strings) ----
  const crcTable=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
  const crc32=bytes=>{let c=0xFFFFFFFF;for(const b of bytes)c=crcTable[(c^b)&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0;};
  function zip(files){const enc=new TextEncoder(),parts=[],central=[];let offset=0;
    for(const [name,text] of files){const data=enc.encode(text),nameBytes=enc.encode(name),crc=crc32(data),local=new DataView(new ArrayBuffer(30));
      local.setUint32(0,0x04034b50,true);local.setUint16(4,20,true);local.setUint32(14,crc,true);local.setUint32(18,data.length,true);local.setUint32(22,data.length,true);local.setUint16(26,nameBytes.length,true);
      parts.push(new Uint8Array(local.buffer),nameBytes,data);const head=new DataView(new ArrayBuffer(46));head.setUint32(0,0x02014b50,true);head.setUint16(4,20,true);head.setUint16(6,20,true);head.setUint32(16,crc,true);head.setUint32(20,data.length,true);head.setUint32(24,data.length,true);head.setUint16(28,nameBytes.length,true);head.setUint32(42,offset,true);central.push(new Uint8Array(head.buffer),nameBytes);offset+=30+nameBytes.length+data.length;}
    const size=central.reduce((s,p)=>s+p.length,0),end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,size,true);end.setUint32(16,offset,true);
    return new Blob([...parts,...central,new Uint8Array(end.buffer)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});}
  const xml=value=>String(value??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
  const colName=n=>{let s='';for(n++;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s;};
  function sheetXml(rows){return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+rows.map((row,r)=>'<row r="'+(r+1)+'">'+row.map((v,c)=>{const ref=colName(c)+(r+1);return typeof v==='number'?'<c r="'+ref+'"><v>'+v+'</v></c>':'<c r="'+ref+'" t="inlineStr"'+(r===0?' s="1"':'')+'><is><t xml:space="preserve">'+xml(v)+'</t></is></c>';}).join('')+'</row>').join('')+'</sheetData></worksheet>';}
  function templateBlob(){const names=Object.keys(SHEETS),files=[['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+names.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'],
      ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+names.map((n,i)=>'<sheet name="'+n+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+names.map((n,i)=>'<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(names.length+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>'],
      ...names.map((n,i)=>['xl/worksheets/sheet'+(i+1)+'.xml',sheetXml([SHEETS[n],...SAMPLE[n]])])];return zip(files);}
  // ---- .xlsx reader (zip via DecompressionStream) ----
  async function unzip(buffer){const view=new DataView(buffer),bytes=new Uint8Array(buffer),dec=new TextDecoder();let eocd=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(view.getUint32(i,true)===0x06054b50){eocd=i;break;}
    if(eocd<0)throw new Error('This is not an .xlsx file. Save it from Excel as "Excel Workbook (.xlsx)" or as CSV.');
    const count=view.getUint16(eocd+10,true);let p=view.getUint32(eocd+16,true);const files=new Map();
    for(let n=0;n<count;n++){if(view.getUint32(p,true)!==0x02014b50)break;const method=view.getUint16(p+10,true),size=view.getUint32(p+20,true),nameLen=view.getUint16(p+28,true),extra=view.getUint16(p+30,true),comment=view.getUint16(p+32,true),local=view.getUint32(p+42,true),name=dec.decode(bytes.subarray(p+46,p+46+nameLen));p+=46+nameLen+extra+comment;
      if(!/^(xl\/|\[Content_Types\])/.test(name)||!name.endsWith('.xml')&&!name.endsWith('.rels'))continue;const start=local+30+view.getUint16(local+26,true)+view.getUint16(local+28,true),data=bytes.subarray(start,start+size);
      files.set(name,method===0?dec.decode(data):method===8?await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text():'');}
    return files;}
  const parseXml=text=>new DOMParser().parseFromString(text||'<x/>','application/xml');
  const colIndex=ref=>{const letters=String(ref).replace(/\d+/g,'');let n=0;for(const ch of letters)n=n*26+ch.charCodeAt(0)-64;return n-1;};
  async function readWorkbook(file){const files=await unzip(await file.arrayBuffer()),shared=[...parseXml(files.get('xl/sharedStrings.xml')).getElementsByTagName('si')].map(si=>[...si.getElementsByTagName('t')].map(t=>t.textContent).join(''));
    const book=parseXml(files.get('xl/workbook.xml')),rels=parseXml(files.get('xl/_rels/workbook.xml.rels')),targets=new Map([...rels.getElementsByTagName('Relationship')].map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));const result={};
    for(const sheet of book.getElementsByTagName('sheet')){const rid=sheet.getAttribute('r:id')||sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');let target=targets.get(rid)||'';target=target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,'');const doc=parseXml(files.get(target));
      result[sheet.getAttribute('name')]=[...doc.getElementsByTagName('row')].map(row=>{const out=[];for(const c of row.getElementsByTagName('c')){const type=c.getAttribute('t'),v=c.getElementsByTagName('v')[0]?.textContent??'';out[colIndex(c.getAttribute('r'))]=type==='s'?shared[Number(v)]??'':type==='inlineStr'?[...c.getElementsByTagName('t')].map(t=>t.textContent).join(''):type==='b'?v==='1':type==='str'||type==='e'?v:v===''?'':Number(v);}return out;});}
    return result;}
  function readCsv(text){const rows=[];let row=[],cell='',quoted=false;text=text.replace(/^﻿/,'');for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(ch==='"')quoted=false;else cell+=ch;}else if(ch==='"')quoted=true;else if(ch===','){row.push(cell);cell='';}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';}else cell+=ch;}if(cell||row.length){row.push(cell);rows.push(row);}return rows;}
  // ---- row checks ----
  const clean=v=>String(v??'').trim(),lower=v=>clean(v).toLowerCase(),digits=v=>clean(v).replace(/\D/g,'');
  const toDate=v=>{if(typeof v==='number'&&v>20000&&v<80000)return new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,10);const s=clean(v);if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(0,10);const m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:'';};
  const toNum=v=>{if(typeof v==='number')return v;const s=clean(v).replace(/[,\s]|LKR|Rs\.?/gi,'');return s===''?null:Number(s);};
  function objects(rows,sheet){if(!rows?.length)return [];const head=rows[0].map(h=>lower(h).replace(/\*$/,'')),want=SHEETS[sheet].map(h=>lower(h).replace(/\*$/,''));return rows.slice(1).map((row,i)=>({_row:i+2,...Object.fromEntries(want.map(key=>[key,row[head.indexOf(key)]]))})).filter(o=>want.some(k=>clean(o[k])!==''));}
  function plan(book){
    const errors=[],steps=[],sheet=name=>{const key=Object.keys(book).find(k=>lower(k)===lower(name));return key?objects(book[key],name):[];};
    const customers=arr('customers'),findCustomer=(name,phone)=>{const d=digits(phone);return (d.length>=7&&customers.find(c=>digits(c.phone).includes(d)))||customers.find(c=>lower(c.name)===lower(name))||null;};
    const planned=new Map();
    for(const r of sheet('Customers')){const where='Customers row '+r._row,name=clean(r.name);if(!name){errors.push(where+': name is missing.');continue;}const phone=[clean(r.phone),clean(r['contact number'])].filter(Boolean).join(' / '),existing=findCustomer(name,r.phone)||(clean(r.email)&&customers.find(c=>lower(c.email)===lower(r.email)));planned.set(lower(name),true);if(digits(r.phone))planned.set(digits(r.phone),true);
      steps.push({kind:'customer',id:existing?.id||'',body:{name,phone,email:clean(r.email),address:clean(r.address)},label:(existing?'Update customer ':'New customer ')+name});}
    for(const r of sheet('Products')){const where='Products row '+r._row,name=clean(r.name);if(!name){errors.push(where+': name is missing.');continue;}const nums={quantity:toNum(r['quantity in stock']),reorderLevel:toNum(r['reorder level']),purchasePrice:toNum(r['purchase price']),sellingPrice:toNum(r['selling price'])};for(const [k,v] of Object.entries(nums))if(v!==null&&(!Number.isFinite(v)||v<0))errors.push(where+': '+k+' must be a number of 0 or more.');
      const existing=arr('products').find(p=>clean(r.sku)&&lower(p.sku)===lower(r.sku))||arr('products').find(p=>lower(p.name)===lower(name)),body={sku:clean(r.sku)||existing?.sku||'',name,category:clean(r.category)||existing?.category||'General',unit:clean(r.unit)||existing?.unit||'each',reorderLevel:nums.reorderLevel??Number(existing?.reorder_level??5),purchasePrice:nums.purchasePrice??Number(existing?.purchase_price??0),sellingPrice:nums.sellingPrice??Number(existing?.selling_price??0),description:clean(r.description)||existing?.description||''};if(nums.quantity!==null)body.quantity=nums.quantity;
      steps.push({kind:'product',id:existing?.id||'',body,label:(existing?'Update product ':'New product ')+name+(nums.quantity!==null?' · stock '+nums.quantity:'')});}
    for(const r of sheet('Services')){const where='Services row '+r._row,title=clean(r.title);if(!title){errors.push(where+': title is missing.');continue;}const existing=arr('services').find(s=>clean(r.code)&&lower(s.code)===lower(r.code))||arr('services').find(s=>lower(s.title)===lower(title));
      steps.push({kind:'service',id:existing?.id||'',body:{code:clean(r.code)||existing?.code||'',title,description:clean(r.description)||existing?.description||'',unitPrice:toNum(r.price)??Number(existing?.unit_price??0),unitCost:toNum(r.cost)??Number(existing?.unit_cost??0)},label:(existing?'Update service ':'New service ')+title});}
    const documents=(name,numberKey,kind,collection,dateField)=>{const groups=new Map();for(const r of sheet(name)){const no=clean(r[numberKey]);if(!no){errors.push(name+' row '+r._row+': '+numberKey+' is missing.');continue;}if(!groups.has(no))groups.set(no,[]);groups.get(no).push(r);}
      for(const [no,rows] of groups){const first=rows[0],where=name+' '+no,date=toDate(first.date),customer=clean(first.customer);if(!date)errors.push(where+': date is missing or not a date (use YYYY-MM-DD).');if(!customer)errors.push(where+': customer is missing.');
        const already=arr(collection).find(d=>String(d.notes||'').includes(PREVIOUS+no));if(already){steps.push({kind:'skip',label:where+' was already imported as '+(already.number||'')+'. Skipped, not changed.'});continue;}
        const items=rows.map(r=>{const qty=toNum(r.quantity)??1,price=toNum(r['unit price']),cost=toNum(r['unit cost'])??0;if(!clean(r.item))errors.push(name+' row '+r._row+': item is missing.');if(price===null||!Number.isFinite(price)||price<0)errors.push(name+' row '+r._row+': unit price is missing.');if(!(qty>0))errors.push(name+' row '+r._row+': quantity must be more than 0.');return {itemType:'service',serviceTitle:clean(r.item),serviceDescription:clean(r.description),quantity:qty,unitPrice:price||0,unitCost:Number.isFinite(cost)&&cost>=0?cost:0};});
        const known=findCustomer(customer,first['customer phone'])||null,willCreate=!known&&!planned.has(lower(customer))&&!planned.has(digits(first['customer phone']));if(willCreate&&customer){planned.set(lower(customer),true);steps.push({kind:'customer',id:'',body:{name:customer,phone:clean(first['customer phone']),email:'',address:''},label:'New customer '+customer+' (from '+where+')'});}
        const notes=[PREVIOUS+no,...rows.map(r=>clean(r.notes)).filter(Boolean)].join('\n'),total=items.reduce((s,i)=>s+i.quantity*i.unitPrice,0);
        const body=kind==='invoice'?{invoiceDate:date,dueDate:toDate(first['due date']),paidAmount:toNum(first['amount paid'])||0,paymentMethod:clean(first['payment method'])||'Cash',notes,items}:{documentType:'quotation',quoteDate:date,validUntil:toDate(first['valid until']),notes,items};
        steps.push({kind,customerName:customer,customerPhone:clean(first['customer phone']),body,label:(kind==='invoice'?'Invoice ':'Quotation ')+no+' · '+customer+' · '+money(total)+(kind==='invoice'?' · paid '+money(body.paidAmount):'')});}};
    documents('Quotations','quotation no','quotation','quotations');documents('Invoices','invoice no','invoice','invoices');
    if(!steps.length&&!errors.length)errors.push('No rows found. Use the template and keep its sheet names and first-row headings.');
    return {errors,steps};}
  async function save(steps,log){const companyId=defaultCompany()?.id||'company-default';let done=0;const list=[...arr('customers')];
    const customerFor=(name,phone)=>{const d=digits(phone);const c=(d.length>=7&&list.find(x=>digits(x.phone).includes(d)))||list.find(x=>lower(x.name)===lower(name));return c?.id;};
    for(const step of steps){if(step.kind==='skip'){log(step.label);continue;}
      if(step.kind==='customer'){const row=await api(step.id?'/api/customers/'+step.id:'/api/customers',step.id?'PUT':'POST',step.body);const at=list.findIndex(x=>x.id===row.id);if(at>=0)list[at]=row;else list.push(row);}
      else if(step.kind==='product')await api(step.id?'/api/products/'+step.id:'/api/products',step.id?'PUT':'POST',step.body);
      else if(step.kind==='service')await api(step.id?'/api/services/'+step.id:'/api/services',step.id?'PUT':'POST',step.body);
      else{const customerId=customerFor(step.customerName,step.customerPhone);if(!customerId)throw new Error('Customer '+step.customerName+' was not found.');await api(step.kind==='invoice'?'/api/invoices':'/api/quotations','POST',{...step.body,companyId,customerId});}
      done++;log('Saved: '+step.label);}
    return done;}
  function open(){
    const body=`<div class="inline-note">1. Download the template. 2. Fill in the sheets you need in Excel (Customers, Products, Services, Quotations, Invoices). Delete the example rows. 3. Upload it here, check the list, then press <strong>Import</strong>.<br>Existing customers, products and services with the same phone, SKU, code or name are updated instead of copied. Old quotations and invoices keep their previous number in the notes. Importing them never changes your stock. A previous number that was already imported is skipped.</div><div class="detail-actions"><button type="button" class="button" data-xl="template">Download template</button><label class="button">Choose Excel or CSV file<input type="file" id="xlFile" accept=".xlsx,.csv" hidden></label><select class="filter-select" id="xlCsvSheet" title="For a CSV file, choose what it contains">${Object.keys(SHEETS).map(n=>`<option>${n}</option>`).join('')}</select><button type="button" class="button primary" data-xl="import" disabled>Import</button></div><div id="xlResult"></div>`;
    showContentModal('Import from Excel','Bring in customers, stock, services and old quotations or invoices from a spreadsheet.',body,{wide:true});
    let current=null;const result=$('#xlResult'),go=document.querySelector('[data-xl="import"]');
    document.querySelector('[data-xl="template"]').addEventListener('click',()=>{const link=document.createElement('a');link.href=URL.createObjectURL(templateBlob());link.download='invoicey-import-template.xlsx';document.body.append(link);link.click();setTimeout(()=>{URL.revokeObjectURL(link.href);link.remove();},500);});
    $('#xlFile').addEventListener('change',async event=>{const file=event.target.files[0];if(!file)return;go.disabled=true;result.innerHTML='<div class="inline-note">Reading '+esc(file.name)+'…</div>';
      try{const book=/\.csv$/i.test(file.name)?{[$('#xlCsvSheet').value]:readCsv(await file.text())}:await readWorkbook(file);current=plan(book);go.disabled=Boolean(current.errors.length)||!current.steps.some(s=>s.kind!=='skip');
        result.innerHTML=(current.errors.length?'<div class="form-error">Fix these rows in the file and upload it again:<br>'+current.errors.slice(0,50).map(esc).join('<br>')+(current.errors.length>50?'<br>…and '+(current.errors.length-50)+' more':'')+'</div>':'')+table(['#','WHAT WILL HAPPEN'],current.steps.map((s,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(s.label)+'</td></tr>'),'Nothing to import.');}
      catch(error){result.innerHTML='<div class="form-error">'+esc(error.message)+'</div>';}});
    go.addEventListener('click',async()=>{if(!current||current.errors.length)return;go.disabled=true;const lines=[];const log=line=>{lines.push(line);result.innerHTML='<div class="inline-note">'+lines.slice(-30).map(esc).join('<br>')+'</div>';};
      try{const n=await save(current.steps,log);log('Finished. '+n+' records saved.');toast('Import finished.');}catch(error){log('Stopped: '+error.message+'. Rows above were saved. Fix the file and upload it again; saved rows will be updated or skipped, not copied.');toast(error.message,true);}
      try{await refresh();}catch{}});
  }
  globalThis.openExcelImport=open;
  const button='<button class="button" data-action="excel-import"><span class="plus">⇪</span> Import from Excel</button>';
  const addButton=original=>function(...args){return original.apply(this,args).replace('<div class="heading-actions">','<div class="heading-actions">'+button);};
  renderCustomers=addButton(renderCustomers);renderInventory=addButton(renderInventory);renderInvoices=addButton(renderInvoices);renderQuotations=addButton(renderQuotations);
  document.addEventListener('click',event=>{if(event.target.closest('[data-action="excel-import"]')){event.preventDefault();open();}});
})();

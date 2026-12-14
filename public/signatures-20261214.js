/* Company signatures, formatted text boxes and clean phone PDF pages. Loaded last. */
(function signaturesAndPages(){
  'use strict';
  const h=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const all=(selector,root=document)=>[...root.querySelectorAll(selector)];
  const saved=()=>arr('signatures');
  const usable=()=>saved().filter(item=>!item.archived);

  /* ---------- Formatted text ---------- */
  const TAGS=new Set(['p','div','br','strong','b','em','i','u','ul','ol','li','span']);
  const isMarkup=value=>/<(?:p|div|br|strong|b|em|i|u|ul|ol|li|span|font)\b[^>]*>/i.test(value);
  function clean(value){
    const source=new DOMParser().parseFromString(String(value||''),'text/html').body,root=document.createElement('div');
    const visit=(node,parent)=>{
      if(node.nodeType===3){parent.appendChild(document.createTextNode(node.nodeValue||''));return;}
      if(node.nodeType!==1)return;
      let tag=node.tagName.toLowerCase();if(tag==='font')tag='span';
      if(!TAGS.has(tag)){if(!['script','style'].includes(tag))node.childNodes.forEach(child=>visit(child,parent));return;}
      const el=document.createElement(tag),style=node.style;
      const keep=(name,pattern)=>{const v=String(style?.[name]||'');if(pattern.test(v))el.style[name]=v;};
      keep('fontSize',/^(?:\d{1,2}px|small|medium|large|x-large)$/);keep('textAlign',/^(?:left|center|right|justify)$/);
      keep('fontWeight',/^(?:normal|bold|600|700)$/);keep('fontStyle',/^(?:normal|italic)$/);keep('textDecoration',/^(?:none|underline)$/);
      keep('color',/^(?:#[0-9a-f]{3,8}|rgba?\([\d\s.,]+\)|[a-z]{1,20})$/i);keep('backgroundColor',/^(?:#[0-9a-f]{3,8}|rgba?\([\d\s.,]+\)|[a-z]{1,20})$/i);
      if(tag==='ol'&&/^[1AaIi]$/.test(node.getAttribute('type')||''))el.setAttribute('type',node.getAttribute('type'));
      parent.appendChild(el);node.childNodes.forEach(child=>visit(child,el));
    };
    source.childNodes.forEach(node=>visit(node,root));
    return root.innerHTML;
  }
  const toHtml=value=>{const raw=String(value||'');if(!isMarkup(raw))return h(raw.trim()).replace(/\r?\n/g,'<br>');const html=clean(raw),box=document.createElement('div');box.innerHTML=html;return box.textContent.trim()?html:'';};
  function toPlain(value){
    const raw=String(value||'');if(!isMarkup(raw))return raw;
    const box=new DOMParser().parseFromString(clean(raw).replace(/<br\s*\/?>/gi,'\n').replace(/<li[^>]*>/gi,'• ').replace(/<\/(?:p|div|li)>/gi,'\n'),'text/html');
    return (box.body.textContent||'').replace(/\n{3,}/g,'\n\n').trim();
  }
  globalThis.docText=toHtml;
  globalThis.docPlain=toPlain;

  // Unformatted text is stored as plain text, so old records, search and exports stay as they were.
  function editorValue(surface){
    const html=clean(surface.innerHTML);
    if(!surface.textContent.trim())return '';
    if(/<(?:strong|b|em|i|u|ul|ol|span)\b|style=/i.test(html))return html;
    const lines=[];let line='';
    const walk=node=>node.childNodes.forEach(child=>{
      if(child.nodeType===3){line+=child.nodeValue;return;}
      if(child.tagName==='BR'){lines.push(line);line='';return;}
      const block=child.tagName==='DIV'||child.tagName==='P';
      if(block&&line){lines.push(line);line='';}
      walk(child);
      if(block&&line){lines.push(line);line='';}
    });
    walk(surface);if(line)lines.push(line);
    return lines.join('\n').replace(/ /g,' ').trimEnd();
  }
  const TOOLS=[['bold','<b>B</b>','Bold'],['italic','<i>I</i>','Italic'],['underline','<u>U</u>','Underline'],['insertUnorderedList','• List','Bullet list'],['insertOrderedList','1. List','Numbered list']];
  const nativeValue=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value');
  function enhanceTextarea(area){
    if(area.dataset.richBox)return;area.dataset.richBox='1';
    const box=document.createElement('div');box.className='rich-editor sign-rich';
    const line=!!area.closest('.line-row');if(line)box.classList.add('line-rich');
    const label=area.getAttribute('aria-label')||area.closest('.form-field')?.querySelector('label')?.childNodes[0]?.textContent?.trim()||'Text';
    // Item boxes use their own small toolbar, without the large extra tools.
    box.innerHTML='<div class="'+(line?'line-toolbar':'rich-toolbar')+'" role="toolbar">'+TOOLS.map(([command,face,title])=>'<button type="button" class="rich-tool" data-rich-command="'+command+'" title="'+title+'" aria-label="'+title+'">'+face+'</button>').join('')+'</div><div class="rich-editor-surface" contenteditable="true" role="textbox" aria-multiline="true"></div>';
    const surface=box.querySelector('.rich-editor-surface');surface.setAttribute('aria-label',label);surface.dataset.placeholder=area.placeholder||'';
    // Keep the buttons working on this box, not on the last one that was typed in.
    box.firstChild.addEventListener('mousedown',event=>{event.preventDefault();if(!surface.contains(getSelection()?.anchorNode))surface.focus();});
    box.firstChild.addEventListener('click',()=>{if(document.activeElement!==surface)surface.focus();},true);
    const show=value=>{surface.innerHTML=toHtml(value);};
    show(nativeValue.get.call(area));
    Object.defineProperty(area,'value',{configurable:true,get(){return nativeValue.get.call(area);},set(value){nativeValue.set.call(area,value);show(value);}});
    surface.addEventListener('input',()=>{nativeValue.set.call(area,editorValue(surface));area.dataset.overridden='true';area.dispatchEvent(new Event('input',{bubbles:true}));});
    surface.addEventListener('paste',event=>{event.preventDefault();document.execCommand('insertText',false,event.clipboardData?.getData('text/plain')||'');});
    area.hidden=true;area.style.display='none';area.after(box);
  }
  function enhanceForms(){
    const root=document.getElementById('modalRoot');if(!root)return;
    const terms=root.querySelector('textarea#f-terms');
    all('textarea#f-terms, textarea#termsConditions',root).forEach(enhanceTextarea);
    if(terms)all('textarea#f-notes',root).forEach(enhanceTextarea);
    all('.line-row textarea.product-description, .line-row textarea.line-service-description',root).forEach(enhanceTextarea);
    all('textarea#f-description',root).filter(area=>/service description/i.test(area.closest('.form-field')?.querySelector('label')?.textContent||'')).forEach(enhanceTextarea);
  }
  new MutationObserver(enhanceForms).observe(document.getElementById('modalRoot')||document.body,{childList:true,subtree:true});

  /* ---------- Choosing a signature on a document ---------- */
  function addPicker(existing){
    const form=document.getElementById('modalForm'),terms=form?.querySelector('#f-terms');
    if(!terms||form.querySelector('#f-signatureId'))return;
    const chosen=existing?existing.signature_id||'':usable()[0]?.id||'';
    const options=saved().filter(item=>!item.archived||item.id===chosen);
    const field=document.createElement('div');field.className='form-field full';
    field.innerHTML='<label for="f-signatureId">Signature</label><select id="f-signatureId" name="signatureId"><option value="">None</option>'+options.map(item=>'<option value="'+h(item.id)+'"'+(item.id===chosen?' selected':'')+'>'+h(item.name+' · '+item.designation+(item.archived?' (removed)':''))+'</option>').join('')+'</select>'+(options.length?'':'<span class="helper-caption">Add signatures in Settings, then choose one here.</span>');
    (terms.closest('.form-field')||terms).after(field);
  }
  const baseInvoiceForm=openInvoiceForm;
  openInvoiceForm=function(customerId='',invoiceId=''){baseInvoiceForm(customerId,invoiceId);addPicker(invoiceId?byId(arr('invoices'),invoiceId):null);};
  const baseQuoteForm=openQuoteForm;
  openQuoteForm=function(...args){baseQuoteForm(...args);addPicker(args[0]?byId(arr('quotations'),args[0]):null);};

  /* ---------- Service code, filled in while the title is typed ---------- */
  // Codes: letters from the name, then the next number after the earlier records with those letters.
  // Solar Panel Installation -> SPI-001, the next one with the same letters -> SPI-002.
  function codeLetters(title){const words=String(title||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toUpperCase().split(/[^A-Z0-9]+/).filter(word=>/^[A-Z]/.test(word));if(!words.length)return 'SRV';return words.length===1?words[0].slice(0,3):words.slice(0,4).map(word=>word[0]).join('');}
  function nextServiceCode(title,services){
    const taken=new Set(services.map(row=>String(row.code||'').trim().toUpperCase()));
    const numbered=services.map(row=>{const match=String(row.code||'').trim().match(/^(.*?)([-_/. ]?)(\d+)$/);return match&&match[1].length<=6&&{prefix:match[1].toUpperCase(),gap:match[2],digits:match[3],row};}).filter(Boolean).sort((a,b)=>String(a.row.created_at||'').localeCompare(String(b.row.created_at||''))||Number(a.digits)-Number(b.digits));
    const last=numbered[numbered.length-1];
    const fromName=item=>item.prefix.length>0&&codeLetters(item.row.title).startsWith(item.prefix);
    // A company's own fixed start (SRV-001, SRV-002) is kept once at least two records use it.
    const house=last&&!fromName(last)&&numbered.filter(item=>item.prefix===last.prefix&&!fromName(item)).length>1;
    const prefix=house?last.prefix:codeLetters(title),same=numbered.filter(item=>item.prefix===prefix);
    const style=same[same.length-1]||last,gap=style?style.gap:'-',width=style?style.digits.length:3;
    let number=same.reduce((max,item)=>Math.max(max,Number(item.digits)),0),code;
    do{number++;code=prefix+gap+String(number).padStart(width,'0');}while(taken.has(code.toUpperCase()));
    return code;
  }
  globalThis.nextServiceCode=nextServiceCode; // the product form uses the same rule
  // Say that nothing needs to be typed in the service code box.
  new MutationObserver(()=>{const box=document.querySelector('#modalRoot #f-code');if(box&&document.querySelector('#modalRoot #f-title')&&!box.placeholder)box.placeholder='Made automatically';}).observe(document.getElementById('modalRoot')||document.body,{childList:true,subtree:true});
  // Catalog form: keep filling the code until someone types their own.
  document.addEventListener('input',event=>{
    const form=event.target.closest?.('#modalForm'),codeBox=form?.querySelector('#f-code');
    if(!codeBox||!form.querySelector('#f-title'))return;
    if(event.target===codeBox){codeBox.dataset.typed=codeBox.value?'1':'';return;}
    if(event.target.id!=='f-title'||codeBox.dataset.typed||(codeBox.value&&!codeBox.dataset.auto))return;
    codeBox.dataset.auto='1';codeBox.value=event.target.value.trim()?nextServiceCode(event.target.value,arr('services')):'';
  });
  // Quotation or invoice line: show the code a new service title will get.
  function showLineCode(input){
    const row=input.closest('.line-row');if(!row)return;
    let note=row.querySelector('.line-code-note');
    if(!note){note=document.createElement('span');note.className='line-code-note';input.after(note);}
    const title=input.value.trim(),known=arr('services').find(item=>String(item.title||'').trim().toLowerCase()===title.toLowerCase());
    const keeps=row.querySelector('.line-save-service')?.checked!==false;
    note.textContent=!title?'':known?.code?'Service code: '+known.code:keeps?'Service code: '+nextServiceCode(title,arr('services'))+' (automatic)':'';
  }
  ['input','change'].forEach(type=>document.addEventListener(type,event=>{if(event.target.matches?.('.line-service-title'))showLineCode(event.target);}));

  /* ---------- Product photo: shrunk to a very small file before saving ---------- */
  function smallPhoto(file){
    return new Promise((resolve,reject)=>{
      if(!/^image\/(png|jpeg|webp)$/.test(file.type))return reject(new Error('Choose a JPG, PNG or WebP photo.'));
      if(file.size>25*1024*1024)return reject(new Error('That photo is too large. Choose one under 25 MB.'));
      const url=URL.createObjectURL(file),img=new Image();
      img.onload=()=>{
        const canvas=document.createElement('canvas');let side=180,quality=0.72,data='';
        do{
          const scale=Math.min(1,side/img.width,side/img.height);canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
          const paint=canvas.getContext('2d');paint.fillStyle='#fff';paint.fillRect(0,0,canvas.width,canvas.height);paint.imageSmoothingQuality='high';paint.drawImage(img,0,0,canvas.width,canvas.height);
          data=canvas.toDataURL('image/jpeg',quality);if(quality>0.5)quality-=0.1;else side-=20;
        }while(data.length>14000&&side>60);
        URL.revokeObjectURL(url);resolve(data);
      };
      img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('That photo could not be read.'));};
      img.src=url;
    });
  }
  const baseEntityForm=openEntityForm;
  openEntityForm=function(type,id=''){
    baseEntityForm(type,id);
    const form=document.getElementById('modalForm'),first=form?.querySelector('#f-name')?.closest('.form-field');
    if(type!=='product'||!first||form.querySelector('#productPhotoFile'))return;
    const current=id?byId(arr('products'),id)?.photo||'':'';
    const field=document.createElement('div');field.className='form-field full';
    field.innerHTML='<label for="productPhotoFile">Product photo <span class="field-hint">Optional · shown small on quotations and invoices</span></label><input id="productPhotoFile" type="file" accept="image/png,image/jpeg,image/webp"><input type="hidden" name="photo"><div class="photo-row"><img class="photo-preview" alt="Product photo" hidden><span class="helper-caption photo-size"></span><button type="button" class="button small danger-action photo-remove" hidden>Remove photo</button></div>';
    first.after(field);
    const value=field.querySelector('[name="photo"]'),preview=field.querySelector('.photo-preview'),size=field.querySelector('.photo-size'),remove=field.querySelector('.photo-remove'),picker=field.querySelector('#productPhotoFile');
    const show=data=>{value.value=data;preview.hidden=remove.hidden=!data;if(data)preview.src=data;size.textContent=data?'Saved size: '+Math.max(1,Math.round(data.length*0.75/1024))+' KB':'';};
    show(current);
    remove.addEventListener('click',()=>{picker.value='';show('');});
    const submit=form.querySelector('[type="submit"]');
    picker.addEventListener('change',()=>{
      const file=picker.files?.[0];if(!file)return;
      if(submit)submit.disabled=true; // wait until the photo is ready
      smallPhoto(file).then(show).catch(error=>toast(error.message,true)).finally(()=>{if(submit)submit.disabled=false;});
    });
  };

  /* ---------- Signature on the printed page ---------- */
  function signatureBlock(doc){
    const item=saved().find(row=>row.id===doc?.signature_id);if(!item)return '';
    const profile=company(doc.company_id);
    return '<section class="doc-signature"><img src="'+h(item.image)+'" alt="Signature of '+h(item.name)+'"><div class="doc-signature-line"></div><strong>'+h(item.name)+'</strong><span>'+h(item.designation)+'</span>'+(profile?.name?'<span>'+h(profile.name)+'</span>':'')+(profile?.tax_number?'<span>Company reg. no. '+h(profile.tax_number)+'</span>':'')+'</section>';
  }
  const signed=(markup,doc)=>{const block=signatureBlock(doc);return block?markup.replace('</main>',()=>block+'</main>'):markup;};
  const baseInvoiceMarkup=invoicePrintMarkup;
  invoicePrintMarkup=function(inv){return signed(baseInvoiceMarkup(inv),inv);};
  const baseQuoteMarkup=quotePrintMarkup;
  quotePrintMarkup=function(quote){return signed(baseQuoteMarkup(quote),quote);};

  /* ---------- Settings ---------- */
  const baseSettings=renderSettings;
  renderSettings=function(){
    const rows=usable().map(item=>'<div class="sign-row"><img src="'+h(item.image)+'" alt=""><div><strong>'+h(item.name)+'</strong><span>'+h(item.designation)+'</span></div><button type="button" class="button small danger-action" data-sign-remove="'+h(item.id)+'">Remove</button></div>').join('');
    const base=baseSettings(),found=base.indexOf('<section class="settings-panel personal-profile-panel'),at=found<0?base.length:found;
    const panel='<section class="settings-panel sign-panel"><div class="settings-section-heading"><div><h2>Signatures</h2><p>Directors or engineers who sign quotations and invoices. The company registration number comes from the company profile.</p></div><button type="button" class="button primary" data-sign-add>Add signature</button></div>'+(rows||'<div class="empty-row">No signatures yet. Documents print without one.</div>')+'</section>';
    return base.slice(0,at)+panel+base.slice(at);
  };
  function shrink(file){
    return new Promise((resolve,reject)=>{
      if(!/^image\/(png|jpeg|webp)$/.test(file.type))return reject(new Error('Choose a PNG, JPG or WebP picture.'));
      if(file.size>8*1024*1024)return reject(new Error('That picture is too large. Choose one under 8 MB.'));
      const url=URL.createObjectURL(file),img=new Image();
      img.onload=()=>{
        let scale=Math.min(1,600/img.width,240/img.height),data='';
        const canvas=document.createElement('canvas');
        do{canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);data=canvas.toDataURL('image/png');scale*=0.8;}while(data.length>390000&&canvas.width>80);
        URL.revokeObjectURL(url);resolve(data);
      };
      img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('That picture could not be read.'));};
      img.src=url;
    });
  }
  function openAdd(){
    let image='',reading=null;
    const markup='<div class="form-grid">'+field('Name','name','text','',true,'full')+'<div class="form-field full"><label for="f-designation">Designation <span class="required">*</span></label><input id="f-designation" name="designation" list="signRoles" required maxlength="120" placeholder="Director, Engineer…"><datalist id="signRoles"><option value="Director"><option value="Managing Director"><option value="Engineer"><option value="Manager"></datalist></div><div class="form-field full"><label for="signFile">Signature picture <span class="required">*</span></label><input id="signFile" type="file" accept="image/png,image/jpeg,image/webp"><span class="helper-caption">Best: a PNG with a clear background, about 600 × 200. Larger pictures are made smaller automatically.</span><img id="signPreview" class="sign-preview" alt="" hidden></div></div>';
    showForm('Add signature','This person can then be chosen on quotations and invoices.',markup,async form=>{await reading;if(!image)throw new Error('Choose a signature picture.');return api('/api/signatures','POST',{name:form.name,designation:form.designation,image});},{submit:'Save signature'});
    document.getElementById('signFile')?.addEventListener('change',event=>{
      const file=event.target.files?.[0];if(!file)return;image='';
      reading=shrink(file).then(data=>{image=data;const preview=document.getElementById('signPreview');if(preview){preview.src=data;preview.hidden=false;}}).catch(error=>toast(error.message,true));
    });
  }
  document.addEventListener('click',async event=>{
    if(event.target.closest('[data-sign-add]')){openAdd();return;}
    const remove=event.target.closest('[data-sign-remove]');if(!remove)return;
    if(!confirm('Remove this signature? Documents already signed keep it.'))return;
    try{await api('/api/signatures/'+encodeURIComponent(remove.dataset.signRemove),'DELETE',{});toast('Signature removed.');await refresh();}catch(error){toast(error.message,true);}
  });

  /* ---------- Phone PDF: move blocks and lines so no page cuts through them ----------
     The Android app photographs the whole document and slices it at a fixed height.
     We lay the document out exactly as it will be photographed and push anything that
     would be sliced down to the next page. */
  const BLOCKS='.doc-company-header,.doc-recipient-row,.doc-items-table tr,.doc-totals,.doc-bank-block,.doc-signature,.doc-terms,.doc-notes,.doc-receipt-summary,.doc-reference-pair,.doc-print-footer';
  const PAGE_RATIO=(842-84)/(595-85); // same numbers as PdfExport.java
  function lineRects(doc){
    const found=[],walker=document.createTreeWalker(doc,NodeFilter.SHOW_TEXT),range=document.createRange();
    for(let node=walker.nextNode();node;node=walker.nextNode()){
      if(!node.nodeValue.trim())continue;
      range.selectNodeContents(node);
      for(const rect of range.getClientRects())if(rect.height)found.push({node,top:rect.top,bottom:rect.bottom,left:rect.left});
    }
    return found;
  }
  function spacer(height){const el=document.createElement('span');el.className='doc-page-gap';el.style.cssText='display:block;height:'+height+'px';return el;}
  function pushBlock(block,height){
    if(block.tagName==='TR'){const row=document.createElement('tr');row.className='doc-page-gap';row.innerHTML='<td colspan="'+(block.closest('table').tHead?.rows[0].cells.length||block.cells.length)+'" style="height:'+height+'px;padding:0;border:0;background:#fff"></td>';block.before(row);}
    else block.before(spacer(height));
  }
  // Split a text node where the given line starts and put the gap there.
  function pushLine(line,height){
    const range=document.createRange(),node=line.node;let low=0,high=node.length-1;
    while(low<high){const mid=(low+high)>>1;range.setStart(node,mid);range.setEnd(node,mid+1);const rect=range.getBoundingClientRect();if(rect.bottom<=line.top+1)low=mid+1;else high=mid;}
    if(low===0){node.parentNode.insertBefore(spacer(height),node);return;}
    const rest=node.splitText(low);rest.parentNode.insertBefore(spacer(height),rest);
  }
  function breakPages(doc,pageHeight){
    const top=()=>doc.getBoundingClientRect().top;
    for(let page=1;page<60;page++){
      const edge=page*pageHeight;
      if(doc.getBoundingClientRect().height<=edge+1)break;
      for(let attempt=0;attempt<6;attempt++){
        const crosses=(a,b)=>a-top()<edge-0.5&&b-top()>edge+0.5;
        const blocks=all(BLOCKS,doc).filter(el=>{if(el.classList.contains('doc-page-gap'))return false;const r=el.getBoundingClientRect();return crosses(r.top,r.bottom)&&r.height<=pageHeight*0.6;});
        const item=all('tr.doc-item-main',doc).find(row=>{
          const a=row.getBoundingClientRect(),b=row.nextElementSibling.getBoundingClientRect();
          // move the whole item if it fits on a page, or if only its first lines would be left behind
          return crosses(a.top,b.bottom)&&(b.bottom-a.top<=pageHeight*0.6||edge-(a.top-top())<a.height+45);
        });
        if(item){pushBlock(item,edge-(item.getBoundingClientRect().top-top())+1);continue;}
        if(blocks.length){const first=blocks[0];pushBlock(first,edge-(first.getBoundingClientRect().top-top())+1);continue;}
        const lines=lineRects(doc).filter(line=>crosses(line.top,line.bottom)).sort((a,b)=>a.top-b.top||a.left-b.left);
        if(!lines.length)break;
        pushLine(lines[0],edge-(lines[0].top-top())+1);
      }
    }
  }
  function preparePhonePages(article){
    all('.doc-page-gap',article).forEach(el=>el.remove());article.normalize();
    const wrapper=article.closest('.print-wrap')||article;
    const host=document.createElement('div');host.id='androidPdfExportHost';host.className='android-pdf-export-host';
    const marker=document.createComment('pdf');wrapper.before(marker);host.appendChild(wrapper);document.body.appendChild(host);
    const roots=[document.documentElement,document.body];roots.forEach(el=>el.classList.add('android-pdf-export'));
    try{
      article.style.display='block';article.style.minHeight='';
      const width=Math.max(article.getBoundingClientRect().width,document.documentElement.scrollWidth);
      breakPages(article,width*PAGE_RATIO);
    }finally{
      article.style.display='';roots.forEach(el=>el.classList.remove('android-pdf-export'));
      marker.replaceWith(wrapper);host.remove();
    }
  }
  const baseReady=documentReady;
  documentReady=async function(){
    await baseReady();
    const article=document.querySelector('#modalRoot .pdf-document');
    // Long descriptions and terms start where there is room and continue on the next page.
    if(article)all('.doc-notes,.doc-terms',article).forEach(el=>el.classList.toggle('doc-flow',el.getBoundingClientRect().height>260));
    if(article)all('tbody.doc-item',article).forEach(el=>el.classList.toggle('doc-flow',el.getBoundingClientRect().height>420));
    if(!document.documentElement.classList.contains('invoicey-android'))return;
    if(article)try{preparePhonePages(article);}catch(error){console.error('Page break preparation failed',error);}
  };
})();

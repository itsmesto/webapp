/* Reliable Word-style quotation formatting for touch and desktop input. */
(function richEditorFixes(){
  const sizeMap={
    '12px':'1', '14px':'2', '16px':'3', '18px':'4', '22px':'5', '28px':'6', '36px':'7'
  };
  let activeEditor=null;
  let savedRange=null;

  function insideEditor(node, editor){
    return !!editor && !!node && (node===editor || editor.contains(node));
  }
  function rememberSelection(){
    const selection=window.getSelection();
    if(!activeEditor || !selection || !selection.rangeCount) return;
    const range=selection.getRangeAt(0);
    if(insideEditor(range.commonAncestorContainer,activeEditor)) savedRange=range.cloneRange();
  }
  function restoreSelection(editor){
    if(!savedRange || !insideEditor(savedRange.commonAncestorContainer,editor)) return;
    const selection=window.getSelection();
    selection.removeAllRanges();
    selection.addRange(savedRange);
  }
  function currentEditor(){
    if(activeEditor && document.contains(activeEditor)) return activeEditor;
    return document.querySelector('.rich-editor-surface');
  }
  function safeColor(value){
    const color=String(value||'').trim().toLowerCase();
    return /^(?:#[0-9a-f]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|[a-z]{1,20})$/i.test(color)?color:'';
  }
  function safeMarkup(value){
    const source=document.createElement('div');source.innerHTML=String(value||'');
    const root=document.createElement('div');
    const copy=(node,parent)=>{
      if(node.nodeType===Node.TEXT_NODE){parent.appendChild(document.createTextNode(node.nodeValue||''));return;}
      if(node.nodeType!==Node.ELEMENT_NODE)return;
      let tag=String(node.tagName||'').toLowerCase();
      if(tag==='font')tag='span';
      if(!['p','div','br','strong','b','em','i','u','ul','ol','li','span'].includes(tag)){
        [...node.childNodes].forEach(child=>copy(child,parent));return;
      }
      const el=document.createElement(tag);
      const style=node.style||{};
      const addStyle=(name,value,valid)=>{if(valid(value))el.style[name]=String(value).trim();};
      addStyle('fontSize',style.fontSize,v=>/^(?:[1-7](?:px|pt)|small|medium|large|x-large|xx-large)$/.test(String(v).toLowerCase()));
      addStyle('textAlign',style.textAlign,v=>/^(?:left|center|right|justify)$/.test(String(v).toLowerCase()));
      addStyle('fontWeight',style.fontWeight,v=>/^(?:normal|bold|600|700)$/.test(String(v).toLowerCase()));
      addStyle('fontStyle',style.fontStyle,v=>/^(?:normal|italic)$/.test(String(v).toLowerCase()));
      addStyle('textDecoration',style.textDecoration,v=>/^(?:none|underline)$/.test(String(v).toLowerCase()));
      addStyle('color',style.color,safeColor);
      addStyle('backgroundColor',style.backgroundColor,safeColor);
      if(node.tagName.toLowerCase()==='font'){
        const size=String(node.getAttribute('size')||'');
        const color=safeColor(node.getAttribute('color'));
        el.style.fontSize=({1:'12px',2:'14px',3:'16px',4:'18px',5:'22px',6:'28px',7:'36px'})[size]||el.style.fontSize||'16px';
        if(color)el.style.color=color;
      }
      if(tag==='ol'){
        const type=String(node.getAttribute('type')||'1').toUpperCase();
        if(['1','A','a','I','i'].includes(type))el.setAttribute('type',type);
      }
      parent.appendChild(el);[...node.childNodes].forEach(child=>copy(child,el));
    };
    [...source.childNodes].forEach(node=>copy(node,root));
    return root.innerHTML.replace(/(?:\r\n|\r|\n)/g,'<br>').trim();
  }
  function sync(editor){
    const box=editor?.closest('.rich-editor');
    const hidden=box?.querySelector('input[type="hidden"][name="'+CSS.escape(box.dataset.richEditor||'')+'"]');
    if(hidden)hidden.value=safeMarkup(editor.innerHTML);
  }
  function apply(command,value=''){
    const editor=currentEditor();if(!editor)return;
    editor.focus();restoreSelection(editor);
    try{document.execCommand('styleWithCSS',false,command==='foreColor'||command==='hiliteColor');}catch{}
    document.execCommand(command,false,value||null);
    if(command==='insertAlphaList'){
      const selection=window.getSelection(),node=selection?.anchorNode;
      const list=node?.nodeType===Node.ELEMENT_NODE?node.closest('ol'):node?.parentElement?.closest('ol');
      if(list)list.setAttribute('type','A');
    }
    sync(editor);rememberSelection();editor.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function applyFontSize(value,select){
    const editor=currentEditor();if(!editor||!value)return;
    editor.focus();restoreSelection(editor);
    const px=String(value);
    try{document.execCommand('styleWithCSS',false,false);}catch{}
    document.execCommand('fontSize',false,sizeMap[px]||'3');
    editor.querySelectorAll('font[size]').forEach(font=>{
      const mapped={'1':'12px','2':'14px','3':'16px','4':'18px','5':'22px','6':'28px','7':'36px'}[String(font.getAttribute('size'))];
      if(!mapped)return;
      const span=document.createElement('span');span.style.fontSize=mapped;
      [...font.attributes].forEach(attribute=>{if(attribute.name!=='size'&&attribute.name!=='style')span.setAttribute(attribute.name,attribute.value);});
      if(font.style.color)span.style.color=font.style.color;
      span.innerHTML=font.innerHTML;font.replaceWith(span);
    });
    sync(editor);rememberSelection();editor.dispatchEvent(new Event('input',{bubbles:true}));
    if(select){select.value=px;select.setAttribute('data-selected-size',px);}
  }
  function button(label,command,title){
    const b=document.createElement('button');b.type='button';b.className='rich-tool rich-tool-added';b.dataset.richCommand=command;b.title=title;b.setAttribute('aria-label',title);b.textContent=label;return b;
  }
  function enhance(toolbar){
    if(!toolbar || toolbar.dataset.richEnhancements==='1')return;
    toolbar.dataset.richEnhancements='1';
    toolbar.querySelectorAll('[data-rich-command="justifyLeft"],[data-rich-command="justifyCenter"],[data-rich-command="justifyRight"]').forEach((b,i)=>{if(!b.querySelector('.rich-tool-text'))b.textContent=['L','C','R'][i];b.setAttribute('aria-label',['Align left','Align center','Align right'][i]);});
    const ordered=toolbar.querySelector('[data-rich-command="insertOrderedList"]');
    if(ordered)ordered.after(button('A. List','insertAlphaList','Alphabetic list'));
    const divider=document.createElement('span');divider.className='rich-toolbar-divider';toolbar.appendChild(divider);
    const textColor=document.createElement('label');textColor.className='rich-color-control';textColor.title='Text color';textColor.innerHTML='<span aria-hidden="true">A</span><input class="rich-color-input" data-rich-color-command="foreColor" type="color" value="#17242b" aria-label="Text color">';toolbar.appendChild(textColor);
    const highlight=document.createElement('label');highlight.className='rich-color-control rich-highlight-control';highlight.title='Highlight color';highlight.innerHTML='<span aria-hidden="true">H</span><input class="rich-color-input" data-rich-color-command="hiliteColor" type="color" value="#fff19a" aria-label="Highlight color">';toolbar.appendChild(highlight);
    toolbar.appendChild(button('Clear','removeFormat','Clear formatting'));
    const center=toolbar.querySelector('[data-rich-command="justifyCenter"]');
    const right=toolbar.querySelector('[data-rich-command="justifyRight"]');
    if(right)right.after(button('J','justifyFull','Justify text'));
  }
  function scan(root=document){
    root.querySelectorAll?.('.rich-toolbar').forEach(enhance);
  }
  document.addEventListener('focusin',event=>{if(event.target.matches?.('.rich-editor-surface')){activeEditor=event.target;rememberSelection();}});
  document.addEventListener('keyup',rememberSelection);
  document.addEventListener('mouseup',rememberSelection);
  document.addEventListener('selectionchange',rememberSelection);
  document.addEventListener('mousedown',event=>{if(event.target.closest?.('.rich-toolbar'))rememberSelection();},true);
  document.addEventListener('pointerdown',event=>{if(event.target.closest?.('.rich-toolbar'))rememberSelection();},true);
  document.addEventListener('touchstart',event=>{if(event.target.closest?.('.rich-toolbar'))rememberSelection();},{capture:true,passive:true});
  document.addEventListener('click',event=>{
    const command=event.target.closest?.('[data-rich-command]');
    if(command){event.preventDefault();event.stopImmediatePropagation();apply(command.dataset.richCommand);return;}
    const color=event.target.closest?.('[data-rich-color-command]');
    if(color){rememberSelection();return;}
  },true);
  document.addEventListener('change',event=>{
    const size=event.target.closest?.('.rich-font-size');
    if(size){event.preventDefault();event.stopImmediatePropagation();if(size.value)applyFontSize(size.value,size);return;}
    const color=event.target.closest?.('[data-rich-color-command]');
    if(color){event.preventDefault();event.stopImmediatePropagation();const value=safeColor(color.value);if(value)apply(color.dataset.richColorCommand,value);return;}
  },true);
  document.addEventListener('submit',event=>{event.target.querySelectorAll?.('.rich-editor-surface').forEach(sync);},true);
  scan();
  new MutationObserver(mutations=>mutations.forEach(m=>m.addedNodes.forEach(node=>{if(node.nodeType===Node.ELEMENT_NODE)scan(node);}))).observe(document.body,{childList:true,subtree:true});
})();

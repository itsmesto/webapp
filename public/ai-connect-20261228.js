/* Connect AI (2026-12-28): the panel in Company Settings where a person links their own Claude or ChatGPT,
   and links such as /?open=invoice:<id> that an AI app gives after it saves a document. */
(function aiConnect(){
  'use strict';
  const h=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sinhala=()=>{try{return localStorage.getItem('invoicey.language.preview')==='si';}catch(_){return false;}};
  const EN={title:'Connect AI',intro:'Use your own Claude, ChatGPT or Gemini to make invoices, quotations and more, by typing or speaking.',
    example:'“Make an invoice for Kamal, 2 solar panels, 10% discount.”',address:'Connector address',copy:'Copy',copied:'Address copied.',copyFail:'Select the address and copy it.',
    claude:'Claude',claudeSteps:['Open Claude on the web or computer and go to Plugins.','Press Add, choose the custom connector and paste the address.','Press Connect, sign in with your own itsme invoicey account and press Allow.'],claudeNote:'Works on every Claude plan. The free plan allows one custom connector. Add it on the web or computer first; then it also works on your phone and by voice.',
    gpt:'ChatGPT',gptSteps:['An administrator of a Business, Enterprise or Edu workspace opens ChatGPT on the web and turns on developer mode.','Create a new app and paste the address.','Connect, sign in here and press Allow.'],gptNote:'Free, Go, Plus and Pro accounts cannot add it yet. ChatGPT must first approve itsme invoicey.',
    gem:'Gemini',gemSteps:['On a computer, open Antigravity, Google’s own Gemini app (antigravity.google).','Open Plugins, then Installed, then MCP Servers, and open the config file. Add the text below and save it.','Quit Antigravity fully and open it again. Closing the window is not enough: right-click its icon near the clock and choose Quit.','Go back to MCP Servers and press Authenticate next to invoicey. Sign in with your own itsme invoicey account and press Allow.','Copy the code that Google shows, paste it in Antigravity and press Submit.'],gemNote:'The Gemini website and phone app can add itsme invoicey only in the United States for now.',
    safe:'The AI saves what you ask for straight away, including payments. It asks for your yes only before deleting. It never sees your password and cannot change bank details, staff users or backups.',
    ask:'What you can ask',asks:['“Make a quotation for Kamal, 2 solar panels, 10% discount.”','“Change quotation QUO-00012: make it 3 panels.”','“Turn quotation QUO-00012 into a proforma invoice and use my Half advance terms.”','“Turn quotation QUO-00012 into an invoice.”','“Record a payment of 25,000 for invoice INV-00007.”','“Add a customer” or “Add an expense of 1,500 for transport.”','“Who still owes me money?” or “What did I sell this month?”'],
    phone:'Use it on your phone',phoneSteps:['Connect once on the web or a computer, as shown above.','Open the Claude app on your phone and sign in to the same Claude account.','Start a new chat, press the microphone and say what you want.'],phoneNote:'To stop Claude asking for permission each time, open the connector in Claude, then Permissions, and allow its tools. Keep “Delete a record” on ask first.',
    other:'Other AI tools on your computer',otherSteps:['Use a tool that can add a remote MCP connector (Streamable HTTP) with sign-in, such as Claude Code.','Add a new connector and paste the address. No key or password is needed in the tool.','Your browser opens. Sign in with your own itsme invoicey account and press Allow.'],otherNote:'AI websites other than Claude, ChatGPT and Gemini cannot connect yet.',
    list:'Connected apps',none:'No app is connected yet.',full:'Full access',basic:'See and create only',used:'Last used',off:'Disconnect',sure:'Disconnect this app? It can no longer open your records.',done:'App disconnected.',loading:'Loading…',fail:'The connected apps could not be loaded.'};
  const SI={title:'AI සම්බන්ධ කරන්න',intro:'ඔබේම Claude, ChatGPT හෝ Gemini භාවිතයෙන්, ටයිප් කර හෝ කතා කර ඉන්වොයිසි සහ මිල ගණන් සාදන්න.',
    example:'“කමල්ට ඉන්වොයිසියක් හදන්න, සෝලර් පැනල් 2ක්, 10%ක වට්ටමක්.”',address:'සම්බන්ධක ලිපිනය',copy:'පිටපත් කරන්න',copied:'ලිපිනය පිටපත් කළා.',copyFail:'ලිපිනය තෝරා පිටපත් කරන්න.',
    claude:'Claude',claudeSteps:['වෙබ් හෝ පරිගණකයෙන් Claude විවෘත කර Plugins වෙත යන්න.','Add ඔබා, custom connector තෝරා, ලිපිනය අලවන්න.','Connect ඔබා, ඔබේම itsme invoicey ගිණුමෙන් පිවිස, Allow ඔබන්න.'],claudeNote:'සියලුම Claude සැලසුම්වල ක්‍රියා කරයි. නොමිලේ සැලසුමට එක් සම්බන්ධකයක් දැමිය හැක. මුලින්ම වෙබ් හෝ පරිගණකයෙන් එක් කරන්න; ඉන්පසු දුරකථනයෙන් සහ හඬින්ද භාවිත කළ හැක.',
    gpt:'ChatGPT',gptSteps:['Business, Enterprise හෝ Edu workspace එකක පරිපාලකයෙක් වෙබ් එකෙන් ChatGPT විවෘත කර developer mode සක්‍රිය කරන්න.','නව app එකක් සාදා ලිපිනය අලවන්න.','සම්බන්ධ කර, මෙහි පිවිස, Allow ඔබන්න.'],gptNote:'Free, Go, Plus සහ Pro ගිණුම්වලට තවම එක් කළ නොහැක. පළමුව ChatGPT විසින් itsme invoicey අනුමත කළ යුතුයි.',
    gem:'Gemini',gemSteps:['පරිගණකයේ Antigravity විවෘත කරන්න. එය Google හි Gemini යෙදුමයි (antigravity.google).','Plugins, Installed, MCP Servers වෙත ගොස් config ගොනුව විවෘත කරන්න. පහත පෙළ එක් කර සුරකින්න.','Antigravity සම්පූර්ණයෙන්ම වසා නැවත විවෘත කරන්න. කවුළුව වැසීම පමණක් ප්‍රමාණවත් නොවේ: ඔරලෝසුව අසල ඇති එහි අයිකනය මත right-click කර Quit තෝරන්න.','නැවත MCP Servers වෙත ගොස් invoicey අසල Authenticate ඔබන්න. ඔබේම itsme invoicey ගිණුමෙන් පිවිස, Allow ඔබන්න.','Google පෙන්වන කේතය පිටපත් කර, Antigravity හි අලවා, Submit ඔබන්න.'],gemNote:'Gemini වෙබ් අඩවියට සහ දුරකථන යෙදුමට itsme invoicey එක් කළ හැක්කේ දැනට ඇමරිකා එක්සත් ජනපදයේදී පමණයි.',
    safe:'ඔබ ඉල්ලන දේ, ගෙවීම් ද ඇතුළුව, AI එය වහාම සුරකියි. මැකීමට පෙර පමණක් ඔබේ අවසරය අසයි. එය ඔබේ මුරපදය නොදකින අතර බැංකු විස්තර, සේවක ගිණුම් හෝ උපස්ථ වෙනස් කළ නොහැක.',
    ask:'ඔබට ඉල්ලිය හැකි දේ',asks:['“කමල්ට මිල ගණනක් හදන්න, සෝලර් පැනල් 2ක්, 10%ක වට්ටමක්.”','“QUO-00012 මිල ගණනේ පැනල් 3ක් කරන්න.”','“QUO-00012 මිල ගණන proforma ඉන්වොයිසියක් කර, මගේ Half advance කොන්දේසි දාන්න.”','“QUO-00012 මිල ගණන ඉන්වොයිසියක් කරන්න.”','“INV-00007 ඉන්වොයිසියට රු. 25,000ක ගෙවීමක් සටහන් කරන්න.”','“පාරිභෝගිකයෙක් එක් කරන්න” හෝ “ප්‍රවාහනයට රු. 1,500ක වියදමක් එක් කරන්න.”','“මට තව ගෙවන්න ඉන්නේ කවුද?” හෝ “මේ මාසේ විකුණුම් කීයද?”'],
    phone:'දුරකථනයෙන් භාවිතා කරන්න',phoneSteps:['ඉහත පරිදි වෙබ් හෝ පරිගණකයෙන් එක් වරක් සම්බන්ධ කරන්න.','දුරකථනයේ Claude යෙදුම විවෘත කර එම Claude ගිණුමටම පිවිසෙන්න.','නව chat එකක් අරඹා, මයික්‍රොෆෝනය ඔබා, අවශ්‍ය දේ කියන්න.'],phoneNote:'Claude සෑම වරම අවසර ඉල්ලීම නැවැත්වීමට, Claude හි සම්බන්ධකය විවෘත කර Permissions වෙත ගොස් මෙවලම්වලට ඉඩ දෙන්න. “Delete a record” පමණක් මුලින් අසන ලෙස තබන්න.',
    other:'ඔබේ පරිගණකයේ වෙනත් AI මෙවලම්',otherSteps:['පිවිසීම සහිත remote MCP connector (Streamable HTTP) එක් කළ හැකි මෙවලමක් භාවිතා කරන්න. උදා: Claude Code.','නව සම්බන්ධකයක් එක් කර ලිපිනය අලවන්න. මෙවලමට යතුරක් හෝ මුරපදයක් අවශ්‍ය නැත.','ඔබේ බ්‍රව්සරය විවෘත වේ. ඔබේම itsme invoicey ගිණුමෙන් පිවිස, Allow ඔබන්න.'],otherNote:'Claude, ChatGPT සහ Gemini හැර වෙනත් AI වෙබ් අඩවි තවම සම්බන්ධ කළ නොහැක.',
    list:'සම්බන්ධ කළ යෙදුම්',none:'තවම යෙදුමක් සම්බන්ධ කර නැත.',full:'සම්පූර්ණ ප්‍රවේශය',basic:'බැලීම සහ සෑදීම පමණයි',used:'අවසන් භාවිතය',off:'විසන්ධි කරන්න',sure:'මෙම යෙදුම විසන්ධි කරන්නද? එයට තවදුරටත් ඔබේ වාර්තා විවෘත කළ නොහැක.',done:'යෙදුම විසන්ධි කළා.',loading:'පූරණය වෙමින්…',fail:'සම්බන්ධ කළ යෙදුම් පූරණය කළ නොහැකි විය.'};
  const words=()=>sinhala()?SI:EN;

  function panel(){
    const t=words(),steps=list=>'<ol>'+list.map(step=>'<li>'+h(step)+'</li>').join('')+'</ol>';
    return '<section class="settings-panel ai-panel" id="aiConnect" data-no-translate hidden><div class="settings-section-heading"><div><h2>'+h(t.title)+'</h2><p>'+h(t.intro)+'</p></div></div>'
      +'<p class="ai-example">'+h(t.example)+'</p>'
      +'<label class="ai-label" for="aiAddress">'+h(t.address)+'</label><div class="ai-address"><input id="aiAddress" readonly value="'+h(t.loading)+'"><button type="button" class="button primary" data-ai-copy disabled>'+h(t.copy)+'</button></div>'
      +'<details class="ai-steps" open><summary>'+h(t.claude)+'</summary>'+steps(t.claudeSteps)+'<p>'+h(t.claudeNote)+'</p></details>'
      +'<details class="ai-steps"><summary>'+h(t.gpt)+'</summary>'+steps(t.gptSteps)+'<p>'+h(t.gptNote)+'</p></details>'
      +'<details class="ai-steps"><summary>'+h(t.gem)+'</summary>'+steps(t.gemSteps)+'<pre class="ai-config">'+h(JSON.stringify({mcpServers:{invoicey:{serverUrl:location.origin+'/mcp'}}},null,2))+'</pre><p>'+h(t.gemNote)+'</p></details>'
      +'<details class="ai-steps"><summary>'+h(t.phone)+'</summary>'+steps(t.phoneSteps)+'<p>'+h(t.phoneNote)+'</p></details>'
      +'<details class="ai-steps"><summary>'+h(t.other)+'</summary>'+steps(t.otherSteps)+'<p>'+h(t.otherNote)+'</p></details>'
      +'<h3>'+h(t.ask)+'</h3><ul class="ai-asks">'+t.asks.map(x=>'<li>'+h(x)+'</li>').join('')+'</ul>'
      +'<p class="ai-safe">'+h(t.safe)+'</p><h3>'+h(t.list)+'</h3><div id="aiConnections" aria-live="polite">'+h(t.loading)+'</div></section>';
  }
  async function fill(){
    const box=document.getElementById('aiConnections');if(!box||box.dataset.ready)return;box.dataset.ready='1';
    const t=words();
    try{
      const data=await api('/api/ai-connections'),field=document.getElementById('aiAddress');
      if(!data.available)return;
      document.getElementById('aiConnect').hidden=false;
      if(field){field.value=data.address;document.querySelector('[data-ai-copy]').disabled=false;}
      const when=value=>new Intl.DateTimeFormat(sinhala()?'si-LK':'en-LK',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
      box.innerHTML=data.connections.length?data.connections.map(item=>'<div class="ai-row"><div><strong>'+h(item.app)+'</strong><span>'+h(item.fullAccess?t.full:t.basic)+' · '+h(t.used)+' '+h(when(item.lastUsed))+'</span></div><button type="button" class="button small danger-action" data-ai-off="'+h(item.id)+'">'+h(t.off)+'</button></div>').join(''):'<div class="empty-row">'+h(t.none)+'</div>';
    }catch(error){box.textContent=error.message||t.fail;const field=document.getElementById('aiAddress');if(field)field.value='';}
  }
  const baseSettings=renderSettings;
  renderSettings=function(){
    const base=baseSettings(),found=base.indexOf('<section class="settings-panel sign-panel'),at=found<0?base.length:found;
    setTimeout(fill,0);
    return base.slice(0,at)+panel()+base.slice(at);
  };
  document.addEventListener('click',async event=>{
    if(event.target.closest('[data-ai-copy]')){
      const field=document.getElementById('aiAddress');
      try{await navigator.clipboard.writeText(field.value);toast(words().copied);}catch(_){field.focus();field.select();toast(words().copyFail,true);}
      return;
    }
    const off=event.target.closest('[data-ai-off]');if(!off||!confirm(words().sure))return;
    off.disabled=true;
    try{await api('/api/ai-connections/'+encodeURIComponent(off.dataset.aiOff),'DELETE',{});toast(words().done);const box=document.getElementById('aiConnections');if(box){delete box.dataset.ready;fill();}}catch(error){off.disabled=false;toast(error.message,true);}
  });

  /* A link from the AI app opens the document as soon as the person is signed in and the records are loaded. */
  const wanted=/^(invoice|quotation):([A-Za-z0-9-]{1,80})$/.exec(new URLSearchParams(location.search).get('open')||'');
  if(wanted){
    history.replaceState(null,'',location.pathname+location.hash);
    const [,kind,id]=wanted,table=kind==='invoice'?'invoices':'quotations',until=Date.now()+15*60e3;
    const timer=setInterval(()=>{
      if(Date.now()>until){clearInterval(timer);return;}
      if(!state.data)return;
      clearInterval(timer);
      if(!byId(arr(table),id)){toast(sinhala()?'මෙම ලේඛනය මෙම ගිණුමේ නැත.':'That document is not in this account.',true);return;}
      setView(table);setTimeout(()=>openPrint(kind==='invoice'?'invoice':'quote',id),150);
    },300);
  }
})();

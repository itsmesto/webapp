/* Version, appearance and safe update-manifest UI. No APK is installed silently. */
(function invoiceyVersionUi(){
  const release=globalThis.INVOICEY_BUILD||{version:'unknown',build:'unknown',releaseDate:''};
  const root=document.documentElement;
  const mode=()=>{try{return localStorage.getItem('invoicey-theme')==='dark'?'dark':'light'}catch{return 'light'}};
  function applyAppearance(value=mode()){
    const selected=value==='dark'?'dark':'light';
    root.dataset.theme=selected;
    try{localStorage.setItem('invoicey-theme-mode',selected);localStorage.setItem('invoicey-theme',selected)}catch{}
    const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=selected==='dark'?'#111816':'#f7f8fa';
    document.querySelectorAll('[data-appearance]').forEach(control=>{control.value=selected});
    globalThis.refreshThemeButtons?.();
  }
  function versionChip(){return `<span class="app-version-chip" title="Build ${String(release.build)}"><strong>v${String(release.version)}</strong><span>build ${String(release.build)}</span></span>`}
  function installAppearancePanel(){
    if(document.querySelector('#appearancePanel')||document.body.classList.contains('access-locked'))return;
    const settingsPanel=document.querySelector('#pageContent .settings-panel:last-of-type');
    if(!settingsPanel||location.hash!=='#settings')return;
    const panel=document.createElement('section');panel.id='appearancePanel';panel.className='settings-panel version-panel';panel.innerHTML=`<div class="settings-section-heading"><div><h2>Appearance &amp; application updates</h2><p>Choose Light or Dark. Your choice stays until you change it. Update checks only use the approved release manifest and never install silently.</p></div>${versionChip()}</div><div class="version-grid"><label class="version-item">Appearance<select data-appearance aria-label="Appearance"><option value="light">Light</option><option value="dark">Dark</option></select></label><div class="version-item"><span>Installed version</span><strong>v${String(release.version)}</strong></div><div class="version-item"><span>Build date</span><strong>${String(release.releaseDate||'—')}</strong></div></div><div style="margin-top:12px"><button class="button" type="button" data-check-updates>Check for updates</button><div class="update-status" data-update-status aria-live="polite"></div></div>`;
    settingsPanel.after(panel);panel.querySelector('[data-appearance]').value=mode();
  }
  async function checkUpdates(button){
    const status=document.querySelector('[data-update-status]');if(!status)return;button.disabled=true;status.className='update-status';status.textContent='Checking approved release information…';
    try{
      const manifestUrl=globalThis.INVOICEY_UPDATE_MANIFEST_URL||(location.protocol==='file:'?'https://itsmesto.lk/update-manifest.json':'./update-manifest.json');
      const response=await fetch(manifestUrl+(manifestUrl.includes('?')?'&':'?')+'check='+Date.now(),{cache:'no-store'});
      if(!response.ok)throw new Error('The update manifest is unavailable.');
      const manifest=await response.json(),build=Number(manifest?.build),installed=Number(release.build);
      if(!Number.isSafeInteger(build)||build<1||!Number.isSafeInteger(installed)||installed<1||typeof manifest.version!=='string'||!manifest.version.trim())throw new Error('The update information is invalid. Please try again later.');
      const newer=build>installed;
      let download;
      if(newer&&manifest.apkUrl){
        const manifestBase=new URL(manifestUrl,location.href);
        download=new URL(manifest.apkUrl,manifestBase);
        if(download.protocol!=='https:'||download.username||download.password)throw new Error('The update download link is invalid.');
      }
      status.className='update-status success';
      if(newer&&download){
        status.textContent='Version '+manifest.version+' is available. ';
        const link=document.createElement('a');link.href=download.href;link.rel='noopener noreferrer';link.textContent='Download approved update';status.append(link);
      }else if(newer){status.textContent='Version '+manifest.version+' is registered, but its signed download is not published yet.';}
      else{status.textContent='You are using the latest approved version.';}
    }catch(error){status.className='update-status error';status.textContent=error.message||'Update check failed.';}finally{button.disabled=false;}
  }
  function decorate(){
    if(document.body.classList.contains('access-locked'))return;
    const heading=document.querySelector('#pageContent .page-heading .heading-actions');
    if(!heading)return;
    applyAppearance(mode());
    if(!heading.querySelector('.app-version-chip'))heading.insertAdjacentHTML('beforeend',versionChip());
    const about=document.querySelector('.about-version'),aboutText=`© ${new Date().getFullYear()} ITSMe Technology · itsme invoicey · Version ${release.version} · Build ${release.build}`;if(about&&about.textContent!==aboutText)about.textContent=aboutText;
    installAppearancePanel();
  }
  document.addEventListener('change',event=>{if(event.target.matches('[data-appearance]')){applyAppearance(event.target.value);}});
  document.addEventListener('click',event=>{const button=event.target.closest('[data-check-updates]');if(button){event.preventDefault();void checkUpdates(button);}});
  window.addEventListener('hashchange',()=>setTimeout(decorate,0));
  window.addEventListener('pageshow',()=>applyAppearance(mode()));
  window.addEventListener('storage',event=>{if(event.key==='invoicey-theme')applyAppearance(mode());});
  const page=document.querySelector('#pageContent');if(page)new MutationObserver(decorate).observe(page,{childList:true});
  applyAppearance(mode());
  setTimeout(decorate,0);
})();

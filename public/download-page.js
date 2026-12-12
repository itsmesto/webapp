/* Download page: shows the right install option for the visitor's device.
   The APK button appears only when /downloads/apk.json describes a release-signed file. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const ua = navigator.userAgent || '';
  const isIos = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const si = () => document.documentElement.getAttribute('data-lang') === 'si';
  const mine = isIos ? 'iphone' : isAndroid ? 'android' : 'computer';
  const box = $('dlDetect'), card = $(mine);
  if (card) {
    card.classList.add('dl-mine');
    const label = {android: ['You are on Android — use the green button below.', 'ඔබ Android භාවිතා කරයි — පහත කොළ බොත්තම භාවිතා කරන්න.'], iphone: ['You are on an iPhone or iPad — follow the Home Screen steps below.', 'ඔබ iPhone/iPad භාවිතා කරයි — පහත Home Screen පියවර අනුගමනය කරන්න.'], computer: ['You are on a computer — install it from the Computer section below.', 'ඔබ පරිගණකයක සිටී — පහත පරිගණක කොටසින් ස්ථාපනය කරන්න.']}[mine];
    const draw = () => { box.textContent = si() ? label[1] : label[0]; };
    draw(); box.hidden = false;
    new MutationObserver(draw).observe(document.documentElement, {attributes: true, attributeFilter: ['data-lang']});
    if (mine !== 'android') { const parent = card.parentNode; parent.insertBefore(card, parent.querySelector('.dl-card')); }
  }
  // Links set by the administrator.
  fetch('/api/public/site', {headers: {accept: 'application/json'}}).then(r => r.ok ? r.json() : null).then(j => {
    const links = j && j.links || {};
    if (/^https:\/\//.test(links.play || '')) $('dlPlay').href = links.play;
    if (/^https:\/\//.test(links.ios || '')) { $('dlIos').href = links.ios; $('dlIos').hidden = false; }
  }).catch(() => {});
  // Direct APK (only when a signed release has been published).
  fetch('/downloads/apk.json', {cache: 'no-store'}).then(r => r.ok ? r.json() : null).then(a => {
    if (!a || !/^[\w.\-]+\.apk$/.test(a.file || '') || !/^[a-f0-9]{64}$/i.test(a.sha256 || '')) return;
    const btn = $('dlApk');
    btn.href = '/downloads/' + a.file; btn.hidden = false;
    $('dlApkInfo').textContent = '· v' + String(a.version || '').slice(0, 20) + (a.size ? ' · ' + (a.size / 1048576).toFixed(1) + ' MB' : '');
    $('dlApkSteps').hidden = false;
    const check = $('dlApkCheck'); check.hidden = false;
    check.textContent = 'SHA-256: ' + a.sha256.toLowerCase();
  }).catch(() => {});
  // Install button (Chrome / Edge / Android).
  let deferred = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('dlInstall').hidden = false; });
  $('dlInstall').addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); try { await deferred.userChoice; } catch (_) {} deferred = null; $('dlInstall').hidden = true; });
})();

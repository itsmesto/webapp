/* Festive sign-in page. The administrator chooses the theme (Christmas, New Year, Sinhala & Tamil New Year, Vesak) or lets it follow the calendar.
   It decorates ONLY the sign-in screen: it disappears as soon as someone is signed in. Nothing here can read or change any data. */
(() => {
  'use strict';
  const root = document.getElementById('accessRoot');
  if (!root) return;
  const NAMES = ['christmas', 'newyear', 'avurudu', 'vesak'];
  const lang = () => { try { return localStorage.getItem('invoicey.language.preview') === 'si' ? 'si' : 'en'; } catch (_) { return 'en'; } };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = () => innerWidth < 700;
  let theme = null, layer = null, canvas = null, ctx = null, particles = [], raf = 0, timer = 0, logoDeco = null, banner = null, running = false;
  const params = new URLSearchParams(location.search);

  const TEXT = {
    christmas: {en: ['Merry Christmas!', 'Wishing you joy and a prosperous new year'], si: ['සුබ නත්තලක් වේවා!', 'ඔබට සතුටින් පිරි නත්තලක් සහ සමෘද්ධිමත් වසරක් ප්‍රාර්ථනා කරමු']},
    newyear: {en: ['Happy New Year {y}!', 'Here is to a successful {y} for your business'], si: ['සුබ අලුත් වසරක් වේවා! {y}', '{y} ඔබේ ව්‍යාපාරයට සාර්ථක වසරක් වේවා']},
    avurudu: {en: ['Happy Sinhala & Tamil New Year!', 'சித்திரைப் புத்தாண்டு நல்வாழ்த்துக்கள்'], si: ['සුබ අලුත් අවුරුද්දක් වේවා!', 'சித்திரைப் புத்தாண்டு நல்வாழ்த்துக்கள்']},
    vesak: {en: ['Happy Vesak!', 'May peace and light be with you'], si: ['සුබ වෙසක් මංගල්‍යයක් වේවා!', 'ඔබට සාමය සහ ආලෝකය ලැබේවා']}
  };

  const ready = () => !root.hidden && document.body.classList.contains('access-locked') && !!root.querySelector('.access-card');

  function svgHat() { return '<svg viewBox="0 0 64 56" width="100%" height="100%" aria-hidden="true"><path d="M6 46C10 20 26 6 50 8c-8 6-9 14-6 22 2 6 6 10 14 12-14 8-34 8-52 4z" fill="#d62d20"/><path d="M4 44c10 6 38 8 56-2 2 4 0 8-6 10-16 6-40 4-50-2-2-2-2-4 0-6z" fill="#fff"/><circle cx="52" cy="9" r="6" fill="#fff"/></svg>'; }
  function svgLamp() { return '<svg viewBox="0 0 64 56" width="100%" height="100%" aria-hidden="true"><path d="M8 34h48c0 12-10 20-24 20S8 46 8 34z" fill="#c46a1f"/><path d="M14 34c6-4 30-4 36 0" stroke="#f6c453" stroke-width="3" fill="none"/><path class="flame" d="M32 6c8 8 10 14 6 20-2 3-10 3-12 0-4-6-2-12 6-20z" fill="#ffb21a"/><path d="M32 14c4 4 5 8 3 11-1 2-5 2-6 0-2-3-1-7 3-11z" fill="#fff3b0"/></svg>'; }
  function svgSanta() { return '<svg viewBox="0 0 220 90" width="100%" height="100%" aria-hidden="true"><g fill="none" stroke="#8a5a2b" stroke-width="3"><path d="M20 70c0-18 20-20 40-20h70c8 0 14 6 14 14 0 10-8 14-20 14H40"/><path d="M12 80h150"/></g><path d="M40 50c0-16 10-30 24-30s24 14 24 30z" fill="#c8281c"/><circle cx="64" cy="22" r="11" fill="#f4c7a0"/><path d="M52 18c4-14 22-14 26-2-6-2-18-2-26 2z" fill="#c8281c"/><circle cx="78" cy="10" r="4" fill="#fff"/><path d="M54 26c4 12 18 12 20 0z" fill="#fff"/><path d="M100 50h30l10-12h-24z" fill="#a3201a"/><g fill="#7b4a1a"><ellipse cx="180" cy="48" rx="20" ry="10"/><circle cx="198" cy="38" r="8"/><path d="M200 30l-4-12M204 32l4-12" stroke="#7b4a1a" stroke-width="3"/></g><circle cx="206" cy="38" r="3" fill="#d62d20"/><g stroke="#8a5a2b" stroke-width="2"><path d="M130 52l30-2"/></g></svg>'; }
  function lantern(color, i) { return '<div class="fz-lantern" style="--c:' + color + ';' + (i < 3 ? 'left:' + (3 + i * 8) : 'right:' + (3 + (i - 3) * 8)) + '%;animation-delay:' + (i * -.7) + 's;height:' + (70 + (i % 3) * 26) + 'px"><i class="fz-string"></i><svg viewBox="0 0 60 70" aria-hidden="true"><polygon points="30,2 40,22 58,24 44,38 50,58 30,48 10,58 16,38 2,24 20,22" fill="var(--c)" stroke="#fff6" stroke-width="2"/><polygon points="30,14 36,26 46,27 38,35 41,46 30,40 19,46 22,35 14,27 24,26" fill="#ffffff55"/><path d="M26 58l-3 12M30 56v14M34 58l3 12" stroke="var(--c)" stroke-width="2.5"/></svg></div>'; }

  function build() {
    layer = document.createElement('div'); layer.id = 'festiveLayer'; layer.className = 'fz fz-' + theme.name; layer.setAttribute('aria-hidden', 'true');
    canvas = document.createElement('canvas'); canvas.className = 'fz-canvas'; layer.append(canvas); ctx = canvas.getContext('2d');
    if (theme.name === 'christmas') layer.insertAdjacentHTML('beforeend', '<div class="fz-santa">' + svgSanta() + '</div>');
    if (theme.name === 'avurudu') layer.insertAdjacentHTML('beforeend', '<div class="fz-sun"></div><div class="fz-kolam"></div>');
    if (theme.name === 'vesak') layer.insertAdjacentHTML('beforeend', ['#f6c453', '#e8478b', '#4cb4f0', '#7bd35a', '#f08a3c', '#a96ef0'].slice(0, small() ? 4 : 6).map(lantern).join(''));
    banner = document.createElement('div'); banner.className = 'fz-banner'; layer.append(banner);
    logoDeco = document.createElement('div'); logoDeco.className = 'fz-logo'; layer.append(logoDeco);
    document.body.append(layer);
    fill();
  }
  function fill() {
    const t = TEXT[theme.name][lang()], y = theme.year;
    const head = (theme.greeting || t[0]).replace('{y}', y), sub = theme.greeting ? '' : t[1].replace('{y}', y);
    banner.innerHTML = '<strong></strong><span></span>'; banner.firstChild.textContent = head; banner.lastChild.textContent = sub; banner.lastChild.hidden = !sub;
    logoDeco.innerHTML = theme.name === 'christmas' ? svgHat() : theme.name === 'avurudu' ? svgLamp() : theme.name === 'newyear' ? '<b>' + y + '</b>' : '<i class="fz-star"></i>';
    logoDeco.className = 'fz-logo fz-logo-' + theme.name;
  }
  function placeLogo() {
    if (!layer) return;
    const brand = root.querySelector('.brand-mark') || root.querySelector('.access-brand');
    if (!brand || !ready()) { logoDeco.style.display = 'none'; return; }
    const r = brand.getBoundingClientRect();
    logoDeco.style.display = '';
    if (theme.name === 'christmas') { logoDeco.style.cssText = 'left:' + (r.left - 10) + 'px;top:' + (r.top - 20) + 'px;width:34px;height:30px'; }
    else if (theme.name === 'avurudu') { logoDeco.style.cssText = 'left:' + (r.left - 4) + 'px;top:' + (r.top - 20) + 'px;width:28px;height:25px'; }
    else if (theme.name === 'newyear') { logoDeco.style.cssText = 'left:' + (r.left - 6) + 'px;top:' + (r.top - 22) + 'px;'; }
    else { logoDeco.style.cssText = 'left:' + (r.left - 8) + 'px;top:' + (r.top - 10) + 'px;width:22px;height:22px'; }
  }
  const rand = (a, b) => a + Math.random() * (b - a);
  function resize() { if (!canvas) return; canvas.width = innerWidth; canvas.height = innerHeight; }
  function seed() {
    particles = [];
    if (theme.name === 'christmas') for (let i = 0; i < (small() ? 38 : 85); i++) particles.push({k: 's', x: rand(0, innerWidth), y: rand(0, innerHeight), r: rand(1.2, 3.6), v: rand(.4, 1.3), d: rand(-.4, .4), p: rand(0, 6.28)});
    if (theme.name === 'avurudu') for (let i = 0; i < (small() ? 16 : 34); i++) particles.push({k: 'f', x: rand(0, innerWidth), y: rand(0, innerHeight), r: rand(5, 10), v: rand(.3, .9), d: rand(-.5, .5), p: rand(0, 6.28), a: rand(0, 6.28), c: ['#f4b6c9', '#ffd166', '#fff1c1', '#f78fb3'][i % 4]});
    if (theme.name === 'vesak') for (let i = 0; i < (small() ? 18 : 40); i++) particles.push({k: 't', x: rand(0, innerWidth), y: rand(0, innerHeight), r: rand(.8, 2.4), p: rand(0, 6.28)});
  }
  function burst() {
    const x = rand(innerWidth * .1, innerWidth * .9), y = rand(innerHeight * .1, innerHeight * .5), hue = Math.floor(rand(0, 360));
    for (let i = 0; i < (small() ? 36 : 64); i++) { const a = (i / 64) * 6.283 * (small() ? 1.8 : 1) + rand(-.05, .05), s = rand(1.5, 4.8); particles.push({k: 'b', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, h: hue + rand(-20, 20)}); }
  }
  function frame(now) {
    raf = 0; if (!running) return;
    if (!ready()) { layer.style.display = 'none'; schedule(); return; }
    layer.style.display = '';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      if (p.k === 's') { p.y += p.v; p.x += Math.sin(now / 900 + p.p) * .5 + p.d; if (p.y > innerHeight + 5) { p.y = -5; p.x = rand(0, innerWidth); } ctx.beginPath(); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
      else if (p.k === 'f') { p.y += p.v; p.x += Math.sin(now / 1200 + p.p) * .7 + p.d; p.a += .02; if (p.y > innerHeight + 12) { p.y = -12; p.x = rand(0, innerWidth); } ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.globalAlpha = .85; ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * .55, 0, 0, 6.283); ctx.fill(); ctx.restore(); }
      else if (p.k === 't') { ctx.globalAlpha = .35 + .65 * Math.abs(Math.sin(now / 700 + p.p)); ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1; }
      else if (p.k === 'b') { p.x += p.vx; p.y += p.vy; p.vy += .05; p.vx *= .99; p.life -= .012; if (p.life <= 0) { particles.splice(i, 1); continue; } ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = 'hsl(' + p.h + ',95%,62%)'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1; }
    }
    placeLogo();
    raf = requestAnimationFrame(frame);
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(() => { if (ready() && layer && !raf) raf = requestAnimationFrame(frame); else if (!ready()) schedule(); }, 600); }
  function start() {
    build(); resize(); seed(); running = true;
    addEventListener('resize', () => { resize(); seed(); placeLogo(); });
    new MutationObserver(() => { fill(); placeLogo(); if (ready() && !raf && running) schedule(); }).observe(root, {childList: true, subtree: true});
    addEventListener('storage', e => { if (e.key === 'invoicey.language.preview') fill(); });
    if (reduce) { layer.classList.add('fz-still'); for (let i = 0; i < 3; i++) frame(0); running = false; placeLogo(); setInterval(placeLogo, 700); return; }
    if (theme.name === 'newyear') { const loop = () => { if (ready() && !document.hidden) burst(); setTimeout(loop, rand(900, 2200)); }; setTimeout(loop, 700); }
    raf = requestAnimationFrame(frame);
  }

  const forced = params.get('theme');
  const load = forced && NAMES.includes(forced) ? Promise.resolve({theme: {name: forced, year: new Date().getFullYear() + (new Date().getMonth() === 11 ? 1 : 0), greeting: ''}})
    : fetch('/api/public/site', {credentials: 'same-origin', headers: {accept: 'application/json'}}).then(r => r.ok ? r.json() : null);
  load.then(j => { const t = j && j.theme; if (!t || !NAMES.includes(t.name)) return; theme = t; start(); }).catch(() => {});
})();

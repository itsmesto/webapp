/* Optional holiday music on the sign-in screen. It starts on the visitor's first tap or key press
   (browsers block sound before that). The button stops it, and that choice is remembered.
   Old public-domain tunes, played by the browser's own synthesiser, so there is no audio file to download. */
(() => {
  'use strict';
  const Audio = window.AudioContext || window.webkitAudioContext;
  const root = document.getElementById('accessRoot');
  if (!Audio || !root) return;

  const JINGLE = 'E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 G5:1 G5:1 F5:1 D5:1 C5:4';
  const WISH = 'G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:3';
  const LANG_SYNE = 'C4:1 F4:1.5 F4:.5 F4:1 A4:1 G4:1.5 F4:.5 G4:1 A4:1 F4:1.5 F4:.5 A4:1 C5:1 D5:3 D5:1 C5:1.5 A4:.5 A4:1 F4:1 G4:1.5 F4:.5 G4:1 A4:1 F4:1.5 D4:.5 D4:1 C4:1 F4:4';
  const PLAYLIST = {christmas: [[JINGLE, 200], [WISH, 160], [LANG_SYNE, 105]], newyear: [[LANG_SYNE, 105], [WISH, 160]]};
  const STEPS = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
  const hz = n => 440 * Math.pow(2, (STEPS[n[0]] + 12 * (Number(n[1]) + 1) - 69) / 12);

  let ctx = null, timer = 0, index = 0, button = null;

  const theme = () => {
    const layer = document.getElementById('festiveLayer');
    return layer && Object.keys(PLAYLIST).find(n => layer.classList.contains('fz-' + n));
  };
  const sinhala = () => { try { return localStorage.getItem('invoicey.language.preview') === 'si'; } catch (_) { return false; } };

  function tone(freq, at, length, level, type) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(at); osc.stop(at + length + 0.05);
  }
  function playNext(name) {
    const list = PLAYLIST[name], [tune, bpm] = list[index++ % list.length], beat = 60 / bpm;
    let at = ctx.currentTime + 0.1;
    for (const note of tune.split(' ')) {
      const [n, beats] = note.split(':'), length = Number(beats) * beat;
      tone(hz(n), at, length * 0.95, 0.09, 'triangle');
      tone(hz(n) * 2, at, length * 0.6, 0.015, 'sine');
      at += length;
    }
    // Follow the audio clock, so a paused (hidden) page does not pile up tunes.
    const wait = () => { if (!ctx) return; if (ctx.currentTime >= at + 0.6) playNext(name); else timer = setTimeout(wait, 400); };
    timer = setTimeout(wait, 400);
  }
  function stop() {
    clearTimeout(timer);
    if (ctx) { ctx.close().catch(() => {}); ctx = null; }
  }
  const OFF = 'invoicey.music.off';
  const muted = () => { try { return localStorage.getItem(OFF) === '1'; } catch (_) { return false; } };
  const remember = off => { try { localStorage.setItem(OFF, off ? '1' : '0'); } catch (_) {} };
  function play() { ctx = new Audio(); index = 0; ctx.resume().catch(() => {}); playNext(theme()); }
  function label() {
    const on = !!ctx, text = sinhala() ? (on ? 'Music එක නවත්වන්න' : 'Music') : (on ? 'Stop music' : 'Music');
    const html = (on ? '&#10074;&#10074; ' : '&#9834; ') + text;
    if (button.dataset.html !== html) { button.dataset.html = html; button.innerHTML = html; }
    button.setAttribute('aria-pressed', String(on));
  }
  function refresh() {
    const name = theme();
    const show = !!name && !root.hidden && document.body.classList.contains('access-locked') && !!root.querySelector('.access-card');
    if (!show) { stop(); if (button) button.hidden = true; return; }
    if (!button) {
      button = document.createElement('button');
      button.type = 'button'; button.className = 'fz-music';
      button.addEventListener('click', () => {
        if (ctx) { stop(); remember(true); }
        else { remember(false); play(); }
        label();
      });
      document.body.append(button);
    }
    button.hidden = false;
    label();
  }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); });
  function firstTouch(event) {
    if (ctx || muted() || !button || button.hidden || button.contains(event.target) || !theme()) return;
    play(); label();
  }
  document.addEventListener('click', firstTouch, true);
  document.addEventListener('keydown', firstTouch, true);
  setInterval(refresh, 700);
})();

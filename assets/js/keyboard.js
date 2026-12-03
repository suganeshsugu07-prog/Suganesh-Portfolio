/* Hire-form keyboard.
   Vanilla port of Aceternity UI's "keyboard" component (layout, key preview and sound sprite).
   It mirrors what you type, plays key sounds, and its keys type into the form when clicked. */
(function () {
  'use strict';

  const modal = document.getElementById('hire-modal');
  if (!modal) return;

  const SOUND_URL = 'assets/sounds/keyboard.ogg';

  // [start ms, duration ms] of each key press inside the sound file
  const SOUNDS = {
    Escape: [2894, 113], F1: [3610, 98], F2: [4210, 90], F3: [4758, 90], F4: [5250, 100], F5: [5831, 105], F6: [6396, 105],
    F7: [6900, 105], F8: [7443, 111], F9: [7955, 91], F10: [8504, 105], F11: [9046, 94], F12: [9582, 96],
    Backquote: [12476, 100], Digit1: [12946, 96], Digit2: [13470, 95], Digit3: [13963, 100], Digit4: [14481, 102],
    Digit5: [14994, 94], Digit6: [15505, 109], Digit7: [15990, 97], Digit8: [16529, 92], Digit9: [17012, 103],
    Digit0: [17550, 87], Minus: [18052, 93], Equal: [18553, 89], Backspace: [19065, 110],
    Tab: [21734, 119], KeyQ: [22245, 95], KeyW: [22790, 89], KeyE: [23317, 83], KeyR: [23817, 92], KeyT: [24297, 92],
    KeyY: [24811, 93], KeyU: [25313, 95], KeyI: [25795, 91], KeyO: [26309, 84], KeyP: [26804, 83],
    BracketLeft: [27330, 85], BracketRight: [27883, 99], Backslash: [28393, 100],
    CapsLock: [31011, 126], KeyA: [31542, 85], KeyS: [32031, 88], KeyD: [32492, 85], KeyF: [32973, 87], KeyG: [33453, 94],
    KeyH: [33986, 93], KeyJ: [34425, 88], KeyK: [34932, 90], KeyL: [35410, 95], Semicolon: [35914, 95], Quote: [36428, 87],
    Enter: [36902, 117], ShiftLeft: [38136, 133], KeyZ: [38694, 80], KeyX: [39148, 76], KeyC: [39632, 95], KeyV: [40136, 94],
    KeyB: [40621, 107], KeyN: [41103, 90], KeyM: [41610, 93], Comma: [42110, 92], Period: [42594, 90], Slash: [43105, 95],
    ShiftRight: [43565, 137], Fn: [44251, 110], ControlLeft: [45327, 83], AltLeft: [45750, 82], MetaLeft: [46199, 100],
    Space: [51541, 144], MetaRight: [47929, 75], AltRight: [49329, 82],
    ArrowUp: [44251, 110], ArrowLeft: [49837, 88], ArrowDown: [50333, 90], ArrowRight: [50783, 111],
  };

  const LABELS = {
    Escape: 'esc', Backspace: 'delete', Tab: 'tab', Enter: 'return', ControlLeft: 'control', ControlRight: 'control',
    AltLeft: 'option', AltRight: 'option', MetaLeft: 'command', MetaRight: 'command', CapsLock: 'caps',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  };

  /* ─── Layout ─────────────────────────────────────────────── */
  const svg = (d, fill) => `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICON = {
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 3v1M12 20v1M3 12h1M20 12h1M6 6l.7.7M17.3 17.3l.7.7M18 6l-.7.7M6.7 17.3 6 18"/>'),
    table: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M10 4v16"/>'),
    search: svg('<circle cx="10" cy="10" r="7"/><path d="m21 21-6-6"/>'),
    mic: svg('<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4"/>'),
    moon: svg('<path d="M12 3a7 7 0 0 0 9 9 9 9 0 1 1-9-9z"/>'),
    prev: svg('<path d="M21 5v14l-8-7zM10 5v14l-8-7z"/>'),
    play: svg('<path d="M4 5v14l10-7zM18 5v14"/>'),
    next: svg('<path d="M3 5v14l8-7zM14 5v14l8-7z"/>'),
    mute: svg('<path d="M6 15H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h2l5-4v14zM16 10l4 4M20 10l-4 4"/>'),
    low: svg('<path d="M6 15H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h2l5-4v14zM15 9a5 5 0 0 1 0 6"/>'),
    high: svg('<path d="M6 15H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h2l5-4v14zM15 9a5 5 0 0 1 0 6M18 6a9 9 0 0 1 0 12"/>'),
    globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>'),
    ctrl: svg('<path d="m6 15 6-6 6 6"/>'),
    opt: svg('<path d="M3 5h5l8 14h5M14 5h7"/>'),
    cmd: svg('<path d="M9 9V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z"/>'),
    up: svg('<path d="m6 15 6-7 6 7z"/>', true),
    down: svg('<path d="m6 9 6 7 6-7z"/>', true),
    left: svg('<path d="m15 6-7 6 7 6z"/>', true),
    right: svg('<path d="m9 6 7 6-7 6z"/>', true),
  };
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // Characters typed by each key: [normal, shifted]
  const CHARS = { Space: [' ', ' '] };
  const key = (code, html, cls, w) =>
    `<button type="button" tabindex="-1" class="kb-key ${cls || ''}" data-code="${code}"${w ? ` style="--w:${w}"` : ''}>${html}</button>`;
  const two = (code, shifted, normal) => {
    CHARS[code] = [normal, shifted];
    return key(code, `<span>${esc(shifted)}</span><span>${esc(normal)}</span>`);
  };
  const letters = (s) => [...s].map((c) => {
    CHARS['Key' + c] = [c.toLowerCase(), c];
    return key('Key' + c, c);
  }).join('');
  const row = (...keys) => `<div class="kb-row">${keys.join('')}</div>`;
  const fn = ['sun', 'sun', 'table', 'search', 'mic', 'moon', 'prev', 'play', 'next', 'mute', 'low', 'high']
    .map((ic, i) => key('F' + (i + 1), `${ICON[ic]}<span>F${i + 1}</span>`));

  const board = document.createElement('div');
  board.className = 'kb';
  board.setAttribute('aria-hidden', 'true');
  board.innerHTML =
    '<div class="kb-preview"></div><div class="kb-pad">' +
    row(key('Escape', 'esc', 'bl', 40), ...fn, '<span class="kb-key kb-power"><i></i></span>') +
    row(two('Backquote', '~', '`'), two('Digit1', '!', '1'), two('Digit2', '@', '2'), two('Digit3', '#', '3'), two('Digit4', '$', '4'),
      two('Digit5', '%', '5'), two('Digit6', '^', '6'), two('Digit7', '&', '7'), two('Digit8', '*', '8'), two('Digit9', '(', '9'),
      two('Digit0', ')', '0'), two('Minus', '_', '-'), two('Equal', '+', '='), key('Backspace', 'delete', 'br', 40)) +
    row(key('Tab', 'tab', 'bl', 40), letters('QWERTYUIOP'), two('BracketLeft', '{', '['), two('BracketRight', '}', ']'), two('Backslash', '|', '\\')) +
    row(key('CapsLock', 'caps lock', 'bl', 45), letters('ASDFGHJKL'), two('Semicolon', ':', ';'), two('Quote', '"', "'"), key('Enter', 'return', 'br', 46)) +
    row(key('ShiftLeft', 'shift', 'bl', 59), letters('ZXCVBNM'), two('Comma', '<', ','), two('Period', '>', '.'), two('Slash', '?', '/'), key('ShiftRight', 'shift', 'br', 59)) +
    row(key('Fn', `<span>fn</span>${ICON.globe}`, 'mod'), key('ControlLeft', `${ICON.ctrl}<span>control</span>`, 'mod'),
      key('AltLeft', `${ICON.opt}<span>option</span>`, 'mod'), key('MetaLeft', `${ICON.cmd}<span>command</span>`, 'mod', 32),
      key('Space', '', 'kb-space'), key('MetaRight', `${ICON.cmd}<span>command</span>`, 'mod', 32), key('AltRight', `${ICON.opt}<span>option</span>`, 'mod'),
      key('ArrowLeft', ICON.left), `<span class="kb-updown">${key('ArrowUp', ICON.up)}${key('ArrowDown', ICON.down)}</span>`, key('ArrowRight', ICON.right)) +
    `</div><button type="button" tabindex="-1" class="kb-sound">${ICON.high}<span>Sound on</span></button>`;
  modal.appendChild(board);

  const keys = {};
  board.querySelectorAll('[data-code]').forEach((k) => { keys[k.dataset.code] = k; });
  const preview = board.querySelector('.kb-preview');
  const soundBtn = board.querySelector('.kb-sound');
  const isOpen = () => modal.classList.contains('is-open');
  const isShown = () => isOpen() && board.offsetParent !== null;

  /* ─── Sound (downloaded the first time the form opens) ───── */
  let ctx = null;
  let buffer = null;
  let muted = false;

  function loadSound() {
    if (ctx || !isShown()) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    ctx.resume().catch(() => {});
    fetch(SOUND_URL)
      .then((r) => { if (!r.ok) throw new Error('sound ' + r.status); return r.arrayBuffer(); })
      .then((b) => ctx.decodeAudioData(b))
      .then((b) => { buffer = b; })
      .catch(() => { ctx = null; }); // the keyboard still works silently; retry on next open
  }

  function play(code, release) {
    const s = SOUNDS[code];
    if (muted || !buffer || !s) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    src.start(0, (release ? s[0] + s[1] + 7 : s[0]) / 1000, (release ? s[1] * 0.9 : s[1]) / 1000);
  }

  /* ─── Press / release ────────────────────────────────────── */
  function press(code) {
    if (keys[code]) keys[code].classList.add('is-down');
    play(code);
    if (code === 'Space' || code.startsWith('Shift')) { preview.textContent = ''; return; }
    const label = LABELS[code] || (CHARS[code] && (code.startsWith('Key') ? CHARS[code][1] : CHARS[code][0])) || (/^F\d/.test(code) ? code : '');
    const el = document.createElement('span');
    el.textContent = label;
    preview.replaceChildren(el); // a new element restarts the pop animation
  }
  function release(code) {
    const k = keys[code];
    if (!k || !k.classList.contains('is-down')) return;
    k.classList.remove('is-down');
    play(code, true);
  }
  const releaseAll = () => board.querySelectorAll('.is-down').forEach((k) => k.classList.remove('is-down'));

  document.addEventListener('keydown', (e) => { if (!e.repeat && e.code && isShown()) press(e.code); });
  document.addEventListener('keyup', (e) => {
    release(e.code);
    if (e.key === 'Meta') releaseAll(); // macOS sends no keyup for keys held with Command
  });
  window.addEventListener('blur', releaseAll);

  /* ─── Clicking keys types into the form ──────────────────── */
  const TEXT = 'input, textarea';
  let field = null;
  let shift = false;
  let caps = false;
  modal.addEventListener('focusin', (e) => { if (e.target.matches(TEXT)) field = e.target; });

  function type(code) {
    if (code.startsWith('Shift')) shift = !shift;
    else if (code === 'CapsLock') caps = !caps;
    keys.CapsLock.classList.toggle('is-on', caps);
    keys.ShiftLeft.classList.toggle('is-on', shift);
    keys.ShiftRight.classList.toggle('is-on', shift);

    const ch = CHARS[code];
    if (!ch && code !== 'Backspace' && code !== 'Enter') return;
    const target = field || modal.querySelector(TEXT);
    if (document.activeElement !== target) target.focus({ preventScroll: true });
    // execCommand keeps the caret, undo history and input events right for every field type
    if (code === 'Backspace') document.execCommand('delete');
    else if (code === 'Enter') { if (target.matches('textarea')) document.execCommand('insertText', false, '\n'); }
    else {
      const upper = code.startsWith('Key') ? shift !== caps : shift;
      document.execCommand('insertText', false, ch[upper ? 1 : 0]);
      if (shift) {
        shift = false;
        keys.ShiftLeft.classList.remove('is-on');
        keys.ShiftRight.classList.remove('is-on');
      }
    }
  }

  let held = null;
  board.addEventListener('pointerdown', (e) => {
    const k = e.target.closest('[data-code]');
    if (!k || e.button !== 0) return;
    held = k.dataset.code;
    press(held);
    type(held);
  });
  board.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus in the form field
  const letGo = () => { if (held) release(held); held = null; };
  window.addEventListener('pointerup', letGo);
  window.addEventListener('pointercancel', letGo);

  soundBtn.addEventListener('click', () => {
    muted = !muted;
    soundBtn.innerHTML = `${muted ? ICON.mute : ICON.high}<span>Sound ${muted ? 'off' : 'on'}</span>`;
  });

  new MutationObserver(() => {
    if (isOpen()) loadSound();
    else { releaseAll(); preview.textContent = ''; }
  }).observe(modal, { attributes: true, attributeFilter: ['class'] });
})();

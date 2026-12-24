/* Open Karaoke: Smart TV D-pad / keyboard focus support.
   Presentation controls are local only; no Firebase paths are modified here. */
export function createTvRemoteControls(actions) {
  const overlay = document.querySelector('#tvRemoteOverlay');
  const closeButton = document.querySelector('#tvRemoteCloseBtn');
  const normalTrigger = document.querySelector('#remoteMenuBtn');
  const tvTrigger = document.querySelector('#tvRemoteMenuBtn');
  const qrOverlay = document.querySelector('#tvQrOverlay');
  const qrClose = document.querySelector('#tvQrCloseBtn');
  const sessionPanel = document.querySelector('#sessionPanel');
  const focusSelector = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex="0"]';
  const tvAgent = /smart.?tv|android tv|googletv|tizen|web0s|webos|netcast|bravia|aftb|aftt|aftm|hbbtv|vidaa|viera|opera tv/i;
  const isTvDevice = tvAgent.test(navigator.userAgent);
  const isAndroidTv = isTvDevice && /android/i.test(navigator.userAgent);
  let remoteUsed = false;
  let focusBeforeMenu = null;
  let activePinPad = null;
  // Some TV browsers (notably webOS) turn Back into browser history.back()
  // without emitting a DOM keydown. A temporary same-page history entry
  // lets that Back press dismiss a visible dialog instead of leaving the room.
  const historyGuardToken = `karaoke-tv-${Date.now()}`;
  let historyGuardArmed = false;

  function armHistoryGuard() {
    if (!isTvDevice || historyGuardArmed) return;
    try {
      history.pushState({ __karaokeTvGuard: historyGuardToken }, '', location.href);
      historyGuardArmed = true;
    } catch { /* Browser does not permit History API here. */ }
  }

  function releaseHistoryGuard() {
    if (!historyGuardArmed) return;
    historyGuardArmed = false;
    try {
      if (history.state?.__karaokeTvGuard === historyGuardToken) history.back();
    } catch {}
  }


  function setRemoteUsed() {
    remoteUsed = true;
    document.body.classList.add('tv-remote-active');
  }

  function visible(element) {
    if (!element || !element.isConnected || element.disabled || element.closest('[hidden],[inert]')) return false;
    const style = getComputedStyle(element);
    return style.visibility !== 'hidden' && style.display !== 'none' && element.getClientRects().length > 0;
  }

  function focusOn(element) {
    if (!visible(element)) return false;
    try { element.focus({ preventScroll: true }); } catch { element.focus(); }
    if (element.scrollIntoView) {
      try { element.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'nearest' }); } catch {}
    }
    return true;
  }

  function activeTargets() {
    if (!overlay.hidden) return Array.from(overlay.querySelectorAll('button')).filter(visible);
    if (!qrOverlay?.hidden) return qrClose && visible(qrClose) ? [qrClose] : [];
    return Array.from(document.querySelectorAll(focusSelector)).filter(el =>
      !el.closest('#tvRemoteOverlay,#tvQrOverlay') && visible(el) && el.getAttribute('tabindex') !== '-1'
    );
  }

  function navigate(direction) {
    const targets = activeTargets();
    if (!targets.length) return;
    const current = document.activeElement;
    if (!targets.includes(current)) {
      // Choose a stable first item instead of browser-dependent implicit focus.
      focusOn(targets[0]);
      return;
    }
    const rect = current.getBoundingClientRect();
    const centerX = (rect.left + rect.right) / 2;
    const centerY = (rect.top + rect.bottom) / 2;
    let best = null;
    let bestScore = Infinity;
    for (const candidate of targets) {
      if (candidate === current) continue;
      const box = candidate.getBoundingClientRect();
      const dx = (box.left + box.right) / 2 - centerX;
      const dy = (box.top + box.bottom) / 2 - centerY;
      const primary = direction === 'right' ? dx : direction === 'left' ? -dx : direction === 'down' ? dy : -dy;
      if (primary < 5) continue;
      const secondary = direction === 'left' || direction === 'right' ? Math.abs(dy) : Math.abs(dx);
      // Prefer the same row / column but allow diagonal movement at edges.
      const score = primary + secondary * 2.1 + Math.hypot(dx, dy) * 0.15;
      if (score < bestScore) { bestScore = score; best = candidate; }
    }
    if (best) focusOn(best);
  }

  function menuIsAvailable() { return Boolean(actions.isSessionReady()); }

  function openMenu() {
    if (!menuIsAvailable()) return;
    setRemoteUsed();
    focusBeforeMenu = document.activeElement;
    overlay.hidden = false;
    document.body.classList.add('tv-remote-menu-open');
    sync();
    focusOn(overlay.querySelector('[data-tv-action="qr"]'));
  }

  function closeMenu({ restore = true, preserveGuard = false } = {}) {
    if (overlay.hidden) return;
    overlay.hidden = true;
    document.body.classList.remove('tv-remote-menu-open');
    if (!preserveGuard) sync();
    if (!restore) return;
    if (focusOn(focusBeforeMenu)) return;
    restoreHostFocus();
  }

  // Menu has no visible trigger in V8. Keep OK/Menu remote access and restore
  // focus to a real control (or the TV canvas) rather than an invisible button.
  function restoreHostFocus() {
    if (document.body.classList.contains('tv-mode')) {
      document.body.tabIndex = -1;
      try { document.body.focus({ preventScroll: true }); } catch { document.body.focus(); }
    } else {
      focusOn(document.getElementById('fullscreenBtn')) ||
      focusOn(document.getElementById('fullModeBtn'));
    }
  }

  function showPinKeypad(which) {
    const id = which === 'unlock' ? 'unlockPinKeypad' : 'createPinKeypad';
    const pad = document.getElementById(id);
    const input = document.getElementById(pad?.dataset.pinFor || '');
    if (!pad || !input || !visible(input)) return;
    closePinKeypad({ preserveGuard: true });
    setRemoteUsed();
    activePinPad = pad;
    pad.hidden = false;
    input.readOnly = true; // Avoid triggering a TV software keyboard on D-pad select.
    const toggle = document.getElementById(`${which}PinKeypadToggle`);
    if (toggle) { toggle.setAttribute('aria-expanded', 'true'); toggle.textContent = '✕ Close Remote Keypad'; }
    updatePinCount(pad, input);
    focusOn(pad.querySelector('[data-pin-key="1"]'));
    sync();
  }

  function closePinKeypad({ restore = false, preserveGuard = false } = {}) {
    if (!activePinPad) return;
    const pad = activePinPad;
    activePinPad = null;
    pad.hidden = true;
    const input = document.getElementById(pad.dataset.pinFor);
    if (input) input.readOnly = false;
    const toggleId = pad.id === 'unlockPinKeypad' ? 'unlockPinKeypadToggle' : 'createPinKeypadToggle';
    const toggle = document.getElementById(toggleId);
    if (toggle) { toggle.setAttribute('aria-expanded', 'false'); toggle.textContent = '🎮 Use TV Remote Keypad'; }
    if (restore) focusOn(toggle);
    if (!preserveGuard) sync();
  }

  function updatePinCount(pad, input) {
    const count = pad.querySelector('.tv-pin-count');
    if (count) count.textContent = `${input.value.length} / 8 digits${input.value.length >= 4 ? ' · PIN ready' : ''}`;
  }

  for (const pad of document.querySelectorAll('.tv-pin-keypad')) {
    const input = document.getElementById(pad.dataset.pinFor);
    pad.addEventListener('click', event => {
      const button = event.target.closest('[data-pin-key]');
      if (!button || !input) return;
      const key = button.dataset.pinKey;
      if (key === 'clear') input.value = '';
      else if (key === 'backspace') input.value = input.value.slice(0, -1);
      else if (/^[0-9]$/.test(key)) input.value = (input.value + key).slice(0, 8);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      updatePinCount(pad, input);
    });
    const which = pad.id === 'unlockPinKeypad' ? 'unlock' : 'create';
    document.getElementById(`${which}PinKeypadToggle`)?.addEventListener('click', () => {
      if (activePinPad === pad) closePinKeypad({ restore: true });
      else showPinKeypad(which);
    });
    input?.addEventListener('input', () => updatePinCount(pad, input));
  }

  function sync() {
    if (!overlay) return;
    const tv = document.body.classList.contains('tv-mode');
    const full = document.body.classList.contains('tv-full-mode');
    for (const tile of overlay.querySelectorAll('[data-tv-action]')) {
      const active = tile.dataset.tvAction === 'tv' ? (tv && !full)
        : tile.dataset.tvAction === 'full' ? (tv && full)
        : tile.dataset.tvAction === 'normal' ? !tv
        : false;
      tile.setAttribute('aria-pressed', String(active));
    }
    const qrLabel = document.getElementById('tvRemoteQrLabel');
    if (qrLabel) qrLabel.textContent = qrOverlay?.hidden ? 'Show QR Code' : 'Hide QR Code';
    const playLabel = document.getElementById('tvRemotePlayLabel');
    if (playLabel) playLabel.textContent = actions.isPlaying() ? 'Pause Song' : 'Play Song';
    const themeLabel = document.getElementById('tvRemoteThemeLabel');
    if (themeLabel) themeLabel.textContent = actions.getThemeLabel();
    if (isTvDevice) {
      if (!overlay.hidden || !qrOverlay?.hidden || tv || activePinPad && !activePinPad.hidden) armHistoryGuard();
      else releaseHistoryGuard();
    }
  }

  async function perform(action) {
    if (!menuIsAvailable()) { closeMenu(); return; }
    if (action === 'theme') {
      await actions.cycleTheme();
      sync();
      return;
    }
    closeMenu({ restore: false, preserveGuard: true });
    try {
      if (action === 'qr') actions.toggleQr();
      if (action === 'tv') await actions.enterTv();
      if (action === 'full') await actions.enterFull();
      if (action === 'normal') await actions.enterNormal();
      if (action === 'playpause') await actions.togglePlayback();
      if (action === 'previous') await actions.previous();
      if (action === 'next') await actions.next();
      if (action === 'queue') await actions.showQueue();
    } finally {
      sync();
      if (action !== 'qr' || qrOverlay?.hidden) {
        restoreHostFocus();
      }
    }
  }

  overlay?.addEventListener('click', event => {
    const tile = event.target.closest('[data-tv-action]');
    if (tile) perform(tile.dataset.tvAction).catch(error => console.error('TV remote control failed', error));
  });
  normalTrigger?.addEventListener('click', openMenu);
  tvTrigger?.addEventListener('click', openMenu);
  closeButton?.addEventListener('click', () => closeMenu());

  function keyMeaning(event) {
    const key = event.key || '';
    const code = Number(event.keyCode || event.which || 0);
    if (key === 'ArrowUp' || key === 'Up' || code === 38 || (isAndroidTv && code === 19 && key === 'Unidentified')) return 'up';
    if (key === 'ArrowDown' || key === 'Down' || code === 40 || (isAndroidTv && code === 20 && key === 'Unidentified')) return 'down';
    if (key === 'ArrowLeft' || key === 'Left' || code === 37 || (isAndroidTv && code === 21 && key === 'Unidentified')) return 'left';
    if (key === 'ArrowRight' || key === 'Right' || code === 39 || (isAndroidTv && code === 22 && key === 'Unidentified')) return 'right';
    if (['Enter', 'Select', 'Accept', 'OK'].includes(key) || code === 13 || (isTvDevice && [23, 66].includes(code))) return 'ok';
    if (['Escape', 'Backspace', 'GoBack', 'BrowserBack', 'Back'].includes(key) || [4, 8, 27, 461, 10009].includes(code)) return 'back';
    if (['ContextMenu', 'Menu', 'm', 'M'].includes(key) || ([82, 93].includes(code) && (isTvDevice || key === 'Unidentified' || !key))) return 'menu';
    if (['MediaPlayPause', 'MediaPlay', 'MediaPause'].includes(key) || [179, 10252, 415, 19].includes(code) && !['up','down'].includes(key)) return 'media';
    return null;
  }

  // CAPTURE phase ensures legacy Left/Right song shortcuts cannot run first.
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const meaning = keyMeaning(event);
    if (!meaning) return;
    if (['up','down','left','right','ok','menu'].includes(meaning)) setRemoteUsed();
    const qrOpen = qrOverlay && !qrOverlay.hidden;
    const menuOpen = overlay && !overlay.hidden;
    const target = document.activeElement;
    const isTyping = target?.matches?.('textarea,input:not([type="range"]),[contenteditable="true"]');
    const selectOpen = target?.tagName === 'SELECT';

    if (meaning === 'back') {
      if (event.repeat) return;
      if (menuOpen) { event.preventDefault(); event.stopImmediatePropagation(); closeMenu(); return; }
      if (qrOpen) { event.preventDefault(); event.stopImmediatePropagation(); actions.closeQr(); sync(); return; }
      if (activePinPad && !activePinPad.hidden) { event.preventDefault(); event.stopImmediatePropagation(); closePinKeypad({ restore: true }); return; }
      if (document.body.classList.contains('tv-mode')) {
        event.preventDefault(); event.stopImmediatePropagation(); openMenu(); return;
      }
      return; // In Normal Mode, allow the TV/browser to handle Back.
    }
    if (meaning === 'menu') {
      // Letter shortcut must not interrupt PIN entry or any editable field.
      if (['m', 'M'].includes(event.key) && isTyping) return;
      if (!menuIsAvailable()) return;
      event.preventDefault(); event.stopImmediatePropagation();
      if (qrOpen) actions.closeQr();
      if (menuOpen) closeMenu(); else openMenu();
      return;
    }
    if (meaning === 'media') {
      if (!menuIsAvailable() || event.repeat) return;
      event.preventDefault(); event.stopImmediatePropagation();
      actions.togglePlayback().catch(error => console.error(error));
      return;
    }
    if (meaning === 'ok') {
      if (event.repeat) { event.preventDefault(); return; }
      if (isTyping && target?.matches?.('.pin-input')) {
        event.preventDefault(); event.stopImmediatePropagation();
        showPinKeypad(target.id === 'unlockPinInput' ? 'unlock' : 'create');
        return;
      }
      if (selectOpen) return; // Let TV browser open its own select menu.
      if (visible(target) && target?.matches?.('button,a[href],[type="range"]')) {
        event.preventDefault(); event.stopImmediatePropagation();
        target.click();
        return;
      }
      event.preventDefault(); event.stopImmediatePropagation();
      if (qrOpen) { actions.closeQr(); sync(); }
      else if (menuOpen) focusOn(overlay.querySelector('[data-tv-action="qr"]'));
      else if (menuIsAvailable()) openMenu();
      else if (!document.getElementById('unlockPanel').hidden) showPinKeypad('unlock');
      else showPinKeypad('create');
      return;
    }
    if (['up','down','left','right'].includes(meaning)) {
      if (isTyping && !remoteUsed && !menuOpen) return;
      // Native select menus are a browser-level UI; allow them to use arrows.
      if (selectOpen && !menuOpen) return;
      if (target?.matches?.('input[type="range"]') && ['left','right'].includes(meaning)) return;
      event.preventDefault(); event.stopImmediatePropagation();
      if (qrOpen) { focusOn(qrClose); return; }
      if (!menuOpen && menuIsAvailable() && document.body.classList.contains('tv-mode') && !activeTargets().includes(target)) {
        openMenu(); return;
      }
      navigate(meaning);
    }
  }, true);

  window.addEventListener('popstate', () => {
    if (!isTvDevice || !historyGuardArmed) return;
    historyGuardArmed = false;
    if (!overlay.hidden) closeMenu({ preserveGuard: true });
    else if (qrOverlay && !qrOverlay.hidden) actions.closeQr();
    else if (document.body.classList.contains('tv-mode')) openMenu();
    else if (activePinPad && !activePinPad.hidden) closePinKeypad({ restore: true, preserveGuard: true });
    sync();
  });

  // TV software keyboards cannot be relied on for PIN entry. Keep keypad reachable
  // by pressing OK on PIN, via the explicit toggle, or automatically on TV agents.
  if (isTvDevice && !document.getElementById('createPanel').hidden) {
    showPinKeypad('create');
  }

  return {
    isTvDevice,
    sync,
    openMenu,
    closeMenu,
    showPinKeypad,
    closePinKeypad,
    get hasRemoteNavigated() { return remoteUsed; },
    get isMenuOpen() { return Boolean(overlay && !overlay.hidden); }
  };
}

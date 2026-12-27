/**
 * Open Karaoke V25 — LIVE audio-level visualization, never synthesized beats.
 *
 * - Tab audio: permission-based display capture. Needs a captured audio track.
 * - Room mic: permission-based physical microphone, clearly labeled as ambient.
 * - Visual (optional): explicitly labeled SIMULATED; no audio is sampled.
 * - No source / playback stopped / pause / YouTube muted: SILENCE (static bars).
 * - No audio recording, upload, storage, cross-origin iframe access, or sound relay.
 * - Minimal FFT 128, 12 bars, <= 20 updates per second, only in active TV modes.
 */

const BAR_COUNT = 12;
const MAX_FPS = 20;
const MIN_INTERVAL_MS = 1000 / MAX_FPS;
const AudioContextCtor = () => window.AudioContext || window.webkitAudioContext;

// Pure helper: map actual FFT amplitudes to 12 bar magnitudes.
// All-zero input ALWAYS maps to twelve zeros; there are no synthetic values.
export function calculateAudioBarLevels(frequencyData, count = BAR_COUNT) {
  const out = new Array(count).fill(0);
  if (!frequencyData?.length || count < 1) return out;
  // Low to high frequencies. Ignore DC/near-DC bin where possible.
  const first = frequencyData.length > 12 ? 2 : 0;
  const available = Math.max(1, frequencyData.length - first);
  for (let i = 0; i < count; i++) {
    // Concentrate more detail in lower voice/music frequencies.
    const a = i / count;
    const b = (i + 1) / count;
    const start = first + Math.floor(available * a * a);
    const end = Math.min(frequencyData.length, Math.max(start + 1, first + Math.ceil(available * b * b)));
    let sum = 0;
    let max = 0;
    for (let j = start; j < end; j++) {
      const val = frequencyData[j] / 255;
      sum += val;
      max = Math.max(max, val);
    }
    const avg = sum / Math.max(1, end - start);
    const mix = 0.62 * avg + 0.38 * max;
    // Suppress digital noise; silence must remain zero.
    out[i] = mix <= 0.028 ? 0 : Math.min(1, (mix - 0.028) * 2.0);
  }
  return out;
}

export function initRealAudioMeter({ getPlayer, isPlaying, root = document } = {}) {
  const bars = [...root.querySelectorAll('.tv-eq-bar')].slice(0, BAR_COUNT);
  const leds = [...root.querySelectorAll('.tv-led-dot')];
  const openBtn = root.querySelector('#tvMeterOpenBtn');
  const menu = root.querySelector('#tvMeterMenu');
  const tabBtn = root.querySelector('#tvMeterTabAudioBtn');
  const micBtn = root.querySelector('#tvMeterMicBtn');
  const visualBtn = root.querySelector('#tvMeterVisualBtn');
  const status = root.querySelector('#tvMeterSourceStatus');
  const panel = root.querySelector('.tv-retro-status');
  let stream = null;
  let context = null;
  let source = null;
  let analyser = null;
  let sampleArray = null;
  let sourceType = '';
  let tickTimer = 0;
  let lastFrame = 0;
  let pending = false;
  let pendingStatus = '';
  let visualFrame = 0;
  const nowInTv = () => root.body?.classList.contains('tv-mode') && !root.hidden;
  const activeAudioTrack = () => stream?.getAudioTracks?.().some(track => track.readyState === 'live' && track.enabled);
  const safePlayer = () => { try { return getPlayer?.(); } catch { return null; } };
  const ytMuted = () => {
    const player = safePlayer();
    if (!player) return false;
    try { if (player.isMuted?.() === true) return true; } catch {}
    try { if (Number(player.getVolume?.()) === 0) return true; } catch {}
    return false;
  };
  const playing = () => {
    const player = safePlayer();
    try {
      const ytState = player?.getPlayerState?.();
      if (ytState === 1) return true;
      if (typeof ytState === 'number') return false;
    } catch {}
    try { return Boolean(isPlaying?.()); } catch { return false; }
  };

  const setStatus = (text, sourceStatus = 'idle') => {
    if (status && (status.textContent !== text || status.dataset.state !== sourceStatus)) {
      status.textContent = text;
      status.dataset.state = sourceStatus;
    }
    if (panel) panel.dataset.realAudioStatus = sourceStatus;
    if (openBtn) {
      const short = sourceType === 'visual' ? 'VISUAL' : sourceStatus === 'live' ? 'LIVE' : sourceStatus === 'muted' ? 'SILENT' : sourceStatus === 'error' ? 'AUDIO !' : sourceType ? 'AUDIO' : 'AUDIO OFF';
      if (openBtn.textContent !== short) openBtn.textContent = short;
      openBtn.dataset.state = sourceStatus;
    }
  };

  function zeroBars() {
    bars.forEach(bar => {
      if (bar.style.getPropertyValue('--real-meter-level') !== '0') {
        bar.style.setProperty('--real-meter-level', '0');
      }
    });
    leds.forEach(led => {
      led.classList.remove('is-active');
      led.style.setProperty('--real-led-alpha', '.12');
    });
  }

  function updateButtons() {
    if (tabBtn) {
      tabBtn.textContent = sourceType === 'tab' ? 'Stop Tab Audio' : 'Connect Tab Audio';
      tabBtn.setAttribute('aria-pressed', String(sourceType === 'tab'));
      tabBtn.disabled = pending || (!sourceType && !(navigator.mediaDevices?.getDisplayMedia));
      tabBtn.title = 'Choose this browser tab and enable Share tab audio. Real audio permission required.';
    }
    if (micBtn) {
      micBtn.textContent = sourceType === 'mic' ? 'Stop Room Mic' : 'Use Room Mic';
      micBtn.setAttribute('aria-pressed', String(sourceType === 'mic'));
      micBtn.disabled = pending || (!sourceType && !(navigator.mediaDevices?.getUserMedia));
      micBtn.title = 'Measures real room microphone audio, NOT direct YouTube audio. Permission required.';
    }
    if (visualBtn) {
      visualBtn.textContent = sourceType === 'visual' ? 'Stop Visual Equalizer' : 'Visual Equalizer · Simulated';
      visualBtn.setAttribute('aria-pressed', String(sourceType === 'visual'));
      visualBtn.disabled = pending;
      visualBtn.title = 'Decorative movement only. Not a true audio measurement. Stops when YouTube is paused or muted.';
    }
  }

  async function stop() {
    pendingStatus = '';
    if (tickTimer) clearTimeout(tickTimer);
    tickTimer = 0;
    const previousStream = stream;
    stream = null;
    sourceType = '';
    analyser = null;
    sampleArray = null;
    try { source?.disconnect(); } catch {}
    source = null;
    previousStream?.getTracks?.().forEach(track => track.stop());
    const oldContext = context;
    context = null;
    if (oldContext && oldContext.state !== 'closed') {
      try { await oldContext.close(); } catch {}
    }
    zeroBars();
    updateButtons();
    if (!pending) setStatus(nowInTv() ? 'NO AUDIO SOURCE' : 'AUDIO OFF');
  }

  function updateVisual(now) {
    // SIMULATED graphics only. No attempt to infer the YouTube audio waveform.
    // Keep the volume/mute checks truthful even in decorative mode.
    if (!playing() || ytMuted()) {
      zeroBars();
      setStatus(ytMuted() ? 'VISUAL · YOUTUBE MUTED' : 'VISUAL · PAUSED / IDLE', 'visual');
      tickTimer = setTimeout(frame, 320);
      return;
    }
    visualFrame += 1;
    const t = now * 0.001;
    let peak = 0;
    bars.forEach((bar, index) => {
      const center = (bars.length - 1) / 2;
      const ridge = 1 - Math.abs(index - center) / (center + .5);
      const wave = (Math.sin(t * 4.2 + index * .74) + 1) * .21;
      const flutter = (Math.sin(t * 8.7 - index * 1.18) + 1) * .10;
      const level = Math.min(.98, .16 + ridge * .23 + wave + flutter);
      peak = Math.max(peak, level);
      bar.style.setProperty('--real-meter-level', level.toFixed(3));
    });
    const lit = Math.round(peak * leds.length);
    leds.forEach((led, index) => {
      const active = index < lit;
      led.classList.toggle('is-active', active);
      led.style.setProperty('--real-led-alpha', active ? '.82' : '.12');
    });
    setStatus('VISUAL ONLY · SIMULATED', 'visual');
    // ~12 fps is enough for decorative motion on inexpensive Smart TVs.
    tickTimer = setTimeout(frame, 80);
  }

  function frame() {
    tickTimer = 0;
    const now = performance.now();
    if (!nowInTv()) { zeroBars(); return; }
    if (sourceType === 'visual') { updateVisual(now); return; }
    // Real audio mode: only run while a permitted capture stream exists.
    if (!analyser || !stream) { zeroBars(); return; }
    if (now - lastFrame < MIN_INTERVAL_MS) {
      tickTimer = setTimeout(frame, Math.max(8, MIN_INTERVAL_MS - (now - lastFrame)));
      return;
    }
    lastFrame = now;
    if (!activeAudioTrack()) {
      setStatus('AUDIO DISCONNECTED', 'error');
      zeroBars();
      void stop();
      return;
    }
    if (!playing()) {
      zeroBars();
      setStatus('PAUSED / IDLE', 'idle');
      tickTimer = setTimeout(frame, 280);
      return;
    }
    if (ytMuted()) {
      zeroBars();
      setStatus('YOUTUBE MUTED', 'muted');
      tickTimer = setTimeout(frame, 280);
      return;
    }
    try { analyser.getByteFrequencyData(sampleArray); }
    catch { zeroBars(); setStatus('AUDIO ERROR', 'error'); return; }
    const levels = calculateAudioBarLevels(sampleArray, bars.length);
    let max = 0;
    bars.forEach((bar, index) => {
      const level = levels[index];
      max = Math.max(max, level);
      bar.style.setProperty('--real-meter-level', level.toFixed(3));
    });
    const activeLedCount = Math.round(max * leds.length);
    leds.forEach((led, index) => {
      const active = index < activeLedCount;
      led.classList.toggle('is-active', active);
      led.style.setProperty('--real-led-alpha', active ? '.9' : '.12');
    });
    setStatus(max > 0.01 ? (sourceType === 'tab' ? 'LIVE TAB AUDIO' : 'LIVE ROOM MIC') : 'SILENT', max > .01 ? 'live' : 'muted');
    tickTimer = setTimeout(frame, 65);
  }

  function hideMenu() {
    if (menu) menu.hidden = true;
    openBtn?.setAttribute('aria-expanded', 'false');
  }
  function toggleMenu() {
    if (!menu || !openBtn || !nowInTv()) return;
    if (!menu.hidden) { hideMenu(); return; }
    menu.hidden = false;
    openBtn.setAttribute('aria-expanded', 'true');
    const trigger = openBtn.getBoundingClientRect();
    const measuredHeight = menu.getBoundingClientRect().height;
    const width = menu.getBoundingClientRect().width;
    menu.style.left = `${Math.max(8, Math.min(window.innerWidth - width - 8, trigger.left + trigger.width / 2 - width / 2))}px`;
    const topAbove = trigger.top - measuredHeight - 10;
    menu.style.top = `${topAbove >= 8 ? topAbove : Math.min(window.innerHeight - measuredHeight - 8, trigger.bottom + 10)}px`;
    tabBtn?.focus({preventScroll:true});
  }

  function sync() {
    updateButtons();
    if (!nowInTv()) {
      hideMenu();
      if (tickTimer) clearTimeout(tickTimer);
      tickTimer = 0;
      zeroBars();
      setStatus(sourceType ? 'AUDIO STANDBY' : 'AUDIO OFF');
      return;
    }
    if (sourceType === 'visual') {
      if (!tickTimer) tickTimer = setTimeout(frame, 0);
      return;
    }
    if (!stream || !analyser) {
      zeroBars();
      setStatus(pendingStatus || 'NO AUDIO SOURCE', pendingStatus ? 'error' : 'idle');
      return;
    }
    if (!tickTimer) tickTimer = setTimeout(frame, 0);
  }

  async function chooseVisual() {
    if (pending) return;
    const wasVisual = sourceType === 'visual';
    await stop();
    if (wasVisual) { sync(); return; }
    sourceType = 'visual';
    visualFrame = 0;
    setStatus('VISUAL ONLY · SIMULATED', 'visual');
    updateButtons();
    sync();
  }

  async function connect(kind) {
    if (pending) return;
    if (sourceType === kind) { await stop(); sync(); return; }
    if (!window.isSecureContext || !AudioContextCtor()) {
      setStatus('SECURE BROWSER REQUIRED', 'error');
      return;
    }
    pending = true;
    pendingStatus = '';
    updateButtons();
    // Request permission immediately in the real click handler, not after an await.
    let capturedPromise;
    try {
      if (kind === 'tab') {
        if (!navigator.mediaDevices?.getDisplayMedia) throw new Error('Tab audio capture is unsupported on this browser.');
        capturedPromise = navigator.mediaDevices.getDisplayMedia({video: true, audio: true, systemAudio: 'include'});
      } else {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Room microphone unavailable on this device.');
        capturedPromise = navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false, noiseSuppression:false, autoGainControl:false}, video:false});
      }
      const captured = await capturedPromise;
      if (!captured.getAudioTracks().length) {
        captured.getTracks().forEach(track => track.stop());
        throw new Error('No audio track. When sharing, choose this tab and enable Share tab audio.');
      }
      await stop();
      stream = captured;
      sourceType = kind;
      context = new (AudioContextCtor())({latencyHint:'interactive'});
      source = context.createMediaStreamSource(captured);
      analyser = context.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = .52;
      analyser.minDecibels = -88;
      analyser.maxDecibels = -17;
      sampleArray = new Uint8Array(analyser.frequencyBinCount);
      source.connect(analyser);  // NOT to destination, no audio echo / duplication.
      await context.resume();
      for (const track of captured.getTracks()) {
        track.addEventListener('ended', () => {
          if (stream === captured) { pendingStatus = 'AUDIO CAPTURE ENDED'; void stop().then(() => { pendingStatus = 'AUDIO CAPTURE ENDED'; sync(); }); }
        }, {once:true});
      }
      pendingStatus = '';
      setStatus(kind === 'tab' ? 'TAB AUDIO CONNECTED' : 'ROOM MIC CONNECTED', 'live');
    } catch (error) {
      const reason = String(error?.message || 'Audio permission unavailable').slice(0, 80);
      await stop();
      pendingStatus = reason;
      setStatus(pendingStatus, 'error');
    } finally {
      pending = false;
      updateButtons();
      sync();
    }
  }

  // Browser permission is requested only on real user clicks.
  openBtn?.addEventListener('click', toggleMenu);
  root.addEventListener('click', e => {
    if (menu && !menu.hidden && !menu.contains(e.target) && e.target !== openBtn) hideMenu();
  });
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu && !menu.hidden) { hideMenu(); openBtn?.focus({preventScroll:true}); }
  });
  window.addEventListener('resize', hideMenu);
  tabBtn?.addEventListener('click', () => { void connect('tab'); });
  micBtn?.addEventListener('click', () => { void connect('mic'); });
  visualBtn?.addEventListener('click', () => { void chooseVisual(); });
  root.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => { void stop(); });
  zeroBars();
  updateButtons();
  sync();
  return { sync, stop };
}

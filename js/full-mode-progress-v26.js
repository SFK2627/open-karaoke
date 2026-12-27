/**
 * Open Karaoke V26 - true YouTube Full Mode progress indicator.
 * Only uses YouTube IFrame Player API getCurrentTime/getDuration. No guessing.
 * Does not seek, control playback, or interact with Firebase.
 */
export function calculatePlaybackProgress(position, duration) {
  const time = Number(position);
  const length = Number(duration);
  if (!Number.isFinite(time) || !Number.isFinite(length) || length <= 0) {
    return { known: false, ratio: 0, elapsed: 0, remaining: 0 };
  }
  const elapsed = Math.min(length, Math.max(0, time));
  return { known: true, ratio: elapsed / length, elapsed, remaining: Math.max(0, length - elapsed) };
}

export function formatPlaybackTime(seconds) {
  const value = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const minutes = Math.floor(value / 60);
  const hours = Math.floor(minutes / 60);
  const mm = hours ? String(minutes % 60).padStart(2, '0') : String(minutes);
  return `${hours ? `${hours}:` : ''}${mm}:${String(value % 60).padStart(2, '0')}`;
}

export function initFullModeProgress({ getPlayer, getSong, root = document } = {}) {
  const body = root.body;
  const area = root.querySelector('#fullModeProgress');
  const fill = root.querySelector('#fullModeProgressFill');
  const handle = root.querySelector('#fullModeProgressHandle');
  const remainingLabel = root.querySelector('#fullModeProgressRemaining');
  if (!body || !area || !fill || !handle || !remainingLabel) return { sync() {}, stop() {} };
  let timer = 0;
  let lastSongId = '';
  let lastPercent = NaN;
  let lastRemainingText = '';

  const active = () => body.classList.contains('tv-mode') && body.classList.contains('tv-full-mode') && !root.hidden;
  const safeCall = (player, name) => {
    try { return Number(player?.[name]?.()); } catch { return NaN; }
  };
  function reset() {
    lastPercent = NaN;
    lastRemainingText = '';
    fill.style.width = '0%';
    handle.style.left = '0%';
    remainingLabel.textContent = '—';
    area.setAttribute('aria-valuenow', '0');
    area.setAttribute('aria-valuetext', 'Waiting for video duration');
  }
  function clear() {
    if (timer) window.clearTimeout(timer);
    timer = 0;
  }
  function tick() {
    timer = 0;
    if (!active()) { sync(); return; }
    const song = getSong?.();
    const songId = String(song?.queueItemId || song?.youtubeVideoId || '');
    if (!song || !songId) { sync(); return; }
    if (songId !== lastSongId) {
      reset();
      lastSongId = songId;
    }
    const player = getPlayer?.();
    // A newly queued song can briefly coexist with the previous video's API
    // state. Never report its time/duration as if it belonged to the new song.
    let mismatchedVideo = false;
    try {
      const loadedId = String(player?.getVideoData?.()?.video_id || '');
      const expectedId = String(song?.youtubeVideoId || '');
      mismatchedVideo = Boolean(loadedId && expectedId && loadedId !== expectedId);
    } catch {}
    const progress = mismatchedVideo
      ? calculatePlaybackProgress(0, 0)
      : calculatePlaybackProgress(safeCall(player, 'getCurrentTime'), safeCall(player, 'getDuration'));
    const pct = progress.known ? progress.ratio * 100 : 0;
    if (pct !== lastPercent) {
      const percentage = `${pct.toFixed(3)}%`;
      fill.style.width = percentage;
      handle.style.left = percentage;
      lastPercent = pct;
    }
    const remainingText = progress.known ? `−${formatPlaybackTime(progress.remaining)}` : '—';
    if (remainingText !== lastRemainingText) {
      remainingLabel.textContent = remainingText;
      lastRemainingText = remainingText;
    }
    area.setAttribute('aria-valuenow', String(Math.round(pct)));
    area.setAttribute('aria-valuetext', progress.known
      ? `${formatPlaybackTime(progress.elapsed)} elapsed, ${formatPlaybackTime(progress.remaining)} remaining`
      : 'Video duration unavailable');
    area.title = progress.known
      ? `${formatPlaybackTime(progress.elapsed)} / ${formatPlaybackTime(progress.elapsed + progress.remaining)} • ${formatPlaybackTime(progress.remaining)} remaining`
      : 'Waiting for YouTube video duration';
    const state = safeCall(player, 'getPlayerState');
    const playing = state === 1 || (!Number.isFinite(state) && song?.playbackState === 'playing');
    timer = window.setTimeout(tick, playing ? 240 : 600);
  }
  function sync() {
    clear();
    const song = getSong?.();
    const songId = String(song?.queueItemId || song?.youtubeVideoId || '');
    const visible = Boolean(active() && song && songId);
    area.hidden = !visible;
    if (!visible) {
      lastSongId = '';
      reset();
      return;
    }
    tick();
  }
  root.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', clear);
  sync();
  return { sync, stop: clear };
}

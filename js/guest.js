import { makeReactionGlyph as makeSharedReactionGlyph } from "./reaction-art-v16.js?v=20261227-v24-guest-solid";

// V24.1: Guest reactions always use the user's original full-color PNGs.
// The Host still handles the selected TV theme and Full Mode independently.
function makeReactionGlyph(emoji, options = {}) {
  return makeSharedReactionGlyph(emoji, { ...options, theme: 'original' });
}
function hydrateReactionButtons(root = document) {
  root.querySelectorAll('.guest-reaction-btn[data-reaction]').forEach(button => {
    const glyph = makeReactionGlyph(button.dataset.reaction, { animated: false });
    if (!glyph) return;
    button.querySelector('.ok-reaction-glyph')?.remove();
    button.querySelector('.ok-r15-fallback')?.remove();
    button.prepend(glyph);
  });
}
// Theme changes still update the surrounding Guest interface, but never
// recolor or replace the reaction artwork.
function syncReactionButtonTheme() {}

import { SHOUTOUTS, getShoutout, mountShoutoutChoices } from "./shoutouts-v18.js";
import { initPerformanceBudget, lowMemoryDevice } from "./performance-v11.js";
import {
  initFirebase,
  isFirebaseConfigured,
  ref,
  get,
  set,
  remove,
  onValue,
  onDisconnect,
  serverTimestamp,
  push
} from "./firebase.js?v=20261224-drag-reactions-v4";
import {
  extractYouTubeVideoId,
  youtubeThumbnail,
  sortQueueEntries,
  escapeHtml
} from "./queue.js?v=20260909-singerremote1";
import {
  isYouTubeSearchConfigured,
  createYouTubePlayer,
  youtubePlayerErrorMessage
} from "./youtube.js?v=20261108-queue-quota";
import { searchYouTubeVideosShared } from "./search-cache.js?v=20261108-queue-quota";

const GUEST_BUILD = "20260910-featurepack4";

function uniqueReservationId(guestId, videoId) {
  const randomPart = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID().replaceAll("-", "")
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 14)}`;
  return `${guestId}_${Date.now().toString(36)}_${randomPart}_${videoId}`;
}

initPerformanceBudget();

const joinPanel = document.querySelector("#joinPanel");
const roomPanel = document.querySelector("#roomPanel");
const joinForm = document.querySelector("#joinForm");
const sessionInput = document.querySelector("#sessionInput");
const nameInput = document.querySelector("#nameInput");
const guestMessage = document.querySelector("#guestMessage");
const configWarning = document.querySelector("#configWarning");
const connectionStatus = document.querySelector("#connectionStatus");
const displayName = document.querySelector("#displayName");
const displaySession = document.querySelector("#displaySession");
const roomHostStatus = document.querySelector("#roomHostStatus");
const roomGuestCount = document.querySelector("#roomGuestCount");
const leaveBtn = document.querySelector("#leaveBtn");
const reserveForm = document.querySelector("#reserveForm");
const reserveBtn = document.querySelector("#reserveBtn");
const reserveMessage = document.querySelector("#reserveMessage");
const songTitleInput = document.querySelector("#songTitleInput");
const youtubeInput = document.querySelector("#youtubeInput");
const reservationState = document.querySelector("#reservationState");
const reservationLockedNotice = document.querySelector("#reservationLockedNotice");
const guestQueue = document.querySelector("#guestQueue");
const mySongs = document.querySelector("#mySongs");
const queueCount = document.querySelector("#queueCount");
const queueTabBadge = document.querySelector("#queueTabBadge");
const mySongsTabBadge = document.querySelector("#mySongsTabBadge");
const queueTabButton = document.querySelector('[data-guest-tab="queue"]');
const mySongsTabButton = document.querySelector('[data-guest-tab="mine"]');
const guestNowTitle = document.querySelector("#guestNowTitle");
const guestNowBody = document.querySelector("#guestNowBody");
const guestPlaybackState = document.querySelector("#guestPlaybackState");
const guestOwnControls = document.querySelector("#guestOwnControls");
const guestPlayPauseBtn = document.querySelector("#guestPlayPauseBtn");
const guestSkipBtn = document.querySelector("#guestSkipBtn");
const youtubeSearchWarning = document.querySelector("#youtubeSearchWarning");
const searchForm = document.querySelector("#searchForm");
const searchInput = document.querySelector("#searchInput");
const searchBtn = document.querySelector("#searchBtn");
const searchMessage = document.querySelector("#searchMessage");
const searchResults = document.querySelector("#searchResults");
const previewModal = document.querySelector("#previewModal");
const previewFrame = document.querySelector("#previewFrame");
const previewTitle = document.querySelector("#previewTitle");
const previewChannel = document.querySelector("#previewChannel");
const previewReserveBtn = document.querySelector("#previewReserveBtn");
const closePreviewBtn = document.querySelector("#closePreviewBtn");
const guestMobileTabs = document.querySelector("#guestMobileTabs");
const guestTabButtons = [...document.querySelectorAll("[data-guest-tab]")];
const guestTabPanels = [...document.querySelectorAll("[data-guest-panel]")];
const guestThemeBadge = document.querySelector("#guestThemeBadge");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');
const guestWatchStage = document.querySelector("#guestWatchStage");
const watchEmpty = document.querySelector("#watchEmpty");
const watchTitle = document.querySelector("#watchTitle");
const watchSinger = document.querySelector("#watchSinger");
const watchRoleChip = document.querySelector("#watchRoleChip");
const watchSyncState = document.querySelector("#watchSyncState");
const watchTimeCurrent = document.querySelector("#watchTimeCurrent");
const watchTimeDuration = document.querySelector("#watchTimeDuration");
const watchProgressFill = document.querySelector("#watchProgressFill");
const watchResyncBtn = document.querySelector("#watchResyncBtn");
const watchFocusBtn = document.querySelector("#watchFocusBtn");
const watchSingerControls = document.querySelector("#watchSingerControls");
const watchPlayPauseBtn = document.querySelector("#watchPlayPauseBtn");
const watchSkipBtn = document.querySelector("#watchSkipBtn");
const watchNowSingerPreview = document.querySelector("#watchNowSingerPreview");
const watchNextSingerPreview = document.querySelector("#watchNextSingerPreview");
const dedicationInput = document.querySelector("#dedicationInput");
const guestReactionDock = document.querySelector("#guestReactionDock");
// Solid, always-visible SVG artwork; data-reaction values remain unchanged.
hydrateReactionButtons(guestReactionDock || document);
const guestShoutoutDock = document.querySelector("#guestShoutoutDock");
const guestEmojiTab = document.querySelector("#guestEmojiTab");
const guestWordsTab = document.querySelector("#guestWordsTab");
mountShoutoutChoices(guestShoutoutDock);
function selectCheerTab(next) {
  const words = next === 'words';
  guestReactionDock.hidden = words;
  guestShoutoutDock.hidden = !words;
  guestEmojiTab.setAttribute('aria-selected', String(!words));
  guestWordsTab.setAttribute('aria-selected', String(words));
  guestEmojiTab.tabIndex = words ? -1 : 0;
  guestWordsTab.tabIndex = words ? 0 : -1;
}
guestEmojiTab?.addEventListener('click', () => selectCheerTab('reactions'));
guestWordsTab?.addEventListener('click', () => selectCheerTab('words'));
for (const tab of [guestEmojiTab,guestWordsTab]) {
  tab?.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 'reactions' : event.key === 'End' ? 'words'
      : tab === guestEmojiTab ? 'words' : 'reactions';
    selectCheerTab(next);
    (next === 'words' ? guestWordsTab : guestEmojiTab).focus();
  });
}
const guestFloatShell = document.querySelector("#guestFloatShell");
const guestFloatButton = document.querySelector("#guestFloatButton");
const guestFloatHint = document.querySelector("#guestFloatHint");
const guestFloatPanel = document.querySelector("#guestFloatPanel");
const guestFloatModal = document.querySelector("#guestFloatModal");
const guestFloatBackdrop = document.querySelector("#guestFloatBackdrop");
const guestFloatClose = document.querySelector("#guestFloatClose");
const guestFloatLabel = document.querySelector("#guestFloatLabel");
const guestTurnAlert = document.querySelector("#guestTurnAlert");
const guestTurnAlertIcon = document.querySelector("#guestTurnAlertIcon");
const guestTurnAlertTitle = document.querySelector("#guestTurnAlertTitle");
const guestTurnAlertText = document.querySelector("#guestTurnAlertText");
const guestTurnAlertClose = document.querySelector("#guestTurnAlertClose");
const guestTurnStatus = document.querySelector("#guestTurnStatus");
const guestTurnStatusIcon = document.querySelector("#guestTurnStatusIcon");
const guestTurnStatusTitle = document.querySelector("#guestTurnStatusTitle");
const guestTurnStatusDetail = document.querySelector("#guestTurnStatusDetail");
const guestEnableNotifications = document.querySelector("#guestEnableNotifications");
const guestRejoinHint = document.querySelector("#guestRejoinHint");
const guestRecentSearches = document.querySelector("#guestRecentSearches");
const guestSearchHistory = document.querySelector("#guestSearchHistory");
const guestSelectedRoom = document.querySelector("#guestSelectedRoom");
const guestSelectedRoomCode = document.querySelector("#guestSelectedRoomCode");
const guestChangeRoom = document.querySelector("#guestChangeRoom");
const guestRoomField = document.querySelector("#guestRoomField");
const guestFeedbackToast = document.querySelector("#guestFeedbackToast");
const guestFeedbackText = document.querySelector("#guestFeedbackText");
const guestFeedbackAction = document.querySelector("#guestFeedbackAction");
const guestFeedbackClose = document.querySelector("#guestFeedbackClose");

const TV_THEME_IDS = new Set(["classic", "neon", "studio", "disco", "ocean", "christmas", "spider", "gold", "pink", "minimal", "maximal", "futuristic", "vector", "collage", "retro", "cyberpunk", "popart", "glass", "clay", "pixel", "editorial", "y2k", "swiss", "surreal", "bohemian", "victorian", "graffiti", "aurora", "handwritten"]);
const TV_THEME_LABELS = {
  classic: "Classic Videoke",
  neon: "Neon Night",
  studio: "Light Studio",
  disco: "Disco RGB",
  ocean: "Ocean Blue",
  christmas: "Christmas",
  spider: "Spider Hero",
  gold: "Gold Luxury",
  pink: "Pink Cute",
  minimal: "Minimalism",
  maximal: "Maximalism",
  futuristic: "Futuristic",
  vector: "Vector Art",
  collage: "Collage Art",
  retro: "Retro",
  cyberpunk: "Cyberpunk",
  popart: "Pop Art",
  glass: "Glass Morphism",
  clay: "Clay Style",
  pixel: "Pixel Art",
  editorial: "Editorial",
  y2k: "Y2K",
  swiss: "Swiss Design",
  surreal: "Surreal Design",
  bohemian: "Bohemian",
  victorian: "Victorian Style",
  graffiti: "Graffiti",
  aurora: "Aurora",
  handwritten: "Handwritten"
};
const TV_THEME_META_COLORS = {
  classic: "#090a0e",
  neon: "#08051a",
  studio: "#f7efe2",
  disco: "#170022",
  ocean: "#082b3a",
  christmas: "#0b2418",
  spider: "#071b36",
  gold: "#17120a",
  pink: "#3a1730",
  minimal: "#f2f1ed",
  maximal: "#43114f",
  futuristic: "#06131c",
  vector: "#143d6b",
  collage: "#e8dcc7",
  retro: "#5b321c",
  cyberpunk: "#0b0b12",
  popart: "#ffd93b",
  glass: "#18243e",
  clay: "#f4d7c9",
  pixel: "#111022",
  editorial: "#f4f0e8",
  y2k: "#d7e7f4",
  swiss: "#f7f7f5",
  surreal: "#331b63",
  bohemian: "#6f3f2f",
  victorian: "#241613",
  graffiti: "#191a20",
  aurora: "#071521",
  handwritten: "#f1ead8"
};

let db;
let user;
let activeSessionId = null;
let activeName = null;
let activeJoinedAt = null;
let guestRef = null;
let reservationsLocked = false;
let currentQueue = [];
let currentSong = null;
let currentSearchResults = new Map();
let previewVideo = null;
let lastSearchAt = 0;
let unsubscribeConnection = null;
let unsubscribeHost = null;
let unsubscribeGuestCount = null;
let unsubscribeSettings = null;
let unsubscribeQueue = null;
let unsubscribeCurrentSong = null;
let singerControlBusy = false;
let guestDisconnectAction = null;
let roomResyncTimer = null;
let roomResyncInFlight = false;
let roomListenerGeneration = 0;
let activeGuestTheme = "classic";
let guestThemeTransitionTimer = null;
let playbackSync = null;
let unsubscribePlaybackSync = null;
let unsubscribeServerTimeOffset = null;
let serverTimeOffsetMs = 0;
let watchPlayer = null;
let watchPlayerReady = false;
let watchLoadedVideoId = null;
let watchSyncTickTimer = null;
let watchIdleUnloadTimer = null;
let watchApplyTimer = null;
let watchFocusActive = false;
let watchWakeLock = null;
let watchLoadRetryTimer = null;
let watchLastLoadAttemptAt = 0;
let watchPlayerErrorCode = null;
let watchAutoplayBlocked = false;
let watchRecoveryAttempts = 0;
let watchRecoveryTimer = null;
let watchPlayerState = null;
let watchLoadStartedAt = 0;
let watchLastPlayCommandAt = 0;
let watchLastCorrectionAt = 0;
let watchAppliedPlaybackRate = 1;
// Keep short bursts fast, but cap sustained writes from a single phone.
// Each accepted tap creates its own RTDB child, never overwriting another tap.
const REACTION_BURST_WINDOW_MS = 2500;
const REACTION_BURST_MAX = 35;
const REACTION_EMOJIS = new Set(["👏", "❤️", "🔥", "🎤", "😂", "🤩", "🙌", "🎉", "💃", "💯"]);
let recentReactionTaps = [];
let reactionErrorNoticeAt = 0;
let lastTurnAwareness = "idle";
let turnAlertTimer = null;
let queueSnapshotReady = false;
let currentSongSnapshotReady = false;
let guestToastTimer = null;
const GUEST_SEARCH_HISTORY_KEY = "openKaraokeRecentSearches";
const GUEST_FLOAT_POSITION_KEY = "openKaraokeGuestFloatPositionV4";
// Precision thresholds are intentionally much tighter than the first Watch
// build. Soft drift is corrected by briefly nudging the muted Guest player's
// playback rate; larger drift uses a single seek. This avoids visible 1s+ lag
// without hammering YouTube while it is buffering.
const WATCH_SYNCED_DRIFT_SECONDS = 0.14;
const WATCH_RATE_NUDGE_DRIFT_SECONDS = 0.20;
const WATCH_HARD_SEEK_SECONDS = 0.58;
const WATCH_TARGET_LEAD_SECONDS = 0.08;
const WATCH_LOAD_GRACE_MS = 1500;
const WATCH_PLAY_RETRY_MS = 1200;
const WATCH_CORRECTION_COOLDOWN_MS = 850;
const WATCH_HEARTBEAT_STALE_MS = 4500;
const WATCH_MAX_AUTO_RECOVERY_ATTEMPTS = 2;
const WATCH_SYNC_TICK_MS = 300;

function normalizeGuestTheme(value) {
  return TV_THEME_IDS.has(value) ? value : "classic";
}

function savedGuestTheme() {
  return normalizeGuestTheme(localStorage.getItem("openKaraokeGuestTheme") || "classic");
}

function applyGuestTheme(theme, { animate = true } = {}) {
  const normalized = normalizeGuestTheme(theme);
  const changed = normalized !== activeGuestTheme;
  activeGuestTheme = normalized;
  document.body.dataset.tvTheme = normalized;
  document.body.dataset.guestTheme = normalized;
  localStorage.setItem("openKaraokeGuestTheme", normalized);
  syncReactionButtonTheme(guestReactionDock || document);

  if (guestThemeBadge) guestThemeBadge.textContent = TV_THEME_LABELS[normalized] || "Karaoke Theme";
  if (themeColorMeta) themeColorMeta.setAttribute("content", TV_THEME_META_COLORS[normalized] || "#0b1020");

  if (changed && animate) {
    document.body.classList.remove("guest-theme-switching");
    void document.body.offsetWidth;
    document.body.classList.add("guest-theme-switching");
    window.clearTimeout(guestThemeTransitionTimer);
    guestThemeTransitionTimer = window.setTimeout(() => {
      document.body.classList.remove("guest-theme-switching");
    }, 680);
  }
}

function normalizeSession(value) {
  let raw = String(value || "").trim();
  if (!raw) return "";

  // QR scanners can pass either the room code, a full URL, or an encoded URL.
  for (let i = 0; i < 2; i += 1) {
    try {
      const decoded = decodeURIComponent(raw);
      if (decoded === raw) break;
      raw = decoded;
    } catch {
      break;
    }
  }

  try {
    if (/^https?:\/\//i.test(raw)) {
      const parsed = new URL(raw);
      raw = parsed.searchParams.get("session") || raw;
    }
  } catch {
    // Keep the original value and normalize it below.
  }

  let code = raw
    .trim()
    .toUpperCase()
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/\s+/g, "");

  if (code && !code.startsWith("KARAOKE-")) code = `KARAOKE-${code}`;
  return code;
}

function isValidSessionCode(value) {
  return /^KARAOKE-[A-Z0-9]{4,12}$/.test(String(value || ""));
}

function setMessage(element, text, type = "") {
  element.textContent = text;
  element.className = `form-message ${type}`.trim();
}

function setConnection(isOnline) {
  connectionStatus.textContent = isOnline ? "Online" : "Offline";
  connectionStatus.dataset.state = isOnline ? "online" : "offline";
}

function scheduleIdleWatchRelease() {
  window.clearTimeout(watchIdleUnloadTimer);
  watchIdleUnloadTimer = null;
  if (!lowMemoryDevice || !watchPlayer || watchFocusActive) return;
  watchIdleUnloadTimer = window.setTimeout(() => {
    watchIdleUnloadTimer = null;
    if (!activeSessionId || watchFocusActive || document.body.dataset.guestSection === "watch") return;
    rebuildWatchPlayer({ preserveRecoveryCount: false });
    // A new muted player is created only if the guest returns to Watch.
  }, 45000);
}

function setGuestTab(tabName, { scroll = false } = {}) {
  // Guest sections are private until this browser has actually joined a room.
  if (!activeSessionId || document.body.dataset.guestJoined !== "true") return;
  const valid = ["watch", "search", "queue", "mine"].includes(tabName) ? tabName : "watch";
  document.body.dataset.guestSection = valid;
  guestTabButtons.forEach(button => {
    const active = button.dataset.guestTab === valid;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
  });
  guestTabPanels.forEach(panel => {
    const active = panel.dataset.guestPanel === valid;
    panel.classList.toggle("is-active", active);
  });
  if (valid === "watch") {
    window.clearTimeout(watchIdleUnloadTimer);
    watchIdleUnloadTimer = null;
    ensureWatchPlayer().then(() => forceWatchResync()).catch(error => console.debug("Watch player init:", error?.message || error));
  } else if (watchPlayerReady && watchPlayer && !watchFocusActive) {
    // Save mobile data/CPU when the guest is using Search/Queue/My Songs.
    try { watchPlayer.pauseVideo?.(); } catch {}
    scheduleIdleWatchRelease();
  }
  if (scroll && window.matchMedia("(max-width: 620px)").matches) {
    const panel = guestTabPanels.find(item => item.dataset.guestPanel === valid);
    panel?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function cleanDedication(value) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, 80);
}

function showGuestToast(message, { action = false, error = false } = {}) {
  if (!guestFeedbackToast || !guestFeedbackText) return;
  window.clearTimeout(guestToastTimer);
  guestFeedbackText.textContent = message;
  guestFeedbackToast.dataset.kind = error ? "error" : "success";
  if (guestFeedbackAction) guestFeedbackAction.hidden = !action;
  guestFeedbackToast.hidden = false;
  guestFeedbackToast.classList.add("is-visible");
  guestToastTimer = window.setTimeout(() => {
    guestFeedbackToast.classList.remove("is-visible");
    guestFeedbackToast.hidden = true;
  }, error ? 6000 : 5200);
}

function updateNotificationButton() {
  if (!guestEnableNotifications) return;
  const available = "Notification" in window && window.isSecureContext;
  guestEnableNotifications.hidden = !available || Notification.permission !== "default";
}

function readRecentSearches() {
  try {
    const value = JSON.parse(localStorage.getItem(GUEST_SEARCH_HISTORY_KEY) || "[]");
    return Array.isArray(value) ? value.filter(v => typeof v === "string" && v.length <= 100).slice(0, 5) : [];
  } catch { return []; }
}

function drawRecentSearches() {
  if (!guestRecentSearches) return;
  guestRecentSearches.replaceChildren();
  const recent = readRecentSearches().slice(0, 3);
  guestSearchHistory.hidden = recent.length === 0;
  if (!recent.length) return;
  recent.forEach(query => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.recentQuery = query;
    button.title = query;
    button.textContent = query;
    guestRecentSearches.append(button);
  });
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "guest-clear-searches";
  clear.dataset.clearSearches = "";
  clear.textContent = "Clear";
  guestRecentSearches.append(clear);
}

function saveRecentSearch(query) {
  const normalized = String(query || "").trim();
  if (!normalized) return;
  const next = [normalized, ...readRecentSearches().filter(item => item.toLowerCase() !== normalized.toLowerCase())].slice(0, 3);
  try { localStorage.setItem(GUEST_SEARCH_HISTORY_KEY, JSON.stringify(next)); } catch {}
  drawRecentSearches();
}

function updateGuestSingerPreview() {
  const waiting = currentQueue.filter(([, item]) => item?.status === "waiting");
  if (watchNowSingerPreview) watchNowSingerPreview.textContent = currentSong?.singerName || "—";
  if (watchNextSingerPreview) watchNextSingerPreview.textContent = waiting[0]?.[1]?.singerName || "Waiting…";
}

function showTurnAlert(kind) {
  if (!guestTurnAlert) return;
  window.clearTimeout(turnAlertTimer);
  const yourTurn = kind === "turn";
  if (guestTurnAlertIcon) guestTurnAlertIcon.textContent = yourTurn ? "🎤" : "🔔";
  if (guestTurnAlertTitle) guestTurnAlertTitle.textContent = yourTurn ? "YOUR TURN!" : "You’re next!";
  if (guestTurnAlertText) guestTurnAlertText.textContent = yourTurn ? "Your song is playing now." : "Get ready — one song before your turn.";
  guestTurnAlert.dataset.kind = kind;
  guestTurnAlert.hidden = false;
  guestTurnAlert.classList.remove("is-showing");
  void guestTurnAlert.offsetWidth;
  guestTurnAlert.classList.add("is-showing");
  try {
    navigator.vibrate?.(yourTurn ? [220, 90, 220, 90, 360] : [160, 80, 190]);
  } catch {}
  // Browser notifications are opt-in, and may not appear when the browser is closed.
  // Always keep the in-app alert as the reliable fallback.
  if (document.hidden && "Notification" in window && Notification.permission === "granted") {
    try {
      const notification = new Notification(yourTurn ? "🎤 It's your turn!" : "🔔 You're next!", {
        body: yourTurn ? `Your karaoke song is playing now.` : "Get ready, you're up after this song.",
        tag: `karaoke-${activeSessionId}-${kind}`
      });
      notification.onclick = () => { window.focus(); notification.close(); };
    } catch (error) { console.debug("Background notification unavailable:", error); }
  }
  turnAlertTimer = window.setTimeout(() => {
    guestTurnAlert.classList.remove("is-showing");
    window.setTimeout(() => { if (guestTurnAlert) guestTurnAlert.hidden = true; }, 220);
  }, yourTurn ? 9000 : 7000);
}

function updateTurnAwareness() {
  updateGuestSingerPreview();
  if (!queueSnapshotReady || !currentSongSnapshotReady || !user?.uid || !activeSessionId) return;
  const waiting = currentQueue.filter(([, item]) => item?.status === "waiting");
  const myIndex = waiting.findIndex(([, item]) => item?.guestId === user.uid);
  const mineCount = waiting.filter(([, item]) => item?.guestId === user.uid).length;
  let stateKey = "idle";
  let alertKind = null;
  let icon = "♪";
  let title = "Ready for karaoke?";
  let detail = "Reserve a song to see your place in the queue.";
  let state = "idle";
  if (currentSong?.guestId === user.uid) {
    alertKind = "turn";
    stateKey = `turn:${currentSong.queueItemId || currentSong.youtubeVideoId || "current"}`;
    icon = "🎤";
    title = "YOUR TURN — YOU'RE SINGING!";
    detail = currentSong.title || "Your song is playing now.";
    state = "turn";
  } else if (myIndex >= 0) {
    icon = myIndex === 0 ? "🔔" : "🎵";
    title = myIndex === 0 ? (currentSong ? "YOU'RE NEXT!" : "YOU'RE FIRST IN LINE!") : `Your next song is #${myIndex + 1}`;
    detail = `${waiting[myIndex][1]?.title || "Reserved song"}${mineCount > 1 ? ` · ${mineCount} songs reserved` : ""}`;
    state = myIndex === 0 ? "next" : "waiting";
    if (currentSong && myIndex === 0) {
      alertKind = "next";
      stateKey = `next:${waiting[0][0]}`;
    }
  }
  if (guestTurnStatus) guestTurnStatus.dataset.status = state;
  if (guestTurnStatusIcon) guestTurnStatusIcon.textContent = icon;
  if (guestTurnStatusTitle) guestTurnStatusTitle.textContent = title;
  if (guestTurnStatusDetail) guestTurnStatusDetail.textContent = detail;
  setFloatingTurnLabel(state, title);
  if (stateKey !== lastTurnAwareness) {
    lastTurnAwareness = stateKey;
    if (alertKind) showTurnAlert(alertKind);
  }
}

// V4: A floating control is available on every Guest section after joining.
// Positions are stored as viewport ratios so rotation and device changes remain safe.
let floatPosition = null;
let floatDrag = null;
let floatSuppressClickUntil = 0;
let floatPanelOpen = false;
let floatResizeRaf = 0;
// Shared per-browser onboarding flag: not tied to a Firebase room or user.
// Dismissing happens ONLY when a real click/keyboard activation opens controls.
const FLOAT_HINT_SEEN_KEY = "openKaraokeFloatHintSeenV16";
let floatHintSeen = false;
try { floatHintSeen = localStorage.getItem(FLOAT_HINT_SEEN_KEY) === "1"; } catch {}
function dismissFloatHint() {
  if (floatHintSeen) return;
  floatHintSeen = true;
  if (guestFloatHint) guestFloatHint.hidden = true;
  try { localStorage.setItem(FLOAT_HINT_SEEN_KEY, "1"); } catch {}
}
// The visual circle never affects the 60x60 draggable button. Reposition only
// the decorative SVG to keep curved copy inside the visible viewport.
function arrangeFloatHint(x, y) {
  if (!guestFloatHint || guestFloatHint.hidden || !guestFloatButton) return;
  const v = floatViewport();
  const idealX = x - 28, idealY = y - 28;
  const xMax = v.x + v.width - 120;
  const yMax = v.y + v.height - 120;
  const targetX = clampFloat(idealX, v.x + 4, Math.max(v.x + 4, xMax));
  const targetY = clampFloat(idealY, v.y + 4, Math.max(v.y + 4, yMax));
  guestFloatButton.style.setProperty("--hint-shift-x", `${Math.round(targetX - idealX)}px`);
  guestFloatButton.style.setProperty("--hint-shift-y", `${Math.round(targetY - idealY)}px`);
}

function floatViewport() {
  const visual = window.visualViewport;
  return {
    x: visual?.offsetLeft || 0,
    y: visual?.offsetTop || 0,
    width: visual?.width || window.innerWidth,
    height: visual?.height || window.innerHeight
  };
}

function floatLimits() {
  const v = floatViewport();
  const width = guestFloatButton?.offsetWidth || 60;
  const height = guestFloatButton?.offsetHeight || 60;
  const margin = 10;
  const tabSpace = window.innerWidth <= 620 && document.body.dataset.guestJoined === "true" ? 78 : 12;
  const x0 = v.x + margin;
  const y0 = v.y + Math.min(55, Math.max(12, v.height / 8));
  return {
    x0, y0,
    x1: Math.max(x0, v.x + v.width - width - margin),
    y1: Math.max(y0, v.y + v.height - height - tabSpace),
    viewport: v
  };
}

function clampFloat(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function floatPositionFromRatios() {
  const limits = floatLimits();
  if (!floatPosition) return { x: limits.x1, y: limits.y1 };
  return {
    x: limits.x0 + (limits.x1 - limits.x0) * clampFloat(floatPosition.x, 0, 1),
    y: limits.y0 + (limits.y1 - limits.y0) * clampFloat(floatPosition.y, 0, 1)
  };
}

function storeFloatPosition(x, y, persist = false) {
  const limits = floatLimits();
  const safeX = clampFloat(x, limits.x0, limits.x1);
  const safeY = clampFloat(y, limits.y0, limits.y1);
  floatPosition = {
    x: limits.x1 > limits.x0 ? (safeX - limits.x0) / (limits.x1 - limits.x0) : 1,
    y: limits.y1 > limits.y0 ? (safeY - limits.y0) / (limits.y1 - limits.y0) : 1
  };
  if (guestFloatShell) {
    guestFloatShell.style.left = `${safeX}px`;
    guestFloatShell.style.top = `${safeY}px`;
    arrangeFloatHint(safeX, safeY);
  }
  if (persist) {
    try { localStorage.setItem(GUEST_FLOAT_POSITION_KEY, JSON.stringify(floatPosition)); } catch {}
  }
}

function arrangeFloat() {
  if (!guestFloatShell || guestFloatShell.hidden) return;
  const p = floatPositionFromRatios();
  guestFloatShell.style.left = `${p.x}px`;
  guestFloatShell.style.top = `${p.y}px`;
  arrangeFloatHint(p.x, p.y);
}

function setFloatOpen(open) {
  if (!guestFloatShell || guestFloatShell.hidden || !guestFloatPanel || !guestFloatModal) return;
  floatPanelOpen = Boolean(open);
  guestFloatModal.hidden = !floatPanelOpen;
  guestFloatPanel.hidden = !floatPanelOpen;
  document.body.classList.toggle("guest-float-modal-open", floatPanelOpen);
  guestFloatButton.setAttribute("aria-expanded", String(floatPanelOpen));
  guestFloatShell.classList.toggle("is-open", floatPanelOpen);
  if (floatPanelOpen) {
    dismissFloatHint();
    // Focus stays in the fixed, centered modal, even if the launcher was dragged.
    guestFloatClose?.focus({ preventScroll: true });
  } else {
    guestFloatButton.focus({ preventScroll: true });
  }
}

function showFloatingController(show) {
  if (!guestFloatShell || !guestFloatPanel || !guestFloatModal) return;
  if (!show) {
    floatPanelOpen = false;
    floatDrag = null;
    guestFloatPanel.hidden = true;
    guestFloatModal.hidden = true;
    guestFloatShell.hidden = true;
    document.body.classList.remove("guest-float-modal-open");
    guestFloatShell.classList.remove("is-open");
    guestFloatButton.setAttribute("aria-expanded", "false");
    return;
  }
  guestFloatShell.hidden = false;
  if (guestFloatHint) guestFloatHint.hidden = floatHintSeen;
  arrangeFloat();
}

function setFloatingTurnLabel(state, title) {
  if (!guestFloatLabel || !guestFloatButton) return;
  let label = "React & Turn";
  if (state === "turn") label = "Your Turn!";
  else if (state === "next") label = "You're Next!";
  else if (state === "waiting") label = String(title).replace(/^Your next song is /, "Song ");
  guestFloatLabel.textContent = label;
  guestFloatShell.dataset.turn = state;
  guestFloatButton.setAttribute("aria-label", `${label}. Tap for karaoke controls; drag to move.`);
  arrangeFloat();
}

try {
  const saved = JSON.parse(localStorage.getItem(GUEST_FLOAT_POSITION_KEY) || "null");
  if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
    floatPosition = { x: clampFloat(saved.x, 0, 1), y: clampFloat(saved.y, 0, 1) };
  }
} catch {}

guestFloatButton?.addEventListener("pointerdown", event => {
  if (event.button !== 0 || guestFloatShell.hidden) return;
  const rect = guestFloatButton.getBoundingClientRect();
  floatDrag = {
    id: event.pointerId, x: event.clientX, y: event.clientY,
    startLeft: rect.left, startTop: rect.top, moved: false
  };
  try { guestFloatButton.setPointerCapture(event.pointerId); } catch {}
});
guestFloatButton?.addEventListener("pointermove", event => {
  if (!floatDrag || event.pointerId !== floatDrag.id) return;
  const dx = event.clientX - floatDrag.x;
  const dy = event.clientY - floatDrag.y;
  if (!floatDrag.moved && Math.hypot(dx, dy) < 7) return;
  floatDrag.moved = true;
  event.preventDefault();
  storeFloatPosition(floatDrag.startLeft + dx, floatDrag.startTop + dy);
});
function finishFloatDrag(event) {
  if (!floatDrag || event.pointerId !== floatDrag.id) return;
  if (floatDrag.moved) {
    floatSuppressClickUntil = Date.now() + 450;
    const p = floatPositionFromRatios();
    storeFloatPosition(p.x, p.y, true);
  }
  floatDrag = null;
  try { guestFloatButton?.releasePointerCapture(event.pointerId); } catch {}
}
guestFloatButton?.addEventListener("pointerup", finishFloatDrag);
guestFloatButton?.addEventListener("pointercancel", finishFloatDrag);
guestFloatButton?.addEventListener("lostpointercapture", event => {
  if (floatDrag?.id === event.pointerId) floatDrag = null;
});
guestFloatButton?.addEventListener("click", event => {
  if (Date.now() < floatSuppressClickUntil) {
    event.preventDefault();
    return;
  }
  setFloatOpen(!floatPanelOpen);
});
guestFloatButton?.addEventListener("keydown", event => {
  if (!event.altKey || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  const pos = floatPositionFromRatios();
  storeFloatPosition(pos.x + (event.key === "ArrowRight" ? 20 : event.key === "ArrowLeft" ? -20 : 0),
    pos.y + (event.key === "ArrowDown" ? 20 : event.key === "ArrowUp" ? -20 : 0), true);
});
guestFloatClose?.addEventListener("click", () => setFloatOpen(false));
guestFloatBackdrop?.addEventListener("click", () => setFloatOpen(false));
document.addEventListener("keydown", event => {
  if (!floatPanelOpen) return;
  if (event.key === "Escape") {
    event.preventDefault();
    setFloatOpen(false);
  } else if (event.key === "Tab") {
    // Keep keyboard/switch users inside the modal until they close it.
    const focusables = [...guestFloatPanel.querySelectorAll('button:not([hidden]):not(:disabled), a[href], [tabindex="0"]')]
      .filter(el => el.getClientRects().length > 0);
    if (!focusables.length) { event.preventDefault(); guestFloatPanel.focus(); return; }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});

const requestFloatArrange = () => {
  if (floatResizeRaf) cancelAnimationFrame(floatResizeRaf);
  floatResizeRaf = requestAnimationFrame(() => { floatResizeRaf = 0; arrangeFloat(); });
};
window.addEventListener("resize", requestFloatArrange);
window.visualViewport?.addEventListener("resize", requestFloatArrange);
window.visualViewport?.addEventListener("scroll", requestFloatArrange);

function canSendCheer() {
  if (!activeSessionId || !db || !user?.uid || !activeName || roomPanel?.hidden) return false;
  const now = Date.now();
  recentReactionTaps = recentReactionTaps.filter(time => now - time < REACTION_BURST_WINDOW_MS);
  if (recentReactionTaps.length >= REACTION_BURST_MAX) return false;
  recentReactionTaps.push(now);
  return true;
}

function sendLiveReaction(emoji) {
  if (!REACTION_EMOJIS.has(emoji) || !canSendCheer()) return null;
  // Firebase push IDs are unique across phones and rapid clicks. No lost taps
  // from concurrent writes to the same guest's old /reactions/$uid record.
  const eventRef = push(ref(db, `sessions/${activeSessionId}/reactions`));
  return set(eventRef, {
    emoji,
    guestId: user.uid,
    singerName: activeName,
    createdAt: serverTimestamp()
  });
}

function sendLiveShoutout(id) {
  if (!getShoutout(id) || !canSendCheer()) return null;
  const eventRef=push(ref(db, `sessions/${activeSessionId}/shoutouts`));
  return set(eventRef, {
    id,
    guestId: user.uid,
    singerName: activeName,
    createdAt: serverTimestamp()
  });
}

function animateGuestReactionTap(button, emoji) {
  if (!button) return;
  // Optimistic, local visual feedback: never wait for the network round trip.
  const bubble = document.createElement("span");
  bubble.className = "guest-reaction-tap-bubble";
  const glyph = makeReactionGlyph(emoji);
  if (glyph) bubble.appendChild(glyph);
  bubble.setAttribute("aria-hidden", "true");
  bubble.style.setProperty("--tap-drift", `${Math.round((Math.random() - .5) * 48)}px`);
  button.appendChild(bubble);
  while (button.querySelectorAll(".guest-reaction-tap-bubble").length > 8) {
    button.querySelector(".guest-reaction-tap-bubble")?.remove();
  }
  bubble.addEventListener("animationend", () => bubble.remove(), { once: true });
  window.setTimeout(() => bubble.remove(), 1000);
}

function renderQueue() {
  const waiting = currentQueue.filter(([, item]) => item?.status === "waiting");
  const mine = waiting.filter(([, item]) => item.guestId === user?.uid);
  const positions = new Map(waiting.map(([id], index) => [id, index + 1]));
  queueCount.textContent = `${waiting.length} ${waiting.length === 1 ? "song" : "songs"}`;
  if (queueTabBadge) {
    queueTabBadge.textContent = String(waiting.length);
    queueTabBadge.dataset.empty = String(waiting.length === 0);
    queueTabBadge.setAttribute("aria-label", `${waiting.length} ${waiting.length === 1 ? "song" : "songs"} in queue`);
  }
  if (mySongsTabBadge) {
    mySongsTabBadge.textContent = String(mine.length);
    mySongsTabBadge.dataset.empty = String(mine.length === 0);
    mySongsTabBadge.setAttribute("aria-label", `${mine.length} of your waiting ${mine.length === 1 ? "song" : "songs"}`);
  }
  if (queueTabButton) queueTabButton.setAttribute("aria-label", `Queue, ${waiting.length} ${waiting.length === 1 ? "song" : "songs"}`);
  if (mySongsTabButton) mySongsTabButton.setAttribute("aria-label", `My Songs, ${mine.length} waiting`);

  if (!waiting.length) {
    guestQueue.className = "song-list empty-state";
    guestQueue.textContent = currentSong ? "No more songs waiting after the current song." : "No songs reserved yet.";
  } else {
    guestQueue.className = "song-list";
    guestQueue.innerHTML = waiting.map(([id, item], index) => {
      const isMine = item.guestId === user?.uid;
      return `
        <div class="song-item ${isMine ? "is-mine" : ""}">
          <div class="song-position">${index + 1}</div>
          <img class="song-thumb" src="${escapeHtml(item.thumbnail)}" alt="" loading="lazy" decoding="async">
          <div class="song-info">
            <strong>${escapeHtml(item.title)}</strong>
            <span>👤 ${escapeHtml(item.singerName)} ${isMine ? '<b class="mine-badge">YOU</b>' : ""}</span>
            ${item.dedication ? `<small class="song-dedication">💬 ${escapeHtml(item.dedication)}</small>` : ""}
          </div>
        </div>`;
    }).join("");
  }

  if (!mine.length) {
    mySongs.className = "song-list empty-state";
    mySongs.textContent = "You have no waiting songs.";
  } else {
    mySongs.className = "song-list";
    mySongs.innerHTML = mine.map(([id, item]) => {
      const overallIndex = positions.get(id) || 0;
      return `
        <div class="song-item my-song-item">
          <img class="song-thumb" src="${escapeHtml(item.thumbnail)}" alt="" loading="lazy" decoding="async">
          <div class="song-info">
            <strong>${escapeHtml(item.title)}</strong>
            <span>#${overallIndex} in queue</span>
            ${item.dedication ? `<small class="song-dedication">💬 ${escapeHtml(item.dedication)}</small>` : ""}
          </div>
          <button class="btn btn-danger btn-small" data-cancel-song="${escapeHtml(id)}">Cancel</button>
        </div>`;
    }).join("");
  }
  updateTurnAwareness();
}

function renderSingerControls(state = "idle") {
  const ownsCurrentSong = Boolean(currentSong && user?.uid && currentSong.guestId === user.uid);
  guestOwnControls.hidden = !ownsCurrentSong;
  if (watchSingerControls) watchSingerControls.hidden = !ownsCurrentSong;

  if (!ownsCurrentSong) {
    singerControlBusy = false;
    guestPlayPauseBtn.disabled = false;
    guestSkipBtn.disabled = false;
    guestSkipBtn.textContent = "⏭ Skip My Song";
    if (watchPlayPauseBtn) { watchPlayPauseBtn.disabled = false; watchPlayPauseBtn.textContent = "▶ Play"; watchPlayPauseBtn.dataset.action = "play"; }
    if (watchSkipBtn) { watchSkipBtn.disabled = false; watchSkipBtn.textContent = "⏭ Skip My Song"; }
    return;
  }

  const isPlaying = state === "playing";
  const playPauseText = isPlaying ? "⏸ Pause" : "▶ Play";
  const playPauseAction = isPlaying ? "pause" : "play";
  guestPlayPauseBtn.textContent = playPauseText;
  guestPlayPauseBtn.dataset.action = playPauseAction;
  guestPlayPauseBtn.disabled = singerControlBusy;
  guestSkipBtn.disabled = singerControlBusy;
  guestSkipBtn.textContent = singerControlBusy ? "Please wait…" : "⏭ Skip My Song";

  if (watchPlayPauseBtn) {
    watchPlayPauseBtn.textContent = playPauseText;
    watchPlayPauseBtn.dataset.action = playPauseAction;
    watchPlayPauseBtn.disabled = singerControlBusy;
  }
  if (watchSkipBtn) {
    watchSkipBtn.disabled = singerControlBusy;
    watchSkipBtn.textContent = singerControlBusy ? "Please wait…" : "⏭ Skip My Song";
  }
}
function singerRequestId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID().replaceAll("-", "");
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

async function sendSingerControl(action) {
  if (!activeSessionId || !user?.uid || !currentSong) {
    throw new Error("No active song to control.");
  }
  if (currentSong.guestId !== user.uid) {
    throw new Error("You can only control your own current song.");
  }
  if (!["play", "pause", "skip"].includes(action)) {
    throw new Error("Invalid singer control.");
  }

  const requestId = singerRequestId();
  const requestRef = ref(db, `sessions/${activeSessionId}/controlRequests/${user.uid}/${requestId}`);
  await set(requestRef, {
    action,
    queueItemId: currentSong.queueItemId,
    requestId,
    createdAt: Date.now()
  });
}

function formatWatchTime(value) {
  const seconds = Math.max(0, Math.floor(Number(value) || 0));
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function serverNowMs() {
  return Date.now() + Number(serverTimeOffsetMs || 0);
}

function expectedWatchPosition(sync = playbackSync, stateOverride = null) {
  if (!sync || !Number.isFinite(Number(sync.position))) return 0;
  let position = Math.max(0, Number(sync.position));
  const effectiveState = stateOverride || sync.state;
  // `capturedAt` is generated on the Host from Firebase's server-time offset at
  // the same moment getCurrentTime() is sampled. Fall back to updatedAt for
  // rooms still running an older Host build.
  const anchorTime = Number.isFinite(Number(sync.capturedAt))
    ? Number(sync.capturedAt)
    : Number(sync.updatedAt);
  if (effectiveState === "playing" && Number.isFinite(anchorTime)) {
    const elapsed = Math.max(0, (serverNowMs() - anchorTime) / 1000);
    position += elapsed * (Number(sync.rate) || 1);
    // Aim a few frames ahead to compensate for the local seek/play command
    // taking effect after this calculation. The player is muted, so this does
    // not create echo or audio artifacts.
    position += WATCH_TARGET_LEAD_SECONDS;
  }
  const duration = Number(sync.duration) || 0;
  if (duration > 0) position = Math.min(duration, position);
  return position;
}

function resetWatchPlaybackRate() {
  if (!watchPlayerReady || !watchPlayer) {
    watchAppliedPlaybackRate = 1;
    return;
  }
  if (Math.abs(watchAppliedPlaybackRate - 1) < 0.001) return;
  try { watchPlayer.setPlaybackRate?.(1); } catch {}
  watchAppliedPlaybackRate = 1;
}

function setWatchCatchupRate(signedDrift) {
  if (!watchPlayerReady || !watchPlayer) return false;
  // signedDrift = local - expected. Negative means the phone is behind.
  const wanted = signedDrift < 0 ? 1.25 : 0.75;
  let available = [];
  try { available = watchPlayer.getAvailablePlaybackRates?.() || []; } catch {}
  if (!Array.isArray(available) || !available.includes(wanted)) return false;
  if (Math.abs(watchAppliedPlaybackRate - wanted) < 0.001) return true;
  try {
    watchPlayer.setPlaybackRate?.(wanted);
    watchAppliedPlaybackRate = wanted;
    return true;
  } catch {
    return false;
  }
}

function setWatchSyncUi(state, text) {
  if (!watchSyncState) return;
  if (watchSyncState.dataset.state !== state) watchSyncState.dataset.state = state;
  if (watchSyncState.textContent !== text) watchSyncState.textContent = text;
}

function updateWatchSongInfo() {
  // This runs on the 300ms Watch tick. Avoid repeatedly parsing/replacing
  // the entire placeholder DOM or resetting unchanged labels each tick.
  const song = currentSong;
  const setText = (element, value) => {
    if (element && element.textContent !== value) element.textContent = value;
  };
  const setPlaceholder = markup => {
    if (watchEmpty && watchEmpty.innerHTML !== markup) watchEmpty.innerHTML = markup;
  };
  if (!song) {
    setText(watchTitle, "Waiting for a song…");
    setText(watchSinger, "No singer yet");
    if (watchRoleChip) {
      setText(watchRoleChip, "👀 WATCHING LIVE");
      if (watchRoleChip.dataset.role !== "viewer") watchRoleChip.dataset.role = "viewer";
    }
    if (watchEmpty) {
      if (watchEmpty.hidden) watchEmpty.hidden = false;
      setPlaceholder('<span class="guest-watch-empty-icon">🎤</span><strong>Waiting for the Host</strong><small>The karaoke video will appear here automatically.</small>');
    }
    setText(watchTimeCurrent, "0:00");
    setText(watchTimeDuration, "0:00");
    if (watchProgressFill && watchProgressFill.style.width !== "0%") watchProgressFill.style.width = "0%";
    setWatchSyncUi("idle", "WAITING");
    return;
  }

  setText(watchTitle, song.title || "Untitled song");
  setText(watchSinger, `Reserved by ${song.singerName || "Guest"}`);
  const ownsSong = Boolean(user?.uid && song.guestId === user.uid);
  if (watchRoleChip) {
    setText(watchRoleChip, ownsSong ? "🎤 YOUR TURN" : "👀 WATCHING LIVE");
    const role = ownsSong ? "singer" : "viewer";
    if (watchRoleChip.dataset.role !== role) watchRoleChip.dataset.role = role;
  }
  if (watchEmpty && (!watchPlayerReady || watchLoadedVideoId !== song.youtubeVideoId)) {
    if (watchEmpty.hidden) watchEmpty.hidden = false;
    setPlaceholder('<span class="guest-watch-empty-icon">↻</span><strong>Syncing live display…</strong><small>Matching this phone to the karaoke TV.</small>');
  }
}

function ensureWatchPlayerMount() {
  let mount = document.querySelector("#guestWatchPlayer");
  if (mount) return mount;
  if (!guestWatchStage) return null;
  mount = document.createElement("div");
  mount.id = "guestWatchPlayer";
  mount.className = "guest-watch-player";
  mount.setAttribute("aria-label", "Synchronized karaoke video");
  guestWatchStage.insertBefore(mount, watchEmpty || guestWatchStage.firstChild);
  return mount;
}

function clearWatchPlayerError() {
  watchPlayerErrorCode = null;
  watchAutoplayBlocked = false;
}

function rebuildWatchPlayer({ preserveRecoveryCount = true } = {}) {
  window.clearTimeout(watchLoadRetryTimer);
  watchLoadRetryTimer = null;
  try { watchPlayer?.destroy?.(); } catch {}
  watchPlayer = null;
  watchPlayerReady = false;
  watchLoadedVideoId = null;
  watchLastLoadAttemptAt = 0;
  watchPlayerState = null;
  watchLoadStartedAt = 0;
  watchLastPlayCommandAt = 0;
  watchLastCorrectionAt = 0;
  watchAppliedPlaybackRate = 1;
  if (!preserveRecoveryCount) watchRecoveryAttempts = 0;
  ensureWatchPlayerMount();
}

function scheduleWatchPlayerRecovery(errorCode) {
  const code = Number(errorCode) || 0;
  if (![5, 153].includes(code)) return false;
  if (watchRecoveryAttempts >= WATCH_MAX_AUTO_RECOVERY_ATTEMPTS) return false;
  watchRecoveryAttempts += 1;
  window.clearTimeout(watchRecoveryTimer);
  setWatchSyncUi("adjusting", `RECOVERING ${watchRecoveryAttempts}/${WATCH_MAX_AUTO_RECOVERY_ATTEMPTS}`);
  watchRecoveryTimer = window.setTimeout(() => {
    rebuildWatchPlayer({ preserveRecoveryCount: true });
    watchPlayerErrorCode = null;
    ensureWatchPlayer()
      .then(() => scheduleWatchApply(60, true))
      .catch(() => setWatchSyncUi("error", `VIDEO ERROR ${code}`));
  }, 500 + (watchRecoveryAttempts * 250));
  return true;
}

async function ensureWatchPlayer() {
  if (watchPlayer) return watchPlayer;
  if (!ensureWatchPlayerMount()) return null;

  const initialVideoId = String(currentSong?.youtubeVideoId || "");
  const syncMatchesSong = Boolean(initialVideoId && playbackSync?.videoId === initialVideoId);
  const desiredState = currentSong?.playbackState || (syncMatchesSong ? playbackSync?.state : null) || "playing";
  const initialExpected = syncMatchesSong ? expectedWatchPosition(playbackSync, desiredState) : 0;

  try {
    watchPlayer = await createYouTubePlayer("guestWatchPlayer", {
      onReady: event => {
        watchPlayerReady = true;
        clearWatchPlayerError();
        try { event.target.mute?.(); } catch {}
        try { event.target.setVolume?.(0); } catch {}
        try {
          const iframe = event.target.getIframe?.();
          iframe?.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture; fullscreen");
          iframe?.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
          iframe?.setAttribute("title", "Live synchronized karaoke display");
        } catch {}
        forceWatchResync();
      },
      onStateChange: event => {
        if (document.body.dataset.guestSection === "watch") updateWatchProgressUi();
        const state = Number(event?.data);
        watchPlayerState = state;
        const YTPS = window.YT?.PlayerState || {};
        const hasRenderableVideo = Boolean(
          currentSong?.youtubeVideoId &&
          [YTPS.BUFFERING, YTPS.PLAYING, YTPS.PAUSED, YTPS.CUED].includes(state)
        );
        if (hasRenderableVideo) {
          clearWatchPlayerError();
          watchRecoveryAttempts = 0;
          if (watchEmpty) watchEmpty.hidden = true;
        }
        if (state === YTPS.PLAYING || state === YTPS.BUFFERING) {
          if (state === YTPS.PLAYING) watchAutoplayBlocked = false;
          setWatchSyncUi("synced", state === YTPS.PLAYING ? "● LIVE SYNCED" : "BUFFERING");
        } else if ((state === YTPS.CUED || state === YTPS.PAUSED || state === YTPS.UNSTARTED) && currentSong?.playbackState === "playing") {
          setWatchSyncUi("adjusting", watchAutoplayBlocked ? "TAP ▶ TO START" : "STARTING…");
        }
      },
      onAutoplayBlocked: () => {
        watchAutoplayBlocked = true;
        if (!watchPlayerErrorCode) setWatchSyncUi("adjusting", "TAP ▶ TO START");
      },
      onError: event => {
        const code = Number(event?.data) || 0;
        watchPlayerErrorCode = code || -1;
        watchAutoplayBlocked = false;
        if (scheduleWatchPlayerRecovery(code)) return;
        setWatchSyncUi("error", code ? `VIDEO ERROR ${code}` : "VIDEO ERROR");
        if (watchEmpty) {
          watchEmpty.hidden = false;
          const recoveryHint = code === 153
            ? "This phone/browser did not identify the embed correctly. Tap Re-sync; if privacy/referrer blocking is enabled, allow it for this site."
            : code === 5
              ? "The HTML5 YouTube player failed on this phone. Tap Re-sync to rebuild the player."
              : youtubePlayerErrorMessage(code);
          watchEmpty.innerHTML = `<span class="guest-watch-empty-icon">⚠️</span><strong>Watch video error${code ? ` ${code}` : ""}</strong><small>${escapeHtml(recoveryHint)}</small>`;
        }
      }
    }, {
      videoId: initialVideoId || undefined,
      playerVars: {
        // Start cued, then mute in onReady before requesting playback. This is
        // more reliable on mobile than asking YouTube to autoplay audibly first.
        autoplay: 0,
        controls: 1,
        fs: 1,
        ...(initialExpected > 0 ? { start: Math.max(0, Math.floor(initialExpected)) } : {})
      }
    });
    if (initialVideoId) {
      watchLoadedVideoId = initialVideoId;
      watchLastLoadAttemptAt = Date.now();
      watchLoadStartedAt = Date.now();
    }
    // If a slow YouTube load completes after the guest has left Watch,
    // still release its iframe after the idle grace period on small devices.
    if (lowMemoryDevice && activeSessionId &&
      document.body.dataset.guestSection !== "watch" && !watchFocusActive) {
      scheduleIdleWatchRelease();
    }
  } catch (error) {
    console.error("Guest Watch player failed:", error);
    watchPlayer = null;
    watchPlayerReady = false;
    watchPlayerErrorCode = -1;
    setWatchSyncUi("error", "PLAYER ERROR");
    if (watchEmpty) {
      watchEmpty.hidden = false;
      watchEmpty.innerHTML = '<span class="guest-watch-empty-icon">⚠️</span><strong>Could not load the video player</strong><small>Tap Re-sync or reload this Guest page if your connection is online.</small>';
    }
  }
  return watchPlayer;
}

function updateWatchProgressUi() {
  const sync = playbackSync;
  const effectiveState = currentSong?.playbackState || sync?.state || "playing";
  const expected = expectedWatchPosition(sync, effectiveState);
  let duration = Math.max(0, Number(sync?.duration) || 0);
  if (!duration && watchPlayerReady && watchPlayer) {
    try { duration = Math.max(0, Number(watchPlayer.getDuration?.()) || 0); } catch {}
  }
  const currentText = formatWatchTime(expected);
  const durationText = formatWatchTime(duration);
  if (watchTimeCurrent && watchTimeCurrent.textContent !== currentText) watchTimeCurrent.textContent = currentText;
  if (watchTimeDuration && watchTimeDuration.textContent !== durationText) watchTimeDuration.textContent = durationText;
  if (watchProgressFill) {
    const percent = duration > 0 ? Math.max(0, Math.min(100, (expected / duration) * 100)) : 0;
    const width = `${percent.toFixed(1)}%`;
    if (watchProgressFill.style.width !== width) watchProgressFill.style.width = width;
  }
}

function applyWatchSync({ force = false } = {}) {
  updateWatchSongInfo();
  updateWatchProgressUi();
  const watchVisible = document.body.dataset.guestSection === "watch" || watchFocusActive;
  if (!watchVisible && !force) return;
  if (!currentSong?.youtubeVideoId) {
    if (watchPlayerReady && watchPlayer && watchLoadedVideoId) {
      try { watchPlayer.stopVideo?.(); } catch {}
    }
    resetWatchPlaybackRate();
    watchLoadedVideoId = null;
    clearWatchPlayerError();
    watchRecoveryAttempts = 0;
    return;
  }

  if (watchPlayerErrorCode && !force) {
    const code = watchPlayerErrorCode > 0 ? watchPlayerErrorCode : 0;
    setWatchSyncUi("error", code ? `VIDEO ERROR ${code}` : "PLAYER ERROR");
    return;
  }

  ensureWatchPlayer().then(() => {
    if (!watchPlayerReady || !watchPlayer || !currentSong?.youtubeVideoId) return;
    const sync = playbackSync;
    // currentSong is authoritative for the video and playback state. playbackSync
    // only contributes the precise timestamp when it belongs to the same song.
    const targetVideoId = String(currentSong.youtubeVideoId || "");
    if (!targetVideoId) return;
    const syncMatchesSong = Boolean(sync?.videoId && sync.videoId === targetVideoId);
    const desiredState = currentSong.playbackState || (syncMatchesSong ? sync?.state : null) || "playing";
    const expected = syncMatchesSong ? expectedWatchPosition(sync, desiredState) : 0;

    try {
      watchPlayer.mute?.();
      watchPlayer.setVolume?.(0);

      if (watchLoadedVideoId !== targetVideoId) {
        clearWatchPlayerError();
        watchRecoveryAttempts = 0;
        watchLoadedVideoId = targetVideoId;
        watchLastLoadAttemptAt = Date.now();
        watchLoadStartedAt = Date.now();
        watchLastPlayCommandAt = 0;
        watchLastCorrectionAt = 0;
        watchAppliedPlaybackRate = 1;
        if (watchEmpty) watchEmpty.hidden = true;

        if (desiredState === "playing") {
          watchPlayer.loadVideoById({
            videoId: targetVideoId,
            startSeconds: Math.max(0, expected)
          });
          watchLastPlayCommandAt = Date.now();
        } else {
          watchPlayer.cueVideoById({
            videoId: targetVideoId,
            startSeconds: Math.max(0, expected)
          });
        }
        setWatchSyncUi("adjusting", desiredState === "playing" ? "STARTING…" : "SYNCING…");
        return;
      }

      if (watchEmpty) watchEmpty.hidden = true;

      let localTime = 0;
      try { localTime = Number(watchPlayer.getCurrentTime?.()) || 0; } catch {}
      const signedDrift = localTime - expected;
      const drift = Math.abs(signedDrift);
      const now = Date.now();
      const loadAge = watchLoadStartedAt ? now - watchLoadStartedAt : Infinity;
      let actualPlayerState = watchPlayerState;
      try { actualPlayerState = Number(watchPlayer.getPlayerState?.()); } catch {}
      const YTPS = window.YT?.PlayerState || {};
      const locallyPlaying = actualPlayerState === YTPS.PLAYING;
      const buffering = actualPlayerState === YTPS.BUFFERING;
      const pausedOrCued = actualPlayerState === YTPS.PAUSED || actualPlayerState === YTPS.CUED;
      const unstarted = actualPlayerState === YTPS.UNSTARTED || actualPlayerState == null || Number.isNaN(actualPlayerState);

      // Precision lock strategy:
      // 1) > ~0.6s drift: one hard seek to the projected Host frame.
      // 2) ~0.2-0.6s drift: briefly run the muted phone at 1.25x/0.75x.
      // 3) < ~0.14s drift: restore exactly 1x and treat it as locked.
      // We never seek repeatedly while BUFFERING, which preserves the playback
      // recovery fix from the previous build.
      if (desiredState === "playing") {
        if (locallyPlaying) {
          if (
            drift >= WATCH_HARD_SEEK_SECONDS &&
            loadAge > WATCH_LOAD_GRACE_MS &&
            now - watchLastCorrectionAt > WATCH_CORRECTION_COOLDOWN_MS
          ) {
            resetWatchPlaybackRate();
            watchPlayer.seekTo(Math.max(0, expected), true);
            watchLastCorrectionAt = now;
          } else if (drift >= WATCH_RATE_NUDGE_DRIFT_SECONDS && loadAge > WATCH_LOAD_GRACE_MS) {
            const rateAdjusted = setWatchCatchupRate(signedDrift);
            if (!rateAdjusted && now - watchLastCorrectionAt > WATCH_CORRECTION_COOLDOWN_MS) {
              // Some videos expose only 1x playback. In that case use a precise
              // seek rather than accepting a visible quarter/half-second lag.
              watchPlayer.seekTo(Math.max(0, expected), true);
              watchLastCorrectionAt = now;
            }
          } else if (drift <= WATCH_SYNCED_DRIFT_SECONDS) {
            resetWatchPlaybackRate();
          }
        } else if (!buffering && (pausedOrCued || unstarted) && !watchAutoplayBlocked) {
          resetWatchPlaybackRate();
          if (now - watchLastPlayCommandAt > WATCH_PLAY_RETRY_MS) {
            if (drift > WATCH_RATE_NUDGE_DRIFT_SECONDS && loadAge > WATCH_LOAD_GRACE_MS) {
              watchPlayer.seekTo(Math.max(0, expected), true);
              watchLastCorrectionAt = now;
            }
            watchPlayer.playVideo?.();
            watchLastPlayCommandAt = now;
          }
        }
      } else if (desiredState === "paused") {
        resetWatchPlaybackRate();
        if (locallyPlaying || buffering) watchPlayer.pauseVideo?.();
        if (
          drift > WATCH_RATE_NUDGE_DRIFT_SECONDS &&
          loadAge > WATCH_LOAD_GRACE_MS &&
          now - watchLastCorrectionAt > WATCH_CORRECTION_COOLDOWN_MS
        ) {
          watchPlayer.seekTo(Math.max(0, expected), true);
          watchLastCorrectionAt = now;
        }
      } else if (desiredState === "stopped" || desiredState === "error") {
        resetWatchPlaybackRate();
        if (locallyPlaying || buffering) watchPlayer.pauseVideo?.();
      }

      const heartbeatAnchor = Number.isFinite(Number(sync?.capturedAt)) ? Number(sync.capturedAt) : Number(sync?.updatedAt);
      const heartbeatAge = Number.isFinite(heartbeatAnchor) ? Math.max(0, serverNowMs() - heartbeatAnchor) : Infinity;
      const autoplayGraceElapsed = Date.now() - watchLastLoadAttemptAt > WATCH_LOAD_GRACE_MS;

      if (!syncMatchesSong || !sync?.updatedAt) {
        setWatchSyncUi("adjusting", "SYNCING…");
      } else if (desiredState === "playing" && heartbeatAge > WATCH_HEARTBEAT_STALE_MS) {
        setWatchSyncUi("reconnecting", "RECONNECTING");
      } else if (desiredState === "playing" && !locallyPlaying && !buffering && autoplayGraceElapsed) {
        // Do not say SYNCING forever when the only blocker is the browser's
        // autoplay policy. The YouTube iframe is clickable, so one direct tap
        // on its Play button starts the muted second display.
        setWatchSyncUi("adjusting", "TAP ▶ TO START");
      } else if (drift > WATCH_SYNCED_DRIFT_SECONDS) {
        setWatchSyncUi("adjusting", watchAppliedPlaybackRate === 1 ? "FINE-TUNING…" : "LOCKING…");
      } else if (desiredState === "paused") {
        setWatchSyncUi("paused", "PAUSED");
      } else if (desiredState === "stopped") {
        setWatchSyncUi("paused", "STOPPED");
      } else if (desiredState === "playing" && buffering) {
        setWatchSyncUi("adjusting", "BUFFERING");
      } else if (desiredState === "playing" && locallyPlaying) {
        setWatchSyncUi("synced", "● LIVE SYNCED");
      } else {
        setWatchSyncUi("adjusting", "STARTING…");
      }
    } catch (error) {
      console.debug("Guest Watch sync retry:", error?.message || error);
      if (watchPlayerErrorCode) {
        const code = watchPlayerErrorCode > 0 ? watchPlayerErrorCode : 0;
        setWatchSyncUi("error", code ? `VIDEO ERROR ${code}` : "PLAYER ERROR");
      } else {
        setWatchSyncUi("adjusting", "SYNCING…");
      }
    }
  }).catch(() => {});
}

function scheduleWatchApply(delay = 80, force = false) {
  window.clearTimeout(watchApplyTimer);
  watchApplyTimer = window.setTimeout(() => applyWatchSync({ force }), delay);
}

function forceWatchResync() {
  if (document.body.dataset.guestSection !== "watch" && !watchFocusActive) return;
  scheduleWatchApply(0, true);
}

function startWatchSyncTicker() {
  if (watchSyncTickTimer) return;
  watchSyncTickTimer = window.setInterval(() => {
    if (!activeSessionId || document.visibilityState === "hidden") return;
    // Search, Queue, and My Songs do not need 300ms Watch DOM updates.
    if (document.body.dataset.guestSection === "watch" || watchFocusActive) {
      applyWatchSync();
    }
  }, WATCH_SYNC_TICK_MS);
}

function stopWatchSyncTicker() {
  window.clearTimeout(watchIdleUnloadTimer);
  watchIdleUnloadTimer = null;
  if (watchSyncTickTimer) window.clearInterval(watchSyncTickTimer);
  watchSyncTickTimer = null;
  window.clearTimeout(watchApplyTimer);
  watchApplyTimer = null;
  window.clearTimeout(watchLoadRetryTimer);
  watchLoadRetryTimer = null;
  window.clearTimeout(watchRecoveryTimer);
  watchRecoveryTimer = null;
}

async function requestWatchWakeLock() {
  if (!watchFocusActive || !navigator.wakeLock?.request) return;
  try {
    watchWakeLock = await navigator.wakeLock.request("screen");
    watchWakeLock.addEventListener?.("release", () => { watchWakeLock = null; });
  } catch {}
}

async function setWatchFocus(active) {
  watchFocusActive = Boolean(active);
  document.body.classList.toggle("guest-watch-focus", watchFocusActive);
  if (watchFocusBtn) watchFocusBtn.textContent = watchFocusActive ? "✕ Exit Focus" : "⛶ Focus";

  if (watchFocusActive) {
    await requestWatchWakeLock();
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    } catch {}
    forceWatchResync();
  } else {
    try { await watchWakeLock?.release?.(); } catch {}
    watchWakeLock = null;
    try { if (document.fullscreenElement) await document.exitFullscreen(); } catch {}
  }
}

function renderCurrentSong(song) {
  const previousQueueItemId = currentSong?.queueItemId || null;
  currentSong = song || null;
  const nextQueueItemId = currentSong?.queueItemId || null;

  if (previousQueueItemId !== nextQueueItemId) {
    singerControlBusy = false;
  }

  if (!currentSong) {
    guestNowTitle.textContent = "Nothing playing yet";
    guestPlaybackState.textContent = "IDLE";
    guestPlaybackState.dataset.state = "idle";
    guestNowBody.innerHTML = '<div class="guest-now-placeholder">The current song will appear here when the Host starts playback.</div>';
    renderSingerControls("idle");
    updateWatchSongInfo();
    scheduleWatchApply(20);
    renderQueue();
    return;
  }

  const state = ["playing", "paused", "stopped", "error"].includes(currentSong.playbackState)
    ? currentSong.playbackState
    : "playing";

  guestNowTitle.textContent = currentSong.title || "Untitled song";
  guestPlaybackState.textContent = state.toUpperCase();
  guestPlaybackState.dataset.state = state;
  guestNowBody.innerHTML = `
    <img class="guest-now-thumb" src="${escapeHtml(currentSong.thumbnail || youtubeThumbnail(currentSong.youtubeVideoId))}" alt="">
    <div class="guest-now-info">
      <strong>${escapeHtml(currentSong.title || "Untitled song")}</strong>
      <span>👤 ${escapeHtml(currentSong.singerName || "Guest")}</span>
      ${currentSong.dedication ? `<small class="song-dedication">💬 ${escapeHtml(currentSong.dedication)}</small>` : ""}
    </div>`;
  renderSingerControls(state);
  updateWatchSongInfo();
  scheduleWatchApply(30);
  renderQueue();
}

function setReservationLockState(locked) {
  reservationsLocked = locked === true;
  reservationLockedNotice.hidden = !reservationsLocked;
  reservationState.textContent = reservationsLocked ? "🔒 Locked" : "● Open";
  reservationState.dataset.locked = String(reservationsLocked);
  reserveBtn.disabled = reservationsLocked;
  songTitleInput.disabled = reservationsLocked;
  youtubeInput.disabled = reservationsLocked;
  searchResults.querySelectorAll("[data-reserve-id]").forEach(button => {
    button.disabled = reservationsLocked;
  });
  previewReserveBtn.disabled = reservationsLocked;
}

function setYouTubeSearchState() {
  const configured = isYouTubeSearchConfigured();
  youtubeSearchWarning.hidden = configured;
  searchBtn.disabled = !configured;
  searchInput.disabled = !configured;
  if (!configured) {
    setMessage(searchMessage, "Song search is unavailable. You can still add a YouTube link.");
  }
}

async function registerDisconnectCleanup(reference) {
  // Keep the guest record during temporary mobile disconnects so Firebase
  // read permissions remain valid. Only flip online=false on disconnect.
  try {
    try { await guestDisconnectAction?.cancel?.(); } catch {}
    const disconnect = onDisconnect(reference);
    await disconnect.update({
      online: false,
      lastSeen: serverTimestamp()
    });
    guestDisconnectAction = disconnect;
  } catch (error) {
    console.warn("Guest disconnect presence could not be registered.", error);
  }
}
async function joinSession(sessionId, singerName) {
  const context = await initFirebase();
  const database = context?.db;
  const currentUser = context?.user;

  if (!database || !currentUser?.uid) {
    throw new Error("Can't connect to the room. Please refresh and try again.");
  }

  const sessionMetaRef = ref(database, `sessions/${sessionId}/meta`);
  const sessionSnapshot = await get(sessionMetaRef);

  if (!sessionSnapshot.exists()) {
    throw new Error("Session not found. Check the code or ask the host for a new QR code.");
  }

  const thisGuestRef = ref(database, `sessions/${sessionId}/guests/${currentUser.uid}`);
  const now = Date.now();
  // On a FIRST join, RTDB correctly denies reading an unregistered guest's
  // record. Rejoining guests may read their existing record. Either way,
  // creating the own guest entry is permitted by the deployed guest .write rule.
  const priorGuestSnapshot = await get(thisGuestRef).catch(() => null);
  const previousJoinedAt = Number(priorGuestSnapshot?.val()?.joinedAt) || now;

  await set(thisGuestRef, {
    name: singerName,
    joinedAt: previousJoinedAt,
    lastSeen: now,
    online: true
  });

  // Assign the active room context BEFORE listeners are attached. This avoids
  // first-snapshot races where Queue/My Songs render before user/session state.
  db = database;
  user = currentUser;
  activeSessionId = sessionId;
  activeName = singerName;
  activeJoinedAt = previousJoinedAt;
  recentReactionTaps = [];
  guestRef = thisGuestRef;

  restartRoomListeners();
  await registerDisconnectCleanup(thisGuestRef);

  localStorage.setItem("openKaraokeSingerName", singerName);
  localStorage.setItem("openKaraokeGuestSession", sessionId);

  displayName.textContent = singerName;
  displaySession.textContent = sessionId;
  joinPanel.hidden = true;
  roomPanel.hidden = false;
  document.body.dataset.guestJoined = "true";
  showFloatingController(true);
  setGuestTab("search");
  window.scrollTo({ top: 0, behavior: "instant" });
  startWatchSyncTicker();
  setYouTubeSearchState();
  updateNotificationButton();
  if (guestRejoinHint) guestRejoinHint.hidden = true;
}
function unsubscribeRoomListeners() {
  unsubscribeHost?.();
  unsubscribeGuestCount?.();
  unsubscribeSettings?.();
  unsubscribeQueue?.();
  unsubscribeCurrentSong?.();
  unsubscribePlaybackSync?.();
  unsubscribeHost = null;
  unsubscribeGuestCount = null;
  unsubscribeSettings = null;
  unsubscribeQueue = null;
  unsubscribeCurrentSong = null;
  unsubscribePlaybackSync = null;
}

function scheduleRoomResync(delay = 120) {
  if (!activeSessionId || !db || !user?.uid) return;
  window.clearTimeout(roomResyncTimer);
  roomResyncTimer = window.setTimeout(() => {
    resyncRoomState().catch(error => console.error("Guest realtime resync failed:", error));
  }, delay);
}

function roomListenerError(scope, generation) {
  return error => {
    console.error(`Guest ${scope} realtime listener stopped:`, error);
    if (generation !== roomListenerGeneration) return;
    scheduleRoomResync(350);
  };
}

function restartRoomListeners() {
  if (!activeSessionId || !db || !user?.uid) return;
  unsubscribeRoomListeners();
  queueSnapshotReady = false;
  currentSongSnapshotReady = false;
  const generation = ++roomListenerGeneration;
  const sessionId = activeSessionId;

  const hostRef = ref(db, `sessions/${sessionId}/meta/hostOnline`);
  const guestsRef = ref(db, `sessions/${sessionId}/guests`);
  const settingsRef = ref(db, `sessions/${sessionId}/settings`);
  const queueRef = ref(db, `sessions/${sessionId}/queue`);
  const currentSongRef = ref(db, `sessions/${sessionId}/currentSong`);
  const playbackSyncRef = ref(db, `sessions/${sessionId}/playbackSync`);

  unsubscribeHost = onValue(hostRef, snapshot => {
    if (generation !== roomListenerGeneration) return;
    roomHostStatus.textContent = snapshot.val() === true ? "Online" : "Offline";
  }, roomListenerError("host", generation));

  unsubscribeGuestCount = onValue(guestsRef, snapshot => {
    if (generation !== roomListenerGeneration) return;
    const guests = snapshot.val() || {};
    const onlineGuests = Object.values(guests).filter(guest => guest?.online === true);
    roomGuestCount.textContent = String(onlineGuests.length);
  }, roomListenerError("guest-count", generation));

  unsubscribeSettings = onValue(settingsRef, snapshot => {
    if (generation !== roomListenerGeneration) return;
    const settings = snapshot.val() || {};
    setReservationLockState(settings.reservationsLocked === true);
    applyGuestTheme(settings.tvTheme || savedGuestTheme());
  }, roomListenerError("settings", generation));

  unsubscribeQueue = onValue(queueRef, snapshot => {
    if (generation !== roomListenerGeneration) return;
    currentQueue = sortQueueEntries(snapshot.val());
    queueSnapshotReady = true;
    renderQueue();
  }, roomListenerError("queue", generation));

  unsubscribeCurrentSong = onValue(currentSongRef, snapshot => {
    if (generation !== roomListenerGeneration) return;
    currentSongSnapshotReady = true;
    renderCurrentSong(snapshot.val());
  }, roomListenerError("current-song", generation));

  unsubscribePlaybackSync = onValue(playbackSyncRef, snapshot => {
    if (generation !== roomListenerGeneration) return;
    playbackSync = snapshot.val() || null;
    scheduleWatchApply(25);
  }, roomListenerError("playback-sync", generation));
}

async function refreshGuestPresence() {
  if (!guestRef || !activeName) return;
  const now = Date.now();
  await set(guestRef, {
    name: activeName,
    joinedAt: activeJoinedAt || now,
    lastSeen: now,
    online: true
  });
  await registerDisconnectCleanup(guestRef);
}

async function resyncRoomState() {
  if (!activeSessionId || !db || !user?.uid || roomResyncInFlight) return;
  roomResyncInFlight = true;
  try {
    // Restore presence first because room read permission is tied to this UID's
    // guest record. Then recreate all realtime listeners from a clean state.
    await refreshGuestPresence();
    restartRoomListeners();
  } finally {
    roomResyncInFlight = false;
  }
}
async function reserveSongById(title, videoId, thumbnail = "", dedication = cleanDedication(dedicationInput?.value)) {
  if (!activeSessionId || !user) throw new Error("Join a karaoke session first.");
  if (reservationsLocked) throw new Error("Reservations are currently locked by the Host.");

  const cleanTitle = String(title || "").trim();
  if (!cleanTitle || cleanTitle.length > 120) {
    throw new Error("Song title must be 1 to 120 characters.");
  }
  if (!/^[A-Za-z0-9_-]{6,20}$/.test(videoId || "")) {
    throw new Error("This YouTube video ID is invalid.");
  }

  // Every reservation gets its own unique queue ID. This intentionally allows
  // the same YouTube song to be reserved again by the same or another singer,
  // even when an earlier reservation still exists or was already completed.
  const itemId = uniqueReservationId(user.uid, videoId);
  const itemRef = ref(db, `sessions/${activeSessionId}/queue/${itemId}`);
  await set(itemRef, {
    youtubeVideoId: videoId,
    title: cleanTitle,
    thumbnail: thumbnail || youtubeThumbnail(videoId),
    singerName: activeName,
    guestId: user.uid,
    dedication,
    // Server-authored time is required by RTDB rules; local time cannot jump the queue.
    addedAt: serverTimestamp(),
    status: "waiting"
  });
  if (dedicationInput) dedicationInput.value = "";
  return itemId;
}

async function reserveSongFromInput(title, rawYoutubeValue) {
  const videoId = extractYouTubeVideoId(rawYoutubeValue);
  if (!videoId) throw new Error("Enter a valid YouTube link or YouTube video ID.");
  await reserveSongById(title, videoId, youtubeThumbnail(videoId));
}

function renderSearchResults(results) {
  currentSearchResults = new Map(results.map(item => [item.videoId, item]));

  if (!results.length) {
    searchResults.className = "search-results empty-state";
    searchResults.textContent = "No videos found. Try a different search.";
    return;
  }

  searchResults.className = "search-results";
  searchResults.innerHTML = results.map(item => `
    <article class="search-result-card">
      <img class="search-thumb" src="${escapeHtml(item.thumbnail)}" alt="" loading="lazy">
      <div class="search-result-info">
        <strong>${escapeHtml(item.title)}</strong>
        <span>${escapeHtml(item.channelTitle)}</span>
        <div class="search-result-actions">
          <button class="btn btn-secondary btn-small" type="button" data-preview-id="${escapeHtml(item.videoId)}">▶ Preview</button>
          <button class="btn btn-primary btn-small" type="button" data-reserve-id="${escapeHtml(item.videoId)}" ${reservationsLocked ? "disabled" : ""}>＋ Reserve</button>
        </div>
      </div>
    </article>`).join("");
}

function openPreview(item) {
  if (!item) return;
  previewVideo = item;
  previewTitle.textContent = item.title;
  previewChannel.textContent = item.channelTitle;
  previewFrame.src = `https://www.youtube.com/embed/${encodeURIComponent(item.videoId)}?playsinline=1&rel=0`;
  previewReserveBtn.disabled = reservationsLocked;
  previewModal.hidden = false;
  document.body.classList.add("modal-open");
}

function closePreview() {
  previewModal.hidden = true;
  previewFrame.src = "about:blank";
  previewVideo = null;
  document.body.classList.remove("modal-open");
}

async function reserveSearchResult(item, button = null) {
  if (!item) return;
  if (button) button.disabled = true;
  try {
    await reserveSongById(item.title, item.videoId, item.thumbnail);
    setMessage(reserveMessage, `Added “${item.title}” to the queue!`, "success");
    showGuestToast(`✓ Reserved: ${item.title}`, { action: true });
    if (!previewModal.hidden) closePreview();
  } catch (error) {
    console.error(error);
    setMessage(reserveMessage, error.message || "Could not reserve this song.", "error");
    showGuestToast(error.message || "Could not reserve this song.", { error: true });
  } finally {
    if (button && !reservationsLocked) button.disabled = false;
  }
}

function updateSelectedRoom({ edit = false } = {}) {
  const room = normalizeSession(sessionInput.value);
  const ready = !edit && isValidSessionCode(room);
  if (ready) sessionInput.value = room;
  guestSelectedRoom.hidden = !ready;
  guestRoomField.hidden = ready;
  if (guestSelectedRoomCode) guestSelectedRoomCode.textContent = room;
}

guestChangeRoom?.addEventListener("click", () => {
  updateSelectedRoom({ edit: true });
  sessionInput.focus();
});


async function init() {
  const urlSession = new URLSearchParams(window.location.search).get("session");
  if (urlSession) sessionInput.value = normalizeSession(urlSession);
  else {
    const previousRoom = normalizeSession(localStorage.getItem("openKaraokeGuestSession"));
    if (isValidSessionCode(previousRoom)) sessionInput.value = previousRoom;
  }
  updateSelectedRoom();

  const savedName = localStorage.getItem("openKaraokeSingerName");
  if (savedName) nameInput.value = savedName;

  if (!isFirebaseConfigured()) {
    configWarning.hidden = false;
    joinForm.querySelector("button").disabled = true;
    connectionStatus.textContent = "Needs Setup";
    connectionStatus.dataset.state = "offline";
    return;
  }

  try {
    ({ db, user } = await initFirebase());

    unsubscribeServerTimeOffset?.();
    unsubscribeServerTimeOffset = onValue(ref(db, ".info/serverTimeOffset"), snapshot => {
      serverTimeOffsetMs = Number(snapshot.val()) || 0;
      if (activeSessionId) scheduleWatchApply(20);
    });

    unsubscribeConnection = onValue(ref(db, ".info/connected"), async snapshot => {
      const connected = snapshot.val() === true;
      setConnection(connected);
      if (connected && activeSessionId) {
        scheduleRoomResync(40);
      }
    });
    // Always require the guest to press Join Session. Restored room/name are
    // suggestions only; never open the controller on a QR scan or page refresh.
    updateSelectedRoom();
  } catch (error) {
    console.error(error);
    setMessage(guestMessage, "Can't connect right now. Please try again or ask your host.", "error");
    connectionStatus.textContent = "Connection Error";
    connectionStatus.dataset.state = "offline";
  }
}

joinForm.addEventListener("submit", async event => {
  event.preventDefault();
  const button = joinForm.querySelector("button");
  const sessionId = normalizeSession(sessionInput.value);
  const singerName = nameInput.value.trim();

  if (!isValidSessionCode(sessionId)) {
    setMessage(guestMessage, "Enter a valid session code such as KARAOKE-AB12CD.", "error");
    return;
  }
  if (singerName.length < 1 || singerName.length > 30) {
    setMessage(guestMessage, "Enter a singer name from 1 to 30 characters.", "error");
    return;
  }

  sessionInput.value = sessionId;
  button.disabled = true;
  setMessage(guestMessage, "Joining room…");
  try {
    await joinSession(sessionId, singerName);
    setMessage(guestMessage, "");
  } catch (error) {
    console.error("Guest join failed:", error);
    const rawMessage = String(error?.message || "");
    const friendlyMessage = rawMessage.includes("Session not found")
      ? "Room not found. Check the code or scan the QR again."
      : (/(_checkNotDeleted|firebase|permission|auth\/|database|network|unavailable)/i.test(rawMessage)
        ? "Couldn't connect to this room. Try again or ask your host."
        : (rawMessage || "Couldn't join. Please try again."));
    setMessage(guestMessage, friendlyMessage, "error");
    button.disabled = false;
  }
});

guestMobileTabs?.addEventListener("click", event => {
  const button = event.target.closest("[data-guest-tab]");
  if (!button || !activeSessionId) return;
  setGuestTab(button.dataset.guestTab, { scroll: true });
  if (button.dataset.guestTab === "watch") {
    // Use the actual tab tap as an autoplay-safe user gesture when possible.
    nudgeWatchPlaybackFromGesture();
    applyWatchSync({ force: true });
  }
});

function nudgeWatchPlaybackFromGesture() {
  if (!currentSong?.youtubeVideoId) return;

  if (watchPlayerErrorCode) {
    rebuildWatchPlayer({ preserveRecoveryCount: false });
    clearWatchPlayerError();
    setWatchSyncUi("adjusting", "REBUILDING…");
    ensureWatchPlayer().then(() => scheduleWatchApply(40, true)).catch(() => {});
    return;
  }

  // Remove our cover immediately so a guest can tap YouTube's native Play
  // control if the browser blocked programmatic autoplay.
  if (watchEmpty) watchEmpty.hidden = true;

  if (!watchPlayerReady || !watchPlayer) {
    setWatchSyncUi("adjusting", "PLAYER LOADING");
    ensureWatchPlayer().then(() => scheduleWatchApply(20, true)).catch(() => {});
    return;
  }

  try {
    watchPlayer.mute?.();
    watchPlayer.setVolume?.(0);
    const targetVideoId = String(currentSong.youtubeVideoId || "");
    const syncMatchesSong = Boolean(playbackSync?.videoId && playbackSync.videoId === targetVideoId);
    const desiredState = currentSong.playbackState || (syncMatchesSong ? playbackSync?.state : null) || "playing";
    const expected = syncMatchesSong ? expectedWatchPosition(playbackSync, desiredState) : 0;

    if (watchLoadedVideoId !== targetVideoId) {
      watchLoadedVideoId = targetVideoId;
      watchLastLoadAttemptAt = Date.now();
      watchLoadStartedAt = Date.now();
      watchPlayer.loadVideoById?.({ videoId: targetVideoId, startSeconds: Math.max(0, expected) });
      watchLastPlayCommandAt = Date.now();
    } else if (desiredState === "playing") {
      let localTime = 0;
      try { localTime = Number(watchPlayer.getCurrentTime?.()) || 0; } catch {}
      if (Math.abs(localTime - expected) > WATCH_HARD_SEEK_SECONDS) watchPlayer.seekTo?.(Math.max(0, expected), true);
      // Called directly from the tap handler: this preserves the browser user
      // gesture and fixes phones that ignore asynchronous playVideo() calls.
      watchPlayer.playVideo?.();
      watchLastPlayCommandAt = Date.now();
    }
    setWatchSyncUi("adjusting", "STARTING…");
    scheduleWatchApply(220, true);
  } catch (error) {
    console.debug("Watch tap-to-start retry:", error?.message || error);
    setWatchSyncUi("adjusting", "TAP ▶ TO START");
  }
}

watchEmpty?.addEventListener("click", nudgeWatchPlaybackFromGesture);

watchResyncBtn?.addEventListener("click", () => {
  nudgeWatchPlaybackFromGesture();
  applyWatchSync({ force: true });
});

watchFocusBtn?.addEventListener("click", () => {
  setWatchFocus(!watchFocusActive).catch(() => {});
});

document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && watchFocusActive) {
    watchFocusActive = false;
    document.body.classList.remove("guest-watch-focus");
    if (watchFocusBtn) watchFocusBtn.textContent = "⛶ Focus";
    try { watchWakeLock?.release?.(); } catch {}
    watchWakeLock = null;
  }
});

guestReactionDock?.addEventListener("click", event => {
  const button = event.target.closest("[data-reaction]");
  if (!button) return;
  let request;
  try { request = sendLiveReaction(button.dataset.reaction); }
  catch (error) { console.warn("Reaction couldn't start:", error); return; }
  if (!request) return;
  animateGuestReactionTap(button, button.dataset.reaction);
  request.catch(error => {
    console.debug("Reaction couldn't be sent:", error?.message || error);
    // In particular, the new RTDB rules must be deployed along with V3.
    if (Date.now() - reactionErrorNoticeAt > 9000) {
      reactionErrorNoticeAt = Date.now();
      const denied = String(error?.code || "").includes("permission-denied") || /permission.denied/i.test(String(error?.message || ""));
      showGuestToast(denied ? "Reactions blocked. Ask the host to publish the V4 database rules." : "Reaction couldn't send. Check your connection.", { error: true });
    }
  });
});

guestShoutoutDock?.addEventListener('click', event => {
  const button=event.target.closest('[data-shoutout]');
  if (!button || !guestShoutoutDock.contains(button)) return;
  const shoutout=getShoutout(button.dataset.shoutout);
  if (!shoutout) return;
  let request;
  try { request=sendLiveShoutout(shoutout.id); }
  catch (error) { console.warn('Shoutout could not start:', error); return; }
  if (!request) return;
  button.classList.remove('is-sent');
  void button.offsetWidth;
  button.classList.add('is-sent');
  window.setTimeout(() => button.classList.remove('is-sent'), 380);
  request.catch(error => {
    if (Date.now() - reactionErrorNoticeAt > 9000) {
      reactionErrorNoticeAt = Date.now();
      const denied=String(error?.code || '').includes('permission-denied') || /permission.denied/i.test(String(error?.message || ''));
      showGuestToast(denied ? 'Shoutouts blocked. Host needs to publish the V18 Firebase rules.' : 'Shoutout could not send. Check your connection.', {error:true});
    }
  });
});

guestEnableNotifications?.addEventListener("click", async () => {
  if (!("Notification" in window) || !window.isSecureContext) return;
  try {
    const permission = await Notification.requestPermission();
    updateNotificationButton();
    showGuestToast(permission === "granted" ? "Turn notifications enabled!" : "In-app alerts are still active.");
  } catch (error) { console.debug("Notification permission unavailable:", error); }
});

guestFeedbackClose?.addEventListener("click", () => {
  window.clearTimeout(guestToastTimer);
  if (guestFeedbackToast) guestFeedbackToast.hidden = true;
});
guestFeedbackAction?.addEventListener("click", () => {
  window.clearTimeout(guestToastTimer);
  if (guestFeedbackToast) guestFeedbackToast.hidden = true;
  setGuestTab("mine", { scroll: true });
});
guestRecentSearches?.addEventListener("click", event => {
  const clear = event.target.closest("[data-clear-searches]");
  if (clear) {
    localStorage.removeItem(GUEST_SEARCH_HISTORY_KEY);
    drawRecentSearches();
    return;
  }
  const selected = event.target.closest("[data-recent-query]");
  if (!selected) return;
  searchInput.value = selected.dataset.recentQuery;
  searchForm.requestSubmit();
});

guestTurnAlertClose?.addEventListener("click", () => {
  window.clearTimeout(turnAlertTimer);
  guestTurnAlert?.classList.remove("is-showing");
  if (guestTurnAlert) guestTurnAlert.hidden = true;
});

searchForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!activeSessionId || !user || document.body.dataset.guestJoined !== "true") {
    setMessage(guestMessage, "Join Session first to search for songs.", "error");
    return;
  }
  if (guestSearchHistory) guestSearchHistory.open = false;
  const query = searchInput.value.trim();
  if (!query) {
    setMessage(searchMessage, "Type a song, artist, or karaoke title first.", "error");
    return;
  }

  const now = Date.now();
  if (now - lastSearchAt < 1500) {
    setMessage(searchMessage, "Please wait a moment before searching again.");
    return;
  }
  lastSearchAt = now;
  // Pasted YouTube links can use the free direct-link workflow without an API call.
  if (/youtu\.?be|youtube\.com/i.test(query) && extractYouTubeVideoId(query)) {
    const manual = document.querySelector(".manual-reserve");
    if (manual) manual.open = true;
    youtubeInput.value = query;
    setMessage(searchMessage, "YouTube link detected. Add the song title below to reserve without searching.", "success");
    manual?.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  saveRecentSearch(query);

  searchBtn.disabled = true;
  setMessage(searchMessage, "Searching YouTube…");
  searchResults.className = "search-results empty-state";
  searchResults.textContent = "Loading results…";

  try {
    const { results, cached, source } = await searchYouTubeVideosShared(db, activeSessionId, user.uid, query, 8);
    renderSearchResults(results);
    setMessage(searchMessage, `${results.length} song${results.length === 1 ? "" : "s"} found.`, "success");
  } catch (error) {
    console.error(error);
    searchResults.className = "search-results empty-state";
    searchResults.textContent = "Search unavailable. You can still use a direct YouTube link below.";
    setMessage(searchMessage, "Couldn't search right now. Try again or add a YouTube link.", "error");
  } finally {
    searchBtn.disabled = !isYouTubeSearchConfigured();
  }
});

searchResults.addEventListener("click", event => {
  const previewButton = event.target.closest("[data-preview-id]");
  if (previewButton) {
    openPreview(currentSearchResults.get(previewButton.dataset.previewId));
    return;
  }

  const reserveButton = event.target.closest("[data-reserve-id]");
  if (reserveButton) {
    reserveSearchResult(currentSearchResults.get(reserveButton.dataset.reserveId), reserveButton);
  }
});

reserveForm.addEventListener("submit", async event => {
  event.preventDefault();
  reserveBtn.disabled = true;
  setMessage(reserveMessage, "Adding song…");

  try {
    await reserveSongFromInput(songTitleInput.value, youtubeInput.value);
    songTitleInput.value = "";
    youtubeInput.value = "";
    setMessage(reserveMessage, "Song added to the shared queue!", "success");
    showGuestToast("✓ Song added to the queue!", { action: true });
  } catch (error) {
    console.error(error);
    setMessage(reserveMessage, error.message || "Could not reserve this song.", "error");
    showGuestToast(error.message || "Could not reserve this song.", { error: true });
  } finally {
    reserveBtn.disabled = reservationsLocked;
  }
});

previewReserveBtn.addEventListener("click", () => {
  if (previewVideo) reserveSearchResult(previewVideo, previewReserveBtn);
});

closePreviewBtn.addEventListener("click", closePreview);
previewModal.addEventListener("click", event => {
  if (event.target.closest("[data-close-preview]")) closePreview();
});
window.addEventListener("keydown", event => {
  if (event.key === "Escape" && !previewModal.hidden) closePreview();
});

mySongs.addEventListener("click", async event => {
  const button = event.target.closest("[data-cancel-song]");
  if (!button || !activeSessionId) return;

  button.disabled = true;
  const itemId = button.dataset.cancelSong;
  try {
    await remove(ref(db, `sessions/${activeSessionId}/queue/${itemId}`));
    setMessage(reserveMessage, "Reservation cancelled.", "success");
    showGuestToast("Reservation cancelled.");
  } catch (error) {
    console.error(error);
    setMessage(reserveMessage, "Could not cancel that reservation.", "error");
    showGuestToast("Could not cancel that reservation.", { error: true });
    button.disabled = false;
  }
});

watchPlayPauseBtn?.addEventListener("click", async () => {
  if (singerControlBusy || watchSingerControls?.hidden) return;
  const action = watchPlayPauseBtn.dataset.action || "pause";
  singerControlBusy = true;
  renderSingerControls(currentSong?.playbackState || "idle");
  try {
    await sendSingerControl(action);
  } catch (error) {
    console.error(error);
    setMessage(reserveMessage, error.message || "Could not control your song.", "error");
  } finally {
    window.setTimeout(() => {
      singerControlBusy = false;
      renderSingerControls(currentSong?.playbackState || "idle");
    }, 500);
  }
});

watchSkipBtn?.addEventListener("click", async () => {
  if (singerControlBusy || watchSingerControls?.hidden) return;
  const requestedQueueItemId = currentSong?.queueItemId || null;
  singerControlBusy = true;
  renderSingerControls(currentSong?.playbackState || "playing");
  try {
    await sendSingerControl("skip");
    window.setTimeout(() => {
      if (singerControlBusy && currentSong?.queueItemId === requestedQueueItemId) {
        singerControlBusy = false;
        renderSingerControls(currentSong?.playbackState || "idle");
      }
    }, 2200);
  } catch (error) {
    console.error(error);
    singerControlBusy = false;
    renderSingerControls(currentSong?.playbackState || "idle");
    setMessage(reserveMessage, error.message || "Could not skip your song.", "error");
  }
});

guestPlayPauseBtn?.addEventListener("click", async () => {
  if (singerControlBusy || guestOwnControls.hidden) return;
  const action = guestPlayPauseBtn.dataset.action || "pause";
  singerControlBusy = true;
  guestPlayPauseBtn.disabled = true;
  guestSkipBtn.disabled = true;
  try {
    await sendSingerControl(action);
  } catch (error) {
    console.error(error);
    setMessage(reserveMessage, error.message || "Could not control your song.", "error");
  } finally {
    window.setTimeout(() => {
      singerControlBusy = false;
      renderSingerControls(currentSong?.playbackState || "idle");
    }, 500);
  }
});

guestSkipBtn?.addEventListener("click", async () => {
  if (singerControlBusy || guestOwnControls.hidden) return;
  const requestedQueueItemId = currentSong?.queueItemId || null;
  singerControlBusy = true;
  renderSingerControls(currentSong?.playbackState || "playing");

  try {
    await sendSingerControl("skip");
    // If the Host is slow/offline, never leave the phone controls permanently
    // disabled. A successful song change will reset busy immediately.
    window.setTimeout(() => {
      if (singerControlBusy && currentSong?.queueItemId === requestedQueueItemId) {
        singerControlBusy = false;
        renderSingerControls(currentSong?.playbackState || "idle");
        setMessage(reserveMessage, "Skip request sent. Waiting for the Host…");
      }
    }, 2200);
  } catch (error) {
    console.error(error);
    singerControlBusy = false;
    renderSingerControls(currentSong?.playbackState || "idle");
    setMessage(reserveMessage, error.message || "Could not skip your song.", "error");
  }
});

leaveBtn.addEventListener("click", async () => {
  leaveBtn.disabled = true;
  closePreview();
  window.clearTimeout(roomResyncTimer);
  unsubscribeRoomListeners();
  roomListenerGeneration += 1;
  try { await guestDisconnectAction?.cancel?.(); } catch {}
  guestDisconnectAction = null;
  try {
    if (guestRef) await remove(guestRef);
  } catch (error) {
    console.error(error);
  }
  localStorage.removeItem("openKaraokeGuestSession");
  activeSessionId = null;
  activeName = null;
  activeJoinedAt = null;
  recentReactionTaps = [];
  guestRef = null;
  currentQueue = [];
  currentSong = null;
  playbackSync = null;
  queueSnapshotReady = false;
  currentSongSnapshotReady = false;
  lastTurnAwareness = "idle";
  window.clearTimeout(turnAlertTimer);
  if (guestTurnStatus) guestTurnStatus.dataset.status = "idle";
  if (guestTurnStatusTitle) guestTurnStatusTitle.textContent = "Ready for karaoke?";
  if (guestTurnStatusDetail) guestTurnStatusDetail.textContent = "Reserve a song to see your place in the queue.";
  if (guestTurnAlert) guestTurnAlert.hidden = true;
  renderQueue();
  stopWatchSyncTicker();
  if (watchFocusActive) await setWatchFocus(false);
  try { watchPlayer?.stopVideo?.(); } catch {}
  if (lowMemoryDevice) rebuildWatchPlayer({ preserveRecoveryCount: false });
  watchLoadedVideoId = null;
  updateWatchSongInfo();
  roomPanel.hidden = true;
  joinPanel.hidden = false;
  document.body.dataset.guestJoined = "false";
  showFloatingController(false);
  updateSelectedRoom();
  applyGuestTheme("classic");
  window.scrollTo({ top: 0, behavior: "instant" });
  joinForm.querySelector("button").disabled = false;
  leaveBtn.disabled = false;
  setMessage(guestMessage, "You've left the room. Join again anytime!", "success");
});


document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && activeSessionId) {
    scheduleRoomResync(60);
    forceWatchResync();
    if (watchFocusActive) requestWatchWakeLock();
  }
});

window.addEventListener("pageshow", () => {
  if (activeSessionId) scheduleRoomResync(60);
});

window.addEventListener("online", () => {
  if (activeSessionId) scheduleRoomResync(40);
});


document.body.dataset.guestSection = "search";
document.body.dataset.guestJoined = "false";
applyGuestTheme(savedGuestTheme(), { animate: false });
drawRecentSearches();
updateNotificationButton();

init();

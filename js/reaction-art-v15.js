/* Open Karaoke V15 — recognizable, consistent full-color reactions.
   Host-selected theme changes the visible backing, silhouettes, and highlights.
   The 5 existing Firebase emoji IDs remain unchanged. No extra network writes. */
const KINDS = Object.freeze({ '👏':'clap', '❤️':'heart', '🔥':'fire', '🎤':'mic', '😂':'laugh' });
const ASSETS = Object.freeze({
  clap: new URL('../assets/reactions/clap.png', import.meta.url).href,
  heart: new URL('../assets/reactions/heart.png', import.meta.url).href,
  fire: new URL('../assets/reactions/fire.png', import.meta.url).href,
  mic: new URL('../assets/reactions/mic.png', import.meta.url).href,
  laugh: new URL('../assets/reactions/laugh.png', import.meta.url).href
});
export function reactionKind(emoji) { return KINDS[emoji] || null; }

export function makeReactionGlyph(emoji, options = {}) {
  const kind = reactionKind(emoji);
  if (!kind) return null;
  const glyph = document.createElement('span');
  glyph.className = `ok-reaction-glyph ok-r15-glyph ok-r15-${kind}${options.animated === false ? '' : ' ok-r15-animated'}`;
  glyph.dataset.reactionKind = kind;
  glyph.setAttribute('aria-hidden', 'true');

  const artwork = document.createElement('img');
  artwork.className = 'ok-r15-artwork';
  artwork.src = ASSETS[kind];
  artwork.alt = '';
  artwork.draggable = false;
  artwork.decoding = 'async';
  glyph.appendChild(artwork);

  // Tiny CSS-driven action cues. Disabled automatically on reduced motion / low RAM.
  if (kind === 'clap' || kind === 'mic') {
    const accent = document.createElement('span');
    accent.className = kind === 'clap' ? 'ok-r15-clap-impact' : 'ok-r15-music-note';
    accent.setAttribute('aria-hidden', 'true');
    if (kind === 'mic') accent.textContent = '♪';
    glyph.appendChild(accent);
  }
  return glyph;
}

export function hydrateReactionButtons(root = document) {
  root.querySelectorAll('.guest-reaction-btn[data-reaction]').forEach(button => {
    const glyph = makeReactionGlyph(button.dataset.reaction, { animated: false });
    if (!glyph) return;
    button.querySelector('.ok-reaction-glyph')?.remove();
    button.querySelector('.ok-r15-fallback')?.remove();
    button.prepend(glyph);
  });
}

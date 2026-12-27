/* Open Karaoke V22.2: 10 distinct themed TV reactions and 10 natural-color Full Mode reactions.
 * No Firebase format changes; original five and new five retain their existing TV theme assets.
 * Images are locally bundled and predecoded for the active presentation mode only.
 */
const KINDS = Object.freeze({'👏':'clap','❤️':'heart','🔥':'fire','🎤':'mic','😂':'laugh','🤩':'starstruck','🙌':'handsup','🎉':'celebrate','💃':'dance','💯':'perfect'});
const THEMES = new Set('classic neon studio disco ocean christmas spider gold pink minimal maximal futuristic vector collage retro cyberpunk popart glass clay pixel editorial y2k swiss surreal bohemian victorian graffiti aurora handwritten'.split(' '));
const ROOT_BASE = new URL('../assets/reactions/v16-themes/', import.meta.url).href;
const ROOT_NEW5 = new URL('../assets/reactions/v21-new-five/', import.meta.url).href;
const ACCURATE_FIVE = new Set(['starstruck','handsup','celebrate','dance','perfect']);
const FALLBACK = new URL('../assets/reactions/', import.meta.url).href;

export function reactionKind(emoji) { return KINDS[emoji] || null; }
export function currentReactionTheme() {
  const theme = document.body?.dataset?.tvTheme;
  return THEMES.has(theme) ? theme : 'classic';
}
function artworkSrc(kind, theme, natural = false) {
  if (natural) return `${FALLBACK}${kind}.png`;
  return `${ACCURATE_FIVE.has(kind) ? ROOT_NEW5 : ROOT_BASE}${theme}-${kind}.webp`;
}

export function makeReactionGlyph(emoji, options={}) {
  const kind = reactionKind(emoji);
  if (!kind) return null;
  const natural = options.natural === true;
  const theme = natural ? 'natural' : (THEMES.has(options.theme) ? options.theme : currentReactionTheme());
  const glyph = document.createElement('span');
  glyph.className = `ok-reaction-glyph ok-r16-glyph ok-r16-${kind}${options.animated === false ? '' : ' ok-r16-animated'}`;
  glyph.dataset.reactionKind = kind;
  glyph.dataset.r16Theme = theme;
  glyph.setAttribute('aria-hidden', 'true');
  const img = document.createElement('img');
  img.className = 'ok-r16-artwork';
  img.src = artworkSrc(kind, theme, natural);
  img.alt = '';
  img.draggable = false;
  img.decoding = options.immediate ? 'sync' : 'async';
  img.loading = 'eager';
  img.dataset.reactionKind = kind;
  img.dataset.r16Theme = theme;
  img.addEventListener('error', () => {
    if (!img.dataset.fallbackUsed && !natural) {
      img.dataset.fallbackUsed = '1';
      img.src = `${FALLBACK}${kind}.png`;
    }
  });
  glyph.appendChild(img);
  if (kind === 'clap' || kind === 'mic') {
    const effect = document.createElement('span');
    effect.className = kind === 'clap' ? 'ok-r16-impact' : 'ok-r16-note';
    effect.setAttribute('aria-hidden', 'true');
    if (kind === 'mic') effect.textContent = '♪';
    glyph.appendChild(effect);
  }
  return glyph;
}
export function hydrateReactionButtons(root=document) {
  root.querySelectorAll('.guest-reaction-btn[data-reaction]').forEach(button => {
    const glyph = makeReactionGlyph(button.dataset.reaction,{animated:false});
    if (!glyph) return;
    button.querySelector('.ok-reaction-glyph')?.remove();
    button.querySelector('.ok-r15-fallback')?.remove();
    button.prepend(glyph);
  });
}
export function syncReactionButtonTheme(root=document) {
  const theme = currentReactionTheme();
  root.querySelectorAll('.ok-r16-artwork[data-reaction-kind]').forEach(img => {
    if (img.dataset.r16Theme === theme) return;
    const kind = img.dataset.reactionKind;
    if (!Object.values(KINDS).includes(kind)) return;
    img.dataset.r16Theme = theme;
    delete img.dataset.fallbackUsed;
    img.parentElement.dataset.r16Theme = theme;
    img.src = artworkSrc(kind,theme);
  });
}
// Keep only the active themed set plus natural-color set in memory.
const warmingSets = { themed: { key: '', images: [] }, natural: { key: '', images: [] } };
export function warmReactionArt(theme = currentReactionTheme(), options = {}) {
  const natural = options.natural === true;
  const selected = natural ? 'natural' : (THEMES.has(theme) ? theme : 'classic');
  const bucket = natural ? warmingSets.natural : warmingSets.themed;
  if (bucket.key === selected) return;
  bucket.key = selected;
  bucket.images = Object.values(KINDS).map(kind => {
    const image = new Image();
    image.decoding = 'sync';
    image.loading = 'eager';
    image.src = artworkSrc(kind, selected, natural);
    if (typeof image.decode === 'function') image.decode().catch(() => {});
    return image;
  });
}

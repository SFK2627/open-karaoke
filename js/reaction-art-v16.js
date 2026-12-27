/* Open Karaoke V16: theme-specific, completely borderless floating reactions.
 * The original emoji values remain the Firebase wire protocol.
 * TV Mode uses the exact previously bundled theme artwork. Full Mode uses the original full-color PNG images.
 * No badges, circular backing plates, outlines around buttons, or network APIs.
 */
const KINDS = Object.freeze({'👏':'clap','❤️':'heart','🔥':'fire','🎤':'mic','😂':'laugh','🤩':'starstruck','🙌':'handsup','🎉':'celebrate','💃':'dance','💯':'perfect'});
const THEMES = new Set('classic neon studio disco ocean christmas spider gold pink minimal maximal futuristic vector collage retro cyberpunk popart glass clay pixel editorial y2k swiss surreal bohemian victorian graffiti aurora handwritten'.split(' '));
const ROOT = new URL('../assets/reactions/v18-themes/', import.meta.url).href;
const ROOT_NEW_FIVE = new URL('../assets/reactions/v21-new-five/', import.meta.url).href;
const NEW_FIVE = new Set(['starstruck', 'handsup', 'celebrate', 'dance', 'perfect']);
const FALLBACK = new URL('../assets/reactions/', import.meta.url).href;

export function reactionKind(emoji) { return KINDS[emoji] || null; }
export function currentReactionTheme() {
  const theme = document.body?.dataset?.tvTheme;
  return THEMES.has(theme) ? theme : 'classic';
}
function artworkSrc(kind, theme) {
  // 'original' is a display mode, not a TV theme. All ten PNGs were
  // bundled in the user's uploaded source ZIP; never recolor or recreate.
  if (theme === 'original') return `${FALLBACK}${kind}.png`;
  return `${NEW_FIVE.has(kind) ? ROOT_NEW_FIVE : ROOT}${theme}-${kind}.webp`;
}

export function makeReactionGlyph(emoji, options={}) {
  const kind = reactionKind(emoji);
  if (!kind) return null;
  const theme = options.theme === 'original' ? 'original' : (THEMES.has(options.theme) ? options.theme : currentReactionTheme());
  const glyph = document.createElement('span');
  glyph.className = `ok-reaction-glyph ok-r16-glyph ok-r16-${kind}${options.animated === false ? '' : ' ok-r16-animated'}`;
  glyph.dataset.reactionKind = kind;
  glyph.dataset.r16Theme = theme;
  glyph.setAttribute('aria-hidden', 'true');
  const img = document.createElement('img');
  img.className = 'ok-r16-artwork';
  img.src = artworkSrc(kind,theme);
  img.alt = '';
  img.draggable = false;
  img.decoding = 'async';
  img.loading = 'eager';
  img.dataset.reactionKind = kind;
  img.dataset.r16Theme = theme;
  img.addEventListener('error', () => {
    if (!img.dataset.fallbackUsed && theme !== 'original') {
      img.dataset.fallbackUsed = '1';
      console.warn(`[Open Karaoke] Theme reaction artwork not found: ${img.src}. Check assets/reactions/v21-new-five/ and theme deployment.`);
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

// Pre-warm only the active theme, not all 290 assets on low-memory TVs.
// No extra Firebase or external network traffic. URL cache shares with particles.
let warmedTheme = '';
let warmingImages = [];
export function warmReactionArt(theme = currentReactionTheme()) {
  const selected=theme === 'original' ? 'original' : (THEMES.has(theme) ? theme : 'classic');
  if (selected === warmedTheme) return;
  warmedTheme=selected;
  warmingImages=Object.values(KINDS).map(kind => {
    const image=new Image();
    image.decoding='async';
    image.src=artworkSrc(kind,selected);
    image.decode?.().catch(() => {});
    return image;
  });
}

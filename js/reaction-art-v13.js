// Open Karaoke V13: bold, opaque, animated SVG reactions.
// The original five emoji identifiers remain the RTDB wire format.
// Every glyph is built from local, fixed markup: no external artwork or SVG dependencies.
const SVG_NS = 'http://www.w3.org/2000/svg';
const KINDS = Object.freeze({ '👏': 'clap', '❤️': 'heart', '🔥': 'fire', '🎤': 'mic', '😂': 'laugh' });
export function reactionKind(emoji) { return KINDS[emoji] || null; }

// Artwork intentionally uses opaque, recognizable base colors. Host theme affects
// only the optional outer glow/button chrome, never the reaction's solid fills.
const ART = Object.freeze({
  clap: `
    <g class="ok-r13-clap-hand ok-r13-clap-left">
      <path d="M7.1 40.4 5.1 30.5 4.7 26.8c-.2-2.2 1.6-3.5 3.1-2.8l3 3.2-2-10.4c-.4-2.4 2.3-3.6 3.7-2 .4.5.7 1 .8 1.7l1.6 5.8-1.1-9.4c-.3-2.4 2.5-3.3 3.8-1.8.3.4.6 1 .7 1.6l1.4 8.4-.6-6.6c-.2-2.3 2.4-3.4 3.8-1.9.4.5.7 1.1.8 1.8l1.1 10.2c.6-1.6 1.7-2.5 2.8-2.2 1.4.4 2 2 1.5 3.5l-2.9 9.2-2.7 5.7-2.1 5.5Z" fill="#FFD078" stroke="#694017" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="m11.5 28.3 2.5 3.3M16.2 27l2.1 3.2" fill="none" stroke="#D98D43" stroke-width="1.4" stroke-linecap="round"/>
      <path d="m7.9 36.8 13.2 2.5" fill="none" stroke="#F5A956" stroke-width="2" stroke-linecap="round"/>
    </g>
    <g class="ok-r13-clap-hand ok-r13-clap-right">
      <path d="m41 40.4 2-10.1.3-3.5c.2-2.2-1.6-3.5-3.1-2.8l-3 3.2 2-10.4c.4-2.4-2.3-3.6-3.7-2-.4.5-.7 1-.8 1.7l-1.6 5.8 1.1-9.4c.3-2.4-2.5-3.3-3.8-1.8-.3.4-.6 1-.7 1.6l-1.4 8.4.6-6.6c.2-2.3-2.4-3.4-3.8-1.9-.4.5-.7 1.1-.8 1.8l-1.1 10.2c-.6-1.6-1.7-2.5-2.8-2.2-1.4.4-2 2-1.5 3.5l2.9 9.2 2.7 5.7 2.1 5.5Z" fill="#FFC069" stroke="#694017" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="m36.5 28.3-2.5 3.3M31.8 27l-2.1 3.2" fill="none" stroke="#D98D43" stroke-width="1.4" stroke-linecap="round"/>
      <path d="m40 36.8-13.2 2.5" fill="none" stroke="#ED9A49" stroke-width="2" stroke-linecap="round"/>
    </g>
    <g class="ok-r13-clap-rays" fill="none" stroke="#FFD74C" stroke-width="2.6" stroke-linecap="round">
      <path d="M24 3.5v5M16.6 4.6l-2 3.6M31.4 4.6l2 3.6"/>
    </g>`,
  heart: `
    <g class="ok-r13-heart-body">
      <path d="M24 42.2 8.2 27.5C-1.6 18.3 5.8 6.4 15.2 9.2c4.1 1.3 6.6 3.6 8.8 6.6 2.3-3 4.9-5.3 8.8-6.6 9.6-2.9 16.8 9.1 7 18.3L24 42.2Z" fill="#FF416B" stroke="#812141" stroke-width="2" stroke-linejoin="round"/>
      <path d="M11.6 16.7c1.4-3.3 5.1-4.6 8.5-2.1" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
      <path d="M32.6 13.4c2.4-.4 4.4.4 5.7 2.1" fill="none" stroke="#FF9BB4" stroke-width="2.2" stroke-linecap="round"/>
    </g>`,
  fire: `
    <g class="ok-r13-flame">
      <path d="M24 3.9c2.9 8.2-.5 12.2-3.1 16.3-1.3-2.5-1.5-5-1.2-7.8C9.3 19.4 5.6 28.2 9.9 36.7c2.7 5.3 7.8 8 14.1 8 8.9 0 16.2-5.8 16.2-14.6 0-8.7-4.8-14.5-10.8-19.7.2 5-1.1 8.7-4.4 11.6 1.9-6.3 1.4-11.6-1-15.8Z" fill="#FF622E" stroke="#852A1A" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M23.9 20.1c1.4 5-1.2 7.7-3.7 10.3-.5-2.1-.3-3.9.3-5.5-5.9 4.8-7.7 10.3-4 14.7 1.8 2.2 4.4 3.5 7.6 3.5 5.6 0 9.6-3.8 9-9.3-.3-3.5-2.1-7.1-6.1-10.8.1 3.7-1 5.1-2.5 6.5.4-3.8-.3-6.4-1.7-9Z" fill="#FFC82E"/>
      <path d="M24.6 31.1c.8 3-1.8 4.4-1.6 7.4.1 1.6 1.6 2.4 3.1 2 2.5-.8 3.4-3.6 1.9-6.1-.3 1.8-1.5 2.8-2.7 3.3.3-2.3.2-4.5-.7-6.6Z" fill="#FFF5AB"/>
    </g>`,
  mic: `
    <g class="ok-r13-mic-body">
      <rect x="17" y="5" width="14" height="27" rx="7" fill="#8260F2" stroke="#372367" stroke-width="1.9"/>
      <path d="M18.9 11a5.6 5.6 0 0 1 4.6-4" fill="none" stroke="#EBDBFF" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M20.5 17h7M20.5 21h7" stroke="#D8C8FF" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M12 23.5v2.6c0 7.2 5.1 12.1 12 12.1s12-4.9 12-12.1v-2.6" fill="none" stroke="#4BE8EC" stroke-width="3.3" stroke-linecap="round"/>
      <path d="M24 38v6.2m-7 0h14" fill="none" stroke="#403080" stroke-width="3.4" stroke-linecap="round"/>
    </g>
    <g class="ok-r13-mic-waves" fill="none" stroke="#5CF6EF" stroke-width="2.5" stroke-linecap="round">
      <path d="M8.4 16.3c-2.1 2.8-2.1 8 0 10.4M39.6 16.3c2.1 2.8 2.1 8 0 10.4"/>
    </g>`,
  laugh: `
    <g class="ok-r13-laugh-face">
      <circle cx="24" cy="23.6" r="18.6" fill="#FFD641" stroke="#805018" stroke-width="1.9"/>
      <path d="m12.1 17.2 5-3.1-4.7-2.2M35.9 17.2l-5-3.1 4.7-2.2" stroke="#523016" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M13.7 26.7c1.2 9.5 4.8 13.4 10.3 13.4s9.1-3.9 10.3-13.4a31 31 0 0 1-20.6 0Z" fill="#633040" stroke="#4C242F" stroke-width="1.2"/>
      <path d="M17.2 28.4c4.3 1.8 9.4 1.8 13.6 0" fill="none" stroke="#FFFFFF" stroke-width="3.1" stroke-linecap="round"/>
      <path d="M20 36.3c2.8-2.2 5.2-2.1 8 0" fill="none" stroke="#FF7999" stroke-width="2.6" stroke-linecap="round"/>
    </g>
    <g class="ok-r13-laugh-tears" fill="#39BDFA" stroke="#125F98" stroke-width="1.35">
      <path d="M7.6 20.4c-4 4.5-4.2 7.5-1.1 8.1 3.1.7 4.1-2.3 1.1-8.1Z"/>
      <path d="M40.4 20.4c4 4.5 4.2 7.5 1.1 8.1-3.1.7-4.1-2.3-1.1-8.1Z"/>
    </g>`
});

export function makeReactionGlyph(emoji, options = {}) {
  const kind = reactionKind(emoji);
  if (!kind) return null;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 48 48');
  svg.setAttribute('class', `ok-reaction-glyph ok-r13-glyph ok-r13-${kind}${options.animated === false ? '' : ' ok-r13-animated'}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = ART[kind];
  return svg;
}

export function hydrateReactionButtons(root = document) {
  root.querySelectorAll('.guest-reaction-btn[data-reaction]').forEach(button => {
    const glyph = makeReactionGlyph(button.dataset.reaction, { animated: false });
    if (!glyph) return;
    button.querySelector('.ok-reaction-glyph')?.remove();
    button.prepend(glyph);
  });
}

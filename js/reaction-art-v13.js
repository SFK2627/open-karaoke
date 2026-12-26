// Open Karaoke V13.1: solid, readable, animated SVG reactions.
// Reactions stay clearly visible on every theme while still borrowing
// the active theme through accent glows / spark colors.
const SVG_NS = 'http://www.w3.org/2000/svg';
const KINDS = Object.freeze({ '👏': 'clap', '❤️': 'heart', '🔥': 'fire', '🎤': 'mic', '😂': 'laugh' });
export function reactionKind(emoji) { return KINDS[emoji] || null; }

const ART = Object.freeze({
  clap: `
    <g class="ok-r13-clap-shadow" opacity=".16">
      <ellipse cx="24" cy="42" rx="14" ry="3.3" fill="#000"/>
    </g>
    <g class="ok-r13-clap-hand ok-r13-clap-left">
      <path d="M12.6 37.7c-1.7-4.6-3.2-9.4-3.9-13.8-.4-2.2 1.4-3.8 3.2-3l2.2 1 1-9.4c.2-2.1 2.5-3.2 4-1.7.5.5.8 1.1.9 1.8l1.1 8 .9-10.4c.2-2.2 2.7-3.2 4.2-1.6.5.6.8 1.3.8 2l.1 8.6 1-6.6c.3-1.9 2.6-2.7 4-1.4.5.5.8 1.2.8 1.9V26c.8-1 2.2-1.3 3.2-.5 1.1.8 1.4 2.4.7 3.6l-5.2 9.1-1.9 2.6-3.4 1.6-7.1-.2-3.6-1.7-2-2.8Z" fill="#FFD596" stroke="#6F431D" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M15.8 14.6c.8.3 1.4 1 1.5 1.9l1.1 7.7m4-13.2c.8.3 1.4 1 1.5 1.9l.8 8.2m4.5-7.2c.7.3 1.3.9 1.4 1.7l.2 8.1" fill="none" stroke="#9E6230" stroke-width="1.15" stroke-linecap="round"/>
      <path d="M11.8 31.6c3.2 3.2 7 5 12 5.5" fill="none" stroke="#F5AD66" stroke-width="1.9" stroke-linecap="round"/>
    </g>
    <g class="ok-r13-clap-hand ok-r13-clap-right">
      <path d="M35.4 37.7c1.7-4.6 3.2-9.4 3.9-13.8.4-2.2-1.4-3.8-3.2-3l-2.2 1-1-9.4c-.2-2.1-2.5-3.2-4-1.7-.5.5-.8 1.1-.9 1.8l-1.1 8-.9-10.4c-.2-2.2-2.7-3.2-4.2-1.6-.5.6-.8 1.3-.8 2l-.1 8.6-1-6.6c-.3-1.9-2.6-2.7-4-1.4-.5.5-.8 1.2-.8 1.9V26c-.8-1-2.2-1.3-3.2-.5-1.1.8-1.4 2.4-.7 3.6l5.2 9.1 1.9 2.6 3.4 1.6 7.1-.2 3.6-1.7 2-2.8Z" fill="#FFC977" stroke="#6F431D" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M32.2 14.6c-.8.3-1.4 1-1.5 1.9l-1.1 7.7m-4-13.2c-.8.3-1.4 1-1.5 1.9l-.8 8.2m-4.5-7.2c-.7.3-1.3.9-1.4 1.7l-.2 8.1" fill="none" stroke="#9E6230" stroke-width="1.15" stroke-linecap="round"/>
      <path d="M36.2 31.6c-3.2 3.2-7 5-12 5.5" fill="none" stroke="#F2A04F" stroke-width="1.9" stroke-linecap="round"/>
    </g>
    <g class="ok-r13-clap-rays" fill="none" stroke="var(--ok-r13-accent, #FFD84A)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
      <path d="M23.9 5v5.6"/>
      <path d="m15.5 8 2.4 3.7"/>
      <path d="m32.5 8-2.4 3.7"/>
      <path d="m24 16.6 2.2 2.2-2.2 2.2-2.2-2.2z" fill="var(--ok-r13-accent-2, #FFF4A8)" stroke="var(--ok-r13-accent, #FFD84A)"/>
    </g>`,
  heart: `
    <g class="ok-r13-heart-body">
      <path d="M24 42.2 8.2 27.5C-1.6 18.3 5.8 6.4 15.2 9.2c4.1 1.3 6.6 3.6 8.8 6.6 2.3-3 4.9-5.3 8.8-6.6 9.6-2.9 16.8 9.1 7 18.3L24 42.2Z" fill="#FF416B" stroke="#812141" stroke-width="2" stroke-linejoin="round"/>
      <path d="M11.6 16.7c1.4-3.3 5.1-4.6 8.5-2.1" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
      <path d="M32.6 13.4c2.4-.4 4.4.4 5.7 2.1" fill="none" stroke="var(--ok-r13-accent-2, #FF9BB4)" stroke-width="2.2" stroke-linecap="round"/>
    </g>`,
  fire: `
    <g class="ok-r13-flame">
      <path d="M24 3.9c2.9 8.2-.5 12.2-3.1 16.3-1.3-2.5-1.5-5-1.2-7.8C9.3 19.4 5.6 28.2 9.9 36.7c2.7 5.3 7.8 8 14.1 8 8.9 0 16.2-5.8 16.2-14.6 0-8.7-4.8-14.5-10.8-19.7.2 5-1.1 8.7-4.4 11.6 1.9-6.3 1.4-11.6-1-15.8Z" fill="#FF622E" stroke="#852A1A" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M23.9 20.1c1.4 5-1.2 7.7-3.7 10.3-.5-2.1-.3-3.9.3-5.5-5.9 4.8-7.7 10.3-4 14.7 1.8 2.2 4.4 3.5 7.6 3.5 5.6 0 9.6-3.8 9-9.3-.3-3.5-2.1-7.1-6.1-10.8.1 3.7-1 5.1-2.5 6.5.4-3.8-.3-6.4-1.7-9Z" fill="#FFC82E"/>
      <path d="M24.6 31.1c.8 3-1.8 4.4-1.6 7.4.1 1.6 1.6 2.4 3.1 2 2.5-.8 3.4-3.6 1.9-6.1-.3 1.8-1.5 2.8-2.7 3.3.3-2.3.2-4.5-.7-6.6Z" fill="#FFF5AB"/>
      <path d="M12.2 37.4c2.8 1.3 4.7 1.9 6.8 2.1" fill="none" stroke="var(--ok-r13-accent, #FFD84A)" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
    </g>`,
  mic: `
    <g class="ok-r13-mic-body">
      <path d="M28.8 6.8c4.8 0 8.8 3.6 9.2 8.3.4 5.1-3.5 9.6-8.6 10l-4.8.4-4.2 7.4c-.8 1.4-2.6 1.9-4 1.1s-1.9-2.6-1.1-4l4.3-7.5-1.5-4.5c-1.6-4.8 1-10 5.8-11.6 1-.4 2-.5 3-.5h1.9Z" fill="#BEB4FF" stroke="#48317E" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M28.3 9.3c3.6 0 6.7 2.7 7 6.3.3 3.9-2.7 7.4-6.7 7.7l-8.8.7-1.2-3.7c-1.2-3.5.7-7.3 4.2-8.5.7-.3 1.5-.4 2.3-.4h3.2Z" fill="#5A3EA4"/>
      <path d="M24.1 12.4h5.7M23.5 15.7h7.5M22.9 19h7.8" fill="none" stroke="#EDE7FF" stroke-width="1.45" stroke-linecap="round"/>
      <path d="M21.2 23.1 18 28.6m-2 3.5-1.5 2.6" fill="none" stroke="#3E2A74" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M12.3 37.8h11.6" fill="none" stroke="#3E2A74" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M20.3 24.3c2 .8 4.2 1.2 6.3 1.1" fill="none" stroke="var(--ok-r13-accent-2, #65F4F0)" stroke-width="1.5" stroke-linecap="round"/>
    </g>
    <g class="ok-r13-mic-waves" fill="none" stroke="var(--ok-r13-accent, #58F4EF)" stroke-width="2.4" stroke-linecap="round">
      <path d="M33.5 10.2c3.1 1.3 5.2 4.1 5.9 7.5"/>
      <path d="M34.8 25.9c3.5-1.6 5.8-5.1 6.2-8.9"/>
      <path d="M37.9 13.4c1.6 1 2.7 2.7 3.1 4.5"/>
      <path d="M39 22.5c1.8-.8 3.1-2.5 3.5-4.4"/>
    </g>`,
  laugh: `
    <g class="ok-r13-laugh-face">
      <circle cx="24" cy="23.6" r="18.6" fill="#FFD641" stroke="#805018" stroke-width="1.9"/>
      <path d="m12.1 17.2 5-3.1-4.7-2.2M35.9 17.2l-5-3.1 4.7-2.2" stroke="#523016" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M13.7 26.7c1.2 9.5 4.8 13.4 10.3 13.4s9.1-3.9 10.3-13.4a31 31 0 0 1-20.6 0Z" fill="#633040" stroke="#4C242F" stroke-width="1.2"/>
      <path d="M17.2 28.4c4.3 1.8 9.4 1.8 13.6 0" fill="none" stroke="#FFFFFF" stroke-width="3.1" stroke-linecap="round"/>
      <path d="M20 36.3c2.8-2.2 5.2-2.1 8 0" fill="none" stroke="#FF7999" stroke-width="2.6" stroke-linecap="round"/>
    </g>
    <g class="ok-r13-laugh-tears" fill="var(--ok-r13-accent, #39BDFA)" stroke="#125F98" stroke-width="1.35">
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
  svg.setAttribute('data-reaction-kind', kind);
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

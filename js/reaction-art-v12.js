// V12: purely visual SVG artwork; the database keeps the original emoji values.
const SVG_NS = "http://www.w3.org/2000/svg";
const ICON_IDS = Object.freeze({ "👏": "clap", "❤️": "heart", "🔥": "fire", "🎤": "mic", "😂": "laugh" });
export function reactionKind(emoji) { return ICON_IDS[emoji] || null; }
export function makeReactionGlyph(emoji) {
  const kind = reactionKind(emoji);
  if (!kind) return null;
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "ok-reaction-glyph");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const use = document.createElementNS(SVG_NS, "use");
  use.setAttribute("href", `#ok-react-${kind}`);
  svg.appendChild(use);
  return svg;
}

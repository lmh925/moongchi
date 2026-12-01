// Render-style presets for rigs (MIT). A project overrides these in its own art config.
//  A — simple hand-drawn: even warm outline, flat fills, no shading parts.
//  B — premium hand-drawn: thinner tinted outline + parts tagged only:'B' (shade, light, blush, fur detail).
export const STYLES = {
  A: { lw: 5, line: '#5b3a2c', wobble: 1.6 },
  B: { lw: 3.4, line: '#5b3a2c', wobble: 1.0 },
  flat: { lw: 0, outline: false },
  silhouette: { lw: 0, outline: false },
};

/** SVG filter that gives outlines a slightly unsteady, drawn-by-hand edge. seed varies per frame only if wanted ("boil"). */
export function wobbleDefs(st, seed = 3) {
  if (!st || !st.wobble) return '';
  const boil = st.boil ? seed : 3;
  return `<filter id="wob" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="${boil}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${st.wobble * 2.2}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
}

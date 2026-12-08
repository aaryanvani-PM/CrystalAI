/** A contrasting halo keeps authored labels readable over light and dark geometry. */
export function illustrationLabelPaint(fill?: string, fontSize = 18) {
  let hex = fill?.replace(/^#/, '') || 'e2e8f0';
  if (hex === 'none' || !/^(?:[a-f\d]{3}|[a-f\d]{4}|[a-f\d]{6}|[a-f\d]{8})$/i.test(hex)) hex = 'e2e8f0';
  if (hex.length <= 4) hex = hex.slice(0, 3).split('').map(c => c + c).join('');
  else hex = hex.slice(0, 6);
  const [r, g, b] = [0, 2, 4].map(i => {
    const value = parseInt(hex.slice(i, i + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return { fill: `#${hex}`, stroke: luminance > 0.179 ? '#09090b' : '#ffffff', strokeWidth: Math.max(1, fontSize * 0.12), paintOrder: 'stroke' as const, strokeLinejoin: 'round' as const };
}

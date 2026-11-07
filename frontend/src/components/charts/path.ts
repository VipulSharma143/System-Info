/** Smooth line through the points (quadratic midpoints: soft curve, never overshoots the data). */
export function smoothPath(coords: readonly (readonly [number, number])[]): string {
  if (coords.length === 0) return '';
  let path = `M${coords[0][0].toFixed(1)},${coords[0][1].toFixed(1)}`;
  for (let i = 1; i < coords.length; i++) {
    const [px, py] = coords[i - 1];
    const [x, y] = coords[i];
    path += ` Q${px.toFixed(1)},${py.toFixed(1)} ${((px + x) / 2).toFixed(1)},${((py + y) / 2).toFixed(1)}`;
  }
  const [lx, ly] = coords[coords.length - 1];
  return `${path} L${lx.toFixed(1)},${ly.toFixed(1)}`;
}

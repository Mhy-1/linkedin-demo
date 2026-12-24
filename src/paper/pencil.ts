/** Lines drawn by a hand that is steady but not a ruler. The same seed always draws the same line. */
function hand(seed: number) {
  let state = Math.imul(seed + 1, 2654435761) >>> 0;
  return (spread: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state / 2 ** 32 - 0.5) * 2 * spread;
  };
}

const p = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;

export function stroke(x1: number, y1: number, x2: number, y2: number, seed: number): string {
  const waver = hand(seed);
  const length = Math.hypot(x2 - x1, y2 - y1);
  const pieces = Math.max(1, Math.round(length / 70));
  const [nx, ny] = length ? [-(y2 - y1) / length, (x2 - x1) / length] : [0, 0];
  const at = (t: number, off: number) => [x1 + (x2 - x1) * t + nx * off, y1 + (y2 - y1) * t + ny * off] as const;
  let path = `M${p(...at(0, waver(0.8)))}`;
  for (let i = 0; i < pieces; i++)
    path += `C${p(...at((i + 0.33) / pieces, waver(1.1)))} ${p(...at((i + 0.66) / pieces, waver(1.1)))} ${p(...at((i + 1) / pieces, waver(0.7)))}`;
  return path;
}

/** A loose ring that overshoots where it closes. */
export function ring(x: number, y: number, width: number, height: number, seed: number): string {
  const waver = hand(seed);
  const [cx, cy, rx, ry] = [x + width / 2, y + height / 2, width / 2, height / 2];
  const steps = 14;
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const turn = -2.2 + (i / steps) * (Math.PI * 2 + 0.55);
    const grow = 1 + (i / steps) * 0.09 + waver(0.018);
    return [cx + Math.cos(turn) * rx * grow, cy + Math.sin(turn) * ry * grow] as const;
  });
  let path = '';
  points.forEach((point, i) => {
    const next = points[i + 1];
    if (i === 0) path = `M${p(...point)}`;
    else if (next) path += `Q${p(...point)} ${p((point[0] + next[0]) / 2, (point[1] + next[1]) / 2)}`;
    else path += `L${p(...point)}`;
  });
  return path;
}

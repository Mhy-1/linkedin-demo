/**
 * The sheet hangs in front of the field, facing the reader. Below the crease it turns back around
 * a small bend, and the eye sits lower than the crease, so the printed side of the flap is seen
 * from below, going away. Angles are in radians: 0 is flat, a quarter turn points straight back.
 */
export interface Lens {
  /** Distance from the eye to the sheet. */
  distance: number;
  /** How far the eye sits below the crease. */
  eye: number;
}

export const BEND_RADIUS = 4.6;
export const BEND_STRIPS = 9;
const STEEPEST = 1.75;

export function lensFor(sheetWidth: number): Lens {
  return { distance: Math.max(1000, sheetWidth * 1.65), eye: Math.max(290, sheetWidth * 0.5) };
}

/** How far below the crease the free edge of the flap appears. */
export function seenHeight(angle: number, length: number, { distance, eye }: Lens): number {
  const fall = length * Math.cos(angle);
  const depth = length * Math.sin(angle);
  return eye + ((fall - eye) * distance) / (distance + depth);
}

/** The angle at which the free edge appears at `height`, so that the paper follows the hand. */
export function angleForHeight(height: number, length: number, lens: Lens): number {
  let flatter = 0;
  let steeper = STEEPEST;
  for (let i = 0; i < 28; i++) {
    const middle = (flatter + steeper) / 2;
    if (seenHeight(middle, length, lens) > height) flatter = middle;
    else steeper = middle;
  }
  return (flatter + steeper) / 2;
}

/** How far below the crease a folded flap can reach, however long the post is. */
export const highestFlap = (sheetWidth: number) => Math.max(150, sheetWidth * 0.245);

/**
 * Where the flap comes to rest. A longer flap leans back further, so three hidden lines and three
 * hidden screens both stay in view, and depth shows how much is hidden.
 */
export function restAngle(length: number, sheetWidth: number): number {
  const height = highestFlap(sheetWidth) * (1 - Math.exp(-length / (70 + sheetWidth * 0.27)));
  return angleForHeight(height, length, lensFor(sheetWidth));
}

/** Places a piece of the sheet, given in distances from the crease, under the one shared eye. */
export function place(lens: Lens, down: number, back: number, angle: number): string {
  return (
    `translateY(${lens.eye}px) perspective(${lens.distance}px) translateY(${-lens.eye}px) ` +
    `translate3d(0,${down.toFixed(2)}px,${(-back).toFixed(2)}px) rotateX(${(-angle).toFixed(4)}rad)`
  );
}

/** The bend as short straight strips, and the point where the flat part of the flap begins. */
export function bend(angle: number) {
  const length = (BEND_RADIUS * angle) / BEND_STRIPS;
  let down = 0;
  let back = 0;
  const strips = Array.from({ length: BEND_STRIPS }, (_, index) => {
    const turn = (angle * (index + 0.5)) / BEND_STRIPS;
    const strip = { down, back, angle: turn, length };
    down += length * Math.cos(turn);
    back += length * Math.sin(turn);
    return strip;
  });
  return { strips, down, back };
}

/** One lamp, above and in front of the sheet. */
const LAMP = { up: 0.5, front: 0.866 };

/**
 * The shadow on the field, measured from the crease in the plane of the field: the shadow of the
 * front, joined by that of the flap. It runs on above, where the sheet hides it, and below, where
 * it fades.
 */
export function shadowOn(sheetWidth: number, front: number, flap: number, angle: number) {
  const behind = 110 + sheetWidth * 0.32;
  const slope = LAMP.up / LAMP.front;
  const crease = behind * slope;
  const edge = flap * Math.cos(angle) + Math.max(50, behind - flap * Math.sin(angle)) * slope;
  return { behind, top: Math.min(crease - front, edge) - front * 0.4, bottom: Math.max(crease, edge) + front * 0.42 };
}

/**
 * Colour of white paper turned back by `angle`. The lamp lights what faces it, the room in front
 * fills the rest, and the blue field throws its own colour on whatever turns toward it. `away`
 * runs from 0 at the crease to 1 at the free edge, which sits closest to the field.
 */
export function paperColour(angle: number, away = 0): [number, number, number] {
  const front = Math.cos(angle);
  const under = Math.sin(angle);
  const lamp = Math.max(0, front * LAMP.front - under * LAMP.up) / LAMP.front;
  const occlusion = 1 - 0.4 * under * away ** 0.8;
  const white = 0.5 * lamp + 0.5 * (0.5 + 0.5 * front) * occlusion;
  const field = under * (0.62 + 0.24 * away) * occlusion;
  const channel = (white255: number, field255: number) =>
    Math.round(Math.min(255, white255 * white + field255 * field));
  return [channel(255, 52), channel(255, 82), channel(255, 246)];
}

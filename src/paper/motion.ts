import { angleForHeight, bend, BEND_RADIUS, lensFor, paperColour, place, restAngle, seenHeight, shadowOn } from './geometry.ts';

export interface Pieces {
  flap: HTMLElement;
  /** What is printed on the flap. It slides by the length of the bend, so no line is skipped. */
  print: HTMLElement;
  shades: HTMLElement[];
  strips: HTMLElement[];
  turn: HTMLElement;
  shadow: HTMLElement;
  handle: HTMLElement;
}

export interface Measures {
  sheetWidth: number;
  /** Height of the part above the crease. */
  front: number;
  /** Length of the part below it. */
  flap: number;
}

const SHADOW_HEIGHT = 300;

const rgb = (colour: readonly number[]) => `rgb(${colour.join(' ')})`;

/**
 * Turns the flap. React draws what is printed; this class alone moves the paper, by writing to a
 * few elements per frame, and stops asking for frames as soon as the paper is still.
 */
export class FoldMotion {
  private angle = 0;
  private speed = 0;
  private open = true;
  private held = false;
  private frame = 0;
  private last = 0;
  private flat: boolean | null = null;
  private measures: Measures | null = null;
  private still = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(
    private pieces: Pieces,
    private onFlat: (flat: boolean) => void,
  ) {}

  /** Called whenever the text, the screen or the size of the page changes the sheet. */
  measure(measures: Measures) {
    this.measures = measures;
    const rest = this.rest;
    const [deep] = this.pieces.shades;
    if (deep) {
      const stops = [0, 0.06, 0.15, 0.3, 0.5, 0.75, 1].map((away) => `${rgb(paperColour(rest, away))} ${away * 100}%`);
      deep.style.backgroundImage = `linear-gradient(${stops.join()})`;
    }
    this.run();
  }

  turn(open: boolean, atOnce = false) {
    this.open = open;
    this.go(atOnce);
  }

  /** The free edge goes where the pointer is, measured from the crease. */
  pull(height: number) {
    if (!this.measures) return;
    this.held = true;
    this.speed = 0;
    this.angle = angleForHeight(height, this.measures.flap, lensFor(this.measures.sheetWidth));
    this.run();
  }

  /** Lets go. True when the sheet was pulled flat enough to stay open. */
  release(): boolean {
    this.held = false;
    this.open = this.angle < 0.16;
    this.go();
    return this.open;
  }

  get seen(): number {
    const { measures } = this;
    return measures ? seenHeight(this.angle, measures.flap, lensFor(measures.sheetWidth)) : 0;
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private get rest() {
    return this.measures ? restAngle(this.measures.flap, this.measures.sheetWidth) : 0;
  }

  private get goal() {
    return this.open ? 0 : this.rest;
  }

  private go(atOnce = false) {
    if (atOnce || this.still.matches) {
      this.angle = this.goal;
      this.speed = 0;
    }
    this.run();
  }

  private run() {
    if (this.frame) return;
    this.last = performance.now();
    this.step(this.last);
  }

  private step = (now: number) => {
    const seconds = Math.min(0.032, (now - this.last) / 1000);
    this.last = now;
    if (!this.held) this.spring(seconds);
    this.draw();
    const settled = this.held || (this.angle === this.goal && this.speed === 0);
    this.frame = settled ? 0 : requestAnimationFrame(this.step);
  };

  /** Heavy paper: slow to start, one small spring back at the crease, no bounce when it lies down. */
  private spring(seconds: number) {
    const stiffness = this.open ? 95 : 120;
    const damping = this.open ? 19.5 : 14.5;
    for (let left = seconds; left > 0; left -= 0.004) {
      const slice = Math.min(0.004, left);
      this.speed += ((this.goal - this.angle) * stiffness - this.speed * damping) * slice;
      this.angle += this.speed * slice;
    }
    if (this.angle < 0) this.angle = this.speed = 0;
    if (Math.abs(this.goal - this.angle) < 0.0008 && Math.abs(this.speed) < 0.004) {
      this.angle = this.goal;
      this.speed = 0;
    }
  }

  private draw() {
    const { pieces, measures, angle } = this;
    if (!measures) return;
    const { sheetWidth } = measures;
    const lens = lensFor(sheetWidth);
    const { strips, down, back } = bend(angle);

    strips.forEach((strip, index) => {
      const element = pieces.strips[index];
      if (!element) return;
      element.style.height = `${strip.length + 0.5}px`;
      element.style.transform = place(lens, strip.down, strip.back, strip.angle);
      element.style.backgroundColor = rgb(paperColour(strip.angle));
    });

    pieces.flap.style.transform = place(lens, down, back, angle);
    pieces.print.style.transform = `translateY(${(-measures.front - BEND_RADIUS * angle).toFixed(2)}px)`;
    const dark = 1 - (paperColour(angle, 0.5)[0] / 255);
    const darkest = 1 - paperColour(this.rest, 0.5)[0] / 255;
    const shade = darkest > 0 ? Math.min(1, dark / darkest) : 0;
    for (const element of pieces.shades) element.style.opacity = String(shade);
    pieces.shadow.style.opacity = String(0.6 + 0.4 * shade);
    pieces.turn.style.opacity = String(Math.min(1, Math.sin(Math.min(angle, 1.57)) * 1.1));

    const edge = down + this.seen;
    pieces.handle.style.setProperty('--edge', `${edge.toFixed(1)}px`);
    // The tab faces the reader. It shrinks with distance, though less than it should, to stay legible.
    const far = lens.distance / (lens.distance + measures.flap * Math.sin(angle));
    pieces.handle.style.setProperty('--far', Math.max(0.82, Math.sqrt(far)).toFixed(3));

    const { behind, top, bottom } = shadowOn(sheetWidth, measures.front, measures.flap, angle);
    pieces.shadow.style.transform = `${place(lens, top, behind, 0)} scaleY(${((bottom - top) / SHADOW_HEIGHT).toFixed(3)})`;

    const flat = angle === 0 && this.open && !this.held;
    if (flat !== this.flat) this.onFlat((this.flat = flat));
  }
}

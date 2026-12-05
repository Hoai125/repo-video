import {easeIn, easeOut, prog} from '../lib';
import script from './script.json';
import timeline from './timeline.json';

type Line = {id: string; say: string; sub: string; hold?: number; gap?: number};
type Chapter = {id: string; label: string; title: string; dates: string; lead: number; tail: number; lines: Line[]};
type TLChapter = {id: string; start: number; end: number; lines: string[]};

export const TLD = timeline as unknown as {
  fps: number;
  duration: number;
  chapters: TLChapter[];
  lines: Record<string, [number, number]>;
};
const SCRIPT = script as unknown as {chapters: Chapter[]};

/** Start and end (seconds) of a narration line; every beat hangs off these. */
export const L = (id: string) => {
  const v = TLD.lines[id];
  if (!v) throw new Error(`Unknown narration line ${id}`);
  return {a: v[0], b: v[1]};
};

export const CHAPTERS = SCRIPT.chapters.map((c) => {
  const t = TLD.chapters.find((x) => x.id === c.id);
  if (!t) throw new Error(`Chapter ${c.id} missing from timeline`);
  return {id: c.id, label: c.label, title: c.title, dates: c.dates, lead: c.lead, start: t.start, end: t.end};
});

export const CH = (id: string) => {
  const c = CHAPTERS.find((x) => x.id === id);
  if (!c) throw new Error(`Unknown chapter ${id}`);
  return c;
};

export const SUBS = SCRIPT.chapters.flatMap((c) =>
  c.lines.map((l) => ({id: l.id, a: TLD.lines[l.id][0], b: TLD.lines[l.id][1], text: l.sub})),
);

/** 0 before `a`, eases in over `fin`, holds, eases out so it is gone at `b`. */
export const env = (t: number, a: number, b: number, fin = 0.5, fout = 0.4) =>
  Math.min(prog(t, a, a + fin, easeOut), 1 - prog(t, b - fout, b, easeIn));

/** True when t is inside [a, b] with a margin, used to skip rendering idle layers. */
export const live = (t: number, a: number, b: number, margin = 0.5) => t > a - margin && t < b + margin;

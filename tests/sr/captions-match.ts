/**
 * 022bf decisions 7 and 8: when a caption holds a text, and when a caption
 * resolves a presence fault. Landing 1's marks in the run summary and
 * landing 2's resolution call these functions, so they cannot drift.
 * Amended 2026-12-06 (`022bn`): for F1, the text begins the caption, after
 * `without` and a leading run of lead words (`LEADS`, `begins()`).
 *
 * This file imports only `rules.ts`, so the report reads it alone.
 */
import {
  normalise,
  type Resolved,
  type Shown,
  type Spoken,
} from "./rules.ts";

const formsOf = (text: Spoken): string[] =>
  typeof text === "string" ? [text] : [...text];

/**
 * Decision 5: the helper's recognised lines, top to bottom, as one text:
 * joined by a space, or by nothing after a line that ends in "-", since
 * the panel wraps "Control-Option-" onto a new line.
 */
export function joinLines(lines: string[]): string {
  let out = "";
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    out += out === "" || out.endsWith("-") ? line : ` ${line}`;
  }
  return out;
}

/**
 * Decision 7, step 1: the glyphs the panel's close button, or a fade, can
 * leave before a caption's text, as a lone first token.
 */
const GLYPHS = new Set(["x", "×", "*", "•"]);

/** A caption's text, normalised, with a lone leading glyph dropped. */
export function cleanCaption(text: string): string {
  const n = normalise(text);
  const [first, ...rest] = n.split(" ");
  return first !== undefined && GLYPHS.has(first) ? rest.join(" ") : n;
}

/** Decision 7, step 3: what a word loses at either end. */
const EDGE = /^[.;:!?()[\]{}]+|[.;:!?()[\]{}]+$/g;

/** A normalised text's words, each without its edge punctuation. */
const wordsOf = (n: string): string[] =>
  n
    .split(" ")
    .map((w) => w.replace(EDGE, ""))
    .filter(Boolean);

/** Whether two strings are at most one edit apart: one letter inserted, removed or changed. */
function withinOneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    let diff = 0;
    for (let i = 0; i < a.length; i++)
      if (a[i] !== b[i] && ++diff > 1) return false;
    return true;
  }
  const [s, l] = a.length < b.length ? [a, b] : [b, a];
  let i = 0;
  while (i < s.length && s[i] === l[i]) i++;
  return s.slice(i) === l.slice(i + 1);
}

const DIGIT = /\d/;

/**
 * Decision 7, step 4: two words match when they are equal, or when both
 * have 5 or more characters and no digit, their last letters are the same
 * once "rn" becomes "m" in each, and, without their last letters, they
 * are one edit apart. Short words and numbers are exact; so is a word's
 * end, where English marks a different word (plurals, tenses).
 */
export function wordsMatch(a: string, b: string): boolean {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  if (x === y) return true;
  if (x.length < 5 || y.length < 5 || DIGIT.test(x) || DIGIT.test(y))
    return false;
  const fx = x.replaceAll("rn", "m");
  const fy = y.replaceAll("rn", "m");
  if (fx.at(-1) !== fy.at(-1)) return false;
  return withinOneEdit(fx.slice(0, -1), fy.slice(0, -1));
}

/** Where `want` matches a run of `words`, in order with nothing between, by `match`. */
function runsOf(
  words: string[],
  want: string[],
  match: (a: string, b: string) => boolean,
): number[] {
  const at: number[] = [];
  if (!want.length) return at;
  for (let i = 0; i + want.length <= words.length; i++)
    if (want.every((w, k) => match(words[i + k]!, w))) at.push(i);
  return at;
}

/**
 * Decision 7, step 2: each `without` text taken out wherever a run of its
 * words matches loosely: every word within one edit, at any place, digits
 * included, so a status misread "Page 12 of I2" is still taken out.
 */
function takeOut(words: string[], without: readonly string[]): string[] {
  let out = words;
  for (const text of without) {
    const want = wordsOf(normalise(text));
    if (!want.length) continue;
    const kept: string[] = [];
    for (let i = 0; i < out.length;) {
      if (
        i + want.length <= out.length &&
        want.every((w, k) => withinOneEdit(out[i + k]!, w))
      )
        i += want.length;
      else kept.push(out[i++]!);
    }
    out = kept;
  }
  return out;
}

/**
 * Decision 7: whether a caption holds a text, any of its spoken forms: the
 * form's words match a run of the caption's words, in order, with nothing
 * between, once a lone leading glyph and each `without` text are taken out
 * of the caption. `exact` asks every word to be equal: the guard's
 * comparison (criterion 1.4).
 */
export function holds(
  caption: string,
  text: Spoken,
  without: readonly string[] = [],
  { exact = false }: { exact?: boolean } = {},
): boolean {
  const words = takeOut(wordsOf(cleanCaption(caption)), without);
  const match = exact ? (a: string, b: string) => a === b : wordsMatch;
  return formsOf(text).some(
    (f) => runsOf(words, wordsOf(normalise(f)), match).length > 0,
  );
}

/**
 * 022bf decision 8, condition 2, amended 2026-12-06 (`022bn`): the words
 * VoiceOver may say before a focused name, as it enters a landmark or
 * names a role first. A closed list: each entry cites a caption that
 * shows it, and an entry is added only with such a caption. A unit check
 * fails if an entry's words begin any text in `judged.json`. A lead word
 * is a role, not a name, so setting it aside cannot let another element's
 * name begin a caption.
 */
export const LEADS: readonly { word: string; seen: string; at: string }[] =
  [
    {
      word: "main",
      seen: "main Error summary There is a problem group",
      at: "the 022ak probe run, §3.8 (VO chr's log, the panel agreeing); T3's caption, main, list Filters 1 item",
    },
    {
      word: "list",
      seen: "main, list Filters 1 item",
      at: "T3 (tag.sr.ts), captions.tsv",
    },
    {
      word: "link",
      seen: "link, Skip to content, banner",
      at: "the marketing bar's skip link, captions.tsv (6 captions)",
    },
  ];

const LEAD_WORDS = new Set(LEADS.map((l) => l.word));

/**
 * 022bf decision 8, condition 2, amended (`022bn`): whether a text begins
 * a caption. The caption's words as decision 7 makes them (normalised, a
 * lone leading glyph dropped, each `without` text taken out), a leading
 * run of lead words set aside, each whole and exact; then the words of
 * one of the text's forms match the caption's first words, in order, by
 * decision 7's step 4. F1's alone.
 */
export function begins(
  caption: string,
  text: Spoken,
  without: readonly string[] = [],
): boolean {
  const words = takeOut(wordsOf(cleanCaption(caption)), without);
  let at = 0;
  while (at < words.length && LEAD_WORDS.has(words[at]!)) at++;
  const rest = words.slice(at);
  return formsOf(text).some((f) => {
    const want = wordsOf(normalise(f));
    return (
      want.length > 0 &&
      want.length <= rest.length &&
      want.every((w, k) => wordsMatch(rest[k]!, w))
    );
  });
}

/**
 * The runs of a caption's words that hold a text, as text: what the guard
 * reads by eye (criterion 1.4), and checks against the other judged texts.
 */
export function heldRuns(
  caption: string,
  text: Spoken,
  without: readonly string[] = [],
): string[] {
  const words = takeOut(wordsOf(cleanCaption(caption)), without);
  return formsOf(text).flatMap((f) => {
    const want = wordsOf(normalise(f));
    return runsOf(words, want, wordsMatch).map((i) =>
      words.slice(i, i + want.length).join(" "),
    );
  });
}

/** One caption of `captions.json` (decision 5). */
export type CaptionRecord = {
  /** From the window's start; negative in the lead-in. */
  atMs: number;
  holdMs: number;
  /** As read, or null if it was never read (a bound ran out). */
  text: string | null;
  ink: boolean;
  /** The earlier caption of the attempt whose band this one's does not differ from. */
  sameAs: { window: string; atMs: number } | null;
  frame: string | null;
};

/** One window of `captions.json`. */
export type CaptionWindow = {
  name: string;
  startMs: number;
  endMs: number;
  focusNames: string[] | null;
  /** The lead-in's captions before the opening one. */
  leadIn: CaptionRecord[];
  opening: CaptionRecord | null;
  captions: CaptionRecord[];
};

/** What decision 8 reads of a fault (`faults.json`), and landing 2's marks on it. */
export type JudgedFault = {
  rule: string;
  text?: Spoken;
  then?: Spoken;
  window?: string;
  without?: string[];
  dom?: { fact: string; holds: boolean }[];
  pending?: "captions";
  resolved?: Resolved;
  unresolved?: string;
};

/** A caption read as no text while its band has ink; or one never read. */
export const unread = (c: CaptionRecord): boolean =>
  c.text === null || (c.ink && cleanCaption(c.text) === "");

/** The presence rules (decision 6). */
export const PRESENCE = ["L1", "F1", "O1", "B1"];

/**
 * A resolution: the caption that shows the fault's text (for B1, `first`;
 * `then` is the caption of the text after it), and the opening caption;
 * or why not.
 */
export type Resolution =
  | { caption: CaptionRecord; opening: CaptionRecord; then?: CaptionRecord }
  | { why: string };

/**
 * Decision 8: whether a caption in window `w` resolves presence fault `f`,
 * as new speech no earlier caption, earlier log phrase or focus name
 * explains. `attempt` is the attempt's every captions window, in order,
 * and its log (`phrases.json`'s windows). Returns the caption and the
 * opening caption, or the first condition that failed.
 */
export function resolves(
  w: CaptionWindow,
  f: JudgedFault,
  attempt: { windows: CaptionWindow[]; phrases: Record<string, string[]> },
): Resolution {
  if (!PRESENCE.includes(f.rule))
    return { why: `${f.rule} is not a presence rule` };
  if (f.text === undefined) return { why: "the fault says no text" };
  if (f.rule === "B1" && f.then === undefined)
    return { why: "B1's fault says no then" };
  const opening = w.opening;
  if (!opening) return { why: "no opening caption" };
  if (unread(opening)) return { why: "the opening caption is unread" };
  if (w.focusNames === null) return { why: "the focus names were not read" };
  if (f.rule === "F1" || f.rule === "O1") {
    const dom = f.dom ?? [];
    if (!dom.length) return { why: "no DOM fact was recorded" };
    const bad = dom.find((d) => !d.holds);
    if (bad) return { why: `a DOM fact does not hold: ${bad.fact}` };
  }
  const at = attempt.windows.indexOf(w);
  const earlierWindows = at < 0 ? [] : attempt.windows.slice(0, at);
  // Every caption of the attempt whose hold began before the window: the
  // earlier windows' and lead-ins', and this window's lead-in.
  const earlier = [...earlierWindows, w].flatMap((x) =>
    [...x.leadIn, ...(x.opening ? [x.opening] : []), ...x.captions].filter(
      (c) => x.startMs + c.atMs < w.startMs,
    ),
  );
  const logEarlier = earlierWindows
    .filter((x) => x.name !== w.name)
    .flatMap((x) => attempt.phrases[x.name] ?? []);
  const inWindow = w.captions.filter(
    (c) => c.atMs >= 0 && c.atMs <= w.endMs - w.startMs,
  );

  /**
   * Conditions 1 to 6 for one text: the first caption that resolves it, or
   * why none does. `begin`: condition 2's begin rule, F1's alone (022bn).
   */
  const resolving = (
    x: Spoken,
    begin = false,
  ): { caption: CaptionRecord } | { why: string } => {
    const shown = JSON.stringify(x);
    if (holds(opening.text!, x))
      return { why: `the opening caption holds ${shown}` };
    const before = earlier.find((c) => unread(c) || holds(c.text!, x));
    if (before)
      return {
        why: unread(before)
          ? `an earlier caption is unread (at ${before.atMs} ms)`
          : `an earlier caption holds ${shown}`,
      };
    if (logEarlier.some((p) => holds(p, x)))
      return { why: `an earlier window's log holds ${shown}` };
    if (w.focusNames!.some((n) => holds(n, x)))
      return { why: `a focus name holds ${shown}` };
    // Conditions 1, 2 and 4, caption by caption: the first new caption in
    // the window that meets them all. 022bn: for F1, the text must begin
    // the caption; one that holds it only further in is passed over.
    const fresh = inWindow.filter((c) => !unread(c) && c.sameAs === null);
    const without = f.without ?? [];
    const c = fresh.find((c) =>
      begin ? begins(c.text!, x, without) : holds(c.text!, x, without),
    );
    if (c) return { caption: c };
    const further = begin && fresh.find((c) => holds(c.text!, x, without));
    return further
      ? {
          why: `no new caption in the window begins with ${shown} (F1's begin rule, 022bn): one holds it further in, at ${further.atMs} ms`,
        }
      : { why: `no new caption in the window holds ${shown}` };
  };

  if (f.rule !== "B1") {
    const r = resolving(f.text, f.rule === "F1");
    return "why" in r ? r : { caption: r.caption, opening };
  }
  // B1: `then` resolves; `first` resolves no later than it, or in the same
  // caption before it; and nothing from the opening up to `first` holds `then`.
  const then = resolving(f.then!);
  if ("why" in then) return { why: `then: ${then.why}` };
  const first = resolving(f.text);
  if ("why" in first) return { why: `first: ${first.why}` };
  const sameCaption = first.caption === then.caption;
  if (sameCaption) {
    const words = wordsOf(cleanCaption(first.caption.text!));
    const firstAt = formsOf(f.text)
      .flatMap((x) => runsOf(words, wordsOf(normalise(x)), wordsMatch))
      .sort((a, b) => a - b)[0];
    const thenAt = formsOf(f.then!)
      .flatMap((x) => runsOf(words, wordsOf(normalise(x)), wordsMatch))
      .sort((a, b) => a - b)[0];
    if (firstAt === undefined || thenAt === undefined || firstAt >= thenAt)
      return { why: "first does not come before then in its caption" };
  } else if (first.caption.atMs >= then.caption.atMs)
    return { why: "first is not captioned before then" };
  const upTo = [
    opening,
    ...inWindow.filter((c) => c.atMs < first.caption.atMs),
  ];
  // The change review's Low 2: an unread caption here may have said `then`,
  // so it blocks, as an unread earlier caption does (condition 5).
  const unknown = upTo.find(unread);
  if (unknown)
    return {
      why: `then may be captioned before first (unread at ${unknown.atMs} ms)`,
    };
  if (upTo.some((c) => holds(c.text!, f.then!)))
    return { why: "then is captioned before first" };
  return { caption: first.caption, opening, then: then.caption };
}

const shownOf = (c: CaptionRecord): Shown => ({
  atMs: c.atMs,
  text: c.text ?? "",
  frame: c.frame,
});

/**
 * 022bf decision 11 (landing 2): a held fault decided from its attempt's
 * `captions.json` and log, by decision 8 (`resolves()`). It is resolved
 * only in its own window, read: a derived window, no record, a window not
 * read, or a window's name used twice, and it stays. A reason is followed
 * by why the captions were not all read, when they were not. One function
 * for the `recording` fixture and the replay (criterion 2.2).
 */
export function decide(
  f: JudgedFault,
  captions: { windows?: CaptionWindow[]; notRead?: string | null } | null,
  phrases: Record<string, string[]>,
): { resolved: Resolved } | { unresolved: string } {
  if (!f.window)
    return { unresolved: "the window is derived: no caption can resolve it" };
  if (!captions) return { unresolved: "no captions.json" };
  const windows = captions.windows ?? [];
  const named = windows.filter((w) => w.name === f.window);
  if (named.length > 1)
    return {
      unresolved: `its window's name, ${JSON.stringify(f.window)}, names two windows`,
    };
  const w = named[0];
  if (!w)
    return {
      unresolved: `its window was not read: ${captions.notRead ?? "it is not in captions.json"}`,
    };
  const got = resolves(w, f, { windows, phrases });
  if ("why" in got)
    return {
      unresolved: captions.notRead
        ? `${got.why} (the captions were not all read: ${captions.notRead})`
        : got.why,
    };
  return {
    resolved: {
      by: "captions",
      caption: shownOf(got.caption),
      opening: { text: got.opening.text ?? "", frame: got.opening.frame },
      ...(got.then ? { then: shownOf(got.then) } : {}),
    },
  };
}

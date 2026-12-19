import { LetterTile, ScrambledWord, TriadValidation } from './types';

function hashSeed(input: string | number): number {
  const str = String(input);
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isAsciiLetter(ch: string): boolean {
  return /^[a-zA-Z]$/.test(ch);
}

/**
 * Exact behavioral port of core/src/game/scramble.rs.
 * Spaces split wordLengths so the UI renders word boundaries without space tiles.
 * Distractor letters are appended only if provided and marked with isDistractor = true.
 */
export function scrambleWord(
  target: string,
  extraLetters: string,
  seed: number | string,
): ScrambledWord {
  const wordLengths: number[] = [];
  const tiles: LetterTile[] = [];
  let index = 0;

  for (const word of target.trim().split(/\s+/)) {
    const letters = Array.from(word)
      .filter(isAsciiLetter)
      .map((c) => c.toLowerCase());

    if (letters.length > 0) {
      wordLengths.push(letters.length);
      for (const ch of letters) {
        tiles.push({ index, ch, isDistractor: false });
        index += 1;
      }
    }
  }

  for (const ch of Array.from(extraLetters)
    .filter(isAsciiLetter)
    .map((c) => c.toLowerCase())) {
    tiles.push({ index, ch, isDistractor: true });
    index += 1;
  }

  const rng = createMulberry32(hashSeed(seed));
  for (let i = tiles.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = tiles[i];
    tiles[i] = tiles[j];
    tiles[j] = tmp;
  }

  // Avoid returning tiles in exact solution order when shuffling can change it.
  if (tiles.length > 1) {
    const expected = Array.from(target)
      .filter(isAsciiLetter)
      .map((c) => c.toLowerCase())
      .join('');
    const current = tiles.map((t) => t.ch).join('');
    const hasDistinct = tiles.some((t) => t.ch !== tiles[0].ch);
    if (current.startsWith(expected) && hasDistinct) {
      const first = tiles.shift();
      if (first) tiles.push(first);
    }
  }

  tiles.forEach((tile, pos) => {
    tile.index = pos;
  });

  return { wordLengths, tiles };
}

export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export function validateAnswer(expected: string, attempt: string): boolean {
  const normExpected = normalizeAnswer(expected);
  if (!normExpected) return false;
  return normExpected === normalizeAnswer(attempt);
}

export function validateCompactLetters(
  expected: string,
  selectedLetters: string[],
): boolean {
  const expectedCompact = Array.from(expected)
    .filter(isAsciiLetter)
    .map((c) => c.toLowerCase())
    .join('');
  const attemptCompact = selectedLetters
    .map((c) => c.toLowerCase())
    .join('');
  return expectedCompact.length > 0 && expectedCompact === attemptCompact;
}

export function validateTriad(
  expectedBase: string,
  attemptBase: string,
  expectedPast: string,
  attemptPast: string,
  expectedParticiple: string,
  attemptParticiple: string,
): TriadValidation {
  const baseCorrect = validateAnswer(expectedBase, attemptBase);
  const pastCorrect = validateAnswer(expectedPast, attemptPast);
  const participleCorrect = validateAnswer(
    expectedParticiple,
    attemptParticiple,
  );

  return {
    baseCorrect,
    pastCorrect,
    participleCorrect,
    allCorrect: baseCorrect && pastCorrect && participleCorrect,
  };
}

export function masteryRatio(
  totalItems: number,
  masteredItems: number,
): number {
  if (totalItems === 0) return 0;
  return Math.min(masteredItems, totalItems) / totalItems;
}

export function isLevelCompleted(
  totalItems: number,
  masteredItems: number,
  minMasteryRatio: number,
): boolean {
  if (totalItems === 0) return false;
  const threshold = Math.max(0, Math.min(1, minMasteryRatio));
  return masteryRatio(totalItems, masteredItems) + Number.EPSILON >= threshold;
}

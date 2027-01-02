import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  checkGuess,
  isStatsPaused,
  normalizeTitle,
  resetStats,
  saveStats,
  setStatsPaused,
} from './logic';
import { STATS_KEY } from './constants';

describe('normalizeTitle', () => {
  it('preserves letters and numbers across writing systems', () => {
    expect(normalizeTitle('你好，世界！')).toBe('你好世界');
    expect(normalizeTitle('Γειά σου Κόσμε')).toBe('γειασουκοσμε');
    expect(normalizeTitle('BTS 방탄소년단 2')).toBe('bts방탄소년단2');
  });

  it('normalizes accents, punctuation, and ampersands', () => {
    expect(normalizeTitle('  Déjà Vu & Me!  ')).toBe('dejavuandme');
  });
});

describe('checkGuess', () => {
  it('accepts exact Unicode titles', () => {
    expect(checkGuess('七里香', '七里香')).toBe(true);
  });

  it('accepts common release decorations being omitted', () => {
    expect(checkGuess('Everyday', 'Everyday (Remastered 2026)')).toBe(true);
    expect(checkGuess('Midnight City', 'Midnight City - Radio Edit')).toBe(true);
    expect(checkGuess('Stay', 'Stay feat. Someone')).toBe(true);
  });

  it('allows a small typo in a sufficiently long title', () => {
    expect(checkGuess('halleluja', 'Hallelujah')).toBe(true);
  });

  it('requires short titles to match exactly', () => {
    expect(checkGuess('Us', 'Use')).toBe(false);
    expect(checkGuess('Us', 'Us')).toBe(true);
  });
});

describe('stats controls', () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('skips saving while paused and resumes normally', () => {
    expect(isStatsPaused()).toBe(false);
    saveStats(0);
    expect(JSON.parse(store.get(STATS_KEY) || '{}')).toEqual({ 0: 1 });

    setStatsPaused(true);
    expect(isStatsPaused()).toBe(true);
    saveStats(2);
    expect(JSON.parse(store.get(STATS_KEY) || '{}')).toEqual({ 0: 1 });

    setStatsPaused(false);
    saveStats(2);
    expect(JSON.parse(store.get(STATS_KEY) || '{}')).toEqual({ 0: 1, 2: 1 });
  });

  it('resets saved stats', () => {
    saveStats(1);
    resetStats();
    expect(store.has(STATS_KEY)).toBe(false);
  });
});

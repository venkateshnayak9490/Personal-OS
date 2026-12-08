import { describe, expect, it } from 'vitest';
import { GAME_MENUS, keyProblem, menuForKey } from './menus';

describe('game menu keys', () => {
  it('maps the default letters, either case', () => {
    expect(menuForKey('q', {})?.id).toBe('scroll');
    expect(menuForKey('L', {})?.id).toBe('log');
    expect(menuForKey('n', {})).toBeUndefined();
    expect(menuForKey('j', {})).toBeUndefined(); // no diary shortcut
  });

  it('a remap moves the key and frees the old one', () => {
    const map = { scroll: 't' };
    expect(menuForKey('t', map)?.id).toBe('scroll');
    expect(menuForKey('q', map)).toBeUndefined();
  });

  it('refuses non-letters, N, and a letter another menu uses', () => {
    expect(keyProblem('scroll', '1', {})).toMatch(/single letter/);
    expect(keyProblem('scroll', 'n', {})).toMatch(/new task/);
    expect(keyProblem('scroll', 'l', {})).toMatch(/Quest Log/);
    expect(keyProblem('scroll', 't', {})).toBeNull();
    expect(keyProblem('scroll', 'q', {})).toBeNull(); // its own key
  });

  it('every default key is unique', () => {
    const keys = GAME_MENUS.map((m) => m.defaultKey);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

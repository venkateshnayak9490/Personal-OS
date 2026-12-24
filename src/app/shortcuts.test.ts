import { describe, expect, it } from 'vitest';
import { keyProblem, shortcutForKey, SHORTCUTS } from './shortcuts';

describe('page shortcut keys', () => {
  it('maps the default letters, either case', () => {
    expect(shortcutForKey('t', {})?.navKey).toBe('dashboard');
    expect(shortcutForKey('L', {})?.navKey).toBe('tasks');
    expect(shortcutForKey('n', {})).toBeUndefined();
    expect(shortcutForKey('j', {})).toBeUndefined(); // no diary shortcut
  });

  it('a remap moves the key and frees the old one', () => {
    const map = { dashboard: 'd' };
    expect(shortcutForKey('d', map)?.navKey).toBe('dashboard');
    expect(shortcutForKey('t', map)).toBeUndefined();
  });

  it('refuses non-letters, N, and a letter another page uses', () => {
    expect(keyProblem('dashboard', '1', {})).toMatch(/single letter/);
    expect(keyProblem('dashboard', 'n', {})).toMatch(/new task/);
    expect(keyProblem('dashboard', 'l', {})).toMatch(/already used/);
    expect(keyProblem('dashboard', 'd', {})).toBeNull();
    expect(keyProblem('dashboard', 't', {})).toBeNull(); // its own key
  });

  it('every default key is unique', () => {
    const keys = SHORTCUTS.map((s) => s.defaultKey);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

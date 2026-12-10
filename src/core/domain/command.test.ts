import { describe, expect, it } from 'vitest';
import { commandsMatching, parseCommand } from './command';

describe('parseCommand', () => {
  it('is null for ordinary text', () => {
    expect(parseCommand('buy milk')).toBeNull();
    expect(parseCommand('and/or')).toBeNull();
  });

  it('reads the command and the rest', () => {
    expect(parseCommand('/task Read RT-2 #research !high')).toEqual({
      command: 'task',
      word: 'task',
      rest: 'Read RT-2 #research !high',
      chosen: true,
    });
  });

  it('accepts an unambiguous prefix, not an ambiguous one', () => {
    expect(parseCommand('/no Ideas')?.command).toBe('note');
    expect(parseCommand('/m')?.command).toBe('meeting');
    expect(parseCommand('/e x')?.command).toBe('event');
    expect(parseCommand('/i x')?.command).toBe('idea');
    expect(parseCommand('/zzz x')?.command).toBeUndefined();
  });

  it('knows whether the command is still being typed', () => {
    expect(parseCommand('/ta')).toMatchObject({ chosen: false, rest: '' });
    expect(parseCommand('/task ')).toMatchObject({ command: 'task', chosen: true, rest: '' });
    expect(parseCommand('/')).toMatchObject({ word: '', command: undefined, chosen: false });
  });

  it('lists commands by prefix', () => {
    expect(commandsMatching('').length).toBe(8);
    expect(commandsMatching('Pa').map((c) => c.name)).toEqual(['paper']);
  });
});

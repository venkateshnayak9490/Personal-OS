/** Spellbook commands: a leading "/word" picks what to create; the rest goes through parseCapture. */

export const COMMANDS = [
  { name: 'task', label: 'Task', hint: 'A quest: #tag !priority @section, dates like "fri 3pm"' },
  { name: 'note', label: 'Note', hint: 'A new note, opened for writing' },
  { name: 'paper', label: 'Paper', hint: 'Into Papers: a title, or a DOI or arXiv link to fill it in' },
  { name: 'habit', label: 'Habit', hint: 'A daily habit; change its days on Habits' },
  { name: 'event', label: 'Event', hint: 'On the calendar: "standup tomorrow 10am"' },
  { name: 'meeting', label: 'Meeting', hint: 'Meeting notes, with action items' },
  { name: 'diary', label: 'Diary', hint: 'Open today’s journal entry' },
  { name: 'idea', label: 'Idea', hint: 'Catch an idea or link in the Inbox, sort it later' },
] as const;

export type CommandName = (typeof COMMANDS)[number]['name'];

export interface ParsedCommand {
  /** The command the word picks, if one does (an unambiguous prefix counts: "/no" is note). */
  command?: CommandName;
  /** The word as typed, without the slash. */
  word: string;
  /** Everything after the word. */
  rest: string;
  /** A space (or text) came after the word: the command is chosen, not still being typed. */
  chosen: boolean;
}

/** Null when the input isn't a command at all. */
export function parseCommand(input: string): ParsedCommand | null {
  const m = input.match(/^\s*\/(\S*)(\s+([\s\S]*))?$/);
  if (!m) return null;
  const word = m[1]!.toLowerCase();
  const matches = COMMANDS.filter((c) => c.name.startsWith(word));
  const exact = COMMANDS.find((c) => c.name === word);
  return {
    command: exact?.name ?? (word && matches.length === 1 ? matches[0]!.name : undefined),
    word,
    rest: (m[3] ?? '').trim(),
    chosen: m[2] !== undefined,
  };
}

/** Commands whose name starts with what was typed after the slash. */
export const commandsMatching = (word: string) =>
  COMMANDS.filter((c) => c.name.startsWith(word.toLowerCase()));

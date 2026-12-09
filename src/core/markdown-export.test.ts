import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/core/db';
import { resetDb } from '@/test/db-reset';
import { recordsCsv } from './backup';
import { docToMarkdown, notesMarkdownZip } from './markdown-export';
import { createCollection, createRecord } from './repos/collections';
import { createNote, saveJournalBody } from './repos/notes';
import { crc32, zip } from './zip';

beforeEach(resetDb);

const enc = new TextEncoder();
/** File names in a zip, read from its central directory. */
async function names(blob: Blob): Promise<string[]> {
  const b = new Uint8Array(await blob.arrayBuffer());
  const v = new DataView(b.buffer);
  const end = b.length - 22;
  expect(v.getUint32(end, true)).toBe(0x06054b50);
  const out: string[] = [];
  let at = v.getUint32(end + 16, true);
  for (let i = 0; i < v.getUint16(end + 10, true); i++) {
    expect(v.getUint32(at, true)).toBe(0x02014b50);
    const len = v.getUint16(at + 28, true);
    out.push(new TextDecoder().decode(b.subarray(at + 46, at + 46 + len)));
    at += 46 + len;
  }
  return out;
}

describe('zip', () => {
  it('uses the standard CRC-32', () => {
    expect(crc32(enc.encode('hello'))).toBe(0x3610a686);
  });

  it('lists every file in the central directory', async () => {
    const blob = zip([
      { name: 'Notes/a.md', text: '# A' },
      { name: 'Journal/2026-12-09.md', text: 'Café' },
    ]);
    expect(await names(blob)).toEqual(['Notes/a.md', 'Journal/2026-12-09.md']);
  });
});

describe('docToMarkdown', () => {
  it('turns editor JSON into Markdown', () => {
    const t = (text: string, marks?: { type: string; attrs?: object }[]) => ({ type: 'text', text, marks });
    const p = (...content: object[]) => ({ type: 'paragraph', content });
    const doc = {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [t('Plan')] },
        p(
          t('Read '),
          t('RT-2', [{ type: 'bold' }]),
          t(' at '),
          t('arXiv', [{ type: 'link', attrs: { href: 'https://arxiv.org' } }]),
        ),
        { type: 'bulletList', content: [{ type: 'listItem', content: [p(t('one'))] }] },
        {
          type: 'taskList',
          content: [{ type: 'taskItem', attrs: { checked: true }, content: [p(t('done'))] }],
        },
        {
          type: 'orderedList',
          attrs: { start: 3 },
          content: [{ type: 'listItem', content: [p(t('third'))] }],
        },
        { type: 'blockquote', content: [p(t('quote'))] },
        { type: 'codeBlock', attrs: { language: 'py' }, content: [t('x = 1')] },
      ],
    };
    expect(docToMarkdown(doc)).toBe(
      [
        '## Plan',
        'Read **RT-2** at [arXiv](https://arxiv.org)',
        '- one',
        '- [x] done',
        '3. third',
        '> quote',
        '```py\nx = 1\n```',
      ].join('\n\n'),
    );
  });

  it('falls back to the plain text when there is no editor JSON', () => {
    expect(docToMarkdown(undefined, ' just text ')).toBe('just text');
  });
});

describe('notesMarkdownZip', () => {
  it('leaves private journal entries out unless asked', async () => {
    const n = await createNote({ title: 'Ideas' });
    await db.notes.update(n.id, { text: 'a thought' });
    await saveJournalBody('2026-12-08', undefined, 'open day');
    await saveJournalBody('2026-12-09', undefined, 'secret day');
    // Not yet encrypted (written before the Vault existed).
    await db.journalEntries.update('j:2026-12-09', { isPrivate: true });

    const without = await notesMarkdownZip(false);
    expect(await names(without.blob)).toEqual(['Notes/Ideas.md', 'Journal/2026-12-08.md']);
    expect(without.skippedPrivate).toBe(1);

    const withPrivate = await notesMarkdownZip(true);
    expect(await names(withPrivate.blob)).toContain('Journal/2026-12-09.md');
    expect(withPrivate.skippedPrivate).toBe(0);

    // Encrypted and the Vault locked: left out even when asked, and counted.
    await db.journalEntries.update('j:2026-12-09', { cipher: { iv: 'x', ct: 'y' }, text: '' });
    const locked = await notesMarkdownZip(true);
    expect(await names(locked.blob)).not.toContain('Journal/2026-12-09.md');
    expect(locked.skippedPrivate).toBe(1);
  });

  it('skips deleted notes', async () => {
    const n = await createNote({ title: 'Gone' });
    await db.notes.update(n.id, { deletedAt: Date.now() });
    expect((await notesMarkdownZip(false)).files).toBe(0);
  });
});

describe('recordsCsv', () => {
  it('has a column for every field of the list', async () => {
    const c = await createCollection({ templateKey: 'papers', name: 'Papers' });
    const f = c.fields[0]!;
    await createRecord(c.id, { title: 'RT-2, "robotics"', custom: { [f.key]: 'value' } });
    const csv = await recordsCsv(c, await db.records.toArray());
    const [head, row] = csv.split('\r\n');
    expect(head).toBe(['Title', c.statusName ?? 'Status', ...c.fields.map((x) => x.name), 'Tags'].join(','));
    expect(row!.startsWith('"RT-2, ""robotics""",')).toBe(true);
    expect(row).toContain(',value,');
  });
});

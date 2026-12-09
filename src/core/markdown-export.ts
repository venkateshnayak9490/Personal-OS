import { db } from '@/core/db';
import { noteTitle, readJournalBody } from '@/core/repos/notes';
import { zip } from '@/core/zip';

/** Editor JSON (TipTap / ProseMirror) as Markdown. Unknown nodes keep their text. */
interface PMNode {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  content?: PMNode[];
}

function inline(nodes: PMNode[] = []): string {
  return nodes
    .map((n) => {
      if (n.type === 'hardBreak') return '  \n';
      let t = n.text ?? inline(n.content);
      for (const m of n.marks ?? []) {
        if (m.type === 'bold') t = `**${t}**`;
        else if (m.type === 'italic') t = `*${t}*`;
        else if (m.type === 'strike') t = `~~${t}~~`;
        else if (m.type === 'code') t = `\`${t}\``;
        else if (m.type === 'link') t = `[${t}](${String(m.attrs?.href ?? '')})`;
      }
      return t;
    })
    .join('');
}

const indent = (s: string, by: string) => s.replace(/\n(?=.)/g, `\n${by}`);

function block(n: PMNode): string {
  const kids = n.content ?? [];
  switch (n.type) {
    case 'doc':
      return kids.map(block).join('\n\n');
    case 'heading':
      return `${'#'.repeat(Number(n.attrs?.level ?? 1))} ${inline(kids)}`;
    case 'paragraph':
      return inline(kids);
    case 'blockquote':
      return kids
        .map(block)
        .join('\n\n')
        .split('\n')
        .map((l) => `> ${l}`.trimEnd())
        .join('\n');
    case 'codeBlock':
      return `\`\`\`${String(n.attrs?.language ?? '')}\n${inline(kids)}\n\`\`\``;
    case 'horizontalRule':
      return '---';
    case 'bulletList':
    case 'orderedList':
    case 'taskList': {
      const start = Number(n.attrs?.start ?? 1);
      return kids
        .map((li, i) => {
          const mark =
            n.type === 'orderedList'
              ? `${start + i}.`
              : n.type === 'taskList'
                ? `- [${li.attrs?.checked ? 'x' : ' '}]`
                : '-';
          return `${mark} ${indent((li.content ?? []).map(block).join('\n'), ' '.repeat(mark.length + 1))}`;
        })
        .join('\n');
    }
    default:
      return n.text ?? (kids.length ? kids.map(block).join('\n\n') : '');
  }
}

export const docToMarkdown = (doc: unknown, fallback = ''): string =>
  doc && typeof doc === 'object' ? block(doc as PMNode).trim() : fallback.trim();

const safeName = (s: string) =>
  s
    .replace(/[\\/:*?"<>|#\n\r\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'Untitled';

const MOOD = ['', 'rough', 'low', 'okay', 'good', 'great'];

/**
 * Notes, section pages and journal entries as Markdown files in one zip.
 * Private journal entries are included only when asked and the Vault is unlocked; the rest are counted.
 */
export async function notesMarkdownZip(
  includePrivate: boolean,
): Promise<{ blob: Blob; files: number; skippedPrivate: number }> {
  const [notes, pages, entries, nodes] = await Promise.all([
    db.notes.toArray(),
    db.pages.toArray(),
    db.journalEntries.toArray(),
    db.nodes.toArray(),
  ]);
  const section = new Map(nodes.map((n) => [n.id, n.title]));
  const files: { name: string; text: string }[] = [];
  const used = new Set<string>();
  const add = (folder: string, title: string, text: string) => {
    let name = `${folder}/${safeName(title)}.md`;
    for (let i = 2; used.has(name.toLowerCase()); i++) name = `${folder}/${safeName(title)} (${i}).md`;
    used.add(name.toLowerCase());
    files.push({ name, text: `${text.trim()}\n` });
  };

  for (const n of notes.filter((x) => !x.deletedAt)) {
    const title = noteTitle(n);
    const from = n.nodeId ? section.get(n.nodeId) : undefined;
    add('Notes', title, `# ${title}\n\n${from ? `Section: ${from}\n\n` : ''}${docToMarkdown(n.doc, n.text)}`);
  }
  for (const p of pages.filter((x) => !x.deletedAt)) {
    const title = section.get(p.nodeId) ?? 'Page';
    const body = docToMarkdown(p.doc, p.text);
    if (body) add('Pages', title, `# ${title}\n\n${body}`);
  }
  let skippedPrivate = 0;
  for (const e of entries.filter((x) => !x.deletedAt).sort((a, b) => a.date.localeCompare(b.date))) {
    if (e.isPrivate && !includePrivate) {
      skippedPrivate++;
      continue;
    }
    const body = await readJournalBody(e); // null while a private entry is locked
    if (!body) {
      skippedPrivate++;
      continue;
    }
    const mood = e.mood ? `Mood: ${MOOD[e.mood]}\n\n` : '';
    add('Journal', e.date, `# ${e.date}\n\n${mood}${docToMarkdown(body.doc, body.text)}`);
  }
  return { blob: zip(files), files: files.length, skippedPrivate };
}

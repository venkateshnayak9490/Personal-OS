import { db } from '@/core/db';
import { cleanOrphanFiles } from './attachments';
import type { EntityTableName } from '@/core/db';
import type { BaseEntity } from '@/core/domain/types';
import { PROFILE_ID } from './profile';
import { purge, restoreBatch, type BatchItem } from './write';

/** Tables whose records can be in the Trash (grows as modules are added). */
export const TRASHABLE: readonly EntityTableName[] = [
  'nodes',
  'tasks',
  'tags',
  'pages',
  'projects',
  'milestones',
  'goals',
  'habits',
  'habitLogs',
  'events',
  'messages',
  'collections',
  'records',
  'meetings',
  'attachments',
  'focusSessions',
  'notes',
  'journalEntries',
  'thesisChapters',
  'writingLogs',
  'workoutSessions',
  'workoutSets',
  'routines',
  'vaultItems',
  'inbox',
  'feedback',
];
export const TRASH_RETENTION_DAYS = 30;
/** How long deleted items are kept: your choice in Settings (profile settings, so every device agrees). */
export const RETENTION_CHOICES = [30, 60, 90] as const;
export function retentionOf(settings?: Record<string, unknown>): number {
  const d = settings?.trashDays;
  return RETENTION_CHOICES.includes(d as 30) ? (d as number) : TRASH_RETENTION_DAYS;
}

export interface TrashEntry {
  batchId: string;
  tableName: EntityTableName;
  /** The record the user deleted. */
  root: BaseEntity & { title?: string; name?: string };
  /** The section it was in, when it had one. */
  nodeId?: string;
  /** Other records deleted along with it (subsections, tasks, subtasks). */
  extra: { nodes: number; tasks: number };
  deletedAt: number;
}

async function deletedRecords(): Promise<{ tableName: EntityTableName; rec: BaseEntity }[]> {
  const out: { tableName: EntityTableName; rec: BaseEntity }[] = [];
  for (const tableName of TRASHABLE) {
    const recs = await db
      .table<BaseEntity, string>(tableName)
      .filter((r) => !!r.deletedAt)
      .toArray();
    for (const rec of recs) out.push({ tableName, rec });
  }
  return out;
}

export async function listTrash(): Promise<TrashEntry[]> {
  const all = await deletedRecords();
  const byBatch = new Map<string, { tableName: EntityTableName; rec: BaseEntity }[]>();
  for (const r of all) {
    const key = r.rec.trashBatchId ?? r.rec.id;
    byBatch.set(key, [...(byBatch.get(key) ?? []), r]);
  }
  const entries: TrashEntry[] = [];
  for (const [batchId, members] of byBatch) {
    const root = members.find((m) => m.rec.id === batchId) ?? members[0]!;
    const others = members.filter((m) => m !== root);
    entries.push({
      batchId,
      tableName: root.tableName,
      root: root.rec,
      nodeId: (root.rec as { nodeId?: string }).nodeId,
      extra: {
        nodes: others.filter((o) => o.tableName === 'nodes').length,
        tasks: others.filter((o) => o.tableName === 'tasks').length,
      },
      deletedAt: root.rec.deletedAt!,
    });
  }
  return entries.sort((a, b) => b.deletedAt - a.deletedAt);
}

export async function restoreFromTrash(batchId: string): Promise<number> {
  return restoreBatch(batchId, TRASHABLE);
}

async function batchItems(batchId: string): Promise<BatchItem[]> {
  const all = await deletedRecords();
  return all
    .filter((r) => (r.rec.trashBatchId ?? r.rec.id) === batchId)
    .map((r) => ({ tableName: r.tableName, id: r.rec.id }));
}

export async function deleteForever(batchId: string): Promise<void> {
  await purge(await batchItems(batchId));
  await cleanOrphanFiles();
}

/** Restore several deleted items (each with everything deleted along with it). */
export async function restoreManyFromTrash(batchIds: string[]): Promise<number> {
  let n = 0;
  for (const id of batchIds) n += await restoreBatch(id, TRASHABLE);
  return n;
}

/** Permanently delete several items (each with everything deleted along with it). */
export async function deleteManyForever(batchIds: string[]): Promise<void> {
  const ids = new Set(batchIds);
  const all = await deletedRecords();
  await purge(
    all
      .filter((r) => ids.has(r.rec.trashBatchId ?? r.rec.id))
      .map((r) => ({ tableName: r.tableName, id: r.rec.id })),
  );
  await cleanOrphanFiles();
}

export async function emptyTrash(): Promise<void> {
  const all = await deletedRecords();
  await purge(all.map((r) => ({ tableName: r.tableName, id: r.rec.id })));
  await cleanOrphanFiles();
}

/** Permanently remove anything in the Trash for longer than your retention period. Runs at startup. */
export async function autoPurgeTrash(now: number = Date.now()): Promise<number> {
  const days = retentionOf((await db.profile.get(PROFILE_ID))?.settings);
  const cutoff = now - days * 86_400_000;
  const old = (await deletedRecords()).filter((r) => r.rec.deletedAt! < cutoff);
  await purge(old.map((r) => ({ tableName: r.tableName, id: r.rec.id })));
  await cleanOrphanFiles();
  return old.length;
}

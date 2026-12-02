// IV-17: the choice of what to delete in duplicate groups, pure and tested.
import type { DuplicateGroup } from "./backend";

/** Whether `path` is inside one of the protected folders (point 19), on Windows or elsewhere. */
export function isProtected(path: string, folders: readonly string[]): boolean {
  const norm = (p: string) => p.replace(/\//g, "\\").replace(/\\+$/, "").toLowerCase();
  const file = norm(path);
  return folders.some((folder) => file.startsWith(`${norm(folder)}\\`));
}

/** The default choice: every file but the one kept, never a protected one. */
export function defaultChoice(groups: readonly DuplicateGroup[], protectedFolders: readonly string[]): string[][] {
  return groups.map((g) => g.files.filter((_, i) => i !== g.keep && !isProtected(g.files[i].path, protectedFolders)).map((f) => f.path));
}

/** Toggle `path` in group `index`; a change that would empty the group (point 16) is refused. */
export function toggleChoice(choice: string[][], groups: readonly DuplicateGroup[], index: number, path: string): string[][] {
  const current = choice[index] ?? [];
  const next = current.includes(path) ? current.filter((p) => p !== path) : [...current, path];
  if (next.length >= groups[index].files.length) return choice;
  return choice.map((c, i) => (i === index ? next : c));
}

/** A group of duplicates or of similar photos (keep / best: the index of the suggested file). */
interface AnyGroup {
  files: { path: string }[];
  keep?: number;
  best?: number;
  qualities?: unknown[];
}

/**
 * IV-27: after files went to the Recycle Bin, the groups as they are now: those files leave their
 * group (with their quality), the kept / best file keeps its mark, a group of one file is no
 * group any more, and the choice follows. Point 16 still holds: a group never loses every file.
 */
export function withoutFiles<G extends AnyGroup>(groups: readonly G[], choice: readonly string[][], gone: readonly string[]): { groups: G[]; choice: string[][] } {
  const away = new Set(gone);
  const nextGroups: G[] = [];
  const nextChoice: string[][] = [];
  groups.forEach((group, gi) => {
    const kept = group.files.map((f, i) => [f, i] as const).filter(([f]) => !away.has(f.path));
    if (kept.length < 2) return;
    const indexOf = (old: number | undefined) => Math.max(0, kept.findIndex(([, i]) => i === old));
    const next = { ...group, files: kept.map(([f]) => f) } as G;
    if (group.keep !== undefined) next.keep = indexOf(group.keep);
    if (group.best !== undefined) next.best = indexOf(group.best);
    if (group.qualities) next.qualities = kept.map(([, i]) => group.qualities?.[i]);
    nextGroups.push(next);
    nextChoice.push((choice[gi] ?? []).filter((p) => !away.has(p)));
  });
  return { groups: nextGroups, choice: nextChoice };
}

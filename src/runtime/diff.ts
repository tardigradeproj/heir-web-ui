/**
 * Minimal line-based diff for the YAML editor's "Show diff" toggle (HANDOFF.md §5.3): a
 * side-by-side diff of the live object against the edited one, with unchanged regions folded.
 * No external diff library is bundled with @kinvolk/headlamp-plugin, and a classic
 * longest-common-subsequence diff is short enough to own directly for YAML-sized documents.
 */
export type DiffLineKind = 'same' | 'added' | 'removed';

export interface DiffLine {
  kind: DiffLineKind;
  text: string;
}

/** Longest-common-subsequence line diff. O(n*m); fine for the size of a Runtime YAML doc. */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = before.split('\n');
  const b = after.split('\n');
  const n = a.length;
  const m = b.length;

  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }

  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ kind: 'same', text: a[i] });
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      out.push({ kind: 'removed', text: a[i] });
      i++;
    } else {
      out.push({ kind: 'added', text: b[j] });
      j++;
    }
  }
  while (i < n) {
    out.push({ kind: 'removed', text: a[i++] });
  }
  while (j < m) {
    out.push({ kind: 'added', text: b[j++] });
  }
  return out;
}

export interface FoldedDiffBlock {
  lines: DiffLine[];
  /** Folded blocks are runs of unchanged lines beyond `context` lines from the nearest change. */
  folded: boolean;
}

/** Groups diff lines into blocks, folding runs of unchanged lines longer than 2*context+1. */
export function foldUnchanged(lines: DiffLine[], context = 3): FoldedDiffBlock[] {
  const blocks: FoldedDiffBlock[] = [];
  let i = 0;
  while (i < lines.length) {
    if (lines[i].kind !== 'same') {
      blocks.push({ lines: [lines[i]], folded: false });
      i++;
      continue;
    }
    let j = i;
    while (j < lines.length && lines[j].kind === 'same') j++;
    const runLength = j - i;
    if (runLength <= context * 2 + 1) {
      blocks.push({ lines: lines.slice(i, j), folded: false });
    } else {
      const head = lines.slice(i, i + context);
      const tail = lines.slice(j - context, j);
      const hiddenCount = runLength - context * 2;
      if (head.length) blocks.push({ lines: head, folded: false });
      blocks.push({
        lines: [{ kind: 'same', text: `⋯ ${hiddenCount} unchanged line(s) ⋯` }],
        folded: true,
      });
      if (tail.length) blocks.push({ lines: tail, folded: false });
    }
    i = j;
  }
  return blocks;
}

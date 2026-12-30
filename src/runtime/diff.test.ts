import { describe, expect, test } from 'vitest';
import { diffLines, foldUnchanged } from './diff';

describe('diffLines', () => {
  test('identical text is all "same"', () => {
    const result = diffLines('a\nb\nc', 'a\nb\nc');
    expect(result.every(l => l.kind === 'same')).toBe(true);
  });

  test('detects an added line', () => {
    const result = diffLines('a\nb', 'a\nx\nb');
    expect(result.map(l => `${l.kind}:${l.text}`)).toEqual(['same:a', 'added:x', 'same:b']);
  });

  test('detects a removed line', () => {
    const result = diffLines('a\nx\nb', 'a\nb');
    expect(result.map(l => `${l.kind}:${l.text}`)).toEqual(['same:a', 'removed:x', 'same:b']);
  });
});

describe('foldUnchanged', () => {
  test('folds a long run of unchanged lines but keeps context around a change', () => {
    const before = Array.from({ length: 20 }, (_, i) => `line${i}`).join('\n');
    const after = before.replace('line10', 'CHANGED');
    const lines = diffLines(before, after);
    const blocks = foldUnchanged(lines, 2);
    expect(blocks.some(b => b.folded)).toBe(true);
    // the changed line itself must survive folding
    const flat = blocks.flatMap(b => b.lines);
    expect(flat.some(l => l.text === 'CHANGED')).toBe(true);
  });

  test('does not fold a short document at all', () => {
    const lines = diffLines('a\nb\nc', 'a\nX\nc');
    const blocks = foldUnchanged(lines, 3);
    expect(blocks.every(b => !b.folded)).toBe(true);
  });
});

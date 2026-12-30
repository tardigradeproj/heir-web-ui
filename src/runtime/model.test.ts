import { describe, expect, test } from 'vitest';
import { cloneDraft, computeMergePatch, getIn, pruneEmpty, setIn } from './model';

describe('pruneEmpty', () => {
  test('drops undefined, empty string, empty array and empty object fields', () => {
    expect(
      pruneEmpty({
        a: undefined,
        b: '',
        c: [],
        d: {},
        e: 'kept',
        f: { g: 'kept', h: '' },
      })
    ).toEqual({ e: 'kept', f: { g: 'kept' } });
  });

  test('keeps 0 and false (not "empty")', () => {
    expect(pruneEmpty({ a: 0, b: false })).toEqual({ a: 0, b: false });
  });

  test('does not remove elements from a non-empty array', () => {
    expect(pruneEmpty({ items: ['', 'x'] })).toEqual({ items: ['', 'x'] });
  });
});

describe('setIn / getIn', () => {
  test('creates intermediate objects and does not mutate the original', () => {
    const original = { a: { b: 1 } };
    const next = setIn(original, ['a', 'c', 'd'], 'x');
    expect(getIn(next, ['a', 'c', 'd'])).toBe('x');
    expect(getIn(next, ['a', 'b'])).toBe(1);
    expect((original as any).a.c).toBeUndefined();
  });

  test('leaves sibling branches referentially unchanged', () => {
    const sibling = { untouched: true };
    const original = { a: sibling, b: 1 };
    const next = setIn(original, ['b'], 2);
    expect(next.a).toBe(sibling);
  });
});

describe('computeMergePatch', () => {
  test('only includes changed fields', () => {
    const original = { a: 1, b: { c: 2, d: 3 } };
    const edited = { a: 1, b: { c: 99, d: 3 } };
    expect(computeMergePatch(original, edited)).toEqual({ b: { c: 99 } });
  });

  test('marks removed keys as null', () => {
    const original = { a: 1, b: 2 };
    const edited = { a: 1 };
    expect(computeMergePatch(original, edited)).toEqual({ b: null });
  });

  test('is empty when nothing changed', () => {
    const obj = { a: 1, b: { c: 2 } };
    expect(computeMergePatch(obj, { a: 1, b: { c: 2 } })).toEqual({});
  });

  test('replaces arrays wholesale rather than diffing elements', () => {
    const original = { tags: ['a', 'b'] };
    const edited = { tags: ['a'] };
    expect(computeMergePatch(original, edited)).toEqual({ tags: ['a'] });
  });
});

describe('cloneDraft', () => {
  test('clears the name but keeps namespace, labels, annotations and the full spec', () => {
    const source = {
      apiVersion: 'controlplane.tardigrade.runtime.io/v1alpha1',
      kind: 'Runtime',
      metadata: {
        name: 'my-cluster',
        namespace: 'default',
        uid: 'abc-123',
        resourceVersion: '42',
        creationTimestamp: '2026-01-01T00:00:00Z',
        labels: { team: 'platform' },
        annotations: { note: 'kept' },
      },
      spec: { cluster: { network: { podCIDR: '10.244.0.0/16' } } },
      status: { conditions: [{ type: 'Available', status: 'True' }] },
    };

    const draft = cloneDraft(source);

    expect(draft.metadata).toEqual({
      name: '',
      namespace: 'default',
      labels: { team: 'platform' },
      annotations: { note: 'kept' },
    });
    expect(draft.spec).toEqual(source.spec);
    // Server-assigned metadata fields must never be sent back on a create.
    expect((draft.metadata as any).uid).toBeUndefined();
    expect((draft.metadata as any).resourceVersion).toBeUndefined();
  });

  test('does not mutate the source object', () => {
    const source = {
      apiVersion: 'v1',
      kind: 'Runtime',
      metadata: { name: 'original', namespace: 'default' },
      spec: { a: 1 },
    };
    cloneDraft(source);
    expect(source.metadata.name).toBe('original');
  });
});

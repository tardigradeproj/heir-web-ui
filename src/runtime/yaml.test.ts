import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, test } from 'vitest';
import { pruneEmpty } from './model';
import { parseRuntimeYaml, stringifyRuntime } from './yaml';

const fixture = readFileSync(join(__dirname, '__fixtures__/heir.yaml'), 'utf-8');

describe('parseRuntimeYaml / stringifyRuntime round trip', () => {
  test('form -> object -> YAML -> object is lossless on heir/.local/heir.yaml', () => {
    const first = parseRuntimeYaml(fixture);
    const dumped = stringifyRuntime(first);
    const second = parseRuntimeYaml(dumped);
    // stringifyRuntime prunes empty fields by design (HANDOFF.md §5.2: an empty field is
    // omitted so the CRD default applies server-side) - the fixture happens to spell out a
    // couple of fields as explicitly-empty ({extraArgs: {}}), which carries no information
    // beyond their absence. So the meaningful "lossless" check is against the *pruned*
    // original, not the raw parse of the fixture's exact text.
    expect(second.spec).toEqual(pruneEmpty(first.spec));
    expect(second.metadata).toEqual(first.metadata);
  });

  test('is idempotent under a second round trip', () => {
    const once = parseRuntimeYaml(stringifyRuntime(parseRuntimeYaml(fixture)));
    const twice = parseRuntimeYaml(stringifyRuntime(once));
    expect(twice.spec).toEqual(once.spec);
  });

  test('preserves fields the form model has no concept of', () => {
    const withUnknown = parseRuntimeYaml(fixture + '\n');
    (withUnknown as any).spec.somethingTheFormDoesNotRender = { nested: ['value'] };
    const dumped = stringifyRuntime(withUnknown);
    const reparsed = parseRuntimeYaml(dumped);
    expect((reparsed as any).spec.somethingTheFormDoesNotRender).toEqual({ nested: ['value'] });
  });

  test('rejects a document missing spec', () => {
    expect(() =>
      parseRuntimeYaml('apiVersion: v1\nkind: Runtime\nmetadata:\n  name: x\n')
    ).toThrow();
  });

  test('rejects a document missing metadata.name', () => {
    expect(() => parseRuntimeYaml('apiVersion: v1\nkind: Runtime\nspec: {}\n')).toThrow();
  });

  test('showDefaults merges CRD defaults without overwriting explicit values', () => {
    const runtime = parseRuntimeYaml(fixture);
    const withDefaults = stringifyRuntime(runtime, { showDefaults: true });
    // the fixture explicitly sets replicas: 2 on controlPlane.deployment - showDefaults must not
    // clobber it with the CRD default of 1.
    expect(withDefaults).toContain('replicas: 2');
  });
});

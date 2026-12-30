import { describe, expect, test } from 'vitest';
import type { Runtime } from './runtime';
import { getRuntimeState } from './status';

/**
 * getRuntimeState only reads `.generation`, `.observedGeneration`, `.availableCondition` and
 * `.metadata.deletionTimestamp` off its argument (see api/status.ts), so these tests build plain
 * objects shaped like that subset rather than real `Runtime` instances. That matters here
 * specifically: constructing a real `Runtime` means loading `./runtime`, which extends a class
 * from `@kinvolk/headlamp-plugin/lib/k8s/cluster` - a specifier that only resolves at typecheck
 * time (via the tsconfig path mapping) and at plugin-bundle time (externalized to Headlamp's own
 * `window.pluginLib` global in config/vite.config.mjs), neither of which applies when vitest
 * actually executes the module graph. `status.ts` imports the `Runtime` type with `import type`
 * so it's erased before that ever becomes a problem; this file does the same.
 */
function makeRuntime(overrides: {
  generation?: number;
  observedGeneration?: number;
  available?: { status: 'True' | 'False' | 'Unknown'; reason?: string; message?: string };
  deletionTimestamp?: string;
}): Runtime {
  return {
    generation: overrides.generation ?? 1,
    observedGeneration: overrides.observedGeneration ?? 1,
    availableCondition: overrides.available
      ? { type: 'Available', ...overrides.available }
      : undefined,
    metadata: { deletionTimestamp: overrides.deletionTimestamp },
  } as unknown as Runtime;
}

describe('getRuntimeState (HANDOFF.md §4)', () => {
  test('generation ahead of observedGeneration -> Updating, regardless of Available', () => {
    const r = makeRuntime({ generation: 4, observedGeneration: 3, available: { status: 'True' } });
    expect(getRuntimeState(r)).toEqual({ state: 'Updating', reason: 'generation 4, observed 3' });
  });

  test('no Available condition yet -> Provisioning', () => {
    const r = makeRuntime({});
    expect(getRuntimeState(r)).toEqual({ state: 'Provisioning', reason: 'Reconciling' });
  });

  test('Available status Unknown -> Provisioning, with its reason', () => {
    const r = makeRuntime({ available: { status: 'Unknown', reason: 'Initializing' } });
    expect(getRuntimeState(r)).toEqual({ state: 'Provisioning', reason: 'Initializing' });
  });

  test('Available status False -> Error, with reason and message', () => {
    const r = makeRuntime({
      available: { status: 'False', reason: 'DeploymentFailed', message: 'image pull backoff' },
    });
    expect(getRuntimeState(r)).toEqual({
      state: 'Error',
      reason: 'DeploymentFailed',
      message: 'image pull backoff',
    });
  });

  test('Available status True and generation caught up -> Active', () => {
    const r = makeRuntime({ available: { status: 'True' } });
    expect(getRuntimeState(r)).toEqual({ state: 'Active' });
  });

  test('deletionTimestamp set -> Deleting, regardless of generation or Available', () => {
    const r = makeRuntime({
      generation: 4,
      observedGeneration: 3,
      available: { status: 'True' },
      deletionTimestamp: '2026-01-01T00:00:00Z',
    });
    expect(getRuntimeState(r)).toEqual({ state: 'Deleting' });
  });
});

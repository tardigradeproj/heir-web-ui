import type { Runtime } from './runtime';

export type RuntimeState = 'Active' | 'Updating' | 'Provisioning' | 'Error' | 'Deleting';

export interface RuntimeStateInfo {
  state: RuntimeState;
  /** Short reason line shown under the badge, e.g. "generation 4, observed 3". */
  reason?: string;
  /** Longer message, shown on hover (only set for Error). */
  message?: string;
}

/**
 * The one status mapping used everywhere in this plugin (list, detail, badges). Mirrors
 * HANDOFF.md §4 exactly:
 *
 *   deletionTimestamp set         -> Deleting
 *   gen > obsGen                  -> Updating
 *   avail missing/Unknown         -> Provisioning
 *   avail.status == False         -> Error
 *   else                          -> Active
 *
 * `Available` is the only condition Heir sets today - never branch on any other condition type.
 *
 * The `Deleting` check comes first: a Runtime mid Foreground-deletion (HANDOFF.md §5.5) keeps
 * its generation/observedGeneration and Available condition exactly as they were at the moment
 * delete was requested, so without this check a Runtime stuck waiting on a crash-looping
 * garbage-collection dependent would keep showing "Active" with no indication anything is
 * happening.
 */
export function getRuntimeState(runtime: Runtime): RuntimeStateInfo {
  const gen = runtime.generation;
  const obsGen = runtime.observedGeneration;
  const avail = runtime.availableCondition;

  if (runtime.metadata.deletionTimestamp) {
    return { state: 'Deleting' };
  }

  if (gen > obsGen) {
    return { state: 'Updating', reason: `generation ${gen}, observed ${obsGen}` };
  }

  if (!avail || avail.status === 'Unknown') {
    return { state: 'Provisioning', reason: avail?.reason ?? 'Reconciling' };
  }

  if (avail.status === 'False') {
    return { state: 'Error', reason: avail.reason, message: avail.message };
  }

  return { state: 'Active' };
}

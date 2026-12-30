/**
 * The Runtime object is the only state (HANDOFF.md §0.3): the Create/Edit form and the YAML
 * editor are two views of one in-memory object. These helpers keep that round-trip lossless and
 * turn edits into the minimal wire payload.
 */

/** True for values that should be omitted from the submitted object so the CRD default applies. */
function isEmpty(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value === '';
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value as object).length === 0;
  return false;
}

/**
 * Deep-clones `value`, recursively dropping empty fields (undefined, '', null, [], {}) so an
 * untouched form field is omitted from the payload rather than sent as a zero value - that's
 * what lets the CRD's own defaulting apply server-side instead of the form silently baking in
 * a client-side default.
 *
 * Arrays are pruned element-wise but never have elements removed (an empty string inside a
 * string[] the user is actively typing into is left alone; only the top-level field disappears
 * if the whole array is empty).
 */
export function pruneEmpty<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(v => (v && typeof v === 'object' ? pruneEmpty(v) : v)) as unknown as T;
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value as Record<string, any>)) {
      const pruned = v && typeof v === 'object' ? pruneEmpty(v) : v;
      if (!isEmpty(pruned)) {
        out[k] = pruned;
      }
    }
    return out as unknown as T;
  }
  return value;
}

export function deepClone<T>(value: T): T {
  return value === undefined ? value : JSON.parse(JSON.stringify(value));
}

/**
 * Builds a fresh create-mode draft from an existing Runtime's data, for the "Clone" action:
 * keeps the full spec and user metadata (labels/annotations) but drops the name (so the user
 * must pick a new one) and every server-assigned field (uid, resourceVersion, status,
 * creationTimestamp, ...) that must never be sent back on a create.
 */
export function cloneDraft<T extends { apiVersion?: string; kind?: string; spec: unknown }>(
  source: T & { metadata?: { namespace?: string; labels?: unknown; annotations?: unknown } }
): T & { metadata: { name: string; namespace?: string; labels?: unknown; annotations?: unknown } } {
  const cloned = deepClone(source);
  const { namespace, labels, annotations } = cloned.metadata ?? {};
  return {
    ...cloned,
    metadata: { name: '', namespace, labels, annotations },
  };
}

/** Reads a nested path (e.g. ['cluster', 'network', 'podCIDR']) out of an object, or undefined. */
export function getIn(obj: any, path: (string | number)[]): any {
  let cur = obj;
  for (const key of path) {
    if (cur === undefined || cur === null) return undefined;
    cur = cur[key];
  }
  return cur;
}

/**
 * Immutably sets a nested path on an object, cloning only the ancestors of that path (every
 * other branch of the tree is shared with the original object, not copied) and creating
 * intermediate objects as needed. Used by every Create/Edit tab instead of hand-written nested
 * spreads, so a 6-levels-deep field (e.g. spec.cluster.network.kubeProxy.ipvs.scheduler) is a
 * one-line `setIn(spec, ['cluster','network','kubeProxy','ipvs','scheduler'], v)` call.
 */
export function setIn<T>(obj: T, path: (string | number)[], value: any): T {
  if (path.length === 0) return value;
  const [key, ...rest] = path;
  const base = obj && typeof obj === 'object' ? (obj as any) : Array.isArray(obj) ? [] : {};
  const clone: any = Array.isArray(base) ? [...base] : { ...base };
  clone[key] = setIn(base[key], rest, value);
  return clone;
}

function isPlainObject(v: unknown): v is Record<string, any> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/**
 * Computes an RFC 7396 JSON Merge Patch turning `original` into `edited`. Keys present in
 * `original` but missing from `edited` become `null` (merge-patch's delete marker); keys that
 * are deeply equal are omitted entirely, so the patch really is "just the changed fields" per
 * HANDOFF.md §5.2, and fields neither the form nor the user touched never appear in it at all.
 *
 * Arrays are replaced wholesale when different (merge-patch has no concept of an array diff) -
 * fine here since the form always holds the complete current array (tolerations, charts, SANs,
 * etc.), never a partial one.
 */
export function computeMergePatch(
  original: Record<string, any> | undefined,
  edited: Record<string, any> | undefined
): Record<string, any> {
  const patch: Record<string, any> = {};
  const o = original ?? {};
  const e = edited ?? {};

  for (const key of Object.keys(e)) {
    const ov = o[key];
    const ev = e[key];
    if (isPlainObject(ov) && isPlainObject(ev)) {
      const sub = computeMergePatch(ov, ev);
      if (Object.keys(sub).length > 0) {
        patch[key] = sub;
      }
    } else if (JSON.stringify(ov) !== JSON.stringify(ev)) {
      patch[key] = ev;
    }
  }
  for (const key of Object.keys(o)) {
    if (!(key in e)) {
      patch[key] = null;
    }
  }
  return patch;
}

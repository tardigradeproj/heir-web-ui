import * as yaml from 'js-yaml';
import { RuntimeDraft } from '../api/runtimeTypes';
import { CRD_DEFAULTS } from './defaults';
import { pruneEmpty } from './model';

export class YamlParseError extends Error {}

/**
 * Parses YAML text into a Runtime object. Throws YamlParseError (with a human-readable message)
 * on invalid YAML or a document missing the fields the console needs to treat it as a Runtime.
 * Deliberately permissive about everything else - unknown fields under `spec` or elsewhere
 * must survive (HANDOFF.md §0.3 / §5.3 "Unknown fields survive").
 */
export function parseRuntimeYaml(text: string): RuntimeDraft {
  let doc: unknown;
  try {
    doc = yaml.load(text);
  } catch (e) {
    throw new YamlParseError(e instanceof Error ? e.message : 'Invalid YAML');
  }
  if (!doc || typeof doc !== 'object') {
    throw new YamlParseError('Document must be a YAML mapping');
  }
  const obj = doc as Record<string, any>;
  if (!obj.spec || typeof obj.spec !== 'object') {
    throw new YamlParseError('Document is missing "spec"');
  }
  if (!obj.metadata || typeof obj.metadata !== 'object' || !obj.metadata.name) {
    throw new YamlParseError('Document is missing "metadata.name"');
  }
  return {
    ...obj,
    apiVersion: obj.apiVersion ?? 'controlplane.tardigrade.runtime.io/v1alpha1',
    kind: obj.kind ?? 'Runtime',
  } as unknown as RuntimeDraft;
}

export interface StringifyOptions {
  /** Merge CRD_DEFAULTS underneath spec before rendering, so defaulted fields are visible. */
  showDefaults?: boolean;
}

function deepMergeDefaults(spec: Record<string, any>, defaults: Record<string, any>) {
  const out: Record<string, any> = { ...defaults, ...spec };
  for (const key of Object.keys(defaults)) {
    if (
      spec[key] &&
      typeof spec[key] === 'object' &&
      !Array.isArray(spec[key]) &&
      typeof defaults[key] === 'object' &&
      !Array.isArray(defaults[key])
    ) {
      out[key] = deepMergeDefaults(spec[key], defaults[key]);
    }
  }
  return out;
}

/** Renders a Runtime object as YAML. Pruned of empty fields unless `showDefaults` is set. */
export function stringifyRuntime(runtime: RuntimeDraft, opts: StringifyOptions = {}): string {
  const spec = opts.showDefaults
    ? deepMergeDefaults(runtime.spec as Record<string, any>, CRD_DEFAULTS as Record<string, any>)
    : pruneEmpty(runtime.spec as Record<string, any>);

  const doc = pruneEmpty({
    apiVersion: runtime.apiVersion ?? 'controlplane.tardigrade.runtime.io/v1alpha1',
    kind: runtime.kind ?? 'Runtime',
    metadata: runtime.metadata,
    spec,
  });

  return yaml.dump(doc, { noRefs: true, lineWidth: -1 });
}

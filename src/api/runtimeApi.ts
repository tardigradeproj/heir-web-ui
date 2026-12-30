/**
 * Low-level Runtime create/update calls, built on the raw REST path rather than the typed
 * KubeObject apiEndpoint - because the typed `.patch()` on a namespaced API client takes an
 * RFC 6902 JSON-Patch operation array (see ApiWithNamespaceClient in
 * @kinvolk/headlamp-plugin/lib/k8s/api/v1/factories), and what HANDOFF.md §5.2 asks for on
 * Save is a JSON Merge Patch (RFC 7396) of just the changed fields - exactly what
 * runtime/model.ts `computeMergePatch` produces. `ApiProxy.patch(url, json)` sends that body
 * directly, so it's used here instead.
 *
 * `dryRun=All` (HANDOFF.md §5.3/§6) is appended as a query parameter on every validating call;
 * the real create/update calls below are the same requests without it.
 */
import * as ApiProxy from '@kinvolk/headlamp-plugin/lib/ApiProxy';
import { RuntimeDraft } from './runtimeTypes';

const GROUP = 'controlplane.tardigrade.runtime.io/v1alpha1';

function listPath(namespace: string): string {
  return `/apis/${GROUP}/namespaces/${namespace}/runtimes`;
}

function itemPath(namespace: string, name: string): string {
  return `${listPath(namespace)}/${name}`;
}

export async function dryRunCreate(runtime: RuntimeDraft, cluster?: string): Promise<void> {
  await ApiProxy.post(
    `${listPath(runtime.metadata.namespace!)}?dryRun=All`,
    runtime as any,
    false,
    {
      cluster,
    }
  );
}

export async function createRuntime(
  runtime: RuntimeDraft,
  cluster?: string
): Promise<RuntimeDraft> {
  return ApiProxy.post(listPath(runtime.metadata.namespace!), runtime as any, false, { cluster });
}

export async function dryRunPatch(
  namespace: string,
  name: string,
  mergePatch: Record<string, any>,
  cluster?: string
): Promise<void> {
  if (Object.keys(mergePatch).length === 0) return;
  await ApiProxy.patch(`${itemPath(namespace, name)}?dryRun=All`, mergePatch, false, { cluster });
}

export async function patchRuntime(
  namespace: string,
  name: string,
  mergePatch: Record<string, any>,
  cluster?: string
): Promise<void> {
  if (Object.keys(mergePatch).length === 0) return;
  await ApiProxy.patch(itemPath(namespace, name), mergePatch, false, { cluster });
}

export async function deleteRuntime(
  namespace: string,
  name: string,
  cluster?: string
): Promise<void> {
  await ApiProxy.remove(itemPath(namespace, name), {
    cluster,
    // Foreground propagation (HANDOFF.md §5.5): the Runtime isn't removed from the API until
    // every garbage-collected dependent is gone too.
    body: JSON.stringify({ propagationPolicy: 'Foreground' }),
  });
}

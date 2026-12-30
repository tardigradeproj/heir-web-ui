/**
 * WorkerJoinToken create, built on the raw REST path rather than the typed KubeObject
 * apiEndpoint - same reasoning as runtimeApi.ts: a plain POST of a manifest is simpler than
 * routing through the typed client for a one-shot create. Cluster-scoped (no namespace
 * segment), and always against the tenant cluster passed in as `cluster` - see
 * api/tenantCluster.ts for how that name is resolved.
 */
import * as ApiProxy from '@kinvolk/headlamp-plugin/lib/ApiProxy';

const GROUP = 'clusteragent.tardigrade.runtime.io/v1alpha1';
const LIST_PATH = `/apis/${GROUP}/workerjointokens`;

export async function createWorkerJoinToken(
  cluster: string,
  name: string,
  ttl: string
): Promise<void> {
  await ApiProxy.post(
    LIST_PATH,
    {
      apiVersion: GROUP,
      kind: 'WorkerJoinToken',
      metadata: { name },
      spec: { ttl },
    } as any,
    false,
    { cluster }
  );
}

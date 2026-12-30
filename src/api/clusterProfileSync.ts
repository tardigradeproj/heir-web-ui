/**
 * Keeps a ClusterProfile (clusterProfile.ts) in sync with a Runtime, so that creating/deleting a
 * Runtime through this plugin automatically on/offboards its tenant cluster from every other
 * Headlamp user's cluster chooser too - via Headlamp's alpha Cluster Inventory feature, not
 * anything this plugin serves itself. Best-effort: failures here are logged, never thrown past
 * the caller, since the Runtime itself is the thing that must succeed or fail on its own terms.
 */
import * as ApiProxy from '@kinvolk/headlamp-plugin/lib/ApiProxy';
import * as yaml from 'js-yaml';

const GROUP = 'multicluster.x-k8s.io/v1alpha1';
const CLUSTER_MANAGER_NAME = 'heir';
const ACCESS_PROVIDER_NAME = 'kubeconfig-secretreader';

function listPath(namespace: string): string {
  return `/apis/${GROUP}/namespaces/${namespace}/clusterprofiles`;
}

function itemPath(namespace: string, name: string): string {
  return `${listPath(namespace)}/${name}`;
}

interface ParsedKubeconfig {
  server: string;
  certificateAuthorityData?: string;
}

/** Pulls the server URL and CA straight out of the kubeconfig's current-context cluster entry. */
function parseKubeconfig(raw: string): ParsedKubeconfig | null {
  const doc = yaml.load(raw) as any;
  const currentContext = doc?.contexts?.find((c: any) => c.name === doc?.['current-context']);
  const clusterName = currentContext?.context?.cluster;
  const clusterEntry = doc?.clusters?.find((c: any) => c.name === clusterName);
  if (!clusterEntry?.cluster?.server) return null;
  return {
    server: clusterEntry.cluster.server,
    certificateAuthorityData: clusterEntry.cluster['certificate-authority-data'],
  };
}

/** Heir's controller creates the kubeconfig Secret shortly after the Runtime, not atomically. */
async function waitForKubeconfigSecret(
  namespace: string,
  secretName: string,
  attempts = 10,
  delayMs = 1500
): Promise<string | null> {
  for (let i = 0; i < attempts; i++) {
    try {
      const secret = await ApiProxy.request(
        `/api/v1/namespaces/${namespace}/secrets/${secretName}`
      );
      const value = secret?.data?.kubeconfig;
      if (value) return atob(value);
    } catch {
      // not there yet - keep polling
    }
    await new Promise(resolve => setTimeout(resolve, delayMs));
  }
  return null;
}

/**
 * Creates (or updates) a ClusterProfile for `runtimeName`'s tenant cluster, pointing Headlamp's
 * kubeconfig-secretreader access provider at the same `<runtimeName>-kubeconfig` Secret the
 * Kubeconfig/Copy Kubeconfig buttons already read. Call after a Runtime create succeeds.
 */
export async function upsertClusterProfileForRuntime(
  namespace: string,
  runtimeName: string
): Promise<void> {
  try {
    const secretName = `${runtimeName}-kubeconfig`;
    const kubeconfigText = await waitForKubeconfigSecret(namespace, secretName);
    if (!kubeconfigText) {
      console.warn(
        `ClusterProfile sync: kubeconfig Secret ${secretName} never appeared for Runtime ${runtimeName}`
      );
      return;
    }
    const parsed = parseKubeconfig(kubeconfigText);
    if (!parsed) {
      console.warn(`ClusterProfile sync: could not parse kubeconfig from Secret ${secretName}`);
      return;
    }

    const base = {
      apiVersion: GROUP,
      kind: 'ClusterProfile',
      metadata: { name: runtimeName, namespace },
      spec: { clusterManager: { name: CLUSTER_MANAGER_NAME }, displayName: runtimeName },
    };
    try {
      await ApiProxy.post(listPath(namespace), base as any, false);
    } catch (err: any) {
      // 409 = already exists, which is fine - we still refresh its status below.
      if (err?.status !== 409) throw err;
    }

    const statusPatch = {
      status: {
        accessProviders: [
          {
            name: ACCESS_PROVIDER_NAME,
            cluster: {
              server: parsed.server,
              'certificate-authority-data': parsed.certificateAuthorityData,
              extensions: [
                {
                  name: 'client.authentication.k8s.io/exec',
                  extension: { name: secretName, key: 'kubeconfig', namespace },
                },
              ],
            },
          },
        ],
      },
    };
    await ApiProxy.patch(`${itemPath(namespace, runtimeName)}/status`, statusPatch, false);
  } catch (err) {
    console.error(`ClusterProfile sync failed for Runtime ${namespace}/${runtimeName}:`, err);
  }
}

/** Call after a Runtime delete succeeds. Missing-already is not an error here. */
export async function deleteClusterProfileForRuntime(
  namespace: string,
  runtimeName: string
): Promise<void> {
  try {
    await ApiProxy.remove(itemPath(namespace, runtimeName));
  } catch (err: any) {
    if (err?.status !== 404) {
      console.error(`ClusterProfile delete failed for Runtime ${namespace}/${runtimeName}:`, err);
    }
  }
}

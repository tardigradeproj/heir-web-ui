import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';

/**
 * ClusterProfile: multicluster.x-k8s.io/v1alpha1, plural clusterprofiles, namespaced - the
 * sig-multicluster "Cluster Inventory" CRD (github.com/kubernetes-sigs/cluster-inventory-api).
 * Headlamp's own alpha Cluster Inventory feature (config.clusterInventory in the headlamp
 * chart) watches these and, for each one, execs a credential-provider plugin to get access to
 * the cluster it describes - shown to every Headlamp user, not just whoever created it.
 *
 * We point it at the `kubeconfig-secretreader` plugin (an official pre-built image from
 * registry.k8s.io/cluster-inventory-api), which reads a plain kubeconfig out of a Secret - the
 * exact shape Heir already produces for every Runtime's `<name>-kubeconfig` Secret. See
 * clusterProfileSync.ts for where this gets created/deleted alongside a Runtime.
 */
export interface KubeClusterProfile extends KubeObjectInterface {
  spec: {
    clusterManager: { name: string };
    displayName?: string;
  };
  status?: {
    accessProviders?: Array<{
      name: string;
      cluster: {
        server: string;
        'certificate-authority-data'?: string;
        extensions?: Array<{ name: string; extension: Record<string, unknown> }>;
      };
    }>;
  };
}

export class ClusterProfile extends KubeObject<KubeClusterProfile> {
  static kind = 'ClusterProfile';
  static apiName = 'clusterprofiles';
  static apiVersion = 'multicluster.x-k8s.io/v1alpha1';
  static isNamespaced = true;
}

export default ClusterProfile;

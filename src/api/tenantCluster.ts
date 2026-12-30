import { K8s } from '@kinvolk/headlamp-plugin/lib';

/**
 * Resolves the Headlamp-internal cluster context name for a Runtime's own tenant
 * apiserver, as discovered via Cluster Inventory (see clusterProfileSync.ts). That name is
 * a generated "cluster-inventory-<root>--<namespace>--<name>--<hash>" string
 * (kubernetes-sigs/headlamp's pkg/clusterinventory/clusterinventory.go) where the hash is a
 * truncated SHA-256 that can't be recomputed here - so instead of guessing it, this matches
 * every registered cluster's own meta_data.clusterInventory.profile.{namespace,name}
 * (the same fields Headlamp's own frontend reads, in
 * components/App/Home/ClusterInventory/index.ts) against this Runtime's namespace/name.
 *
 * Returns undefined until Headlamp's Cluster Inventory watch has actually synced the
 * ClusterProfile - callers should treat that the same as "not discovered yet", not an error.
 */
export function useTenantClusterName(namespace: string, name: string): string | undefined {
  const clusters = K8s.useClustersConf() ?? {};
  for (const [clusterName, cluster] of Object.entries(clusters)) {
    const profile = (cluster as any)?.meta_data?.clusterInventory?.profile;
    if (profile?.namespace === namespace && profile?.name === name) {
      return clusterName;
    }
  }
  return undefined;
}

import * as ApiProxy from '@kinvolk/headlamp-plugin/lib/ApiProxy';
import { useEffect, useState } from 'react';

/**
 * Fetches a tenant cluster's actual Kubernetes version straight from its apiserver's /version
 * endpoint (the same one `kubectl version` reads) - not derived from the Heir control-plane
 * image tag, which is Heir's own version and isn't guaranteed to match the Kubernetes version
 * it ships.
 *
 * Returns undefined until `cluster` is resolved (see useTenantClusterName) and the request
 * completes - callers should treat that the same as "not known yet", not an error.
 */
export function useKubernetesVersion(cluster: string | undefined): string | undefined {
  const [version, setVersion] = useState<string | undefined>(undefined);

  useEffect(() => {
    setVersion(undefined);
    if (!cluster) {
      return;
    }
    let cancelled = false;
    ApiProxy.request('/version', { cluster })
      .then((info: { gitVersion?: string }) => {
        if (!cancelled) {
          setVersion(info?.gitVersion);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setVersion(undefined);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [cluster]);

  return version;
}

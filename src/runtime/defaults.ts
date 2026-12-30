/**
 * CRD-declared defaults, shown as placeholder text in the form (never baked into the
 * submitted object - see runtime/model.ts `pruneForSubmit`). Taken from the
 * `+kubebuilder:default` markers in api/controlplane/v1alpha1/{runtime_types.go,kubeproxy.go}.
 * If the live CRD disagrees, it wins; update this file.
 */
import { RuntimeSpec } from '../api/runtimeTypes';

export const CRD_DEFAULTS = {
  controlPlane: {
    heir: { image: 'ghcr.io/tardigradeproj/heir:latest' },
    clusterAgent: { image: 'ghcr.io/tardigradeproj/clusteragent:latest' },
    deployment: { replicas: 1, serviceAccountName: 'default' },
    service: { serviceType: 'NodePort' as const, apiServerNodePort: 30080 },
    planeTunnel: {
      server: {
        image: 'ghcr.io/tardigradeproj/heir-tunnel:latest',
        deployment: { replicas: 1, serviceAccountName: 'default' },
      },
      service: { serviceType: 'NodePort' as const, nodePort: 30081 },
    },
  },
  cluster: {
    network: {
      podCIDR: '10.244.0.0/16',
      serviceCIDR: '10.96.0.0/16',
      dnsDomain: 'cluster.local',
      kubeProxy: {
        mode: 'iptables' as const,
        registrySettings: { registry: 'registry.k8s.io', image: 'kube-proxy:v1.35.7' },
      },
    },
    storage: { type: 'kine' as const },
    addons: {
      helm: { runtime: { image: 'ghcr.io/tardigradeproj/helmer:latest' } },
    },
  },
};

/** A new, otherwise-empty Runtime spec: only the fields the CRD requires with no default. */
export function emptyRuntimeSpec(): RuntimeSpec {
  return {
    controlPlane: {},
    cluster: {
      controlPlaneExternalEndpoint: {
        apiServer: { host: '', port: 0 },
        planeTunnel: { host: '', port: 0 },
      },
    },
  };
}

export const HELM_VERSIONS = ['v2', 'v3'] as const;
export const SERVICE_TYPES = ['NodePort', 'ClusterIP', 'LoadBalancer', 'ExternalName'] as const;
export const KUBE_PROXY_MODES = ['iptables', 'ipvs', 'userspace', 'nft'] as const;
export const PULL_POLICIES = ['Always', 'IfNotPresent', 'Never'] as const;
export const STORAGE_TYPES = ['kine'] as const;
export const PROTOCOLS = ['TCP', 'UDP', 'SCTP'] as const;
export const TOLERATION_OPERATORS = ['Exists', 'Equal'] as const;
export const TOLERATION_EFFECTS = ['NoSchedule', 'PreferNoSchedule', 'NoExecute'] as const;

/**
 * TypeScript mirror of the Heir `Runtime` CRD.
 *
 * Source of truth: github.com/tardigradeproj/heir, api/controlplane/v1alpha1/{runtime_types.go,
 * addons.go, kubeproxy.go}. Field names, nesting and optionality below were taken directly from
 * those Go structs (as of the `main` branch) and NOT invented — if the live CRD disagrees with
 * this file, the CRD wins; update this file and flag the conflict.
 *
 * Group/version: controlplane.tardigrade.runtime.io/v1alpha1, kind Runtime, plural runtimes,
 * namespaced.
 */
import type { KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';

export interface AdditionalMetadata {
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
}

/** corev1.Toleration, modeled directly since the UI needs a dedicated table for it. */
export interface Toleration {
  key?: string;
  operator?: 'Exists' | 'Equal';
  value?: string;
  effect?: 'NoSchedule' | 'PreferNoSchedule' | 'NoExecute';
  tolerationSeconds?: number;
}

/**
 * corev1.ResourceRequirements. Only requests/limits are exposed in the UI (that's all the
 * mockups show); kept as free-form string maps since resource quantities are strings
 * ("500m", "256Mi") not numbers.
 */
export interface ResourceRequirements {
  requests?: Record<string, string>;
  limits?: Record<string, string>;
}

/**
 * corev1.Affinity. Deliberately left opaque (`Record<string, any>`): HANDOFF.md calls for a
 * YAML sub-editor here, not a bespoke widget, and the real type is a large nested tree of node /
 * pod / pod-anti-affinity selector terms that isn't worth re-modeling for this UI.
 */
export type Affinity = Record<string, any>;

/** corev1.PodSecurityContext. Opaque for the same reason as Affinity above. */
export type PodSecurityContext = Record<string, any>;

export interface DeploymentSpec {
  additionalMetadata?: AdditionalMetadata;
  /** CRD default: 1. Minimum: 1. */
  replicas?: number;
  runtimeClassName?: string;
  tolerations?: Toleration[];
  affinity?: Affinity;
  /** CRD default: "default". */
  serviceAccountName?: string;
  resources?: ResourceRequirements;
}

export interface AdditionalPort {
  name: string;
  /** CRD default: TCP. */
  protocol?: 'TCP' | 'UDP' | 'SCTP';
  appProtocol?: string;
  port: number;
  targetPort?: number | string;
}

export type K8sServiceType = 'NodePort' | 'ClusterIP' | 'LoadBalancer' | 'ExternalName';

export interface ServiceSpec {
  additionalMetadata?: AdditionalMetadata;
  additionalPorts?: AdditionalPort[];
  /** CRD default: NodePort. */
  serviceType?: K8sServiceType;
  /** CRD default: 30080. Pointer in Go so an explicit 0 differs from "unset". */
  apiServerNodePort?: number;
}

export interface PlaneTunnelServiceSpec {
  additionalMetadata?: AdditionalMetadata;
  /** CRD default: NodePort. */
  serviceType?: K8sServiceType;
  /** CRD default: 30081. */
  nodePort?: number;
}

export interface PlaneTunnelServerSpec {
  /** CRD default: ghcr.io/tardigradeproj/heir-tunnel:latest. */
  image?: string;
  deployment?: DeploymentSpec;
}

export interface PlaneTunnelSpec {
  server?: PlaneTunnelServerSpec;
  service?: PlaneTunnelServiceSpec;
}

export interface HeirSpec {
  /** CRD default: ghcr.io/tardigradeproj/heir:latest. */
  image?: string;
}

export interface ClusterAgentSpec {
  /** CRD default: ghcr.io/tardigradeproj/clusteragent:latest. */
  image?: string;
}

export interface ControlPlaneSpec {
  heir?: HeirSpec;
  clusterAgent?: ClusterAgentSpec;
  deployment?: DeploymentSpec;
  service?: ServiceSpec;
  planeTunnel?: PlaneTunnelSpec;
}

export interface ComponentEndpoint {
  /** Hostname or bare IP. No scheme, no port. Required. */
  host: string;
  /** 1-65535. Required. */
  port: number;
}

export interface ControlPlaneExternalEndpointSpec {
  apiServer: ComponentEndpoint;
  planeTunnel: ComponentEndpoint;
}

export interface APIServerSpec {
  sans?: string[];
  extraArgs?: Record<string, string>;
}

export interface ControllerManagerSpec {
  extraArgs?: Record<string, string>;
}

export interface SchedulerSpec {
  extraArgs?: Record<string, string>;
}

export interface RegistrySettings {
  /** CRD default: registry.k8s.io. */
  registry?: string;
  image?: string;
  pullPolicy?: 'Always' | 'IfNotPresent' | 'Never';
}

export type KubeProxyMode = 'iptables' | 'ipvs' | 'userspace' | 'nft';

export interface KubeProxyIPTablesConfiguration {
  masqueradeBit?: number;
  masqueradeAll?: boolean;
  localhostNodePorts?: boolean;
  /** Duration string, e.g. "30s". */
  syncPeriod?: string;
  minSyncPeriod?: string;
}

export interface KubeProxyIPVSConfiguration {
  syncPeriod?: string;
  minSyncPeriod?: string;
  scheduler?: string;
  excludeCIDRs?: string[];
  strictARP?: boolean;
  tcpTimeout?: string;
  tcpFinTimeout?: string;
  udpTimeout?: string;
}

export interface KubeProxyNFTablesConfiguration {
  syncPeriod?: string;
  masqueradeBit?: number;
  masqueradeAll?: boolean;
  minSyncPeriod?: string;
}

export interface KubeProxySpec {
  disabled?: boolean;
  /** CRD default: {registry: registry.k8s.io, image: kube-proxy:v1.35.7}. */
  registrySettings?: RegistrySettings;
  /** CRD default: iptables. */
  mode?: KubeProxyMode;
  metricsBindAddress?: string;
  iptables?: KubeProxyIPTablesConfiguration;
  ipvs?: KubeProxyIPVSConfiguration;
  nftables?: KubeProxyNFTablesConfiguration;
  nodePortAddresses?: string[];
  extraArgs?: Record<string, string>;
}

export interface NetworkSpec {
  /** CRD default: 10.244.0.0/16. */
  podCIDR?: string;
  /** CRD default: 10.96.0.0/16. */
  serviceCIDR?: string;
  /** CRD default: cluster.local. */
  dnsDomain?: string;
  kubeProxy?: KubeProxySpec;
}

export interface SecretKeySelector {
  name: string;
  key: string;
  optional?: boolean;
}

export interface KineSpec {
  dataSourceRef?: SecretKeySelector;
}

export interface StorageSpec {
  /** Only "kine" is accepted today. CRD default: kine. */
  type?: 'kine';
  kine?: KineSpec;
}

export interface KubeletSpec {
  extraArgs?: Record<string, string>;
  /** A partial KubeletConfiguration document, strategically merged onto defaults. */
  configPatches?: string;
}

export interface ExtraResourcesSpec {
  /** Arbitrary Kubernetes object manifests, applied to the tenant cluster once it is up. */
  objects?: Record<string, any>[];
}

export type HelmVersion = 'v2' | 'v3';

export interface ChartSpec {
  name: string;
  /** CRD default: "default". */
  targetNamespace?: string;
  createNamespace?: boolean;
  version?: string;
  repo: string;
}

export interface HelmOptions {
  /** CRD default: v3. */
  version?: HelmVersion;
  insecureSkipTLSVerify?: boolean;
  atomic?: boolean;
  /** CRD default: 10. */
  backOffLimit?: number;
  /** Duration string. CRD default: 300s. */
  timeout?: string;
}

export interface RuntimeOptions {
  bootstrap?: boolean;
  /** CRD default: ghcr.io/tardigradeproj/helmer:latest. */
  image?: string;
  securityContext?: PodSecurityContext;
}

export interface ValuesSpec {
  set?: Record<string, string>;
  content?: string;
}

/** Mirrors clusteragentv1alpha1.HelmChartSpec exactly (AddonChartSpec.Install embeds it). */
export interface HelmChartInstallSpec {
  chart: ChartSpec;
  helm?: HelmOptions;
  runtime?: RuntimeOptions;
  values?: ValuesSpec;
}

export interface AddonOverrideSpec {
  values?: ValuesSpec;
}

export interface AddonChartSpec {
  name: string;
  /** Only meaningful for a built-in addon (coredns, flannel): false removes it. */
  enabled?: boolean;
  /** A brand new addon, not one of Heir's built-ins. */
  install?: HelmChartInstallSpec;
  /** Customizes a built-in addon's Helm values without changing its chart source. */
  override?: AddonOverrideSpec;
}

export interface AddonsRuntimeSpec {
  /** CRD default: ghcr.io/tardigradeproj/helmer:latest. */
  image?: string;
}

export interface HelmAddonsSpec {
  runtime?: AddonsRuntimeSpec;
  charts?: AddonChartSpec[];
}

export interface AddonsSpec {
  helm?: HelmAddonsSpec;
}

export interface ClusterSpec {
  /** Required: no safe default for an externally-reachable address. */
  controlPlaneExternalEndpoint: ControlPlaneExternalEndpointSpec;
  apiServer?: APIServerSpec;
  controllerManager?: ControllerManagerSpec;
  scheduler?: SchedulerSpec;
  network?: NetworkSpec;
  /** CRD default: {type: kine}. */
  storage?: StorageSpec;
  kubelet?: KubeletSpec;
  extraResources?: ExtraResourcesSpec;
  addons?: AddonsSpec;
}

export interface RuntimeSpec {
  controlPlane?: ControlPlaneSpec;
  cluster: ClusterSpec;
}

export interface KubeCondition {
  type: string;
  status: 'True' | 'False' | 'Unknown';
  lastTransitionTime?: string;
  reason?: string;
  message?: string;
  observedGeneration?: number;
}

export interface CertificateStatus {
  name: string;
  expiresAt: string;
}

export interface RuntimeStatus {
  conditions?: KubeCondition[];
  observedGeneration?: number;
  certificates?: CertificateStatus[];
}

export interface KubeRuntime extends KubeObjectInterface {
  spec: RuntimeSpec;
  status?: RuntimeStatus;
}

/**
 * Looser than KubeRuntime: uid/creationTimestamp are server-assigned and don't exist yet on a
 * Runtime the Create form is still building (Headlamp's KubeMetadataCreate /
 * KubeObjectInterfaceCreate cover exactly this, but neither is re-exported from the one subpath
 * - @kinvolk/headlamp-plugin/lib/k8s/cluster - that resolves at both typecheck and bundle time,
 * see the comment on that import in runtime.ts - so it's redefined narrowly here instead).
 *
 * Every Create/Edit/YAML-editor component works with this type, not KubeRuntime directly: a
 * fresh draft has no uid, and a deep clone of a real fetched Runtime still satisfies it (a
 * value with uid present is assignable to a field that merely allows uid to be absent). Only
 * the `Runtime` KubeObject class itself (runtime.ts) needs the strict KubeRuntime, since
 * KubeObject's own generic bound requires full KubeObjectInterface compliance.
 */
export interface RuntimeDraftMetadata {
  name: string;
  namespace?: string;
  uid?: string;
  creationTimestamp?: string;
  generation?: number;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  [key: string]: any;
}

export interface RuntimeDraft extends Omit<KubeRuntime, 'metadata'> {
  metadata: RuntimeDraftMetadata;
}

/** Built-in condition type Heir currently sets. Don't render any other condition type. */
export const AVAILABLE_CONDITION = 'Available';

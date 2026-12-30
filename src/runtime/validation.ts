/**
 * Client-side validation mirroring the CRD (HANDOFF.md §6). Every rule here is transcribed from
 * a `+kubebuilder:validation` / `+kubebuilder:validation:XValidation` marker in
 * api/controlplane/v1alpha1/*.go or api/clusteragent/v1alpha1/*.go - none of it is guessed.
 * A server-side dry-run (dryRun=All) is still the final gate; this only gives the user feedback
 * before that round-trip and decides which tab gets a red dot.
 */
import { RuntimeSpec } from '../api/runtimeTypes';

/** Matches the vertical tabs in the Create/Edit editor; used to route a red dot to the right tab. */
export type RuntimeTabId =
  | 'basics'
  | 'controlPlane'
  | 'endpoints'
  | 'planeTunnel'
  | 'components'
  | 'networking'
  | 'storage'
  | 'addons';

export interface ValidationIssue {
  tab: RuntimeTabId;
  /** Dot-path into the spec, for associating the message with a specific field. */
  path: string;
  message: string;
}

// From ComponentEndpoint.Host's XValidation rule in runtime_types.go.
const HOST_PATTERN =
  /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?([.][a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

export function validateHost(host: string | undefined): string | undefined {
  if (!host) return 'Required';
  if (host.includes('://')) return 'No URL scheme - host only';
  if (!HOST_PATTERN.test(host)) {
    return 'Must be a valid hostname or IP address, without a URL scheme or port';
  }
  return undefined;
}

export function validatePort(port: number | undefined): string | undefined {
  if (port === undefined || port === null || Number.isNaN(port)) return 'Required';
  if (!Number.isInteger(port) || port < 1 || port > 65535) return 'Must be between 1 and 65535';
  return undefined;
}

export function validateReplicas(replicas: number | undefined): string | undefined {
  if (replicas === undefined) return undefined; // omitted -> CRD default of 1 applies
  if (!Number.isInteger(replicas) || replicas < 1) return 'Must be at least 1';
  return undefined;
}

/** DNS-1123 subdomain, as Kubernetes requires for metadata.name. */
const DNS_1123_SUBDOMAIN = /^[a-z0-9]([-a-z0-9]*[a-z0-9])?(\.[a-z0-9]([-a-z0-9]*[a-z0-9])?)*$/;

export function validateName(name: string | undefined): string | undefined {
  if (!name) return 'Required';
  if (name.length > 253) return 'Must be 253 characters or fewer';
  if (!DNS_1123_SUBDOMAIN.test(name)) {
    return 'Must consist of lowercase alphanumerics, "-" or ".", and start/end with an alphanumeric';
  }
  return undefined;
}

/**
 * WorkerJoinTokenSpec.TTL. Go's time.ParseDuration (and CEL's duration()) accept ns/us/ms/s/m/h
 * combinations - not a bare "d" for days. Used by the Registration tab's TTL field.
 */
const GO_DURATION = /^([0-9]+(\.[0-9]+)?(ns|us|µs|ms|s|m|h))+$/;

export function validateDuration(value: string | undefined): string | undefined {
  if (!value) return 'Required';
  if (!GO_DURATION.test(value)) {
    return 'Must be a Go duration (combinations of ns, us, ms, s, m, h - no "d")';
  }
  return undefined;
}

export function validateRuntimeSpec(spec: RuntimeSpec): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const push = (tab: RuntimeTabId, path: string, message: string | undefined) => {
    if (message) issues.push({ tab, path, message });
  };

  const ep = spec.cluster?.controlPlaneExternalEndpoint;
  push(
    'endpoints',
    'spec.cluster.controlPlaneExternalEndpoint.apiServer.host',
    validateHost(ep?.apiServer?.host)
  );
  push(
    'endpoints',
    'spec.cluster.controlPlaneExternalEndpoint.apiServer.port',
    validatePort(ep?.apiServer?.port)
  );
  push(
    'endpoints',
    'spec.cluster.controlPlaneExternalEndpoint.planeTunnel.host',
    validateHost(ep?.planeTunnel?.host)
  );
  push(
    'endpoints',
    'spec.cluster.controlPlaneExternalEndpoint.planeTunnel.port',
    validatePort(ep?.planeTunnel?.port)
  );

  push(
    'controlPlane',
    'spec.controlPlane.deployment.replicas',
    validateReplicas(spec.controlPlane?.deployment?.replicas)
  );
  push(
    'planeTunnel',
    'spec.controlPlane.planeTunnel.server.deployment.replicas',
    validateReplicas(spec.controlPlane?.planeTunnel?.server?.deployment?.replicas)
  );

  const apiServerNodePort = spec.controlPlane?.service?.apiServerNodePort;
  if (spec.controlPlane?.service?.serviceType === 'NodePort' && apiServerNodePort !== undefined) {
    push(
      'endpoints',
      'spec.controlPlane.service.apiServerNodePort',
      validatePort(apiServerNodePort)
    );
  }

  for (const [i, p] of (spec.controlPlane?.service?.additionalPorts ?? []).entries()) {
    push('endpoints', `spec.controlPlane.service.additionalPorts[${i}].port`, validatePort(p.port));
    if (!p.name)
      push('endpoints', `spec.controlPlane.service.additionalPorts[${i}].name`, 'Required');
  }

  for (const [i, chart] of (spec.cluster?.addons?.helm?.charts ?? []).entries()) {
    if (!chart.name) push('addons', `spec.cluster.addons.helm.charts[${i}].name`, 'Required');
    if (chart.install) {
      if (!chart.install.chart?.name) {
        push('addons', `spec.cluster.addons.helm.charts[${i}].install.chart.name`, 'Required');
      }
      if (!chart.install.chart?.repo) {
        push('addons', `spec.cluster.addons.helm.charts[${i}].install.chart.repo`, 'Required');
      }
    }
  }

  const kine = spec.cluster?.storage?.kine?.dataSourceRef;
  if (kine && (!kine.name || !kine.key)) {
    push(
      'storage',
      'spec.cluster.storage.kine.dataSourceRef',
      'Secret name and key are both required'
    );
  }

  return issues;
}

export function issuesByTab(issues: ValidationIssue[]): Partial<Record<RuntimeTabId, number>> {
  const out: Partial<Record<RuntimeTabId, number>> = {};
  for (const issue of issues) {
    out[issue.tab] = (out[issue.tab] ?? 0) + 1;
  }
  return out;
}

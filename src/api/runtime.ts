import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import { AVAILABLE_CONDITION, KubeRuntime, RuntimeSpec, RuntimeStatus } from './runtimeTypes';

/**
 * Runtime: controlplane.tardigrade.runtime.io/v1alpha1, plural runtimes, namespaced,
 * management cluster. Verified against api/controlplane/v1alpha1/runtime_types.go.
 */
export class Runtime extends KubeObject<KubeRuntime> {
  static kind = 'Runtime';
  static apiName = 'runtimes';
  static apiVersion = 'controlplane.tardigrade.runtime.io/v1alpha1';
  static isNamespaced = true;

  static get detailsRoute() {
    return '/heir/clusters/:namespace/:name';
  }

  get spec(): RuntimeSpec {
    return this.jsonData.spec;
  }

  get status(): RuntimeStatus | undefined {
    return this.jsonData.status;
  }

  get generation(): number {
    return this.metadata.generation ?? 0;
  }

  get observedGeneration(): number {
    return this.status?.observedGeneration ?? 0;
  }

  get availableCondition() {
    return this.status?.conditions?.find(c => c.type === AVAILABLE_CONDITION);
  }

  /** Name of the Secret holding the tenant admin kubeconfig, owned by this Runtime. */
  get kubeconfigSecretName(): string {
    return `${this.getName()}-kubeconfig`;
  }

  get apiServerEndpoint(): string | null {
    const ep = this.spec?.cluster?.controlPlaneExternalEndpoint?.apiServer;
    return ep?.host ? `${ep.host}:${ep.port}` : null;
  }

  get heirImage(): string | undefined {
    return this.spec?.controlPlane?.heir?.image;
  }

  get exposure(): string | undefined {
    return this.spec?.controlPlane?.service?.serviceType;
  }
}

export default Runtime;

import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';

/**
 * HelmChart: clusteragent.tardigrade.runtime.io/v1alpha1, plural helmcharts, namespaced - lives
 * on the tenant cluster itself (same place WorkerJoinToken does), reconciled by clusteragent
 * into a `helmchart-<name>-install` Job that runs `helm install`/`upgrade`. See
 * api/clusteragent/v1alpha1/helmchart_types.go and pkg/runtime/helmchart.go (JobName) in
 * tardigradeproj/heir.
 */
export interface KubeHelmChart extends KubeObjectInterface {
  spec: {
    chart: {
      name: string;
      targetNamespace?: string;
      createNamespace?: boolean;
      version?: string;
      repo: string;
    };
    runtime?: {
      bootstrap?: boolean;
    };
  };
  status?: {
    conditions?: Array<{
      type: string;
      status: 'True' | 'False' | 'Unknown';
      reason?: string;
      message?: string;
    }>;
  };
}

export class HelmChart extends KubeObject<KubeHelmChart> {
  static kind = 'HelmChart';
  static apiName = 'helmcharts';
  static apiVersion = 'clusteragent.tardigrade.runtime.io/v1alpha1';
  static isNamespaced = true;

  get chart(): string {
    const c = this.jsonData.spec.chart;
    return c.version ? `${c.name} ${c.version}` : c.name;
  }

  get targetNamespace(): string {
    return this.jsonData.spec.chart.targetNamespace ?? 'default';
  }

  get bootstrap(): boolean {
    return this.jsonData.spec.runtime?.bootstrap ?? false;
  }

  get readyCondition() {
    return this.jsonData.status?.conditions?.find(c => c.type === 'Ready');
  }

  get isReady(): boolean {
    return this.readyCondition?.status === 'True';
  }

  /** Name of the Job that runs the latest `helm install`/`upgrade` for this chart. */
  get installJobName(): string {
    return `helmchart-${this.getName()}-install`;
  }
}

export default HelmChart;

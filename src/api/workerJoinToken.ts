import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';

/**
 * WorkerJoinToken: clusteragent.tardigrade.runtime.io/v1alpha1, plural workerjointokens,
 * cluster-scoped - lives on the *tenant* cluster (the Runtime's own hosted apiserver), not
 * the management cluster. Minted by clusteragent (running as a pod in the management
 * cluster, but configured with credentials for the tenant apiserver) into a
 * `<name>-jointoken` Secret in the tenant's own kube-system namespace. See
 * internal/controller/clusteragent/workerjointoken_controller.go in tardigradeproj/heir.
 *
 * One-shot by design: ttl is immutable, and the token is never auto-renewed - minting a
 * fresh one for another batch of workers means creating a new WorkerJoinToken object.
 */
export interface KubeWorkerJoinToken extends KubeObjectInterface {
  spec: {
    ttl?: string;
  };
  status?: {
    conditions?: Array<{
      type: string;
      status: 'True' | 'False' | 'Unknown';
      reason?: string;
      message?: string;
    }>;
    tokenID?: string;
    expiresAt?: string;
    secretRef?: { name: string };
    secretChecksum?: string;
  };
}

export class WorkerJoinToken extends KubeObject<KubeWorkerJoinToken> {
  static kind = 'WorkerJoinToken';
  static apiName = 'workerjointokens';
  static apiVersion = 'clusteragent.tardigrade.runtime.io/v1alpha1';
  static isNamespaced = false;

  get ttl(): string | undefined {
    return this.jsonData.spec?.ttl;
  }

  get readyCondition() {
    return this.jsonData.status?.conditions?.find(c => c.type === 'Ready');
  }

  get isReady(): boolean {
    return this.readyCondition?.status === 'True';
  }

  get isExpired(): boolean {
    return this.readyCondition?.status === 'False' && this.readyCondition?.reason === 'Expired';
  }

  get expiresAt(): string | undefined {
    return this.jsonData.status?.expiresAt;
  }

  get secretName(): string | undefined {
    return this.jsonData.status?.secretRef?.name;
  }
}

export default WorkerJoinToken;

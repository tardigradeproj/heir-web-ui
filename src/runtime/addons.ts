/**
 * Metadata for Heir's two built-in add-ons (coredns, flannel).
 *
 * HANDOFF.md §5.2 says built-in chart versions "come from pkg/runtime/component/addons.go" -
 * that file only *references* them (`heir.Dependencies.CorednsChart` /
 * `heir.Dependencies.FlannelChart`); the actual values live in `.dependencies-version.yaml` at
 * the repo root. Flagging the correction here. Values below are current as of that file on
 * `main` - they're prefill-only (the Release select rewrites tags, not these), so a stale value
 * here is a cosmetic default, not a correctness bug.
 */
export interface BuiltinAddonInfo {
  name: 'coredns' | 'flannel';
  repo: string;
  version: string;
  targetNamespace: string;
  createNamespace: boolean;
  bootstrap: true;
}

export const BUILTIN_ADDONS: Record<'coredns' | 'flannel', BuiltinAddonInfo> = {
  coredns: {
    name: 'coredns',
    repo: 'https://coredns.github.io/helm',
    version: '1.48.2',
    targetNamespace: 'kube-system',
    createNamespace: false,
    bootstrap: true,
  },
  flannel: {
    name: 'flannel',
    repo: 'https://flannel-io.github.io/flannel/',
    version: 'v0.28.10',
    targetNamespace: 'kube-flannel',
    createNamespace: true,
    bootstrap: true,
  },
};

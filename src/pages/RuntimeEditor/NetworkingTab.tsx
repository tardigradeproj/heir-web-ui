import { Box, Checkbox, FormControlLabel, MenuItem, TextField, Typography } from '@mui/material';
import { KubeProxyMode } from '../../api/runtimeTypes';
import { ChipsInput } from '../../components/ChipsInput';
import { Field } from '../../components/Field';
import { KeyValueTable } from '../../components/KeyValueTable';
import { CRD_DEFAULTS, KUBE_PROXY_MODES, PULL_POLICIES } from '../../runtime/defaults';
import { tokens } from '../../theme';
import { TabProps } from './shared';

/** Wraps a mode-specific config block, dimming it (but keeping it editable) when inactive. */
function ModeBlock({ active, children }: { active: boolean; children: React.ReactNode }) {
  return <Box sx={{ opacity: active ? 1 : 0.45 }}>{children}</Box>;
}

export function NetworkingTab({ runtime, set }: TabProps) {
  const network = runtime.spec.cluster.network ?? {};
  const kp = network.kubeProxy ?? {};
  const mode: KubeProxyMode = kp.mode ?? 'iptables';

  function setKp(path: (string | number)[], value: any) {
    set(['spec', 'cluster', 'network', 'kubeProxy', ...path], value);
  }

  const iptables = kp.iptables ?? {};
  const ipvs = kp.ipvs ?? {};
  const nftables = kp.nftables ?? {};

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Networking
      </Typography>

      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        Cluster network
      </Typography>
      <Field label="Pod CIDR" path="spec.cluster.network.podCIDR">
        <TextField
          size="small"
          placeholder={CRD_DEFAULTS.cluster.network.podCIDR}
          value={network.podCIDR ?? ''}
          onChange={e =>
            set(['spec', 'cluster', 'network', 'podCIDR'], e.target.value || undefined)
          }
          sx={{ width: 220 }}
        />
      </Field>
      <Field label="Service CIDR" path="spec.cluster.network.serviceCIDR">
        <TextField
          size="small"
          placeholder={CRD_DEFAULTS.cluster.network.serviceCIDR}
          value={network.serviceCIDR ?? ''}
          onChange={e =>
            set(['spec', 'cluster', 'network', 'serviceCIDR'], e.target.value || undefined)
          }
          sx={{ width: 220 }}
        />
      </Field>
      <Field label="DNS domain" path="spec.cluster.network.dnsDomain">
        <TextField
          size="small"
          placeholder={CRD_DEFAULTS.cluster.network.dnsDomain}
          value={network.dnsDomain ?? ''}
          onChange={e =>
            set(['spec', 'cluster', 'network', 'dnsDomain'], e.target.value || undefined)
          }
          sx={{ width: 220 }}
        />
      </Field>

      <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
        kube-proxy
      </Typography>
      <FormControlLabel
        control={
          <Checkbox
            checked={kp.disabled ?? false}
            onChange={e => setKp(['disabled'], e.target.checked || undefined)}
          />
        }
        label="Disable kube-proxy"
      />
      <Typography variant="caption" sx={{ display: 'block', color: tokens.textMuted, mb: 2 }}>
        Turn on if your CNI replaces it (e.g. Cilium kube-proxy replacement).
      </Typography>

      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Field label="Registry" path="…kubeProxy.registrySettings.registry">
          <TextField
            size="small"
            placeholder={CRD_DEFAULTS.cluster.network.kubeProxy.registrySettings.registry}
            value={kp.registrySettings?.registry ?? ''}
            onChange={e => setKp(['registrySettings', 'registry'], e.target.value || undefined)}
            sx={{ width: 220 }}
          />
        </Field>
        <Field label="Image" path="…registrySettings.image">
          <TextField
            size="small"
            placeholder={CRD_DEFAULTS.cluster.network.kubeProxy.registrySettings.image}
            value={kp.registrySettings?.image ?? ''}
            onChange={e => setKp(['registrySettings', 'image'], e.target.value || undefined)}
            sx={{ width: 220 }}
          />
        </Field>
        <Field label="Pull policy" path="…registrySettings.pullPolicy">
          <TextField
            size="small"
            select
            value={kp.registrySettings?.pullPolicy ?? 'IfNotPresent'}
            onChange={e => setKp(['registrySettings', 'pullPolicy'], e.target.value)}
            sx={{ width: 160 }}
          >
            {PULL_POLICIES.map(p => (
              <MenuItem key={p} value={p}>
                {p}
              </MenuItem>
            ))}
          </TextField>
        </Field>
      </Box>

      <Field label="Mode" path="spec.cluster.network.kubeProxy.mode">
        <TextField
          size="small"
          select
          value={mode}
          onChange={e => setKp(['mode'], e.target.value as KubeProxyMode)}
          sx={{ width: 180 }}
        >
          {KUBE_PROXY_MODES.map(m => (
            <MenuItem key={m} value={m}>
              {m}
            </MenuItem>
          ))}
        </TextField>
      </Field>

      <Field label="Metrics bind address" path="spec.cluster.network.kubeProxy.metricsBindAddress">
        <TextField
          size="small"
          value={kp.metricsBindAddress ?? ''}
          onChange={e => setKp(['metricsBindAddress'], e.target.value || undefined)}
          sx={{ width: 220 }}
        />
      </Field>

      <Field label="Node port addresses" path="spec.cluster.network.kubeProxy.nodePortAddresses">
        <ChipsInput
          value={kp.nodePortAddresses}
          onChange={v => setKp(['nodePortAddresses'], v)}
          placeholder="CIDRs, e.g. 0.0.0.0/0"
        />
      </Field>

      <Field label="Extra args" path="spec.cluster.network.kubeProxy.extraArgs">
        <KeyValueTable value={kp.extraArgs} onChange={v => setKp(['extraArgs'], v)} />
      </Field>

      <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
        iptables
      </Typography>
      <ModeBlock active={mode === 'iptables'}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Field label="Masquerade bit" path="…iptables.masqueradeBit">
            <TextField
              size="small"
              type="number"
              value={iptables.masqueradeBit ?? ''}
              onChange={e =>
                setKp(
                  ['iptables', 'masqueradeBit'],
                  e.target.value === '' ? undefined : Number(e.target.value)
                )
              }
              sx={{ width: 140 }}
            />
          </Field>
          <Field label="Sync period" path="…iptables.syncPeriod">
            <TextField
              size="small"
              placeholder="30s"
              value={iptables.syncPeriod ?? ''}
              onChange={e => setKp(['iptables', 'syncPeriod'], e.target.value || undefined)}
              sx={{ width: 140 }}
            />
          </Field>
          <Field label="Min sync period" path="…iptables.minSyncPeriod">
            <TextField
              size="small"
              value={iptables.minSyncPeriod ?? ''}
              onChange={e => setKp(['iptables', 'minSyncPeriod'], e.target.value || undefined)}
              sx={{ width: 140 }}
            />
          </Field>
        </Box>
        <FormControlLabel
          control={
            <Checkbox
              checked={iptables.masqueradeAll ?? false}
              onChange={e => setKp(['iptables', 'masqueradeAll'], e.target.checked || undefined)}
            />
          }
          label="Masquerade all"
        />
        <FormControlLabel
          control={
            <Checkbox
              checked={iptables.localhostNodePorts ?? false}
              onChange={e => setKp(['iptables', 'localhostNodePorts'], e.target.checked)}
            />
          }
          label="Localhost node ports"
        />
      </ModeBlock>

      <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
        IPVS
      </Typography>
      <ModeBlock active={mode === 'ipvs'}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Field label="Scheduler" path="…ipvs.scheduler">
            <TextField
              size="small"
              value={ipvs.scheduler ?? ''}
              onChange={e => setKp(['ipvs', 'scheduler'], e.target.value || undefined)}
              sx={{ width: 160 }}
            />
          </Field>
          <Field label="Sync period" path="…ipvs.syncPeriod">
            <TextField
              size="small"
              value={ipvs.syncPeriod ?? ''}
              onChange={e => setKp(['ipvs', 'syncPeriod'], e.target.value || undefined)}
              sx={{ width: 140 }}
            />
          </Field>
          <Field label="Min sync period" path="…ipvs.minSyncPeriod">
            <TextField
              size="small"
              value={ipvs.minSyncPeriod ?? ''}
              onChange={e => setKp(['ipvs', 'minSyncPeriod'], e.target.value || undefined)}
              sx={{ width: 140 }}
            />
          </Field>
          <Field label="TCP timeout" path="…ipvs.tcpTimeout">
            <TextField
              size="small"
              value={ipvs.tcpTimeout ?? ''}
              onChange={e => setKp(['ipvs', 'tcpTimeout'], e.target.value || undefined)}
              sx={{ width: 140 }}
            />
          </Field>
          <Field label="TCP FIN timeout" path="…ipvs.tcpFinTimeout">
            <TextField
              size="small"
              value={ipvs.tcpFinTimeout ?? ''}
              onChange={e => setKp(['ipvs', 'tcpFinTimeout'], e.target.value || undefined)}
              sx={{ width: 140 }}
            />
          </Field>
          <Field label="UDP timeout" path="…ipvs.udpTimeout">
            <TextField
              size="small"
              value={ipvs.udpTimeout ?? ''}
              onChange={e => setKp(['ipvs', 'udpTimeout'], e.target.value || undefined)}
              sx={{ width: 140 }}
            />
          </Field>
        </Box>
        <Field label="Exclude CIDRs" path="…ipvs.excludeCIDRs">
          <ChipsInput
            value={ipvs.excludeCIDRs}
            onChange={v => setKp(['ipvs', 'excludeCIDRs'], v)}
          />
        </Field>
        <FormControlLabel
          control={
            <Checkbox
              checked={ipvs.strictARP ?? false}
              onChange={e => setKp(['ipvs', 'strictARP'], e.target.checked || undefined)}
            />
          }
          label="Strict ARP"
        />
      </ModeBlock>

      <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
        nftables
      </Typography>
      <ModeBlock active={mode === 'nft'}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Field label="Masquerade bit" path="…nftables.masqueradeBit">
            <TextField
              size="small"
              type="number"
              value={nftables.masqueradeBit ?? ''}
              onChange={e =>
                setKp(
                  ['nftables', 'masqueradeBit'],
                  e.target.value === '' ? undefined : Number(e.target.value)
                )
              }
              sx={{ width: 140 }}
            />
          </Field>
          <Field label="Sync period" path="…nftables.syncPeriod">
            <TextField
              size="small"
              value={nftables.syncPeriod ?? ''}
              onChange={e => setKp(['nftables', 'syncPeriod'], e.target.value || undefined)}
              sx={{ width: 140 }}
            />
          </Field>
          <Field label="Min sync period" path="…nftables.minSyncPeriod">
            <TextField
              size="small"
              value={nftables.minSyncPeriod ?? ''}
              onChange={e => setKp(['nftables', 'minSyncPeriod'], e.target.value || undefined)}
              sx={{ width: 140 }}
            />
          </Field>
        </Box>
        <FormControlLabel
          control={
            <Checkbox
              checked={nftables.masqueradeAll ?? false}
              onChange={e => setKp(['nftables', 'masqueradeAll'], e.target.checked || undefined)}
            />
          }
          label="Masquerade all"
        />
      </ModeBlock>

      {mode === 'userspace' && (
        <Typography variant="caption" sx={{ display: 'block', color: tokens.textMuted, mt: 1 }}>
          userspace mode has no additional configuration beyond the common fields above.
        </Typography>
      )}
    </Box>
  );
}

export default NetworkingTab;

import { Box, Button, IconButton, MenuItem, TextField, Typography } from '@mui/material';
import { AdditionalPort, K8sServiceType } from '../../api/runtimeTypes';
import { Field } from '../../components/Field';
import { Icon } from '../../components/Icon';
import { KeyValueTable } from '../../components/KeyValueTable';
import { CRD_DEFAULTS, PROTOCOLS, SERVICE_TYPES } from '../../runtime/defaults';
import { tokens } from '../../theme';
import { issueFor, TabProps } from './shared';

export function EndpointsTab({ runtime, set, issues }: TabProps) {
  const endpoint = runtime.spec.cluster.controlPlaneExternalEndpoint;
  const service = runtime.spec.controlPlane?.service ?? {};
  const ports = service.additionalPorts ?? [];

  function updatePort(i: number, patch: Partial<AdditionalPort>) {
    const next = ports.slice();
    next[i] = { ...next[i], ...patch };
    set(['spec', 'controlPlane', 'service', 'additionalPorts'], next);
  }

  function removePort(i: number) {
    const next = ports.slice();
    next.splice(i, 1);
    set(['spec', 'controlPlane', 'service', 'additionalPorts'], next.length ? next : undefined);
  }

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 1 }}>
        Endpoints &amp; service
      </Typography>
      <Typography variant="body2" sx={{ color: tokens.textMuted, mb: 2 }}>
        Addresses worker nodes dial. They are written into the admin kubeconfig and every join
        token, so they must be reachable from the nodes.
      </Typography>

      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        External endpoints
      </Typography>
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Field
          label="API server host *"
          path="spec.cluster.controlPlaneExternalEndpoint.apiServer.host"
          error={issueFor(issues, 'spec.cluster.controlPlaneExternalEndpoint.apiServer.host')}
        >
          <TextField
            size="small"
            value={endpoint.apiServer?.host ?? ''}
            onChange={e =>
              set(
                ['spec', 'cluster', 'controlPlaneExternalEndpoint', 'apiServer', 'host'],
                e.target.value
              )
            }
            sx={{ width: 260 }}
          />
        </Field>
        <Field
          label="Port *"
          path="…apiServer.port"
          error={issueFor(issues, 'spec.cluster.controlPlaneExternalEndpoint.apiServer.port')}
        >
          <TextField
            size="small"
            type="number"
            value={endpoint.apiServer?.port || ''}
            onChange={e =>
              set(
                ['spec', 'cluster', 'controlPlaneExternalEndpoint', 'apiServer', 'port'],
                Number(e.target.value)
              )
            }
            sx={{ width: 120 }}
          />
        </Field>
      </Box>
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Field
          label="Plane tunnel host *"
          path="spec.cluster.controlPlaneExternalEndpoint.planeTunnel.host"
          error={issueFor(issues, 'spec.cluster.controlPlaneExternalEndpoint.planeTunnel.host')}
        >
          <TextField
            size="small"
            value={endpoint.planeTunnel?.host ?? ''}
            onChange={e =>
              set(
                ['spec', 'cluster', 'controlPlaneExternalEndpoint', 'planeTunnel', 'host'],
                e.target.value
              )
            }
            sx={{ width: 260 }}
          />
        </Field>
        <Field
          label="Port *"
          path="…planeTunnel.port"
          error={issueFor(issues, 'spec.cluster.controlPlaneExternalEndpoint.planeTunnel.port')}
        >
          <TextField
            size="small"
            type="number"
            value={endpoint.planeTunnel?.port || ''}
            onChange={e =>
              set(
                ['spec', 'cluster', 'controlPlaneExternalEndpoint', 'planeTunnel', 'port'],
                Number(e.target.value)
              )
            }
            sx={{ width: 120 }}
          />
        </Field>
      </Box>
      <Typography variant="caption" sx={{ color: tokens.textMuted }}>
        Hostname or IP only: no scheme, no port suffix on the host.
      </Typography>

      <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
        Service
      </Typography>
      <Field label="Service type" path="spec.controlPlane.service.serviceType">
        <TextField
          size="small"
          select
          value={service.serviceType ?? CRD_DEFAULTS.controlPlane.service.serviceType}
          onChange={e =>
            set(
              ['spec', 'controlPlane', 'service', 'serviceType'],
              e.target.value as K8sServiceType
            )
          }
          sx={{ width: 220 }}
        >
          {SERVICE_TYPES.map(t => (
            <MenuItem key={t} value={t}>
              {t}
            </MenuItem>
          ))}
        </TextField>
      </Field>

      {service.serviceType !== 'ClusterIP' && (
        <Field
          label="API server node port"
          path="spec.controlPlane.service.apiServerNodePort"
          error={issueFor(issues, 'spec.controlPlane.service.apiServerNodePort')}
        >
          <TextField
            size="small"
            type="number"
            placeholder={String(CRD_DEFAULTS.controlPlane.service.apiServerNodePort)}
            value={service.apiServerNodePort ?? ''}
            onChange={e =>
              set(
                ['spec', 'controlPlane', 'service', 'apiServerNodePort'],
                e.target.value === '' ? undefined : Number(e.target.value)
              )
            }
            sx={{ width: 160 }}
          />
        </Field>
      )}

      <Field label="Additional ports" path="spec.controlPlane.service.additionalPorts">
        {ports.map((p, i) => (
          <Box key={i} sx={{ display: 'flex', gap: 1, mb: 1, alignItems: 'center' }}>
            <TextField
              size="small"
              label="Name"
              value={p.name}
              onChange={e => updatePort(i, { name: e.target.value })}
              sx={{ width: 140 }}
            />
            <TextField
              size="small"
              select
              label="Protocol"
              value={p.protocol ?? 'TCP'}
              onChange={e =>
                updatePort(i, { protocol: e.target.value as AdditionalPort['protocol'] })
              }
              sx={{ width: 110 }}
            >
              {PROTOCOLS.map(proto => (
                <MenuItem key={proto} value={proto}>
                  {proto}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              size="small"
              label="App protocol"
              value={p.appProtocol ?? ''}
              onChange={e => updatePort(i, { appProtocol: e.target.value || undefined })}
              sx={{ width: 130 }}
            />
            <TextField
              size="small"
              type="number"
              label="Port"
              value={p.port || ''}
              onChange={e => updatePort(i, { port: Number(e.target.value) })}
              sx={{ width: 100 }}
            />
            <TextField
              size="small"
              label="Target port"
              value={p.targetPort ?? ''}
              onChange={e => updatePort(i, { targetPort: e.target.value || undefined })}
              sx={{ width: 120 }}
            />
            <IconButton size="small" onClick={() => removePort(i)} aria-label="Remove port">
              <Icon icon="mdi:delete-outline" fontSize="small" />
            </IconButton>
          </Box>
        ))}
        <Button
          size="small"
          onClick={() =>
            set(
              ['spec', 'controlPlane', 'service', 'additionalPorts'],
              [...ports, { name: '', protocol: 'TCP', port: 0 }]
            )
          }
        >
          + Add port
        </Button>
      </Field>

      <Field label="Additional labels" path="spec.controlPlane.service.additionalMetadata.labels">
        <KeyValueTable
          value={service.additionalMetadata?.labels}
          onChange={labels =>
            set(['spec', 'controlPlane', 'service', 'additionalMetadata', 'labels'], labels)
          }
        />
      </Field>
      <Field
        label="Additional annotations"
        path="spec.controlPlane.service.additionalMetadata.annotations"
      >
        <KeyValueTable
          value={service.additionalMetadata?.annotations}
          onChange={annotations =>
            set(
              ['spec', 'controlPlane', 'service', 'additionalMetadata', 'annotations'],
              annotations
            )
          }
        />
      </Field>
    </Box>
  );
}

export default EndpointsTab;

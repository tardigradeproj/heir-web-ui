import { Box, MenuItem, TextField, Typography } from '@mui/material';
import { K8sServiceType } from '../../api/runtimeTypes';
import { Field } from '../../components/Field';
import { KeyValueTable } from '../../components/KeyValueTable';
import { CRD_DEFAULTS, SERVICE_TYPES } from '../../runtime/defaults';
import { tokens } from '../../theme';
import { DeploymentSpecFields } from './DeploymentSpecFields';
import { TabProps } from './shared';

export function PlaneTunnelTab({ runtime, set }: TabProps) {
  const tunnel = runtime.spec.controlPlane?.planeTunnel ?? {};
  const service = tunnel.service ?? {};

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Plane tunnel
      </Typography>

      <Field label="Server image" path="spec.controlPlane.planeTunnel.server.image">
        <TextField
          size="small"
          fullWidth
          placeholder={CRD_DEFAULTS.controlPlane.planeTunnel.server.image}
          value={tunnel.server?.image ?? ''}
          onChange={e =>
            set(
              ['spec', 'controlPlane', 'planeTunnel', 'server', 'image'],
              e.target.value || undefined
            )
          }
          sx={{ '& input': { fontFamily: tokens.fontMono } }}
        />
      </Field>

      <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
        Server deployment
      </Typography>
      <DeploymentSpecFields
        pathPrefix="spec.controlPlane.planeTunnel.server.deployment"
        value={tunnel.server?.deployment}
        onChange={v => set(['spec', 'controlPlane', 'planeTunnel', 'server', 'deployment'], v)}
      />

      <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
        Service
      </Typography>
      <Field label="Service type" path="spec.controlPlane.planeTunnel.service.serviceType">
        <TextField
          size="small"
          select
          value={service.serviceType ?? CRD_DEFAULTS.controlPlane.planeTunnel.service.serviceType}
          onChange={e =>
            set(
              ['spec', 'controlPlane', 'planeTunnel', 'service', 'serviceType'],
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
        <Field label="Node port" path="spec.controlPlane.planeTunnel.service.nodePort">
          <TextField
            size="small"
            type="number"
            placeholder={String(CRD_DEFAULTS.controlPlane.planeTunnel.service.nodePort)}
            value={service.nodePort ?? ''}
            onChange={e =>
              set(
                ['spec', 'controlPlane', 'planeTunnel', 'service', 'nodePort'],
                e.target.value === '' ? undefined : Number(e.target.value)
              )
            }
            sx={{ width: 160 }}
          />
        </Field>
      )}

      <Field
        label="Additional labels"
        path="spec.controlPlane.planeTunnel.service.additionalMetadata.labels"
      >
        <KeyValueTable
          value={service.additionalMetadata?.labels}
          onChange={labels =>
            set(
              ['spec', 'controlPlane', 'planeTunnel', 'service', 'additionalMetadata', 'labels'],
              labels
            )
          }
        />
      </Field>

      <Field
        label="Additional annotations"
        path="spec.controlPlane.planeTunnel.service.additionalMetadata.annotations"
      >
        <KeyValueTable
          value={service.additionalMetadata?.annotations}
          onChange={annotations =>
            set(
              [
                'spec',
                'controlPlane',
                'planeTunnel',
                'service',
                'additionalMetadata',
                'annotations',
              ],
              annotations
            )
          }
        />
      </Field>
    </Box>
  );
}

export default PlaneTunnelTab;

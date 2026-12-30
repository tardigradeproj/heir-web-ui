import { Box, TextField, Typography } from '@mui/material';
import { Field } from '../../components/Field';
import { KeyValueTable } from '../../components/KeyValueTable';
import { CRD_DEFAULTS } from '../../runtime/defaults';
import { tokens } from '../../theme';
import { TabProps } from './shared';

function isLatestTag(image: string | undefined): boolean {
  if (!image) return false;
  const tag = image.split(':').pop();
  return !image.includes(':') || tag === 'latest';
}

/** Basics tab (HANDOFF.md §5.2): metadata, control-plane/cluster-agent images, Release select. */
export function BasicsTab({ runtime, set }: TabProps) {
  const spec = runtime.spec;
  const heirImage = spec.controlPlane?.heir?.image;
  const clusterAgentImage = spec.controlPlane?.clusterAgent?.image;
  const tunnelImage = spec.controlPlane?.planeTunnel?.server?.image;

  function setRelease(tag: string) {
    const heirBase = (heirImage ?? CRD_DEFAULTS.controlPlane.heir.image).split(':')[0];
    const agentBase = (clusterAgentImage ?? CRD_DEFAULTS.controlPlane.clusterAgent.image).split(
      ':'
    )[0];
    const tunnelBase = (tunnelImage ?? CRD_DEFAULTS.controlPlane.planeTunnel.server.image).split(
      ':'
    )[0];
    set(['spec', 'controlPlane', 'heir', 'image'], `${heirBase}:${tag}`);
    set(['spec', 'controlPlane', 'clusterAgent', 'image'], `${agentBase}:${tag}`);
    set(['spec', 'controlPlane', 'planeTunnel', 'server', 'image'], `${tunnelBase}:${tag}`);
  }

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Basics
      </Typography>

      <Field label="Labels" path="metadata.labels">
        <KeyValueTable
          value={runtime.metadata?.labels}
          onChange={v => set(['metadata', 'labels'], v)}
        />
      </Field>

      <Field label="Annotations" path="metadata.annotations">
        <KeyValueTable
          value={runtime.metadata?.annotations}
          onChange={v => set(['metadata', 'annotations'], v)}
        />
      </Field>

      <Field
        label="Release"
        help="Rewrites the heir, clusterAgent and planeTunnel image tags together."
      >
        <TextField
          size="small"
          placeholder="e.g. v1.2.3"
          sx={{ width: 240 }}
          onBlur={e => {
            if (e.target.value) setRelease(e.target.value);
          }}
        />
      </Field>

      <Field
        label="Heir control plane image"
        path="spec.controlPlane.heir.image"
        help={
          isLatestTag(heirImage ?? CRD_DEFAULTS.controlPlane.heir.image)
            ? `Warning: ":latest" is not pinned to a release.`
            : undefined
        }
      >
        <TextField
          size="small"
          fullWidth
          placeholder={CRD_DEFAULTS.controlPlane.heir.image}
          value={heirImage ?? ''}
          onChange={e =>
            set(['spec', 'controlPlane', 'heir', 'image'], e.target.value || undefined)
          }
          sx={{ '& input': { fontFamily: tokens.fontMono } }}
        />
      </Field>

      <Field
        label="Cluster agent image"
        path="spec.controlPlane.clusterAgent.image"
        help={
          isLatestTag(clusterAgentImage ?? CRD_DEFAULTS.controlPlane.clusterAgent.image)
            ? `Warning: ":latest" is not pinned to a release.`
            : undefined
        }
      >
        <TextField
          size="small"
          fullWidth
          placeholder={CRD_DEFAULTS.controlPlane.clusterAgent.image}
          value={clusterAgentImage ?? ''}
          onChange={e =>
            set(['spec', 'controlPlane', 'clusterAgent', 'image'], e.target.value || undefined)
          }
          sx={{ '& input': { fontFamily: tokens.fontMono } }}
        />
      </Field>
    </Box>
  );
}

export default BasicsTab;

import { K8s } from '@kinvolk/headlamp-plugin/lib';
import { Loader } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { Alert, Box, Button, Typography } from '@mui/material';
import { useHistory } from 'react-router-dom';
import { HelmChart } from '../../api/helmChart';
import { editPath } from '../../routes';
import { tokens } from '../../theme';

const Job = K8s.ResourceClasses.Job;

function ReadyChip({ chart }: { chart: HelmChart }) {
  const cond = chart.readyCondition;
  const label = chart.isReady
    ? 'True'
    : cond?.status === 'False'
    ? 'False'
    : cond?.status ?? 'Unknown';
  const palette = chart.isReady
    ? tokens.state.active
    : cond?.status === 'False'
    ? tokens.state.error
    : tokens.state.updating;
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        bgcolor: palette.bg,
        color: palette.text,
        borderRadius: 999,
        px: 1.25,
        py: 0.25,
        fontSize: 13,
        fontWeight: 600,
        width: 'fit-content',
      }}
    >
      {label}
    </Box>
  );
}

export interface AddOnsProps {
  /** The tenant cluster's Cluster-Inventory context name - see api/tenantCluster.ts. */
  cluster: string | undefined;
  namespace: string;
  name: string;
}

/**
 * Add-ons tab on RuntimeDetail: HelmChart resources (installed by clusteragent from
 * spec.cluster.addons.helm.charts) plus the install Job's own status. Job logs are left to
 * Headlamp's own Job detail page (which already has a log viewer) rather than reimplementing
 * log streaming here.
 */
export function AddOns({ cluster, namespace, name }: AddOnsProps) {
  const history = useHistory();
  const [charts, error] = HelmChart.useList({ cluster });
  const [jobs] = Job.useList({ cluster });

  if (!cluster) {
    return (
      <Alert severity="info">
        This Runtime's tenant cluster hasn't been discovered by Headlamp's Cluster Inventory yet, so
        its add-ons can't be listed from here until that discovery completes.
      </Alert>
    );
  }
  if (error) {
    return <Alert severity="error">Could not load add-ons: {String(error)}</Alert>;
  }
  if (!charts) {
    return <Loader title="Loading add-ons" />;
  }

  function jobFor(chart: HelmChart) {
    return (jobs ?? []).find(j => j.getName() === chart.installJobName);
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 2 }}>
        <Typography variant="body2" sx={{ color: tokens.textMuted, flex: 1, minWidth: 0 }}>
          HelmChart resources in the tenant cluster, created by the cluster agent from{' '}
          <code>spec.cluster.addons</code>. Change them through Edit Config, not here: the agent
          reconciles the tenant objects back to the spec.
        </Typography>
        <Button
          variant="contained"
          sx={{ flexShrink: 0 }}
          onClick={() => history.push(editPath(namespace, name))}
        >
          Edit add-ons
        </Button>
      </Box>

      <Box sx={{ overflowX: 'auto' }}>
        <Box
          component="table"
          sx={{
            width: '100%',
            borderCollapse: 'collapse',
            '& th, & td': {
              borderBottom: `1px solid ${tokens.surfaceBorder}`,
              textAlign: 'left',
              padding: '8px 12px',
              fontSize: 14,
            },
            '& th': { color: tokens.textMuted, fontWeight: 600, fontSize: 12 },
          }}
        >
          <thead>
            <tr>
              <th>HelmChart</th>
              <th>Chart</th>
              <th>Target ns</th>
              <th>Bootstrap</th>
              <th>Ready</th>
              <th>Message</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {charts.map(chart => {
              const job = jobFor(chart);
              return (
                <tr key={chart.getName()}>
                  <td style={{ fontWeight: 600 }}>{chart.getName()}</td>
                  <td style={{ fontFamily: tokens.fontMono }}>{chart.chart}</td>
                  <td>{chart.targetNamespace}</td>
                  <td>{chart.bootstrap ? 'yes' : 'no'}</td>
                  <td>
                    <ReadyChip chart={chart} />
                  </td>
                  <td style={{ color: chart.isReady ? undefined : tokens.state.error.text }}>
                    {chart.readyCondition?.message ?? '—'}
                  </td>
                  <td>
                    {job && (
                      <Box
                        component="a"
                        onClick={() => history.push(job.getDetailsLink())}
                        sx={{
                          cursor: 'pointer',
                          color: tokens.link,
                          fontWeight: 500,
                          fontSize: 13,
                        }}
                      >
                        Job logs
                      </Box>
                    )}
                  </td>
                </tr>
              );
            })}
            {charts.length === 0 && (
              <tr>
                <td colSpan={7}>
                  <Typography variant="body2" sx={{ color: tokens.textMuted }}>
                    No add-ons configured.
                  </Typography>
                </td>
              </tr>
            )}
          </tbody>
        </Box>
      </Box>
    </Box>
  );
}

export default AddOns;

import { K8s } from '@kinvolk/headlamp-plugin/lib';
import * as ApiProxy from '@kinvolk/headlamp-plugin/lib/ApiProxy';
import {
  Loader,
  ObjectEventList,
  SectionBox,
  Tabs,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { Alert, Box, Button, IconButton, Menu, MenuItem, Typography } from '@mui/material';
import { useState } from 'react';
import { useHistory, useParams } from 'react-router-dom';
import { useKubernetesVersion } from '../../api/clusterVersion';
import { Runtime } from '../../api/runtime';
import { getRuntimeState } from '../../api/status';
import { useTenantClusterName } from '../../api/tenantCluster';
import { Breadcrumbs } from '../../components/Breadcrumbs';
import { Icon } from '../../components/Icon';
import { StatusBadge } from '../../components/StatusBadge';
import { useActionFeedback } from '../../components/useActionFeedback';
import { clustersListPath, createPath, editPath, editYamlPath } from '../../routes';
import { cloneDraft } from '../../runtime/model';
import { tokens } from '../../theme';
import { DeleteRuntimeDialog } from '../DeleteRuntimeDialog';
import { AddOns } from './AddOns';
import { Overview } from './Overview';
import { Registration } from './Registration';

const Node = K8s.ResourceClasses.Node;

function SummaryItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Box sx={{ minWidth: 160 }}>
      <Typography variant="caption" sx={{ display: 'block', color: tokens.textMuted }}>
        {label}
      </Typography>
      {/* color set explicitly, not inherited: this card's background (tokens.surface) is a
          hardcoded light color that doesn't follow Headlamp's dark theme, but text color left
          unset DOES follow it - under a dark Headlamp theme that pairs light theme-aware text
          with this always-light card, rendering near-invisible. Confirmed visually against a
          live cluster. The other components in this plugin mostly avoid this by setting
          tokens.text/tokens.textMuted explicitly already; this one didn't. */}
      <Typography variant="body2" sx={{ fontFamily: tokens.fontMono, color: tokens.text }}>
        {value}
      </Typography>
    </Box>
  );
}

/** Cluster detail (HANDOFF.md §5.4), route /heir/clusters/:namespace/:name. */
export function RuntimeDetail() {
  const { namespace, name } = useParams<{ namespace: string; name: string }>();
  const history = useHistory();
  const [runtime, error] = Runtime.useGet(name, namespace);
  const tenantCluster = useTenantClusterName(namespace, name);
  const kubernetesVersion = useKubernetesVersion(tenantCluster);
  const [nodes] = Node.useList({ cluster: tenantCluster });
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { notify, copyToClipboard, element: feedback } = useActionFeedback();

  if (error) {
    return (
      <SectionBox title="Cluster">
        <Alert severity="error">Could not load Runtime: {String(error)}</Alert>
      </SectionBox>
    );
  }
  if (!runtime) {
    return <Loader title="Loading cluster" />;
  }

  async function downloadKubeconfig() {
    const secret = await ApiProxy.request(
      `/api/v1/namespaces/${namespace}/secrets/${runtime!.kubeconfigSecretName}`
    );
    const value = secret?.data?.kubeconfig;
    if (!value) {
      notify('Kubeconfig not available yet - no secret found for this Runtime.', 'error');
      return;
    }
    const blob = new Blob([atob(value)], { type: 'text/yaml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name}-kubeconfig.yaml`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Downloaded ${name}-kubeconfig.yaml`);
  }

  async function copyKubeconfig() {
    const secret = await ApiProxy.request(
      `/api/v1/namespaces/${namespace}/secrets/${runtime!.kubeconfigSecretName}`
    );
    const value = secret?.data?.kubeconfig;
    if (!value) {
      notify('Kubeconfig not available yet - no secret found for this Runtime.', 'error');
      return;
    }
    await copyToClipboard(atob(value), 'Kubeconfig copied to clipboard.');
  }

  const endpoint = runtime.spec.cluster.controlPlaneExternalEndpoint;

  return (
    <SectionBox>
      <Breadcrumbs
        items={[
          { label: 'Heir', onClick: () => history.push(clustersListPath()) },
          { label: 'Clusters', onClick: () => history.push(clustersListPath()) },
          { label: name },
        ]}
      />
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 1 }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h5">{runtime.getName()}</Typography>
          <Box sx={{ mt: 0.5 }}>
            <StatusBadge info={getRuntimeState(runtime)} />
          </Box>
          <Typography variant="caption" sx={{ color: tokens.textMuted }}>
            {runtime.getNamespace()} · age {runtime.getAge()}
          </Typography>
        </Box>
        <Button
          startIcon={<Icon icon="mdi:download" fontSize="small" />}
          onClick={downloadKubeconfig}
        >
          Kubeconfig
        </Button>
        <Button
          startIcon={<Icon icon="mdi:content-copy" fontSize="small" />}
          onClick={copyKubeconfig}
        >
          Copy Kubeconfig
        </Button>
        <Button onClick={() => history.push(editPath(namespace, name))}>Edit Config</Button>
        <Button onClick={() => history.push(editYamlPath(namespace, name))}>Edit YAML</Button>
        <IconButton onClick={e => setMenuAnchor(e.currentTarget)} aria-label="More actions">
          <Icon icon="mdi:dots-vertical" />
        </IconButton>
        <Menu anchorEl={menuAnchor} open={!!menuAnchor} onClose={() => setMenuAnchor(null)}>
          <MenuItem
            onClick={() => history.push(createPath(), { draft: cloneDraft(runtime.jsonData) })}
          >
            Clone
          </MenuItem>
          <MenuItem
            sx={{ color: tokens.state.error.text }}
            onClick={() => {
              setMenuAnchor(null);
              setDeleting(true);
            }}
          >
            Delete
          </MenuItem>
        </Menu>
      </Box>

      <Box
        sx={{
          display: 'flex',
          gap: 4,
          flexWrap: 'wrap',
          p: 2,
          bgcolor: tokens.surface,
          borderRadius: 1,
          mb: 3,
        }}
      >
        <SummaryItem label="Kubernetes" value={kubernetesVersion ?? '—'} />
        <SummaryItem label="Heir image" value={runtime.heirImage ?? '—'} />
        <SummaryItem label="API endpoint" value={runtime.apiServerEndpoint ?? '—'} />
        <SummaryItem
          label="Plane tunnel"
          value={
            endpoint?.planeTunnel
              ? `${endpoint.planeTunnel.host}:${endpoint.planeTunnel.port}`
              : '—'
          }
        />
        <SummaryItem label="Storage" value={runtime.spec.cluster.storage?.type ?? 'kine'} />
        <SummaryItem
          label="Nodes"
          value={
            nodes
              ? `${nodes.length} · ${
                  nodes.filter(
                    n => n.status.conditions?.find(c => c.type === 'Ready')?.status === 'True'
                  ).length
                } Ready`
              : '—'
          }
        />
      </Box>

      <Tabs
        ariaLabel="Runtime detail sections"
        tabs={[
          // Headlamp's own TabPanel renders content with zero top padding, flush against the
          // tab underline (components/common/Tabs.js) - the extra Box here is the fix, not a
          // style choice per tab.
          {
            label: 'Overview',
            component: (
              <Box sx={{ pt: 2 }}>
                <Overview runtime={runtime} cluster={tenantCluster} />
              </Box>
            ),
          },
          {
            label: 'Registration',
            component: (
              <Box sx={{ pt: 2 }}>
                <Registration runtime={runtime} cluster={tenantCluster} />
              </Box>
            ),
          },
          {
            label: 'Add-ons',
            component: (
              <Box sx={{ pt: 2 }}>
                <AddOns cluster={tenantCluster} namespace={namespace} name={name} />
              </Box>
            ),
          },
          {
            label: 'Events',
            component: (
              <Box sx={{ pt: 2 }}>
                <ObjectEventList object={runtime} />
              </Box>
            ),
          },
        ]}
      />

      {deleting && (
        <DeleteRuntimeDialog
          runtime={runtime}
          onClose={() => setDeleting(false)}
          onDeleted={() => history.push(clustersListPath())}
        />
      )}
      {feedback}
    </SectionBox>
  );
}

export default RuntimeDetail;

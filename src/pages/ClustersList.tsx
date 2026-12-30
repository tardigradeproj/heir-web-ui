import * as ApiProxy from '@kinvolk/headlamp-plugin/lib/ApiProxy';
import { Loader, SectionBox } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  IconButton,
  Menu,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import { useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { useKubernetesVersion } from '../api/clusterVersion';
import { Runtime } from '../api/runtime';
import { getRuntimeState } from '../api/status';
import { useTenantClusterName } from '../api/tenantCluster';
import { Icon } from '../components/Icon';
import { StatusBadge } from '../components/StatusBadge';
import { useActionFeedback } from '../components/useActionFeedback';
import { createPath, createYamlPath, detailPath, editPath, editYamlPath } from '../routes';
import { cloneDraft } from '../runtime/model';
import { tokens } from '../theme';
import { BulkDeleteRuntimesDialog } from './BulkDeleteRuntimesDialog';
import { DeleteRuntimeDialog } from './DeleteRuntimeDialog';

function kubeconfigSecretPath(runtime: Runtime): string {
  return `/api/v1/namespaces/${runtime.getNamespace()}/secrets/${runtime.kubeconfigSecretName}`;
}

/** Kubernetes version cell: resolves the tenant cluster, then reads its apiserver's /version. */
function VersionCell({ runtime }: { runtime: Runtime }) {
  const cluster = useTenantClusterName(runtime.getNamespace()!, runtime.getName());
  const version = useKubernetesVersion(cluster);
  return <td style={{ fontFamily: tokens.fontMono }}>{version ?? '—'}</td>;
}

function RowMenu({
  runtime,
  onDelete,
  notify,
  copyToClipboard,
}: {
  runtime: Runtime;
  onDelete: () => void;
  notify: (message: string, severity?: 'success' | 'error') => void;
  copyToClipboard: (text: string, successMessage: string) => Promise<void>;
}) {
  const history = useHistory();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const ns = runtime.getNamespace();
  const name = runtime.getName();

  async function copyKubeconfig() {
    const secret = await ApiProxy.request(kubeconfigSecretPath(runtime));
    const value = secret?.data?.kubeconfig;
    if (!value) {
      notify('Kubeconfig not available yet - no secret found for this Runtime.', 'error');
      return;
    }
    await copyToClipboard(atob(value), 'Kubeconfig copied to clipboard.');
  }

  async function downloadKubeconfig() {
    const secret = await ApiProxy.request(kubeconfigSecretPath(runtime));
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

  return (
    <>
      <IconButton size="small" onClick={e => setAnchor(e.currentTarget)} aria-label="Row actions">
        <Icon icon="mdi:dots-vertical" fontSize="small" />
      </IconButton>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
        <MenuItem onClick={() => history.push(editPath(ns!, name))}>Edit Config</MenuItem>
        <MenuItem onClick={() => history.push(editYamlPath(ns!, name))}>Edit YAML</MenuItem>
        <MenuItem
          onClick={() => history.push(createPath(), { draft: cloneDraft(runtime.jsonData) })}
        >
          Clone
        </MenuItem>
        <MenuItem onClick={downloadKubeconfig}>Download KubeConfig</MenuItem>
        <MenuItem onClick={copyKubeconfig}>Copy KubeConfig to Clipboard</MenuItem>
        <MenuItem
          divider
          sx={{ display: 'none' }} // divider rendered via the next item's borderTop instead
        />
        <MenuItem
          sx={{ color: tokens.state.error.text, borderTop: `1px solid ${tokens.surfaceBorder}` }}
          onClick={() => {
            setAnchor(null);
            onDelete();
          }}
        >
          Delete
        </MenuItem>
      </Menu>
    </>
  );
}

/** Clusters list (HANDOFF.md §5.1), route /heir/clusters. */
export function ClustersList() {
  const history = useHistory();
  const [runtimes, error] = Runtime.useList();
  const [filter, setFilter] = useState('');
  const [namespaceFilter, setNamespaceFilter] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<Runtime | null>(null);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const { notify, copyToClipboard, element: feedback } = useActionFeedback();

  const namespaces = useMemo(
    () => Array.from(new Set((runtimes ?? []).map(r => r.getNamespace()!))).sort(),
    [runtimes]
  );

  const rows = useMemo(() => {
    return (runtimes ?? []).filter(r => {
      if (namespaceFilter && r.getNamespace() !== namespaceFilter) return false;
      if (filter && !r.getName().toLowerCase().includes(filter.toLowerCase())) return false;
      return true;
    });
  }, [runtimes, filter, namespaceFilter]);

  function rowKey(r: Runtime) {
    return `${r.getNamespace()}/${r.getName()}`;
  }

  function toggleSelected(key: string) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const selectedRuntimes = useMemo(
    () => rows.filter(r => selected.has(rowKey(r))),
    [rows, selected]
  );

  async function bulkDownloadKubeconfig() {
    let downloaded = 0;
    for (const runtime of selectedRuntimes) {
      try {
        const secret = await ApiProxy.request(kubeconfigSecretPath(runtime));
        const value = secret?.data?.kubeconfig;
        if (!value) continue;
        const blob = new Blob([atob(value)], { type: 'text/yaml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${runtime.getName()}-kubeconfig.yaml`;
        a.click();
        URL.revokeObjectURL(url);
        downloaded++;
      } catch {
        // Keep going - a missing secret for one Runtime shouldn't block the rest.
      }
    }
    if (downloaded === 0) {
      notify('No kubeconfigs were available to download.', 'error');
    } else if (downloaded < selectedRuntimes.length) {
      notify(`Downloaded ${downloaded} of ${selectedRuntimes.length} kubeconfigs.`, 'error');
    } else {
      notify(`Downloaded ${downloaded} kubeconfig${downloaded === 1 ? '' : 's'}.`);
    }
  }

  if (error) {
    return (
      <SectionBox title="Clusters">
        <Alert severity="error">Could not load Runtimes: {String(error)}</Alert>
      </SectionBox>
    );
  }
  if (!runtimes) {
    return <Loader title="Loading clusters" />;
  }

  return (
    <SectionBox
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="h6" sx={{ fontSize: 26, fontWeight: 600 }}>
            Clusters
          </Typography>
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              bgcolor: '#ECE8DF',
              color: tokens.textMuted,
              borderRadius: 999,
              px: 1.2,
              py: 0.25,
              fontSize: 13,
            }}
          >
            {runtimes.length}
          </Box>
          <Box sx={{ flex: 1 }} />
          <Button onClick={() => history.push(createYamlPath())}>Create from YAML</Button>
          <Button variant="contained" onClick={() => history.push(createPath())}>
            Create
          </Button>
        </Box>
      }
    >
      <Box sx={{ display: 'flex', gap: 2, mb: 2, alignItems: 'center' }}>
        {selected.size > 0 && (
          <>
            <Button
              size="small"
              startIcon={<Icon icon="mdi:download" fontSize="small" />}
              onClick={bulkDownloadKubeconfig}
            >
              Download KubeConfig ({selected.size})
            </Button>
            <Button size="small" color="error" onClick={() => setBulkDeleting(true)}>
              Delete ({selected.size})
            </Button>
          </>
        )}
        <Box sx={{ flex: 1 }} />
        <TextField
          size="small"
          placeholder="Filter by name"
          value={filter}
          onChange={e => setFilter(e.target.value)}
        />
        <TextField
          size="small"
          select
          value={namespaceFilter}
          onChange={e => setNamespaceFilter(e.target.value)}
          sx={{ width: 200 }}
          SelectProps={{ native: true }}
        >
          <option value="">All namespaces</option>
          {namespaces.map(ns => (
            <option key={ns} value={ns}>
              {ns}
            </option>
          ))}
        </TextField>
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
          }}
        >
          <thead>
            <tr>
              <th></th>
              <th>State</th>
              <th>Name</th>
              <th>Version</th>
              <th>API endpoint</th>
              <th>Exposure</th>
              <th>Age</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(runtime => {
              const key = rowKey(runtime);
              return (
                <tr key={key}>
                  <td>
                    <Checkbox
                      size="small"
                      checked={selected.has(key)}
                      onChange={() => toggleSelected(key)}
                    />
                  </td>
                  <td>
                    <StatusBadge info={getRuntimeState(runtime)} />
                  </td>
                  <td>
                    <Box
                      component="a"
                      onClick={() =>
                        history.push(detailPath(runtime.getNamespace()!, runtime.getName()))
                      }
                      sx={{ cursor: 'pointer', color: tokens.link, fontWeight: 600 }}
                    >
                      {runtime.getName()}
                    </Box>
                    <Typography
                      variant="caption"
                      sx={{ display: 'block', color: tokens.textMuted }}
                    >
                      {runtime.getNamespace()}
                    </Typography>
                  </td>
                  <VersionCell runtime={runtime} />
                  <td style={{ fontFamily: tokens.fontMono }}>
                    {runtime.apiServerEndpoint ?? '—'}
                  </td>
                  <td>{runtime.exposure ?? '—'}</td>
                  <td>{runtime.getAge()}</td>
                  <td>
                    <RowMenu
                      runtime={runtime}
                      onDelete={() => setDeleteTarget(runtime)}
                      notify={notify}
                      copyToClipboard={copyToClipboard}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Box>
      </Box>

      {deleteTarget && (
        <DeleteRuntimeDialog runtime={deleteTarget} onClose={() => setDeleteTarget(null)} />
      )}
      {bulkDeleting && (
        <BulkDeleteRuntimesDialog
          runtimes={selectedRuntimes}
          onClose={() => setBulkDeleting(false)}
          onDeleted={() => {
            notify(`Deleted ${selectedRuntimes.length} cluster(s).`);
            setSelected(new Set());
          }}
        />
      )}
      {feedback}
    </SectionBox>
  );
}

export default ClustersList;

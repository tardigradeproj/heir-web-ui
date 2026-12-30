import { Loader, SectionBox } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { Alert, Box, Button, TextField, Typography } from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { useHistory, useLocation, useParams } from 'react-router-dom';
import { upsertClusterProfileForRuntime } from '../../api/clusterProfileSync';
import { Runtime } from '../../api/runtime';
import { createRuntime, dryRunCreate, dryRunPatch, patchRuntime } from '../../api/runtimeApi';
import { RuntimeDraft } from '../../api/runtimeTypes';
import { Breadcrumbs } from '../../components/Breadcrumbs';
import { VerticalTabs } from '../../components/VerticalTabs';
import { clustersListPath, detailPath } from '../../routes';
import { emptyRuntimeSpec } from '../../runtime/defaults';
import { computeMergePatch, deepClone, setIn } from '../../runtime/model';
import { issuesByTab, validateName, validateRuntimeSpec } from '../../runtime/validation';
import { tokens } from '../../theme';
import { RuntimeYamlPanel } from '../RuntimeYamlEditor';
import { AddonsTab } from './AddonsTab';
import { BasicsTab } from './BasicsTab';
import { ComponentsTab } from './ComponentsTab';
import { ControlPlaneTab } from './ControlPlaneTab';
import { EndpointsTab } from './EndpointsTab';
import { NetworkingTab } from './NetworkingTab';
import { PlaneTunnelTab } from './PlaneTunnelTab';
import { StorageTab } from './StorageTab';

function makeEmptyRuntime(): RuntimeDraft {
  return {
    apiVersion: 'controlplane.tardigrade.runtime.io/v1alpha1',
    kind: 'Runtime',
    metadata: { name: '', namespace: 'default' },
    spec: emptyRuntimeSpec(),
  };
}

export interface RuntimeEditorProps {
  mode: 'create' | 'edit';
}

/**
 * The shared Create/Edit shell (HANDOFF.md §5.2): Name/Namespace header, vertical tabs, sticky
 * footer. "Edit as YAML" is an in-page view switch, not a route change - HANDOFF.md §0.3 says
 * the form and the YAML editor are two views of *one* in-memory object, and the only way to
 * guarantee that round-trip is lossless is to keep them inside the same component sharing the
 * same `runtime` state, rather than serializing across a page navigation.
 */
export function RuntimeEditor({ mode }: RuntimeEditorProps) {
  const params = useParams<{ namespace?: string; name?: string }>();
  const history = useHistory();
  // Carries a draft built elsewhere (the "Clone" action, or the standalone YAML page's "Back to
  // form") across this route change - picked up once, on the initial render only, so it isn't
  // clobbered by the fetch-driven effects below.
  const location = useLocation<{ draft?: RuntimeDraft } | undefined>();
  const [locationDraft] = useState(() => location.state?.draft);

  const [existing, getError] =
    mode === 'edit' ? Runtime.useGet(params.name!, params.namespace!) : [null, null];
  const [runtime, setRuntime] = useState<RuntimeDraft | null>(() =>
    locationDraft ? locationDraft : mode === 'create' ? makeEmptyRuntime() : null
  );
  const [original, setOriginal] = useState<RuntimeDraft | null>(null);
  const [view, setView] = useState<'form' | 'yaml'>('form');
  const [activeTab, setActiveTab] = useState('basics');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | undefined>();

  // Tracks the merge-patch base separately from `runtime` itself: even when a draft arrived via
  // location state, `original` must still come from the live fetch so Save diffs against the
  // server's current data, not a snapshot from before the user left for the YAML page.
  useEffect(() => {
    if (mode === 'edit' && existing && !original) {
      setOriginal(deepClone(existing.jsonData));
    }
  }, [existing, mode, original]);

  useEffect(() => {
    if (mode === 'edit' && existing && !runtime) {
      setRuntime(deepClone(existing.jsonData));
    }
  }, [existing, mode, runtime]);

  const issues = useMemo(() => (runtime ? validateRuntimeSpec(runtime.spec) : []), [runtime]);
  const nameError = runtime ? validateName(runtime.metadata?.name) : undefined;
  const tabErrorCounts = issuesByTab(issues);

  if (mode === 'edit' && getError) {
    return (
      <SectionBox title="Edit Runtime">
        <Alert severity="error">Could not load Runtime: {String(getError)}</Alert>
      </SectionBox>
    );
  }
  if (!runtime) {
    return <Loader title="Loading Runtime" />;
  }

  function set(path: (string | number)[], value: any) {
    setRuntime(prev => (prev ? setIn(prev, path, value) : prev));
  }

  async function handleSave() {
    if (issues.length > 0 || nameError) return;
    setSaving(true);
    setSaveError(undefined);
    try {
      if (mode === 'create') {
        await dryRunCreate(runtime);
        await createRuntime(runtime);
        // Fire-and-forget: this polls for the kubeconfig Secret the controller creates shortly
        // after the Runtime and can take several seconds, which shouldn't hold up navigation.
        void upsertClusterProfileForRuntime(runtime.metadata.namespace!, runtime.metadata.name);
      } else {
        const patch = computeMergePatch(original as any, runtime as any);
        await dryRunPatch(runtime.metadata.namespace!, runtime.metadata.name, patch);
        await patchRuntime(runtime.metadata.namespace!, runtime.metadata.name, patch);
      }
      history.push(detailPath(runtime.metadata.namespace!, runtime.metadata.name));
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  if (view === 'yaml') {
    return (
      <RuntimeYamlPanel
        mode={mode}
        runtime={runtime}
        original={original}
        onChangeRuntime={setRuntime}
        onBackToForm={() => setView('form')}
        onSaved={() => history.push(detailPath(runtime.metadata.namespace!, runtime.metadata.name))}
        onCancel={() => history.push(clustersListPath())}
      />
    );
  }

  const tabs = [
    {
      id: 'basics',
      label: 'Basics',
      content: <BasicsTab runtime={runtime} set={set} issues={issues} />,
    },
    {
      id: 'controlPlane',
      label: 'Control plane',
      content: <ControlPlaneTab runtime={runtime} set={set} issues={issues} />,
    },
    {
      id: 'endpoints',
      label: 'Endpoints & service',
      content: <EndpointsTab runtime={runtime} set={set} issues={issues} />,
    },
    {
      id: 'planeTunnel',
      label: 'Plane tunnel',
      content: <PlaneTunnelTab runtime={runtime} set={set} issues={issues} />,
    },
    {
      id: 'components',
      label: 'Components',
      content: <ComponentsTab runtime={runtime} set={set} issues={issues} />,
    },
    {
      id: 'networking',
      label: 'Networking',
      content: <NetworkingTab runtime={runtime} set={set} issues={issues} />,
    },
    {
      id: 'storage',
      label: 'Storage',
      content: <StorageTab runtime={runtime} set={set} issues={issues} />,
    },
    {
      id: 'addons',
      label: 'Add-ons',
      content: <AddonsTab runtime={runtime} set={set} issues={issues} />,
    },
  ].map(t => ({ ...t, hasError: !!tabErrorCounts[t.id as keyof typeof tabErrorCounts] }));

  return (
    <SectionBox>
      <Breadcrumbs
        items={[
          { label: 'Heir', onClick: () => history.push(clustersListPath()) },
          { label: 'Clusters', onClick: () => history.push(clustersListPath()) },
          ...(mode === 'edit'
            ? [
                {
                  label: runtime.metadata.name,
                  onClick: () =>
                    history.push(detailPath(runtime.metadata.namespace!, runtime.metadata.name)),
                },
                { label: 'Edit' },
              ]
            : [{ label: 'Create' }]),
        ]}
      />
      <Typography variant="h5" sx={{ mb: 2 }}>
        {mode === 'create' ? 'Create Cluster' : `Edit ${runtime.metadata.name}`}
      </Typography>
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Name *
          </Typography>
          <Typography
            variant="caption"
            sx={{ display: 'block', fontFamily: tokens.fontMono, color: tokens.textMuted }}
          >
            metadata.name
          </Typography>
          <TextField
            size="small"
            disabled={mode === 'edit'}
            value={runtime.metadata.name}
            error={!!nameError}
            helperText={nameError}
            onChange={e => set(['metadata', 'name'], e.target.value)}
            sx={{ width: 260 }}
          />
        </Box>
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Namespace
          </Typography>
          <Typography
            variant="caption"
            sx={{ display: 'block', fontFamily: tokens.fontMono, color: tokens.textMuted }}
          >
            metadata.namespace
          </Typography>
          <TextField
            size="small"
            disabled={mode === 'edit'}
            value={runtime.metadata.namespace ?? 'default'}
            onChange={e => set(['metadata', 'namespace'], e.target.value)}
            sx={{ width: 220 }}
          />
        </Box>
      </Box>
      <Typography variant="caption" sx={{ display: 'block', color: tokens.textMuted, mb: 2 }}>
        Fields you leave empty take the CRD default, shown as placeholder text.
      </Typography>

      <VerticalTabs tabs={tabs} value={activeTab} onChange={setActiveTab} />

      {saveError && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {saveError}
        </Alert>
      )}

      <Box
        sx={{
          position: 'sticky',
          bottom: 0,
          mt: 3,
          py: 2,
          display: 'flex',
          gap: 1,
          justifyContent: 'flex-end',
          bgcolor: tokens.pageBg,
          borderTop: `1px solid ${tokens.surfaceBorder}`,
        }}
      >
        <Button onClick={() => setView('yaml')}>Edit as YAML</Button>
        <Box sx={{ flex: 1 }} />
        <Button onClick={() => history.push(clustersListPath())}>Cancel</Button>
        <Button
          variant="contained"
          disabled={saving || issues.length > 0 || !!nameError}
          onClick={handleSave}
        >
          {saving ? 'Saving…' : mode === 'create' ? 'Create' : 'Save'}
        </Button>
      </Box>
    </SectionBox>
  );
}

export default RuntimeEditor;

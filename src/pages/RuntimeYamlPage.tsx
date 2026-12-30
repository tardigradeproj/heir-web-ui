import { Loader, SectionBox } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { Alert } from '@mui/material';
import { useEffect, useState } from 'react';
import { useHistory, useParams } from 'react-router-dom';
import { Runtime } from '../api/runtime';
import { RuntimeDraft } from '../api/runtimeTypes';
import { clustersListPath, createPath, detailPath, editPath } from '../routes';
import { emptyRuntimeSpec } from '../runtime/defaults';
import { deepClone } from '../runtime/model';
import { RuntimeYamlPanel } from './RuntimeYamlEditor';

export interface RuntimeYamlPageProps {
  mode: 'create' | 'edit';
}

/**
 * Standalone routes for the "Create from YAML" button (HANDOFF.md §5.1) and the "Edit YAML"
 * row/detail action - both open straight into the full-page YAML editor rather than the form.
 */
export function RuntimeYamlPage({ mode }: RuntimeYamlPageProps) {
  const params = useParams<{ namespace?: string; name?: string }>();
  const history = useHistory();
  const [existing, error] =
    mode === 'edit' ? Runtime.useGet(params.name!, params.namespace!) : [null, null];
  const [runtime, setRuntime] = useState<RuntimeDraft | null>(
    mode === 'create'
      ? {
          apiVersion: 'controlplane.tardigrade.runtime.io/v1alpha1',
          kind: 'Runtime',
          metadata: { name: '', namespace: 'default' },
          spec: emptyRuntimeSpec(),
        }
      : null
  );
  const [original, setOriginal] = useState<RuntimeDraft | null>(null);

  useEffect(() => {
    if (mode === 'edit' && existing && !runtime) {
      setRuntime(deepClone(existing.jsonData));
      setOriginal(deepClone(existing.jsonData));
    }
  }, [existing, mode, runtime]);

  if (mode === 'edit' && error) {
    return (
      <SectionBox title="Edit Runtime">
        <Alert severity="error">Could not load Runtime: {String(error)}</Alert>
      </SectionBox>
    );
  }
  if (!runtime) {
    return <Loader title="Loading Runtime" />;
  }

  return (
    <RuntimeYamlPanel
      mode={mode}
      runtime={runtime}
      original={original}
      onChangeRuntime={setRuntime}
      onBackToForm={draft =>
        history.push(
          mode === 'create' ? createPath() : editPath(draft.metadata.namespace!, draft.metadata.name),
          // Carries the in-memory draft across this route change so edits made only in the
          // YAML view aren't lost - RuntimeEditor picks this up via useLocation().state.
          { draft }
        )
      }
      onSaved={() => history.push(detailPath(runtime.metadata.namespace!, runtime.metadata.name))}
      onCancel={() => history.push(clustersListPath())}
    />
  );
}

export default RuntimeYamlPage;

import { K8s } from '@kinvolk/headlamp-plugin/lib';
import { Alert, Box, Button, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { Field } from '../../components/Field';
import { Segmented } from '../../components/Segmented';
import { tokens } from '../../theme';
import { issueFor, TabProps } from './shared';

type StorageMode = 'existing' | 'new' | 'none';

/** Storage tab (HANDOFF.md §5.2). Heir has no storage health signal - deliberately shown none. */
export function StorageTab({ runtime, set, issues }: TabProps) {
  const namespace = runtime.metadata?.namespace ?? 'default';
  const kine = runtime.spec.cluster.storage?.kine;
  const dataSourceRef = kine?.dataSourceRef;

  const [mode, setMode] = useState<StorageMode>(dataSourceRef ? 'existing' : 'none');
  const [newSecretName, setNewSecretName] = useState('');
  const [newDsn, setNewDsn] = useState('');
  const [createState, setCreateState] = useState<'idle' | 'creating' | 'done' | 'error'>('idle');
  const [createError, setCreateError] = useState<string | undefined>();

  function setDataSourceRef(ref: typeof dataSourceRef) {
    set(['spec', 'cluster', 'storage', 'kine', 'dataSourceRef'], ref);
  }

  async function createSecretAndReference() {
    setCreateState('creating');
    setCreateError(undefined);
    try {
      const Secret = K8s.ResourceClasses.Secret;
      await (Secret as any).apiEndpoint.post({
        apiVersion: 'v1',
        kind: 'Secret',
        metadata: { name: newSecretName, namespace },
        stringData: { dsn: newDsn },
      });
      setDataSourceRef({ name: newSecretName, key: 'dsn' });
      setCreateState('done');
      setMode('existing');
    } catch (err) {
      setCreateState('error');
      setCreateError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 1 }}>
        Storage
      </Typography>

      <Field
        label="Backend type"
        path="spec.cluster.storage.type"
        help="kine is the only backend the CRD accepts today."
      >
        <TextField size="small" value="kine" disabled sx={{ width: 160 }} />
      </Field>

      <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
        kine data source
      </Typography>
      <Typography variant="body2" sx={{ color: tokens.textMuted, mb: 2 }}>
        kine gives the API server an etcd-compatible interface over a SQL database. Heir only takes
        a reference to a Secret key holding the data-source URL.
      </Typography>

      <Segmented
        value={mode}
        onChange={m => {
          setMode(m);
          if (m === 'none') setDataSourceRef(undefined);
        }}
        options={[
          { value: 'existing', label: 'Existing Secret' },
          { value: 'new', label: 'New Secret' },
          { value: 'none', label: 'None (SQLite)' },
        ]}
      />

      {mode === 'existing' && (
        <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
          <Field
            label="Secret name"
            path="spec.cluster.storage.kine.dataSourceRef.name"
            error={issueFor(issues, 'spec.cluster.storage.kine.dataSourceRef')}
          >
            <TextField
              size="small"
              value={dataSourceRef?.name ?? ''}
              onChange={e =>
                setDataSourceRef({
                  ...dataSourceRef,
                  name: e.target.value,
                  key: dataSourceRef?.key ?? '',
                })
              }
              sx={{ width: 240 }}
            />
          </Field>
          <Field label="Key" path="…dataSourceRef.key">
            <TextField
              size="small"
              value={dataSourceRef?.key ?? ''}
              onChange={e =>
                setDataSourceRef({
                  name: dataSourceRef?.name ?? '',
                  ...dataSourceRef,
                  key: e.target.value,
                })
              }
              sx={{ width: 160 }}
            />
          </Field>
        </Box>
      )}

      {mode === 'new' && (
        <Box sx={{ mt: 2 }}>
          <Field label="New Secret name" path={`Secret ${namespace}/<name>`}>
            <TextField
              size="small"
              value={newSecretName}
              onChange={e => setNewSecretName(e.target.value)}
              sx={{ width: 240 }}
            />
          </Field>
          <Field label="Data source URL (DSN)" help="e.g. postgres://user:pass@host:5432/dbname">
            <TextField
              size="small"
              fullWidth
              value={newDsn}
              onChange={e => setNewDsn(e.target.value)}
              sx={{ '& input': { fontFamily: tokens.fontMono } }}
            />
          </Field>
          <Button
            variant="outlined"
            size="small"
            disabled={!newSecretName || !newDsn || createState === 'creating'}
            onClick={createSecretAndReference}
          >
            Create Secret &amp; reference
          </Button>
          {createState === 'error' && (
            <Alert severity="error" sx={{ mt: 1 }}>
              {createError}
            </Alert>
          )}
          {createState === 'done' && (
            <Alert severity="success" sx={{ mt: 1 }}>
              Secret created and referenced.
            </Alert>
          )}
        </Box>
      )}

      {mode === 'none' && (
        <Alert severity="warning" sx={{ mt: 2, bgcolor: tokens.warn.bg, color: tokens.warn.text }}>
          kine falls back to its default SQLite storage location. Not recommended beyond a
          single-replica control plane.
        </Alert>
      )}
    </Box>
  );
}

export default StorageTab;

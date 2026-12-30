import { Alert, List, ListItem, ListItemText, Typography } from '@mui/material';
import { useState } from 'react';
import { deleteClusterProfileForRuntime } from '../api/clusterProfileSync';
import { Runtime } from '../api/runtime';
import { deleteRuntime } from '../api/runtimeApi';
import { ConfirmNameDialog } from '../components/ConfirmNameDialog';

export interface BulkDeleteRuntimesDialogProps {
  runtimes: Runtime[];
  onClose: () => void;
  onDeleted?: () => void;
}

/** Bulk variant of DeleteRuntimeDialog (HANDOFF.md §5.5), for the Clusters list's selection toolbar. */
export function BulkDeleteRuntimesDialog({
  runtimes,
  onClose,
  onDeleted,
}: BulkDeleteRuntimesDialogProps) {
  const [error, setError] = useState<string | undefined>();
  const [deleting, setDeleting] = useState(false);

  const plural = runtimes.length === 1 ? 'cluster' : 'clusters';
  const confirmPhrase = `delete ${runtimes.length} ${plural}`;

  async function handleConfirm() {
    setDeleting(true);
    setError(undefined);
    const failures: string[] = [];
    for (const runtime of runtimes) {
      try {
        await deleteRuntime(runtime.getNamespace()!, runtime.getName());
        await deleteClusterProfileForRuntime(runtime.getNamespace()!, runtime.getName());
      } catch (err) {
        failures.push(`${runtime.getName()}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    setDeleting(false);
    if (failures.length > 0) {
      setError(failures.join('; '));
      return;
    }
    onDeleted?.();
    onClose();
  }

  return (
    <ConfirmNameDialog
      open
      name={confirmPhrase}
      title={`Delete ${runtimes.length} ${plural}`}
      confirmLabel={deleting ? 'Deleting…' : 'Delete'}
      onClose={onClose}
      onConfirm={handleConfirm}
    >
      <Typography variant="body2" sx={{ mb: 1 }}>
        Each deletes with <code>propagationPolicy: Foreground</code> - a Runtime stays until every
        garbage-collected dependent is gone. The kine database, its Secret, and worker software
        already installed on nodes are not removed.
      </Typography>
      <List dense>
        {runtimes.map(r => (
          <ListItem key={`${r.getNamespace()}/${r.getName()}`}>
            <ListItemText primary={r.getName()} secondary={r.getNamespace()} />
          </ListItem>
        ))}
      </List>
      {error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {error}
        </Alert>
      )}
    </ConfirmNameDialog>
  );
}

export default BulkDeleteRuntimesDialog;

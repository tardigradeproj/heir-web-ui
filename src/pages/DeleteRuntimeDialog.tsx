import { Alert, List, ListItem, ListItemText, Typography } from '@mui/material';
import { useState } from 'react';
import { deleteClusterProfileForRuntime } from '../api/clusterProfileSync';
import { Runtime } from '../api/runtime';
import { deleteRuntime } from '../api/runtimeApi';
import { ConfirmNameDialog } from '../components/ConfirmNameDialog';
import { tokens } from '../theme';

export interface DeleteRuntimeDialogProps {
  runtime: Runtime;
  onClose: () => void;
  onDeleted?: () => void;
}

/** Delete modal (HANDOFF.md §5.5). */
export function DeleteRuntimeDialog({ runtime, onClose, onDeleted }: DeleteRuntimeDialogProps) {
  const [error, setError] = useState<string | undefined>();
  const [deleting, setDeleting] = useState(false);

  async function handleConfirm() {
    setDeleting(true);
    setError(undefined);
    try {
      await deleteRuntime(runtime.getNamespace()!, runtime.getName());
      await deleteClusterProfileForRuntime(runtime.getNamespace()!, runtime.getName());
      onDeleted?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <ConfirmNameDialog
      open
      name={runtime.getName()}
      title="Delete Runtime"
      confirmLabel={deleting ? 'Deleting…' : 'Delete'}
      onClose={onClose}
      onConfirm={handleConfirm}
    >
      <Typography variant="body2" sx={{ mb: 1 }}>
        Deletes with <code>propagationPolicy: Foreground</code> - the Runtime stays until every
        garbage-collected dependent below is gone.
      </Typography>
      <List dense>
        <ListItem>
          <ListItemText
            primary="Garbage-collected"
            secondary={`Deployment/Service/Secret ${runtime.getName()}, Secret ${runtime.getName()}-kubeconfig, ${runtime.getName()}-cluster-agent, ${runtime.getName()}-tunnel and its Services`}
          />
        </ListItem>
        <ListItem>
          <ListItemText
            primary="Not removed"
            secondary="The kine database and its Secret stay, and so does the worker software already installed on nodes."
          />
        </ListItem>
      </List>
      <Alert severity="warning" sx={{ bgcolor: tokens.warn.bg, color: tokens.warn.text, mt: 1 }}>
        Recreating a Runtime with this same name issues a new CA - existing workers and kubeconfigs
        from the deleted Runtime will not trust it.
      </Alert>
      {error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {error}
        </Alert>
      )}
    </ConfirmNameDialog>
  );
}

export default DeleteRuntimeDialog;

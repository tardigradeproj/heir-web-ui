import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { tokens } from '../theme';

export interface ConfirmNameDialogProps {
  open: boolean;
  name: string;
  title: string;
  /** Rendered above the "type the name" input - the delete-impact explanation, warnings, etc. */
  children: React.ReactNode;
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: () => void;
}

/** A dialog that only enables its destructive action once the user retypes the resource's name. */
export function ConfirmNameDialog({
  open,
  name,
  title,
  children,
  confirmLabel = 'Delete',
  onClose,
  onConfirm,
}: ConfirmNameDialogProps) {
  const [typed, setTyped] = useState('');

  function handleClose() {
    setTyped('');
    onClose();
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        {children}
        <Typography variant="body2" sx={{ mt: 2, mb: 1 }}>
          Type <strong style={{ fontFamily: tokens.fontMono }}>{name}</strong> to confirm.
        </Typography>
        <TextField
          fullWidth
          size="small"
          value={typed}
          onChange={e => setTyped(e.target.value)}
          placeholder={name}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Cancel</Button>
        <Button
          color="error"
          variant="contained"
          disabled={typed !== name}
          onClick={() => {
            onConfirm();
            setTyped('');
          }}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default ConfirmNameDialog;

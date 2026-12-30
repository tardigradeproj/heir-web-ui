import { Box, Button, IconButton, MenuItem, TextField } from '@mui/material';
import { Toleration } from '../api/runtimeTypes';
import { TOLERATION_EFFECTS, TOLERATION_OPERATORS } from '../runtime/defaults';
import { Icon } from './Icon';

export interface TolerationsTableProps {
  value?: Toleration[];
  onChange: (value: Toleration[] | undefined) => void;
}

/** Editor for `[]corev1.Toleration` (control plane / plane tunnel Deployment tolerations). */
export function TolerationsTable({ value, onChange }: TolerationsTableProps) {
  const rows = value ?? [];

  function update(index: number, patch: Partial<Toleration>) {
    const next = rows.slice();
    next[index] = { ...next[index], ...patch };
    onChange(next);
  }

  function remove(index: number) {
    const next = rows.slice();
    next.splice(index, 1);
    onChange(next.length ? next : undefined);
  }

  return (
    <Box>
      {rows.map((t, i) => (
        <Box key={i} sx={{ display: 'flex', gap: 1, mb: 1, alignItems: 'center' }}>
          <TextField
            size="small"
            label="Key"
            value={t.key ?? ''}
            onChange={e => update(i, { key: e.target.value || undefined })}
            sx={{ flex: 1 }}
          />
          <TextField
            size="small"
            select
            label="Operator"
            value={t.operator ?? 'Equal'}
            onChange={e => update(i, { operator: e.target.value as Toleration['operator'] })}
            sx={{ width: 120 }}
          >
            {TOLERATION_OPERATORS.map(op => (
              <MenuItem key={op} value={op}>
                {op}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            size="small"
            label="Value"
            value={t.value ?? ''}
            disabled={t.operator === 'Exists'}
            onChange={e => update(i, { value: e.target.value || undefined })}
            sx={{ flex: 1 }}
          />
          <TextField
            size="small"
            select
            label="Effect"
            value={t.effect ?? ''}
            onChange={e =>
              update(i, { effect: (e.target.value || undefined) as Toleration['effect'] })
            }
            sx={{ width: 160 }}
          >
            <MenuItem value="">Any</MenuItem>
            {TOLERATION_EFFECTS.map(effect => (
              <MenuItem key={effect} value={effect}>
                {effect}
              </MenuItem>
            ))}
          </TextField>
          <IconButton size="small" aria-label="Remove" onClick={() => remove(i)}>
            <Icon icon="mdi:delete-outline" fontSize="small" />
          </IconButton>
        </Box>
      ))}
      <Button size="small" onClick={() => onChange([...rows, { operator: 'Equal' }])}>
        + Add toleration
      </Button>
    </Box>
  );
}

export default TolerationsTable;

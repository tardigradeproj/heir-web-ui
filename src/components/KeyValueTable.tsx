import { Box, Button, IconButton, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { tokens } from '../theme';
import { Icon } from './Icon';

export interface KeyValueTableProps {
  value?: Record<string, string>;
  onChange: (value: Record<string, string> | undefined) => void;
  keyLabel?: string;
  valueLabel?: string;
  addLabel?: string;
}

function toRows(value?: Record<string, string>): [string, string][] {
  return Object.entries(value ?? {});
}

function toRecord(rows: [string, string][]): Record<string, string> | undefined {
  const nonEmpty = rows.filter(([k]) => k !== '');
  return nonEmpty.length ? Object.fromEntries(nonEmpty) : undefined;
}

/**
 * Editor for a `map[string]string` field (extraArgs, labels, annotations, ...). Rows are local
 * state, not derived straight from `value` on every render: a freshly added row has an empty
 * key until the user types one, and exporting straight back through a key-based Record on every
 * keystroke would filter that blank-key row right back out before it could ever be typed into -
 * confirmed live, "+ Add" visibly did nothing. Blank-key rows are only ever dropped when
 * exporting to the caller via `onChange`, never from what's rendered.
 */
export function KeyValueTable({
  value,
  onChange,
  keyLabel = 'Key',
  valueLabel = 'Value',
  addLabel = 'Add',
}: KeyValueTableProps) {
  const [rows, setRows] = useState<[string, string][]>(() => toRows(value));

  useEffect(() => {
    // Resync only when `value` is a genuinely different external change (switching Runtimes,
    // a YAML-editor edit) - not an echo of this component's own last onChange, which would
    // otherwise wipe out an in-progress blank-key or duplicate-key row mid-edit.
    if (JSON.stringify(toRecord(rows) ?? {}) !== JSON.stringify(value ?? {})) {
      setRows(toRows(value));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  function update(next: [string, string][]) {
    setRows(next);
    onChange(toRecord(next));
  }

  function updateRow(index: number, key: string, val: string) {
    const next = rows.slice();
    next[index] = [key, val];
    update(next);
  }

  function remove(index: number) {
    const next = rows.slice();
    next.splice(index, 1);
    update(next);
  }

  return (
    <Box>
      {rows.map(([k, v], i) => (
        <Box key={i} sx={{ display: 'flex', gap: 1, mb: 1, alignItems: 'center' }}>
          <TextField
            size="small"
            placeholder={keyLabel}
            value={k}
            onChange={e => updateRow(i, e.target.value, v)}
            sx={{ fontFamily: tokens.fontMono, flex: 1 }}
            inputProps={{ style: { fontFamily: tokens.fontMono } }}
          />
          <TextField
            size="small"
            placeholder={valueLabel}
            value={v}
            onChange={e => updateRow(i, k, e.target.value)}
            sx={{ flex: 1 }}
            inputProps={{ style: { fontFamily: tokens.fontMono } }}
          />
          <IconButton size="small" aria-label="Remove" onClick={() => remove(i)}>
            <Icon icon="mdi:delete-outline" fontSize="small" />
          </IconButton>
        </Box>
      ))}
      <Button size="small" onClick={() => update([...rows, ['', '']])}>
        + {addLabel}
      </Button>
    </Box>
  );
}

export default KeyValueTable;

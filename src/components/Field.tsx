import { Box, Typography } from '@mui/material';
import { ReactNode } from 'react';
import { tokens } from '../theme';

export interface FieldProps {
  label: string;
  /** The field's spec path, e.g. "spec.cluster.network.podCIDR" - shown in small mono text. */
  path?: string;
  help?: ReactNode;
  error?: string;
  children: ReactNode;
}

/** Label + spec-path + input + error, laid out consistently across every Create/Edit tab. */
export function Field({ label, path, help, error, children }: FieldProps) {
  return (
    <Box sx={{ mb: 2.5 }}>
      <Typography variant="body2" sx={{ fontWeight: 600, color: tokens.text, mb: 0.25 }}>
        {label}
      </Typography>
      {path && (
        <Typography
          variant="caption"
          sx={{ display: 'block', fontFamily: tokens.fontMono, color: tokens.textMuted, mb: 0.75 }}
        >
          {path}
        </Typography>
      )}
      {children}
      {help && (
        <Typography variant="caption" sx={{ display: 'block', color: tokens.textMuted, mt: 0.5 }}>
          {help}
        </Typography>
      )}
      {error && (
        <Typography
          variant="caption"
          sx={{ display: 'block', color: tokens.state.error.text, mt: 0.5 }}
        >
          {error}
        </Typography>
      )}
    </Box>
  );
}

export default Field;

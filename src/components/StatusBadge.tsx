import { Box, Tooltip, Typography } from '@mui/material';
import { RuntimeStateInfo } from '../api/status';
import { tokens } from '../theme';

const PALETTE: Record<RuntimeStateInfo['state'], { bg: string; text: string; dot: string }> = {
  Active: tokens.state.active,
  Updating: tokens.state.updating,
  Provisioning: tokens.state.updating,
  Error: tokens.state.error,
  Deleting: tokens.state.muted,
};

export interface StatusBadgeProps {
  info: RuntimeStateInfo;
}

/** The state badge used in the Clusters list and Runtime detail header (HANDOFF.md §4). */
export function StatusBadge({ info }: StatusBadgeProps) {
  const colors = PALETTE[info.state];
  const badge = (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        bgcolor: colors.bg,
        color: colors.text,
        borderRadius: 999,
        px: 1.25,
        py: 0.25,
        fontSize: 13,
        fontWeight: 600,
        width: 'fit-content',
      }}
    >
      <Box
        component="span"
        sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: colors.dot, flexShrink: 0 }}
      />
      {info.state}
    </Box>
  );

  return (
    <Box>
      <Tooltip title={info.message ?? ''} disableHoverListener={!info.message}>
        {badge}
      </Tooltip>
      {info.reason && (
        <Typography variant="caption" sx={{ display: 'block', color: tokens.textMuted, mt: 0.25 }}>
          {info.reason}
        </Typography>
      )}
    </Box>
  );
}

export default StatusBadge;

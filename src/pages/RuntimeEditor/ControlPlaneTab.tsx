import { Box, Typography } from '@mui/material';
import { DeploymentSpecFields } from './DeploymentSpecFields';
import { TabProps } from './shared';

export function ControlPlaneTab({ runtime, set }: TabProps) {
  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Control plane
      </Typography>
      <DeploymentSpecFields
        pathPrefix="spec.controlPlane.deployment"
        value={runtime.spec.controlPlane?.deployment}
        onChange={v => set(['spec', 'controlPlane', 'deployment'], v)}
      />
    </Box>
  );
}

export default ControlPlaneTab;

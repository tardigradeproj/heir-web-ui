import { ClusterChooserProps, registerClusterChooser } from '@kinvolk/headlamp-plugin/lib';
import Button from '@mui/material/Button';
import { forwardRef } from 'react';
import { tokens } from '../theme';

/**
 * Relabels Headlamp's existing cluster-chooser button as "<cluster> · management" (HANDOFF.md
 * §1's "mgmt-maputo-01 · management" pill), rather than registering a parallel
 * cluster-selection mechanism of our own. The underlying click behavior (opening Headlamp's own
 * cluster picker) is unchanged - only the label changes, since Heir Console's "clusters" are
 * Runtime objects living *inside* whichever management cluster is selected, not alternate
 * values for this picker.
 */
const HeirClusterChooser = forwardRef<HTMLButtonElement, ClusterChooserProps>(
  ({ clickHandler, cluster }, ref) => (
    <Button
      ref={ref}
      onClick={clickHandler}
      color="inherit"
      sx={{ textTransform: 'none', fontFamily: tokens.fontSans }}
    >
      {cluster ? `${cluster} · management` : 'Select cluster'}
    </Button>
  )
);
HeirClusterChooser.displayName = 'HeirClusterChooser';

export function registerHeirClusterChooser() {
  registerClusterChooser(HeirClusterChooser);
}

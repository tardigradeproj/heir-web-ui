import { Box, Typography } from '@mui/material';
import { ChipsInput } from '../../components/ChipsInput';
import { Field } from '../../components/Field';
import { KeyValueTable } from '../../components/KeyValueTable';
import { YamlTextEditor } from '../../components/YamlTextEditor';
import { TabProps } from './shared';

export function ComponentsTab({ runtime, set }: TabProps) {
  const cluster = runtime.spec.cluster;

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Components
      </Typography>

      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        kube-apiserver
      </Typography>
      <Field label="SANs" path="spec.cluster.apiServer.sans">
        <ChipsInput
          value={cluster.apiServer?.sans}
          onChange={v => set(['spec', 'cluster', 'apiServer', 'sans'], v)}
          placeholder="e.g. 10.0.2.2, lb.example.com"
        />
      </Field>
      <Field label="Extra args" path="spec.cluster.apiServer.extraArgs">
        <KeyValueTable
          value={cluster.apiServer?.extraArgs}
          onChange={v => set(['spec', 'cluster', 'apiServer', 'extraArgs'], v)}
        />
      </Field>

      <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
        kube-controller-manager
      </Typography>
      <Field label="Extra args" path="spec.cluster.controllerManager.extraArgs">
        <KeyValueTable
          value={cluster.controllerManager?.extraArgs}
          onChange={v => set(['spec', 'cluster', 'controllerManager', 'extraArgs'], v)}
        />
      </Field>

      <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
        kube-scheduler
      </Typography>
      <Field label="Extra args" path="spec.cluster.scheduler.extraArgs">
        <KeyValueTable
          value={cluster.scheduler?.extraArgs}
          onChange={v => set(['spec', 'cluster', 'scheduler', 'extraArgs'], v)}
        />
      </Field>

      <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
        kubelet
      </Typography>
      <Field label="Extra args" path="spec.cluster.kubelet.extraArgs">
        <KeyValueTable
          value={cluster.kubelet?.extraArgs}
          onChange={v => set(['spec', 'cluster', 'kubelet', 'extraArgs'], v)}
        />
      </Field>
      <Field
        label="Config patches"
        path="spec.cluster.kubelet.configPatches"
        help="A partial KubeletConfiguration document, strategically merged onto the defaults."
      >
        <YamlTextEditor
          value={cluster.kubelet?.configPatches}
          onChange={v => set(['spec', 'cluster', 'kubelet', 'configPatches'], v)}
        />
      </Field>
    </Box>
  );
}

export default ComponentsTab;

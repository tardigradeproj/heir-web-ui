import { TextField } from '@mui/material';
import * as yaml from 'js-yaml';
import { DeploymentSpec } from '../../api/runtimeTypes';
import { Field } from '../../components/Field';
import { KeyValueTable } from '../../components/KeyValueTable';
import { TolerationsTable } from '../../components/TolerationsTable';
import { YamlTextEditor } from '../../components/YamlTextEditor';

export interface DeploymentSpecFieldsProps {
  value: DeploymentSpec | undefined;
  onChange: (value: DeploymentSpec | undefined) => void;
  /** e.g. "spec.controlPlane.deployment" or "spec.controlPlane.planeTunnel.server.deployment". */
  pathPrefix: string;
}

/**
 * The DeploymentSpec component (HANDOFF.md §5.2): replicas, serviceAccountName,
 * runtimeClassName, resources, tolerations, affinity. Shared verbatim between the Control plane
 * tab and the Plane tunnel tab, per HANDOFF.md's explicit "the same DeploymentSpec component as
 * Control plane" instruction - not reimplemented twice.
 */
export function DeploymentSpecFields({ value, onChange, pathPrefix }: DeploymentSpecFieldsProps) {
  const v = value ?? {};

  function set<K extends keyof DeploymentSpec>(key: K, next: DeploymentSpec[K]) {
    onChange({ ...v, [key]: next });
  }

  return (
    <>
      <Field label="Replicas" path={`${pathPrefix}.replicas`}>
        <TextField
          size="small"
          type="number"
          placeholder="1"
          value={v.replicas ?? ''}
          onChange={e =>
            set('replicas', e.target.value === '' ? undefined : Number(e.target.value))
          }
          sx={{ width: 140 }}
          inputProps={{ min: 1 }}
        />
      </Field>

      <Field label="Service account name" path={`${pathPrefix}.serviceAccountName`}>
        <TextField
          size="small"
          placeholder="default"
          value={v.serviceAccountName ?? ''}
          onChange={e => set('serviceAccountName', e.target.value || undefined)}
          sx={{ width: 240 }}
        />
      </Field>

      <Field label="Runtime class name" path={`${pathPrefix}.runtimeClassName`}>
        <TextField
          size="small"
          value={v.runtimeClassName ?? ''}
          onChange={e => set('runtimeClassName', e.target.value || undefined)}
          sx={{ width: 240 }}
        />
      </Field>

      <Field label="Resource requests" path={`${pathPrefix}.resources.requests`}>
        <KeyValueTable
          value={v.resources?.requests}
          onChange={requests => set('resources', { ...v.resources, requests })}
          keyLabel="cpu / memory"
          valueLabel="e.g. 500m / 256Mi"
        />
      </Field>

      <Field label="Resource limits" path={`${pathPrefix}.resources.limits`}>
        <KeyValueTable
          value={v.resources?.limits}
          onChange={limits => set('resources', { ...v.resources, limits })}
          keyLabel="cpu / memory"
          valueLabel="e.g. 1 / 512Mi"
        />
      </Field>

      <Field label="Tolerations" path={`${pathPrefix}.tolerations`}>
        <TolerationsTable
          value={v.tolerations}
          onChange={tolerations => set('tolerations', tolerations)}
        />
      </Field>

      <Field label="Affinity" path={`${pathPrefix}.affinity`} help="corev1.Affinity, as YAML.">
        <YamlTextEditor
          value={v.affinity ? yaml.dump(v.affinity) : undefined}
          onChange={text => {
            if (!text) {
              set('affinity', undefined);
              return;
            }
            // Invalid/incomplete YAML is the normal mid-typing state, not an error to surface
            // here - YamlTextEditor already shows its own parse-error caption. Leave the model
            // (and therefore this field's `value` prop above) at its last good parse instead of
            // throwing out of this onChange.
            try {
              set('affinity', yaml.load(text) as any);
            } catch {
              // ignore - keep last good value until the text parses again
            }
          }}
          placeholder={'nodeAffinity:\n  requiredDuringSchedulingIgnoredDuringExecution: ...'}
        />
      </Field>

      <Field label="Additional labels" path={`${pathPrefix}.additionalMetadata.labels`}>
        <KeyValueTable
          value={v.additionalMetadata?.labels}
          onChange={labels => set('additionalMetadata', { ...v.additionalMetadata, labels })}
        />
      </Field>

      <Field label="Additional annotations" path={`${pathPrefix}.additionalMetadata.annotations`}>
        <KeyValueTable
          value={v.additionalMetadata?.annotations}
          onChange={annotations =>
            set('additionalMetadata', { ...v.additionalMetadata, annotations })
          }
        />
      </Field>
    </>
  );
}

export default DeploymentSpecFields;

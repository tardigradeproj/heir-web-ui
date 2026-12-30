import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import { AddonChartSpec } from '../../api/runtimeTypes';
import { Field } from '../../components/Field';
import { Icon } from '../../components/Icon';
import { YamlTextEditor } from '../../components/YamlTextEditor';
import { BUILTIN_ADDONS } from '../../runtime/addons';
import { CRD_DEFAULTS, HELM_VERSIONS } from '../../runtime/defaults';
import { tokens } from '../../theme';
import { TabProps } from './shared';

function findChart(charts: AddonChartSpec[], name: string): AddonChartSpec | undefined {
  return charts.find(c => c.name === name);
}

function BuiltinAddonRow({
  name,
  charts,
  setCharts,
}: {
  name: 'coredns' | 'flannel';
  charts: AddonChartSpec[];
  setCharts: (next: AddonChartSpec[]) => void;
}) {
  const info = BUILTIN_ADDONS[name];
  const entry = findChart(charts, name);
  const enabled = entry?.enabled !== false;

  function upsert(patch: Partial<AddonChartSpec>) {
    const others = charts.filter(c => c.name !== name);
    const next = { name, ...entry, ...patch };
    // An untouched built-in (enabled, no override) doesn't need an entry in charts[] at all -
    // ConsolidateAddons already applies the built-in default when nothing is declared.
    if (next.enabled !== false && !next.override) {
      setCharts(others);
    } else {
      setCharts([...others, next]);
    }
  }

  return (
    <Box sx={{ mb: 3, p: 2, border: `1px solid ${tokens.surfaceBorder}`, borderRadius: 1 }}>
      <Typography variant="subtitle2">
        {name} <span style={{ color: tokens.textMuted, fontWeight: 400 }}>built-in</span>
      </Typography>
      <Typography variant="caption" sx={{ color: tokens.textMuted, fontFamily: tokens.fontMono }}>
        {info.repo} · {info.version} · ns {info.targetNamespace}
      </Typography>

      <FormControlLabel
        sx={{ display: 'block', mt: 1 }}
        control={
          <Checkbox
            checked={enabled}
            onChange={e => upsert({ enabled: e.target.checked ? undefined : false })}
          />
        }
        label={`Enabled (charts[name=${name}].enabled)`}
      />
      {name === 'flannel' && !enabled && (
        <Alert severity="warning" sx={{ bgcolor: tokens.warn.bg, color: tokens.warn.text, mb: 1 }}>
          Disabling flannel with no CNI installed in its place will leave the cluster without pod
          networking.
        </Alert>
      )}

      <Field
        label="Override values"
        path={`charts[name=${name}].override.values.content`}
        help="Replaces the built-in's default Helm values - YAML."
      >
        <YamlTextEditor
          value={entry?.override?.values?.content}
          onChange={content => upsert({ override: content ? { values: { content } } : undefined })}
        />
      </Field>
    </Box>
  );
}

function CustomChartRow({
  chart,
  onChange,
  onRemove,
}: {
  chart: AddonChartSpec;
  onChange: (next: AddonChartSpec) => void;
  onRemove: () => void;
}) {
  const install = chart.install ?? { chart: { name: '', repo: '' } };

  function setInstall(patch: Partial<typeof install>) {
    onChange({ ...chart, install: { ...install, ...patch } });
  }

  return (
    <Box sx={{ mb: 3, p: 2, border: `1px solid ${tokens.surfaceBorder}`, borderRadius: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
        <TextField
          size="small"
          label="Addon name"
          value={chart.name}
          onChange={e => onChange({ ...chart, name: e.target.value })}
          sx={{ width: 200, mb: 1 }}
        />
        <IconButton size="small" onClick={onRemove} aria-label="Remove addon">
          <Icon icon="mdi:delete-outline" fontSize="small" />
        </IconButton>
      </Box>

      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Field label="Chart name" path="install.chart.name">
          <TextField
            size="small"
            value={install.chart.name}
            onChange={e => setInstall({ chart: { ...install.chart, name: e.target.value } })}
            sx={{ width: 180 }}
          />
        </Field>
        <Field label="Repo" path="install.chart.repo">
          <TextField
            size="small"
            value={install.chart.repo}
            onChange={e => setInstall({ chart: { ...install.chart, repo: e.target.value } })}
            sx={{ width: 260 }}
          />
        </Field>
        <Field label="Version" path="install.chart.version">
          <TextField
            size="small"
            value={install.chart.version ?? ''}
            onChange={e =>
              setInstall({ chart: { ...install.chart, version: e.target.value || undefined } })
            }
            sx={{ width: 140 }}
          />
        </Field>
        <Field label="Target namespace" path="install.chart.targetNamespace">
          <TextField
            size="small"
            placeholder="default"
            value={install.chart.targetNamespace ?? ''}
            onChange={e =>
              setInstall({
                chart: { ...install.chart, targetNamespace: e.target.value || undefined },
              })
            }
            sx={{ width: 180 }}
          />
        </Field>
        <FormControlLabel
          control={
            <Checkbox
              checked={install.chart.createNamespace ?? false}
              onChange={e =>
                setInstall({
                  chart: { ...install.chart, createNamespace: e.target.checked || undefined },
                })
              }
            />
          }
          label="Create namespace"
        />
      </Box>

      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 1 }}>
        <Field label="Helm version" path="install.helm.version">
          <TextField
            size="small"
            select
            value={install.helm?.version ?? 'v3'}
            onChange={e =>
              setInstall({ helm: { ...install.helm, version: e.target.value as any } })
            }
            sx={{ width: 100 }}
          >
            {HELM_VERSIONS.map(v => (
              <MenuItem key={v} value={v}>
                {v}
              </MenuItem>
            ))}
          </TextField>
        </Field>
        <Field label="Timeout" path="install.helm.timeout">
          <TextField
            size="small"
            placeholder="300s"
            value={install.helm?.timeout ?? ''}
            onChange={e =>
              setInstall({ helm: { ...install.helm, timeout: e.target.value || undefined } })
            }
            sx={{ width: 120 }}
          />
        </Field>
        <Field label="Back-off limit" path="install.helm.backOffLimit">
          <TextField
            size="small"
            type="number"
            placeholder="10"
            value={install.helm?.backOffLimit ?? ''}
            onChange={e =>
              setInstall({
                helm: {
                  ...install.helm,
                  backOffLimit: e.target.value === '' ? undefined : Number(e.target.value),
                },
              })
            }
            sx={{ width: 140 }}
          />
        </Field>
        <FormControlLabel
          control={
            <Checkbox
              checked={install.helm?.atomic ?? false}
              onChange={e =>
                setInstall({ helm: { ...install.helm, atomic: e.target.checked || undefined } })
              }
            />
          }
          label="Atomic"
        />
        <FormControlLabel
          control={
            <Checkbox
              checked={install.helm?.insecureSkipTLSVerify ?? false}
              onChange={e =>
                setInstall({
                  helm: { ...install.helm, insecureSkipTLSVerify: e.target.checked || undefined },
                })
              }
            />
          }
          label="Insecure skip TLS verify"
        />
        <FormControlLabel
          control={
            <Checkbox
              checked={install.runtime?.bootstrap ?? false}
              onChange={e =>
                setInstall({
                  runtime: { ...install.runtime, bootstrap: e.target.checked || undefined },
                })
              }
            />
          }
          label="Bootstrap (installs before regular charts)"
        />
      </Box>

      <Field label="Runtime image" path="install.runtime.image">
        <TextField
          size="small"
          placeholder={CRD_DEFAULTS.cluster.addons.helm.runtime.image}
          value={install.runtime?.image ?? ''}
          onChange={e =>
            setInstall({ runtime: { ...install.runtime, image: e.target.value || undefined } })
          }
          sx={{ width: 320, '& input': { fontFamily: tokens.fontMono } }}
        />
      </Field>

      <Field
        label="Values (set)"
        path="install.values.set"
        help="key=value pairs, one per field pair below is not shown - edit as YAML content instead."
      >
        <YamlTextEditor
          value={install.values?.content}
          onChange={content => setInstall({ values: { ...install.values, content } })}
          placeholder="replicaCount: 1"
        />
      </Field>
    </Box>
  );
}

export function AddonsTab({ runtime, set, issues }: TabProps) {
  const helm = runtime.spec.cluster.addons?.helm ?? {};
  const charts = helm.charts ?? [];
  const customCharts = charts.filter(c => c.name !== 'coredns' && c.name !== 'flannel');

  function setCharts(next: AddonChartSpec[]) {
    set(['spec', 'cluster', 'addons', 'helm', 'charts'], next.length ? next : undefined);
  }

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 1 }}>
        Add-ons
      </Typography>
      <Typography variant="body2" sx={{ color: tokens.textMuted, mb: 2 }}>
        Every add-on installs through a Helm Job that the cluster agent runs in the tenant cluster.
      </Typography>

      <Field label="Helm job runtime image" path="spec.cluster.addons.helm.runtime.image">
        <TextField
          size="small"
          placeholder={CRD_DEFAULTS.cluster.addons.helm.runtime.image}
          value={helm.runtime?.image ?? ''}
          onChange={e =>
            set(
              ['spec', 'cluster', 'addons', 'helm', 'runtime', 'image'],
              e.target.value || undefined
            )
          }
          sx={{ width: 340, '& input': { fontFamily: tokens.fontMono } }}
        />
      </Field>

      <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
        Built-in add-ons
      </Typography>
      <Typography variant="caption" sx={{ display: 'block', color: tokens.textMuted, mb: 1 }}>
        Shipped with Heir and marked bootstrap, so they install before regular charts.
      </Typography>
      <BuiltinAddonRow name="coredns" charts={charts} setCharts={setCharts} />
      <BuiltinAddonRow name="flannel" charts={charts} setCharts={setCharts} />

      <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
        Custom add-ons
      </Typography>
      {customCharts.map((chart, i) => (
        <CustomChartRow
          key={i}
          chart={chart}
          onChange={next => {
            const all = charts.filter(c => c.name !== 'coredns' && c.name !== 'flannel');
            all[i] = next;
            setCharts([
              ...charts.filter(c => c.name === 'coredns' || c.name === 'flannel'),
              ...all,
            ]);
          }}
          onRemove={() => {
            const all = customCharts.slice();
            all.splice(i, 1);
            setCharts([
              ...charts.filter(c => c.name === 'coredns' || c.name === 'flannel'),
              ...all,
            ]);
          }}
        />
      ))}
      <Button
        size="small"
        onClick={() =>
          setCharts([...charts, { name: '', install: { chart: { name: '', repo: '' } } }])
        }
      >
        + Add custom add-on
      </Button>
      {issues.some(i => i.tab === 'addons') && (
        <Typography
          variant="caption"
          sx={{ display: 'block', color: tokens.state.error.text, mt: 1 }}
        >
          Every addon needs a name, and custom addons need a chart name and repo.
        </Typography>
      )}
    </Box>
  );
}

export default AddonsTab;

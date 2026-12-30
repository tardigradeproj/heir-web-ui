import { SectionBox } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { Alert, Box, Button, Chip, FormControlLabel, Switch, Typography } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { createRuntime, dryRunCreate, dryRunPatch, patchRuntime } from '../api/runtimeApi';
import { RuntimeDraft } from '../api/runtimeTypes';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { clustersListPath, detailPath } from '../routes';
import { diffLines, foldUnchanged } from '../runtime/diff';
import { computeMergePatch } from '../runtime/model';
import { parseRuntimeYaml, stringifyRuntime, YamlParseError } from '../runtime/yaml';
import { tokens } from '../theme';

export interface RuntimeYamlPanelProps {
  mode: 'create' | 'edit';
  runtime: RuntimeDraft;
  original: RuntimeDraft | null;
  onChangeRuntime: (runtime: RuntimeDraft) => void;
  /**
   * Receives the freshly-parsed draft directly, rather than leaving the caller to read it back
   * off whatever state `onChangeRuntime` lands in - `onChangeRuntime` triggers a React state
   * update that hasn't committed yet by the time this fires in the same event handler, so a
   * caller reading its own `runtime` state here would still see the pre-edit value.
   */
  onBackToForm: (runtime: RuntimeDraft) => void;
  onSaved: () => void;
  onCancel: () => void;
}

type Validity = 'checking' | 'valid' | 'invalid' | 'parse-error';

/**
 * The full-page YAML editor (HANDOFF.md §5.3), rendered as a view switch inside RuntimeEditor
 * rather than its own route - see the comment on RuntimeEditor for why.
 *
 * Simplification worth flagging: HANDOFF.md asks to "validate against the CRD's OpenAPI schema
 * client-side, then dry-run". This plugin doesn't bundle the CRD's OpenAPI schema (there's no
 * static copy to ship, and fetching /openapi/v3 and running a real JSON-Schema validator client
 * side is a separate chunk of work). What's implemented instead: YAML syntax validation
 * immediately, and the dry-run itself - re-run automatically, debounced, on every edit - as the
 * schema check. The dry-run response IS authoritative CRD validation; it just happens on every
 * keystroke-pause instead of being front-loaded, and Create/Save stays disabled until the most
 * recent one passed.
 */
export function RuntimeYamlPanel({
  mode,
  runtime,
  original,
  onChangeRuntime,
  onBackToForm,
  onSaved,
  onCancel,
}: RuntimeYamlPanelProps) {
  const history = useHistory();
  const [showDefaults, setShowDefaults] = useState(false);
  const [showDiff, setShowDiff] = useState(false);
  const [text, setText] = useState(() => stringifyRuntime(runtime, { showDefaults: false }));
  const [validity, setValidity] = useState<Validity>('checking');
  const [validityMessage, setValidityMessage] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | undefined>();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setText(stringifyRuntime(runtime, { showDefaults }));
    // Only re-derive from `runtime`/`showDefaults` - not every render - so toggling "Show
    // defaults" doesn't fight the user's in-progress typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showDefaults]);

  useEffect(() => {
    let parsed: RuntimeDraft;
    try {
      parsed = parseRuntimeYaml(text);
    } catch (e) {
      setValidity('parse-error');
      setValidityMessage(e instanceof YamlParseError ? e.message : 'Invalid YAML');
      return;
    }
    setValidity('checking');
    const timer = setTimeout(async () => {
      try {
        if (mode === 'create') {
          await dryRunCreate(parsed);
        } else {
          const patch = computeMergePatch(original as any, parsed as any);
          await dryRunPatch(parsed.metadata.namespace!, parsed.metadata.name, patch);
        }
        setValidity('valid');
        setValidityMessage(undefined);
      } catch (err) {
        setValidity('invalid');
        setValidityMessage(err instanceof Error ? err.message : String(err));
      }
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  function backToForm() {
    try {
      const parsed = parseRuntimeYaml(text);
      onChangeRuntime(parsed);
      onBackToForm(parsed);
    } catch {
      // Parse error is already surfaced via the validity indicator; don't navigate away from
      // text the user can't get back to unparsed.
    }
  }

  async function handleSave() {
    setSaving(true);
    setSaveError(undefined);
    try {
      const parsed = parseRuntimeYaml(text);
      if (mode === 'create') {
        await dryRunCreate(parsed);
        await createRuntime(parsed);
      } else {
        const patch = computeMergePatch(original as any, parsed as any);
        await dryRunPatch(parsed.metadata.namespace!, parsed.metadata.name, patch);
        await patchRuntime(parsed.metadata.namespace!, parsed.metadata.name, patch);
      }
      onSaved();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  function download() {
    const blob = new Blob([text], { type: 'text/yaml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${runtime.metadata.name || 'runtime'}.yaml`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function readFromFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setText(String(reader.result ?? ''));
    reader.readAsText(file);
    e.target.value = '';
  }

  const diffBlocks =
    mode === 'edit' && showDiff && original
      ? foldUnchanged(diffLines(stringifyRuntime(original, { showDefaults: false }), text))
      : null;

  return (
    <SectionBox>
      <Breadcrumbs
        items={[
          { label: 'Heir', onClick: () => history.push(clustersListPath()) },
          { label: 'Clusters', onClick: () => history.push(clustersListPath()) },
          ...(mode === 'edit'
            ? [
                {
                  label: runtime.metadata.name,
                  onClick: () =>
                    history.push(detailPath(runtime.metadata.namespace!, runtime.metadata.name)),
                },
                { label: 'Edit YAML' },
              ]
            : [{ label: 'Create' }, { label: 'YAML' }]),
        ]}
      />
      <Typography variant="h5" sx={{ mb: 2 }}>
        {mode === 'create' ? 'Create Cluster · YAML' : `Edit ${runtime.metadata.name} · YAML`}
      </Typography>
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mb: 2, flexWrap: 'wrap' }}>
        {mode === 'create' && (
          <FormControlLabel
            control={
              <Switch checked={showDefaults} onChange={e => setShowDefaults(e.target.checked)} />
            }
            label="Show defaults"
          />
        )}
        {mode === 'edit' && (
          <FormControlLabel
            control={<Switch checked={showDiff} onChange={e => setShowDiff(e.target.checked)} />}
            label="Show diff"
          />
        )}
        <Button size="small" onClick={() => fileInputRef.current?.click()}>
          Read from file
        </Button>
        <input ref={fileInputRef} type="file" hidden accept=".yaml,.yml" onChange={readFromFile} />
        <Button size="small" onClick={download}>
          Download
        </Button>
        <Box sx={{ flex: 1 }} />
        <ValidityChip validity={validity} />
      </Box>

      {validityMessage && (
        <Alert severity={validity === 'parse-error' ? 'warning' : 'error'} sx={{ mb: 2 }}>
          {validityMessage}
        </Alert>
      )}

      {diffBlocks ? (
        <Box
          sx={{
            fontFamily: tokens.fontMono,
            fontSize: 13,
            bgcolor: tokens.code.bg,
            color: tokens.code.text,
            borderRadius: 1,
            p: 2,
            overflowX: 'auto',
          }}
        >
          {diffBlocks.map((block, i) => (
            <Box key={i} sx={{ opacity: block.folded ? 0.6 : 1 }}>
              {block.lines.map((line, j) => (
                <Box
                  key={j}
                  component="pre"
                  sx={{
                    m: 0,
                    whiteSpace: 'pre-wrap',
                    color:
                      line.kind === 'added'
                        ? tokens.state.active.dot
                        : line.kind === 'removed'
                        ? tokens.state.error.dot
                        : tokens.code.text,
                  }}
                >
                  {line.kind === 'added' ? '+ ' : line.kind === 'removed' ? '- ' : '  '}
                  {line.text}
                </Box>
              ))}
            </Box>
          ))}
        </Box>
      ) : (
        <Box
          component="textarea"
          value={text}
          onChange={e => setText(e.target.value)}
          spellCheck={false}
          sx={{
            width: '100%',
            minHeight: 480,
            fontFamily: tokens.fontMono,
            fontSize: 13,
            bgcolor: tokens.code.bg,
            color: tokens.code.text,
            border: 'none',
            borderRadius: 1,
            p: 2,
            resize: 'vertical',
          }}
        />
      )}

      {saveError && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {saveError}
        </Alert>
      )}

      <Box
        sx={{
          position: 'sticky',
          bottom: 0,
          mt: 3,
          py: 2,
          display: 'flex',
          gap: 1,
          justifyContent: 'flex-end',
          bgcolor: tokens.pageBg,
          borderTop: `1px solid ${tokens.surfaceBorder}`,
        }}
      >
        <Button onClick={backToForm}>Back to form</Button>
        <Box sx={{ flex: 1 }} />
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant="contained" disabled={validity !== 'valid' || saving} onClick={handleSave}>
          {saving ? 'Saving…' : mode === 'create' ? 'Create' : 'Save'}
        </Button>
      </Box>
    </SectionBox>
  );
}

function ValidityChip({ validity }: { validity: Validity }) {
  switch (validity) {
    case 'valid':
      return (
        <Chip
          size="small"
          label="Valid"
          sx={{ bgcolor: tokens.state.active.bg, color: tokens.state.active.text }}
        />
      );
    case 'checking':
      return (
        <Chip
          size="small"
          label="Checking…"
          sx={{ bgcolor: tokens.state.updating.bg, color: tokens.state.updating.text }}
        />
      );
    case 'invalid':
      return (
        <Chip
          size="small"
          label="Invalid (dry-run failed)"
          sx={{ bgcolor: tokens.state.error.bg, color: tokens.state.error.text }}
        />
      );
    case 'parse-error':
      return (
        <Chip
          size="small"
          label="Invalid YAML"
          sx={{ bgcolor: tokens.state.error.bg, color: tokens.state.error.text }}
        />
      );
  }
}

export default RuntimeYamlPanel;

import { Box, TextField, Typography } from '@mui/material';
import * as yaml from 'js-yaml';
import { useEffect, useState } from 'react';
import { tokens } from '../theme';

export interface YamlTextEditorProps {
  value?: string;
  onChange: (value: string | undefined) => void;
  minRows?: number;
  placeholder?: string;
}

/**
 * Plain-text YAML sub-editor for fields too complex to give a bespoke widget to and too small
 * to need the full-page editor's diff/validation chrome - affinity, kubelet configPatches,
 * extraResources list items, addon values.content, Helm job securityContext.
 *
 * Keeps its own local text buffer rather than rendering `value` directly: a caller that stores
 * a *parsed* object (DeploymentSpecFields' affinity field does `yaml.dump(v.affinity)` in,
 * `yaml.load(text)` out, since `affinity` has to stay a structured corev1.Affinity for the
 * form/YAML-editor sync to work) re-derives `value` on every keystroke by re-serializing
 * whatever just got parsed. If this component rendered that prop directly, every keystroke
 * would snap the textarea to that re-serialized text instead of what was actually typed -
 * confirmed live (typing "nodeAffinity: ..." collapsed to the literal text `'n'` after the
 * first character, because "n" alone parses as the YAML scalar `n`, which re-dumps as `'n'`).
 * Local state sidesteps that: the textarea always shows exactly what was typed, and only
 * resyncs from `value` when it represents a genuinely different parsed document than what's
 * already in the buffer (a real external change - switching Runtimes, the YAML-editor pushing
 * an edit) rather than an echo of this component's own last `onChange` call.
 */
export function YamlTextEditor({ value, onChange, minRows = 4, placeholder }: YamlTextEditorProps) {
  const [text, setText] = useState(value ?? '');
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    let externalChange: boolean;
    try {
      const incoming = value ? yaml.load(value) : undefined;
      const current = text ? yaml.load(text) : undefined;
      externalChange = JSON.stringify(incoming) !== JSON.stringify(current);
    } catch {
      // Local text doesn't parse (user mid-edit) - never clobber it with an external resync.
      externalChange = false;
    }
    if (externalChange) {
      setText(value ?? '');
      setError(undefined);
    }
    // Only re-check when the externally-supplied value changes, not on every local keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <Box>
      <TextField
        multiline
        fullWidth
        minRows={minRows}
        placeholder={placeholder}
        value={text}
        onChange={e => {
          const next = e.target.value;
          setText(next);
          onChange(next || undefined);
          if (!next) {
            setError(undefined);
            return;
          }
          try {
            yaml.load(next);
            setError(undefined);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Invalid YAML');
          }
        }}
        sx={{
          '& textarea': {
            fontFamily: tokens.fontMono,
            fontSize: 13,
            bgcolor: tokens.code.bg,
            color: tokens.code.text,
          },
        }}
      />
      {error && (
        <Typography variant="caption" sx={{ color: tokens.state.error.text }}>
          {error}
        </Typography>
      )}
    </Box>
  );
}

export default YamlTextEditor;

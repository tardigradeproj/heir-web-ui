import { Alert, Snackbar } from '@mui/material';
import { useState } from 'react';

/**
 * Transient confirmation for an action with no other visible result (clipboard copy, a
 * browser-triggered file download) - without this, clicking "Copy Kubeconfig" looks identical
 * whether it worked or silently failed, which is exactly what got reported as "no feedback".
 */
export function useActionFeedback() {
  const [state, setState] = useState<{ message: string; severity: 'success' | 'error' } | null>(
    null
  );

  function notify(message: string, severity: 'success' | 'error' = 'success') {
    setState({ message, severity });
  }

  /**
   * `navigator.clipboard.writeText` can hang indefinitely rather than reject - confirmed live:
   * it never settled when permission was implicitly denied, leaving the caller's `await` stuck
   * and no feedback shown at all (worse than an error toast). Races it against a timeout so the
   * UI always resolves one way or the other.
   */
  async function copyToClipboard(text: string, successMessage: string) {
    try {
      await Promise.race([
        navigator.clipboard.writeText(text),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timed out')), 4000)),
      ]);
      notify(successMessage);
    } catch {
      notify(
        'Could not copy to clipboard - clipboard access may be blocked. Try downloading instead.',
        'error'
      );
    }
  }

  const element = (
    <Snackbar
      open={!!state}
      autoHideDuration={3000}
      onClose={() => setState(null)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      {state && (
        <Alert severity={state.severity} onClose={() => setState(null)} sx={{ width: '100%' }}>
          {state.message}
        </Alert>
      )}
    </Snackbar>
  );

  return { notify, copyToClipboard, element };
}

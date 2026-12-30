import { K8s } from '@kinvolk/headlamp-plugin/lib';
import * as ApiProxy from '@kinvolk/headlamp-plugin/lib/ApiProxy';
import { Loader } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { Alert, Box, Button, IconButton, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { Runtime } from '../../api/runtime';
import { WorkerJoinToken } from '../../api/workerJoinToken';
import { createWorkerJoinToken } from '../../api/workerJoinTokenApi';
import { ConfirmNameDialog } from '../../components/ConfirmNameDialog';
import { Field } from '../../components/Field';
import { Icon } from '../../components/Icon';
import { Segmented } from '../../components/Segmented';
import { useActionFeedback } from '../../components/useActionFeedback';
import { tokens } from '../../theme';

const Node = K8s.ResourceClasses.Node;

type TTL = '1h' | '3h' | '24h' | '7d';
const TTL_OPTIONS: Array<{ value: TTL; label: string }> = [
  { value: '1h', label: '1h' },
  { value: '3h', label: '3h' },
  { value: '24h', label: '24h' },
  { value: '7d', label: '7d' },
];

function ReadyChip({ token }: { token: WorkerJoinToken }) {
  const cond = token.readyCondition;
  const label = token.isReady ? 'True' : token.isExpired ? 'False' : cond?.reason ?? 'Pending';
  const palette = token.isReady
    ? tokens.state.active
    : token.isExpired
    ? tokens.state.error
    : tokens.state.updating;
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        bgcolor: palette.bg,
        color: palette.text,
        borderRadius: 999,
        px: 1.25,
        py: 0.25,
        fontSize: 13,
        fontWeight: 600,
        width: 'fit-content',
      }}
    >
      {label}
    </Box>
  );
}

function DeleteLink({ onClick }: { onClick: () => void }) {
  return (
    <Box
      component="a"
      onClick={onClick}
      sx={{ cursor: 'pointer', color: tokens.link, fontWeight: 500, fontSize: 12 }}
    >
      Delete
    </Box>
  );
}

interface LabelRow {
  key: string;
  value: string;
}

/** Builds the --kubelet-extra-args value from the Node options section's client-side state. */
function kubeletExtraArgs(labels: LabelRow[], otherArgs: LabelRow[]): string | null {
  const segments: string[] = [];
  const nonEmptyLabels = labels.filter(l => l.key);
  if (nonEmptyLabels.length > 0) {
    segments.push(`node-labels=${nonEmptyLabels.map(l => `${l.key}=${l.value}`).join(',')}`);
  }
  for (const arg of otherArgs) {
    if (arg.key) segments.push(`${arg.key}=${arg.value}`);
  }
  return segments.length > 0 ? segments.join(',') : null;
}

export interface RegistrationProps {
  runtime: Runtime;
  /** The tenant cluster's Cluster-Inventory context name - see api/tenantCluster.ts. */
  cluster: string | undefined;
}

/**
 * Registration tab on RuntimeDetail: join-token issuance/list, per-token node options (kubelet
 * flags baked into the generated command client-side, never written to the WorkerJoinToken
 * object - it only has spec.ttl), and the run-on-the-node command for whichever token is
 * selected. Everything lives on the tenant cluster, discovered via Cluster Inventory.
 */
export function Registration({ runtime, cluster }: RegistrationProps) {
  const [tokensList, listError] = WorkerJoinToken.useList({ cluster });
  const [nodes] = Node.useList({ cluster });

  const [name, setName] = useState('');
  const [ttl, setTtl] = useState<TTL>('3h');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string>();
  const [deleteTarget, setDeleteTarget] = useState<WorkerJoinToken | null>(null);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const { notify, copyToClipboard, element: feedback } = useActionFeedback();

  const [labels, setLabels] = useState<LabelRow[]>([{ key: '', value: '' }]);
  const [otherArgs, setOtherArgs] = useState<LabelRow[]>([]);

  const [revealed, setRevealed] = useState(false);
  const [commandValue, setCommandValue] = useState<string | null>(null);
  const [commandError, setCommandError] = useState<string>();

  const selectedToken =
    (tokensList ?? []).find(t => t.getName() === selectedName) ??
    (tokensList ?? []).find(t => t.isReady) ??
    null;

  useEffect(() => {
    setCommandValue(null);
    setCommandError(undefined);
    setRevealed(false);
    if (!selectedToken || !cluster) return;
    const secretName = selectedToken.secretName;
    if (!secretName) {
      setCommandError('This token has no secret reference yet - it may still be minting.');
      return;
    }
    let cancelled = false;
    ApiProxy.request(`/api/v1/namespaces/kube-system/secrets/${secretName}`, { cluster })
      .then(secret => {
        if (cancelled) return;
        const raw = secret?.data?.jointoken;
        if (!raw) {
          setCommandError('Secret has no "jointoken" data.');
          return;
        }
        // Kept as the raw base64 string from the Secret - matching what `heir provision worker
        // --token=` actually expects, not the decoded YAML (confirmed against the design: the
        // example command shows a base64-looking token value, not a multi-line kubeconfig
        // embedded in the shell argument).
        setCommandValue(raw);
      })
      .catch(err => {
        if (!cancelled) setCommandError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [cluster, selectedToken]);

  if (!cluster) {
    return (
      <Alert severity="info">
        This Runtime's tenant cluster hasn't been discovered by Headlamp's Cluster Inventory yet.
        Registration lives on the tenant cluster's own apiserver, so it can't be managed from here
        until that discovery completes - usually a few seconds after the Runtime becomes Available.
      </Alert>
    );
  }
  if (listError) {
    return <Alert severity="error">Could not load worker join tokens: {String(listError)}</Alert>;
  }
  if (!tokensList) {
    return <Loader title="Loading registration" />;
  }

  async function handleIssue() {
    setCreating(true);
    setCreateError(undefined);
    try {
      await createWorkerJoinToken(cluster!, name, ttl);
      setSelectedName(name);
      setName('');
      notify('Worker join token issued.');
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : String(err));
    } finally {
      setCreating(false);
    }
  }

  const endpoint = runtime.spec.cluster.controlPlaneExternalEndpoint;
  const apiServer = runtime.apiServerEndpoint;
  const planeTunnel = endpoint?.planeTunnel
    ? `${endpoint.planeTunnel.host}:${endpoint.planeTunnel.port}`
    : null;

  const extraArgs = kubeletExtraArgs(labels, otherArgs);
  const command = commandValue
    ? [
        `sudo heir provision worker \\`,
        `  --token="${revealed ? commandValue : commandValue.replace(/./g, '•').slice(0, 12)}" \\`,
        extraArgs ? `  --kubelet-extra-args ${extraArgs}` : undefined,
      ]
        .filter(Boolean)
        .join('\n')
    : null;

  const recentlyJoined = [...(nodes ?? [])]
    .sort(
      (a, b) =>
        new Date(b.metadata.creationTimestamp!).getTime() -
        new Date(a.metadata.creationTimestamp!).getTime()
    )
    .slice(0, 5);

  return (
    <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <Box sx={{ flex: '2 1 560px', minWidth: 0 }}>
        {/* 1. Join token */}
        <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
          ① Join token
        </Typography>
        <Typography variant="body2" sx={{ color: tokens.textMuted, mb: 1.5 }}>
          A WorkerJoinToken in the tenant cluster. TTL is fixed when it's issued: to get more time,
          delete and issue a new one.
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-end', flexWrap: 'wrap', mb: 2 }}>
          <Field label="Name" path="metadata.name">
            <TextField
              size="small"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="worker-az1"
            />
          </Field>
          <Field label="TTL" path="spec.ttl">
            <Segmented value={ttl} onChange={(v: TTL) => setTtl(v)} options={TTL_OPTIONS} />
          </Field>
          <Button
            variant="contained"
            disabled={!name || creating}
            onClick={handleIssue}
            sx={{ mb: 2.5 }}
          >
            {creating ? 'Issuing…' : 'Issue token'}
          </Button>
        </Box>
        {createError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {createError}
          </Alert>
        )}

        <Box sx={{ overflowX: 'auto', mb: 3 }}>
          <Box
            component="table"
            sx={{
              width: '100%',
              borderCollapse: 'collapse',
              '& th, & td': {
                borderBottom: `1px solid ${tokens.surfaceBorder}`,
                textAlign: 'left',
                padding: '8px 12px',
                fontSize: 14,
              },
              '& th': { color: tokens.textMuted, fontWeight: 600, fontSize: 12 },
            }}
          >
            <thead>
              <tr>
                <th>Name</th>
                <th>Ready</th>
                <th>Reason</th>
                <th>Token ID</th>
                <th>Expires</th>
                <th>Age</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {tokensList.map(token => (
                <tr
                  key={token.getName()}
                  onClick={() => setSelectedName(token.getName())}
                  style={{
                    cursor: 'pointer',
                    background:
                      token.getName() === selectedToken?.getName() ? tokens.warn.bg : undefined,
                  }}
                >
                  <td style={{ fontWeight: 600 }}>{token.getName()}</td>
                  <td>
                    <ReadyChip token={token} />
                  </td>
                  <td>{token.readyCondition?.reason ?? '—'}</td>
                  <td style={{ fontFamily: tokens.fontMono }}>
                    {token.jsonData.status?.tokenID ?? '—'}
                  </td>
                  <td>
                    {token.expiresAt
                      ? token.isExpired
                        ? new Date(token.expiresAt).toLocaleDateString()
                        : `in ${Math.max(
                            0,
                            Math.round((new Date(token.expiresAt).getTime() - Date.now()) / 60000)
                          )}m`
                      : '—'}
                  </td>
                  <td>{token.getAge()}</td>
                  <td onClick={e => e.stopPropagation()}>
                    <DeleteLink onClick={() => setDeleteTarget(token)} />
                  </td>
                </tr>
              ))}
              {tokensList.length === 0 && (
                <tr>
                  <td colSpan={7}>
                    <Typography variant="body2" sx={{ color: tokens.textMuted }}>
                      No worker join tokens yet.
                    </Typography>
                  </td>
                </tr>
              )}
            </tbody>
          </Box>
        </Box>

        {/* 2. Node options */}
        <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
          ② Node options
        </Typography>
        <Typography variant="body2" sx={{ color: tokens.textMuted, mb: 1.5 }}>
          Turned into <code>--kubelet-extra-args</code> for this token only. Cluster-wide kubelet
          flags live in Edit Config › Components.
        </Typography>
        <Field label="Node labels" path="node-labels">
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {labels.map((row, i) => (
              <Box key={i} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <TextField
                  size="small"
                  placeholder="Key"
                  value={row.key}
                  onChange={e =>
                    setLabels(ls => ls.map((l, j) => (j === i ? { ...l, key: e.target.value } : l)))
                  }
                />
                <TextField
                  size="small"
                  placeholder="Value"
                  value={row.value}
                  onChange={e =>
                    setLabels(ls =>
                      ls.map((l, j) => (j === i ? { ...l, value: e.target.value } : l))
                    )
                  }
                />
                <IconButton
                  size="small"
                  onClick={() => setLabels(ls => ls.filter((_, j) => j !== i))}
                >
                  <Icon icon="mdi:close" fontSize="small" />
                </IconButton>
              </Box>
            ))}
            <Button
              size="small"
              onClick={() => setLabels(ls => [...ls, { key: '', value: '' }])}
              sx={{ alignSelf: 'flex-start' }}
            >
              + Add
            </Button>
          </Box>
        </Field>
        <Field label="Other kubelet args" path="other-kubelet-args">
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {otherArgs.map((row, i) => (
              <Box key={i} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <TextField
                  size="small"
                  placeholder="Flag"
                  value={row.key}
                  onChange={e =>
                    setOtherArgs(ls =>
                      ls.map((l, j) => (j === i ? { ...l, key: e.target.value } : l))
                    )
                  }
                />
                <TextField
                  size="small"
                  placeholder="Value"
                  value={row.value}
                  onChange={e =>
                    setOtherArgs(ls =>
                      ls.map((l, j) => (j === i ? { ...l, value: e.target.value } : l))
                    )
                  }
                />
                <IconButton
                  size="small"
                  onClick={() => setOtherArgs(ls => ls.filter((_, j) => j !== i))}
                >
                  <Icon icon="mdi:close" fontSize="small" />
                </IconButton>
              </Box>
            ))}
            <Button
              size="small"
              onClick={() => setOtherArgs(ls => [...ls, { key: '', value: '' }])}
              sx={{ alignSelf: 'flex-start' }}
            >
              + Add
            </Button>
          </Box>
        </Field>

        {/* 3. Run on the node */}
        <Typography variant="subtitle2" sx={{ mt: 3, mb: 0.5 }}>
          ③ Run on the node
        </Typography>
        {selectedToken && (
          <Typography variant="body2" sx={{ color: tokens.textMuted, mb: 1 }}>
            Token from Secret <code>{selectedToken.secretName}</code>
          </Typography>
        )}
        {!selectedToken && (
          <Typography variant="body2" sx={{ color: tokens.textMuted }}>
            Issue or select a Ready token above to see its join command.
          </Typography>
        )}
        {commandError && (
          <Alert severity="error" sx={{ mt: 1 }}>
            {commandError}
          </Alert>
        )}
        {command && (
          <>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mb: 0.5 }}>
              <Button size="small" onClick={() => setRevealed(r => !r)}>
                {revealed ? 'Hide' : 'Reveal'}
              </Button>
              <Button
                size="small"
                variant="contained"
                disabled={!revealed}
                onClick={() => copyToClipboard(command, 'Command copied to clipboard.')}
              >
                Copy
              </Button>
            </Box>
            <Box
              component="pre"
              sx={{
                p: 1.5,
                bgcolor: tokens.code.bg,
                color: tokens.code.text,
                borderRadius: 1,
                overflowX: 'auto',
                fontFamily: tokens.fontMono,
                fontSize: 13,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-all',
              }}
            >
              {command}
            </Box>
          </>
        )}
      </Box>

      <Box sx={{ flex: '1 1 280px', minWidth: 260 }}>
        <Box
          sx={{
            p: 2,
            bgcolor: tokens.surface,
            border: `1px solid ${tokens.surfaceBorder}`,
            borderRadius: 1,
            mb: 2,
          }}
        >
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Before you run it
          </Typography>
          <Box component="ul" sx={{ m: 0, pl: 2.5, fontSize: 13, color: tokens.text }}>
            <li>Linux on x86_64 or arm64, root access</li>
            <li>No existing containerd, kubelet or dockerd</li>
            <li>
              Swap off, or add <code>fail-swap-on=false</code>
            </li>
            <li>
              Node can reach {apiServer ?? 'the API endpoint'}
              {planeTunnel ? ` and ${planeTunnel}` : ''}
            </li>
          </Box>
        </Box>

        <Box
          sx={{
            p: 2,
            bgcolor: tokens.surface,
            border: `1px solid ${tokens.surfaceBorder}`,
            borderRadius: 1,
          }}
        >
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Recently joined
          </Typography>
          <Box
            component="table"
            sx={{
              width: '100%',
              borderCollapse: 'collapse',
              '& td': { padding: '4px 0', fontSize: 13 },
            }}
          >
            <tbody>
              {recentlyJoined.map(node => {
                const ready = node.status.conditions?.find(c => c.type === 'Ready');
                return (
                  <tr key={node.getName()}>
                    <td style={{ fontFamily: tokens.fontMono }}>{node.getName()}</td>
                    <td
                      style={{
                        color:
                          ready?.status === 'True'
                            ? tokens.state.active.text
                            : tokens.state.error.text,
                      }}
                    >
                      {ready?.status === 'True' ? 'Ready' : 'NotReady'}
                    </td>
                    <td style={{ color: tokens.textMuted, textAlign: 'right' }}>
                      {node.getAge()} ago
                    </td>
                  </tr>
                );
              })}
              {recentlyJoined.length === 0 && (
                <tr>
                  <td style={{ color: tokens.textMuted }}>No nodes have joined yet.</td>
                </tr>
              )}
            </tbody>
          </Box>
        </Box>
      </Box>

      {deleteTarget && (
        <ConfirmNameDialog
          open
          name={deleteTarget.getName()}
          title="Delete worker join token"
          confirmLabel="Delete"
          onClose={() => setDeleteTarget(null)}
          onConfirm={async () => {
            const target = deleteTarget;
            setDeleteTarget(null);
            try {
              await target.delete();
              notify('Worker join token deleted.');
            } catch (err) {
              notify(err instanceof Error ? err.message : String(err), 'error');
            }
          }}
        >
          <Typography variant="body2">
            This revokes the token immediately - any node that hasn't joined yet using it will no
            longer be able to.
          </Typography>
        </ConfirmNameDialog>
      )}

      {feedback}
    </Box>
  );
}

export default Registration;

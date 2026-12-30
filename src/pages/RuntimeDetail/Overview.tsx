import { K8s } from '@kinvolk/headlamp-plugin/lib';
import {
  Alert,
  Box,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useHistory } from 'react-router-dom';
import { Runtime } from '../../api/runtime';
import { AVAILABLE_CONDITION } from '../../api/runtimeTypes';
import { tokens } from '../../theme';

const Node = K8s.ResourceClasses.Node;

function NodesCard({ cluster }: { cluster: string | undefined }) {
  const history = useHistory();
  const [nodes] = Node.useList({ cluster });

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
        <Typography variant="subtitle2">Nodes</Typography>
        <Box sx={{ flex: 1 }} />
        {cluster && (
          <Box
            component="a"
            onClick={() => history.push(`/c/${cluster}/nodes`)}
            sx={{ cursor: 'pointer', color: tokens.link, fontWeight: 500, fontSize: 13 }}
          >
            Explore nodes
          </Box>
        )}
      </Box>
      {!cluster && (
        <Typography variant="body2" sx={{ color: tokens.textMuted }}>
          Not discovered by Cluster Inventory yet.
        </Typography>
      )}
      {cluster && !nodes && (
        <Typography variant="body2" sx={{ color: tokens.textMuted }}>
          Loading…
        </Typography>
      )}
      {cluster && nodes && (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Node</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Kubelet</TableCell>
              <TableCell>Internal IP</TableCell>
              <TableCell>Age</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {nodes.map(node => {
              const ready = node.status.conditions?.find(c => c.type === 'Ready');
              return (
                <TableRow key={node.getName()}>
                  <TableCell sx={{ fontFamily: tokens.fontMono }}>{node.getName()}</TableCell>
                  <TableCell
                    sx={{
                      color:
                        ready?.status === 'True'
                          ? tokens.state.active.text
                          : tokens.state.error.text,
                    }}
                  >
                    {ready?.status === 'True' ? 'Ready' : 'NotReady'}
                  </TableCell>
                  <TableCell>{node.status.nodeInfo?.kubeletVersion ?? '—'}</TableCell>
                  <TableCell sx={{ fontFamily: tokens.fontMono }}>
                    {node.getInternalIP() || '—'}
                  </TableCell>
                  <TableCell>{node.getAge()}</TableCell>
                </TableRow>
              );
            })}
            {nodes.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} sx={{ color: tokens.textMuted }}>
                  No nodes have joined yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      )}
    </Box>
  );
}

function daysUntil(dateStr: string): number {
  return Math.floor((new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

function RelatedResourceRow({
  kind,
  name,
  namespace,
}: {
  kind: 'Deployment' | 'Service' | 'Secret';
  name: string;
  namespace: string;
}) {
  const ResourceClass = K8s.ResourceClasses[kind];
  const [obj, error] = (ResourceClass as any).useGet(name, namespace);
  const state = obj ? 'Present' : error ? 'Not found' : 'Loading…';
  let detail = '';
  if (kind === 'Deployment' && obj) {
    const d = obj as any;
    detail = `${d.status?.readyReplicas ?? 0}/${d.spec?.replicas ?? '?'} ready`;
  }
  return (
    <TableRow>
      <TableCell>{kind}</TableCell>
      <TableCell sx={{ fontFamily: tokens.fontMono }}>{name}</TableCell>
      <TableCell>{state}</TableCell>
      <TableCell sx={{ color: tokens.textMuted }}>{detail}</TableCell>
    </TableRow>
  );
}

export interface OverviewProps {
  runtime: Runtime;
  /** The tenant cluster's Cluster-Inventory context name - see api/tenantCluster.ts. */
  cluster: string | undefined;
}

/** Overview tab: Runtime conditions, certificates, related resources, and tenant nodes. */
export function Overview({ runtime, cluster }: OverviewProps) {
  const ns = runtime.getNamespace()!;
  const name = runtime.getName();
  const available = runtime.availableCondition;

  const relatedResources: Array<{ kind: 'Deployment' | 'Service' | 'Secret'; name: string }> = [
    { kind: 'Deployment', name },
    { kind: 'Service', name },
    { kind: 'Secret', name },
    { kind: 'Secret', name: `${name}-kubeconfig` },
    { kind: 'Deployment', name: `${name}-cluster-agent` },
    { kind: 'Secret', name: `${name}-cluster-agent-runtime` },
    { kind: 'Deployment', name: `${name}-tunnel` },
    { kind: 'Service', name: `${name}-tunnel` },
    { kind: 'Service', name: `${name}-tunnel-headless` },
  ];

  return (
    <Box>
      {runtime.generation > runtime.observedGeneration && (
        <Alert severity="info" sx={{ mb: 2 }}>
          generation {runtime.generation}, observed {runtime.observedGeneration} - the controller
          hasn't reconciled the latest spec yet.
        </Alert>
      )}

      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Conditions
        </Typography>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Type</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Reason</TableCell>
              <TableCell>Message</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {available ? (
              <TableRow>
                <TableCell>{AVAILABLE_CONDITION}</TableCell>
                <TableCell>{available.status}</TableCell>
                <TableCell>{available.reason}</TableCell>
                <TableCell>{available.message}</TableCell>
              </TableRow>
            ) : (
              <TableRow>
                <TableCell colSpan={4} sx={{ color: tokens.textMuted }}>
                  No Available condition reported yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Box>

      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Certificates
        </Typography>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Expires</TableCell>
              <TableCell>Remaining</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(runtime.status?.certificates ?? []).map(cert => {
              const remaining = daysUntil(cert.expiresAt);
              return (
                <TableRow key={cert.name}>
                  <TableCell>{cert.name}</TableCell>
                  <TableCell>{new Date(cert.expiresAt).toLocaleString()}</TableCell>
                  <TableCell sx={{ color: remaining < 30 ? tokens.state.error.text : undefined }}>
                    {remaining} day(s)
                  </TableCell>
                </TableRow>
              );
            })}
            {!(runtime.status?.certificates ?? []).length && (
              <TableRow>
                <TableCell colSpan={3} sx={{ color: tokens.textMuted }}>
                  No certificate status reported yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Box>

      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Related resources
        </Typography>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Kind</TableCell>
              <TableCell>Name</TableCell>
              <TableCell>State</TableCell>
              <TableCell>Detail</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {relatedResources.map(r => (
              <RelatedResourceRow
                key={`${r.kind}/${r.name}`}
                kind={r.kind}
                name={r.name}
                namespace={ns}
              />
            ))}
          </TableBody>
        </Table>
      </Box>

      <Box>
        <NodesCard cluster={cluster} />
      </Box>
    </Box>
  );
}

export default Overview;

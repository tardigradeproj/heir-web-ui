/**
 * Centralizes every in-app navigation path this plugin builds, via Headlamp's own
 * `createRouteURL(routeName, params)` rather than hand-written template strings.
 *
 * Hand-written paths (`/heir/clusters/${ns}/${name}`) are missing the `/c/<cluster>/` prefix
 * every route registered with the default `useClusterURL: true` (src/index.tsx) actually needs -
 * confirmed the hard way against a live cluster: clicking a Runtime's name landed on
 * `/heir/clusters/default/my-cluster` instead of `/c/main/heir/clusters/default/my-cluster`, and
 * Headlamp rendered its "this page doesn't exist" screen. `createRouteURL` resolves the
 * currently-selected cluster itself and substitutes `:namespace`/`:name` path params - looking
 * the route up by the `name` given to `registerRoute` in src/index.tsx, so those names and the
 * ones here must stay in sync.
 */
// Imported via the bare `@kinvolk/headlamp-plugin/lib` entry point, not
// `@kinvolk/headlamp-plugin/lib/Router` directly: that subpath only resolves through a generic
// wildcard in the plugin tsconfig's `paths` mapping, which hits a real `tsc` case-sensitivity
// error (TS1149) here - the mapped literal path spells "Router" with a capital R (matching the
// externalized bundle global's name), while the library's own internal relative imports reach
// the same file via a lowercase "router" path, and `tsc` treats that as two different files that
// happen to collide on a case-insensitive filesystem. The bare `lib` entry point re-exports the
// same `Router` namespace without going through that subpath at all.
import { Router } from '@kinvolk/headlamp-plugin/lib';

export function clustersListPath(): string {
  return Router.createRouteURL('heir-clusters');
}

export function createPath(): string {
  return Router.createRouteURL('heir-clusters-create');
}

export function createYamlPath(): string {
  return Router.createRouteURL('heir-clusters-create-yaml');
}

export function detailPath(namespace: string, name: string): string {
  return Router.createRouteURL('heir-clusters-detail', { namespace, name });
}

export function editPath(namespace: string, name: string): string {
  return Router.createRouteURL('heir-clusters-edit', { namespace, name });
}

export function editYamlPath(namespace: string, name: string): string {
  return Router.createRouteURL('heir-clusters-edit-yaml', { namespace, name });
}

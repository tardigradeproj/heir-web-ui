# heir-web-ui

A web UI for [heir](https://github.com/tardigradeproj/heir), delivered as a plugin for
[Headlamp](https://headlamp.dev) (`kubernetes-sigs/headlamp`) rather than a standalone dashboard.

## Why a Headlamp plugin, not a new app

heir's management cluster already exposes everything a dashboard needs as Kubernetes CRDs
(`Runtime`, `WorkerJoinToken`, `HelmChart`, ...). Headlamp already:

- discovers and renders CRDs generically,
- supports multi-cluster browsing, which maps naturally onto "one management cluster, many
  tenant `Runtime`s",
- exposes a plugin API (`registerSidebarEntry`, `registerRoute`,
  `registerDetailsViewSection`, `registerResourceTableColumnsProcessor`, `registerAppLogo`, ...)
  for everything this project needs to add,
- supports white-labeling via plugin APIs (logo) and backend config
  (`--app-name` / `HEADLAMP_CONFIG_APP_NAME`) without forking Headlamp itself.

So instead of forking Headlamp, this repo is a Headlamp plugin that can be dropped into any
Headlamp install (desktop or in-cluster) to turn it into a heir-aware UI.

## Scope (initial)

- **Branding**: swap the Headlamp logo for heir's via `registerAppLogo`; pair with
  `HEADLAMP_CONFIG_APP_NAME=heir` on the backend/deployment side (not part of this repo).
- **Runtime view**: a sidebar entry and list/detail views for the `controlplane.heir` `Runtime`
  CRD — status, worker count, upgrade state.
- **Cluster agent views**: list/detail views for `clusteragent.heir` `WorkerJoinToken` and
  `HelmChart` resources.

## Development

```sh
npm install
npm run start   # watches and rebuilds, point a running Headlamp at this plugin's dist/
npm run build   # produces dist/main.js for installing into a Headlamp plugins directory
```

See heir's own docs for how `Runtime` and the clusteragent CRDs are structured:
https://tardigradeproj.github.io/docs/architecture

## Status

Early scaffold — not yet functional. See issues for planned work.

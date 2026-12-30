# heir-web-ui

A [Headlamp](https://headlamp.dev) (`kubernetes-sigs/headlamp`) plugin that turns Headlamp into
a heir-aware UI for [heir](https://github.com/tardigradeproj/heir).

## Why a Headlamp plugin, not a standalone app

heir's management cluster already exposes everything a UI needs as Kubernetes CRDs (`Runtime`,
`WorkerJoinToken`, `HelmChart`, ...). Headlamp already:

- discovers and renders CRDs generically,
- supports multi-cluster browsing, which maps naturally onto "one management cluster, many
  tenant `Runtime`s",
- exposes a plugin API (`registerSidebarEntry`, `registerRoute`,
  `registerDetailsViewSection`, `registerResourceTableColumnsProcessor`, `registerAppLogo`, ...)
  for everything this project needs to add.

So instead of building a new dashboard, this repo is a Headlamp plugin: it can be built and
dropped into any existing Headlamp install (desktop or in-cluster) to add heir support, nothing
more.

## Scope

- A sidebar entry ("HEIR") and list/create/edit/detail views for the `controlplane.heir`
  `Runtime` CRD, including a form editor and a YAML editor kept in sync, delete, and kubeconfig
  download.
- Everything reads/writes against whichever management cluster Headlamp is already pointed at -
  this plugin adds no new backend, service, or deployment of its own.

Out of scope (for now): anything that requires reaching a tenant cluster directly (worker
registration/join tokens, live add-on status, node count/Kubernetes version) - those would need
either Headlamp's own dynamic-cluster support or a separate proxy, neither of which this plugin
provides.

## Development

```sh
npm install
npm run start   # watches and rebuilds, point a running Headlamp at this plugin's dist/
npm run build   # produces dist/main.js
npm run tsc     # type check
npm run lint    # lint
npm run test    # unit tests
```

See heir's own docs for how the `Runtime` CRD is structured:
https://tardigradeproj.github.io/docs/architecture

## Installing the built plugin

```sh
npm run build
npm run package   # creates a tarball of dist/main.js + package.json, in the layout Headlamp expects
```

Extract that tarball into Headlamp's plugins directory (desktop: Headlamp's configured plugins
folder; in-cluster: wherever the Headlamp deployment mounts plugins from) as
`<pluginsDir>/heir-web-ui/`, containing `main.js` and `package.json`. Headlamp picks up plugins
from that directory on load - see Headlamp's own docs for exactly where that directory lives for
your install: https://headlamp.dev/docs/latest/development/plugins/.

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

## Installing in-cluster via Helm

`charts/heir-headlamp` wraps the official `kubernetes-sigs/headlamp` chart with an initContainer
that copies this plugin in, so `helm install` alone gets you a running Headlamp with the "HEIR"
sidebar entry already there - no manual plugin-directory copying needed.

```sh
cd charts/heir-headlamp
helm repo add headlamp https://kubernetes-sigs.github.io/headlamp/
helm dependency update .   # fetches the headlamp subchart; Chart.lock pins the version
helm install my-heir .
```

That pulls the plugin image CI publishes to `ghcr.io/tardigradeproj/heir-web-ui-plugin` (the
chart's default - see CI below). To point at a different image instead (a local build loaded
into `kind`, `:latest`, ...), see "Build and push the plugin image" and "Install" in
`charts/heir-headlamp/README.md`: overriding it needs the whole `initContainers` entry, not just
`--set headlamp.initContainers[0].image=...`, since Helm's `--set` replaces a list wholesale
rather than merging into one element of it.

## CI

`.github/workflows/build-and-publish.yml` runs `tsc`/`lint`/`test`/`build` on every push and
pull request, and additionally builds and pushes the plugin image (the same one `Dockerfile`
produces, see `charts/heir-headlamp/README.md`) to `ghcr.io/tardigradeproj/heir-web-ui-plugin`
on pushes to `main` (tag `latest`) and on `v*.*.*` tags (tag `<version>`) - never for a pull
request, including ones from forks.

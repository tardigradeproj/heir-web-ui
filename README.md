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

## Installing

You don't need this repo for this - CI publishes both the plugin image and this project's own
Helm chart to GHCR (see CI below), and they work against any Kubernetes cluster.

### In-cluster (Helm)

Install `heir-dashboard`, this repo's own chart, directly - it's pre-configured with the
published plugin image and bundles the official `kubernetes-sigs/headlamp` chart as a
dependency, so a default install needs nothing else added:

```sh
helm install my-heir oci://ghcr.io/tardigradeproj/charts/heir-dashboard --version 0.1.0
```

See `charts/heir-dashboard/README.md` for overriding the plugin image/tag. Everything else about
Headlamp itself (ingress, OIDC, resources, service type, ...) is configured under `headlamp:` in
a values file passed via `-f` - see the subchart's own values:
https://github.com/kubernetes-sigs/headlamp/tree/main/charts/headlamp.

### Desktop Headlamp

Desktop Headlamp loads plugins from its own plugins folder, no Helm involved. Pull the plugin's
files out of the published image without running it as a container:

```sh
docker create --name heir-web-ui-plugin ghcr.io/tardigradeproj/heir-web-ui-plugin:latest
docker cp heir-web-ui-plugin:/plugins/heir-web-ui <your-headlamp-plugins-folder>/
docker rm heir-web-ui-plugin
```

See Headlamp's own docs for where that folder lives for your OS:
https://headlamp.dev/docs/latest/development/plugins/.

## Development

Working on this plugin's own source - the rest of this section assumes the repo is cloned.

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

### Installing your own build

```sh
npm run build
npm run package   # creates a tarball of dist/main.js + package.json, in the layout Headlamp expects
```

Extract that tarball into Headlamp's plugins directory (desktop: Headlamp's configured plugins
folder; in-cluster: wherever the Headlamp deployment mounts plugins from) as
`<pluginsDir>/heir-web-ui/`, containing `main.js` and `package.json`.

### Installing the chart from source

Same `heir-dashboard` chart as "Installing" above, built and installed from this repo instead of
pulled from GHCR - useful for testing a chart change before it's published:

```sh
cd charts/heir-dashboard
helm repo add headlamp https://kubernetes-sigs.github.io/headlamp/
helm dependency update .   # fetches the headlamp subchart; Chart.lock pins the version
helm install my-heir .
```

To point at a different plugin image than the chart's default (a local build loaded into
`kind`, a different tag, ...), see "Build and push the plugin image" and "Install" in
`charts/heir-dashboard/README.md`: overriding it needs the whole `initContainers` entry, not just
`--set headlamp.initContainers[0].image=...`, since Helm's `--set` replaces a list wholesale
rather than merging into one element of it.

## CI

`.github/workflows/build-and-publish.yml` runs `tsc`/`lint`/`test`/`build` on every push and
pull request, and additionally - on pushes to `main` and on `v*.*.*` tags, never for a pull
request - publishes two artifacts to GHCR:

- the plugin image (the same one `Dockerfile` produces) to
  `ghcr.io/tardigradeproj/heir-web-ui-plugin`, tagged `latest` on `main` and `<version>` on a
  version tag;
- the `heir-dashboard` chart (with the `headlamp` dependency already bundled in) to
  `oci://ghcr.io/tardigradeproj/charts/heir-dashboard`, tagged from `Chart.yaml`'s own `version`
  field - bump that to publish a new chart version.

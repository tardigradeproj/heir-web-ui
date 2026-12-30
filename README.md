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

You don't need this repo for this - CI publishes the built plugin as a container image to
`ghcr.io/tardigradeproj/heir-web-ui-plugin` (see CI below), and it works against any existing
Headlamp install.

### In-cluster (Helm)

Point the official `kubernetes-sigs/headlamp` chart at the published image with an initContainer
that copies it into Headlamp's plugins directory - the chart's own `pluginsManager` only
installs plugins published to ArtifactHub, so this generic extension point is what's used
instead:

```sh
helm repo add headlamp https://kubernetes-sigs.github.io/headlamp/
helm repo update
```

```yaml
# my-values.yaml
headlamp:
  config:
    pluginsDir: /headlamp/plugins
  volumes:
    - name: heir-web-ui-plugin
      emptyDir: {}
  volumeMounts:
    - name: heir-web-ui-plugin
      mountPath: /headlamp/plugins
  initContainers:
    - name: install-heir-web-ui-plugin
      image: ghcr.io/tardigradeproj/heir-web-ui-plugin:latest
      imagePullPolicy: IfNotPresent
      command: ["/bin/sh", "-c"]
      args: ["cp -r /plugins/. /headlamp/plugins/"]
      volumeMounts:
        - name: heir-web-ui-plugin
          mountPath: /headlamp/plugins
  # any other headlamp chart values - ingress, OIDC, resources, ... - go here too, see
  # https://github.com/kubernetes-sigs/headlamp/tree/main/charts/headlamp
```

```sh
helm install my-heir headlamp/headlamp -f my-values.yaml
```

(`charts/heir-dashboard` in this repo wraps exactly this up into one chart, if you do have the
repo cloned - see Development below.)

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

### Installing via the chart in this repo

`charts/heir-dashboard` wraps the official `kubernetes-sigs/headlamp` chart with an initContainer
that copies this plugin in, so `helm install` alone gets you a running Headlamp with the "HEIR"
sidebar entry already there - the in-cluster Helm steps above, pre-built into one chart:

```sh
cd charts/heir-dashboard
helm repo add headlamp https://kubernetes-sigs.github.io/headlamp/
helm dependency update .   # fetches the headlamp subchart; Chart.lock pins the version
helm install my-heir .
```

That pulls the same published image as "Installing" above (the chart's default - see CI below).
To point at a different image instead (a local build loaded into `kind`, a different tag, ...),
see "Build and push the plugin image" and "Install" in `charts/heir-dashboard/README.md`:
overriding it needs the whole `initContainers` entry, not just
`--set headlamp.initContainers[0].image=...`, since Helm's `--set` replaces a list wholesale
rather than merging into one element of it.

## CI

`.github/workflows/build-and-publish.yml` runs `tsc`/`lint`/`test`/`build` on every push and
pull request, and additionally builds and pushes the plugin image (the same one `Dockerfile`
produces, see `charts/heir-dashboard/README.md`) to `ghcr.io/tardigradeproj/heir-web-ui-plugin`
on pushes to `main` (tag `latest`) and on `v*.*.*` tags (tag `<version>`) - never for a pull
request, including ones from forks.

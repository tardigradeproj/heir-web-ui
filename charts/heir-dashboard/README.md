# heir-dashboard

A Helm chart that deploys [Headlamp](https://headlamp.dev) (via the official
`kubernetes-sigs/headlamp` chart as a dependency, unforked) with the heir-web-ui plugin
pre-installed, so `helm install` alone gets you a running Headlamp with the "HEIR" sidebar
entry already there.

It adds no resources of its own beyond what the `headlamp` chart already creates - it just
configures that chart (via `headlamp:` in `values.yaml`) with an init container that copies the
plugin into Headlamp's plugins directory before the main container starts. See `../../README.md`
(the plugin itself) and `values.yaml` in this folder for why that's an init container rather
than the chart's own `pluginsManager` (which only installs plugins published to ArtifactHub).

## 1. Build and push the plugin image

```sh
cd ../..   # repo root
docker build -t ghcr.io/<your-org>/heir-web-ui-plugin:0.1.0 .
docker push ghcr.io/<your-org>/heir-web-ui-plugin:0.1.0
```

Testing locally against `kind` instead? Skip the push and load the image directly:

```sh
kind load docker-image ghcr.io/<your-org>/heir-web-ui-plugin:0.1.0
```

If you used a different repository/tag than the default in `values.yaml`
(`ghcr.io/tardigradeproj/heir-web-ui-plugin:0.1.0`), override it via a values file at install
time - see step 3.

## 2. Fetch the headlamp subchart

```sh
helm repo add headlamp https://kubernetes-sigs.github.io/headlamp/
helm dependency update .
```

This downloads `headlamp-0.46.0.tgz` into `charts/` next to this chart (gitignored - it's a
build artifact, not something to commit; `Chart.lock` pins the exact version and *is*
committed).

## 3. Install

If you used a different image than the default, point at it via a values file - **not**
`--set headlamp.initContainers[0].image=...`. Helm's `--set` replaces a list wholesale rather
than merging into one element of it, so setting just `.image` that way silently drops the
`command`/`args`/`volumeMounts` alongside it, leaving an init container that does nothing and a
plugin that never shows up. Give the whole `initContainers` entry instead:

```yaml
headlamp:
  initContainers:
    - name: install-heir-web-ui-plugin
      image: ghcr.io/<your-org>/heir-web-ui-plugin:0.1.0
      imagePullPolicy: IfNotPresent
      command: ["/bin/sh", "-c"]
      args:
        - cp -r /plugins/. /headlamp/plugins/
      volumeMounts:
        - name: heir-web-ui-plugin
          mountPath: /headlamp/plugins
  # any other headlamp chart values - ingress, OIDC, resources, ... - go here too.
```

```sh
helm install my-heir . -f my-values.yaml
```

Everything else about Headlamp (ingress, OIDC, resources, service type, ...) is configured the
same way, by setting it under `headlamp:` - see the subchart's own README
(`charts/headlamp/README.md` once `helm dependency update` has fetched it, or
https://github.com/kubernetes-sigs/headlamp/tree/main/charts/headlamp) for the full list.

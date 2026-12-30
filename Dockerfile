# Builds the plugin and lays it out the way Headlamp expects under its plugins directory:
# <pluginsDir>/heir-web-ui/{main.js,package.json}. Matches what `headlamp-plugin package`/
# `extract` produce themselves (node_modules/@kinvolk/headlamp-plugin/bin/headlamp-plugin.js's
# `extract`/`createArchive`): the plugin folder's own basename ("heir-web-ui") as the
# destination folder name, `dist/main.js` and `package.json` copied in, nothing else.
#
# This image is never run as a long-lived container - charts/heir-dashboard mounts it as an
# initContainer that just copies this directory into a shared emptyDir, which the Headlamp
# container then serves plugins from. See charts/heir-dashboard/README.md for build/push/deploy.
FROM node:20-alpine AS build
WORKDIR /plugin
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM busybox:stable
COPY --from=build /plugin/dist/main.js /plugins/heir-web-ui/main.js
COPY --from=build /plugin/package.json /plugins/heir-web-ui/package.json

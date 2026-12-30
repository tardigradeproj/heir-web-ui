/*
 * Heir Console - a Headlamp plugin. All register* calls live here.
 *
 * Full reskin: registerAppTheme/registerAppLogo/registerClusterChooser make the Heir brand
 * (dark sidebar, gold accent, "<cluster> · management" pill) available as an app theme and
 * logo across all of Headlamp, matching the approved design mockup. Note that registerAppTheme
 * only *registers* a theme - Headlamp's Settings page is still where a given viewer picks it,
 * same as any other theme; this doesn't force it on for everyone automatically.
 *
 * Every one of this plugin's own routes is additionally wrapped in HeirThemeScope, a local-only
 * MUI theme (IBM Plex fonts, button/input/table styling) - this keeps the Heir pages themselves
 * on-brand even for a viewer who hasn't selected the "heir" app theme in Settings.
 */
import { registerAppLogo, registerRoute, registerSidebarEntry } from '@kinvolk/headlamp-plugin/lib';
import { registerHeirClusterChooser } from './branding/ClusterChooser';
import { HeirThemeScope } from './branding/HeirThemeScope';
import { HeirLogo } from './branding/Logo';
import { ClustersList } from './pages/ClustersList';
import { RuntimeDetail } from './pages/RuntimeDetail';
import { RuntimeEditor } from './pages/RuntimeEditor';
import { RuntimeYamlPage } from './pages/RuntimeYamlPage';
import { registerHeirTheme } from './theme';

registerHeirTheme();
registerAppLogo(HeirLogo);
registerHeirClusterChooser();

/*
 * Sidebar + routes (HANDOFF.md §5). One deliberate deviation from the handoff doc, flagged per
 * the ground rule in HANDOFF.md's header ("when this document and the CRD disagree ... flag
 * it"; the same applies to a UI-mechanics suggestion that doesn't hold up against the real
 * framework):
 *
 * HANDOFF.md §1 suggests `useClusterURL: false` for every Management page. Taken literally,
 * that puts these routes outside Headlamp's per-cluster URL/context mechanism entirely, which
 * leaves no principled way to know *which* management cluster's API to call from inside them -
 * Headlamp's `useCluster()` returns null off a cluster-scoped URL. The routes below keep the
 * default `useClusterURL: true` instead: they live at `/c/<management-cluster>/heir/clusters/...`,
 * and every K8s call in this plugin uses whichever cluster that is, exactly like Headlamp's own
 * built-in pages - Headlamp's own, unmodified cluster chooser is how that cluster gets picked.
 */

registerSidebarEntry({
  parent: null,
  name: 'heir',
  label: 'HEIR',
  url: '/heir/clusters',
  icon: 'mdi:cube-outline',
});

registerSidebarEntry({
  parent: 'heir',
  name: 'heir-clusters',
  label: 'Clusters',
  url: '/heir/clusters',
});

registerRoute({
  path: '/heir/clusters',
  sidebar: 'heir-clusters',
  name: 'heir-clusters',
  exact: true,
  component: () => (
    <HeirThemeScope>
      <ClustersList />
    </HeirThemeScope>
  ),
});

registerRoute({
  path: '/heir/clusters/create-yaml',
  sidebar: 'heir-clusters',
  name: 'heir-clusters-create-yaml',
  exact: true,
  component: () => (
    <HeirThemeScope>
      <RuntimeYamlPage mode="create" />
    </HeirThemeScope>
  ),
});

registerRoute({
  path: '/heir/clusters/create',
  sidebar: 'heir-clusters',
  name: 'heir-clusters-create',
  exact: true,
  component: () => (
    <HeirThemeScope>
      <RuntimeEditor mode="create" />
    </HeirThemeScope>
  ),
});

registerRoute({
  path: '/heir/clusters/:namespace/:name/edit-yaml',
  sidebar: 'heir-clusters',
  name: 'heir-clusters-edit-yaml',
  exact: true,
  component: () => (
    <HeirThemeScope>
      <RuntimeYamlPage mode="edit" />
    </HeirThemeScope>
  ),
});

registerRoute({
  path: '/heir/clusters/:namespace/:name/edit',
  sidebar: 'heir-clusters',
  name: 'heir-clusters-edit',
  exact: true,
  component: () => (
    <HeirThemeScope>
      <RuntimeEditor mode="edit" />
    </HeirThemeScope>
  ),
});

registerRoute({
  path: '/heir/clusters/:namespace/:name',
  sidebar: 'heir-clusters',
  name: 'heir-clusters-detail',
  exact: true,
  component: () => (
    <HeirThemeScope>
      <RuntimeDetail />
    </HeirThemeScope>
  ),
});

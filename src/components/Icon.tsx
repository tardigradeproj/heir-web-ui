import { Icon as IconifyIcon } from '@iconify/react';

export interface IconProps {
  icon: string;
  fontSize?: 'small' | 'medium' | 'large';
}

const SIZES: Record<NonNullable<IconProps['fontSize']>, number> = {
  small: 20,
  medium: 24,
  large: 32,
};

/**
 * Wraps @iconify/react's Icon (mdi:* names, e.g. "mdi:delete-outline") instead of
 * @mui/icons-material's React components. @mui/icons-material isn't in Headlamp's
 * externalization list (config/vite.config.mjs's externalModules only covers @mui/material,
 * @mui/lab and @mui/styles) - importing it bundles the real package into the plugin, and that
 * copy's internal reference to @mui/material's createSvgIcon doesn't resolve against the real
 * runtime's window.pluginLib.MuiMaterial, crashing with "Cannot read properties of undefined
 * (reading 'createSvgIcon')" the moment the plugin loads. @iconify/react is itself in that
 * externalization list (as pluginLib.Iconify) and is what Headlamp's own ActionButton and this
 * plugin's registerSidebarEntry icons already use - so it's used here too, consistently.
 */
export function Icon({ icon, fontSize = 'medium' }: IconProps) {
  const size = SIZES[fontSize];
  return <IconifyIcon icon={icon} width={size} height={size} />;
}

export default Icon;

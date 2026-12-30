import { AppLogoProps } from '@kinvolk/headlamp-plugin/lib';
import { Box } from '@mui/material';
import type { ComponentType, SVGProps } from 'react';
import HeirIconImport from './heir-icon.svg';
import HeirWordmarkImport from './heir-logo.svg';

// Vite's own ambient types declare a bare `.svg` import as `string` (its default
// asset-as-URL behavior), but this project's vite-plugin-svgr config
// (config/vite.config.mjs, `include: '**/*.svg'`) overrides that at build time for every
// `.svg` import, not just `?react`-suffixed ones - confirmed live, so the type is cast to
// match the real runtime shape rather than the stale ambient declaration.
const HeirIcon = HeirIconImport as unknown as ComponentType<SVGProps<SVGSVGElement>>;
const HeirWordmark = HeirWordmarkImport as unknown as ComponentType<SVGProps<SVGSVGElement>>;

/**
 * Heir Console's logo, registered via registerAppLogo. Both light and dark theme requests
 * render the same gold lockup - the asset is already designed to sit on both the light app bar
 * background and a dark sidebar, so there's no separate dark variant to swap in.
 *
 * Rendered as the svgr-generated React component, not an <img>: Headlamp's own vite config
 * (config/vite.config.mjs) runs vite-plugin-svgr with no `exportType` override, so a bare `.svg`
 * import's default export is a component, not a URL string - confirmed live (an `<img src=...>`
 * version of this rendered a broken image with src="[object Object]", since the component
 * reference was being stringified into the attribute).
 */
export function HeirLogo({ logoType, className, sx }: AppLogoProps) {
  const Svg = logoType === 'large' ? HeirWordmark : HeirIcon;
  return (
    <Box
      component={Svg}
      className={className}
      title="Heir"
      sx={{ width: logoType === 'large' ? 110 : 28, height: 32, ...sx }}
    />
  );
}

export default HeirLogo;

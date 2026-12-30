/**
 * Design tokens from HANDOFF.md §2, registered as a Headlamp AppTheme and re-exported so
 * plugin components can reference the same values directly (status colors, code/YAML
 * background, etc.) without re-deriving them from the MUI theme.
 */
import { registerAppTheme } from '@kinvolk/headlamp-plugin/lib';

export const tokens = {
  pageBg: '#F6F4EF',
  surface: '#FFFFFF',
  surfaceBorder: '#E7E3DA',
  appBar: '#141210',
  sidebarBg: '#1E1B16',
  sidebarText: '#D9D3C7',
  sidebarActiveBg: '#3A2F1A',
  sidebarActiveIcon: '#E2A93B',
  text: '#1B1A17',
  textMuted: '#5F5A50',
  primary: '#8C5A0A',
  brandGold: '#C8881A',
  link: '#7A4E08',
  state: {
    active: { bg: '#E3F2EA', text: '#145A37', dot: '#1E7A4C' },
    updating: { bg: '#E4ECF8', text: '#1D4380', dot: '#2B5FA8' },
    error: { bg: '#FBE6E4', text: '#8C1D16', dot: '#B3261E' },
    muted: { bg: '#ECE8DF', text: '#5F5A50', dot: '#8A8477' },
  },
  warn: { bg: '#FCF1DE', border: '#EFD3A1', text: '#6E4006' },
  code: { bg: '#1B1915', text: '#E8E1D3' },
  fontSans: "'IBM Plex Sans', sans-serif",
  fontMono: "'IBM Plex Mono', monospace",
};

export function registerHeirTheme() {
  registerAppTheme({
    name: 'heir',
    base: 'light',
    primary: tokens.primary,
    secondary: tokens.brandGold,
    text: { primary: tokens.text },
    link: { color: tokens.link },
    background: {
      default: tokens.pageBg,
      surface: tokens.surface,
      muted: tokens.pageBg,
    },
    sidebar: {
      background: tokens.sidebarBg,
      color: tokens.sidebarText,
      selectedBackground: tokens.sidebarActiveBg,
      selectedColor: tokens.sidebarActiveIcon,
      actionBackground: tokens.sidebarActiveBg,
    },
    navbar: {
      background: tokens.appBar,
      color: tokens.sidebarText,
    },
    radius: 6,
    buttonTextTransform: 'none',
    fontFamily: ['IBM Plex Sans', 'sans-serif'],
  });
}

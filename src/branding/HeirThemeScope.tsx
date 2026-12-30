import { createTheme, StyledEngineProvider, ThemeProvider, useTheme } from '@mui/material/styles';
import { useEffect, useMemo } from 'react';
import { tokens } from '../theme';

/**
 * Loads IBM Plex Sans/Mono (the mockups' fonts - heir-console-handoff/screens/*.html all link
 * the same Google Fonts URL) once per page load. A <link> tag only makes the font *available*;
 * it doesn't change how Headlamp's own text renders, since Headlamp's own CSS never references
 * 'IBM Plex Sans' by name - only elements that ask for it (ours) pick it up.
 */
function useIBMPlexFonts() {
  useEffect(() => {
    const id = 'heir-console-ibm-plex-fonts';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
  }, []);
}

/**
 * Builds the local MUI theme by extending whichever theme Headlamp's own ThemeProvider is
 * currently providing above us - `createTheme(outerTheme, overrides)` deep-merges, rather than
 * replacing it outright. That matters because Headlamp augments MUI's palette with its own
 * custom keys (`palette.headerStyle`, `.tables`, `.clusterChooser`, ...) that shared components
 * like SectionBox/ObjectEventList read directly (SectionHeader.tsx:
 * `theme.palette.headerStyle[headerStyle]`) - a bare `createTheme({...})` built from scratch
 * leaves those keys undefined, which crashed every page using ObjectEventList (the Events tab)
 * with "Cannot read properties of undefined (reading 'subsection')", confirmed live. Extending
 * the ambient theme keeps every Headlamp-internal extension intact; only the keys listed below
 * get overridden with Heir's own tokens.
 */
function useHeirMuiTheme() {
  const outerTheme = useTheme();
  return useMemo(
    () =>
      createTheme(outerTheme, {
        palette: {
          mode: 'light',
          primary: { main: tokens.primary, contrastText: '#fff' },
          error: { main: tokens.state.error.dot },
          text: { primary: tokens.text, secondary: tokens.textMuted },
          background: { default: tokens.pageBg, paper: tokens.surface },
          divider: tokens.surfaceBorder,
        },
        shape: { borderRadius: 6 },
        typography: {
          fontFamily: tokens.fontSans,
          button: { textTransform: 'none', fontWeight: 600 },
        },
        components: {
          MuiButton: {
            // The mockup has exactly one contained (primary) button per screen - Create,
            // Explore, Issue token - and every other action (Cancel, Edit Config, Edit YAML,
            // Kubeconfig, Create from YAML, ...) is outlined. No call site in this codebase
            // passes variant="text" on purpose, so defaulting to "outlined" fixes every button
            // that omitted a variant - previously falling back to MUI's own unstyled "text"
            // variant, rendering as plain colored text with no border/background at all
            // (confirmed live: Kubeconfig/Edit Config/Edit YAML/Create from YAML all looked
            // like bare links instead of the mockup's bordered white buttons).
            defaultProps: { variant: 'outlined', disableElevation: true },
            styleOverrides: {
              root: { height: 38, borderRadius: 6, fontSize: 13 },
              sizeSmall: { height: 32, fontSize: 12 },
              outlined: { borderColor: '#CFC9BC', color: tokens.text, backgroundColor: '#fff' },
              outlinedPrimary: { borderColor: '#CFC9BC', color: tokens.text },
              text: { color: tokens.link },
            },
          },
          MuiIconButton: {
            styleOverrides: {
              root: { borderRadius: 6 },
            },
          },
          MuiTextField: {
            defaultProps: { size: 'small' },
          },
          MuiOutlinedInput: {
            styleOverrides: {
              root: { borderRadius: 6, backgroundColor: '#fff', fontSize: 13 },
              notchedOutline: { borderColor: '#CFC9BC' },
            },
          },
          MuiSelect: {
            defaultProps: { size: 'small' },
          },
          MuiPaper: {
            styleOverrides: {
              root: { backgroundImage: 'none' },
            },
          },
          MuiTableCell: {
            styleOverrides: {
              root: { borderColor: tokens.surfaceBorder, fontSize: 13 },
              head: {
                backgroundColor: '#FAF8F3',
                color: tokens.textMuted,
                fontSize: 12,
                fontWeight: 600,
              },
            },
          },
          MuiChip: {
            styleOverrides: {
              root: { borderRadius: 12, fontWeight: 600 },
            },
          },
        },
      }),
    [outerTheme]
  );
}

export function HeirThemeScope({ children }: { children: React.ReactNode }) {
  useIBMPlexFonts();
  const heirMuiTheme = useHeirMuiTheme();
  return (
    <StyledEngineProvider injectFirst>
      <ThemeProvider theme={heirMuiTheme}>{children}</ThemeProvider>
    </StyledEngineProvider>
  );
}

export default HeirThemeScope;

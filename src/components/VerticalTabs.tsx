import { Box } from '@mui/material';
import { ReactNode } from 'react';
import { tokens } from '../theme';

export interface VerticalTabDef {
  id: string;
  label: string;
  content: ReactNode;
  /** Shows a red dot next to the tab label - HANDOFF.md §5.2 "a tab with a validation error". */
  hasError?: boolean;
}

export interface VerticalTabsProps {
  tabs: VerticalTabDef[];
  value: string;
  onChange: (id: string) => void;
}

/** The Create/Edit Runtime left-hand vertical tab list + content panel (HANDOFF.md §5.2). */
export function VerticalTabs({ tabs, value, onChange }: VerticalTabsProps) {
  const active = tabs.find(t => t.id === value) ?? tabs[0];

  return (
    <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start' }}>
      <Box
        component="nav"
        aria-label="Runtime configuration sections"
        sx={{
          width: 200,
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 0.25,
        }}
      >
        {tabs.map(tab => {
          const isActive = tab.id === active.id;
          return (
            <Box
              key={tab.id}
              component="button"
              type="button"
              onClick={() => onChange(tab.id)}
              sx={{
                all: 'unset',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                px: 1.5,
                py: 1,
                borderRadius: 1,
                fontFamily: tokens.fontSans,
                fontSize: 14,
                fontWeight: isActive ? 600 : 400,
                color: isActive ? tokens.text : tokens.textMuted,
                bgcolor: isActive ? tokens.surface : 'transparent',
                borderLeft: `3px solid ${isActive ? tokens.brandGold : 'transparent'}`,
                '&:hover': { bgcolor: tokens.surface },
              }}
            >
              <span>{tab.label}</span>
              {tab.hasError && (
                <Box
                  component="span"
                  aria-label="Has validation errors"
                  sx={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    bgcolor: tokens.state.error.dot,
                    flexShrink: 0,
                  }}
                />
              )}
            </Box>
          );
        })}
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>{active.content}</Box>
    </Box>
  );
}

export default VerticalTabs;

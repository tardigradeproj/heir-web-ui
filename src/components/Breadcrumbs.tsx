import { Box, Typography } from '@mui/material';
import { Fragment } from 'react';
import { tokens } from '../theme';

export interface Crumb {
  label: string;
  onClick?: () => void;
}

/** Breadcrumb trail used in place of a plain "back" link/button across every page header. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 1, mb: 1 }}>
      {items.map((item, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <Typography variant="body2" sx={{ color: tokens.textMuted, fontSize: 13 }}>
              /
            </Typography>
          )}
          {item.onClick ? (
            <Box
              component="a"
              onClick={item.onClick}
              sx={{ cursor: 'pointer', color: tokens.link, fontSize: 13 }}
            >
              {item.label}
            </Box>
          ) : (
            <Typography variant="body2" sx={{ color: tokens.textMuted, fontSize: 13 }}>
              {item.label}
            </Typography>
          )}
        </Fragment>
      ))}
    </Box>
  );
}

export default Breadcrumbs;

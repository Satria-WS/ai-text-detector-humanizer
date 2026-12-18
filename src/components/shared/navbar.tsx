/**
 * Top navigation bar linking between the Studio workspace (`/`) and History (`/history`).
 */
'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import HistoryIcon from '@mui/icons-material/History';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import { AppBar, Box, Button, Container, Stack, Toolbar, Typography } from '@mui/material';

function NavLinksFallback() {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexShrink: 0 }}>
      <Button
        component={Link}
        nativeButton={false}
        href="/"
        variant="text"
        color="inherit"
        size="small"
        startIcon={<ManageSearchIcon />}
      >
        Workspace
      </Button>
      <Button
        component={Link}
        nativeButton={false}
        href="/history"
        variant="text"
        color="inherit"
        size="small"
        startIcon={<HistoryIcon />}
      >
        History
      </Button>
    </Stack>
  );
}

function NavLinks() {
  const pathname = usePathname();
  const isHistory = pathname === '/history' || pathname.startsWith('/history/');

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexShrink: 0 }}>
      <Button
        component={Link}
        nativeButton={false}
        href="/"
        variant={!isHistory ? 'contained' : 'text'}
        color={!isHistory ? 'primary' : 'inherit'}
        size="small"
        startIcon={<ManageSearchIcon />}
      >
        Workspace
      </Button>
      <Button
        component={Link}
        nativeButton={false}
        href="/history"
        variant={isHistory ? 'contained' : 'text'}
        color={isHistory ? 'primary' : 'inherit'}
        size="small"
        startIcon={<HistoryIcon />}
      >
        History
      </Button>
    </Stack>
  );
}

export function Navbar() {
  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{
        borderBottom: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 2, minHeight: 64 }}>
          <Stack
            component={Link}
            href="/"
            direction="row"
            spacing={1.25}
            sx={{
              alignItems: 'center',
              textDecoration: 'none',
              color: 'text.primary',
              flexGrow: 1,
              minWidth: 0,
            }}
          >
            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 36,
                height: 36,
                borderRadius: 2,
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                flexShrink: 0,
              }}
            >
              <AutoFixHighIcon fontSize="small" />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="subtitle1"
                sx={{ fontWeight: 700, lineHeight: 1.2 }}
                noWrap
              >
                AI Text Studio
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: { xs: 'none', sm: 'block' }, lineHeight: 1.2 }}
                noWrap
              >
                Detector &amp; Humanizer
              </Typography>
            </Box>
          </Stack>

          <Suspense fallback={<NavLinksFallback />}>
            <NavLinks />
          </Suspense>
        </Toolbar>
      </Container>
    </AppBar>
  );
}

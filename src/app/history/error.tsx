'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Alert, AlertTitle, Button, Paper, Stack } from '@mui/material';

export default function HistoryError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error('[history] Route error:', error);
  }, [error]);

  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Stack spacing={2}>
        <Alert severity="error">
          <AlertTitle>Could not load history</AlertTitle>
          An unexpected error occurred while reading saved records. Please try again.
        </Alert>

        <Stack direction="row" spacing={1.5}>
          <Button variant="contained" onClick={() => retry()}>
            Try again
          </Button>
          <Button component={Link} nativeButton={false} href="/" variant="outlined">
            Back to Workspace
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
}

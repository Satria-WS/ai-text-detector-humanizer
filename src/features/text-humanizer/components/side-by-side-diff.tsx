/**
 * Side-by-side (stacked on mobile) original vs. rewritten text view.
 */
'use client';

import { Box, Paper, Stack, Typography } from '@mui/material';

export interface SideBySideDiffProps {
  /** Original input text. */
  original: string;
  /** Rewritten text from the humanizer. */
  rewritten: string;
}

function TextPane({
  title,
  content,
  tone,
}: {
  title: string;
  content: string;
  tone: 'original' | 'rewritten';
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        flex: 1,
        minWidth: 0,
        backgroundColor: tone === 'rewritten' ? 'action.hover' : 'transparent',
      }}
    >
      <Typography variant="subtitle2" gutterBottom color={tone === 'rewritten' ? 'primary' : 'text.secondary'}>
        {title}
      </Typography>
      <Typography
        variant="body2"
        sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7, wordBreak: 'break-word' }}
      >
        {content}
      </Typography>
    </Paper>
  );
}

export function SideBySideDiff({ original, rewritten }: SideBySideDiffProps) {
  return (
    <Stack
      direction={{ xs: 'column', md: 'row' }}
      spacing={2}
      sx={{ alignItems: 'stretch' }}
    >
      <Box sx={{ display: 'flex', flex: 1, minWidth: 0 }}>
        <TextPane title="Original" content={original} tone="original" />
      </Box>
      <Box sx={{ display: 'flex', flex: 1, minWidth: 0 }}>
        <TextPane title="Rewritten" content={rewritten} tone="rewritten" />
      </Box>
    </Stack>
  );
}
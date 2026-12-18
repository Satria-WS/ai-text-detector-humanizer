import { Box, Paper, Skeleton, Stack } from '@mui/material';

export default function HistoryLoading() {
  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
      >
        <Box>
          <Skeleton variant="text" width={280} height={42} />
          <Skeleton variant="text" width={220} height={24} />
        </Box>
        <Stack direction="row" spacing={1}>
          <Skeleton variant="rounded" width={96} height={32} />
          <Skeleton variant="rounded" width={96} height={32} />
          <Skeleton variant="rounded" width={116} height={32} />
        </Stack>
      </Stack>

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack spacing={1.5}>
          {[0, 1, 2, 3, 4].map((row) => (
            <Skeleton key={row} variant="rounded" height={44} />
          ))}
        </Stack>
      </Paper>
    </Stack>
  );
}

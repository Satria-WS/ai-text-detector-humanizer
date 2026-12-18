import { Paper, Skeleton, Stack } from '@mui/material';

export default function HistoryDetailLoading() {
  return (
    <Stack spacing={2.5}>
      <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'space-between' }}>
        <Skeleton variant="rounded" width={140} height={32} />
        <Skeleton variant="rounded" width={130} height={32} />
      </Stack>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2.5}>
          <Stack direction="row" spacing={2}>
            <Skeleton variant="rounded" width={120} height={84} />
            <Stack spacing={1} sx={{ flexGrow: 1 }}>
              <Skeleton variant="text" width="45%" height={28} />
              <Skeleton variant="text" width="85%" height={22} />
              <Skeleton variant="text" width="70%" height={22} />
            </Stack>
          </Stack>
          <Skeleton variant="rounded" height={110} />
          <Skeleton variant="rounded" height={140} />
        </Stack>
      </Paper>
    </Stack>
  );
}

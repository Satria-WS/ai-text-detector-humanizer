'use client';

import Link from 'next/link';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import { Button } from '@mui/material';
import { EmptyState } from '@/components/shared/empty-state';

export default function HistoryNotFound() {
  return (
    <EmptyState
      icon={<SearchOffIcon />}
      title="History record not found"
      description="This record may have been deleted or the link is invalid."
      action={
        <Button component={Link} nativeButton={false} href="/history" variant="contained">
          Back to History
        </Button>
      }
    />
  );
}

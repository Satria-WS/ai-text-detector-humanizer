import { Suspense } from 'react';
import { HistoryTable, type HistoryRecordType } from '@/features/history';
import { deleteRecord } from '@/features/history/server/actions/delete-record';
import { getHistory } from '@/features/history/server/queries/get-history';
import HistoryLoading from './loading';

interface HistoryPageProps {
  searchParams: Promise<{ page?: string; filter?: string }>;
}

function parseFilter(raw?: string): 'all' | HistoryRecordType {
  if (raw === 'detection' || raw === 'humanization') return raw;
  return 'all';
}

function parsePage(raw?: string): number {
  const num = Number(raw);
  return Number.isFinite(num) && num >= 1 ? Math.floor(num) : 1;
}

async function HistoryContent({ searchParams }: HistoryPageProps) {
  const resolved = await searchParams;
  const activeFilter = parseFilter(resolved.filter);
  const page = parsePage(resolved.page);

  const data = await getHistory({
    page,
    pageSize: 15,
    filter: activeFilter,
  });

  return (
    <HistoryTable
      data={data}
      activeFilter={activeFilter}
      onDeleteRecord={deleteRecord}
    />
  );
}

export default function HistoryPage({ searchParams }: HistoryPageProps) {
  return (
    <Suspense fallback={<HistoryLoading />}>
      <HistoryContent searchParams={searchParams} />
    </Suspense>
  );
}

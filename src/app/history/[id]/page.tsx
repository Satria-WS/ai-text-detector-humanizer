import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { HistoryDetailCard } from '@/features/history';
import { deleteRecord } from '@/features/history/server/actions/delete-record';
import { getHistoryById } from '@/features/history/server/queries/get-history-by-id';
import HistoryDetailLoading from './loading';

interface HistoryDetailPageProps {
  params: Promise<{ id: string }>;
}

async function HistoryDetailContent({ params }: HistoryDetailPageProps) {
  const { id } = await params;
  const detail = await getHistoryById(id);

  if (!detail) {
    notFound();
  }

  return <HistoryDetailCard detail={detail} onDeleteRecord={deleteRecord} />;
}

export default function HistoryDetailPage({ params }: HistoryDetailPageProps) {
  return (
    <Suspense fallback={<HistoryDetailLoading />}>
      <HistoryDetailContent params={params} />
    </Suspense>
  );
}

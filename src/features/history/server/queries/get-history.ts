/**
 * Server-only paginated history query combining detection and humanization records.
 */
import 'server-only';
import { prisma } from '@/lib/db';
import type {
  HistoryListItem,
  HistoryRecordType,
  PaginatedHistoryResult,
} from '../../types/history.types';
import {
  detectionToListItem,
  humanizationToListItem,
  mapDetectionRecord,
  mapHumanizationRecord,
} from '../mappers';

export interface GetHistoryOptions {
  page?: number;
  pageSize?: number;
  filter?: 'all' | HistoryRecordType;
}

const DEFAULT_PAGE_SIZE = 15;
const MAX_PAGE_SIZE = 50;

/**
 * Fetch paginated history records ordered newest-first, mapped into clean
 * domain summary items without raw `*Json` fields.
 */
export async function getHistory(
  options: GetHistoryOptions = {},
): Promise<PaginatedHistoryResult> {
  const page = Math.max(1, Math.floor(options.page ?? 1));
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, Math.floor(options.pageSize ?? DEFAULT_PAGE_SIZE)),
  );
  const filter = options.filter ?? 'all';
  const fetchLimit = page * pageSize;

  const includeDetections = filter === 'all' || filter === 'detection';
  const includeHumanizations = filter === 'all' || filter === 'humanization';

  const [detectionCount, humanizationCount, detections, humanizations] =
    await Promise.all([
      includeDetections ? prisma.detectionRecord.count() : Promise.resolve(0),
      includeHumanizations ? prisma.humanizationRecord.count() : Promise.resolve(0),
      includeDetections
        ? prisma.detectionRecord.findMany({
            orderBy: { createdAt: 'desc' },
            take: fetchLimit,
          })
        : Promise.resolve([]),
      includeHumanizations
        ? prisma.humanizationRecord.findMany({
            orderBy: { createdAt: 'desc' },
            take: fetchLimit,
            include: {
              sourceDetection: {
                select: { id: true, score: true, label: true },
              },
            },
          })
        : Promise.resolve([]),
    ]);

  const merged: HistoryListItem[] = [
    ...detections.map((row) => detectionToListItem(mapDetectionRecord(row))),
    ...humanizations.map((row) => humanizationToListItem(mapHumanizationRecord(row))),
  ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const totalCount = detectionCount + humanizationCount;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: merged.slice(start, start + pageSize),
    totalCount,
    page: safePage,
    pageSize,
    totalPages,
  };
}

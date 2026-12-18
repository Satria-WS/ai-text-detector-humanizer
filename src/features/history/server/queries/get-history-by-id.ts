/**
 * Server-only query to fetch a single detection or humanization record by ID.
 */
import 'server-only';
import { prisma } from '@/lib/db';
import type { HistoryDetailRecord, HistoryRecordType } from '../../types/history.types';
import { mapDetectionRecord, mapHumanizationRecord } from '../mappers';

/**
 * Fetch a single saved record by `id` (optionally narrowed by `recordType`)
 * and map `*Json` columns into clean domain objects.
 */
export async function getHistoryById(
  id: string,
  recordType?: HistoryRecordType,
): Promise<HistoryDetailRecord | null> {
  const trimmedId = id.trim();
  if (!trimmedId) return null;

  if (recordType !== 'humanization') {
    const detection = await prisma.detectionRecord.findUnique({
      where: { id: trimmedId },
    });
    if (detection) {
      return {
        recordType: 'detection',
        record: mapDetectionRecord(detection),
      };
    }
  }

  if (recordType !== 'detection') {
    const humanization = await prisma.humanizationRecord.findUnique({
      where: { id: trimmedId },
      include: {
        sourceDetection: {
          select: { id: true, score: true, label: true },
        },
      },
    });
    if (humanization) {
      return {
        recordType: 'humanization',
        record: mapHumanizationRecord(humanization),
      };
    }
  }

  return null;
}

'use server';

import 'server-only';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { truncateText } from '@/lib/utils';
import type { ActionResponse } from '@/types/action-response';
import { saveDetectionInputSchema } from '../../schemas/history-schema';
import type { HistoryDetectionItem, SaveDetectionInput } from '../../types/history.types';
import { mapDetectionRecord } from '../mappers';

/**
 * Persist a detection result in SQLite/Postgres, storing only a truncated
 * 500-character preview of the analyzed text.
 */
export async function saveDetection(
  input: SaveDetectionInput,
): Promise<ActionResponse<HistoryDetectionItem>> {
  const parsed = saveDetectionInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: 'Validation failed.',
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const data = parsed.data;
    const created = await prisma.detectionRecord.create({
      data: {
        inputType: data.inputType,
        fileName: data.fileName,
        wordCount: data.wordCount,
        score: data.score,
        label: data.label,
        confidence: data.confidence,
        summary: data.summary,
        signalsJson: JSON.stringify(data.signals),
        flaggedParagraphsJson: JSON.stringify(data.flaggedParagraphs),
        statsJson: JSON.stringify(data.stats),
        excerptPreview: truncateText(data.excerptText, 500),
        analysisMethod: data.analysisMethod,
        modelUsed: data.modelUsed,
      },
    });

    revalidatePath('/history');

    return {
      success: true,
      message: 'Detection saved to history.',
      data: mapDetectionRecord(created),
    };
  } catch (error) {
    console.error('[history/saveDetection] Failed:', error);
    return {
      success: false,
      message: 'Failed to save detection record.',
    };
  }
}

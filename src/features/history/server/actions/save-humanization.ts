'use server';

import 'server-only';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { truncateText } from '@/lib/utils';
import type { ActionResponse } from '@/types/action-response';
import { saveHumanizationInputSchema } from '../../schemas/history-schema';
import type {
  HistoryHumanizationItem,
  SaveHumanizationInput,
} from '../../types/history.types';
import { mapHumanizationRecord } from '../mappers';

/**
 * Persist a humanization result in SQLite/Postgres, storing only truncated
 * 500-character input/output previews.
 */
export async function saveHumanization(
  input: SaveHumanizationInput,
): Promise<ActionResponse<HistoryHumanizationItem>> {
  const parsed = saveHumanizationInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: 'Validation failed.',
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const data = parsed.data;

    let verifiedSourceId: string | null = null;
    if (data.sourceDetectionId) {
      const existingSource = await prisma.detectionRecord.findUnique({
        where: { id: data.sourceDetectionId },
        select: { id: true },
      });
      verifiedSourceId = existingSource?.id ?? null;
    }

    const created = await prisma.humanizationRecord.create({
      data: {
        sourceDetectionId: verifiedSourceId,
        inputType: data.inputType,
        fileName: data.fileName,
        language: data.language,
        tone: data.tone,
        intensity: data.intensity,
        changesJson: JSON.stringify(data.changes),
        warningsJson: JSON.stringify(data.warnings),
        beforeStatsJson: JSON.stringify(data.beforeStats),
        afterStatsJson: JSON.stringify(data.afterStats),
        inputPreview: truncateText(data.inputText, 500),
        outputPreview: truncateText(data.outputText, 500),
        modelUsed: data.modelUsed,
      },
      include: {
        sourceDetection: {
          select: { id: true, score: true, label: true },
        },
      },
    });

    revalidatePath('/history');

    return {
      success: true,
      message: 'Humanization saved to history.',
      data: mapHumanizationRecord(created),
    };
  } catch (error) {
    console.error('[history/saveHumanization] Failed:', error);
    return {
      success: false,
      message: 'Failed to save humanization record.',
    };
  }
}

'use server';

import 'server-only';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import type { ActionResponse } from '@/types/action-response';
import { deleteRecordInputSchema } from '../../schemas/history-schema';
import type { DeleteRecordInput } from '../../types/history.types';

/**
 * Delete a detection or humanization record from history.
 */
export async function deleteRecord(
  input: DeleteRecordInput,
): Promise<ActionResponse<null>> {
  const parsed = deleteRecordInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: 'Invalid record identifier.',
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const { id, recordType } = parsed.data;
    const outcome =
      recordType === 'detection'
        ? await prisma.detectionRecord.deleteMany({ where: { id } })
        : await prisma.humanizationRecord.deleteMany({ where: { id } });

    if (outcome.count === 0) {
      return {
        success: false,
        message: 'Record not found or already deleted.',
      };
    }

    revalidatePath('/history');
    revalidatePath(`/history/${id}`);

    return {
      success: true,
      message: 'Record deleted from history.',
      data: null,
    };
  } catch (error) {
    console.error('[history/deleteRecord] Failed:', error);
    return {
      success: false,
      message: 'Failed to delete history record.',
    };
  }
}

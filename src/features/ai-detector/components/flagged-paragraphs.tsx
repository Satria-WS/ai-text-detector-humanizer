/**
 * List of paragraph excerpts that most influenced the detection score.
 */
'use client';

import FormatQuoteIcon from '@mui/icons-material/FormatQuote';
import { Box, Paper, Typography } from '@mui/material';
import type { FlaggedParagraph } from '../types/detection.types';

export interface FlaggedParagraphsProps {
  paragraphs: FlaggedParagraph[];
}

export function FlaggedParagraphs({ paragraphs }: FlaggedParagraphsProps) {
  if (paragraphs.length === 0) return null;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      {paragraphs.map((paragraph, index) => (
        <Paper
          key={`${index}-${paragraph.excerpt.slice(0, 24)}`}
          variant="outlined"
          sx={{ p: 1.5, display: 'flex', gap: 1.25 }}
        >
          <FormatQuoteIcon fontSize="small" color="disabled" sx={{ mt: 0.25 }} />
          <Box>
            <Typography variant="body2" sx={{ fontStyle: 'italic', whiteSpace: 'pre-wrap' }}>
              “{paragraph.excerpt}”
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
              {paragraph.reason}
            </Typography>
          </Box>
        </Paper>
      ))}
    </Box>
  );
}
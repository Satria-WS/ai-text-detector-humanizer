/**
 * Circular score gauge with calibrated label and confidence chip.
 */
'use client';

import { Box, Chip, CircularProgress, Typography } from '@mui/material';
import type {
  DetectionConfidence,
  DetectionLabel,
} from '../types/detection.types';

const LABEL_META: Record<
  DetectionLabel,
  { text: string; color: 'success' | 'warning' | 'error' }
> = {
  LIKELY_HUMAN: { text: 'Likely Human', color: 'success' },
  MIXED: { text: 'Mixed', color: 'warning' },
  LIKELY_AI: { text: 'Likely AI', color: 'error' },
};

const CONFIDENCE_TEXT: Record<DetectionConfidence, string> = {
  LOW: 'Low confidence',
  MEDIUM: 'Medium confidence',
  HIGH: 'High confidence',
};

export interface ScoreGaugeProps {
  score: number;
  label: DetectionLabel;
  confidence: DetectionConfidence;
}

export function ScoreGauge({ score, label, confidence }: ScoreGaugeProps) {
  const meta = LABEL_META[label];

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1.5,
      }}
    >
      <Box sx={{ position: 'relative', display: 'inline-flex' }}>
        <CircularProgress
          variant="determinate"
          value={score}
          size={120}
          thickness={5}
          color={meta.color}
        />
        <Box
          sx={{
            top: 0,
            left: 0,
            bottom: 0,
            right: 0,
            position: 'absolute',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Typography variant="h4" component="div" sx={{ fontWeight: 700 }}>
            {score}
          </Typography>
        </Box>
      </Box>

      <Chip label={meta.text} color={meta.color} size="small" />
      <Typography variant="caption" color="text.secondary">
        {CONFIDENCE_TEXT[confidence]}
      </Typography>
    </Box>
  );
}
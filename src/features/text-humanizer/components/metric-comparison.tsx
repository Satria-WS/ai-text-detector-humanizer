/**
 * Before/after deterministic metric comparison for the humanizer result.
 */
'use client';

import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import TrendingFlatIcon from '@mui/icons-material/TrendingFlat';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { Box, Paper, Stack, Typography } from '@mui/material';
import type { StatsComparison } from '../types/humanizer.types';

export interface MetricComparisonProps {
  /** Before/after deterministic stats returned by `/api/humanize`. */
  comparison: StatsComparison;
}

interface MetricRow {
  label: string;
  before: number;
  after: number;
  /** Whether an increase is generally a good thing (burstiness). */
  higherIsBetter?: boolean;
}

/** Format a delta with an explicit sign. */
function formatDelta(delta: number): string {
  const rounded = Math.round(delta * 100) / 100;
  if (rounded === 0) return '±0';
  return rounded > 0 ? `+${rounded}` : `${rounded}`;
}

export function MetricComparison({ comparison }: MetricComparisonProps) {
  const rows: MetricRow[] = [
    { label: 'Words', before: comparison.before.wordCount, after: comparison.after.wordCount },
    { label: 'Sentences', before: comparison.before.sentenceCount, after: comparison.after.sentenceCount },
    {
      label: 'Avg words / sentence',
      before: comparison.before.avgWordsPerSentence,
      after: comparison.after.avgWordsPerSentence,
    },
    {
      label: 'Burstiness (sentence length variation)',
      before: comparison.before.sentenceLengthVariation,
      after: comparison.after.sentenceLengthVariation,
      higherIsBetter: true,
    },
  ];

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Typography variant="subtitle2" gutterBottom>
        Metric comparison
      </Typography>
      <Stack spacing={1}>
        {rows.map((row) => {
          const delta = row.after - row.before;
          const unchanged = Math.round(delta * 100) / 100 === 0;
          const improved = row.higherIsBetter ? delta > 0 : delta < 0;
          const color = unchanged
            ? 'text.secondary'
            : improved
              ? 'success.main'
              : 'text.primary';
          const TrendIcon = unchanged
            ? TrendingFlatIcon
            : delta > 0
              ? TrendingUpIcon
              : TrendingDownIcon;

          return (
            <Box
              key={row.label}
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr 1fr 1fr' },
                gap: 1,
                alignItems: 'center',
              }}
            >
              <Typography variant="body2" color="text.secondary">
                {row.label}
              </Typography>
              <Typography variant="body2">
                <Box component="span" sx={{ color: 'text.secondary', fontSize: 12, mr: 0.5 }}>
                  before
                </Box>
                {row.before}
              </Typography>
              <Typography variant="body2">
                <Box component="span" sx={{ color: 'text.secondary', fontSize: 12, mr: 0.5 }}>
                  after
                </Box>
                {row.after}
              </Typography>
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color }}>
                <TrendIcon fontSize="small" />
                <Typography variant="body2" sx={{ color: 'inherit' }}>
                  {formatDelta(delta)}
                </Typography>
              </Stack>
            </Box>
          );
        })}
      </Stack>
    </Paper>
  );
}
/**
 * List of heuristic/LLM signals supporting the detection verdict.
 */
'use client';

import HelpIcon from '@mui/icons-material/Help';
import PersonIcon from '@mui/icons-material/Person';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import { Box, Chip, List, ListItem, ListItemIcon, ListItemText, Typography } from '@mui/material';
import type { DetectionSignal, SignalDirection } from '../types/detection.types';

const DIRECTION_META: Record<
  SignalDirection,
  {
    icon: typeof SmartToyIcon;
    color: 'error' | 'success' | 'default';
    chipLabel: string;
  }
> = {
  AI_LIKE: { icon: SmartToyIcon, color: 'error', chipLabel: 'AI-like' },
  HUMAN_LIKE: { icon: PersonIcon, color: 'success', chipLabel: 'Human-like' },
  NEUTRAL: { icon: HelpIcon, color: 'default', chipLabel: 'Neutral' },
};

export interface SignalListProps {
  signals: DetectionSignal[];
}

export function SignalList({ signals }: SignalListProps) {
  if (signals.length === 0) return null;

  return (
    <List dense disablePadding>
      {signals.map((signal, index) => {
        const meta = DIRECTION_META[signal.direction];
        const Icon = meta.icon;

        return (
          <ListItem
            key={`${signal.name}-${index}`}
            alignItems="flex-start"
            disableGutters
            sx={{ py: 1 }}
          >
            <ListItemIcon sx={{ minWidth: 36, mt: 0.25 }}>
              <Icon fontSize="small" color={meta.color === 'default' ? 'disabled' : meta.color} />
            </ListItemIcon>
            <ListItemText
              disableTypography
              primary={
                <Box
                  sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}
                >
                  <Typography variant="subtitle2" component="span">
                    {signal.name}
                  </Typography>
                  <Chip label={meta.chipLabel} size="small" color={meta.color} variant="outlined" />
                </Box>
              }
              secondary={
                <Typography
                  variant="body2"
                  color="text.secondary"
                  component="span"
                  sx={{ display: 'block', mt: 0.25 }}
                >
                  {signal.description}
                </Typography>
              }
            />
          </ListItem>
        );
      })}
    </List>
  );
}

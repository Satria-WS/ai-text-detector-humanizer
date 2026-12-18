/**
 * Tone / language / intensity controls for the humanizer panel.
 */
'use client';

import {
  Box,
  FormControlLabel,
  Switch,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import type {
  HumanizeOptions,
  HumanizerIntensity,
  HumanizerLanguage,
  HumanizerTone,
} from '../types/humanizer.types';

export interface ToneControlsProps {
  /** Current option values. */
  value: HumanizeOptions;
  /** Called with the full updated options object on any change. */
  onChange: (options: HumanizeOptions) => void;
  /** Disables all controls (e.g. while a rewrite is running). */
  disabled?: boolean;
}

const LANGUAGE_OPTIONS: { value: HumanizerLanguage; label: string }[] = [
  { value: 'id', label: 'Indonesia' },
  { value: 'en', label: 'English' },
];

const TONE_OPTIONS: { value: HumanizerTone; label: string }[] = [
  { value: 'casual', label: 'Casual' },
  { value: 'semi-formal', label: 'Semi-formal' },
  { value: 'formal-natural', label: 'Formal (natural)' },
];

const INTENSITY_OPTIONS: { value: HumanizerIntensity; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'medium', label: 'Medium' },
  { value: 'strong', label: 'Strong' },
];

export function ToneControls({ value, onChange, disabled = false }: ToneControlsProps) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box>
        <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
          Output language
        </Typography>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={value.language}
          onChange={(_, next: HumanizerLanguage | null) => {
            if (next) onChange({ ...value, language: next });
          }}
          disabled={disabled}
        >
          {LANGUAGE_OPTIONS.map((option) => (
            <ToggleButton key={option.value} value={option.value}>
              {option.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Box>

      <Box>
        <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
          Tone (register is locked for the rewrite)
        </Typography>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={value.tone}
          onChange={(_, next: HumanizerTone | null) => {
            if (next) onChange({ ...value, tone: next });
          }}
          disabled={disabled}
        >
          {TONE_OPTIONS.map((option) => (
            <ToggleButton key={option.value} value={option.value}>
              {option.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Box>

      <Box>
        <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
          Intensity (how aggressively the style is transformed)
        </Typography>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={value.intensity}
          onChange={(_, next: HumanizerIntensity | null) => {
            if (next) onChange({ ...value, intensity: next });
          }}
          disabled={disabled}
        >
          {INTENSITY_OPTIONS.map((option) => (
            <ToggleButton key={option.value} value={option.value}>
              {option.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Box>

      <FormControlLabel
        control={
          <Switch
            checked={value.preserveFacts}
            onChange={(event) =>
              onChange({ ...value, preserveFacts: event.target.checked })
            }
            disabled={disabled}
          />
        }
        label={
          <Typography variant="body2">
            Strictly preserve facts (numbers, years, %, URLs, names)
          </Typography>
        }
      />
    </Box>
  );
}
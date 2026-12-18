/**
 * Detailed view card for a single saved detection or humanization record.
 */
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import FormatQuoteIcon from '@mui/icons-material/FormatQuote';
import HelpIcon from '@mui/icons-material/Help';
import LinkIcon from '@mui/icons-material/Link';
import PersonIcon from '@mui/icons-material/Person';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { formatDateId } from '@/lib/utils';
import type { ActionResponse } from '@/types/action-response';
import type {
  DeleteRecordInput,
  HistoryDetailRecord,
  HistoryDetectionItem,
  HistoryDetectionLabel,
  HistoryHumanizationItem,
  HistorySignalDirection,
  HistoryTextStats,
} from '../types/history.types';

export interface HistoryDetailCardProps {
  detail: HistoryDetailRecord;
  onDeleteRecord: (input: DeleteRecordInput) => Promise<ActionResponse<null>>;
}

const LABEL_META: Record<
  HistoryDetectionLabel,
  { text: string; color: 'success' | 'warning' | 'error' }
> = {
  LIKELY_HUMAN: { text: 'Likely Human', color: 'success' },
  MIXED: { text: 'Mixed', color: 'warning' },
  LIKELY_AI: { text: 'Likely AI', color: 'error' },
};

const SIGNAL_META: Record<
  HistorySignalDirection,
  { icon: typeof SmartToyIcon; color: 'error' | 'success' | 'default'; label: string }
> = {
  AI_LIKE: { icon: SmartToyIcon, color: 'error', label: 'AI-like' },
  HUMAN_LIKE: { icon: PersonIcon, color: 'success', label: 'Human-like' },
  NEUTRAL: { icon: HelpIcon, color: 'default', label: 'Neutral' },
};

function StatsChips({ stats, prefix }: { stats: HistoryTextStats; prefix?: string }) {
  return (
    <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
      <Chip
        size="small"
        variant="outlined"
        label={`${prefix ? `${prefix}: ` : ''}${stats.wordCount} words`}
      />
      <Chip size="small" variant="outlined" label={`${stats.sentenceCount} sentences`} />
      <Chip
        size="small"
        variant="outlined"
        label={`avg ${stats.avgWordsPerSentence} words/sentence`}
      />
      <Chip
        size="small"
        variant="outlined"
        label={`burstiness ${stats.sentenceLengthVariation}`}
      />
    </Stack>
  );
}

function DetectionDetails({ record }: { record: HistoryDetectionItem }) {
  const labelMeta = LABEL_META[record.label];

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ alignItems: { xs: 'flex-start', sm: 'center' } }}
      >
        <Box
          sx={{
            px: 2.5,
            py: 1.5,
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            textAlign: 'center',
            minWidth: 120,
          }}
        >
          <Typography variant="h4" sx={{ fontWeight: 700, lineHeight: 1.1 }}>
            {record.score}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            AI score / 100
          </Typography>
        </Box>

        <Stack spacing={1} sx={{ flexGrow: 1 }}>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
            <Chip size="small" color={labelMeta.color} label={labelMeta.text} />
            <Chip size="small" variant="outlined" label={`Confidence: ${record.confidence}`} />
            <Chip size="small" variant="outlined" label={record.inputType} />
            {record.fileName && <Chip size="small" variant="outlined" label={record.fileName} />}
          </Stack>
          <Typography variant="body2" color="text.secondary">
            {record.summary}
          </Typography>
        </Stack>
      </Stack>

      <StatsChips stats={record.stats} />

      <Box>
        <Typography variant="subtitle2" gutterBottom>
          Excerpt preview (max 500 chars)
        </Typography>
        <Paper variant="outlined" sx={{ p: 2, bgcolor: 'background.default' }}>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
            {record.excerptPreview}
          </Typography>
        </Paper>
      </Box>

      {record.signals.length > 0 && (
        <Box>
          <Typography variant="subtitle2" gutterBottom>
            Signals
          </Typography>
          <List dense disablePadding>
            {record.signals.map((signal, index) => {
              const meta = SIGNAL_META[signal.direction];
              const Icon = meta.icon;
              return (
                <ListItem key={`${signal.name}-${index}`} disableGutters alignItems="flex-start">
                  <ListItemIcon sx={{ minWidth: 34, mt: 0.25 }}>
                    <Icon
                      fontSize="small"
                      color={meta.color === 'default' ? 'disabled' : meta.color}
                    />
                  </ListItemIcon>
                  <ListItemText
                    disableTypography
                    primary={
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                        <Typography variant="subtitle2" component="span">
                          {signal.name}
                        </Typography>
                        <Chip size="small" variant="outlined" color={meta.color} label={meta.label} />
                      </Stack>
                    }
                    secondary={
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                        {signal.description}
                      </Typography>
                    }
                  />
                </ListItem>
              );
            })}
          </List>
        </Box>
      )}

      {record.flaggedParagraphs.length > 0 && (
        <Box>
          <Typography variant="subtitle2" gutterBottom>
            Flagged paragraphs
          </Typography>
          <Stack spacing={1.5}>
            {record.flaggedParagraphs.map((paragraph, index) => (
              <Paper
                key={`${index}-${paragraph.excerpt.slice(0, 20)}`}
                variant="outlined"
                sx={{ p: 1.5, display: 'flex', gap: 1.25 }}
              >
                <FormatQuoteIcon fontSize="small" color="disabled" sx={{ mt: 0.25 }} />
                <Box>
                  <Typography variant="body2" sx={{ fontStyle: 'italic', whiteSpace: 'pre-wrap' }}>
                    “{paragraph.excerpt}”
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                    {paragraph.reason}
                  </Typography>
                </Box>
              </Paper>
            ))}
          </Stack>
        </Box>
      )}

      <Divider />
      <Typography variant="caption" color="text.secondary">
        Method: {record.analysisMethod} · Model: {record.modelUsed} · Saved:{' '}
        {formatDateId(record.createdAt)} · Probabilistic heuristic estimate, not definitive proof.
      </Typography>
    </Stack>
  );
}

function HumanizationDetails({ record }: { record: HistoryHumanizationItem }) {
  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
        <Chip size="small" color="secondary" label="Humanization" />
        <Chip size="small" variant="outlined" label={record.inputType} />
        {record.fileName && <Chip size="small" variant="outlined" label={record.fileName} />}
        <Chip size="small" variant="outlined" label={`tone: ${record.tone}`} />
        <Chip size="small" variant="outlined" label={`intensity: ${record.intensity}`} />
        <Chip
          size="small"
          variant="outlined"
          label={`language: ${record.language === 'id' ? 'Indonesia' : 'English'}`}
        />
        {record.sourceDetection && (
          <Button
            component={Link}
            nativeButton={false}
            href={`/history/${record.sourceDetection.id}`}
            size="small"
            variant="outlined"
            startIcon={<LinkIcon />}
          >
            Source detection ({record.sourceDetection.score}/100)
          </Button>
        )}
      </Stack>

      {record.warnings.length > 0 && (
        <Alert severity="warning" icon={<WarningAmberIcon fontSize="inherit" />}>
          <Typography variant="subtitle2" component="span">
            Fact-preservation warnings:
          </Typography>
          <ul style={{ margin: '4px 0 0', paddingLeft: 20 }}>
            {record.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </Alert>
      )}

      <Stack spacing={1.25}>
        <Typography variant="subtitle2">Stats comparison</Typography>
        <StatsChips stats={record.beforeStats} prefix="Before" />
        <StatsChips stats={record.afterStats} prefix="After" />
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="subtitle2" gutterBottom>
            Input preview (max 500 chars)
          </Typography>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: 'background.default', height: '100%' }}>
            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
              {record.inputPreview}
            </Typography>
          </Paper>
        </Box>
        <Box>
          <Typography variant="subtitle2" gutterBottom>
            Output preview (max 500 chars)
          </Typography>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: 'background.default', height: '100%' }}>
            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
              {record.outputPreview}
            </Typography>
          </Paper>
        </Box>
      </Box>

      {record.changes.length > 0 && (
        <Box>
          <Typography variant="subtitle2" gutterBottom>
            Changes applied
          </Typography>
          <List dense disablePadding>
            {record.changes.map((change, index) => (
              <ListItem key={`${change.type}-${index}`} disableGutters>
                <ListItemText
                  disableTypography
                  primary={<Chip size="small" variant="outlined" label={change.type} />}
                  secondary={
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {change.description}
                    </Typography>
                  }
                />
              </ListItem>
            ))}
          </List>
        </Box>
      )}

      <Divider />
      <Typography variant="caption" color="text.secondary">
        Model: {record.modelUsed} · Saved: {formatDateId(record.createdAt)} · Humanization does
        not guarantee bypassing third-party AI detectors.
      </Typography>
    </Stack>
  );
}

export function HistoryDetailCard({
  detail,
  onDeleteRecord,
}: HistoryDetailCardProps) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      const response = await onDeleteRecord({
        id: detail.record.id,
        recordType: detail.recordType,
      });

      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success(response.message);
      setConfirmOpen(false);
      router.push('/history');
      router.refresh();
    } catch {
      toast.error('Failed to delete record.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Stack spacing={2.5}>
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
      >
        <Button
          component={Link}
          nativeButton={false}
          href="/history"
          variant="outlined"
          size="small"
          startIcon={<ArrowBackIcon />}
        >
          Back to History
        </Button>

        <Button
          variant="outlined"
          color="error"
          size="small"
          startIcon={<DeleteOutlinedIcon />}
          onClick={() => setConfirmOpen(true)}
        >
          Delete Record
        </Button>
      </Stack>

      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
        {detail.recordType === 'detection' ? (
          <DetectionDetails record={detail.record} />
        ) : (
          <HumanizationDetails record={detail.record} />
        )}
      </Paper>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete history record?"
        description="This permanently removes this saved record from history. This action cannot be undone."
        confirmLabel="Delete"
        confirmColor="error"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </Stack>
  );
}

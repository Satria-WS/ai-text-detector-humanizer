/**
 * Main humanizer panel: text/file input, tone controls, rewrite trigger,
 * and result view (metric comparison, side-by-side diff, changes, warnings).
 *
 * Composed by the workspace shell (app layer) — imports only from within
 * the text-humanizer feature plus shared lib utilities.
 */
'use client';

import { useState } from 'react';
import BookmarkAddOutlinedIcon from '@mui/icons-material/BookmarkAddOutlined';
import BookmarkAddedIcon from '@mui/icons-material/BookmarkAdded';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DownloadIcon from '@mui/icons-material/Download';
import RefreshIcon from '@mui/icons-material/Refresh';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { toast } from 'sonner';
import { FileDropzone } from '@/components/shared/file-dropzone';
import { ApiClientError } from '@/lib/api-client';
import { useHumanizeText } from '../api/use-humanize-text';
import { HUMANIZER_DISCLAIMER } from '../schemas/humanizer-schema';
import type { HumanizeOptions, HumanizeResult } from '../types/humanizer.types';
import { MetricComparison } from './metric-comparison';
import { SideBySideDiff } from './side-by-side-diff';
import { ToneControls } from './tone-controls';

export interface HumanizerPanelProps {
  /** Pre-fill the text area (e.g. from a Detector "Rewrite This Text" handoff). */
  initialText?: string;
  /** Excerpts to focus on (e.g. flagged paragraphs from the Detector). */
  focusExcerpts?: string[];
  /** Enables the "Re-check Score" handoff button back to the Detector. */
  onRecheckScore?: (rewrittenText: string) => void;
  /** Optional handler to save the current humanization result to history. */
  onSaveToHistory?: (payload: {
    result: HumanizeResult;
    inputText: string;
  }) => Promise<boolean> | boolean | void;
  /** True while a save-to-history request is in flight. */
  isSavingHistory?: boolean;
}

const DEFAULT_OPTIONS: HumanizeOptions = {
  language: 'id',
  tone: 'semi-formal',
  intensity: 'medium',
  preserveFacts: true,
};

/** Derive a safe file name for the .txt download. */
function downloadFileName(source: string | null): string {
  const base = source ? source.replace(/\.(pdf|docx)$/i, '') : 'humanized-text';
  return `${base}-humanized.txt`;
}

export function HumanizerPanel({
  initialText = '',
  focusExcerpts = [],
  onRecheckScore,
  onSaveToHistory,
  isSavingHistory = false,
}: HumanizerPanelProps) {
  const [text, setText] = useState(initialText);
  const [prevInitialText, setPrevInitialText] = useState(initialText);
  const [file, setFile] = useState<File | null>(null);
  const [options, setOptions] = useState<HumanizeOptions>(DEFAULT_OPTIONS);
  const [result, setResult] = useState<HumanizeResult | null>(null);
  const [originalText, setOriginalText] = useState<string>('');
  const [isSaved, setIsSaved] = useState(false);

  const humanizeMutation = useHumanizeText();

  // Sync the text area when a handoff replaces the initial text
  // (adjust state during render — the React-recommended prop-change pattern).
  if (initialText !== prevInitialText) {
    setPrevInitialText(initialText);
    setText(initialText);
  }

  const isPending = humanizeMutation.isPending;
  const canSubmit = !isPending && (text.trim().length > 0 || file !== null);

  const handleHumanize = () => {
    humanizeMutation.reset();
    setResult(null);
    setIsSaved(false);

    const input = file
      ? { file, options }
      : { text, options, focusExcerpts: focusExcerpts.length > 0 ? focusExcerpts : undefined };
    humanizeMutation.mutate(input, {
      onSuccess: (data) => {
        setResult(data);
        setOriginalText(file ? '' : text);
      },
    });
  };

  const handleSaveToHistory = async () => {
    if (!result || !onSaveToHistory || isSaved || isSavingHistory) return;
    const inputText =
      originalText.trim() ||
      (result.fileName ? `[File: ${result.fileName}]` : 'Uploaded document');
    const saved = await onSaveToHistory({ result, inputText });
    if (saved !== false) {
      setIsSaved(true);
    }
  };

  const handleFileChange = (selected: File | null) => {
    setFile(selected);
    if (selected) setText('');
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.rewrittenText);
      toast.success('Rewritten text copied to clipboard.');
    } catch {
      toast.error('Could not copy to clipboard.');
    }
  };

  const handleDownload = () => {
    if (!result) return;
    const blob = new Blob([result.rewrittenText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = downloadFileName(file?.name ?? null);
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success('Download started.');
  };

  const errorMessage =
    humanizeMutation.error instanceof ApiClientError
      ? humanizeMutation.error.message
      : humanizeMutation.error
        ? 'Something went wrong while rewriting the text.'
        : null;

  return (
    <Stack spacing={3}>
      {/* ---------- Input ---------- */}
      <Paper variant="outlined" sx={{ p: 2.5 }}>
        <Stack spacing={2}>
          <Typography variant="h6">Humanize a text</Typography>

          <Box>
            <textarea
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                if (event.target.value.trim()) setFile(null);
              }}
              placeholder="Paste or type text to rewrite (max 2,000 words)…"
              disabled={isPending || file !== null}
              style={{
                width: '100%',
                minHeight: 180,
                resize: 'vertical',
                padding: 12,
                borderRadius: 8,
                border: '1px solid rgba(0,0,0,0.23)',
                fontFamily: 'inherit',
                fontSize: 14,
                lineHeight: 1.6,
                boxSizing: 'border-box',
                backgroundColor: file !== null ? 'rgba(0,0,0,0.04)' : undefined,
              }}
            />
          </Box>

          {focusExcerpts.length > 0 && (
            <Alert severity="info">
              {focusExcerpts.length} flagged excerpt{focusExcerpts.length > 1 ? 's' : ''} from
              the detector will be prioritized in this rewrite.
            </Alert>
          )}

          <ToneControls value={options} onChange={setOptions} disabled={isPending} />

          <FileDropzone
            file={file}
            onFileSelect={handleFileChange}
            disabled={isPending}
          />

          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <Box sx={{ flexGrow: 1 }} />
            <Button
              variant="contained"
              onClick={handleHumanize}
              disabled={!canSubmit}
              startIcon={isPending ? <CircularProgress size={18} color="inherit" /> : undefined}
            >
              {isPending ? 'Rewriting…' : 'Humanize'}
            </Button>
          </Stack>

          <Typography variant="caption" color="text.secondary">
            Maximum 4 MB per file. {HUMANIZER_DISCLAIMER}
          </Typography>
        </Stack>
      </Paper>

      {/* ---------- Errors ---------- */}
      {errorMessage && (
        <Alert severity="error" onClose={() => humanizeMutation.reset()}>
          {errorMessage}
        </Alert>
      )}

      {/* ---------- Results ---------- */}
      {result && (
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Stack spacing={3}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              sx={{ alignItems: { xs: 'stretch', sm: 'center' }, flexWrap: 'wrap' }}
            >
              <Typography variant="subtitle1" sx={{ flexGrow: 1 }}>
                Rewritten text
              </Typography>
              <Button
                size="small"
                variant="outlined"
                startIcon={<ContentCopyIcon />}
                onClick={handleCopy}
              >
                Copy
              </Button>
              <Button
                size="small"
                variant="outlined"
                startIcon={<DownloadIcon />}
                onClick={handleDownload}
              >
                Download .txt
              </Button>
              {onSaveToHistory && (
                <Button
                  size="small"
                  variant="outlined"
                  onClick={handleSaveToHistory}
                  disabled={isSaved || isSavingHistory}
                  startIcon={
                    isSavingHistory ? (
                      <CircularProgress size={14} color="inherit" />
                    ) : isSaved ? (
                      <BookmarkAddedIcon />
                    ) : (
                      <BookmarkAddOutlinedIcon />
                    )
                  }
                >
                  {isSaved ? 'Saved' : isSavingHistory ? 'Saving…' : 'Save to History'}
                </Button>
              )}
              {onRecheckScore && (
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<RefreshIcon />}
                  onClick={() => onRecheckScore(result.rewrittenText)}
                >
                  Re-check Score
                </Button>
              )}
            </Stack>

            {result.warnings.length > 0 && (
              <Alert severity="warning" icon={<WarningAmberIcon fontSize="inherit" />}>
                <Typography variant="subtitle2" component="span">
                  Some facts may not have been preserved:
                </Typography>
                <ul style={{ margin: '4px 0 0', paddingLeft: 20 }}>
                  {result.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </Alert>
            )}

            <MetricComparison comparison={result.statsComparison} />

            <SideBySideDiff
              original={originalText}
              rewritten={result.rewrittenText}
            />

            {result.changes.length > 0 && (
              <Box>
                <Typography variant="subtitle1" gutterBottom>
                  Changes applied
                </Typography>
                <List dense disablePadding>
                  {result.changes.map((change, index) => (
                    <ListItem key={`${change.type}-${index}`} disableGutters>
                      <ListItemText
                        primary={
                          <Chip
                            size="small"
                            variant="outlined"
                            label={change.type}
                            sx={{ mr: 1 }}
                          />
                        }
                        secondary={change.description}
                      />
                    </ListItem>
                  ))}
                </List>
              </Box>
            )}

            <Divider />

            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
              <Chip size="small" variant="outlined" label={`tone: ${result.tone}`} />
              <Chip size="small" variant="outlined" label={`intensity: ${result.intensity}`} />
              <Chip
                size="small"
                variant="outlined"
                label={`language: ${result.language === 'id' ? 'Indonesia' : 'English'}`}
              />
              {result.fileName && (
                <Chip size="small" variant="outlined" label={result.fileName} />
              )}
            </Stack>

            <Typography variant="caption" color="text.secondary">
              {result.disclaimer} · Model: {result.modelUsed}
            </Typography>
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
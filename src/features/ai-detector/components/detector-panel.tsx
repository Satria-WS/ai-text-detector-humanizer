/**
 * Main detector panel: text/file input, analysis trigger, and result view.
 *
 * Composed by the workspace shell (app layer) — imports only from within
 * the ai-detector feature plus shared lib utilities.
 */
'use client';

import { useState } from 'react';
import BookmarkAddOutlinedIcon from '@mui/icons-material/BookmarkAddOutlined';
import BookmarkAddedIcon from '@mui/icons-material/BookmarkAdded';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { FileDropzone } from '@/components/shared/file-dropzone';
import { ApiClientError } from '@/lib/api-client';
import { useDetectContent } from '../api/use-detect-content';
import { DETECTION_DISCLAIMER } from '../schemas/detection-schema';
import type { DetectionResult } from '../types/detection.types';
import { FlaggedParagraphs } from './flagged-paragraphs';
import { ScoreGauge } from './score-gauge';
import { SignalList } from './signal-list';

export interface DetectorPanelProps {
  /** Pre-fill the text area (e.g. from a Humanizer "Re-check Score" handoff). */
  initialText?: string;
  /** Enables the "Rewrite This Text" handoff button to the Humanizer. */
  onSendToHumanizer?: (payload: {
    text: string;
    focusExcerpts: string[];
  }) => void;
  /** Optional handler to save the current detection result to history. */
  onSaveToHistory?: (payload: {
    result: DetectionResult;
    excerpt: string;
  }) => Promise<boolean> | boolean | void;
  /** True while a save-to-history request is in flight. */
  isSavingHistory?: boolean;
}

export function DetectorPanel({
  initialText = '',
  onSendToHumanizer,
  onSaveToHistory,
  isSavingHistory = false,
}: DetectorPanelProps) {
  const [text, setText] = useState(initialText);
  const [prevInitialText, setPrevInitialText] = useState(initialText);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [analyzedText, setAnalyzedText] = useState<string>('');
  const [isSaved, setIsSaved] = useState(false);

  const detectMutation = useDetectContent();

  // Sync the text area when a handoff replaces the initial text
  // (adjust state during render — the React-recommended prop-change pattern).
  if (initialText !== prevInitialText) {
    setPrevInitialText(initialText);
    setText(initialText);
  }

  const isPending = detectMutation.isPending;
  const canSubmit = !isPending && (text.trim().length > 0 || file !== null);

  const handleAnalyze = () => {
    detectMutation.reset();
    setResult(null);
    setIsSaved(false);

    const input = file ? { file } : { text };
    detectMutation.mutate(input, {
      onSuccess: (data) => {
        setResult(data);
        setAnalyzedText(file ? '' : text);
      },
    });
  };

  const handleSaveToHistory = async () => {
    if (!result || !onSaveToHistory || isSaved || isSavingHistory) return;
    const excerpt =
      analyzedText.trim() ||
      (result.fileName ? `[File: ${result.fileName}] ${result.summary}` : result.summary);
    const saved = await onSaveToHistory({ result, excerpt });
    if (saved !== false) {
      setIsSaved(true);
    }
  };

  const handleFileChange = (selected: File | null) => {
    setFile(selected);
    if (selected) setText('');
  };

  const handleSendToHumanizer = () => {
    if (!onSendToHumanizer) return;
    onSendToHumanizer({
      text: analyzedText || text,
      focusExcerpts: result?.flaggedParagraphs.map((p) => p.excerpt) ?? [],
    });
  };

  const errorMessage =
    detectMutation.error instanceof ApiClientError
      ? detectMutation.error.message
      : detectMutation.error
        ? 'Something went wrong while analyzing the text.'
        : null;

  return (
    <Stack spacing={3}>
      {/* ---------- Input ---------- */}
      <Paper variant="outlined" sx={{ p: 2.5 }}>
        <Stack spacing={2}>
          <Typography variant="h6">Analyze a text</Typography>

          <Box>
            <textarea
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                if (event.target.value.trim()) setFile(null);
              }}
              placeholder="Paste or type text to analyze (50–2,000 words)…"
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

          <FileDropzone
            file={file}
            onFileSelect={handleFileChange}
            disabled={isPending}
          />

          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <Box sx={{ flexGrow: 1 }} />
            <Button
              variant="contained"
              onClick={handleAnalyze}
              disabled={!canSubmit}
              startIcon={isPending ? <CircularProgress size={18} color="inherit" /> : undefined}
            >
              {isPending ? 'Analyzing…' : 'Detect'}
            </Button>
          </Stack>

          <Typography variant="caption" color="text.secondary">
            Maximum 4 MB per file. {DETECTION_DISCLAIMER}
          </Typography>
        </Stack>
      </Paper>

      {/* ---------- Errors ---------- */}
      {errorMessage && (
        <Alert severity="error" onClose={() => detectMutation.reset()}>
          {errorMessage}
        </Alert>
      )}

      {/* ---------- Results ---------- */}
      {result && (
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Stack spacing={3}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={3}
              sx={{ alignItems: { xs: 'center', sm: 'flex-start' } }}
            >
              <ScoreGauge
                score={result.score}
                label={result.label}
                confidence={result.confidence}
              />
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography variant="subtitle1" gutterBottom>
                  Summary
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {result.summary}
                </Typography>

                <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: 'wrap' }}>
                  <Chip size="small" variant="outlined" label={`${result.wordCount} words`} />
                  <Chip size="small" variant="outlined" label={`${result.stats.sentenceCount} sentences`} />
                  <Chip
                    size="small"
                    variant="outlined"
                    label={`avg ${result.stats.avgWordsPerSentence} words/sentence`}
                  />
                  <Chip
                    size="small"
                    variant="outlined"
                    label={`burstiness ${result.stats.sentenceLengthVariation}`}
                  />
                  {result.fileName && (
                    <Chip size="small" variant="outlined" label={result.fileName} />
                  )}
                </Stack>
              </Box>
            </Stack>

            {result.confidence === 'LOW' && (
              <Alert severity="warning" icon={<WarningAmberIcon fontSize="inherit" />}>
                The analyzed text is shorter than 150 words, so this result has low
                confidence. Treat it as a rough indication only.
              </Alert>
            )}

            <Divider />

            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Signals
              </Typography>
              <SignalList signals={result.signals} />
            </Box>

            {result.flaggedParagraphs.length > 0 && (
              <Box>
                <Typography variant="subtitle1" gutterBottom>
                  Flagged paragraphs
                </Typography>
                <FlaggedParagraphs paragraphs={result.flaggedParagraphs} />
              </Box>
            )}

            {(onSendToHumanizer || onSaveToHistory) && (
              <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap' }}>
                {onSendToHumanizer && (
                  <Button variant="contained" color="secondary" onClick={handleSendToHumanizer}>
                    Rewrite This Text
                  </Button>
                )}
                {onSaveToHistory && (
                  <Button
                    variant="outlined"
                    onClick={handleSaveToHistory}
                    disabled={isSaved || isSavingHistory}
                    startIcon={
                      isSavingHistory ? (
                        <CircularProgress size={16} color="inherit" />
                      ) : isSaved ? (
                        <BookmarkAddedIcon />
                      ) : (
                        <BookmarkAddOutlinedIcon />
                      )
                    }
                  >
                    {isSaved ? 'Saved to History' : isSavingHistory ? 'Saving…' : 'Save to History'}
                  </Button>
                )}
              </Stack>
            )}

            <Typography variant="caption" color="text.secondary">
              {result.disclaimer} · Model: {result.modelUsed}
            </Typography>
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
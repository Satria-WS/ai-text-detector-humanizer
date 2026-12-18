/**
 * Cross-feature workspace shell composing the AI Detector and Text Humanizer
 * panels via their public `index.ts` exports without any cross-feature imports.
 */
'use client';

import { useState } from 'react';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import { Box, Paper, Stack, Tab, Tabs, Typography } from '@mui/material';
import { toast } from 'sonner';
import { DetectorPanel, type DetectionResult } from '@/features/ai-detector';
import type {
  HistoryDetectionItem,
  HistoryHumanizationItem,
  SaveDetectionInput,
  SaveHumanizationInput,
} from '@/features/history';
import { HumanizerPanel, type HumanizeResult } from '@/features/text-humanizer';
import type { ActionResponse } from '@/types/action-response';

type WorkspaceTab = 'detect' | 'humanize';

export interface WorkspaceShellProps {
  onSaveDetection: (
    input: SaveDetectionInput,
  ) => Promise<ActionResponse<HistoryDetectionItem>>;
  onSaveHumanization: (
    input: SaveHumanizationInput,
  ) => Promise<ActionResponse<HistoryHumanizationItem>>;
}

export function WorkspaceShell({
  onSaveDetection,
  onSaveHumanization,
}: WorkspaceShellProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('detect');
  const [detectorInitialText, setDetectorInitialText] = useState('');
  const [humanizerInitialText, setHumanizerInitialText] = useState('');
  const [focusExcerpts, setFocusExcerpts] = useState<string[]>([]);
  const [sourceDetectionId, setSourceDetectionId] = useState<string | null>(null);
  const [isSavingDetection, setIsSavingDetection] = useState(false);
  const [isSavingHumanization, setIsSavingHumanization] = useState(false);

  const handleSendToHumanizer = (payload: {
    text: string;
    focusExcerpts: string[];
  }) => {
    setHumanizerInitialText(payload.text);
    setFocusExcerpts(payload.focusExcerpts);
    setActiveTab('humanize');
  };

  const handleRecheckScore = (rewrittenText: string) => {
    setDetectorInitialText(rewrittenText);
    setActiveTab('detect');
  };

  const handleSaveDetection = async (payload: {
    result: DetectionResult;
    excerpt: string;
  }): Promise<boolean> => {
    setIsSavingDetection(true);
    try {
      const response = await onSaveDetection({
        inputType: payload.result.inputType,
        fileName: payload.result.fileName,
        wordCount: payload.result.wordCount,
        score: payload.result.score,
        label: payload.result.label,
        confidence: payload.result.confidence,
        summary: payload.result.summary,
        signals: payload.result.signals,
        flaggedParagraphs: payload.result.flaggedParagraphs,
        stats: payload.result.stats,
        excerptText: payload.excerpt,
        analysisMethod: payload.result.analysisMethod,
        modelUsed: payload.result.modelUsed,
      });

      if (!response.success) {
        toast.error(response.message);
        return false;
      }

      if (response.data) {
        setSourceDetectionId(response.data.id);
      }
      toast.success(response.message);
      return true;
    } catch {
      toast.error('Could not save detection to history.');
      return false;
    } finally {
      setIsSavingDetection(false);
    }
  };

  const handleSaveHumanization = async (payload: {
    result: HumanizeResult;
    inputText: string;
  }): Promise<boolean> => {
    setIsSavingHumanization(true);
    try {
      const response = await onSaveHumanization({
        sourceDetectionId,
        inputType: payload.result.inputType,
        fileName: payload.result.fileName,
        language: payload.result.language,
        tone: payload.result.tone,
        intensity: payload.result.intensity,
        changes: payload.result.changes,
        warnings: payload.result.warnings,
        beforeStats: payload.result.statsComparison.before,
        afterStats: payload.result.statsComparison.after,
        inputText: payload.inputText,
        outputText: payload.result.rewrittenText,
        modelUsed: payload.result.modelUsed,
      });

      if (!response.success) {
        toast.error(response.message);
        return false;
      }

      toast.success(response.message);
      return true;
    } catch {
      toast.error('Could not save humanization to history.');
      return false;
    } finally {
      setIsSavingHumanization(false);
    }
  };

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 0.5 }}>
          AI Text Detector &amp; Humanizer Studio
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Estimate AI-generation likelihood for text, PDF, or DOCX files, then rewrite
          flagged passages into natural, varied prose.
        </Typography>
      </Box>

      <Paper variant="outlined" sx={{ px: 2 }}>
        <Tabs
          value={activeTab}
          onChange={(_event, nextTab: WorkspaceTab) => setActiveTab(nextTab)}
          aria-label="Workspace mode tabs"
        >
          <Tab
            value="detect"
            icon={<ManageSearchIcon />}
            iconPosition="start"
            label="AI Detector"
          />
          <Tab
            value="humanize"
            icon={<AutoFixHighIcon />}
            iconPosition="start"
            label="Text Humanizer"
          />
        </Tabs>
      </Paper>

      <Box sx={{ display: activeTab === 'detect' ? 'block' : 'none' }}>
        <DetectorPanel
          initialText={detectorInitialText}
          onSendToHumanizer={handleSendToHumanizer}
          onSaveToHistory={handleSaveDetection}
          isSavingHistory={isSavingDetection}
        />
      </Box>

      <Box sx={{ display: activeTab === 'humanize' ? 'block' : 'none' }}>
        <HumanizerPanel
          initialText={humanizerInitialText}
          focusExcerpts={focusExcerpts}
          onRecheckScore={handleRecheckScore}
          onSaveToHistory={handleSaveHumanization}
          isSavingHistory={isSavingHumanization}
        />
      </Box>
    </Stack>
  );
}

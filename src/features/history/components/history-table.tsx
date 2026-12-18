/**
 * Paginated, filterable table of saved detection and humanization records.
 */
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import HistoryIcon from '@mui/icons-material/History';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import {
  Box,
  Button,
  Chip,
  IconButton,
  Pagination,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { formatDateId, truncateText } from '@/lib/utils';
import type { ActionResponse } from '@/types/action-response';
import type {
  DeleteRecordInput,
  HistoryDetectionLabel,
  HistoryListItem,
  HistoryRecordType,
  PaginatedHistoryResult,
} from '../types/history.types';

export interface HistoryTableProps {
  data: PaginatedHistoryResult;
  activeFilter: 'all' | HistoryRecordType;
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

const FILTER_OPTIONS: Array<{ value: 'all' | HistoryRecordType; label: string }> = [
  { value: 'all', label: 'All Records' },
  { value: 'detection', label: 'Detections' },
  { value: 'humanization', label: 'Humanizations' },
];

export function HistoryTable({
  data,
  activeFilter,
  onDeleteRecord,
}: HistoryTableProps) {
  const router = useRouter();
  const [targetToDelete, setTargetToDelete] = useState<HistoryListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const navigateWithParams = (nextFilter: 'all' | HistoryRecordType, nextPage: number) => {
    const params = new URLSearchParams();
    if (nextFilter !== 'all') params.set('filter', nextFilter);
    if (nextPage > 1) params.set('page', String(nextPage));
    const query = params.toString();
    router.push(query ? `/history?${query}` : '/history');
  };

  const handleConfirmDelete = async () => {
    if (!targetToDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      const response = await onDeleteRecord({
        id: targetToDelete.id,
        recordType: targetToDelete.recordType,
      });

      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success(response.message);
      setTargetToDelete(null);
      router.refresh();
    } catch {
      toast.error('Failed to delete record.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
      >
        <Box>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 0.5 }}>
            Analysis &amp; Rewrite History
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {data.totalCount} saved record{data.totalCount === 1 ? '' : 's'} (truncated
            500-character previews only).
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
          {FILTER_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              clickable
              color={activeFilter === option.value ? 'primary' : 'default'}
              variant={activeFilter === option.value ? 'filled' : 'outlined'}
              onClick={() => navigateWithParams(option.value, 1)}
            />
          ))}
        </Stack>
      </Stack>

      {data.items.length === 0 ? (
        <EmptyState
          icon={<HistoryIcon />}
          title="No history records yet"
          description={
            activeFilter === 'all'
              ? 'Run an AI detection or text humanization in the workspace and click "Save to History" to store a truncated summary here.'
              : `No saved ${activeFilter} records match the current filter.`
          }
          action={
            activeFilter === 'all' ? (
              <Button component={Link} nativeButton={false} href="/" variant="contained">
                Go to Workspace
              </Button>
            ) : (
              <Button variant="outlined" onClick={() => navigateWithParams('all', 1)}>
                Show All Records
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Desktop / Tablet Table (fixed layout prevents horizontal cut-off) */}
          <TableContainer
            component={Paper}
            variant="outlined"
            sx={{ display: { xs: 'none', md: 'block' }, overflowX: 'hidden' }}
          >
            <Table
              size="small"
              aria-label="Saved history records"
              sx={{
                tableLayout: 'fixed',
                width: '100%',
                '& th, & td': { px: 1.25 },
              }}
            >
              <TableHead>
                <TableRow>
                  <TableCell sx={{ width: 140 }}>Type</TableCell>
                  <TableCell sx={{ width: 148 }}>Source</TableCell>
                  <TableCell sx={{ width: 190 }}>Outcome / Style</TableCell>
                  <TableCell>Preview</TableCell>
                  <TableCell align="right" sx={{ width: 64 }}>
                    Words
                  </TableCell>
                  <TableCell sx={{ width: 158 }}>Saved</TableCell>
                  <TableCell align="right" sx={{ width: 88 }}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.items.map((item) => {
                  const isDetection = item.recordType === 'detection';
                  const labelMeta = item.label ? LABEL_META[item.label] : null;

                  return (
                    <TableRow key={`${item.recordType}-${item.id}`} hover>
                      <TableCell>
                        <Chip
                          size="small"
                          icon={
                            isDetection ? (
                              <ManageSearchIcon fontSize="small" />
                            ) : (
                              <AutoFixHighIcon fontSize="small" />
                            )
                          }
                          label={isDetection ? 'Detection' : 'Humanization'}
                          color={isDetection ? 'primary' : 'secondary'}
                          variant="outlined"
                        />
                      </TableCell>

                      <TableCell>
                        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
                          <Chip
                            size="small"
                            label={item.inputType}
                            variant="outlined"
                            sx={{ flexShrink: 0 }}
                          />
                          {item.fileName && (
                            <Tooltip title={item.fileName}>
                              <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{ minWidth: 0 }}
                                noWrap
                              >
                                {item.fileName}
                              </Typography>
                            </Tooltip>
                          )}
                        </Stack>
                      </TableCell>

                      <TableCell>
                        {isDetection && item.score !== null && labelMeta ? (
                          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                            <Typography variant="body2" sx={{ fontWeight: 700, flexShrink: 0 }}>
                              {item.score}/100
                            </Typography>
                            <Chip
                              size="small"
                              label={labelMeta.text}
                              color={labelMeta.color}
                            />
                          </Stack>
                        ) : (
                          <Typography variant="body2" color="text.secondary" noWrap>
                            {item.tone} · {item.intensity} · {item.language?.toUpperCase()}
                          </Typography>
                        )}
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" color="text.secondary" noWrap>
                          {truncateText(item.preview, 110)}
                        </Typography>
                      </TableCell>

                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        {item.wordCount}
                      </TableCell>

                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        <Typography variant="caption" color="text.secondary">
                          {formatDateId(item.createdAt)}
                        </Typography>
                      </TableCell>

                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Tooltip title="View details">
                          <IconButton
                            component={Link}
                            nativeButton={false}
                            href={`/history/${item.id}`}
                            size="small"
                            aria-label={`View record ${item.id}`}
                          >
                            <VisibilityOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete record">
                          <IconButton
                            size="small"
                            color="error"
                            aria-label={`Delete record ${item.id}`}
                            onClick={() => setTargetToDelete(item)}
                          >
                            <DeleteOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Mobile Card List (no horizontal overflow on narrow viewports) */}
          <Stack spacing={1.5} sx={{ display: { xs: 'flex', md: 'none' } }}>
            {data.items.map((item) => {
              const isDetection = item.recordType === 'detection';
              const labelMeta = item.label ? LABEL_META[item.label] : null;

              return (
                <Paper key={`card-${item.recordType}-${item.id}`} variant="outlined" sx={{ p: 2 }}>
                  <Stack spacing={1.25}>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
                    >
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                        <Chip
                          size="small"
                          icon={
                            isDetection ? (
                              <ManageSearchIcon fontSize="small" />
                            ) : (
                              <AutoFixHighIcon fontSize="small" />
                            )
                          }
                          label={isDetection ? 'Detection' : 'Humanization'}
                          color={isDetection ? 'primary' : 'secondary'}
                          variant="outlined"
                        />
                        <Chip size="small" label={item.inputType} variant="outlined" />
                      </Stack>

                      <Stack direction="row" spacing={0.5}>
                        <IconButton
                          component={Link}
                          nativeButton={false}
                          href={`/history/${item.id}`}
                          size="small"
                          aria-label={`View record ${item.id}`}
                        >
                          <VisibilityOutlinedIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          aria-label={`Delete record ${item.id}`}
                          onClick={() => setTargetToDelete(item)}
                        >
                          <DeleteOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    </Stack>

                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      {isDetection && item.score !== null && labelMeta ? (
                        <>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>
                            {item.score}/100
                          </Typography>
                          <Chip size="small" label={labelMeta.text} color={labelMeta.color} />
                        </>
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          {item.tone} · {item.intensity} · {item.language?.toUpperCase()}
                        </Typography>
                      )}
                      {item.fileName && (
                        <Typography variant="caption" color="text.secondary" noWrap>
                          · {item.fileName}
                        </Typography>
                      )}
                    </Stack>

                    <Typography variant="body2" color="text.secondary">
                      {truncateText(item.preview, 140)}
                    </Typography>

                    <Typography variant="caption" color="text.secondary">
                      {item.wordCount} words · {formatDateId(item.createdAt)}
                    </Typography>
                  </Stack>
                </Paper>
              );
            })}
          </Stack>

          {data.totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
              <Pagination
                count={data.totalPages}
                page={data.page}
                color="primary"
                onChange={(_event, nextPage) => navigateWithParams(activeFilter, nextPage)}
              />
            </Box>
          )}
        </>
      )}

      <ConfirmDialog
        open={targetToDelete !== null}
        title="Delete history record?"
        description="This permanently removes the saved preview and metrics from the database. This action cannot be undone."
        confirmLabel="Delete"
        confirmColor="error"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setTargetToDelete(null)}
      />
    </Stack>
  );
}

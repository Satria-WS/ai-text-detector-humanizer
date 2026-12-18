/**
 * Domain-agnostic drag-and-drop and click-to-browse document uploader.
 */
'use client';

import { useRef, useState } from 'react';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import { formatBytes } from '@/lib/utils';

export interface FileDropzoneProps {
  file: File | null;
  onFileSelect: (file: File | null) => void;
  accept?: string;
  maxSizeLabel?: string;
  disabled?: boolean;
}

export function FileDropzone({
  file,
  onFileSelect,
  accept = '.pdf,.docx,application/pdf',
  maxSizeLabel = '4 MB',
  disabled = false,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const dropped = event.dataTransfer.files?.[0] ?? null;
    if (dropped) {
      onFileSelect(dropped);
    }
  };

  return (
    <Box
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      sx={{
        p: 2,
        borderRadius: 2,
        border: '1.5px dashed',
        borderColor: isDragging ? 'primary.main' : 'divider',
        bgcolor: isDragging ? 'action.hover' : 'background.default',
        transition: 'border-color 0.15s ease, background-color 0.15s ease',
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        hidden
        onChange={(event) => {
          const picked = event.target.files?.[0] ?? null;
          onFileSelect(picked);
          // Reset input value so re-selecting the same file still fires onChange.
          event.target.value = '';
        }}
      />

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
      >
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
          <UploadFileIcon color={disabled ? 'disabled' : 'primary'} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              Drag &amp; drop a PDF or DOCX here, or browse
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Max {maxSizeLabel} · Validated in memory (not stored in full)
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          {file && (
            <Chip
              icon={<DescriptionOutlinedIcon />}
              label={`${file.name} (${formatBytes(file.size)})`}
              onDelete={disabled ? undefined : () => onFileSelect(null)}
              size="small"
              color="primary"
              variant="outlined"
            />
          )}
          <Button
            variant="outlined"
            size="small"
            onClick={() => inputRef.current?.click()}
            disabled={disabled}
          >
            {file ? 'Replace File' : 'Upload PDF / DOCX'}
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}

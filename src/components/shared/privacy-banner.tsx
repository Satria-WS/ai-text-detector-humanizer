/**
 * Persistent privacy and Free Tier disclaimer banner.
 */
'use client';

import { useState } from 'react';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { Alert, AlertTitle, Collapse, Typography } from '@mui/material';

export function PrivacyBanner() {
  const [open, setOpen] = useState(true);

  return (
    <Collapse in={open}>
      <Alert
        severity="info"
        icon={<ShieldOutlinedIcon fontSize="inherit" />}
        onClose={() => setOpen(false)}
        sx={{
          mb: 3,
          border: '1px solid',
          borderColor: 'info.light',
        }}
      >
        <AlertTitle sx={{ fontWeight: 600 }}>
          Privacy &amp; Free Tier Notice
        </AlertTitle>
        <Typography variant="body2">
          Do not upload confidential, legal, medical, or sensitive personal documents. On the
          Gemini API Free Tier, submitted text may be used by Google to improve models and
          reviewed by humans. Saved history records store truncated 500-character previews only
          in a shared local/public history table.
        </Typography>
      </Alert>
    </Collapse>
  );
}

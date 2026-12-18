import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Box, Container } from '@mui/material';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import { Navbar } from '@/components/shared/navbar';
import { PrivacyBanner } from '@/components/shared/privacy-banner';
import './globals.css';
import { AppProvider } from './provider';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'AI Text Detector & Humanizer Studio',
  description:
    'Analyze manual text, DOCX, and PDF documents for AI-generation signals and rewrite text into natural, varied writing.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body>
        <AppRouterCacheProvider>
          <AppProvider>
            <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
              <Navbar />
              <Container component="main" maxWidth="lg" sx={{ flexGrow: 1, py: { xs: 2.5, sm: 4 } }}>
                <PrivacyBanner />
                {children}
              </Container>
            </Box>
          </AppProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}

import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import '@deframe-sdk/components/styles.css';
import './globals.css';
import { AppProviders } from '@/components/AppProviders';
import { Navbar } from '@/components/Navbar';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Deframe Integration',
  description: 'Deframe SwapWidget and EarnWidget with Privy',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang='en'>
      <body>
        <AppProviders>
          <Navbar />
          {children}
        </AppProviders>
      </body>
    </html>
  );
}

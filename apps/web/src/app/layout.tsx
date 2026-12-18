import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/inter';
import '@fontsource-variable/figtree';
import './globals.css';

export const metadata: Metadata = {
  title: 'ERP TRANSCOM',
  description: 'Ambiente de desenvolvimento do ERP da TRANSCOM.',
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}

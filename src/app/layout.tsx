import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Inward — Understand the patterns behind your reactions',
  description:
    'A quiet space to observe your thoughts, explore your conditioning, and practice responding with greater awareness and freedom.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
